// 在独立 Chromium 扩展配置中运行：需要 playwright-core 和支持加载扩展的 CHROME_BIN。
// 只加载真实新标签页，不载入生产后台、普通网页脚本或本机宿主。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function main() {
  const src = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-settings-test-'));
  const ext = path.join(tmp, 'extension');
  let browser;
  try {
    fs.mkdirSync(ext);
    const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
    const files = new Set(['index.html', ...Array.from(html.matchAll(/(?:src|href)="([\w./-]+)(?:\?v=\d+)?"/g), m => m[1])]);
    for (const file of files) {
      fs.mkdirSync(path.dirname(path.join(ext, file)), { recursive: true });
      fs.copyFileSync(path.join(src, file), path.join(ext, file));
    }
    fs.writeFileSync(path.join(ext, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: '设置提交测试', version: '1', permissions: ['storage'], background: { service_worker: 'test-worker.js' } }));
    fs.writeFileSync(path.join(ext, 'test-worker.js'), '// 仅供定位本次测试的扩展地址。\n');
    browser = await chromium.launchPersistentContext(path.join(tmp, 'profile'), {
      executablePath: process.env.CHROME_BIN, channel: 'chromium', headless: true,
      args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`]
    });
    await browser.route(/^https?:/, route => route.abort());
    const worker = browser.serviceWorkers()[0] || await browser.waitForEvent('serviceworker', { timeout: 15000 });
    const page = await browser.newPage();
    await page.goto(new URL('index.html', worker.url()).href);
    await page.locator('#gear').click();
    await page.waitForFunction(() => document.querySelector('#ex-search .row button'));
    const result = await page.evaluate(() => {
      const control = (label, selector) => [...document.querySelectorAll('.panel .row')].find(row => row.querySelector('.lab')?.textContent.trim() === label).querySelector(selector);
      let count;
      function measure(action) { count = { save: 0, dock: 0, overlay: 0, glass: 0, ink: 0, monet: 0 }; action(); return count; }
      const monet = window.__applyMonet;
      window.__applyMonet = (...args) => { count.monet++; return monet(...args); };
      const store = Storage.prototype.setItem, css = CSSStyleDeclaration.prototype.setProperty;
      const local = chrome.storage.local, set = local.set.bind(local);
      Storage.prototype.setItem = function (key, value) { if (key === 'startpage.v2') count.save++; return store.call(this, key, value); };
      local.set = function (items, ...args) { if ('spDock' in items) count.dock++; return set(items, ...args); };
      CSSStyleDeclaration.prototype.setProperty = function (key, ...args) {
        if (this === document.documentElement.style && key === '--overlay') count.overlay++;
        if (this === document.documentElement.style && key === '--glass') count.glass++;
        if (this === document.documentElement.style && key === '--frost-ink') count.ink++;
        return css.call(this, key, ...args);
      };
      try {
        const choice = measure(() => control('搜索框样式', 'button:last-child').click());
        const mode = measure(() => control('玻璃渲染', 'button').click());
        const range = control('玻璃强度', 'input');
        const preview = measure(() => { for (const v of [21, 23]) { range.value = v; range.dispatchEvent(new Event('input', { bubbles: true })); } });
        const previewCss = document.documentElement.style.getPropertyValue('--glass');
        const commit = measure(() => range.dispatchEvent(new Event('change', { bubbles: true })));
        const color = control('玻璃字体颜色', 'input');
        const colorPreview = measure(() => {
          for (const v of ['#123456', '#224466']) {
            color.value = v;
            color.dispatchEvent(new Event('input', { bubbles: true }));
          }
        });
        const colorCommit = measure(() => color.dispatchEvent(new Event('change', { bubbles: true })));
        const overlay = control('壁纸遮罩', 'input');
        const overlayPreview = measure(() => {
          overlay.value = '22';
          overlay.dispatchEvent(new Event('input', { bubbles: true }));
        });
        const overlayCommit = measure(() => overlay.dispatchEvent(new Event('change', { bubbles: true })));
        return { choice, mode, preview, previewCss, commit, colorPreview, colorCommit, overlayPreview, overlayCommit };
      } finally { window.__applyMonet = monet; Storage.prototype.setItem = store; local.set = set; CSSStyleDeclaration.prototype.setProperty = css; }
    });
    console.log(JSON.stringify(result));
    const idle = { save: 0, dock: 0, overlay: 0, glass: 0, ink: 0, monet: 0 };
    const once = { ...idle, save: 1, dock: 1 };
    assert.deepEqual(result.choice, once, '搜索框样式只提交一次，无关变量保持不动');
    assert.deepEqual(result.mode, once, '玻璃模式切换无须重写参数');
    assert.deepEqual(result.preview, { ...idle, glass: 2 });
    assert.equal(result.previewCss, '23px');
    assert.deepEqual(result.commit, once);
    assert.deepEqual(result.colorPreview, { ...idle, ink: 2 });
    assert.deepEqual(result.colorCommit, once);
    assert.deepEqual(result.overlayPreview, { ...idle, overlay: 1 });
    assert.deepEqual(result.overlayCommit, once);
    await page.reload();
    assert.deepEqual(await page.evaluate(() => [SPCore.S.searchStyle, SPCore.S.glassMode, SPCore.S.glass, SPCore.S.frostTextInk, SPCore.S.overlay]), ['outline', 'blur', 23, '#224466', 22]);
    const legacy = await page.evaluate(() => {
      const key = 'startpage.v2', previous = localStorage.getItem(key);
      try {
        const old = JSON.parse(previous);
        delete old.glassDefaultFlatApplied;
        localStorage.setItem(key, JSON.stringify(old));
        const loaded = SPCore.load();
        return [loaded.glassMode, loaded.glassDefaultFlatApplied, loaded.glass];
      } finally { localStorage.setItem(key, previous); }
    });
    assert.deepEqual(legacy, ['flat', true, 23], '未标记的旧配置仍按既有逻辑升级');
    // 比较实际绘制的组件，防止玻璃参数正确但某个面板又叠加固定底色。
    await page.locator('#gear').click();
    const draggable = await page.locator('.mode-card img').evaluateAll(images => images.map(img => img.draggable));
    assert.deepEqual(draggable, [false, false, false], '三张页面样式预览均不能拖成壁纸');
    await page.locator('#mode3').evaluate(button => button.click());
    await page.locator('#pnlClose').click();
    await page.waitForSelector('#floatingWidgets:not([hidden])');
    assert.equal(await page.locator('#q').evaluate(n => getComputedStyle(n).webkitTextFillColor), 'rgb(34, 68, 102)', '搜索栏保留手动玻璃文字颜色');
    for (const [trigger, panel] of [['#floatTrack', '.np.big'], ['#noteFab', '#notes']]) {
      await page.locator(trigger).click();
      await page.mouse.move(0, 0); // 离开胶囊，避免将悬停强调色当成玻璃描边。
      await page.locator(panel).waitFor({ state: 'visible' });
      const text = panel === '#notes' ? ['#floatNote', '#noteBox'] : ['#floatSong', '.np.big .tt'];
      for (const selector of text) {
        const shadow = await page.locator(selector).evaluate(node => getComputedStyle(node).textShadow);
        assert.doesNotMatch(shadow, /rgba?\(255, 255, 255/, selector + ' 深色文字不加白色光晕');
      }
      const surfaces = await page.evaluate(async panel => {
        const nodes = ['#dock', '#floatMusic', '#noteFab', panel].map(s => document.querySelector(s));
        await Promise.all(nodes.flatMap(n => n.getAnimations().filter(a => a instanceof CSSTransition).map(a => a.finished)));
        return nodes.map(node => {
          const s = getComputedStyle(node);
          return [s.backgroundColor, s.backdropFilter, s.borderTopColor];
        });
      }, panel);
      assert.match(surfaces[0][1], /blur\(23px\)/);
      for (const surface of surfaces.slice(1)) assert.deepEqual(surface, surfaces[0], panel + ' 与胶囊应使用 Dock 同款实时玻璃');
    }
    console.log('通过：设置预览和保存、旧配置兼容、样式三音乐与便签的实时玻璃');
  } finally {
    if (browser) await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 4 });
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
