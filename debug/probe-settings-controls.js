// 设置控件回归：toggle/range/choice/color 写 S 与类名，11 页可导航，测试后恢复。
const CDP = 'http://127.0.0.1:9334';
const EXT = 'chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html';

function client(wsUrl) {
  const ws = new WebSocket(wsUrl); let seq = 0; const pending = new Map();
  const ready = new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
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
  let t;
  for (let i = 0; i < 100; i++) {
    try { t = await (await fetch(CDP + '/json/new?about:blank', { method: 'PUT' })).json(); break; }
    catch (e) { await sleep(300); }
  }
  if (!t) throw new Error('CDP not ready on 9334');
  const c = client(t.webSocketDebuggerUrl);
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

  const checks = [];
  function check(name, ok, extra) { checks.push({ name, ok: !!ok, extra: extra || null }); }

  const original = JSON.parse(await ev(c, `(() => {
    window.__scOrig = { monet: SPCore.S.monet, monetVariant: SPCore.S.monetVariant, glass: SPCore.S.glass, frostTextInk: SPCore.S.frostTextInk, overlay: SPCore.S.overlay, weQuality: SPCore.S.weQuality };
    return JSON.stringify(window.__scOrig);
  })()`));

  try {
    await ev(c, `document.getElementById('gear').click()`);
    await sleep(1800);

    // 背景页 schema 行：渲染 + range/choice 交互
    const bgSchema = JSON.parse(await ev(c, `(() => {
      var labels = [...document.querySelectorAll('#ex-bg .row .lab')].map(x => x.textContent.trim());
      var row = [...document.querySelectorAll('#ex-bg .row')].find(x => x.querySelector('.lab') && x.querySelector('.lab').textContent.trim() === '壁纸遮罩');
      var r = row && row.querySelector('input[type=range]');
      var overlayBefore = SPCore.S.overlay;
      if (r) { r.value = String(parseInt(r.value, 10) === 20 ? 30 : 20); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }
      var qRow = [...document.querySelectorAll('#ex-bg .row')].find(x => x.querySelector('.lab') && x.querySelector('.lab').textContent.trim() === 'WE 渲染质量');
      var target = SPCore.S.weQuality === 'low' ? '高' : '低';
      var qBtn = qRow && [...qRow.querySelectorAll('button')].find(x => x.textContent.trim() === target);
      var qualityBefore = SPCore.S.weQuality;
      if (qBtn) qBtn.click();
      return JSON.stringify({ labels, overlayBefore, overlayAfter: SPCore.S.overlay, qualityBefore, qualityAfter: SPCore.S.weQuality, qOn: qBtn ? qBtn.classList.contains('on') : null });
    })()`));
    check('schema rows render', ['壁纸遮罩', '壁纸模糊', 'WE 渲染质量'].every(x => bgSchema.labels.indexOf(x) >= 0), bgSchema);
    check('schema range writes S', bgSchema.overlayBefore !== bgSchema.overlayAfter, bgSchema);
    check('schema choice writes S', bgSchema.qualityBefore !== bgSchema.qualityAfter && bgSchema.qOn === true, bgSchema);

    // 导航外观
    await ev(c, `(() => { var a = [...document.querySelectorAll('.pnl-nav a')].find(x => x.textContent.indexOf('外观') >= 0); if (a) a.click(); })()`);
    await sleep(700);

    const layout = await ev(c, `(() => ({
      panel: !!document.querySelector('.mask.on'),
      rows: document.querySelectorAll('.pnl-main .row').length,
      activeNav: (document.querySelector('.pnl-nav a.on') || {}).textContent || ''
    }))()`);
    check('panel opens', layout.panel === true, layout);
    check('look page active', layout.activeNav.indexOf('外观') >= 0, layout);

    // toggle：莫奈取色
    const toggle = JSON.parse(await ev(c, `(() => {
      var b = [...document.querySelectorAll('.panel button')].find(x => x.textContent.trim() === '跟随壁纸取色');
      if (!b) return JSON.stringify({ missing: true });
      var before = !!SPCore.S.monet;
      b.click();
      return JSON.stringify({ before, after: !!SPCore.S.monet, on: b.classList.contains('on'), saved: JSON.parse(localStorage.getItem('startpage.v2') || '{}').monet });
    })()`));
    check('toggle flips S', toggle.before !== toggle.after, toggle);
    check('toggle class follows', toggle.on === toggle.after, toggle);
    check('toggle persisted', toggle.saved === toggle.after, toggle);

    // range：按行标签找“玻璃强度”
    const range = JSON.parse(await ev(c, `(() => {
      var row = [...document.querySelectorAll('.pnl-main .row')].find(x => x.querySelector('.lab') && x.querySelector('.lab').textContent.trim() === '玻璃强度');
      var r = row && row.querySelector('input[type=range]');
      if (!r) return JSON.stringify({ missing: true });
      var before = SPCore.S.glass;
      r.value = String(parseInt(r.value, 10) === 12 ? 14 : 12);
      r.dispatchEvent(new Event('input', { bubbles: true }));
      r.dispatchEvent(new Event('change', { bubbles: true }));
      var css = getComputedStyle(document.documentElement).getPropertyValue('--glass').trim();
      return JSON.stringify({ before, after: SPCore.S.glass, css });
    })()`));
    check('range writes S', range.missing ? false : range.before !== range.after, range);
    check('range updates --glass', range.missing ? false : range.css !== '', range);

    // choice：莫奈风格“鲜艳 Vibrant”
    const choice = JSON.parse(await ev(c, `(() => {
      var b = [...document.querySelectorAll('.panel button')].find(x => x.textContent.trim() === '鲜艳 Vibrant');
      if (!b) return JSON.stringify({ missing: true });
      b.click();
      return JSON.stringify({ variant: SPCore.S.monetVariant, on: b.classList.contains('on') });
    })()`));
    check('choice writes S', choice.missing ? false : choice.variant === 'vibrant', choice);
    check('choice class follows', choice.missing ? false : choice.on === true, choice);

    // color：按行标签找“玻璃字体颜色”
    const color = JSON.parse(await ev(c, `(() => {
      var row = [...document.querySelectorAll('.pnl-main .row')].find(x => x.querySelector('.lab') && x.querySelector('.lab').textContent.trim() === '玻璃字体颜色');
      var inp = row && row.querySelector('input[type=color]');
      if (!inp) return JSON.stringify({ missing: true });
      var auto = [...row.querySelectorAll('button')].find(x => x.textContent.trim() === '自动');
      if (!auto) return JSON.stringify({ missing: true });
      auto.click();
      return JSON.stringify({ cleared: !SPCore.S.frostTextInk, on: auto.classList.contains('on') });
    })()`));
    check('color auto clears', color.missing ? false : color.cleared === true, color);

    // 11 页导航：每次点击后确认 nav 选中态跟随
    const nav = JSON.parse(await ev(c, `(() => {
      var links = [...document.querySelectorAll('.pnl-nav a')];
      var pages = [];
      links.forEach(function (a) {
        a.click();
        pages.push({ name: a.textContent.trim(), active: a.classList.contains('on') });
      });
      return JSON.stringify(pages);
    })()`));
    check('all nav pages activate', nav.length === 11 && nav.every(p => p.active), nav);
  } finally {
    try {
      await ev(c, `(() => {
        SPCore.S.monet = window.__scOrig.monet;
        SPCore.S.monetVariant = window.__scOrig.monetVariant;
        SPCore.S.glass = window.__scOrig.glass;
        SPCore.S.frostTextInk = window.__scOrig.frostTextInk;
        SPCore.S.overlay = window.__scOrig.overlay;
        SPCore.S.weQuality = window.__scOrig.weQuality;
        SPCore.save();
      })()`);
      await sleep(400);
    } catch (e) {}
    c.close();
  }

  const failed = checks.filter(x => !x.ok).map(x => x.name);
  console.log(JSON.stringify({ checks, failed }, null, 2));
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
