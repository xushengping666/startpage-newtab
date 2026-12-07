// 对比度实测：采样壁纸/背景亮度，计算搜索、时钟、日期、天气文字的近似对比度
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
  await new Promise(r => setTimeout(r, 5000));
  const out = await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    function lum(r, g, b) { return { r: r / 255, g: g / 255, b: b / 255 }; }
    function relL(c) { const f = v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); }
    function ratio(fg, bg) { const a = relL(fg), b = relL(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }
    function parseColor(s) { const m = /rgba?\\(([^)]+)\\)/.exec(s || ''); if (!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }

    // 采样源：WE 缓存帧 → 图片 → 视频 → 渐变
    let src = null, srcKind = '';
    try {
      const frame = localStorage.getItem('sp.we.bootFrame') || localStorage.getItem('sp.we.bootThumb');
      if (frame) { src = new Image(); src.src = frame; srcKind = 'we-frame'; }
    } catch (e) {}
    if (!src) { const im = document.getElementById('bgimg'); if (im && im.naturalWidth) { src = im; srcKind = 'image'; } }
    if (!src) { const v = document.getElementById('bgvideo'); if (v && v.videoWidth) { src = v; srcKind = 'video'; } }
    if (!src) return JSON.stringify({ error: 'no sample source' });
    if (src.tagName === 'IMG' && !src.complete) {
      await new Promise(res => { src.onload = res; src.onerror = res; });
    }
    try { if (src.decode) await src.decode(); } catch (e) {}

    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    // 按 cover 铺满视口绘制
    const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
    ctx.drawImage(src, 0, 0, 96, 96);
    const data = ctx.getImageData(0, 0, 96, 96).data;
    const srcInfo = { tag: src.tagName, nw: src.naturalWidth || src.videoWidth || 0, nh: src.naturalHeight || src.videoHeight || 0, srcLen: (src.src || '').length, px: [data[0], data[1], data[2], data[3]] };
    let gsum = 0; for (let i = 0; i < data.length; i += 4) gsum += relL(lum(data[i], data[i+1], data[i+2]));
    const globalL = gsum / (data.length / 4);
    function areaLum(el) {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const x0 = Math.max(0, Math.floor(r.left / window.innerWidth * 96));
      const x1 = Math.min(95, Math.ceil(r.right / window.innerWidth * 96));
      const y0 = Math.max(0, Math.floor(r.top / window.innerHeight * 96));
      const y1 = Math.min(95, Math.ceil(r.bottom / window.innerHeight * 96));
      let sum = 0, n = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = (y * 96 + x) * 4;
        sum += relL(lum(data[i], data[i + 1], data[i + 2])); n++;
      }
      return n ? sum / n : null;
    }
    const items = [];
    function add(name, el, minRatio) {
      if (!el) return;
      const cs = getComputedStyle(el);
      const fg0 = parseColor(cs.color);
      const bgL = areaLum(el);
      if (!fg0 || bgL === null) return;
      // 文字色按 alpha 合成到背景亮度上（近似）
      const bgc = { r: Math.pow(bgL + .05, 1 / 2.2) * 255, g: Math.pow(bgL + .05, 1 / 2.2) * 255, b: Math.pow(bgL + .05, 1 / 2.2) * 255 };
      const fg = { r: (fg0.r * fg0.a + bgc.r * (1 - fg0.a)) / 255, g: (fg0.g * fg0.a + bgc.g * (1 - fg0.a)) / 255, b: (fg0.b * fg0.a + bgc.b * (1 - fg0.a)) / 255 };
      items.push({ name, color: cs.color, bgL: +bgL.toFixed(3), ratio: +ratio(fg, { r: Math.pow(bgL + .05, 1 / 2.2), g: Math.pow(bgL + .05, 1 / 2.2), b: Math.pow(bgL + .05, 1 / 2.2) }).toFixed(2), min: minRatio });
    }
    add('search', document.querySelector('form.search input'), 4.5);
    add('search-placeholder', document.querySelector('form.search input'), 4.5);
    add('clock', document.querySelector('.clock'), 3);
    add('date', document.querySelector('.date'), 4.5);
    add('weather-main', document.querySelector('#weather .w-main'), 3);
    add('weather-city', document.querySelector('#weather .w-city'), 4.5);
    add('note-title', document.querySelector('#notes .note-title'), 4.5);
    return JSON.stringify({ srcKind, srcInfo, globalL: +globalL.toFixed(3), mode: window.SPCore.S.mode, theme: window.SPCore.S.theme, bgLight: document.body.classList.contains('bg-light'), items }, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
