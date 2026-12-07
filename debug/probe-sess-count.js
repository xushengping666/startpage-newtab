// 会话数字徽标：样式二深浅主题对比度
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
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const parse = s => { const m = /rgba?\\(([^)]+)\\)/.exec(s || ''); if (!m) return null; const p = m[1].split(',').map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const rel = c => { const f = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const ratio = (a, b) => { const x = rel(a), y = rel(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const mix = (fg, bg) => ({ r: (fg.r / 255) * fg.a + bg.r * (1 - fg.a), g: (fg.g / 255) * fg.a + bg.g * (1 - fg.a), b: (fg.b / 255) * fg.a + bg.b * (1 - fg.a) });
    function effBg(el) {
      let n = el, bg = null;
      while (n && n.nodeType === 1 && n !== document.body) {
        const c = parse(getComputedStyle(n).backgroundColor);
        if (c && c.a > 0.02) {
          const top = { r: c.r / 255, g: c.g / 255, b: c.b / 255, a: c.a };
          bg = bg ? { r: top.r * top.a + bg.r * (1 - top.a), g: top.g * top.a + bg.g * (1 - top.a), b: top.b * top.a + bg.b * (1 - top.a), a: 1 } : { r: top.r, g: top.g, b: top.b, a: top.a };
          if (c.a > 0.98) break;
        }
        n = n.parentElement;
      }
      if (!bg) bg = { r: .11, g: .11, b: .13, a: 1 };
      return bg;
    }
    const res = {};
    for (const m of ['mode1','mode2','mode3']) {
      document.getElementById(m).click(); await sleep(350);
      for (const th of ['dark','light']) {
        document.getElementById(th === 'dark' ? 'tDark' : 'tLight').click(); await sleep(400);
        const el = document.getElementById('sessCount');
        if (!el) { res[m + '-' + th] = { missing: true }; continue; }
        const cs = getComputedStyle(el); const fg = parse(cs.color); const bg = effBg(el);
        const r = ratio(mix(fg, bg), bg);
        res[m + '-' + th] = { color: cs.color, bg: 'rgb(' + Math.round(bg.r * 255) + ',' + Math.round(bg.g * 255) + ',' + Math.round(bg.b * 255) + ')', ratio: +r.toFixed(2), display: cs.display, parent: getComputedStyle(el.parentElement).display };
      }
    }
    window.__applyMonet(false);
    for (const m of ['mode1','mode2','mode3']) {
      document.getElementById(m).click(); await sleep(350);
      for (const th of ['dark','light']) {
        document.getElementById(th === 'dark' ? 'tDark' : 'tLight').click(); await sleep(400);
        const el = document.getElementById('sessCount');
        if (!el) { res['off-' + m + '-' + th] = { missing: true }; continue; }
        const cs = getComputedStyle(el); const fg = parse(cs.color); const bg = effBg(el);
        const r = ratio(mix(fg, bg), bg);
        res['off-' + m + '-' + th] = { color: cs.color, bg: 'rgb(' + Math.round(bg.r * 255) + ',' + Math.round(bg.g * 255) + ',' + Math.round(bg.b * 255) + ')', ratio: +r.toFixed(2) };
      }
    }
    window.__applyMonet(true);
    return JSON.stringify(res, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
