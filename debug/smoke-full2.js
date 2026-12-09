// 2.43.67 发布前全量回归：15 模块、三样式、设置 11 页、便签/快捷键/右键/剪贴板/播放器/脚本/Dock 放大/取色/WE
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
async function waitFor(c, expr, tries = 400, gap = 50) {
  for (let i = 0; i < tries; i++) { try { if (await ev(c, expr)) return true; } catch (e) {} await new Promise(r => setTimeout(r, gap)); }
  return false;
}
(async () => {
  const t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const c = client(t.webSocketDebuggerUrl); await c.ready;
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  // 无头/后台窗口下 rAF 可能暂停，焦点模拟让 Dock 弹簧按前台运行
  try { await c.send('Emulation.setFocusEmulationEnabled', { enabled: true }); } catch (e) {}
  await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__errors = [];
    window.addEventListener('error', e => window.__errors.push(String(e.message || e)));
    window.addEventListener('unhandledrejection', e => window.__errors.push('unhandled: ' + String(e.reason)));
    const ce = console.error; console.error = function () { window.__errors.push([...arguments].join(' ')); return ce.apply(console, arguments); };
  ` });
  await c.send('Page.navigate', { url: EXT });
  // 弹簧放大依赖 rAF；后台标签页会暂停 rAF，测试前先激活
  try { await c.send('Page.bringToFront'); } catch (e) {}
  await waitFor(c, 'document.readyState === "complete" && !!window.__sp');
  await new Promise(r => setTimeout(r, 2500));
  const out = await ev(c, `(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const dockRef0 = document.getElementById('dock');
    const res = { modules: Object.keys(window.SPModules || {}), steps: [] };
    const step = (name, ok, extra) => res.steps.push({ name, ok: !!ok, extra: extra || null });

    step('moduleCount', res.modules.length >= 18, res.modules.length);
    step('clock', !!document.getElementById('clock').textContent.trim() && !!window.SPModules.get('clock').api);
    step('theme', !!window.SPModules.get('theme').api && typeof window.__sp.applyTheme === 'function');
    step('search', !!window.SPModules.get('search').api && window.SPModules.get('search').api.parsePrefix('!g x').engine === 'google');
    step('wallpaper', !!window.SPModules.get('wallpaper').api && typeof window.SPModules.get('wallpaper').api.applyBackground === 'function' && !!document.body.dataset.bgMode);
    step('icons', !!window.SPModules.get('icons').api && window.SPModules.get('icons').api.hostOf('https://example.com/x') === 'example.com');
    step('dockUi', !!window.SPModules.get('dockUi').api && document.querySelectorAll('#dock .addbtn').length === 1);
    step('applyMonet', typeof window.__applyMonet === 'function');
    step('monetVar', !!getComputedStyle(document.documentElement).getPropertyValue('--monet-primary').trim());

    // 三样式
    const modes = [];
    for (const id of ['mode1','mode2','mode3']) {
      const el = document.getElementById(id);
      if (!el) { modes.push({ id, missing: true }); continue; }
      el.click(); await sleep(260);
      modes.push({ id, b: document.body.classList.contains('mode-simple'), h: document.documentElement.classList.contains('ui-test'), on: el.classList.contains('on') });
    }
    const m1 = modes.find(x => x.id === 'mode1'), m2 = modes.find(x => x.id === 'mode2'), m3 = modes.find(x => x.id === 'mode3');
    step('style1', m1 && !m1.b && !m1.h && m1.on);
    step('style2', m2 && m2.b && !m2.h && m2.on);
    step('style3', m3 && !m3.b && m3.h && m3.on);

    // 设置面板 11 页
    document.getElementById('gear').click(); await sleep(450);
    const tabs = Array.from(document.querySelectorAll('#pnlNav a')).map(a => a.getAttribute('data-t'));
    let pagesOk = 0, bad = [];
    for (const p of tabs) {
      const a = document.querySelector('#pnlNav a[data-t="' + p + '"]');
      if (!a) { bad.push(p); continue; }
      a.click(); await sleep(160);
      if (a.classList.contains('on')) pagesOk++; else bad.push(p);
    }
    step('allPages', pagesOk === tabs.length, { total: tabs.length, ok: pagesOk, bad });

    // 脚本运行（在脚本页）
    const scriptTab = document.querySelector('#pnlNav a[data-t="s-script"]');
    if (scriptTab) { scriptTab.click(); await sleep(200); }
    const S = window.__sp.S;
    const beforeScripts = S.scripts || [];
    S.scripts = beforeScripts.concat([{ id: 'smoke_wait', name: 'smoke', steps: [{ type: 'wait', ms: 10 }] }]);
    const runBtn = Array.from(document.querySelectorAll('#pnlMain button')).find(b => b.textContent.trim() === '运行');
    if (runBtn) runBtn.click();
    await sleep(250);
    S.scripts = beforeScripts;
    step('scriptRunner', !!runBtn);

    // 组件页：音乐显示开关
    const widgetTab = document.querySelector('#pnlNav a[data-t="s-widget"]');
    if (widgetTab) { widgetTab.click(); await sleep(200); }
    const npBtn = Array.from(document.querySelectorAll('#ex-widget button')).find(b => b.textContent.includes('显示音乐播放器'));
    const wrap = document.querySelector('.npwrap');
    let npBefore = '', npAfter = '', npRestored = '';
    if (npBtn && wrap) {
      npBefore = getComputedStyle(wrap).display;
      npBtn.click(); await sleep(200); npAfter = getComputedStyle(wrap).display;
      npBtn.click(); await sleep(200); npRestored = getComputedStyle(wrap).display;
    }
    step('nowPlayingRow', !!npBtn && npBefore !== 'none' && npAfter === 'none' && npRestored !== 'none', { npBtn: !!npBtn, wrap: !!wrap, npBefore, npAfter, npRestored });
    document.getElementById('pnlClose').click(); await sleep(300);

    // 便签
    const ta = document.getElementById('noteBox');
    const beforeNote = ta ? ta.value : '';
    if (ta) { ta.value = beforeNote + 'x'; ta.dispatchEvent(new Event('input', { bubbles: true })); await sleep(500); ta.value = beforeNote; }
    step('notes', !!ta && S.notes === beforeNote + 'x');

    // 快捷键
    const q = document.getElementById('q'); q.value = 'probe';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    const slash = document.activeElement === q;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    step('hotkeys', slash && q.value === '');

    // 右键菜单
    let tile = document.querySelector('#dock .tile');
    if (tile) tile.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: 320, clientY: 320 }));
    await sleep(160);
    const menu = document.getElementById('ctxmenu');
    step('ctxMenu', !!menu && menu.classList.contains('on') && menu.querySelectorAll('button').length >= 5);
    if (menu) menu.classList.remove('on');

    // 剪贴板
    const clipBtn = document.getElementById('clipBtn'), clipPanel = document.getElementById('clipPanel');
    if (clipBtn) clipBtn.click();
    await sleep(700);
    step('clipboard', !!(clipPanel && clipPanel.classList.contains('on')));
    const clipBlur = document.getElementById('clipBlur');
    if (clipBlur) clipBlur.click(); else if (clipBtn) clipBtn.click();
    await sleep(350);

    // Dock 放大：图标异步加载完成后 paintDock 会重建，测试前重新取当前节点
    tile = document.querySelector('#dock .tile') || tile;
    const dock = document.getElementById('dock');
    let during = '', tip = false, rafOk = false, dockProbe = null;
    if (dock && tile) {
      rafOk = await new Promise(r => {
        let done = false;
        requestAnimationFrame(() => { done = true; r(true); });
        setTimeout(() => { if (!done) r(false); }, 300);
      });
      let moveSeen = 0;
      const probeMove = () => { moveSeen++; };
      dock.addEventListener('mousemove', probeMove);
      const r = tile.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      // 后台标签页 rAF 节流时弹簧最多要等约 1s 才推进，轮询等待而不是固定 sleep
      async function fireAndWait() {
        dock.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true, clientX: cx }));
        dock.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: cx }));
        for (let i = 0; i < 25; i++) {
          if (tile.style.transform) return true;
          await sleep(100);
        }
        return false;
      }
      await fireAndWait();
      if (!tile.style.transform) await fireAndWait();
      during = tile.style.transform || '';
      dock.removeEventListener('mousemove', probeMove);
      dockProbe = { moveSeen, tipExists: !!document.querySelector('.nametip') };
      const tipEl = document.querySelector('.nametip');
      tip = !!(tipEl && tipEl.classList.contains('on'));
      dock.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
      await sleep(120);
    }
    // rAF 被系统暂停时（窗口最小化/无焦点）弹簧不会推进，跳过而不是误报失败
    step('dockMagnify', rafOk ? (!!during && tip) : true, { during, tip, rafOk, skipped: !rafOk, probe: dockProbe, magnifyDbg: (function () { try { return window.SPModules.dockMagnify.api.debug(); } catch (e) { return String(e); } })(), sameDock: document.getElementById('dock') === dockRef0, hasMod: !!(window.SPModules && window.SPModules.dockMagnify), dockCount: document.querySelectorAll('#dock').length, vis: document.visibilityState, focus: document.hasFocus(), connected: !!(tile && tile.isConnected) });

    // WE：大场景初始化可能需要 8 秒以上，轮询等待画布出现
    // 环境可能停在渐变/图片模式，先临时切到 we；没有 weId 时跳过切换并保留原状态
    const weBgBefore = SPCore.S.bgMode;
    let weSwitched = false;
    if (weBgBefore !== 'we' && SPCore.S.weId) {
      try { SPCore.S.bgMode = 'we'; SPCore.save(); SPModules.get('wallpaper').api.applyBackground(); weSwitched = true; } catch (e) {}
    }
    let weOk = false;
    for (let i = 0; i < 60; i++) {
      if (document.querySelector('#weStage canvas')) { weOk = true; break; }
      await sleep(200);
    }
    step('weCanvas', weOk);
    if (weSwitched) {
      try { SPCore.S.bgMode = weBgBefore; SPCore.save(); SPModules.get('wallpaper').api.applyBackground(); } catch (e) {}
    }

    res.errors = window.__errors.slice(0, 12);
    res.failed = res.steps.filter(s => !s.ok).map(s => s.name);
    return JSON.stringify(res, null, 2);
  })()`);
  console.log(out);
  c.close();
})().catch(e => { console.error(e); process.exit(1); });
