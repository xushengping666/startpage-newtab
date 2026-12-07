// 搜索模块冒烟：前缀解析、历史写入/列表、清空、聚焦虚化、debug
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.search');
  await new Promise(r => setTimeout(r, 1500));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const api = window.SPModules.get('search').api;
    const orig = { history: (S.history || []).slice(), historyLimit: S.historyLimit };
    const r = { registered: window.SPModules.list().includes('search') };

    r.prefix = api.parsePrefix('!gh rust');
    r.prefixUnknown = api.parsePrefix('!zz 词');
    r.prefixOff = (() => {
      const p = S.prefix; S.prefix = false;
      const v = api.parsePrefix('!g 测试');
      S.prefix = p;
      return v;
    })();

    S.historyLimit = 12; S.history = []; window.SPCore.save();
    api.pushHistory('测试词甲');
    api.pushHistory('测试词乙');
    api.pushHistory('测试词甲');
    r.history = (S.history || []).slice();

    const q = document.getElementById('q');
    q.value = '';
    q.dispatchEvent(new Event('input', { bubbles: true }));
    const sug = document.getElementById('sug');
    r.historyList = { open: sug.classList.contains('on'), items: sug.querySelectorAll('.it').length };

    document.getElementById('clrHis').click();
    r.afterClear = { history: (S.history || []).length, open: sug.classList.contains('on') };

    q.focus();
    r.hasFocus = document.hasFocus();
    r.blurOnFocus = document.querySelector('.searchblur').classList.contains('on');
    if (!r.blurOnFocus) { q.dispatchEvent(new Event('focus')); r.blurOnFocusDispatch = document.querySelector('.searchblur').classList.contains('on'); }
    q.blur();
    q.dispatchEvent(new Event('blur'));
    await new Promise(r2 => setTimeout(r2, 260));
    r.blurAfterBlur = document.querySelector('.searchblur').classList.contains('on');

    r.moduleDebug = window.__spDebug().moduleDebug.search;
    r.errors = window.__errors.slice(0, 8);

    S.history = orig.history; S.historyLimit = orig.historyLimit;
    window.SPCore.save();
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
