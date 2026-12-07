// 图标模块冒烟：模块注册、Dock 图标、hostOf、IDB 缓存命中、刷新/归一化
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.icons');
  await new Promise(r => setTimeout(r, 2200));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const api = window.SPModules.get('icons').api;
    const r = {};

    r.registered = window.SPModules.list().includes('icons');
    r.host = api.hostOf('https://www.bilibili.com/video/BV1xx?x=1');
    r.spHost = window.__sp.hostOf('https://www.bilibili.com/video/BV1xx?x=1');

    const tiles = document.querySelectorAll('#dock .tile');
    const icons = document.querySelectorAll('#dock .tile .icon');
    const iconImgs = document.querySelectorAll('#dock .tile .icon img');
    r.dock = { tiles: tiles.length, icons: icons.length, iconImgs: iconImgs.length, shortcuts: (S.shortcuts || []).length };

    // 带 icon 的临时快捷方式：不应触发网络
    const node = api.makeIcon({ name: '测试', url: 'https://example.com', icon: 'data:image/png;base64,iVBORw0KGgo=' });
    r.makeIcon = { tag: node.className, hasImg: !!node.querySelector('img') };

    // IDB 缓存命中：预写 icon:<host>:v3，fetchIconFor 应直接返回缓存
    const key = 'icon:example.com:v3';
    const cached = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
    try {
      await window.__sp.idbPut(key, cached);
      const s = { name: '缓存测试', url: 'https://example.com', icon: '' };
      const got = await api.fetchIconFor(s);
      r.idb = { hit: got === cached, iconV: s.iconV === 2, iconSet: s.icon === cached };
    } finally {
      await window.__sp.idbDel(key);
    }

    // 刷新/归一化不抛错
    try { api.refreshSiteIcons(); r.refresh = true; } catch (e) { r.refresh = String(e.message || e); }
    try { api.normalizeIcons(); r.normalize = true; } catch (e) { r.normalize = String(e.message || e); }

    r.moduleDebug = window.__spDebug().moduleDebug.icons;
    r.errors = window.__errors.slice(0, 8);
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
