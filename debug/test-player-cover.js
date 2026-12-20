// 模拟宿主状态，验证封面在暂停时保留、换歌和停止时清理。
// 与 test-player-pause.js 共用 playwright-core 和 CHROME_BIN；图片请求全部本地拦截。
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function main() {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true });
  try {
    const page = await browser.newPage();
    let coverRequests = 0, failCover = false, gate = null, releaseGate = null;
    await page.route('http://127.0.0.1:6806/cover?*', async route => {
      coverRequests++;
      if (gate) await gate;
      if (failCover) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
    });
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
    await page.setContent('<main class="ui"></main><div id="ex-widget"></div>');
    await page.evaluate(() => {
      window.host = { playing: true, cover: 1, title: 'Call your name', artist: '测试歌手', album: '「进击的巨人」OST', dur: 120, pos: 12 };
      // 封面经 fetch 读取为 Blob，交给上面的图片路由处理，保留取消请求的信号。
      const request = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const u = new URL(input);
        if (u.pathname === '/cover') return request(input, init);
        if (u.pathname === '/nowplaying') return { json: async () => ({ running: !!host.title, ...host, state: host.playing ? 'playing' : 'paused' }) };
        return { json: async () => ({ ok: true, level: 50 }) };
      };
    });
    await page.addScriptTag({ path: path.join(root, 'modules/now-playing.js') });
    await page.evaluate(() => SPModules.nowPlaying.init({ S: { mode: 'style1', showNowPlaying: true, npSize: 120 }, SP: { save() {} } }));
    const snap = () => page.evaluate(() => {
      const cv = document.querySelector('.cv');
      return { text: cv.textContent.trim(), image: !!cv.style.backgroundImage };
    });
    const waitCover = async () => { for (let i = 0; i < 40 && !(await snap()).image; i++) await page.clock.runFor(50); };
    const refresh = () => page.evaluate(() => SPModules.nowPlaying.api.refresh());
    await page.clock.runFor(720);
    await waitCover();
    assert.deepEqual(await snap(), { text: '', image: true }, '播放时显示封面');
    assert.ok(coverRequests > 0, '实际请求了封面');
    const afterPlay = coverRequests;

    await page.evaluate(() => { host.playing = false; host.cover = 0; });
    await page.clock.runFor(1500);
    assert.deepEqual(await snap(), { text: '', image: true }, '同曲暂停保留封面');
    const pauseShot = await snap();

    await page.evaluate(() => { host.playing = true; host.cover = 1; });
    await page.clock.runFor(1500);
    assert.deepEqual(await snap(), pauseShot, '恢复播放不闪回');
    assert.equal(coverRequests, afterPlay, '同曲恢复不重新请求封面');

    gate = new Promise(resolve => { releaseGate = resolve; });
    await page.evaluate(() => { host.title = 'Delayed Song'; host.album = '「延迟」'; host.artist = '测试歌手'; host.playing = true; host.cover = 1; });
    await refresh();
    for (let i = 0; i < 20 && coverRequests === afterPlay; i++) await page.clock.runFor(50);
    assert.ok(coverRequests > afterPlay, '新封面请求已挂起');
    await page.evaluate(() => { host.playing = false; host.cover = 0; });
    await refresh();
    await page.clock.runFor(1500);
    assert.deepEqual(await snap(), { text: 'D', image: false }, '换歌封面加载中暂停，只显示新歌首字');
    gate = null; releaseGate();
    await page.clock.runFor(200);
    await waitCover();
    assert.deepEqual(await snap(), { text: '', image: true }, '延迟返回的新封面最终显示');

    // 即使宿主暂报无图，播放器也会探测一次封面接口。
    failCover = true;
    await page.evaluate(() => { host.title = 'Another Song'; host.album = '『新专辑』'; host.cover = 0; });
    await page.clock.runFor(1500);
    assert.deepEqual(await snap(), { text: 'A', image: false }, '换歌且无封面显示新歌首字');

    await page.evaluate(() => { host.title = ''; host.album = ''; host.artist = ''; host.playing = false; host.dur = 0; host.pos = 0; });
    await page.clock.runFor(1500);
    assert.deepEqual(await snap(), { text: '♪', image: false }, '无曲目显示默认符号');

    await page.evaluate(() => { host.title = 'Broken Cover'; host.album = '「坏图」'; host.artist = '测试歌手'; host.cover = 1; host.playing = true; });
    await page.clock.runFor(1500);
    await waitCover();
    assert.deepEqual(await snap(), { text: 'B', image: false }, '封面加载失败回到歌曲首字');
    failCover = false;
    await page.evaluate(() => { host.title = ''; host.album = ''; host.artist = ''; host.playing = false; host.cover = 0; });
    await page.clock.runFor(1500);
    console.log('通过：暂停保留、恢复不闪回、加载竞态、换歌清理、停止符号、失败回退');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
