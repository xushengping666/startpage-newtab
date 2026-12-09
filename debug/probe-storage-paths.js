// 图片/视频 IDB 成功路径与启动静帧写入探针
// 会临时覆盖调试 profile 的 bgimage/bgvideo 与 sp.bootImage*/sp.bootVideo*，结束时恢复原值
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
const sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = [];
function check(name, ok, extra) { checks.push({ name, ok: !!ok, extra: extra === undefined ? null : extra }); }
(async () => {
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Network.enable'); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 240; i++) { if (await ev(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPCore').catch(() => false)) break; await sleep(50); }
  await sleep(4000);

  const saved = JSON.parse(await ev(c, `(async () => {
    window.__stOrig = {
      img: SPCore.S.img, imgKey: SPCore.S.imgKey, bgMode: SPCore.S.bgMode,
      bootImage: localStorage.getItem('sp.bootImage'), bootImageId: localStorage.getItem('sp.bootImageId'),
      bootImageThumb: localStorage.getItem('sp.bootImageThumb'), imgArgb: localStorage.getItem('sp.imgArgb'),
      bootVideo: localStorage.getItem('sp.bootVideo'), bootVideoId: localStorage.getItem('sp.bootVideoId'),
      bootVideoThumb: localStorage.getItem('sp.bootVideoThumb')
    };
    window.__stImgBlob = await window.__sp.idbGet(SPCore.S.imgKey || 'bgimage');
    window.__stVidBlob = await window.__sp.idbGet('bgvideo');
    return JSON.stringify({ imgKey: SPCore.S.imgKey, bgMode: SPCore.S.bgMode, hasIdbPut: typeof window.__sp.idbPut === 'function' });
  })()`));
  check('idbPut exposed', saved.hasIdbPut === true, saved);

  // 1. 图片成功路径
  const img = JSON.parse(await ev(c, `(async () => {
    var cv = document.createElement('canvas'); cv.width = 800; cv.height = 450;
    var x = cv.getContext('2d');
    var g = x.createLinearGradient(0, 0, 800, 450); g.addColorStop(0, '#2a6df4'); g.addColorStop(1, '#7cc8ff');
    x.fillStyle = g; x.fillRect(0, 0, 800, 450);
    var url = cv.toDataURL('image/png');
    var blob = await (await fetch(url)).blob();
    await window.__sp.idbPut('bgimage', blob);
    SPCore.S.img = url; SPCore.S.imgKey = 'bgimage';
    SPCore.S.bgMode = 'image'; SPCore.save();
    SPModules.get('wallpaper').api.applyBackground();
    await new Promise(function (r) { setTimeout(r, 2200); });
    var el = document.getElementById('bgimg');
    return JSON.stringify({
      idbBack: !!(await window.__sp.idbGet('bgimage')),
      imgSrc: (el && el.getAttribute('src') || '').slice(0, 22),
      bootImage: !!localStorage.getItem('sp.bootImage'),
      bootImageId: localStorage.getItem('sp.bootImageId') || '',
      imgArgb: localStorage.getItem('sp.imgArgb') || ''
    });
  })()`));
  check('image: idb write+read', img.idbBack === true, img);
  check('image: bgimg applied', img.imgSrc.indexOf('data:image') === 0, img);
  check('image: boot still written', img.bootImage === true && !!img.bootImageId, img);
  check('image: ARGB cache written', img.imgArgb.length > 8, img);

  // 2. 视频成功路径（使用包内 bg.mp4 上传到 IDB）
  const vid = JSON.parse(await ev(c, `(async () => {
    var res = await fetch('bg.mp4');
    var blob = await res.blob();
    await window.__sp.idbPut('bgvideo', blob);
    SPCore.S.bgMode = 'video'; SPCore.save();
    SPModules.get('wallpaper').api.applyBackground();
    await new Promise(function (r) { setTimeout(r, 3500); });
    var v = document.getElementById('bgvideo');
    return JSON.stringify({
      blobSize: blob.size,
      hasSrc: !!(v && v.getAttribute('src')),
      srcKind: v ? (v.getAttribute('src') || '').slice(0, 5) : '',
      videoW: v ? v.videoWidth : 0,
      bootVideo: !!localStorage.getItem('sp.bootVideo'),
      bootVideoId: localStorage.getItem('sp.bootVideoId') || '',
      bootVideoThumb: !!localStorage.getItem('sp.bootVideoThumb')
    });
  })()`));
  check('video: blob stored and applied', vid.blobSize > 1000 && vid.hasSrc && vid.srcKind === 'blob:', vid);
  check('video: has dimensions', vid.videoW > 0, vid);
  check('video: poster written', vid.bootVideo === true && !!vid.bootVideoId, vid);

  // 3. 恢复
  await ev(c, `(async () => {
    var o = window.__stOrig;
    if (window.__stImgBlob) await window.__sp.idbPut(o.imgKey || 'bgimage', window.__stImgBlob);
    if (window.__stVidBlob) await window.__sp.idbPut('bgvideo', window.__stVidBlob);
    SPCore.S.img = o.img; SPCore.S.imgKey = o.imgKey; SPCore.S.bgMode = o.bgMode; SPCore.save();
    var keys = { 'sp.bootImage': o.bootImage, 'sp.bootImageId': o.bootImageId, 'sp.bootImageThumb': o.bootImageThumb, 'sp.imgArgb': o.imgArgb, 'sp.bootVideo': o.bootVideo, 'sp.bootVideoId': o.bootVideoId, 'sp.bootVideoThumb': o.bootVideoThumb };
    Object.keys(keys).forEach(function (k) { if (keys[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, keys[k]); });
    SPModules.get('wallpaper').api.applyBackground();
  })()`);
  await sleep(1500);

  const failed = checks.filter(x => !x.ok).map(x => x.name);
  console.log(JSON.stringify({ checks, failed }, null, 2));
  c.close();
  try { await fetch(CDP + '/json/close/' + t.id); } catch (e) {}
})().catch(e => { console.error(e); process.exit(1); });
