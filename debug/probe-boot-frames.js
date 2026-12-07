// 启动首帧录屏：Page.startScreencast 保存新标签页加载早期帧
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';
const OUT = 'C:/tmp/boot-frames';
const fs = require('fs');
const path = require('path');
function client(wsUrl) {
  const ws = new WebSocket(wsUrl); let seq = 0; const pending = new Map();
  const listeners = [];
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    listeners.forEach(fn => { try { fn(m); } catch (e) {} });
  };
  return {
    ready,
    send(method, params) { const id = ++seq; return new Promise((res, rej) => { pending.set(id, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id, method, params: params || {} })); }); },
    on(fn) { listeners.push(fn); },
    close() { try { ws.close(); } catch (e) {} }
  };
}
async function ev(c, x) {
  const r = await c.send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
(async () => {
  if (fs.existsSync(OUT)) fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  let frame = 0;
  const saved = [];
  c.on(async m => {
    if (m.method === 'Page.screencastFrame') {
      const ts = m.params.metadata && m.params.metadata.timestamp ? m.params.metadata.timestamp : Date.now() / 1000;
      const name = 'f' + String(frame++).padStart(3, '0') + '-' + Math.round(ts * 1000) + '.jpg';
      fs.writeFileSync(path.join(OUT, name), Buffer.from(m.params.data, 'base64'));
      saved.push(name);
      try { await c.send('Page.screencastFrameAck', { sessionId: m.params.sessionId }); } catch (e) {}
    }
  });
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 });
  await c.send('Page.navigate', { url: EXT });
  await new Promise(r => setTimeout(r, 3500));
  try { await c.send('Page.stopScreencast'); } catch (e) {}
  console.log(JSON.stringify({ frames: saved.length, first: saved.slice(0, 6), last: saved.slice(-3) }, null, 2));
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
