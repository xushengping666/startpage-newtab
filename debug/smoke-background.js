// 壁纸模块冒烟：渐变/图片回退/视频/WE、元素状态、ensurePlaying、__spApplyBg、debug
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';
function client(wsUrl) {
  const ws = new WebSocket(wsUrl); let seq = 0; const pending = new Map();
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  return { ready, send(method, params) { const id = ++seq; return new Promise((res, rej) => { pending.set(id, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id, method, params: params || {} })); }); }, close() { try { ws.close(); } catch (e) {} } };
}
async function ev(c, x) {
  const r = await c.send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
async function waitFor(c, expr, tries = 300, gap = 50) {
  for (let i = 0; i < tries; i++) { try { if (await ev(c, expr)) return true; } catch (e) {} await new Promise(r => setTimeout(r, gap)); }
  return false;
}
(async () => {
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__errors = [];
    window.addEventListener('error', e => window.__errors.push(String(e.message || e)));
    window.addEventListener('unhandledrejection', e => window.__errors.push('unhandled: ' + String(e.reason)));
  ` });
  await c.send('Page.navigate', { url: EXT });
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.wallpaper');
  await new Promise(r => setTimeout(r, 1800));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const api = window.SPModules.get('wallpaper').api;
    const orig = { bgMode: S.bgMode, img: S.img, imgKey: S.imgKey };
    const el = id => document.getElementById(id);
    const r = { registered: window.SPModules.list().includes('wallpaper'), origMode: orig.bgMode };

    S.bgMode = 'grad'; window.__sp.applyBackground();
    await new Promise(r2 => setTimeout(r2, 80));
    r.grad = { data: document.body.dataset.bgMode, fx: el('fx').style.display, cls: el('fx').className };

    S.bgMode = 'we'; window.__sp.applyBackground();
    await new Promise(r2 => setTimeout(r2, 500));
    r.we = { data: document.body.dataset.bgMode, stage: el('weStage').style.display, row: el('weRow') ? el('weRow').style.display : null, weClass: document.documentElement.classList.contains('we-bg') };

    S.bgMode = 'video'; window.__sp.applyBackground();
    await new Promise(r2 => setTimeout(r2, 1600));
    r.video = { data: document.body.dataset.bgMode, hasSrc: !!el('bgvideo').getAttribute('src'), display: el('bgvideo').style.display, paused: el('bgvideo').paused };

    S.bgMode = 'image'; S.img = ''; S.imgKey = ''; window.__sp.applyBackground();
    await new Promise(r2 => setTimeout(r2, 900));
    r.imageFallback = { data: document.body.dataset.bgMode, mode: S.bgMode };

    api.ensurePlaying();
    window.__spApplyBg();
    await new Promise(r2 => setTimeout(r2, 60));
    r.api = { hasApply: typeof api.applyBackground === 'function', hasEnsure: typeof api.ensurePlaying === 'function', hasPlay: typeof api.playVideoSrc === 'function' };
    r.moduleDebug = window.__spDebug().moduleDebug.wallpaper;

    Object.assign(S, orig);
    window.SPCore.save();
    window.__sp.applyBackground();
    await new Promise(r2 => setTimeout(r2, 600));
    r.restored = { data: document.body.dataset.bgMode, mode: S.bgMode };
    r.errors = window.__errors.slice(0, 8);
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
