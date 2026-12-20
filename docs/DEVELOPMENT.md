# 开发说明

> 返回 [README](../README.md)。

## 开发者

### 技术栈

- 原生 HTML / CSS / JavaScript，无构建步骤；Manifest V3，未打包加载。
- 页面逻辑已模块化：`app.js` 约 2350 行、`extra.js` 约 1115 行，另有 22 个注册模块与 3 个自执行模块（`modules/`）。
- 样式按样式一/二/三分层，`motion.css` 最后加载；UI 令牌定义在 `index.html` 的 `:root`。
- 本机能力由 `tools/SPBridge`（C# / .NET 8）提供，扩展与本机只通过 `127.0.0.1:6806` 和原生消息通信。

### 目录结构

```text
index.html            DOM、内联基础样式、脚本入口与 build 号、UI 令牌 :root
app.js / extra.js     页面编排与扩展层（保留兼容导出，逐步下沉到 modules/）
modules/              注册模块：registry/core/clock/theme/search/wallpaper/we/settings…
styles/               style1.css、style2.css、style3/ 三样式专属规则
ui-*.css              历史样式层（ui-final 不是最后加载）
boot*.js              首帧模式/主题/玻璃参数预置
motion.css            交互与入场动效（最后加载）
debug/                CDP 冒烟、探针、打包脚本（不进入发布 zip）
tools/preflight.js    发布门禁：语法、版本、资源 query、临时诊断
tools/SPBridge/       本机宿主源码
docs/                 架构、AI 开发、调试、扩展、动效、状态文档
```

### 模块协议

```js
SPModules.register("example", {
  meta: { label: "示例" },
  init: function (ctx) {
    var S = ctx.S;                    // 只用 ctx 注入的依赖
    function run() { /* ... */ }
    return { run: run, debug: function () { return { ok: true }; } };
  },
  debug: function () { return this.api ? this.api.debug() : null; }
});
```

- 每个模块只做两件事：注册 `{ init(ctx) }`；由 `init` 返回对外 API。
- 模块内部不直接访问 `app.js` / `extra.js` 的闭包变量。
- 文件头注释写清：职责、依赖的 `ctx`、对外 API、调用方、调试入口。
- 完整模块表与加载顺序见 [modules/README.md](../modules/README.md)；新增样式/组件见 [EXTENDING.md](EXTENDING.md)。

### 样式与令牌

- 样式一：`html:not(.ui-test)` 且 body 无 `mode-simple`。
- 样式二：`body.mode-simple`。
- 样式三：`html.ui-test`（Material You 独立圆角/间距设计）。
- 共用基座在 `ui-glass.css` / `ui-final.css`；专属规则放 `styles/style1.css`、`styles/style2.css`、`styles/style3/`。
- UI 令牌：`--sp-fs-*`、`--sp-space-*`、`--sp-r-*`、`--sp-shadow-*`、`--sp-text-*`，新组件优先使用令牌，避免硬编码。
- 注意：`ui-final.css` 不是最后加载；实时模糊层（`html body:not(.glass-flat)`）会给玻璃文字设白色 `-webkit-text-fill-color`，只改 `color` 不生效，需同时设 `-webkit-text-fill-color: currentColor`。

- CSS 优先级预算：当前实际 944，上限 944（`tools/css-budget.json`）。运行 `node tools/check-coupling.js`，核对独立 CSS 总数及各文件是否超限。该命令仅报告结果。清理准则与视觉回归说明见 [AI 开发说明](AI-DEV.md) 和 [修改规矩](CHANGE-RULES.md)。

### 调试与回归

```bash
# 独立调试 Edge（端口 9334）
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank

node debug/smoke-full2.js          # 全量回归（模块、时钟、主题、搜索、壁纸、设置 11 页…）
node tools/preflight.js            # 发布门禁
```

页内入口：`__spDebug()`、`__spDebug().moduleDebug`、`SPModules.list()`、`__spWeDebug()`。详见 [DEBUG.md](DEBUG.md) 与 [debug/README.md](../debug/README.md)。

### 发布

```bash
# 仅本地：自动执行源码预检，生成 ZIP，再检查独立解压目录；末行应为 PACK_OK。
powershell -NoProfile -File debug/pack.ps1
# 用实际输出的 CHECK= 后的目录替换下方路径。负例仅改临时副本，不安装、不注册。
node tools/check-package.js "解压目录"
node debug/test-package.js "解压目录"
```

版本读取自 `manifest.json`。ZIP、独立宿主和 `unpacked/` 均在本次新建的系统临时目录；上面的命令不会更新浏览器实际加载的扩展。页面和清单声明的资源自动收集；新增动态资源或安装脚本依赖时，同步更新 `tools/check-package.js` 的补充清单。用户自己的壁纸和宿主配置不入包。

以下是另行发布的命令，不属于本地打包或验收：

```bash
git add <明确文件> && git commit -m "release: vX.Y.Z (build N)"
git push origin main
git tag vX.Y.Z && git push origin vX.Y.Z
gh release create vX.Y.Z <zip> <SPBridge.exe> --title "vX.Y.Z · build N" --notes-file release.md
```

发布前必须同步 `manifest.json` 的 `version`、`index.html` 的 `build N` 与全部资源 `?v=N`；`HANDOVER.md` 不进入发布 zip。

### 宿主构建

```bash
cd tools/SPBridge
dotnet publish -c Release -r win-x64 --self-contained false -p:PublishSingleFile=true -o ../../pcl
```

宿主本地接口（仅 127.0.0.1:6806）：`/ping` `/status` `/add` `/pause|resume|remove` `/nowplaying` `/media` `/cover` `/volume`。

### 文档地图

| 文档 | 内容 |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | 总体架构、启动链、状态存储、样式体系、接口、发布 |
| [AI-DEV.md](AI-DEV.md) | 面向 AI 的定位、修改、验证流程与常见坑 |
| [EXTENDING.md](EXTENDING.md) | 给样式加组件、新增样式、调试步骤 |
| [MOTION.md](MOTION.md) | 动效规范与曲线 |
| [DEBUG.md](DEBUG.md) | 调试命令速查 |
| [STATUS.md](STATUS.md) | 当前版本、已完成、待办 |
| [debug/README.md](../debug/README.md) | 回归/探针脚本清单 |
| [CHANGELOG.md](../CHANGELOG.md) | 版本变更记录 |

---

[MIT](../LICENSE)
