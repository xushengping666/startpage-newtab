// 在隔离的浏览器中使用真实 View Transition，模拟两张 WE 壁纸，不访问本地宿主。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

async function main() {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' });
    const items = ['a', 'b'].map(id => ({ id, title: id, type: 'scene', size: 100, project: '/' + id + '/', cover: '/cover/' + id }));
    await page.route(/^https?:/, route => {
      const url = new URL(route.request().url());
      const headers = { 'Access-Control-Allow-Origin': '*' };
      if (url.pathname === '/we/list') return route.fulfill({ headers, json: { items } });
      if (url.pathname.endsWith('/project.json')) return route.fulfill({ headers, json: {} });
      if (url.pathname.startsWith('/cover/')) return route.fulfill({
        headers, contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="skyblue"/></svg>'
      });
      return route.abort();
    });
    await page.addInitScript(() => {
      localStorage.setItem('startpage.v2', JSON.stringify({ mode: 'style3', bgMode: 'we', weId: 'a', intro: false }));
      window.events = [];
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = update => {
        const transition = start(update);
        transition.ready.then(() => events.push('ready'), () => events.push('skipped'));
        transition.finished.then(() => events.push('finished'));
        return transition;
      };
      window.WebWallGL = {
        async mount(stage, options) {
          const canvas = document.createElement('canvas');
          stage.appendChild(canvas);
          events.push('mount');
          options.onReady();
          return {
            canvas, pause() {}, resume() {}, getProperties() { return {}; },
            destroy() { events.push('destroy'); canvas.remove(); }
          };
        }
      };
    });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    await page.waitForSelector('#weStage canvas.we-reveal');
    await page.evaluate(() => {
      window.__spSettings.open();
      document.querySelector('#wePickBtn').click();
      events.length = 0;
      document.querySelector('.we-card[data-id="b"]').click();
    });
    await page.waitForFunction(() => window.SPCore.S.weId === 'b' && window.__spWeDebug().inst);
    assert.deepEqual(await page.evaluate(() => window.events), ['ready', 'finished', 'destroy', 'mount']);
    assert.equal(await page.locator('#weStage canvas').count(), 1);
    console.log('通过：WE 揭示正常完成后释放旧场景并挂载新场景');
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
