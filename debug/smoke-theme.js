// 主题模块冒烟：深浅色、前景色、字体、主题按钮、switchTheme 揭示路径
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp && !!window.SPModules.theme');
  await new Promise(r => setTimeout(r, 1500));
  const out = await ev(c, `(async () => {
    const S = window.SPCore.S;
    const orig = { theme: S.theme, fgSearch: S.fgSearch, fgClock: S.fgClock, fgBorder: S.fgBorder, font: S.font, clockWeight: S.clockWeight };
    const r = { registered: window.SPModules.list().includes('theme') };
    const api = window.SPModules.get('theme').api;

    S.theme = 'dark'; window.__sp.applyTheme();
    await new Promise(r2 => setTimeout(r2, 30));
    r.dark = { light: document.body.classList.contains('light'), quickTitle: document.getElementById('themeBtn').title };

    S.theme = 'light'; window.__sp.applyTheme();
    await new Promise(r2 => setTimeout(r2, 30));
    r.light = { light: document.body.classList.contains('light'), quickTitle: document.getElementById('themeBtn').title };

    S.theme = 'auto'; window.__sp.applyTheme();
    r.auto = { theme: S.theme };

    S.fgSearch = '#ff0000'; S.fgClock = '#00ff00'; window.__sp.applyColors();
    r.colors = {
      fgSearch: getComputedStyle(document.documentElement).getPropertyValue('--fg-search').trim(),
      fgClock: getComputedStyle(document.documentElement).getPropertyValue('--fg-clock').trim(),
      customFg: document.body.classList.contains('custom-fg')
    };

    S.font = 'consolas'; S.clockWeight = 600; api.applyFont();
    r.font = {
      font: getComputedStyle(document.documentElement).getPropertyValue('--clock-font').trim(),
      weight: getComputedStyle(document.documentElement).getPropertyValue('--clock-weight').trim(),
      sel: document.getElementById('fontSel').value
    };

    api.switchTheme('light', document.getElementById('tLight'));
    await new Promise(r2 => setTimeout(r2, 300));
    r.switchTheme = {
      theme: S.theme,
      light: document.body.classList.contains('light'),
      btnOn: document.getElementById('tLight').classList.contains('on')
    };

    r.moduleDebug = window.__spDebug().moduleDebug.theme;
    r.errors = window.__errors.slice(0, 8);

    Object.assign(S, orig);
    window.SPCore.save();
    window.__sp.applyTheme(); window.__sp.applyColors(); api.applyFont(); api.paintThemeBtns();
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
