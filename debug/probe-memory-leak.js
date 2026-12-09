// 内存泄漏与 WE 帧率探针：开关设置面板 15 次、image↔WE 切换 8 次后对比堆/节点/监听器
// 运行前需以 --remote-debugging-port=9334 启动 Edge，并保证页面为 onload 后的扩展页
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
async function metrics(c) { const m = await c.send('Performance.getMetrics'); const o = {}; for (const x of m.metrics) o[x.name] = x.value; return o; }
async function gc(c) { try { await c.send('HeapProfiler.collectGarbage'); } catch (e) {} await sleep(500); }
function snap(m) {
  return { heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, docs: m.Documents };
}
(async () => {
  let t;
  for (let i = 0; i < 100; i++) { try { t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); break; } catch (e) { await sleep(300); } }
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable'); await c.send('Performance.enable'); await c.send('HeapProfiler.enable');
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) { if (await ev(c, 'document.readyState === "complete" && !!window.__sp').catch(() => false)) break; await sleep(50); }
  await sleep(8000);
  const weDebug = JSON.parse(await ev(c, `(() => { var d=window.__spWeDebug(); return JSON.stringify({ inst:d.inst, fps:d.stats&&+d.stats.fps.toFixed(1), quality:SPCore.S.weQuality }); })()`));
  const base = await metrics(c);

  // 设置面板开关 15 次：首次构建后节点常驻属预期，重复开关不应继续增长
  for (let i = 0; i < 15; i++) {
    await ev(c, `document.getElementById('gear').click()`); await sleep(350);
    await ev(c, `document.querySelector('.pnl-x') && document.querySelector('.pnl-x').click()`); await sleep(350);
  }
  await gc(c);
  const afterPanel = await metrics(c);

  // image ↔ WE 切换 8 次：验证场景挂载/卸载不残留画布与监听器
  const dataUrl = await ev(c, `(() => { var cv=document.createElement('canvas'); cv.width=64; cv.height=64; var x=cv.getContext('2d'); x.fillStyle='#2255aa'; x.fillRect(0,0,64,64); return cv.toDataURL('image/png'); })()`);
  const orig = JSON.parse(await ev(c, `(() => { window.__memOrig = { img: SPCore.S.img, bgMode: SPCore.S.bgMode }; return JSON.stringify(window.__memOrig); })()`));
  for (let i = 0; i < 8; i++) {
    await ev(c, `(function(){SPCore.S.img=${JSON.stringify(dataUrl)};SPCore.S.imgKey='';SPCore.S.bgMode='image';SPCore.save();SPModules.get('wallpaper').api.applyBackground();})()`);
    await sleep(700);
    await ev(c, `(function(){SPCore.S.bgMode='we';SPCore.save();SPModules.get('wallpaper').api.applyBackground();})()`);
    await sleep(900);
  }
  await ev(c, `(function(){SPCore.S.img=window.__memOrig.img;SPCore.S.imgKey='';SPCore.S.bgMode=window.__memOrig.bgMode;SPCore.save();SPModules.get('wallpaper').api.applyBackground();})()`);
  await sleep(4000);
  await gc(c);
  const afterBg = await metrics(c);

  console.log(JSON.stringify({ weDebug, base: snap(base), afterPanel: snap(afterPanel), afterBg: snap(afterBg) }, null, 2));
  c.close();
  // 关闭本次探针自己开的标签页，避免多次运行后堆/文档数累积污染基线
  try { await fetch(CDP + '/json/close/' + t.id); } catch (e) {}
})().catch(e => { console.error(e); process.exit(1); });
