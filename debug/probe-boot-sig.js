// 启动 Monet 缓存签名验证：篡改 sig 后刷新，应不再应用旧色板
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
  await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__trace = [];
    var __iv = setInterval(function () {
      try {
        window.__trace.push({
          t: Math.round(performance.now()),
          html: document.documentElement.className,
          mh: getComputedStyle(document.documentElement).getPropertyValue("--monet-surface-high").trim(), bodyMh: getComputedStyle(document.body).getPropertyValue("--monet-surface-high").trim(), gf: getComputedStyle(document.body).getPropertyValue("--glass-fill").trim()
        });
      } catch (e) {}
    }, 50);
    setTimeout(function () { clearInterval(__iv); }, 2500);
  ` });
  await c.send('Page.navigate', { url: EXT });
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp');
  const orig = await ev(c, `localStorage.getItem('sp.monet')`);
  await ev(c, `(function () {
    var m = JSON.parse(localStorage.getItem('sp.monet') || '{}');
    if (m.sig) m.sig.bgMode = 'image';
    localStorage.setItem('sp.monet', JSON.stringify(m));
    return m.sig;
  })()`);
  await c.send('Page.reload', { ignoreCache: true });
  await new Promise(r => setTimeout(r, 3000));
  const out = await ev(c, `(() => {
    var tr = window.__trace || [];
    return JSON.stringify({ samples: tr.length, first: tr.slice(0, 6), hasCached: tr.some(function (x) { return x.html.indexOf('monet-cached') >= 0; }), hasBoot: tr.some(function (x) { return x.html.indexOf('monet-boot') >= 0; }) }, null, 2);
  })()`);
  console.log(out);
  await ev(c, `localStorage.setItem('sp.monet', ${JSON.stringify(orig)})`);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
