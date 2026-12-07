// 设置面板深色对比度：标题 / 导航 / 标签 / 按钮 / 说明 / 页脚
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
  const themeId = process.argv[2] === 'light' ? 'tLight' : 'tDark';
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
    document.getElementById('mode3').click(); await sleep(350);
    document.getElementById(${JSON.stringify(themeId)}).click(); await sleep(450);
    document.getElementById('gear').click(); await sleep(500);
    const imgBtn = document.getElementById('mImg'); if (imgBtn) { imgBtn.click(); await sleep(250); }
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
    function check(name, el, min) {
      if (!el) return { name, missing: true };
      const cs = getComputedStyle(el);
      const fg = parse(cs.color); if (!fg) return { name, missing: true };
      const bg = effBg(el);
      const r = ratio(mix(fg, bg), bg);
      return { name, color: cs.color, bg: 'rgb(' + Math.round(bg.r * 255) + ',' + Math.round(bg.g * 255) + ',' + Math.round(bg.b * 255) + ')', ratio: +r.toFixed(2), min, pass: r >= min };
    }
    const rows = [];
    rows.push(check('标题', document.getElementById('s-bg'), 3));
    rows.push(check('导航选中', document.querySelector('#pnlNav a.on'), 4.5));
    rows.push(check('导航未选', document.querySelector('#pnlNav a:not(.on)'), 4.5));
    rows.push(check('模式标签', document.querySelector('#s-bg + .row .lab, .row .lab'), 4.5));
    rows.push(check('未选按钮', document.getElementById('mGrad'), 4.5));
    rows.push(check('选中按钮', document.getElementById('mImg'), 4.5));
    rows.push(check('说明文字', document.querySelector('.tip'), 4.5));
    rows.push(check('页脚', document.querySelector('.pnl-foot'), 4.5));
    rows.push(check('关闭按钮', document.getElementById('pnlClose'), 3));
    return JSON.stringify({ light: document.body.classList.contains('light'), rows }, null, 2);
  })()`);
  console.log(out);
  const shot = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/tmp/settings-contrast.png', Buffer.from(shot.data, 'base64'));
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
