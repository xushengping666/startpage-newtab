// 确认安装目录加载的是 build 884 与三个新模块
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';
(async () => {
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); let seq = 0; const pending = new Map();
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params) => new Promise((res, rej) => { const id = ++seq; pending.set(id, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)); ws.send(JSON.stringify({ id, method, params: params || {} })); });
  await send('Page.enable');
  await send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) {
    const r = await send('Runtime.evaluate', { expression: 'document.readyState === "complete" && !!window.__spDebug', returnByValue: true });
    if (r.result.value) break;
    await new Promise(r2 => setTimeout(r2, 50));
  }
  await new Promise(r2 => setTimeout(r2, 900));
  const r = await send('Runtime.evaluate', { expression: `(() => {
    const d = window.__spDebug();
    return JSON.stringify({ version: d.version, build: d.build, foot: document.querySelector('.pnl-foot').textContent, mods: ['clock','theme','search'].filter(n => d.modules.includes(n)) });
  })()`, returnByValue: true });
  console.log(r.result.value);
  ws.close();
})().catch(e => { console.error(e); process.exit(1); });
