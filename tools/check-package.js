/* 只从给定目录读取。--list 给打包脚本提供同一组文件；无选项时复验解压成品。 */
const fs = require('node:fs');
const path = require('node:path');

// HTML 和清单看不到的入口、安装依赖及随包说明；安装时生成的本机配置不在此列。
const extra = [
  'menu.js', 'vendor/webwallgl.global.min.js', 'glass-noise.png', 'scripts.json',
  'LICENSE', 'vendor/LICENSE', 'vendor/WEBWALLGL-LICENSE', 'vendor/README.md',
  '.gitignore', 'README.md', 'docs/INSTALL.md', 'docs/USAGE.md', 'docs/SCRIPTS.md', 'docs/FAQ.md',
  'docs/CREDITS.md', 'docs/preview.png', 'docs/search-focus.png',
  '一键安装.bat', 'host/以管理员身份运行桥接.bat', 'host/SPBridge.exe',
  'tools/安装下载器.bat', 'tools/卸载下载器.bat', 'tools/setup.ps1', 'tools/install-host.ps1',
  'tools/uninstall-host.ps1', 'tools/install-watch.ps1', 'tools/watch-guard.ps1'
];

function packageFiles(root) {
  const files = new Set();
  function add(name, base = '.') {
    const rel = path.posix.normalize(path.posix.join(base, name));
    if (!name || /[:*?\\]/.test(name) || path.posix.isAbsolute(name) || rel === '..' || rel.startsWith('../')) {
      throw Error('不支持的包内路径：' + name);
    }
    files.add(rel);
    return rel;
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(root, add('manifest.json')), 'utf8'));
  const page = add(manifest.chrome_url_overrides.newtab);
  add(manifest.background.service_worker);
  for (const name of Object.values(manifest.icons)) add(name);
  for (const name of Object.values(manifest.action.default_icon)) add(name);
  for (const group of manifest.content_scripts) {
    for (const name of [...group.js || [], ...group.css || []]) add(name);
  }
  for (const group of manifest.web_accessible_resources) for (const name of group.resources) add(name);

  const html = fs.readFileSync(path.join(root, page), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const [tag] of html.matchAll(/<(?:script|link|img|video|audio|source|iframe)\b[^>]*>/gi)) {
    for (const m of tag.matchAll(/\s(?:src|href|poster)\s*=\s*(["'])(.*?)\1/gi)) {
      if (/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(m[2])) continue;
      const name = m[2].split(/[?#]/, 1)[0];
      if (name) add(name, path.posix.dirname(page));
    }
  }
  for (const name of extra) add(name);
  const missing = [...files].filter(name => !fs.statSync(path.join(root, name), { throwIfNoEntry: false })?.isFile());
  if (missing.length) throw Error('缺少包内文件：\n' + missing.join('\n'));
  return [...files].sort();
}

try {
  const args = process.argv.slice(2);
  const list = args[0] === '--list';
  if (list) args.shift();
  if (args.length !== 1) throw Error('用法：node tools/check-package.js [--list] <目录>');
  const files = packageFiles(path.resolve(args[0]));
  console.log(list ? JSON.stringify(files) : `PACKAGE_OK：已检查 ${files.length} 个必需文件`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
