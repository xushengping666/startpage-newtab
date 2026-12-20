// 用真实播放器模块和模拟的宿主回报驱动样式一；不连接或控制本机音乐软件。
// 与 test-settings-commit.js 共用 playwright-core 和 CHROME_BIN。
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright-core');

async function main() {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true });
  try {
    const page = await browser.newPage();
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
    await page.setContent('<main class="ui"></main><div id="ex-widget"></div>');
    await page.evaluate(() => {
      window.host = { playing: true, commands: [], polls: 0 };
      window.fetch = async input => {
        const u = new URL(input);
        if (u.pathname === '/media') host.commands.push(u.searchParams.get('action'));
        if (u.pathname === '/nowplaying') host.polls++;
        return { json: async () => ({ running: true, playing: host.playing, state: host.playing ? 'playing' : 'paused', title: '测试曲', dur: 120, pos: 12 }) };
      };
    });
    await page.addScriptTag({ path: path.join(root, 'modules/now-playing.js') });
    await page.evaluate(() => SPModules.nowPlaying.init({ S: { mode: 'style1', showNowPlaying: true }, SP: { save() {} } }));
    await page.clock.runFor(620);
    await page.evaluate(() => {
      const disc = document.querySelector('.disc');
      window.armTrace = [disc.classList.contains('playing')];
      new MutationObserver(() => {
        const playing = disc.classList.contains('playing');
        if (armTrace.at(-1) !== playing) armTrace.push(playing);
      }).observe(disc, { attributes: true, attributeFilter: ['class'] });
    });
    const click = () => page.locator('button[data-a="playpause"]').evaluate(b => b.click());
    const report = value => page.evaluate(v => { host.playing = v; }, value);
    const trace = () => page.evaluate(() => armTrace.slice());
    await click();
    await page.clock.runFor(200);
    assert.ok(await page.evaluate(() => host.polls >= 2), '点击后确实收到了旧的播放状态');
    await report(false);
    await page.clock.runFor(1300);
    assert.deepEqual(await trace(), [true, false], '点暂停后遇到旧状态，也只归位一次');
    await click();
    await page.clock.runFor(200);
    await report(true);
    await page.clock.runFor(1300);
    assert.deepEqual(await trace(), [true, false, true], '恢复播放只落臂一次');
    await click();
    await page.clock.runFor(1500);
    assert.deepEqual(await trace(), [true, false, true], '宿主未暂停时唱臂不应假归位');
    await report(false);
    await page.clock.runFor(1300);
    assert.deepEqual(await trace(), [true, false, true, false], '外部播放器暂停也只归位一次');
    assert.deepEqual(await page.evaluate(() => host.commands), ['playpause', 'playpause', 'playpause'], '每次点击只发送一条命令');
    console.log('通过：旧状态迟到、恢复播放、命令未生效、外部暂停和命令次数');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
