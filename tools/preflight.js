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

for (const asset of ["app.js", "extra.js", "ui-final.css", "boot-theme.js"]) {
  const re = new RegExp(asset.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\?v=(\\d+)");
  const m = html.match(re);
  if (!m) fail("missing version query for " + asset);
  else if (m[1] !== build) fail(asset + " query v=" + m[1] + " != build " + build);
  else ok("asset " + asset + " v=" + m[1]);
}

for (const marker of ["临时性能诊断", "临时错误捕获", "spErrBox"]) {
  for (const f of ["index.html", "extra.js", "boot-theme.js"]) {
    if (fs.readFileSync(path.join(root, f), "utf8").includes(marker)) fail("temporary marker '" + marker + "' in " + f);
  }
}
ok("no temporary diagnostics");

if (!manifest.version || !/^\d+\.\d+\.\d+$/.test(manifest.version)) fail("manifest version format");

process.exit(failed ? 1 : 0);
