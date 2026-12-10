# StartPage 扩展架构与接口

> 版本：2.43.112 / build 924
> 适用范围：Windows Edge / Chrome 的新标签页扩展 + 本机 SPBridge + Wallpaper Engine 渲染

---

## 1. 总体结构

```mermaid
flowchart TB
  subgraph Page[新标签页 index.html]
    BOOT[boot-mode.js / boot-theme.js / boot-body.js / boot.js<br/>首帧模式、主题、玻璃参数、壁纸静帧]
    MODULES[modules/*.js<br/>22 个注册模块 + 3 个自执行模块]
    APP[app.js / extra.js<br/>页面编排与扩展层]
    CSS[styles/style1-3 + ui-*.css + motion.css<br/>样式与动效]
  end
  subgraph BG[扩展后台]
    BACKGROUND[background.js<br/>原生宿主/下载/通知]
    MENU[menu.js<br/>Alt+M 菜单]
    DOCKJS[dock.js<br/>全站 Dock 内容脚本]
  end
  subgraph Host[本机]
    SPBRIDGE[SPBridge.exe<br/>HTTP 127.0.0.1:6806]
    WE[Wallpaper Engine<br/>创意工坊 431960]
  end
  MODULES --> APP
  APP --> CSS
  APP -->|chrome.runtime| BACKGROUND
  APP -->|fetch| SPBRIDGE
  SPBRIDGE --> WE
  BACKGROUND -->|connectNative| SPBRIDGE
  DOCKJS -->|chrome.storage| BACKGROUND
```

---

## 2. 文件职责

| 文件 / 目录 | 职责 |
|---|---|
| `index.html` | DOM、内联基础样式、UI 令牌 `:root`、脚本入口与 build 号 |
| `boot-mode.js` / `boot-body.js` | 首帧样式模式类（`ui-test` / `mode-simple` / `light`） |
| `boot-theme.js` / `boot.js` | 首帧主题变量、玻璃参数、Monet/WE 启动静帧 |
| `app.js` | 核心编排：状态、背景、主题、时钟、搜索、Dock、设置、会话、脚本 |
| `extra.js` | 扩展层：天气、便签、WE、轮播、全局 Dock、设置面板交互 |
| `modules/` | 按职责拆分的注册模块（见 [modules/README.md](../modules/README.md)） |
| `styles/style1.css` / `style2.css` / `styles/style3/` | 三样式专属规则 |
| `ui-*.css` | 历史样式层：基础、玻璃、Monet、播放器、最终覆盖 |
| `motion.css` | 交互、入场与动效（最后加载） |
| `background.js` | Service Worker：原生宿主、下载进度、通知、消息转发 |
| `dock.js` / `menu.js` | 全站悬浮 Dock / Alt+M 收藏菜单（Shadow DOM + dialog） |
| `debug/` | CDP 冒烟、探针、打包脚本（不进入发布 zip） |
| `tools/preflight.js` | 发布门禁：语法、版本、资源 query、临时诊断 |
| `tools/SPBridge/` | 本机宿主源码（C# / .NET 8） |
| `docs/` | 架构、AI 开发、调试、扩展、动效、状态文档 |

---

## 3. 启动流程

```mermaid
sequenceDiagram
  participant B as 浏览器
  participant Head as boot-mode / boot-theme
  participant Body as boot-body / boot.js
  participant M as modules/*
  participant App as app.js / extra.js
  participant Bridge as SPBridge

  B->>Head: 解析 head，设置样式模式与主题变量
  Head-->>B: 首帧背景/玻璃参数
  B->>Body: 设置 body 模式类、读取启动静帧
  B->>M: registry → 定义型模块注册
  B->>App: app.js 初始化，调用各模块 init(ctx)
  B->>App: extra.js 初始化扩展层
  App->>Bridge: /we/list、/we/wprops、/we/site（如 bgMode=we）
  App-->>B: render() 完成
```

### 3.1 首屏不闪的关键

1. 样式模式类在 `<head>` 最前由 `boot-mode.js` 写入，避免首帧无样式。
2. `boot-theme.js` 预置 `--glass` / `--bg-blur` / 主题色；`boot.js` 读取并校验 Monet/WE 静帧缓存。
3. WE 启动帧必须匹配 `weId + bgMode + 图片/视频签名`，否则丢弃。
4. 抓帧做 16×16 采样校验，全黑/全透明帧不覆盖有效缓存。
5. 设置面板首次打开时才构建，boot 空闲后预热，避免阻塞首屏。
6. 玻璃容器入场只做 `translate/scale`，淡入下放到内容，避免 `backdrop-filter` 在 opacity 动画期间不渲染。

---

## 4. 状态与存储

### 4.1 主配置

`localStorage["startpage.v2"]`，默认值定义在 `modules/core.js` 的 `DEF`（以代码为准）。主要字段：

```js
{
  engine: "bing", monet: true, monetVariant: "tonal",
  bgMode: "video",          // grad | image | video | we
  weId: "", weProps: {}, weAutoBigIds: [],
  img: "", clock24: true, theme: "auto", mode: "standard",
  dockAlpha: 40, dockSize: 50, dockSize2: 50, dockSize3: 50,
  font: "system", clockWeight: 400, historyLimit: 12,
  history: [], scripts: [], shortcuts: [...]
}
```

### 4.2 WE 相关存储

| 存储 | 内容 |
|---|---|
| `localStorage["sp.we.bootFrame"]` | 最近一次干净首帧 dataURL |
| `sp.we.bootFrameId` / `sp.we.bootFrameProps` | 帧对应 `weId` / 属性快照 |
| IndexedDB `spWeFrames` / `frames` | 首帧缓存：key = `weId:size:propsHash` |
| Cache API `sp-we-pkg-v1` | `scene.pkg` 持久字节缓存 |
| `S.weAutoBigIds` | 已同意自动加载的大场景 ID |

### 4.3 其他

| 存储 | 内容 |
|---|---|
| `localStorage["sp.monet"]` | Monet CSS 变量缓存（带壁纸签名） |
| `chrome.storage.local.spDock` | 全站 Dock 配置 |
| `chrome.storage.local.spClipHist` | 剪贴板历史 |
| `chrome.storage.local.spDownloader` | 下载器状态 |
| `chrome.storage.local.spSessions` | 会话快照 |
| `chrome.storage.local.spReadLater` | 稍后阅读 |
| `chrome.storage.local.spUi` | UI 亮暗提示 |

---

## 5. 模块系统

### 5.1 协议

```js
SPModules.register("example", {
  meta: { label: "示例", description: "..." },
  init: function (ctx) {
    var S = ctx.S;                 // 只依赖 ctx 注入的字段
    var api = { run: function () {}, debug: function () { return {}; } };
    this.api = api;
    return api;
  },
  debug: function () { return this.api ? this.api.debug() : null; }
});
```

- 定义型模块放在 `app.js` 之前，由 `app.js` / `extra.js` 调用 `init(ctx)`。
- 自执行模块（`monet`、`notes-fab`、`debug`）放在 `app.js` 之后。
- 模块内部不直接访问 `app.js` / `extra.js` 的闭包变量。
- 完整模块表与加载顺序见 [modules/README.md](../modules/README.md)。

### 5.2 注册表接口

```js
SPModules.register(name, def)
SPModules.get(name)        // { api, meta, debug }
SPModules.list()           // 已注册模块名
```

---

## 6. 前端接口

### 6.1 `window.__sp`

页面内主接口（兼容导出）：

```js
__sp.S                    // 当前配置对象
__sp.save()               // 保存配置
__sp.render()             // 全量重绘
__sp.paintDock() / paintClock()
__sp.applyTheme() / applyBackground() / applyColors()
__sp.toast(msg)
__sp.openPanel()
__sp.setImageFile(file) / setVideoFile(file)
__sp.idbGet / idbPut / idbDel
__sp.DEF
```

### 6.2 `window.__spSettings`

```js
__spSettings.open()
__spSettings.close()
__spSettings.rebuild()    // 强制重建（快捷方式变化时）
__spSettings.isOpen()
```

### 6.3 `window.__spWE`

```js
__spWE.mount(id?) / unmount() / reload()
__spWE.preview()          // 按当前 S.weId 刷新设置面板预览图
__spWE.step(n)            // 逐帧
__spWE.props()            // 当前生效属性
__spWE.debug()            // 实例/统计/缓存键
```

### 6.4 调试接口

```js
__spDebug()               // 版本、模块、S、样式类、Monet、DOM、errors
__spDebug().moduleDebug   // 各模块 debug() 汇总
__spWeDebug()             // WE 实例与诊断
```

---

## 7. 样式体系

### 7.1 三样式作用域

| 样式 | 选择器 | 说明 |
|---|---|---|
| 样式一 | `html:not(.ui-test)` 且 `body:not(.mode-simple)` | 中央时钟、底部 Dock、右侧便签 |
| 样式二 | `body.mode-simple` | 搜索 + 快捷方式网格，隐藏时钟/Dock/便签 |
| 样式三 | `html.ui-test` | Material You 仪表盘，独立圆角/间距设计 |

### 7.2 加载顺序与边界

1. `index.html` 内联基础样式与 UI 令牌 `:root`。
2. `styles/style3/base.css`、`material.css`、`ui-glass.css`。
3. `ui-final.css`（最终覆盖层，**不是最后加载**）。
4. `styles/style1.css`、`styles/style2.css`、`styles/style3/overrides.css`。
5. `motion.css`（动效最后加载）。

规则不生效时，先用 DevTools 查获胜规则，再查后加载的 `glass-real.css` / `motion.css`。

### 7.3 UI 令牌

定义在 `index.html` 的 `:root`：

| 令牌 | 值 |
|---|---|
| `--sp-fs-xs/sm/base/md/lg/display/date` | 12 / 14 / 16 / 20 / 27 / clamp / clamp |
| `--sp-space-1..7` | 4 / 8 / 12 / 16 / 24 / 32 / 48 |
| `--sp-r-sm/md/lg/xl/pill` | 8 / 12 / 16 / 20 / 999 |
| `--sp-shadow-1..5` | 层级阴影 |
| `--sp-text-primary/secondary/tertiary` | 主/次/弱文字色 |

新组件优先使用令牌；样式三保留 Material 独立设计。Dock 的 clamp 响应式间距不纳入固定令牌。

### 7.4 玻璃文字陷阱

实时模糊层 `html body:not(.glass-flat)` 会给玻璃组件的文字设置白色 `-webkit-text-fill-color`。只改 `color` 不会改变实际绘制色，必须同时设置：

```css
-webkit-text-fill-color: currentColor !important;
```

会话数字、便签标题/正文/占位均已按此修复。

---

## 8. 背景系统

### 8.1 模式

| 模式 | DOM | 说明 |
|---|---|---|
| `grad` | `#fx` | 动态渐变 |
| `image` | `#bgimg` | 图片/轮播 |
| `video` | `#bgvideo` | 视频，静音自动播放 |
| `we` | `#weStage` | WebWallGL 实时渲染 |

切换入口：`app.js` 的 `switchBg()` → `applyBackground()`。

### 8.2 WE 挂载生命周期

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Listed: /we/list
  Listed --> Loading: mount(weId)
  Loading --> Ready: mount() resolve / onReady
  Loading --> Timeout: 8s 看门狗
  Ready --> Loading: 切换壁纸
  Ready --> Idle: 非 WE 模式
  Timeout --> Listed: 保留缓存帧
```

不变量：

1. 同一 `weId` 同时只允许一个挂载任务；已挂载直接返回。
2. 切换壁纸才 `destroy` 旧实例。
3. 超过 40MB 默认不自动解析；用户授权后写入 `weAutoBigIds`。
4. 首帧抓取等作者提示框/启动动画结束；缓存键带属性快照。
5. 设置变化只 `setProperties`，不重新拉 pkg。

---

## 9. WE 属性与缓存

### 9.1 属性来源

1. `project.json.general.properties`：作者默认值。
2. WE 客户端 `config.json → wproperties`：用户已保存值（`/we/wprops`，扩展内修改优先）。
3. `S.weProps[weId]`：扩展内覆盖值。

### 9.2 控件类型

| 类型 | 控件 |
|---|---|
| `bool` | 滑动开关 |
| `slider` | range + 数值 |
| `color` | color picker，WE `"r g b"` ↔ hex |
| `combo` | select |
| `textinput` / `text` | input / textarea |
| `group` | 分组标题 |

### 9.3 缓存键与抓帧

```text
weId : fileSize : hash(排序后的 weProps)
```

- 设置变化 → 新键，不命中旧帧；旧帧保留，避免退回 preview。
- 抓帧使用 `inst.capture({ type: "image/jpeg", quality: 0.82 })`，不用 `canvas.toDataURL()`。
- 抓帧中间态若为全黑/全透明，不覆盖启动缓存。

---

## 10. SPBridge 宿主

| 项 | 值 |
|---|---|
| 可执行文件 | `host/SPBridge.exe` |
| 原生消息 ID | `com.spbridge.bridge`（旧 ID 回退 `com.pclbridge.bridge`） |
| HTTP | `http://127.0.0.1:6806` |
| 默认目录 | `%USERPROFILE%\Downloads\StartPage下载`（旧 `PCL扩展下载` 首次启动自动迁移） |

主要接口：

| 方法/路径 | 说明 |
|---|---|
| `GET /ping` | 名称/版本/线程/管理员状态 |
| `GET /status` | 下载任务 |
| `POST /add` | 新建下载 |
| `POST /launch` | 启动应用 |
| `/win/list` `/win/focus` `/win/rect` | 窗口 |
| `/clipboard` `/clipboard/history` | 剪贴板 |
| `/keys` `/type` `/click` `/cursor` | 输入 |
| `/uia/tree` `/uia/act` `/uia/pick` | UI Automation |
| `/nowplaying` `/cover` `/volume` `/media` | SMTC/媒体 |
| `GET /we/list` | WE 项目列表 |
| `GET /we/cover?id=<hex>` | 项目预览图 |
| `GET /we/site/<hex>/<rel>` | WE 资源（Range/CORS） |
| `GET /we/wprops?id=<hex>` | WE 客户端属性值 |

安全围栏：

- 只允许 `chrome-extension://` / `edge-extension://` / `null` Origin。
- `id` 是项目绝对路径的 UTF-8 hex。
- `/we/site` 解析后必须仍在项目目录内。
- scene 文件不启用 HTTP 缓存，避免脏读。

---

## 11. 后台与内容脚本

- `background.js`：连接 `com.spbridge.bridge`（失败回退旧 ID）；维护下载任务/通知；转发剪贴板、会话、稍后阅读；处理 `sp-open-menu`、`sp-toggle-dock` 等消息。
- `dock.js`：`<all_urls>` 注入；宿主 `<dialog>` + Shadow DOM；关键 CSS 用 `CSSStyleSheet` 内嵌，避免页面 CSP 拦截。
- `menu.js`：Alt+M 收藏菜单，同样使用 dialog + Shadow DOM + 内嵌 CSS。

---

## 12. 性能规则

1. 不在 200ms 循环里读 WebGL canvas。
2. 不用 `canvas.toDataURL()` 做缓存；用实例 `capture()`。
3. 同一 `weId` 不重复 mount。
4. 设置面板只构建一次；快捷方式变化才 `openPanel(true)`。
5. 长任务不放在首屏同步路径。
6. 大场景不自动解析；用户授权一次后记录 ID。
7. 首帧缓存/启动帧必须带状态键，避免串画面。
8. 切离 WE 时保留 pkg 缓存（`releasePkgCache:false`）。

---

## 13. 发布

1. 更新 `manifest.json` 的 `version`、`index.html` 的 `build N` 与全部资源 `?v=N`。
2. 更新 `CHANGELOG.md`、`docs/STATUS.md`、`docs/HANDOVER.md`。
3. `node tools/preflight.js`（安装目录再跑一次）。
4. `debug/smoke-full2.js` 全量回归，确认 `failed: []` / `errors: []`。
5. 打包 `StartPage-<ver>.zip`，检查 zip 内 manifest/build/query/语法。
6. 重载扩展验证，再提交、打 tag、创建 GitHub Release。
