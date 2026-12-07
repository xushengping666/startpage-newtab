// 选中态按钮颜色验证：样式三设置页壁纸模式按钮
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';
const fs = require('fs');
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
  await new Promise(r => setTimeout(r, 1800));
  const out = await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const m3 = document.getElementById('mode3'); if (m3) { m3.click(); await sleep(350); }
    const gear = document.getElementById('gear'); if (gear) { gear.click(); await sleep(500); }
    const imgBtn = document.getElementById('mImg'); if (imgBtn) { imgBtn.click(); await sleep(250); }
    const darkBtn = document.getElementById('tDark'); if (darkBtn) { darkBtn.click(); await sleep(450); }
    const btn = document.getElementById('mImg') || document.querySelector('#pnlMain button.on');
    if (!btn) return JSON.stringify({ error: 'no button' });
    const cs = getComputedStyle(btn);
    const root = getComputedStyle(document.documentElement);
    return JSON.stringify({
      id: btn.id, on: btn.classList.contains('on'), color: cs.color, bg: cs.backgroundColor,
      primary: root.getPropertyValue('--monet-primary').trim(),
      onPrimary: root.getPropertyValue('--monet-on-primary').trim(),
      light: document.body.classList.contains('light')
    }, null, 2);
  })()`);
  console.log(out);
  const shot = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/tmp/selected-btn.png', Buffer.from(shot.data, 'base64'));
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
