// 调试辅助：切换扩展样式模式并持久化（node switch-mode.js mode1|mode2|mode3）
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';
const MODE = process.argv[2] || 'mode1';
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
(async () => {
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable');
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) {
    if (await ev(c, 'document.readyState === "complete" && !!window.__sp').catch(() => false)) break;
    await new Promise(r => setTimeout(r, 50));
  }
  await new Promise(r => setTimeout(r, 1200));
  const out = await ev(c, `(async () => {
    const m = document.getElementById(${JSON.stringify(MODE)});
    if (m) m.click();
    await new Promise(r => setTimeout(r, 400));
    return JSON.stringify({ mode: window.SPCore.S.mode, body: document.body.className, html: document.documentElement.className });
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
