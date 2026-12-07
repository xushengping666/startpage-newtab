// 启动取色时间线：采样 --monet-surface-high、--glass-fill、搜索框背景与 body class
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
  await c.send('Runtime.enable');
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__trace = [];
    var __iv = setInterval(function () {
      try {
        var cs = getComputedStyle(document.documentElement);
        var sf = document.getElementById('sf'); var dock = document.getElementById('dock');
        var sfs = sf ? getComputedStyle(sf) : null;
        window.__trace.push({
          t: Math.round(performance.now()),
          mh: cs.getPropertyValue('--monet-surface-high').trim(),
          gf: getComputedStyle(document.body).getPropertyValue("--glass-fill").trim(), glassVar: getComputedStyle(document.documentElement).getPropertyValue("--glass").trim(),
          sfBg: sfs ? sfs.backgroundColor : null,
          sfBd: sfs ? (sfs.backdropFilter || sfs.webkitBackdropFilter) : null, dockBd: dock ? (getComputedStyle(dock).backdropFilter || getComputedStyle(dock).webkitBackdropFilter) : null, dockBg: dock ? getComputedStyle(dock).backgroundColor : null,
          body: document.body ? document.body.className : '', html: document.documentElement.className,
          bootLight: document.documentElement.dataset.bootLight || "", spBoot: document.documentElement.classList.contains("sp-booting")
        });
      } catch (e) {}
    }, 16);
    setTimeout(function () { clearInterval(__iv); }, 3200);
    window.__monetSig = function () {
      try { var m = JSON.parse(localStorage.getItem('sp.monet') || 'null'); return m && m.sig; } catch (e) { return null; }
    };
    window.__settings = function () {
      try { var s = JSON.parse(localStorage.getItem('startpage.v2') || '{}'); return { theme: s.theme, mode: s.mode, monet: s.monet, glassMode: s.glassMode, bgMode: s.bgMode, weId: s.weId ? 'yes' : '' }; } catch (e) { return null; }
    };
  ` });
  await c.send('Page.navigate', { url: EXT });
  await new Promise(r => setTimeout(r, 3800));
  const out = await ev(c, `(() => {
    var tr = window.__trace || [];
    var changes = [];
    for (var i = 1; i < tr.length; i++) {
      var a = tr[i - 1], b = tr[i];
      if (a.mh !== b.mh || a.gf !== b.gf || a.sfBg !== b.sfBg || a.body !== b.body) changes.push({ from: a, to: b });
    }
    return JSON.stringify({ settings: window.__settings(), sig: window.__monetSig(), samples: tr.length, first: tr[0], last: tr[tr.length - 1], changes: changes.slice(0, 12) }, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
