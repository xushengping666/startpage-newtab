#!/usr/bin/env node
/* 耦合基线：只读统计，不阻断发布。
   用途：阶段 5 清理 !important / DOM 查询 / window.__sp* 时对比前后。
   输出：CSS !important、modules DOM 查询、全局引用、样式层级。 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const cssFiles = [];
function walkCss(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (["node_modules", ".git", "debug", "docs", "tools"].includes(e.name)) continue;
      walkCss(p);
    } else if (e.name.endsWith(".css")) {
      cssFiles.push(p);
    }
  }
}
walkCss(root);

let importantTotal = 0;
const importantByFile = [];
for (const p of cssFiles) {
  const s = fs.readFileSync(p, "utf8");
  const n = (s.match(/!important/g) || []).length;
  if (n) importantByFile.push([path.relative(root, p), n]);
  importantTotal += n;
}
importantByFile.sort((a, b) => b[1] - a[1]);

const modulesDir = path.join(root, "modules");
const domByFile = [];
let domTotal = 0;
let globalsTotal = 0;
const globalsByFile = [];
if (fs.existsSync(modulesDir)) {
  for (const f of fs.readdirSync(modulesDir).filter(x => x.endsWith(".js"))) {
    const s = fs.readFileSync(path.join(modulesDir, f), "utf8");
    const dom = (s.match(/document\.(getElementById|querySelector|querySelectorAll)/g) || []).length;
    const glob = (s.match(/window\.__sp\w*/g) || []).length;
    if (dom) domByFile.push([f, dom]);
    if (glob) globalsByFile.push([f, glob]);
    domTotal += dom;
    globalsTotal += glob;
  }
}
domByFile.sort((a, b) => b[1] - a[1]);
globalsByFile.sort((a, b) => b[1] - a[1]);

console.log("== CSS !important 基线 ==");
console.log("总计:", importantTotal);
for (const [f, n] of importantByFile) console.log(String(n).padStart(4), f);

console.log("\n== modules DOM 查询基线 ==");
console.log("总计:", domTotal);
for (const [f, n] of domByFile) console.log(String(n).padStart(4), f);

console.log("\n== modules window.__sp* 引用基线 ==");
console.log("总计:", globalsTotal);
for (const [f, n] of globalsByFile) console.log(String(n).padStart(4), f);

console.log("\n== CSS 文件数 ==", cssFiles.length);

/* 阶段 5 预算：只提示，不阻断；目标见 docs/ARCHITECTURE-REFACTOR.md */
const budgets = { important: 944, dom: 30, globals: 0 };
console.log("\n== 阶段 5 预算（目标） ==");
console.log("!important:", importantTotal, "/", budgets.important, importantTotal <= budgets.important ? "OK" : "OVER");
console.log("DOM 查询:", domTotal, "/", budgets.dom, domTotal <= budgets.dom ? "OK" : "OVER");
console.log("window.__sp*:", globalsTotal, "/", budgets.globals, globalsTotal <= budgets.globals ? "OK" : "OVER");

/* 按文件预算守门：防止 !important 回涨；基线见 tools/css-budget.json */
try {
  const budgetPath = path.join(__dirname, "css-budget.json");
  if (fs.existsSync(budgetPath)) {
    const budget = JSON.parse(fs.readFileSync(budgetPath, "utf8"));
    const regressions = [];
    for (const [f, n] of importantByFile) {
      const limit = budget.files && budget.files[f];
      if (typeof limit === "number" && n > limit) regressions.push([f, n, limit]);
    }
    console.log("\n== CSS !important 按文件预算 ==");
    console.log("基线总计:", budget.total, "当前:", importantTotal);
    if (regressions.length) {
      for (const [f, n, limit] of regressions) console.log("REGRESSION", f, n, ">", limit);
    } else {
      console.log("无回涨");
    }
  }
} catch (e) {
  console.log("\n[预算] 读取 css-budget.json 失败:", e.message);
}

process.exit(0);
