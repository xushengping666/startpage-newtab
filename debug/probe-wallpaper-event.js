// 壁纸事件回归：wallpaper:changed 事件计数 + 亮/暗图切换后的 bg-light 与时钟颜色。
// 依赖调试 Edge 9334；会临时把壁纸换成 1x1 白/黑 data URL，结束后恢复原壁纸与样式。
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

  const checks = [];
  function check(name, ok, extra) { checks.push({ name, ok: !!ok, extra: extra || null }); }

  const original = JSON.parse(await ev(c, `(() => {
    window.__wpOrig = { img: SPCore.S.img, bgMode: SPCore.S.bgMode, mode: SPCore.S.mode };
    window.__wpEvents = 0;
    if (SPModules.busApi) SPModules.busApi.on('wallpaper:changed', function () { window.__wpEvents++; });
    return JSON.stringify(window.__wpOrig);
  })()`));

  const white = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const black = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  async function applyImg(data) {
    await ev(c, `(() => {
      SPCore.S.img = ${JSON.stringify(data)};
      SPCore.S.bgMode = 'image';
      SPCore.save();
      SPModules.get('wallpaper').api.applyBackground();
    })()`);
    await sleep(1200);
    return JSON.parse(await ev(c, `(() => JSON.stringify({
      bgLight: document.body.classList.contains('bg-light'),
      events: window.__wpEvents,
      mode: SPCore.S.bgMode,
      clock: getComputedStyle(document.querySelector('.clock')).color
    }))()`));
  }

  try {
    await ev(c, `document.getElementById('mode1').click()`);
    await sleep(1000);

    const whiteState = await applyImg(white);
    check('white: bg-light enabled', whiteState.bgLight === true, whiteState);
    check('white: exactly 2 wallpaper events', whiteState.events === 2, whiteState);

    const blackState = await applyImg(black);
    check('black: bg-light cleared', blackState.bgLight === false, blackState);
    check('black: exactly 4 wallpaper events', blackState.events === 4, blackState);
    check('white/black clock colors differ', whiteState.clock !== blackState.clock, { white: whiteState.clock, black: blackState.clock });
  } finally {
    /* 无论成功、断言失败还是中途异常，都恢复原壁纸与样式 */
    try {
      await ev(c, `(() => {
        SPCore.S.img = window.__wpOrig && window.__wpOrig.img;
        SPCore.S.bgMode = window.__wpOrig && window.__wpOrig.bgMode;
        SPCore.S.mode = window.__wpOrig && window.__wpOrig.mode;
        SPCore.save();
        var map = { style1: 'mode1', style2: 'mode2', style3: 'mode3' };
        var id = map[SPCore.S.mode];
        if (id) document.getElementById(id).click();
      })()`);
      await sleep(700);
    } catch (e) {}
    c.close();
  }

  const failed = checks.filter(x => !x.ok).map(x => x.name);
  console.log(JSON.stringify({ original, checks, failed }, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
