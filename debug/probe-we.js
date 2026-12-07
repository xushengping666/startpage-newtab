// WE 状态探针：画布数量、weStage 内容、__spWeDebug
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
(async () => {
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable');
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) {
    if (await ev(c, 'document.readyState === "complete" && !!window.__sp').catch(() => false)) break;
    await new Promise(r => setTimeout(r, 50));
  }
  const snap = async (label, ms) => {
    await new Promise(r => setTimeout(r, ms));
    return JSON.parse(await ev(c, `(() => {
      var st = document.getElementById('weStage');
      var dbg = null; try { dbg = window.__spWeDebug(); } catch (e) {}
      return JSON.stringify({ label: ${JSON.stringify(label)}, canvas: st ? st.querySelectorAll('canvas').length : -1, stage: st ? st.innerHTML.slice(0, 160) : '', display: st ? st.style.display : '', dbg: dbg });
    })()`));
  };
  const a = await snap('2s', 2000);
  const b = await snap('8s', 6000);
  console.log(JSON.stringify({ a, b }, null, 2));
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
