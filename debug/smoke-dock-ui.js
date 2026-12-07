// Dock UI 冒烟：模块注册、图标/添加按钮渲染、尺寸 CSS 变量、debug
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.dockUi');
  await new Promise(r => setTimeout(r, 2200));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const api = window.SPModules.get('dockUi').api;
    const root = document.documentElement;
    const orig = { dockAlpha: S.dockAlpha, dockSize: S.dockSize, dockSize2: S.dockSize2, dockSize3: S.dockSize3 };
    const r = {};

    r.registered = window.SPModules.list().includes('dockUi');
    r.render = {
      tiles: document.querySelectorAll('#dock .tile').length,
      add: document.querySelectorAll('#dock .addbtn').length,
      shortcuts: (S.shortcuts || []).length
    };

    // paintDock 重建
    api.paintDock();
    r.repaint = { tiles: document.querySelectorAll('#dock .tile').length, add: document.querySelectorAll('#dock .addbtn').length };

    // 尺寸变量
    S.dockAlpha = 55; S.dockSize = 64; S.dockSize2 = 40; S.dockSize3 = 72;
    api.applyDock();
    r.vars = {};
    ['--dock-dark','--dock-light','--dock-icon-size','--dock-gap','--dock-icon-size-2','--dock-gap-2','--dock-icon-size-3','--dock-gap-3'].forEach(k => {
      r.vars[k] = getComputedStyle(root).getPropertyValue(k).trim();
    });
    r.dockVal = (document.getElementById('dockVal') || {}).textContent || null;

    Object.assign(S, orig);
    api.applyDock();
    r.restored = { alpha: getComputedStyle(root).getPropertyValue('--dock-dark').trim(), size: getComputedStyle(root).getPropertyValue('--dock-icon-size').trim() };

    r.moduleDebug = window.__spDebug().moduleDebug.dockUi;
    r.errors = window.__errors.slice(0, 8);
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
