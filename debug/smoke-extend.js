// 扩展接口冒烟：register/get/list、模块 debug、__spDebug moduleDebug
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp');
  await new Promise(r => setTimeout(r, 1200));
  const out = await ev(c, `(() => {
    const M = window.SPModules;
    const before = M.list().length;
    M.register('smokeComp', {
      meta: { label: '冒烟组件' },
      init: function () { this.api = { debug: function () { return { ok: true }; } }; return this.api; },
      debug: function () { return this.api ? this.api.debug() : null; }
    });
    const comp = M.get('smokeComp');
    if (comp && comp.init) comp.init({});
    const dbg = window.__spDebug();
    const result = {
      hasRegister: typeof M.register === 'function',
      hasGet: typeof M.get === 'function',
      hasList: typeof M.list === 'function',
      before,
      after: M.list().length,
      smokeDebug: comp && comp.debug ? comp.debug() : null,
      moduleDebugSmoke: dbg.moduleDebug && dbg.moduleDebug.smokeComp,
      moduleDebugCount: dbg.moduleDebug ? Object.keys(dbg.moduleDebug).length : 0,
      errors: window.__errors.slice(0, 8)
    };
    delete M.smokeComp;
    return JSON.stringify(result, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
