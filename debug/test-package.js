/* 用临时副本复验缺文件的情形，不修改传入目录。 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const checker = path.resolve(__dirname, '../tools/check-package.js');
const input = process.argv[2];
assert.ok(input, '用法：node debug/test-package.js <解压目录>');
assert.ok(fs.existsSync(checker), '尚无解压成品检查器');
function check(root) {
  const r = spawnSync(process.execPath, [checker, root], { encoding: 'utf8' });
  if (r.error) throw r.error;
  return r;
}
const full = check(input);
assert.equal(full.status, 0, full.stderr);
console.log('通过：完整目录');
assert.ok(!fs.existsSync(path.join(input, '.git')), '负例测试只接受解压目录，不复制开发仓库');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'startpage-test-'));
try {
  const copy = path.join(temp, '解压副本');
  fs.cpSync(input, copy, { recursive: true });
  for (const file of ['modules/search.js', 'tools/watch-guard.ps1', 'previews/style1.svg', 'previews/style2.svg', 'menu.js']) {
    const target = path.join(copy, file);
    fs.renameSync(target, target + '.removed');
    const r = check(copy);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.ok(r.stderr.includes(file), r.stderr);
    console.log('通过：缺少 ' + file + ' 时报告路径并返回 1');
    fs.renameSync(target + '.removed', target);
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
