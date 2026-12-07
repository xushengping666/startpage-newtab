// 时钟模块冒烟：模块注册、时间/日期/农历、12/24 小时、闪烁冒号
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.clock');
  await new Promise(r => setTimeout(r, 1500));
  const out = await ev(c, `(() => {
    const S = window.SPCore.S;
    const orig = { clock24: S.clock24, showSeconds: S.showSeconds, showLunar: S.showLunar, blinkColon: S.blinkColon };
    const clockEl = () => document.getElementById('clock');
    const dateEl = () => document.getElementById('date');
    const r = { registered: window.SPModules.list().includes('clock') };

    // 12 小时制
    S.clock24 = false; S.showSeconds = true; S.blinkColon = false; window.SPCore.save(); window.__sp.paintClock();
    r.text12 = clockEl().textContent;
    r.hasAmPm = / (AM|PM)$/.test(r.text12);

    // 24 小时制 + 闪烁冒号结构
    S.clock24 = true; S.blinkColon = true; window.SPCore.save(); window.__sp.paintClock();
    r.text24 = clockEl().textContent;
    r.colonSpans = clockEl().querySelectorAll('span.colon').length;

    // 关闭闪烁冒号
    S.clock24 = false; S.blinkColon = false; window.SPCore.save(); window.__sp.paintClock();
    r.noColonSpans = clockEl().querySelectorAll('span.colon').length;

    // 日期与农历
    S.showLunar = true; S.clock24 = true; window.SPCore.save(); window.__sp.paintClock();
    r.date = dateEl().textContent;
    r.hasLunar = /·/.test(r.date) && r.date.split('·').length >= 3;

    // 模块 debug 通道
    const dbg = window.__spDebug();
    r.moduleDebug = dbg.moduleDebug && dbg.moduleDebug.clock;
    r.errors = window.__errors.slice(0, 8);

    // 恢复原设置
    Object.assign(S, orig);
    window.SPCore.save(); window.__sp.paintClock();
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
