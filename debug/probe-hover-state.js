// 深色样式三：选中态按钮 hover 的颜色验证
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
  await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('mode3').click(); await sleep(350);
    document.getElementById('mImg').click(); await sleep(250);
    document.getElementById('tDark').click(); await sleep(450);
    document.getElementById('gear').click(); await sleep(500);
  })()`);
  const info = JSON.parse(await ev(c, `(() => {
    const btn = document.getElementById('mImg');
    const r = btn.getBoundingClientRect();
    const cs = getComputedStyle(btn);
    return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2, color: cs.color, bg: cs.backgroundColor, on: btn.classList.contains('on') });
  })()`));
  await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: info.x, y: info.y });
  await new Promise(r => setTimeout(r, 180));
  const hover = JSON.parse(await ev(c, `(() => {
    const btn = document.getElementById('mImg');
    const cs = getComputedStyle(btn);
    return JSON.stringify({ hover: btn.matches(':hover'), color: cs.color, bg: cs.backgroundColor });
  })()`));
  console.log(JSON.stringify({ before: info, hover }, null, 2));
  const shot = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/tmp/hover-state.png', Buffer.from(shot.data, 'base64'));
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
