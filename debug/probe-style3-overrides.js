// 样式三 overrides 迁移验证：便签定位、四圆钮玻璃底、圆钮图标颜色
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
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp');
  await new Promise(r => setTimeout(r, 1800));
  const out = await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const r = {};
    const mode3 = document.getElementById('mode3');
    if (mode3) { mode3.click(); await sleep(350); }
    r.uiTest = document.documentElement.classList.contains('ui-test');
    r.width = window.innerWidth;

    // 便签定位：临时加 notes-pop，验证迁入的 @media 规则
    const notes = document.getElementById('notes');
    const hadNotesPop = document.body.classList.contains('notes-pop');
    if (!hadNotesPop) document.body.classList.add('notes-pop');
    await sleep(60);
    if (notes) {
      const cs = getComputedStyle(notes);
      r.notes = { position: cs.position, left: cs.left, right: cs.right, top: cs.top, bottom: cs.bottom, transform: cs.transform, display: cs.display, visibility: cs.visibility };
    } else r.notes = null;
    if (!hadNotesPop) document.body.classList.remove('notes-pop');

    // 四圆钮：glass-flat 会跳过这些规则，临时移除
    const hadFlat = document.body.classList.contains('glass-flat');
    if (hadFlat) document.body.classList.remove('glass-flat');
    await sleep(60);
    const btn = document.getElementById('themeBtn');
    if (btn) {
      const cs = getComputedStyle(btn);
      r.button = { bg: cs.backgroundColor, bgImage: cs.backgroundImage, border: cs.borderTopWidth, borderStyle: cs.borderTopStyle, backdrop: cs.backdropFilter || cs.webkitBackdropFilter };
      const svg = btn.querySelector('svg');
      if (svg) { const sc = getComputedStyle(svg); r.icon = { color: sc.color, stroke: sc.stroke }; }
    } else r.button = null;
    if (hadFlat) document.body.classList.add('glass-flat');

    r.errors = window.__errors.slice(0, 8);
    return JSON.stringify(r, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
