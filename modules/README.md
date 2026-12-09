# modules/ 模块索引

## 协议

- 每个模块文件只做两件事：
  1. 在 `window.SPModules` 上注册 `{ init(ctx) }`；
  2. 由 `init(ctx)` 返回本模块的对外 API。
- 推荐用 `SPModules.register(name, def)`；`def` 可带 `meta`、`init(ctx)`、`debug()`，`SPModules.list()/get()` 可查。
- `app.js` / `extra.js` 负责初始化并注入共享依赖（`S`、`$`、`SP`、`persist`、`applyVars`、`mkRow` 等）。
- 模块内部只使用 `ctx`，不直接访问 `app.js` / `extra.js` 的闭包变量。
- 自执行模块（`monet`、`notes-fab`）在文件内直接运行，但必须在 `app.js` 之后加载。
- 新增样式 / 组件的完整步骤见 `docs/EXTENDING.md`；调试命令见 `docs/DEBUG.md`。

## 模块表

| 文件 | 职责 | 初始化方 |
| --- | --- | --- |
| `registry.js` | 初始化 `window.SPModules`，提供 `register/get/list` | 自执行 |
| `bus.js` | 轻量事件总线（`init()` 返回 on/off/emit），由组合根注入 | `app.js` |
| `core.js` | 核心状态与存储（KEY/DEF/load/save/toast/syncGlobalDock） | 自执行，app.js 前 |
| `component-template.js` | 新增组件模板（不加载，复制使用） | 不加载 |
| `modes.js` | 样式一/二/三的 class 切换与样式卡片 | `app.js` |
| `clock.js` | 时钟：时间/日期/农历、自动主题跨昼夜 | `app.js` |
| `theme.js` | 主题：深浅色、前景色、字体、主题按钮 | `app.js`（FONTS 定义后） |
| `search.js` | 搜索：前缀、联想数据、历史、聚焦虚化与每日引用 | `app.js` |
| `sug-view.js` | 搜索联想视图：渲染、开合、键盘选中、删除折叠动画 | `app.js`（组合根注入 search） |
| `wallpaper.js` | 壁纸：渐变/图片/视频/WE 挂载、回退、启动静帧 | `app.js` |
| `icons.js` | 图标：获取、合成、IDB 缓存、自定义上传 | `app.js` |
| `dock-ui.js` | Dock：渲染、点击动画、入场与尺寸变量 | `app.js` |
| `layout.js` | 布局：组件自由摆放与指针拖动 | `extra.js` |
| `weather.js` | 天气缓存与重试 | `extra.js` |
| `notes.js` | 样式一/二常驻便签 | `extra.js` |
| `notes-fab.js` | 样式三便签浮层（`#noteFab`） | 自执行，app.js 后 |
| `hotkeys.js` | 全局快捷键 | `extra.js` |
| `search-prefix.js` | 搜索前缀 `!g` / `!b` 等 | `extra.js` |
| `ctx-menu.js` | Dock 图标右键菜单 | `extra.js` |
| `slideshow.js` | 壁纸轮播 | `extra.js` |
| `bookmarks.js` | 书签导入 | `extra.js` |
| `dock-density.js` | Dock 密度 class | `extra.js` |
| `now-playing.js` | 正在播放（胶囊/卡片、拖动、尺寸） | `extra.js` |
| `we.js` | Wallpaper Engine（列表、挂载、抓帧、属性） | `extra.js` |
| `settings.js` | 设置面板构建、卡片、导航、控件工厂（toggle/range/choice/color） | `extra.js` |
| `clipboard.js` | 剪贴板历史面板 | `app.js`（S 赋值后） |
| `script-runner.js` | 脚本执行器 | `app.js` |
| `dock-magnify.js` | Dock 放大/弹簧、nametip | `app.js` |
| `monet.js` | Monet 取色、`__applyMonet` 等 | 自执行，app.js 后 |
| `debug.js` | `__spDebug()` 调试入口与错误收集 | 自执行，app.js 后 |

## 加载顺序（index.html）

```text
modules/registry.js
modules/bus.js
modules/modes.js
modules/ctx-menu.js
modules/slideshow.js
modules/bookmarks.js
modules/dock-density.js
modules/now-playing.js
modules/we.js
modules/settings.js
modules/clipboard.js
modules/script-runner.js
modules/dock-magnify.js
modules/weather.js
modules/notes.js
modules/hotkeys.js
modules/search-prefix.js
modules/clock.js
modules/theme.js
modules/sug-view.js
modules/search.js
modules/wallpaper.js
modules/icons.js
modules/dock-ui.js
modules/layout.js
app.js
modules/notes-fab.js
modules/monet.js
extra.js
modules/debug.js
```

定义型模块放在 `app.js` 之前；依赖 `app.js` 已初始化的自执行模块放在 `app.js` 之后。

## 调试

- 统一入口：`window.__spDebug()`（含 `moduleDebug`，会调用模块的 `debug()`）
- 模块列表：`SPModules.list()` / `Object.keys(window.SPModules)`
- WE：`window.__spWeDebug()`
- 取色缓存：`localStorage["sp.monet"]`
- 详见 `docs/DEBUG.md`；新增样式/组件见 `docs/EXTENDING.md`
