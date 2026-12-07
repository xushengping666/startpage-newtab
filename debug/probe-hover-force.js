// 强制 :hover 验证样式三选中按钮的背景/文字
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
  await c.send('DOM.enable');
  await c.send('CSS.enable');
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) {
    if (await ev(c, 'document.readyState === "complete" && !!window.__sp').catch(() => false)) break;
    await new Promise(r => setTimeout(r, 50));
  }
  await new Promise(r => setTimeout(r, 1800));
  await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('mode3').click(); await sleep(350);
    document.getElementById('mImg').click(); await sleep(250);
    document.getElementById('tDark').click(); await sleep(450);
    document.getElementById('gear').click(); await sleep(500);
  })()`);
  const doc = await c.send('DOM.getDocument');
  const node = await c.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#mImg' });
  await c.send('CSS.forcePseudoState', { nodeId: node.nodeId, forcedPseudoClasses: ['hover'] });
  await new Promise(r => setTimeout(r, 100));
  const out = await ev(c, `(() => {
    const btn = document.getElementById('mImg');
    const cs = getComputedStyle(btn);
    return JSON.stringify({ hoverForced: btn.matches(':hover'), on: btn.classList.contains('on'), color: cs.color, bg: cs.backgroundColor }, null, 2);
  })()`);
  console.log(out);
  await c.send('CSS.forcePseudoState', { nodeId: node.nodeId, forcedPseudoClasses: [] });
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
