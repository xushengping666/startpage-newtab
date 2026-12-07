// Dock 放大探针：窗口尺寸、Dock/tile 位置、mouseenter/mousemove 后的 transform 与 nametip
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
  await new Promise(r => setTimeout(r, 2500));
  const out = await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const dock = document.getElementById('dock');
    const info = () => {
      const tiles = Array.from(dock.querySelectorAll('.tile')).slice(0, 3).map(t => {
        const r = t.getBoundingClientRect();
        return { left: Math.round(r.left), width: Math.round(r.width), center: Math.round(r.left + r.width / 2), transform: t.style.transform };
      });
      const tip = document.querySelector('.nametip');
      return { rect: dock.getBoundingClientRect().toJSON(), tiles, tip: tip ? { cls: tip.className, text: tip.textContent, left: tip.style.left } : null, w: innerWidth, h: innerHeight };
    };
    const m0 = info();
    const first = dock.querySelector('.tile');
    const r0 = first.getBoundingClientRect();
    const cx = r0.left + r0.width / 2;
    dock.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, clientX: cx }));
    dock.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: cx }));
    await sleep(220);
    const m1 = info();
    dock.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
    await sleep(100);
    const m2 = info();
    return JSON.stringify({ mode: document.querySelector('.mode-card.on') ? document.querySelector('.mode-card.on').id : '', reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, cx, m0, m1, m2 }, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
