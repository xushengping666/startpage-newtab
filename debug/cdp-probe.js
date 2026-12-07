// 通过 CDP 检查候选 chrome-extension:// 页面是否真的加载了扩展资源
async function main() {
  const base = process.argv[2] || 'http://127.0.0.1:9333';
  const list = await (await fetch(base + '/json/list')).json();
  const pages = list.filter(t => t.type === 'page' && /chrome-extension:\/\/.*\/manifest\.json/.test(t.url));
  for (const t of pages) {
    const text = await evalWs(t.webSocketDebuggerUrl, 'document.body ? document.body.innerText.slice(0,80) : ""');
    console.log(t.url.split('/')[2], '=>', JSON.stringify(text));
  }
}
function evalWs(wsUrl, expression) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const id = 1;
    const timer = setTimeout(() => { try { ws.close(); } catch (e) {} reject(new Error('timeout')); }, 8000);
    ws.onopen = () => ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id === id) {
        clearTimeout(timer);
        try { ws.close(); } catch (e) {}
        resolve(m.result && m.result.result ? m.result.result.value : undefined);
      }
    };
    ws.onerror = e => { clearTimeout(timer); reject(e); };
  });
}
main().catch(e => { console.error(e); process.exit(1); });
