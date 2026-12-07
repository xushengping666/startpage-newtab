# 扩展指南：新增样式 / 新增组件 / AI 调试

本文按“今天给样式二加一个组件”“新增一个样式”“AI 如何排查改动”三个场景写。

---

## 一、给某个样式加一个组件（以样式二为例）

假设要加一个“今日进度”卡片，只在样式二显示。

### 1. 复制组件模板

```text
modules/component-template.js  →  modules/today-progress.js
```

改这几处：

- `M.register("example", ...)` → `M.register("todayProgress", ...)`
- `meta.label` / `meta.description`
- `init(ctx)` 里的 DOM、逻辑
- `debug()` 返回你关心的状态

模板约定：

```js
M.register("todayProgress", {
  meta: { label: "今日进度", description: "..." },
  init: function (ctx) {
    var S = ctx.S, SP = ctx.SP, $ = ctx.$;
    // 建 DOM、绑事件
    var api = { render: render, debug: function () { return {...}; } };
    this.api = api;
    return api;
  },
  debug: function () { return this.api && this.api.debug ? this.api.debug() : null; }
});
```

### 2. 加载模块

在 `index.html` 中：

- 定义型模块：放在 `app.js` **之前**；
- 自执行、要等页面初始化：放在 `app.js` **之后**。

```html
<script src="modules/today-progress.js?v=924"></script>
```

### 3. 初始化并注入依赖

在 `extra.js` 顶部（模块实例化区）或 `app.js` 合适位置：

```js
var modTodayProgress = MODULES.todayProgress
  ? MODULES.todayProgress.init({ S: S, SP: SP, $: $, persist: persist })
  : null;
```

- 需要保存：调用 `SP.save()`；
- 需要提示：调用 `SP.toast()`；
- 需要设置行：`ctx` 传入 `mkRow/mkToggle` 等（参考 `settings.js` 的 ctx）。

### 4. 加样式

- 共用部分放 `ui-final.css` 或新建 `styles/components.css`（在 `ui-final.css` 之后加载）；
- 样式二专属放 `styles/style2.css`：

```css
/* 只在样式二显示 */
body.mode-simple .sp-today {
  display: flex;
}
```

- 样式一用 `html:not(.ui-test) body:not(.mode-simple)`；
- 样式三用 `html.ui-test`；
- 不要用裸 `.sp-today` 去覆盖三套样式的差异；
- 间距/圆角/字号优先使用 `index.html :root` 的 `--sp-*` 令牌；
- 玻璃容器上的文字如果只改 `color` 不生效，补 `-webkit-text-fill-color: currentColor !important`。

### 5. 验证

```js
Object.keys(window.SPModules)          // 应包含 todayProgress
__spDebug().moduleDebug.todayProgress  // 组件 debug() 返回
```

切到样式二，检查组件可见；再切样式一/三，确认不串样式。

---

## 二、新增一个样式

以新增“样式四”为例。

### 1. 注册模式

`ui-registry.js` 的 `MODES` 数组加一项：

```js
{
  id: "style4",
  label: "样式四",
  card: "mode4",
  bodyClass: "mode-four",   // body 状态类
  bodyOn: true,
  htmlClass: "ui-four",     // html 状态类
  htmlOn: true,
  dockSizeKey: "dockSize4",
  dockVar: "--dock-icon-size-4"
}
```

- `bodyClass/htmlClass` 要与其他模式互斥；
- `applyMode` 会自动切换这些 class，并同步样式卡片选中态。

### 2. 加样式卡片

在 `index.html` 的 `.mode-cards` 里复制一张：

```html
<button class="mode-card" id="mode4" type="button">
  <img src="previews/style4.png?v=491" alt="样式四">
  <span class="mc-name">样式四</span>
  <span class="mc-desc">说明文字</span>
</button>
```

把 `previews/style4.png` 放进 `previews/`。

### 3. 加样式文件

```text
styles/style4.css
```

在 `index.html` 中加载，放在 `styles/style3/overrides.css` 之后、`glass-real.css` 之前：

```html
<link rel="stylesheet" href="styles/style4.css?v=924">
```

新增规则统一带 `body.mode-four` / `html.ui-four` 前缀。

### 4. 验证

```js
__spDebug().state.mode        // style4
__spDebug().classes           // html/body 上的 class
```

切换四张卡片，检查 class 与样式；`window.SP_MATRIX` 里会自动出现 style4 的测试选择器。

---

## 三、AI 调试流程

### 1. 打开扩展页 Console

```js
__spDebug()
```

返回：

- `version/build`：确认加载的版本；
- `modules`：已注册模块；
- `moduleDebug`：各模块 `debug()` 的返回值；
- `state`：mode/theme/bgMode/monet/weId 等；
- `classes`：html/body class；
- `monet`：取色变量；
- `dom`：关键容器是否存在；
- `errors`：最近 10 条运行时错误。

### 2. 常见排查

- **样式不生效**：先看 `classes` 与 `state.mode`，再在 DevTools 看获胜规则；
- **样式二专属规则串到样式一**：检查选择器是否用了裸 class，改成 `body.mode-simple` / `html:not(.ui-test) body:not(.mode-simple)`；
- **颜色明暗混搭**：`__spDebug().monet` 与 `classes` 对比；必要时清 `localStorage["sp.monet"]` 后重载；
- **组件没出现**：`Object.keys(SPModules)` 是否包含；`moduleDebug.<name>` 是否有 debug 输出；
- **保存不生效**：`SPCore.S` 与 `__sp.S` 是否同一对象；`SP.save()` 后看 `localStorage["startpage.v2"]`。

### 3. 独立 Edge 调试实例

```bash
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank
```

- 必须用正斜杠路径；
- 把源码同步到 `C:\Users\25039\Documents\StartPage`（扩展实际加载目录）；
- CDP 脚本放临时目录，不要进仓库。

### 4. 发布前

```bash
node tools/preflight.js
```

再解压 zip 检查包内版本、query、`node --check`、无临时诊断。

---

## 四、目录速查

```text
modules/            功能模块（registry / core / debug / 各组件）
styles/style1.css   样式一专属
styles/style2.css   样式二专属
styles/style3/      样式三 base / material / overrides
styles/style4.css   新样式（示例）
ui-registry.js      样式、主题、取色矩阵注册表
ui-final.css        共用最终覆盖（仍有很多 S1+S2 规则，且不是最后加载）
motion.css          交互动效（最后加载）
```

更细的模块表见 `modules/README.md`，调试命令见 `docs/DEBUG.md`。
