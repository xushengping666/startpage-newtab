// Monet 事件回归：wallpaper:changed 驱动重新取色（橙/蓝 fixture）。
// 依赖调试 Edge 9334；会临时替换壁纸与 imgKey，结束后恢复。
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';

function client(wsUrl) {
  const ws = new WebSocket(wsUrl); let seq = 0; const pending = new Map();
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  return {
    ready,
    send(method, params) {
      const id = ++seq;
      return new Promise((res, rej) => {
        pending.set(id, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result));
        ws.send(JSON.stringify({ id, method, params: params || {} }));
      });
    },
    close() { try { ws.close(); } catch (e) {} }
  };
}
async function ev(c, x) {
  const r = await c.send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rgb = s => { const m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(s || ""); return m ? { r: +m[1], g: +m[2], b: +m[3] } : null; };

(async () => {
  let t;
  for (let i = 0; i < 100; i++) {
    try { t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); break; }
    catch (e) { await sleep(300); }
  }
  if (!t) throw new Error('CDP not ready on 9334');
  const c = client(t.webSocketDebuggerUrl);
  await c.ready;
  await c.send('Page.enable');
  await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) {
    if (await ev(c, 'document.readyState === "complete" && !!window.__sp').catch(() => false)) break;
    await sleep(50);
  }
  await sleep(3500);

  const info = JSON.parse(await ev(c, `(() => {
    window.__moOrig = { img: SPCore.S.img, imgKey: SPCore.S.imgKey, bgMode: SPCore.S.bgMode };
    window.__applyCalls = 0;
    var orig = window.__applyMonet;
    window.__applyMonet = function () { window.__applyCalls++; return orig.apply(this, arguments); };
    function make(color) {
      var cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
      var x = cv.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 64, 64);
      return cv.toDataURL('image/png');
    }
    window.__orangeImg = make('#ff8800');
    window.__blueImg = make('#2255aa');
    return JSON.stringify({ listeners: SPModules.busApi ? SPModules.busApi.debug() : null });
  })()`));

  const read = () => ev(c, `(() => { const s = getComputedStyle(document.documentElement); return JSON.stringify({ primary: s.getPropertyValue('--monet-primary').trim(), calls: window.__applyCalls }); })()`);
  async function apply(marker) {
    const expr = marker === 'orange' ? 'window.__orangeImg' : 'window.__blueImg';
    await ev(c, `(() => {
      SPCore.S.img = ${expr}; SPCore.S.imgKey = ''; SPCore.S.bgMode = 'image';
      SPCore.save(); SPModules.get('wallpaper').api.applyBackground();
    })()`);
    await sleep(2200);
    return JSON.parse(await read());
  }

  const checks = [];
  function check(name, ok, extra) { checks.push({ name, ok: !!ok, extra: extra || null }); }

  try {
    const orange = await apply('orange');
    const blue = await apply('blue');
    const oc = rgb(orange.primary), bc = rgb(blue.primary);
    check('monet listens to wallpaper:changed', info.listeners && info.listeners['wallpaper:changed'] >= 2, info.listeners);
    check('orange: applyMonet called', orange.calls > 0, orange);
    check('blue: applyMonet called', blue.calls > orange.calls, blue);
    check('orange primary is warm (R > B)', oc && oc.r > oc.b, { orange, oc });
    check('blue primary is cool (B > R)', bc && bc.b > bc.r, { blue, bc });
  } finally {
    try {
      await ev(c, `(() => {
        SPCore.S.img = window.__moOrig.img;
        SPCore.S.imgKey = window.__moOrig.imgKey;
        SPCore.S.bgMode = window.__moOrig.bgMode;
        SPCore.save(); SPModules.get('wallpaper').api.applyBackground();
      })()`);
      await sleep(800);
    } catch (e) {}
    c.close();
  }

  const failed = checks.filter(x => !x.ok).map(x => x.name);
  console.log(JSON.stringify({ checks, failed }, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
