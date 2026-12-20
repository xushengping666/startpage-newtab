# AI 调试与修改技术文档

面向后续 AI / 人工维护：如何定位代码、调试页面、改完验证、发布版本。

配套文档：

- `modules/README.md`：模块协议、模块表、加载顺序
- `docs/EXTENDING.md`：给某个样式加组件、新增样式
- `docs/DEBUG.md`：调试命令速查
- `docs/STATUS.md`：已完成与待办
- `debug/README.md`：回归与探针脚本

## 1. 项目结构

```text
StartPage/
  index.html          页面骨架、内联基础样式、脚本入口与 build 号
  app.js              核心页面逻辑（Dock、设置面板、播放器）
  extra.js            设置构建、主题、WE、菜单、下载、脚本、模块初始化
  boot.js             首帧壁纸/主题前置
  boot-mode.js        首帧样式模式类（ui-test / mode-simple）
  boot-body.js        首帧 body 模式类
  boot-theme.js       首帧主题变量与玻璃参数
  manifest.json       MV3 清单与版本
  modules/            按职责拆分的模块
  styles/             样式一/二/三专属规则
  ui-*.css            历史样式层（ui-final 不是最后加载）
  debug/              CDP 冒烟/探针/打包脚本（不进入发布 zip）
  tools/preflight.js  发布门禁
  docs/               架构、调试、扩展、状态文档
```

扩展实际加载目录是 `C:\Users\25039\Documents\StartPage`。改完源码必须同步过去，并在 `edge://extensions` 重新加载。

## 2. 运行时加载顺序

`index.html` 中：

```text
modules/registry.js → bus.js → core.js → cache.js → modes.js → ctx-menu.js → slideshow.js
→ bookmarks.js → dock-density.js → now-playing.js → s2-island.js → we.js → settings.js
→ clipboard.js → script-runner.js → dock-magnify.js → weather.js → notes.js
→ hotkeys.js → search-prefix.js → clock.js → theme.js → sug-view.js → search.js
→ wallpaper.js → icons.js → dock-ui.js → layout.js
→ idb.js → sessions.js → scripts-ui.js → quick-modal.js → mem-guard.js
→ app.js → notes-fab.js → monet.js → extra.js → debug.js → test-api.js
```

规则：

- **定义型模块**（只注册 `init`）放在 `app.js` 之前，由 `app.js`/`extra.js` 调用 `init(ctx)`。
- **自执行模块**（monet、notes-fab、debug）依赖 `app.js` 已初始化，放在 `app.js` 之后。
- 新模块必须同时改 `index.html`、`modules/README.md`，并给资源 URL 加当前 `?v=build`。

## 3. 模块协议

```js
window.SPModules.register("example", {
  meta: { label: "示例", description: "..." },
  init: function (ctx) {
    var S = ctx.S;              // 只依赖 ctx 注入的字段
    function doWork() { /* ... */ }
    var api = { run: doWork, debug: function () { return { ok: true }; } };
    this.api = api;             // __spDebug().moduleDebug 会调用 debug()
    return api;
  },
  debug: function () {
    return this.api && this.api.debug ? this.api.debug() : null;
  }
});
```

约定：

- 模块内部不要直接访问 `app.js` / `extra.js` 的闭包变量，需要什么通过 `ctx` 传入。
- 文件头注释写清：职责、依赖的 `ctx`、对外 API、调用方、调试入口。
- 对外 API 用中文注释说明关键分支，方便后续 AI 定位。
- `app.js` 保留同名包装函数（如 `applyBackground`），调用点不扩散改动。

## 4. 状态与全局

- `window.SPCore`：`KEY/DEF/S/load/save/toast/syncGlobalDock/siteKey/canonUrl/autoLight/resolveLight`（唯一默认配置源）
- `window.SPCache`：启动静帧、缩略图、图片 ARGB 与 Monet 缓存的单一事实源（唯一 `imageSig(S)`）
- `window.SPCore.S === window.__sp.S`：同一状态对象
- `window.SPModules.busApi`：事件总线（`on/once/off/emit/history`，事件：`search:focus`、`wallpaper:changed`、`theme:changed`、`shortcuts:changed`）
- `window.__spTest`：面向人工与 AI 的自动化测试接口（`snapshot / setTheme / setMode / setGlass / setMonet / openPanel / openPlayer / openCtxMenu / restore / checkHealth / checkZIndex / checkContrast / checkViewportBounds / checkPerf / runAll`）
- 层级令牌：`index.html` `:root` 定义 `--z-stage` 到 `--z-veil`，新增浮层/菜单必须使用令牌（禁止硬编码 `z-index`）
- 设置持久化：`localStorage["startpage.v2"]`
- 大对象（图片/视频）：IndexedDB `startpage`
- `window.__sp`：旧调试导出（`render/paintDock/applyTheme/applyBackground/...`）
- `window.SPModules`：模块注册表，`list()/get(name)` 查模块

## 5. 样式体系

- 样式一：`html:not(.ui-test)`，body 无 `mode-simple`
- 样式二：`body.mode-simple`
- 样式三：`html.ui-test`
- 专属规则放 `styles/style1.css`、`styles/style2.css`、`styles/style3/`
- 共用基座留在 `ui-glass.css` / `ui-final.css`；`ui-final.css` 不是最后加载，规则不生效先查 `glass-real.css`、`motion.css` 和 DevTools 获胜规则
- 动效集中在 `motion.css`（最后加载）；播放器动效在 `modules/now-playing.js` 注入的样式表
- UI 令牌在 `index.html` 的 `:root`：`--sp-fs-*`、`--sp-space-*`、`--sp-r-*`、`--sp-shadow-*`、`--sp-text-*`；新组件优先用令牌，样式三保留 Material 独立设计
- **玻璃文字陷阱**：实时模糊层 `html body:not(.glass-flat)` 给玻璃组件设白色 `-webkit-text-fill-color`；只改 `color` 不生效，必须同时设 `-webkit-text-fill-color: currentColor !important`（会话数字、便签标题/正文/占位均已踩过）
- 新增样式完整步骤见 `docs/EXTENDING.md`

### CSS 优先级清理约定

- 完全失效的声明：须证明后续同属性（含简写/长写）在每个适用状态、媒体条件下完整覆盖，并排除浏览器兼容回退。
- 有效声明降级：只有证明移除 `!important` 后，与任何可能同时命中的规则之间的胜负均不变，才允许改动；检查实际加载顺序、特异性、主题/状态选择器、内联写入、伪元素、动画及第三方渲染器。不能证明就保留，不用堆叠选择器来换取减量。
- 验证：先比计算样式与布局，再用独立页面比较截图；截图固定内容且只在测试环境冻结动画，并使用未修改的原版重复截图作控制组。渲染通道舍入差异须区分软件渲染复测，不能宣称真实扩展所有动态状态已覆盖。
- 2.43.194 的 14 份独立 CSS 文件共 944 处，上限 944。运行 `node tools/check-coupling.js` 后，检查总数和逐文件结果。工具只报告差异，即使超预算也可能返回退出码 0。详见[当前状态](STATUS.md)。

## 6. 调试入口

在扩展页 Console：

```js
__spDebug()                     // 版本、build、模块、S、样式类、Monet、DOM、errors
__spDebug().moduleDebug         // 各模块 debug() 汇总
__spTest.runAll()               // 一键健康、z-index 层级、对比度、视口边界自检
await __spTest.checkPerf(1000)  // 实测 1 秒帧率、p95 帧耗时、掉帧数与内存
__spTest.snapshot()             // 完整状态/样式/事件总线/缓存快照
SPModules.list()                // 已注册模块
SPModules.get('wallpaper').api  // 模块对外 API
SPCache.debug()                 // 缓存键与大小分布
__spWeDebug()                   // WE 实例、状态、诊断
```

关键排查点：

- 样式：`document.body.className`、`document.documentElement.className`
- Monet：`getComputedStyle(document.documentElement).getPropertyValue('--monet-primary')`
- 壁纸：`document.body.dataset.bgMode`、`#fx`/`#weStage`/`#stage` 的 display/background
- 取色缓存：`localStorage["sp.monet"]`；异常时删除后重载
- 启动静帧：`localStorage["sp.bootImage"]`、`sp.bootVideo`、`sp.we.boot*`

## 7. CDP 调试流程

调试 Edge：

```bash
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank
```

扩展页：

```text
chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html
```

脚本：

```bash
node debug/smoke-full2.js          # 全量回归
node debug/smoke-clock.js          # 模块冒烟
node debug/smoke-theme.js
node debug/smoke-search.js
node debug/smoke-background.js
node debug/smoke-argb.js           # 图片 ARGB 缓存读写
node debug/smoke-icons.js          # 图标获取、Dock 图标、IDB 缓存
node debug/smoke-dock-ui.js        # Dock 渲染与尺寸变量
node debug/smoke-layout.js         # 布局拖动与便签默认位置
node debug/probe-dock-click.js     # 真实点击 Dock 动画
node debug/check-build.js          # 页面版本/build/模块
node debug/audit-contrast.js       # 全组件对比度审计（三样式 × 深浅）
node debug/probe-sess-count.js     # 会话数字三样式 × 深浅 × Monet 对比度
node debug/probe-settings-contrast.js  # 设置面板逐项对比度
node debug/probe-contrast.js / probe-contrast-refresh.js  # 壁纸亮度与刷新
node debug/probe-hover-state.js / probe-selected-btn.js   # 选中态与 hover
```

完整清单与用途见 [debug/README.md](../debug/README.md)。

真实点击探针技巧：把目标 `<a>` 的 href 临时改为 `javascript:void(0)`，点击后不会卸载页面，可完整观察 `press` 类、`getAnimations()` 与 transform；测完恢复 href。

## 8. 修改流程（按顺序）

1. **定位**：先看 `modules/README.md` 模块表；用 `grep -rn "函数名" app.js extra.js modules/` 找定义与调用点。
2. **改代码**：最小改动；只动需求相关行；注释用中文；不顺手重构。
3. **同步**：`cp` 到 `C:\Users\25039\Documents\StartPage`（含 `modules/`、`styles/`）。
4. **语法**：`node --check app.js`、`node --check modules/xxx.js`。
5. **版本与门禁**：运行 `python3 tools/bump.py --patch`（一键同步 `manifest.json`、`index.html`、`boot.js`、`modules/we.js` 及文档版本号并跑全量门禁 + CSS 预算校验），或 `node tools/preflight.js`。
6. **冒烟**：对应模块脚本 + `node debug/smoke-full2.js`；确认输出 `failed: []`、`errors: []`。
7. **版本**：同步 `manifest.json` 的 `version`、`index.html` 的 `build N` 与所有 `?v=N`。
8. **打包**：`powershell -File debug/pack.ps1 -Version X.Y.Z`，检查解压目录的版本、build、语法、无临时诊断。
9. **发布**：`git add` 明确文件（不要 `git add -A`，HANDOVER 不提交）→ commit → push → tag → `gh release create` → 下载校验 SHA-256。

## 9. 常见坑

- **变量随代码段误搬**：2.43.67 拆分时 `lastDragEnd` 被搬进 `dock-magnify.js`，点击处理器仍引用它，抛 `ReferenceError`，整个点击动画消失。拆模块时逐个核对被搬代码引用的外部变量。
- **同名变量覆盖**：`var mkRow = ctx.mkRow` 覆盖模块内部同名函数，导致“显示音乐播放器”设置行变空；模块内部函数改名（`mkShowRow`）。
- **Monet 明暗写反**：`applyArgb` 的 `isLightNow` 必须是 `!isDark`；`boot.js` 会丢弃明暗不符的缓存。
- **资源强缓存**：`app.js?v=`、`extra.js?v=`、`ui-final.css?v=`、`motion.css?v=` 必须随 build 更新，否则扩展页仍跑旧代码。
- **ui-final 顺序**：它不是最后加载；不要把新规则继续堆 `!important`，先查获胜规则。
- **入场与点击动画**：`body.intro .tile` 会覆盖点击动画；`tile.press` 用 `!important`，点击时加 `intro-tiles-done` 让入场规则退出。
- **Dock 放大写内联 transform**：`dock-magnify` 每帧写 `style.transform`；CSS 动画期间由 keyframes 覆盖，但排查时要知道内联值会被重置。
- **后台标签页暂停 rAF**：`dock-magnify` 的弹簧靠 rAF 推进；标签页在后台时 rAF 暂停，旧的 `springRaf` 可能一直非 0，切回后放大失效。2.43.76 已用时间差判定重启。CDP 回归在无焦点窗口下可能复现，脚本会标记 `skipped`，不要误判为产品回归。
- **入场 opacity 与 backdrop-filter**：对玻璃容器整体做 `opacity` 动画时，Chrome 在动画期间不渲染 `backdrop-filter`，动画结束瞬间玻璃才出现（表现为“透明→模糊”跳变）。入场动画只对容器做 `translate/scale`，淡入下放到内容子元素（`motion.css` 的 `spIntroSearchInner`/`spIntroDockInner`）。
- **首屏长任务**：设置面板 `buildPanel()` 是长任务，不要放在 `boot()` 首屏路径；首次打开面板时构建，boot 只在空闲后预热，否则会阻塞玻璃/入场合成。
- **自执行模块顺序**：monet 必须在 app.js 之后；`quantizeSmall` 通过 `SPModules.monet.api.quantizeSmall()` 暴露给 wallpaper 写 ARGB 缓存（`window.__spQuantizeSmall` 仅作调试别名）。签名逻辑共有三处：`monet.imageSigValue()`、`wallpaper.bootStillSig()`、`boot.js` 的启动静帧判断（用 `cfg` 快照）；改任一处必须同步另外两处，否则缓存/启动帧会静默 miss。
- **图标缓存**：IndexedDB key 为 `icon:<host>:v3`；改动获取链或缓存格式时提升版本号，否则旧缓存会继续返回旧图标。图标写入/上传后调用 `paintDock()` 重绘。
- **text-fill 覆盖 color**：实时模糊层给 `.sesswrap`、`#notes` 等设白色 `-webkit-text-fill-color`；只改 `color` 时 DevTools 里颜色是深色、实际却是白字。修复统一用 `-webkit-text-fill-color: currentColor`，正文/标签需要时用 ID 提高特异性压过 `:is()` 规则。
- **transition 被覆盖**：`ui-final.css` 的 `html body .np` 玻璃恢复规则特异性高于基础 `.np`，移除 `.big` 时会把 transition 覆盖成只过渡玻璃属性，导致收起瞬间完成。修复后基础态用同特异性规则补回 `opacity/transform`。
- **ui-glass.css 缓存参数**：该文件曾长期停在 `v=802`，内容改了但浏览器仍读旧缓存。现已纳入 `tools/preflight.js` 资产检查；改任何 CSS 都必须同步 `?v=build`。
- **玻璃便签对比度**：深色主题下便签是透明玻璃，亮壁纸会让背景变亮。深色文字/标签不能只用半透明中灰，实测按最亮背景把标题/标签提到 rgb(224–228)、占位提到 rgb(216) 才稳定 ≥4.5。

## 10. 扩展开发

给样式二加组件、新增样式、组件调试步骤见 `docs/EXTENDING.md`。组件模板在 `modules/component-template.js`（不加载，复制使用）。
