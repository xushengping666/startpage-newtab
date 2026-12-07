// 真实点击探针：临时把 href 改成 javascript:void(0)，避免跳转，观察 click 后的 press/动画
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
  await new Promise(r => setTimeout(r, 1800));
  const out = await ev(c, `(async () => {
    const tile = document.querySelector('#dock .tile');
    if (!tile) return JSON.stringify({ error: 'no tile' });
    const orig = tile.getAttribute('href');
    tile.setAttribute('href', 'javascript:void(0)');
    const snap = () => ({
      press: tile.classList.contains('press'),
      introDone: document.body.classList.contains('intro-tiles-done'),
      intro: document.body.classList.contains('intro'),
      anims: tile.getAnimations().map(a => ({ name: a.animationName || '', state: a.playState, dur: a.effect && a.effect.getTiming().duration })),
      transform: getComputedStyle(tile).transform
    });
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    tile.click();
    const s0 = snap();
    await new Promise(r => setTimeout(r, 120));
    const s1 = snap();
    await new Promise(r => setTimeout(r, 220));
    const s2 = snap();
    await new Promise(r => setTimeout(r, 800));
    const s3 = snap();
    tile.setAttribute('href', orig);
    return JSON.stringify({ reduce, s0, s1, s2, s3 }, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
