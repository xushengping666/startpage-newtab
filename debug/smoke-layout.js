// 布局模块冒烟：便签默认位置、旧 weather 清理、拖动、普通模式限制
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.layout');
  await new Promise(r => setTimeout(r, 1800));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const api = window.SPModules.get('layout').api;
    const orig = { layout: JSON.parse(JSON.stringify(S.layout || {})), freeLayout: S.freeLayout, notesPinned: S.notesPinned };
    const r = { registered: window.SPModules.list().includes('layout') };

    // 便签默认位置：清空 layout，非自由布局
    S.layout = {}; S.freeLayout = false; api.applyLayout();
    const notes = document.getElementById('notes');
    r.defaultNotes = notes ? { position: notes.style.position, left: notes.style.left, top: notes.style.top, transform: notes.style.transform } : null;

    // 旧 weather 布局清理
    S.layout = { weather: { x: 10, y: 10 } }; api.applyLayout();
    r.weatherCleared = !S.layout.weather;

    // 自由布局拖动便签
    S.freeLayout = true; S.notesPinned = false; S.layout = {}; api.applyLayout();
    if (notes) {
      const rect = notes.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      notes.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: cx, clientY: cy }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: cx + 24, clientY: cy + 16 }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: cx + 24, clientY: cy + 16 }));
      r.drag = S.layout.notes || null;
    } else r.drag = null;

    // 普通模式：search 不可拖
    S.freeLayout = false; S.layout = {}; api.applyLayout();
    const search = document.querySelector('.searchwrap');
    if (search) {
      const rect = search.getBoundingClientRect();
      const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
      search.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: cx, clientY: cy }));
      window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: cx + 30, clientY: cy + 30 }));
      window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: cx + 30, clientY: cy + 30 }));
    }
    r.normalNoDrag = !S.layout.search;

    r.moduleDebug = window.__spDebug().moduleDebug.layout;
    r.errors = window.__errors.slice(0, 8);

    // 恢复
    S.layout = orig.layout; S.freeLayout = orig.freeLayout; S.notesPinned = orig.notesPinned;
    window.SPCore.save();
    api.applyLayout();
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
