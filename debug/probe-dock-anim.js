// 只读探针：手动给 Dock 图标加 press，观察 tilebounce 是否运行与关键帧位移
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
    const anims0 = tile.getAnimations().map(a => ({ name: a.animationName || '', state: a.playState }));
    tile.classList.add('press');
    const anims = tile.getAnimations().map(a => ({ name: a.animationName || '', dur: a.effect && a.effect.getTiming().duration, state: a.playState }));
    const t0 = getComputedStyle(tile).transform;
    await new Promise(r => setTimeout(r, 120));
    const t1 = getComputedStyle(tile).transform;
    await new Promise(r => setTimeout(r, 300));
    const t2 = getComputedStyle(tile).transform;
    await new Promise(r => setTimeout(r, 800));
    const finished = tile.getAnimations().map(a => ({ name: a.animationName || '', state: a.playState, time: a.currentTime }));
    const t3 = getComputedStyle(tile).transform;
    tile.classList.remove('press');
    return JSON.stringify({ anims0, anims, t0, t1, t2, finished, t3 }, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
