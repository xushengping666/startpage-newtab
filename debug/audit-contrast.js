// 全组件对比度审计：三样式 × 深浅主题，主界面 + 设置面板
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
  await new Promise(r => setTimeout(r, 2500));

  const out = await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const S = window.SPCore.S;
    const parse = s => { const m = /rgba?\\(([^)]+)\\)/.exec(s || ''); if (!m) return null; const p = m[1].split(',').map(parseFloat); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const rel = c => { const f = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
    const ratio = (a, b) => { const x = rel(a), y = rel(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    // fg 为 0-255，bg 为 0-1；返回 0-1
    const mix = (fg, bg) => ({ r: (fg.r / 255) * fg.a + bg.r * (1 - fg.a), g: (fg.g / 255) * fg.a + bg.g * (1 - fg.a), b: (fg.b / 255) * fg.a + bg.b * (1 - fg.a) });
    // 壁纸亮度采样（WE 缓存帧/图片）
    let wallpaper = null;
    try {
      const url = localStorage.getItem('sp.we.bootFrame') || localStorage.getItem('sp.we.bootThumb');
      if (url) { const im = new Image(); im.src = url; await new Promise(r => { im.onload = r; im.onerror = r; }); if (im.naturalWidth) wallpaper = im; }
    } catch (e) {}
    let bgImg = null;
    if (!wallpaper) { const im = document.getElementById('bgimg'); if (im && im.naturalWidth) bgImg = im; }
    if (!wallpaper) wallpaper = bgImg;
    function wallLum() {
      if (!wallpaper) return 0.35;
      try {
        const cv = document.createElement('canvas'); cv.width = 32; cv.height = 18;
        const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(wallpaper, 0, 0, 32, 18);
        const d = ctx.getImageData(0, 0, 32, 18).data; let s = 0;
        for (let i = 0; i < d.length; i += 4) s += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        return s / (d.length / 4);
      } catch (e) { return 0.35; }
    }
    const wl = wallLum();
    const wallColor = { r: Math.pow(wl + .05, 1 / 2.2), g: Math.pow(wl + .05, 1 / 2.2), b: Math.pow(wl + .05, 1 / 2.2) };
    function effBg(el) {
      let n = el, bg = null;
      while (n && n.nodeType === 1 && n !== document.body) {
        const c = parse(getComputedStyle(n).backgroundColor);
        if (c && c.a > 0.02) {
          const top = { r: c.r / 255, g: c.g / 255, b: c.b / 255, a: c.a };
          bg = bg
            ? { r: top.r * top.a + bg.r * (1 - top.a), g: top.g * top.a + bg.g * (1 - top.a), b: top.b * top.a + bg.b * (1 - top.a), a: 1 }
            : { r: top.r, g: top.g, b: top.b, a: top.a };
          if (c.a > 0.98) break;
        }
        n = n.parentElement;
      }
      if (!bg) bg = { r: wallColor.r, g: wallColor.g, b: wallColor.b, a: 1 };
      if (bg.a < 0.98) {
        bg = { r: bg.r * bg.a + wallColor.r * (1 - bg.a), g: bg.g * bg.a + wallColor.g * (1 - bg.a), b: bg.b * bg.a + wallColor.b * (1 - bg.a), a: 1 };
      }
      return bg;
    }
    function check(name, el, min) {
      if (!el || !el.getBoundingClientRect().width) return null;
      const cs = getComputedStyle(el);
      const fg = parse(cs.color); if (!fg) return null;
      const bg = effBg(el);
      const r = ratio(mix(fg, bg), bg);
      return { name, color: cs.color, bg: 'rgb(' + Math.round(bg.r * 255) + ',' + Math.round(bg.g * 255) + ',' + Math.round(bg.b * 255) + ')', ratio: +r.toFixed(2), min, pass: r >= min };
    }
    const rows = [];
    function add(name, sel, min, pseudo) {
      const el = document.querySelector(sel); if (!el) return;
      if (pseudo) {
        const cs = getComputedStyle(el, pseudo); const fg = parse(cs.color); if (!fg) return;
        const bg = effBg(el); const r = ratio(mix(fg, bg), bg);
        rows.push({ name, color: cs.color, bg: 'rgb(' + Math.round(bg.r * 255) + ',' + Math.round(bg.g * 255) + ',' + Math.round(bg.b * 255) + ')', ratio: +r.toFixed(2), min, pass: r >= min });
        return;
      }
      const row = check(name, el, min); if (row) rows.push(row);
    }
    const modes = ['mode1','mode2','mode3'];
    const themes = ['dark','light'];
    const results = {};
    for (const m of modes) {
      const mb = document.getElementById(m); if (mb) { mb.click(); await sleep(350); }
      for (const th of themes) {
        const tb = document.getElementById(th === 'dark' ? 'tDark' : 'tLight');
        if (tb) { tb.click(); await sleep(450); }
        rows.length = 0;
        add('搜索输入', 'form.search input', 4.5);
        add('搜索占位', 'form.search input', 4.5, '::placeholder');
        add('时钟', '.clock', 3);
        add('日期', '.date', 4.5);
        add('天气主', '#weather .w-main', 3);
        add('天气城市', '#weather .w-city', 4.5);
        add('天气预报', '#weather .w-days', 4.5);
        add('便签标题', '#notes .note-title', 4.5);
        add('便签正文', '#noteBox', 4.5);
        add('便签占位', '#noteBox', 4.5, '::placeholder');
        add('Dock名称', '#dock .tile span', 4.5);
        add('播放器标题', '.np .title', 4.5);
        add('播放器艺人', '.np .artist', 4.5);
        add('会话按钮', '.sessbtn', 4.5);
        add('会话数字', '.sess-count', 4.5);
        results[m + '-' + th] = rows.slice();
      }
    }
    // 设置面板
    const gear = document.getElementById('gear'); if (gear) { gear.click(); await sleep(500); }
    const panelRows = [];
    const pAdd = (name, sel, min) => { const el = document.querySelector(sel); if (!el) return; const cs = getComputedStyle(el); const fg = parse(cs.color); if (!fg) return; const bg = effBg(el); const r = ratio(mix(fg, bg), bg); panelRows.push({ name, color: cs.color, bg: 'rgb(' + Math.round(bg.r * 255) + ',' + Math.round(bg.g * 255) + ',' + Math.round(bg.b * 255) + ')', ratio: +r.toFixed(2), min, pass: r >= min }); };
    pAdd('设置导航', '#pnlNav a', 4.5);
    pAdd('设置标题', '#pnlMain .grp-title', 4.5);
    pAdd('设置标签', '#pnlMain .lab', 4.5);
    pAdd('设置按钮', '#pnlMain button', 4.5);
    pAdd('设置输入', '#pnlMain input[type=text]', 4.5);
    pAdd('设置下拉', '#pnlMain select', 4.5);
    pAdd('设置说明', '#pnlMain .hint', 4.5);
    document.getElementById('pnlClose') && document.getElementById('pnlClose').click();
    return JSON.stringify({ wallLum: +wl.toFixed(3), results, panel: panelRows }, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
