// 图片 ARGB 缓存冒烟：写入端 __spQuantizeSmall、签名一致性、读端命中/未命中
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
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__errors = [];
    window.addEventListener('error', e => window.__errors.push(String(e.message || e)));
    window.addEventListener('unhandledrejection', e => window.__errors.push('unhandled: ' + String(e.reason)));
  ` });
  await c.send('Page.navigate', { url: EXT });
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.wallpaper');
  // 等入场动画结束（intro 3600ms），避免 __applyMonet 复用 lastArgb 提前返回
  await new Promise(r => setTimeout(r, 4300));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const orig = { img: S.img, imgKey: S.imgKey, bgMode: S.bgMode, monet: S.monet };
    const cacheKeys = ['sp.imgArgb', 'sp.bootImage', 'sp.bootImageId', 'sp.bootImageThumb', 'sp.bootImageThumbId'];
    const cacheOrig = {};
    cacheKeys.forEach(k => { cacheOrig[k] = localStorage.getItem(k); });
    const M = window.MCU;
    const origQ = M && M.QuantizerCelebi ? M.QuantizerCelebi.quantize : null;
    let calls = 0;
    const r = {};

    try {
      // 生成 8×8 纯色测试图，走图片模式写入端
      const c = document.createElement('canvas'); c.width = 8; c.height = 8;
      const g = c.getContext('2d'); g.fillStyle = '#3366cc'; g.fillRect(0, 0, 8, 8);
      const url = c.toDataURL('image/png');

      S.imgKey = ''; S.img = url; S.bgMode = 'image'; S.monet = true;
      window.SPCore.save();
      window.__sp.applyBackground();
      await new Promise(r2 => setTimeout(r2, 900));

      const expectSig = 'f:' + S.img.length + ':' + S.img.slice(-18);
      const raw = JSON.parse(localStorage.getItem('sp.imgArgb') || 'null');
      r.hasQuantizeFn = typeof window.__spQuantizeSmall === 'function';
      r.stored = !!raw;
      r.sigMatch = !!(raw && raw.sig === expectSig);
      r.argbNonZero = !!(raw && raw.argb);

      // 命中缓存：QuantizerCelebi 不应被调用
      if (origQ) M.QuantizerCelebi.quantize = function () { calls++; return origQ.apply(this, arguments); };
      calls = 0;
      window.__applyMonet(true);
      await new Promise(r2 => setTimeout(r2, 120));
      r.hitCalls = calls;

      // 故意写错签名：应重新量化（calls > 0）
      localStorage.setItem('sp.imgArgb', JSON.stringify({ sig: 'wrong-sig', argb: 0xFF00FF00 }));
      calls = 0;
      window.__applyMonet(true);
      await new Promise(r2 => setTimeout(r2, 350));
      r.missCalls = calls;

      r.monetPrimary = getComputedStyle(document.documentElement).getPropertyValue('--monet-primary').trim();
      r.errors = window.__errors.slice(0, 8);
    } catch (e) {
      r.testError = String((e && e.message) || e);
    } finally {
      // 恢复打桩、设置与所有被改写的缓存键
      if (origQ) M.QuantizerCelebi.quantize = origQ;
      Object.assign(S, orig);
      window.SPCore.save();
      cacheKeys.forEach(k => {
        if (cacheOrig[k] === null) localStorage.removeItem(k);
        else localStorage.setItem(k, cacheOrig[k]);
      });
      window.__sp.applyBackground();
      await new Promise(r2 => setTimeout(r2, 500));
      r.restoredMode = document.body.dataset.bgMode;
    }
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
