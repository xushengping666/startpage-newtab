#!/usr/bin/env node
/* 发布前门禁：语法、版本、资源引用、临时诊断残留 */
const fs = require("fs");
const path = require("path");
const cp = require("child_process");

const root = path.resolve(__dirname, "..");
let failed = false;
function fail(msg) { failed = true; console.error("FAIL " + msg); }
function ok(msg) { console.log("OK   " + msg); }

const js = ["app.js", "extra.js", "boot.js", "boot-theme.js", "dock.js", "motion.js", "menu.js", "background.js", "ui-registry.js"];
// 模块拆分后同步检查 modules/*.js，避免新模块只靠手工 node --check
const moduleDir = path.join(root, "modules");
if (fs.existsSync(moduleDir)) {
  for (const f of fs.readdirSync(moduleDir).filter((x) => x.endsWith(".js"))) js.push(path.join("modules", f));
}
for (const f of js) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) { fail("missing " + f); continue; }
  try { cp.execFileSync(process.execPath, ["--check", p], { stdio: "pipe" }); ok("syntax " + f); }
  catch (e) { fail("syntax " + f + "\n" + String(e.stderr || e.message)); }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const buildMatch = html.match(/build\s+(\d+)/);
if (!buildMatch) fail("index.html missing build marker");
const build = buildMatch ? buildMatch[1] : "";
ok("version " + manifest.version + " / build " + build);

for (const asset of ["app.js", "extra.js", "ui-final.css", "ui-glass.css", "glass-real.css", "boot-theme.js", "boot.js", "boot-mode.js", "boot-body.js"]) {
  const re = new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\?v=(\\d+)");
  const m = html.match(re);
  if (!m) fail("missing version query for " + asset);
  else if (m[1] !== build) fail(asset + " query v=" + m[1] + " != build " + build);
  else ok("asset " + asset + " v=" + m[1]);
}

// 所有本地资源（href/src）的 ?v= 必须与 build 一致，避免 ui-glass/glass-real 类缓存漏检
const localQueryRe = /(?:href|src)="(?!https?:)([^"?]+)\?v=(\d+)"/g;
let localQueries = 0, lq;
while ((lq = localQueryRe.exec(html))) {
  localQueries++;
  if (lq[2] !== build) fail(lq[1] + " query v=" + lq[2] + " != build " + build);
}
ok("local asset queries " + localQueries + " v=" + build);

// 动态加载的 WebWallGL 也必须带当前 build，否则 WE 模式会读旧缓存
for (const f of ["modules/we.js", "boot.js"]) {
  const src = fs.readFileSync(path.join(root, f), "utf8");
  const ww = src.match(/webwallgl\.global\.min\.js\?v=(\d+)/);
  if (!ww) fail("missing webwallgl version query in " + f);
  else if (ww[1] !== build) fail("webwallgl query v=" + ww[1] + " != build " + build + " (" + f + ")");
  else ok("asset webwallgl v=" + ww[1] + " (" + f + ")");
}

// 所有 modules/*.js 的 ?v= 必须与 build 一致
const modRe = /src="(modules\/[^"?]+\.js)(?:\?v=(\d+))?"/g;
let moduleRefs = 0, mm;
while ((mm = modRe.exec(html))) {
  moduleRefs++;
  if (!mm[2]) fail("missing version query for " + mm[1]);
  else if (mm[2] !== build) fail(mm[1] + " query v=" + mm[2] + " != build " + build);
}
ok("module refs " + moduleRefs + " v=" + build);

for (const marker of ["临时性能诊断", "临时错误捕获", "spErrBox"]) {
  for (const f of ["index.html", "extra.js", "boot-theme.js"]) {
    if (fs.readFileSync(path.join(root, f), "utf8").includes(marker)) fail("temporary marker '" + marker + "' in " + f);
  }
  if (fs.existsSync(moduleDir)) {
    for (const f of fs.readdirSync(moduleDir).filter((x) => x.endsWith(".js"))) {
      if (fs.readFileSync(path.join(moduleDir, f), "utf8").includes(marker)) fail("temporary marker '" + marker + "' in modules/" + f);
    }
  }
}
ok("no temporary diagnostics");

if (!manifest.version || !/^\d+\.\d+\.\d+$/.test(manifest.version)) fail("manifest version format");

process.exit(failed ? 1 : 0);
