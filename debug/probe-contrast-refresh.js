// 对比度刷新验证：换壁纸与切换深浅后 bg-light / 时钟颜色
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
  await c.send('Page.navigate', { url: EXT });
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp');
  await new Promise(r => setTimeout(r, 2200));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const state = () => ({ bgLight: document.body.classList.contains('bg-light'), clock: getComputedStyle(document.querySelector('.clock')).color, mode: S.bgMode, theme: S.theme });
    const orig = { bgMode: S.bgMode, theme: S.theme, weId: S.weId };
    let validWeId = S.weId || localStorage.getItem('sp.we.bootFrameId') || localStorage.getItem('sp.we.bootThumbId') || '';
    try { const m = JSON.parse(localStorage.getItem('sp.monet') || '{}'); validWeId = validWeId || (m.sig && m.sig.weId) || ''; } catch (e) {}
    const r = { start: state(), ids: { validWeId: validWeId, frameId: localStorage.getItem('sp.we.bootFrameId'), thumbId: localStorage.getItem('sp.we.bootThumbId'), monetWeId: (function(){ try { return (JSON.parse(localStorage.getItem('sp.monet')||'{}').sig||{}).weId || ''; } catch(e) { return ''; } })() } };

    S.bgMode = 'grad'; window.__sp.applyBackground(); await sleep(350);
    r.grad = state();

    S.bgMode = 'we'; S.weId = validWeId; window.__sp.applyBackground(); await sleep(1400);
    r.weAgain = state();

    document.getElementById('tLight').click();
    await sleep(500);
    r.light = state();

    document.getElementById('tDark').click();
    await sleep(500);
    r.dark = state();

    Object.assign(S, orig);
    window.SPCore.save();
    window.__sp.applyBackground(); window.__sp.applyTheme();
    await sleep(900);
    r.restored = state();
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
