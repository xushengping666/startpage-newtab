// 搜索视图契约回归：便签事件隐藏、键盘选中、快速连删、最后一行、Enter 导航。
// 依赖：调试 Edge 端口 9334、扩展已加载 build >= 936。
// 输出 checks / failed；有失败时 exit 1。
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';

function client(wsUrl, events) {
  const ws = new WebSocket(wsUrl); let seq = 0; const pending = new Map();
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method && events) events.push(m);
  };
  return {
    ready,
    send(method, params) {
      const id = ++seq;
      return new Promise((res, rej) => {
        pending.set(id, m => m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result));
        ws.send(JSON.stringify({ id, method, params: params || {} }));
      });
    },
    close() { try { ws.close(); } catch (e) {} }
  };
}

async function ev(c, x) {
  const r = await c.send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const events = [];
  let t;
  for (let i = 0; i < 100; i++) {
    try { t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); break; }
    catch (e) { await sleep(300); }
  }
  if (!t) throw new Error('CDP not ready on 9334');
  const c = client(t.webSocketDebuggerUrl, events);
  await c.ready;
  await c.send('Page.enable');
  await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await c.send('Page.navigate', { url: EXT });
  for (let i = 0; i < 200; i++) {
    if (await ev(c, 'document.readyState === "complete" && !!window.__sp').catch(() => false)) break;
    await sleep(50);
  }
  await sleep(3500);
  await ev(c, `document.getElementById('mode1').click()`);
  await sleep(1000);

  const checks = [];
  function check(name, ok, extra) { checks.push({ name, ok: !!ok, extra: extra || null }); }

  async function clickInput() {
    const r = JSON.parse(await ev(c, `(() => { const i = document.querySelector('#sf input'); const b = i.getBoundingClientRect(); return JSON.stringify({ x: b.x + b.width / 2, y: b.y + b.height / 2 }); })()`));
    await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await sleep(500);
  }
  async function setHistory(list) {
    await ev(c, `(() => { window.SPCore.S.history = ${JSON.stringify(list)}; window.SPCore.save(); document.getElementById('q').blur(); })()`);
    await sleep(300);
    await clickInput();
    await sleep(300);
  }
  async function rmRect(rowIndex) {
    return JSON.parse(await ev(c, `(() => {
      const rows = document.querySelectorAll('.sug .it');
      const e = rows[${rowIndex}] && rows[${rowIndex}].querySelector('.rm');
      if (!e) return JSON.stringify({ none: true });
      const r = e.getBoundingClientRect();
      return JSON.stringify({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    })()`));
  }
  async function clickAt(p) {
    if (!p || p.none) return false;
    await c.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await c.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    return true;
  }

  // 1) 便签：事件类 + CSS 兜底路径
  await setHistory(['测试条目A', '测试条目B', '测试条目C']);
  const notes = JSON.parse(await ev(c, `(() => {
    const n = document.getElementById('notes'); const cs = getComputedStyle(n);
    return JSON.stringify({
      searchOn: document.body.classList.contains('search-on'),
      classHidden: n.classList.contains('search-hidden'),
      op: +(+cs.opacity).toFixed(2)
    });
  })()`));
  check('notes: search-on', notes.searchOn, notes);
  check('notes: search-hidden', notes.classHidden, notes);
  check('notes: opacity 0', notes.op === 0, notes);

  // 2) 键盘选中第一项
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await sleep(150);
  const keySel = await ev(c, `(() => { const el = document.querySelector('.sug .it.sel'); return el ? el.querySelector('.tx').textContent : null; })()`);
  check('keyboard: ArrowDown selects first', keySel === '测试条目A', keySel);

  // 3) 选中第二项后删除第一项，选中态必须复位
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await sleep(120);
  await clickAt(await rmRect(0));
  await sleep(420);
  const selDel = JSON.parse(await ev(c, `(() => {
    return JSON.stringify({
      selCount: document.querySelectorAll('.sug .it.sel').length,
      rows: document.querySelectorAll('.sug .it').length,
      texts: [...document.querySelectorAll('.sug .it .tx')].map(x => x.textContent),
      hist: window.SPCore.S.history.slice(),
      focus: document.activeElement && document.activeElement.id
    });
  })()`));
  check('delete: selected highlight cleared', selDel.selCount === 0, selDel);
  check('delete: remaining B/C', selDel.texts.join(',') === '测试条目B,测试条目C', selDel);
  check('delete: focus kept', selDel.focus === 'q', selDel);

  // 4) 快速连删：100ms 内删两条
  await setHistory(['测试条目A', '测试条目B', '测试条目C']);
  await clickAt(await rmRect(0));
  await sleep(100);
  await clickAt(await rmRect(1));
  await sleep(700);
  const rapid = JSON.parse(await ev(c, `(() => {
    const s = document.querySelector('.sug');
    return JSON.stringify({
      open: s.classList.contains('on'),
      rows: s.querySelectorAll('.it').length,
      texts: [...s.querySelectorAll('.it .tx')].map(x => x.textContent),
      hist: window.SPCore.S.history.slice()
    });
  })()`));
  check('rapid delete: only C left', rapid.texts.join(',') === '测试条目C' && rapid.hist.join(',') === '测试条目C', rapid);
  check('rapid delete: list stays open', rapid.open === true, rapid);

  // 5) 删除最后一行
  await setHistory(['测试条目C']);
  await clickAt(await rmRect(0));
  await sleep(500);
  const last = JSON.parse(await ev(c, `(() => {
    const s = document.querySelector('.sug');
    return JSON.stringify({ open: s.classList.contains('on'), rows: s.querySelectorAll('.it').length, hist: window.SPCore.S.history.slice(), focus: document.activeElement && document.activeElement.id });
  })()`));
  check('last row: list closed', last.open === false, last);
  check('last row: history empty', last.hist.length === 0, last);

  // 6) Enter 选中并导航（页面会离开，放在最后）
  await setHistory(['测试条目A', '测试条目B']);
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await sleep(120);
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await sleep(700);
  const navs = events.filter(e => e.method === 'Page.frameRequestedNavigation').map(e => e.params && e.params.url);
  check('enter: navigates to search', navs.some(u => u && u.indexOf('q=%E6%B5%8B%E8%AF%95%E6%9D%A1%E7%9B%AEA') >= 0), navs);

  const failed = checks.filter(x => !x.ok).map(x => x.name);
  console.log(JSON.stringify({ checks, failed }, null, 2));
  c.close();
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
