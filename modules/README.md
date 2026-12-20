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
| `bus.js` | 轻量事件总线（on/once/off/emit/history/debug），由组合根注入 | `app.js` |
| `core.js` | 核心状态与存储（唯一 DEF、load/save/toast/syncGlobalDock/autoLight/resolveLight） | 自执行，app.js 前 |
| `cache.js` | 缓存与签名单一事实源（`window.SPCache`：启动静帧、缩略图、ARGB、Monet 色板与 `imageSig`） | 自执行，app.js 前 |
| `idb.js` | IndexedDB 封装（`idbOpen/Reset/Put/Del/Get`，大对象读写与缓存） | `app.js` |
| `sessions.js` | 会话快照、稍后阅读列表、便签标签动效与迁移 | `app.js` |
| `scripts-ui.js` | 脚本管理列表、编辑器、示教向导、AI 导入与执行结果弹窗 | `app.js` |
| `quick-modal.js` | 快捷弹窗（`#qmodal` 会话/稍后阅读）与样式二快捷方式启动器 | `app.js` |
| `mem-guard.js` | 后台标签/空闲视频静帧释放与恢复状态机、按需定时器管理 | `extra.js` |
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
| `ctx-menu.js` | Dock 与样式二快捷方式图标右键菜单 | `extra.js` |
| `slideshow.js` | 壁纸轮播 | `extra.js` |
| `bookmarks.js` | 书签导入 | `extra.js` |
| `dock-density.js` | Dock 密度 class | `extra.js` |
| `now-playing.js` | 正在播放（样式一/三黑胶唱片与卡片、拖动、尺寸；向外部模块提供单路状态订阅与播放控制 API） | `extra.js` |
| `s2-island.js` | 样式二顶部居中灵动岛音乐组件（单容器五态弹性形变、莫奈毛玻璃、复用 now-playing 单路数据） | `extra.js` |
| `we.js` | Wallpaper Engine（列表、挂载、抓帧、属性） | `extra.js` |
| `settings.js` | 设置面板构建、卡片、导航、控件工厂（toggle/range/choice/color） | `extra.js` |
| `clipboard.js` | 剪贴板历史面板 | `app.js`（S 赋值后） |
| `script-runner.js` | 脚本执行器 | `app.js` |
| `dock-magnify.js` | Dock 放大/弹簧、nametip | `app.js` |
| `monet.js` | Monet 取色、`__applyMonet` 等 | 自执行，app.js 后 |
| `debug.js` | `__spDebug()` 调试入口与错误收集 | 自执行，app.js 后 |
| `test-api.js` | `window.__spTest` 自动化/人工测试接口（状态切换、健康/z-index/对比度/视口/帧率自检，未调用零开销） | 自执行，debug.js 后 |

## 加载顺序（index.html）

```text
modules/registry.js
modules/bus.js
modules/core.js
modules/cache.js
modules/modes.js
modules/ctx-menu.js
modules/slideshow.js
modules/bookmarks.js
modules/dock-density.js
modules/now-playing.js
modules/s2-island.js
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
modules/idb.js
modules/sessions.js
modules/scripts-ui.js
modules/quick-modal.js
modules/mem-guard.js
app.js
modules/notes-fab.js
modules/monet.js
extra.js
modules/debug.js
modules/test-api.js
```

定义型模块放在 `app.js` 之前；依赖 `app.js` 已初始化的自执行模块放在 `app.js` 之后。

## 调试

- 统一调试入口：`window.__spDebug()`（含 `moduleDebug`，会调用模块的 `debug()`）
- 自动化/自检入口：`window.__spTest.runAll()`、`await window.__spTest.checkPerf(1000)`、`window.__spTest.snapshot()`
- 一键版本与门禁：`python3 tools/bump.py --check` / `python3 tools/bump.py --patch`
- 模块列表：`SPModules.list()` / `Object.keys(window.SPModules)`
- WE：`window.__spWeDebug()`
- 缓存与签名：`SPCache.debug()`（不再散落硬编码 `sp.*` 键）
- 详见 `docs/DEBUG.md`；新增样式/组件见 `docs/EXTENDING.md`
