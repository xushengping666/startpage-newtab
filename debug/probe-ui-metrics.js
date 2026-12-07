// 主界面 UI 度量：字号/间距/圆角/位置，供令牌映射前后对比
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';
const fs = require('fs');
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
  await c.send('Page.navigate', { url: EXT });
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp');
  await new Promise(r => setTimeout(r, 2200));
  const out = await ev(c, `(() => {
    const cs = (el) => el ? getComputedStyle(el) : null;
    const sf = document.querySelector('form.search');
    const input = sf ? sf.querySelector('input') : null;
    const gear = document.getElementById('gear');
    const scriptBtn = document.getElementById('scriptBtn');
    const themeBtn = document.getElementById('themeBtn');
    const w = document.getElementById('weather');
    const notesTitle = document.querySelector('#notes .note-title');
    const noteBox = document.getElementById('noteBox');
    const np = document.querySelector('.np');
    const dock = document.getElementById('dock');
    const tile = document.querySelector('#dock .tile .icon');
    const pick = (el, props) => { const s = cs(el); if (!s) return null; const o = {}; props.forEach(p => o[p] = s[p]); return o; };
    return JSON.stringify({
      mode: window.SPCore.S.mode, theme: window.SPCore.S.theme, light: document.body.classList.contains('light'), htmlClass: document.documentElement.className, bodyClass: document.body.className, bgLight: document.body.classList.contains('bg-light'), clockColor: (() => { const c = document.querySelector('.clock'); return c ? getComputedStyle(c).color : null; })(), weatherColor: (() => { const w = document.getElementById('weather'); return w ? getComputedStyle(w).color : null; })(), date: (() => { const d = document.querySelector('.date'); if (!d) return null; const s = getComputedStyle(d); return { color: s.color, background: s.backgroundColor, padding: s.padding, borderRadius: s.borderRadius }; })(),
      search: pick(sf, ['padding','borderRadius','fontSize','backgroundColor']),
      input: pick(input, ['fontSize']),
      gear: pick(gear, ['top','right','width','height','borderRadius']),
      scriptBtn: pick(scriptBtn, ['top','right','width','height']),
      themeBtn: pick(themeBtn, ['top','right','width','height']),
      weather: pick(w, ['marginTop']),
      wMain: pick(document.querySelector('#weather .w-main'), ['fontSize']),
      wCity: pick(document.querySelector('#weather .w-city'), ['fontSize']),
      notesTitle: pick(notesTitle, ['fontSize']),
      noteBox: pick(noteBox, ['fontSize','lineHeight']),
      np: pick(np, ['fontSize','borderRadius']),
      dock: pick(dock, ['gap','padding','borderRadius']),
      tile: pick(tile, ['width','height','borderRadius']),
      tokens: (() => { const s = getComputedStyle(document.documentElement); const o = {}; ['--sp-fs-base','--sp-space-4','--sp-fs-lg','--sp-r-pill','--sp-shadow-2'].forEach(k => o[k] = s.getPropertyValue(k).trim()); return o; })()
    }, null, 2);
  })()`);
  console.log(out);
  const shot = await c.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync('C:/tmp/ui-before.png', Buffer.from(shot.data, 'base64'));
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
