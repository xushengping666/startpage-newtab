// 诊断 WE 缓存帧解码与搜索区域亮度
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
    const S = window.SPCore.S;
    const frame = localStorage.getItem('sp.we.bootFrame') || '';
    const thumb = localStorage.getItem('sp.we.bootThumb') || '';
    const url = frame || thumb;
    const result = { mode: S.bgMode, weId: S.weId ? 'yes' : '', frameLen: frame.length, thumbLen: thumb.length, bgLight: document.body.classList.contains('bg-light') };
    if (!url) return JSON.stringify(result);
    const img = new Image();
    img.src = url;
    await new Promise(res => { img.onload = res; img.onerror = res; });
    result.img = { nw: img.naturalWidth, nh: img.naturalHeight, complete: img.complete };
    if (!img.naturalWidth) return JSON.stringify(result);
    const form = document.getElementById('sf');
    const rect = form ? form.getBoundingClientRect() : { left: 0, top: 0, width: 680, height: 60 };
    result.rect = { l: rect.left, t: rect.top, w: rect.width, h: rect.height };
    const vw = innerWidth, vh = innerHeight, sw = img.naturalWidth, sh = img.naturalHeight;
    const scale = Math.max(vw / sw, vh / sh);
    const dw = sw * scale, dh = sh * scale, ox = (vw - dw) / 2, oy = (vh - dh) / 2;
    const sx = Math.max(0, (rect.left - ox) / scale), sy = Math.max(0, (rect.top - oy) / scale);
    const sWidth = Math.min(sw - sx, Math.max(1, rect.width / scale)), sHeight = Math.min(sh - sy, Math.max(1, rect.height / scale));
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 14;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, 40, 14);
    const d = ctx.getImageData(0, 0, 40, 14).data;
    let sum = 0; for (let i = 0; i < d.length; i += 4) sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    result.lum = +(sum / (d.length / 4)).toFixed(3);
    // thumb 采样
    const timg = new Image();
    if (thumb) { timg.src = thumb; await new Promise(res => { timg.onload = res; timg.onerror = res; }); }
    if (timg.naturalWidth) {
      const tcv = document.createElement('canvas'); tcv.width = 16; tcv.height = 16;
      const tctx = tcv.getContext('2d'); tctx.drawImage(timg, 0, 0, 16, 16);
      const td = tctx.getImageData(0, 0, 16, 16).data; let ts = 0;
      for (let i = 0; i < td.length; i += 4) ts += (0.2126 * td[i] + 0.7152 * td[i + 1] + 0.0722 * td[i + 2]) / 255;
      result.thumbLum = +(ts / (td.length / 4)).toFixed(3);
    }
    result.monetPrimary = getComputedStyle(document.documentElement).getPropertyValue('--monet-primary').trim();
    try { result.cached = JSON.parse(localStorage.getItem('sp.monet') || 'null'); } catch (e) {}
    return JSON.stringify(result, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
