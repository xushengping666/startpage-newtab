# StartPage 交接文档

更新时间：2026-12-10

## 1. 项目位置

- 工作区：`C:\Users\25039\Documents\deepseek-harness\default-workspace\StartPage`
- 扩展实际加载目录：`C:\Users\25039\Documents\StartPage`
- 类型：Edge/Chrome Manifest V3，未打包扩展
- 扩展 ID：`jbbpipijnhljkkhdbfimmohcdjmlfcnf`
- 仓库：https://github.com/xushengping666/startpage-newtab
- 宿主：`SPBridge`，HTTP `http://127.0.0.1:6806`

## 2. 当前状态

- 版本：`2.43.166 / build 978`
- 当前 HEAD：`358e399`（2.43.70 为 `57ece14`）
- GitHub 最新 Release：`v2.43.157`
- `v2.43.62` 已撤回：Release 和 tag 已删除，但 commit `0efdaa8` 仍在 main 历史里
- `v2.43.63` 未发布，相关改动已回滚
- 不要恢复 2.43.62 的“中图按窗口放大”改动；当前 WE 启动帧沿用 2.43.61 逻辑

### 最近的重要修复

- 2.43.24–2.43.59：设置面板/菜单/剪贴板/启动面板可读性；便签标签、脚本面板、示教向导取色；首屏入场；WE 启动链路；性能轮询
- 2.43.60：Dock 点击动画被入场动画覆盖
- 2.43.61：WE 交叉淡化缩短（画布 0.55s、静帧 1.15s→后续静止）
- 2.43.64：回退到宿主封面时模糊压暗，避免竖版封面被裁成清晰局部
- 2.43.65：修复 Monet 调色板缓存明暗写反（`isLightNow`）；`boot.js` 丢弃明暗不符的旧缓存
- 2.43.66：渐进式模块化（extra.js 3626→1176 行），新增 modules/ 与 styles/
- 2.43.67：继续拆 app.js（4614→3771 行），新增 monet/notes-fab/clipboard/script-runner/dock-magnify；修复“显示音乐播放器”设置行被同名 mkRow 覆盖
- 2.43.72：继续拆 app.js（3615→3047 行），新增 clock/theme/search；时钟、主题、搜索的建议/历史/聚焦虚化迁入模块，自动主题与主题揭示保持原行为
- 2.43.73：继续拆 app.js（3047→2784 行），新增 wallpaper；渐变/图片/视频/WE 挂载、失败回退、启动静帧迁入模块，applyBackground/ensurePlaying/playVideoSrc 保留包装
- 2.43.74：修复 Dock 点击动画消失（`lastDragEnd` 被误搬进 dock-magnify 导致点击处理器 ReferenceError）；动画 1.1s、跳转 1.2s 完整播放
- 2.43.75：修复图片 ARGB 取色缓存；monet 补 `imageSigValue()` 并暴露 `__spQuantizeSmall`，写入/命中链路打通
- 2.43.76：修复后台标签页恢复后 Dock 放大失效（rAF 暂停导致 `springRaf` 卡住）；回归脚本加固
- 2.43.77：拆出 icons 模块（图标获取/合成/IDB 缓存/自定义上传）；app.js 2788 → 2405 行
- 2.43.78：拆出 dock-ui 模块（Dock 渲染/点击动画/尺寸）；app.js 2406 → 2354 行
- 2.43.79：样式三收尾，ui-final 剩余的样式三规则迁入 styles/style3/overrides.css
- 2.43.80：拆出 layout 模块（自由摆放/拖动）；extra.js 1176 → 1115 行
- 2.43.90：修复新开页面透明→模糊跳变（入场动画不再对玻璃容器做 opacity、设置面板懒构建、boot 首帧模式与玻璃参数预置、Monet 签名校验）
- 2.43.91：恢复 Dock 图标错开入场（删除覆盖 tileIntro 的 inner 规则）
- 2.43.92：交互动效补全（列表项、轻量按钮、表单焦点、播放器焦点、Dock 更多/添加、浮层开合）
- 2.43.93：右上角圆钮补 hover 上浮/放大动效
- 2.43.94：UI 令牌第一阶段（字号/间距/圆角/阴影变量 + 三处零差值映射）
- 2.43.95：UI 令牌第二阶段（搜索框/天气/便签标题映射，样式三同步）
- 2.43.96：显示字号令牌化（时钟/日期）
- 2.43.97：文字层级令牌（日期/天气/便签主/次/弱三档）
- 2.43.98：WE 对比度采样，亮壁纸下 bg-light 时钟/日期/天气切深色
- 2.43.99：对比度改为换壁纸/深浅时刷新；WE 抓帧黑帧校验
- 2.43.100：全组件对比度审计脚本；天气预报小字对比度修复
- 2.43.101：样式三选中态按钮改用 on-primary 文字色
- 2.43.103：修复选中标签 hover 被通用 hover 覆盖为深底深字
- 2.43.104：设置面板对比度实测；页脚深/浅对比度修复
- 2.43.105：会话数字徽标深色文字兜底；三样式对比度实测
- 2.43.106：会话数字徽标改用 primary-container 配色；三样式 × 深浅 × Monet 实测 7.25+
- 2.43.107：修复浅色会话数字白字（text-fill 跟随 color）；ui-glass 缓存参数纳入 preflight
- 2.43.108：修复便签对比度：text-fill 跟随 color；深色玻璃透光下提亮标签/占位；样式三选中标签改 on-container
- 2.43.109：UI 令牌第三阶段：设置面板字号/间距/圆角接入令牌；样式三保留 Material 设计
- 2.43.110：播放器展开/收起动效：回弹曲线、内容错峰；修复收起 transition 被 `html body .np` 覆盖
- 2.43.111：UI 令牌第四阶段：右键/更多/会话/应用菜单与剪贴板面板接入间距/圆角令牌
- 2.43.112：UI 令牌收尾：联想/启动器/快捷弹窗/应用菜单内部/剪贴板内部/便签/播放器卡片
- 2.43.113：修复样式一/二深色选中按钮被面板浅灰文字覆盖，选中与 hover 保持 on-primary
- 2.43.114：联想框隐藏原生滚动条，保留滚轮/键盘滚动
- 2.43.115：修复联想选中行右侧圆角被 hover 位移裁切；改为强调条 + 轻阴影
- 2.43.116：恢复原 hover 动效与配色，改为容器右侧预留空间容纳位移（取代 115 方案）
- 2.43.117：联想选中行背景/文字改为 Monet secondary-container 取色，三样式深浅统一
- 2.43.118：修复样式一搜索聚焦后便签仍可见，聚焦时隐藏、Esc 恢复
- 2.43.119：修复搜索历史点删除后联想框缩回，保持输入框焦点
- 2.43.120：便签聚焦淡出/上浮动效；历史删除折叠 + 剩余行 FLIP 上移
- 2.43.121：修复删除历史后联想框闪烁：重建时禁用行入场动画
- 2.43.122：删除历史只移除单行，不再重建列表，消除剩余条目闪烁
- 2.43.123：架构契约化试点：clock 注入 hosts；新增架构审视文档；清理重复样式文件
- 2.43.124：事件总线；search 视图分离（sug-view）；删除按 value、notes 订阅 search:focus
- 2.43.125：wallpaper 事件化：wallpaper:changed 替代直接 refreshContrast；新增亮/暗图探针
- 2.43.126：WE 抓帧刷新改用 wallpaper:changed，we.js 的全局对比度依赖清零
- 2.43.127：Monet 订阅 wallpaper:changed（350ms debounce）事件驱动取色
- 2.43.128：设置控件工厂内聚进 settings.js；extra.js 只留 mkRow；新增控件探针
- 2.43.129：设置行数据化试点：背景页 3 行改用 ROW_SCHEMA + renderRows
- 2.43.130：搜索页 5 行、外观页 10 行迁移到 ROW_SCHEMA
- 2.43.131：组件页、Dock 页、交互页简单行迁移到 ROW_SCHEMA
- 2.43.132：阶段 5：清理未引用 ui-monet.css；新增耦合基线工具（!important 1888 / DOM 102 / 全局 94）
- 2.43.133：we.js 的 window.__sp.S 改为注入 S；全局引用 94 → 57
- 2.43.134：阶段 5：清理 dock.css 重复规则；基线工具增加预算提示
- 2.43.135：we 暴露模块 API；wallpaper 走 API 挂载/卸载；全局引用 57 → 44
- 2.43.136：settings 模块状态内聚；全局引用 44 → 39
- 2.43.137：性能/内存优化：播放器进度 rAF 按需启停；WebWallGL vendor 缓存参数跟随 build；修复 view transition 打断的 unhandledrejection；泄漏矩阵验证无增长
- 2.43.138：阶段 3 模块 API 化：monet/theme/wallpaper/settings/we 跨模块调用收口；删除 4 个无调用方全局导出；全局引用 39 → 23
- 2.43.139：阶段 4 收尾：设置面板 8 个页面段拆为具名渲染函数；DOM 顺序、事件与定时器时机不变；修复 WE 预取 query
- 2.43.140：阶段 5 第一批：删除 6 组完全重复 CSS 规则块；`!important` 1888 → 1879
- 2.43.141：阶段 5 第二批：样式三删除被覆盖的死声明 301 条；`!important` 1879 → 1709
- 2.43.142：阶段 5 第三批：ui-final/ui-glass/ui-player 删除死声明 102 条；`!important` 1709 → 1627；全部文件死声明为 0
- 2.43.143：修复下载接管丢文件：SPBridge 未开始/失败时保留或重新发起浏览器下载；失败判断优先于完成判断
- 2.43.144：SPBridge 任务修剪按完成时间；下载接管清理顺序、done 判定与回退兜底完善
- 2.43.145：下载接管移除 pause/resume，避免下载停在“已暂停”；成功取消前删除已完成的重复文件
- 2.43.147：下载接管取消后立即擦除下载记录，避免 Edge 显示“无法下载 - 网络问题”
- 2.43.148：下载接管恢复 /add 成功即取消的时序，消除等待窗口内的 Edge 失败提示
- 2.43.149：SPBridge 下载完整性校验（单流/并行）与 SHA-256；通知显示哈希前 12 位
- 2.43.150：修复 choice 类设置不触发 onChange（下载类型接口地址、WE 质量等不应用）
- 2.43.151：GitHub Release 下载自动比对官方 sha256 digest；无法获取时回退显示实际哈希
- 2.43.152：非 GitHub 下载自动探测同目录 .sha256/SHA256SUMS/SHASUMS256.txt 并比对
- 2.43.153：aria2/qB RPC 失败不取消浏览器下载；qB 仅接管 .torrent 链接
- 2.43.154：SPBridge 按偏移写盘 + `.spbridge.part` 断点续传；失败不残留最终文件、不截断旧文件
- 2.43.155：SPBridge 过期 part 清理、meta 失败日志、单流跨重启不续传、Flush(true) 刷盘
- 2.43.156：SPBridge 默认下载目录改为 `StartPage下载`，旧目录首次启动自动迁移
- 2.43.157：阶段 5 第一批：删除 1 条被 ID 特异性覆盖的 outline !important；基线 1626
- 2.43.158：修复搜索框描边粗细在深色模式被玻璃层 1px 边框覆盖
- 2.43.159：SPBridge 新增 `/config` 线程数 HTTP 兜底；解决普通实例占端口时设置不生效
- 2.43.160：修复非 GitHub 下载成功后误回退并循环下载（未定义 `url` + `probeChecksum` 回调错位 + 回退下载被再次接管）；SPBridge 按服务器探测并发（4/8/16/32/64，按成功数取上限并缓存 10 分钟），514 限流降并发重试，仍失败改单流收尾
- 2.43.161：修复单曲循环时进度条卡在结尾（同曲位置回退保护误判重播）；下载默认直连、失败自动切代理，分片数跟随探测并发
- 2.43.162：修复唱片封面加载后仍残留占位首字（图片加载成功时清空标签文字）
- 2.43.163：其他播放器接管显示：SMTC 优先正在播放的会话；SPlayer 暂停时不再抢显示；封面按当前播放源选择
- 2.43.164：修复浅色主题下音乐组件标题/歌手/专辑/按钮仍为白色（`--frost-ink` 未定义）
- 2.43.165：音乐组件控件按主题明暗（深色加深强调色/浅槽，浅色提亮强调色/深槽）
- 2.43.166：撤销 2.43.165 的控件配色实验，恢复专辑强调色
- 回归缺口已补：`debug/probe-storage-paths.js` 覆盖图片/视频 IDB 成功路径、启动静帧与 ARGB 缓存写入

## 3. 关键架构

### 入口

- `manifest.json`：MV3 清单、版本
- `index.html`：页面骨架、内联基础样式、脚本入口
- `boot.js`：首帧壁纸/主题前置（含 WE 启动帧选择）
- `boot-theme.js`：首帧主题类，避免先深后浅

### 核心

- `app.js`：Dock、设置面板、播放器、图标下载、Monet 取色入口
- `extra.js`：设置构建、主题、WE、菜单、下载、脚本、快捷方式；同时负责模块初始化
- `background.js`：service worker

### 模块协议（渐进式）

`modules/` 下每个文件只做两件事：

1. 在 `window.SPModules` 上注册 `{ init(ctx) }`；
2. 通过 `init(ctx)` 返回本模块对外的 API（如 `{ load, reset }`、`{ render, bind }`）。

`extra.js` 在 IIFE 顶部统一初始化：

```js
var MODULES = window.SPModules || {};
var modWeather = MODULES.weather ? MODULES.weather.init({ S, $, persist }) : null;
```

调用点只通过 `modWeather.load(...)`、`modNotes.render()` 访问，模块不直接依赖 `extra.js` 的闭包。
`index.html` 中模块脚本在 `app.js` 之后、`extra.js` 之前加载。

已拆出：

- `modules/modes.js`：样式一/二/三的状态类切换与样式卡片选中态（app.js 的 `applyMode` 委托给它）
- `modules/clock.js`：时间/日期/农历渲染，自动主题跨昼夜重算（app.js 的 `paintClock` 委托给它）
- `modules/theme.js`：深浅色、前景色、字体、主题按钮与带揭示的主题切换（app.js 的相关函数委托给它）
- `modules/search.js`：搜索前缀、联想、历史、聚焦虚化与每日引用（含事件绑定与 `doSearch`）
- `modules/wallpaper.js`：渐变/图片/视频/WE 背景挂载、失败回退、启动静帧与视频海报（app.js 的三个背景函数委托给它）
- `modules/icons.js`：图标获取、合成、IDB 缓存、自定义上传（app.js 的图标函数与 pickIcon 委托给它）
- `modules/dock-ui.js`：Dock 渲染、点击动画、入场与尺寸变量（app.js 的 paintDock/applyDock 委托给它）
- `modules/layout.js`：组件自由摆放与指针拖动（extra.js 的 applyLayout/enableDrag 委托给它）
- `modules/weather.js`：天气（缓存、重试）
- `modules/notes.js`：样式一/二常驻便签
- `modules/hotkeys.js`：全局快捷键
- `modules/search-prefix.js`：搜索前缀
- `modules/ctx-menu.js`：Dock 图标右键菜单
- `modules/slideshow.js`：壁纸轮播
- `modules/bookmarks.js`：书签导入
- `modules/dock-density.js`：Dock 密度 class
- `modules/now-playing.js`：正在播放（SPlayer 胶囊/卡片、拖动、尺寸、设置项）
- `modules/we.js`：Wallpaper Engine（列表、挂载、缓存帧、抓帧、属性面板、帧栏、频谱）
- `modules/settings.js`：设置面板构建、卡片分组、页面导航、下载配置同步
- `modules/monet.js`：Monet 取色（采样、色板、`__applyMonet` 等入口；自执行，加载在 app.js 之后）
- `modules/notes-fab.js`：样式三便签浮层（`#noteFab` 打开/关闭；自执行，加载在 app.js 之后）
- `modules/clipboard.js`：剪贴板历史面板（打开/关闭、列表、捕获、粘贴菜单）
- `modules/script-runner.js`：脚本执行器（runScript / runStepsLocal）
- `modules/dock-magnify.js`：Dock 图标放大/弹簧、nametip
- `modules/core.js`：核心状态与存储（KEY/DEF/load/save/toast/syncGlobalDock/siteKey/canonUrl）
- `modules/debug.js`：`__spDebug()` 调试入口、模块 debug 汇总与最近错误收集
- `modules/component-template.js`：新增组件模板（不加载，复制使用）
- 扩展步骤：`EXTENDING.md`；调试命令：`DEBUG.md`；模块索引：`modules/README.md`
- 项目状态与待办：`STATUS.md`；AI 调试修改手册：`AI-DEV.md`；回归/探针/打包脚本：`debug/`（不进入发布 zip）

### 样式目录

```text
styles/
  style1.css                 样式一专属覆盖层（已迁入 Dock 规则）
  style2.css                 样式二专属覆盖层（已迁入会话胶囊、Dock、便签、剪切板规则）
  style3/
    base.css                 原 ui-test.css（样式三基础布局）
    material.css             原 ui-m3.css（样式三 Material）
    overrides.css            从 ui-final 迁入的 71 条样式三纯规则
```

加载顺序：`styles/style3/base.css` → `styles/style3/material.css` → `ui-glass.css`（样式一/二共用玻璃基座）→ `ui-final.css` → `styles/style1.css` → `styles/style2.css` → `glass-real.css` → `motion.css`。

样式一/二目前仍共用 `ui-glass.css` 和 `ui-final.css`；专属规则迁移时只放各自文件，不要复制共用基座。

待拆：

- `extra.js` 剩余为菜单/图标升级/启动/内存协调层，强耦合；布局拖动已拆出，其余建议保留
- `app.js` 的设置面板/播放器等核心；图标、Dock、背景已完成拆分

`ui-final.css` 的样式三专属规则（@media 便签定位、四圆钮玻璃底/图标色）已迁入 `styles/style3/overrides.css`；剩余为 S1/S2 共用基座与混合选择器，不再拆分。

当前行数（2.43.80）：`app.js` 约 2354 行、`extra.js` 约 1115 行、`modules/we.js` 约 1014 行、`modules/now-playing.js` 约 720 行、`modules/settings.js` 约 549 行、`modules/icons.js` 约 456 行、`modules/search.js` 约 431 行、`modules/wallpaper.js` 约 348 行、`modules/monet.js` 约 341 行、`modules/script-runner.js` 约 215 行、`modules/core.js` 约 198 行、`modules/theme.js` 约 174 行、`modules/clipboard.js` 约 177 行、`modules/dock-ui.js` 约 114 行、`modules/layout.js` 约 112 行、`modules/dock-magnify.js` 约 121 行、`modules/clock.js` 约 105 行。

拆新模块时：

- 顶部注释写职责、依赖的 `ctx` 字段、对外 API、调用方；
- 模块只依赖 `ctx`，不要直接访问 `extra.js` 内部变量；
- 在 `index.html` 加脚本、在 `extra.js` 顶部实例化、修改所有调用点；
- 跑 `node --check`、两处 preflight，并做冒烟（模块、便签、快捷键、设置面板）。

### 样式加载顺序

```text
ui-test.css
ui-m3.css        ← 样式三
ui-glass.css
ui-player.css
ui-contrast.css
ui-search.css
ui-dark.css
ui-final.css     ← 大多数最终覆盖
glass-real.css   ← 在 ui-final 之后
motion.css       ← 最后
```

`ui-final.css` 不是最后加载；规则不生效时先查 `glass-real.css`、`motion.css` 和 DevTools 的获胜规则，不要继续叠 `!important`。

### 状态与主题

- 设置：`localStorage` 的 `startpage.v2`
- 大对象（图片/视频）：IndexedDB
- Monet 变量：`--monet-*`；玻璃变量：`--g-*`
- 玻璃模式：`body:not(.glass-flat)` 实时模糊；`body.glass-flat` 半透明
- 默认 `glassMode: "flat"`
- 样式：style1（无 `ui-test`/`mode-simple`）、style2（`body.mode-simple`）、style3（`html.ui-test`）

## 4. 设置面板

```html
<div class="mask" id="mask">
  <div class="panel">
    <aside class="pnl-side">…导航…</aside>
    <main class="pnl-main" id="pnlMain">…内容…</main>
  </div>
</div>
```

- 导航：`#pnlNav`；内容区：`#pnlMain`
- 设置项：`mkRow/mkRange/mkChoice/mkColor` 动态生成
- 页面切换：`bindPanelNav()`
- 侧栏配色由 `ui-glass.css` 的 `--g-surface-low`/`--g-variant` 决定；若侧栏深底深字，先查 `--monet-surface-low/high` 是否和当前明暗一致
- 旧版 Monet 缓存可能明暗写反；2.43.65 起 `boot.js` 会按 `surface` 亮度丢弃不符的缓存；仍异常时清 `localStorage["sp.monet"]`

## 5. WE 壁纸

- 宿主列表：`GET http://127.0.0.1:6806/we/list`
- 挂载：`window.__spMountWe(id)`
- 渲染：`vendor/webwallgl.global.min.js`
- 代码位置：`extra.js` 的 `Wallpaper Engine` 段

### 启动帧行为（2.43.65）

1. `boot.js` 依次选择启动静帧：`sp.we.bootMid` → `sp.we.bootFrame` → 宿主封面。
2. 使用宿主封面时给 `html` 加 `sp-boot-cover`，`ui-final.css` 对 `::before` 做 `blur(28px) brightness(.72) scale(1.1)`，只作氛围底。
3. `bootMid`/`bootFrame` 的 `Id` 必须等于当前 `S.weId`，否则视为不匹配。
4. `__spMountWe` 会读取 IndexedDB 缓存帧设置 `weStage` 背景；画布 reveal 后 0.55s 淡入；旧帧 `#weFade` 0.4s 淡出。
5. 揭示后约 6 秒 `weCapture` 抓帧，保存完整帧、中图和缩略图，并更新缓存。
6. 启动静帧在 reveal 后 1200ms 移除。

### 已知问题 / 可继续优化

- 启动静帧（`bootMid`）和缓存帧（6 秒抓帧）可能是不同画面，启动时可能看到两次内容变化。
- 2.43.63 曾尝试“揭示后 1.6 秒抓早期帧、5 秒抓帧不覆盖首帧、启动跳过缓存帧”，因启动泛白/两帧体验回滚；后续要改可参考该思路。
- SPBridge 未启动时 `cover?id=...` 会 `ERR_CONNECTION_REFUSED`，WE 不可用；先启动 `host/SPBridge.exe`。
- 大场景初始化会占用主线程；`whenIntroSettled` 只等搜索/时钟主视觉动画结束，避免和入场叠加。

## 6. 入场动效

- 首屏组：搜索/时钟/工具/Dock；关键帧在 `motion.css` 与 `index.html` 的 `tileIntro`
- 动画只用独立 `translate`/`scale`/`opacity`，不要写 `transform`，否则会覆盖样式三居中与 Dock 弹簧
- `body.intro` 生命周期：`extra.js` / `app.js` 共用 `__introDone`，3600ms 后移除
- 便签/唱片机：`transition + @starting-style`，避免 `display:none` 切换时动画首帧闪出
- Dock 点击：`.tile.press` 的 `tilebounce` 为 `!important`；点击时给 body 加 `intro-tiles-done` 让 `tileIntro` 退出
- 动效清单：`MOTION.md`

## 7. 发布流程

### 7.1 版本

同步：

- `manifest.json` 的 `version`
- `index.html` 的 `build N`
- `index.html` 资源查询：`app.js?v=N`、`extra.js?v=N`、`ui-final.css?v=N`、`boot-theme.js?v=N`、`motion.css?v=N`

### 7.2 门禁

```bash
node tools/preflight.js
```

检查 JS 语法、版本/build、四个必需资源查询、临时诊断残留。

### 7.3 打包

发布 zip 白名单（不含 `HANDOVER.md`、``、`tools/`、`CHANGELOG.md`）：

```text
app.js background.js boot.js boot-theme.js boot-mode.js boot-body.js dock.js extra.js menu.js motion.js ui-registry.js
dock.css glass-real.css motion.css ui-*.css
index.html manifest.json
glass-noise.png icon*.png LICENSE README.md scripts.json .gitignore 一键安装.bat
host/SPBridge.exe host/以管理员身份运行桥接.bat
vendor/ previews/
modules/ styles/
```

同时把 `host/SPBridge.exe` 复制为 `SPBridge-<ver>.exe` 作为单独资产。

### 7.4 包内二次检查

解压 zip 后检查：

- `manifest.json` 版本
- `index.html` build 与资源查询
- `node --check` 包内 `app.js`/`extra.js`/`boot.js`
- 无 `临时性能诊断` / `临时错误捕获` / `spErrBox`
- 关键修复存在（必要时 grep）

### 7.5 发布

```bash
git add <明确文件>            # 不要 git add -A，避免带上 HANDOVER.md
git commit -m "release: vX.Y.Z (build N)"
git push origin main
git tag vX.Y.Z && git push origin vX.Y.Z
gh release create vX.Y.Z StartPage-X.Y.Z.zip SPBridge-X.Y.Z.exe \
  --title "vX.Y.Z · build N" --notes-file release.md
```

发布后下载校验：

```bash
gh release download vX.Y.Z -p "StartPage-X.Y.Z.zip" -D /tmp/check
sha256sum /tmp/check/StartPage-X.Y.Z.zip
```

网络不通时走 7897 代理：`export HTTPS_PROXY=http://127.0.0.1:7897 HTTP_PROXY=http://127.0.0.1:7897`。

## 8. 调试方法

- 调试实例：`C:\tmp\edge-debug-profile`，启动 Edge 时必须用正斜杠路径 + 端口：

```bash
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank
```

- 常用 CDP 脚本在 `C:\Users\25039\AppData\Local\Temp\sp-audit`（临时目录，不是仓库）
- 统一调试入口：`window.__spDebug()`（版本/模块/S/样式类/Monet/DOM/最近错误），详见 `DEBUG.md`
- 页内诊断：F12 Console 读 `--monet-*`、`getComputedStyle`、`window.__spWeDebug()`
- 取色缓存：`localStorage["sp.monet"]`；异常时删除后重载
- 发布前必须重载扩展并确认页脚 build

## 9. 已知容易踩的坑

- `ui-final.css` 不是最后加载
- 实时模糊层（`html body:not(.glass-flat)`）会给玻璃组件设白色 `-webkit-text-fill-color`；只改 `color` 不会改变文字实际绘制色，必须同时设 `-webkit-text-fill-color: currentColor`（便签标签、会话数字均已踩过）
- 大量 `!important` 和 ID 选择器互相覆盖，改前查获胜规则
- 扩展页强缓存；资源 query 必须随 build 更新
- 删除代码前先 `git diff`，不要按标记截断到文件末尾（曾删掉 `extra.js` 外层闭包）
- 发布前只检查源码不够，必须检查 zip 内文件
- `extra.js`/`app.js` 的版本查询必须与 build 同步
- Monet 调色板明暗缓存：`applyArgb` 的 `isLightNow` 必须是 `!isDark`（已修，勿回退）
- Monet 启动缓存还必须校验壁纸签名（`bgMode/weId/imgKey`）：只校验明暗会在切换壁纸后用旧色板，首帧跳色
- `boot.js` 的资源查询也必须在 preflight 版本检查里：曾长期停在 `v=865`，旧 boot 逻辑可能被缓存
- 拆模块时注意 `var mkRow = ctx.mkRow` 与模块内部同名函数冲突：正在播放设置行曾因此变成空行（已改为 `mkShowRow`）
- 拆模块时变量随代码段误搬会造成悬空引用：`lastDragEnd` 被搬进 dock-magnify、点击处理器仍引用，直接抛 `ReferenceError` 吞掉整个点击动画；回归需覆盖真实点击路径，不能只测 hover
- `boot.js` 的启动帧/封面回退会影响首帧观感；改 WE 抓帧时同时测“启动两帧”和“封面竖图”
- `HANDOVER.md` 不进入发布 zip，且不要用 `git add -A`

## 10. 快速验证清单

- [ ] 新标签页能打开，页脚 build 正确
- [ ] 设置面板能打开，左侧导航每一项文字清晰
- [ ] 样式一/二/三，取色开/关，浅色/深色下设置面板与菜单可读
- [ ] 便签、唱片机入场不闪、不割裂
- [ ] Dock 点击动画完整（`tilebounce`）
- [ ] WE 启动：有本地帧时正常；无帧时封面模糊底；无 SPBridge 时提示/回退正常
