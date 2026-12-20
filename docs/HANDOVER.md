# StartPage 项目交接文档

更新时间：2026-12-20

---

## 1. 项目基本信息

- **源码工作区**：`C:\Users\25039\Documents\deepseek-harness\default-workspace\StartPage`
- **扩展实际加载目录**：`C:\Users\25039\Documents\StartPage`（修改源码后**必须同步到此目录**，再在 `edge://extensions` 重载生效）
- **项目类型**：Edge / Chrome Manifest V3 未打包新标签页扩展
- **扩展 ID**：`jbbpipijnhljkkhdbfimmohcdjmlfcnf`
- **GitHub 仓库**：https://github.com/xushengping666/startpage-newtab
- **本地桥接宿主**：`SPBridge`（`host/SPBridge.exe`，源码 `tools/SPBridge/Program.cs`，HTTP 监听 `http://127.0.0.1:6806`，Native Messaging 注册在 `host/com.spbridge.bridge.json`）
- **联动音乐客户端**：SPlayer（本地控制 API `http://127.0.0.1:25884/api/control/song-info`）+ Windows SMTC 兜底

---

## 2. 当前状态快照

- **当前版本**：`2.43.221 / build 1033`（本地已同步至 `C:\Users\25039\Documents\StartPage`，尚未 git commit / release）
- **GitHub 最新 Release**：`v2.43.157`
- 14 份独立 CSS 的 !important 当前共 655 处，逐文件上限见 tools/css-budget.json。
- **本地资源查询校验**：63 处 `?v=1033` 全部对齐
- **核心代码规模**：
  - `app.js`：约 1486 行（由 4614 行拆出多个高内聚模块后作为主组合根）
  - `extra.js`：约 859 行（由 3626 行收口，负责设置装配、菜单、WE/播放器/灵动岛初始化）
  - `background.js`：约 910 行（Service Worker，合并了核心消息与生命周期监听）
  - `modules/`：28 个注册业务模块 + 8 个基础设施/自执行模块
  - `tools/SPBridge/Program.cs`：约 2600 行（.NET 8 `win-x64` 单文件宿主，已于 2026-12-17 重编同步）

### 近期核心变更（`2.43.167 – 2.43.221`）

| 版本 / Build | 变更摘要 |
| --- | --- |
| `2.43.167 / 979` | 修复音乐组件播放/暂停按钮与进度/音量条在深浅模式下配色反转，在 `ui-player.css` 统一使用明暗适配令牌 `--np-ctl` / `--np-ctl-ink` / `--np-track` / `--np-thumb-ring` |
| `2.43.168–171 / 980–983` | 修复深浅切换时音乐组件卡顿重播入场动画与毛玻璃跳变；圆形揭示改用 WAAPI 驱动（`760ms cubic-bezier(0.4, 0, 0.2, 1)`），消除首帧闪跳、旧快照底色突变、样式三 0.7s 过渡覆盖与渐变壁纸异步跳色 |
| `2.43.172 / 984` | 修复 Dock 右键菜单及更多菜单被 Dock 遮挡与底部裁切（层级提至 `--z-menu: 120`，按真实宽高默认弹在 Dock 上方并限制视口内） |
| `2.43.173 / 985` | 样式二快捷方式图标网格（`#simpleApps`）接入右键菜单，`paintDock()` 同步刷新网格并保留当前页码 |
| `2.43.174 / 986` | 架构与性能升级：`:root` 统一 `--z-stage`～`--z-veil` 层级令牌；唯一 `DEF` 收口到 `modules/core.js`；新增 `modules/cache.js`（`window.SPCache`）、`modules/test-api.js`（`window.__spTest`）、`tools/bump.py`；扩展 `bus.once()`/`history()`；消除 Monet 10s 无意义全页重算与后台轮询空转 |
| `2.43.175 / 987` | 零视觉变动深度拆分：`app.js` `2467→1486`、`extra.js` `1044→851`，新增 `idb` / `sessions` / `scripts-ui` / `quick-modal` / `mem-guard` 5 个模块；修复 `script-runner.js` `showRunResult` 未注入缺陷；`monet.js` 彻底迁入 `SPCache`；合并 `background.js` 重复监听器 |
| `2.43.176–178 / 988–990` | 设置页普通选项不再全页重刷；点击暂停时唱臂不再因迟到旧状态折返；同曲暂停保留封面不退回占位首字 |
| `2.43.179–181 / 991–993` | 为**样式二**新增底部居中**灵动岛音乐组件**（`modules/s2-island.js` + `styles/style2.css`，零新增 `!important`）：单容器五态弹性形变（`idle` / `idle-peek` / `compact` / `pulse` / `peek` / `expanded`），直接复用全局 `[REALTIME-CONFIG]` 实时毛玻璃与半透明 Monet 材质，复用 `now-playing.js` 单路订阅接口，多页时自动避让 `#saDots` 分页点 |
| `2.43.182 / 994` | 第一批零视觉风险 `!important` 瘦身：清理 7 份 CSS 中 178 条被后文同选择器同 `@media` 带 `!important` 无条件覆写的死声明与空块，全仓从 `1615` 降至 `1437`，`tools/css-budget.json` 同步收紧上限至 `1440` |
| `2.43.183–185 / 995–997` | 加固前端音乐封面链路：单次 `fetch('/cover')` 转内存 `blob:` URL 供所有视图共享（消除 `no-store` 5 路并发争抢）、4s `AbortController` 超时、失败退避重试与 `serverCover: false` 止刷 404、占位首字过滤前导书名号 |
| `2.43.186 / 998` | 根治 SPlayer 播放本地音频（FLAC/MP3/M4A）封面不显示：`tools/SPBridge/Program.cs` 新增零依赖本地音频内嵌封面提取（FLAC `PICTURE` / MP3 `APIC` / M4A `covr` / 同目录图片兜底，按路径缓存），修复远程封面每 1.2s 被清空重下与 900ms 过短超时、改原子写盘与 `FileShare.ReadWrite`，重编同步 `host/SPBridge.exe` |
| `2.43.187 / 999` | 样式三继续清理死声明：32 个 `!important` 和 3 个空规则，1437 → 1405；120 组计算样式、30 组隔离截图通过 |
| `2.43.188 / 1000` | 第二阶段仅移除冗余优先级（6 份 CSS、16 处），1405 → 1389；144 组状态、2736 次计算样式比对、18 组软件渲染截图复测通过。保留所有无法证明安全的覆盖链，真实扩展动态交互待验收 |
| `2.43.189 / 1001` | 第三阶段首批将播放器进度条、音量条的共用样式集中到 ui-player.css。样式三保留 14px 音量滑块、独立阴影及最小宽度。移除重复的玻璃层、最终覆盖层及 JS 注入样式，保留原有拖动逻辑。独立 CSS 文件中 !important 从 1389 降至 1346，预算上限 1349。 |
| `2.43.190 / 1002` | 第三阶段第二批将搜索框输入文字、占位符、引擎名和剪贴板按钮的颜色规则集中到 ui-search.css，保留实时玻璃层及主题差异。五份样式表合计减少 68 处 !important（1346 → 1278），总预算 1281。 |
| `2.43.191 / 1003` | 第三阶段第三批将深色搜索框和聚焦样式移至 ui-dark.css，合并浅深色描边底色与毛玻璃规则，沿用 glass-real.css 的描边宽度和颜色。五份样式表净减少 45 处 !important（1278 → 1233），总预算 1236。 |
| `2.43.192 / 1004` | 第三阶段第四批清理搜索联想旧选择器、样式三便签布局和天气配色的重复声明，降低设置卡片样式优先级。保留浅色设置行的阴影重置和行内边距覆盖。三份样式表净减少 79 处 !important（1233 → 1154），总预算 1157。 |
| `2.43.193 / 1005` | CSS 第四阶段精简设置面板、侧栏和快捷弹窗样式，拆分按钮与标签的颜色规则。恢复下载页动态行的内边距和边框覆盖，保留快捷方式按钮及脚本输入框对行内样式的覆盖。三份样式表净减少 113 处 !important（1154 → 1041），总预算 1044。 |
| `2.43.194 / 1006` | CSS 第四阶段收尾，精简菜单、剪贴板、会话和工具按钮的样式。保留剪贴板动画定位、删除按钮配色、应用名称阴影及图标背景覆盖。14 份独立样式表的 !important 从 1041 降至 944，本批减少 97 处，总预算锁定为 944。 |
| `2.43.195–198 / 1007–1010` | 优化样式与 WE/图片壁纸切换流畅度；修复切换壁纸时深色设置侧边栏闪白（`monet.js` `clear()` 补齐全部 20 个 `--monet-*` 令牌）；恢复 WE 切换圆形揭示，并借助 `#wePoster` 预解码 + `monetApi.sampleNow()` + 异步 `startViewTransition` 让壁纸画面与设置页莫奈色同步随揭示变化 |
| `2.43.199–204 / 1011–1016` | 样式二网页图标新增专属点击动效（纯 WAAPI 20 帧解析阻尼谐振 3D 方向轻压回弹 + 按需莫奈光环/斜向流光 + `anim.onfinish` 无缝切页 + `pageshow` 复位），移除闲置图标 `will-change` 与 `:active` 冲突 |
| `2.43.205–206 / 1017–1018` | 重构并二次精修样式三为 **Material 3 Bento 仪表盘**（`styles/style3/material.css`、`styles/style3/overrides.css`、`modules/notes-fab.js`）：统一 16px 通栏对齐搜索 + 左主卡三段式时钟/日期/天气与莫奈微光 + 右上音乐卡（便签关闭时自动撑满等高）+ 右下常驻便签卡 + 同材质 Dock + `<1000px` 窄屏回退（均严格在 CSS `!important` 预算内） |
| 2.43.207 / build 1019 | [S3] 样式三改为漂浮（Floating），保留 style3 存储键。日期、问候、时钟与天气居中，搜索下方的快捷方式跟随 Dock，音乐和便签收为右下角胶囊。 |
| 2.43.208 / build 1020 | [S3] 放大漂浮首页快捷图标与 Dock 图标，保留 Dock 尺寸设置。深浅主题分别控制工具图标与玻璃底色，避免浅色壁纸上白色线条难辨。 |
| 2.43.209 / build 1021 | [S3] 漂浮首页接入现有莫奈色板和实时玻璃参数。半透明模式关闭组件背景模糊，实时模式跟随模糊、饱和度、亮度、描边、填充及自定义文字和图标颜色。修复样式三同壁纸重新开启取色后仍显示中性色的问题。 |
| 2.43.210 / build 1022 | [S3] 对照样式一、二补齐剪贴板、会话与应用菜单、快捷弹窗、设置、联想选中行、便签和播放器的莫奈配色。实时模式下保留阅读面板底色，选中态使用配套的前景色。修复共享设置面板重复调用已移除的默认值函数导致的控件同步中断。 |
| 2.43.211 / build 1023 | [S3] 时钟、圆点冒号、日期问候和天气整行跟随深浅主题及莫奈前景色。手动设置时钟色和天气色时各自优先。 |
| 2.43.212 / build 1024 | [S3] 会话按钮沿用外层胶囊的可用高度，修复文字、图标、计数和箭头整体偏下。 |
| 2.43.213 / build 1025 | [S3] 会话文字按实际字形居中，图标与计数等宽分列。计数徽标与样式一、二共用莫奈主色容器和对应文字色。 |
| 2.43.214 / build 1026 | [S1] 修复亮壁纸或独立设置搜索文字颜色时，时钟与日期无法跟随主题切换的问题。天气沿用独立选色。 |
| 2.43.215 / build 1027 | [S3] 漂浮首页按窗口高度连续调整时钟、搜索和快捷入口间距。优化小窗口与单胶囊展开位置，复用动效系统为首页增加轻按反馈。 |
| 2.43.216 / build 1028 | [S3] 音乐、便签的胶囊与展开面板跟随深浅主题和莫奈取色。实时模糊下默认白色随主题切换，非白色自定义文字和图标保留。 |
| 2.43.217 / build 1029 | [ALL] 设置按选项预览，调色确认后保存。减少重复取色、过期联想请求和时钟、播放器的重复写入。修复 Dock 菜单链接保存与轮播图片追加、恢复。 |
| 2.43.218 / build 1030 | [ALL] 设置 → 外观 → 页面样式中，样式一、二的预览图沿用样式三的渐变山景和半透明组件，分别展示时钟、便签与 Dock，以及搜索框与图标网格。三种主页布局和切换逻辑保持不变。 |
| 2.43.219 / build 1031 | [S3] 音乐、便签的胶囊和展开面板改用与搜索框、Dock 相同的实时玻璃填充。填充为 0% 时不再叠加固定底色。保留深浅主题、莫奈取色和省电模式。 |
| 2.43.220 / build 1032 | [S3] 搜索栏默认对齐窗口中线，天气显隐不再推动搜索栏。聚焦时引言放在上方，避免与联想重叠。保留顶部选项，矮窗口为快捷图标与组件留出空间。 |
| 2.43.221 / build 1033 | 设置中的样式预览图不再能拖成壁纸。样式三搜索栏跟随深浅主题，音乐和便签深色文字去掉白色光晕。WE 切换合并静帧读取，避免场景加载和释放阻塞揭示动画。 |

> 历史保留提醒：不要恢复 `v2.43.62` 的“中图按窗口放大”改动；WE 启动帧沿用 `2.43.61` 逻辑。

---

## 3. 系统架构与目录说明

### 3.1 入口与核心文件

| 文件 | 职责 |
| --- | --- |
| `manifest.json` | MV3 清单、权限、快捷键命令、版本号 |
| `index.html` | 页面骨架、`:root` 设计/层级令牌、内联基础样式、全部 CSS/JS 入口（含 `?v=build`） |
| `boot-mode.js` / `boot-body.js` / `boot-theme.js` / `boot.js` | 首帧零闪烁预置：样式类（`ui-test` / `mode-simple`）、深浅类、玻璃参数滑块、启动静帧与 Monet 缓存校验 |
| `app.js` | 主组合根：初始化总线/IDB/时钟/主题/搜索/壁纸/图标/Dock/会话/脚本 UI/快捷弹窗，保留同名薄包装与 `window.__sp` 导出 |
| `extra.js` | 次组合根：设置面板装配、`#appmenu` / `#moremenu`、实时毛玻璃变量应用、初始化天气/便签/热键/右键菜单/播放器/样式二灵动岛/WE/内存保护 |
| `background.js` | Service Worker：SPBridge 拉起与配置同步、下载接管与校验、书签/图标/剪贴板/会话/稍后阅读消息路由 |
| `motion.js` | Canvas 涟漪与按钮弹簧脉冲 |

### 3.2 模块化体系（`modules/`）

统一模块协议：通过 `SPModules.register(name, { meta, init(ctx), debug })` 注册；模块只使用注入的 `ctx`，不直接访问 `app.js` / `extra.js` 内部闭包；`__spDebug().moduleDebug` 自动汇总各模块 `debug()`。

**运行时加载顺序（`index.html`）**：
```text
registry.js → bus.js → core.js → cache.js → idb.js
→ modes.js → sessions.js → scripts-ui.js → quick-modal.js → mem-guard.js
→ ctx-menu.js → slideshow.js → bookmarks.js → dock-density.js
→ now-playing.js → s2-island.js → we.js → settings.js
→ clipboard.js → script-runner.js → dock-magnify.js
→ weather.js → notes.js → hotkeys.js → search-prefix.js
→ clock.js → theme.js → sug-view.js → search.js
→ wallpaper.js → icons.js → dock-ui.js → layout.js
→ app.js → notes-fab.js → monet.js → extra.js → debug.js → test-api.js → motion.js
```

**关键基础设施模块**：
- `modules/core.js`（`window.SPCore`）：唯一默认配置源 `DEF`、状态 `S`（`SPCore.S === window.__sp.S`）、`load/save/toast/syncGlobalDock/siteKey/canonUrl/autoLight/resolveLight`
- `modules/cache.js`（`window.SPCache`）：启动静帧、缩略图、图片 ARGB 与 Monet 缓存的单一事实源（唯一 `imageSig(S)`）
- `modules/bus.js`（`SPModules.busApi`）：轻量事件总线（`on/once/off/emit/history`），核心事件：`search:focus`、`wallpaper:changed`、`theme:changed`、`shortcuts:changed`
- `modules/idb.js`（`SPModules.idb.api`）：IndexedDB `startpage/assets` 封装（壁纸图片/视频与图标缓存）
- `modules/debug.js`（`window.__spDebug()`）与 `modules/test-api.js`（`window.__spTest`）：空闲零开销的调试与自动化自检入口

### 3.3 样式加载顺序与毛玻璃体系

`index.html` 实际加载顺序（注意 `ui-final.css` **不是**最后加载）：
```text
styles/style3/base.css → styles/style3/material.css
→ ui-glass.css → ui-player.css → ui-contrast.css → ui-search.css → ui-dark.css
→ ui-final.css
→ styles/style1.css → styles/style2.css → styles/style3/overrides.css
→ glass-real.css → motion.css
```

- **三套样式标识**：
  - 样式一：`html:not(.ui-test)` 且 `body:not(.mode-simple)`
  - 样式二：`body.mode-simple`（极简中轴：搜索框 + 时钟 + 6 列图标网格 + 底部灵动岛 + 左上九宫格启动器）
  - 样式三：`html.ui-test`（漂浮）
  - 布局和尺寸在 styles/style3/base.css，共用控件适配在 overrides.css，设置与菜单在 material.css。extra.js 注入播放器和图标服务，modules/floating.js 订阅 mode:changing 和 shortcuts:changed，notes-fab.js 用 notes:rendered 和输入事件更新摘要。
- **两套毛玻璃模式**：
  - **实时模糊**（`body:not(.glass-flat)`）：由 `ui-final.css` `[REALTIME-CONFIG]` 统一驱动，联动设置中 5 个实时滑块（`--glass` / `--glass-sat` / `--glass-bright` / `--glass-border-a` / `--glass-fill-a`）与 `--frost-ink` / `--frost-icon`
  - **半透明/省电**（`body.glass-flat`）：无实时模糊，搜索框与样式二灵动岛共用 Monet `primary-container` 染色半透明基底（关闭 Monet 时走中性 `--glass-fill`）
- **层级令牌**（`index.html` `:root`）：`--z-stage(0)` → `--z-widget(3)` → `--z-player(60)` → `--z-dock(61)` → `--z-search(81)` → `--z-top-ctrl(90)` → `--z-launcher(96)` → `--z-menu(120)` → `--z-modal(1000)` → `--z-veil(99999)`。新增浮层严禁硬编码 `z-index`。

---

## 4. 音乐组件与 SPBridge 宿主

### 4.1 前端双形态单数据源架构

- **`modules/now-playing.js`**：唯一轮询 `http://127.0.0.1:6806/nowplaying`（前台 1.2s，后台/关闭/离线退避 5s）与本地 rAF 进度推进；单次 `fetch('/cover')` 转内存 `blob:` URL 共享给黑胶唱片、卡片、主色提取与样式二灵动岛；通过 `SPModules.nowPlaying.api` 暴露 `getState / subscribe / action / seek / setSeeking / setVolume / loadVolume / cyclePlayMode / retryCover / debug`。
- **`modules/s2-island.js` + `styles/style2.css`**：仅在 `body.mode-simple` 生效（样式一/三零 DOM 开销），通过订阅 `now-playing.js` 驱动底部居中单容器五态形变（`idle` → `idle-peek` → `compact` → `pulse` → `peek` → `expanded`），零新增 `!important`，多页图标显示 `#saDots` 时自动上移至 `bottom: 64px`。

### 4.2 SPBridge（C# `.NET 8`）与封面提取

- `tools/SPBridge/Program.cs` 优先读取 SPlayer 本地 API（`127.0.0.1:25884/api/control/song-info`），SPlayer 暂停或关闭时回退到 Windows SMTC（`GlobalSystemMediaTransportControlsSessionManager`）。
- 针对 SPlayer 播放本地音频返回 `blob:http://localhost:25884/...` 的问题，`ExtractLocalAudioCover(songPath)` 直接从音频文件解析内嵌图片（FLAC `PICTURE`、MP3 ID3v2 `APIC`、M4A `covr` 及同目录 `cover/folder`），原子写入 `%TEMP%` 并按路径缓存。
- **在 Windows 编译 `SPBridge.exe`**：
  ```powershell
  dotnet publish tools/SPBridge/SPBridge.csproj -c Release -r win-x64 -o tools/SPBridge/out_pub_rel
  Copy-Item -Force tools/SPBridge/out_pub_rel/SPBridge.exe host/SPBridge.exe
  Copy-Item -Force host/SPBridge.exe C:\Users\25039\Documents\StartPage\host\SPBridge.exe
  ```
  > 替换运行目录下的 `SPBridge.exe` 前若提示文件占用，先在任务管理器结束旧 `SPBridge.exe` 进程，重载扩展后会自动拉起新版。

---

## 5. 日常开发、自检与发布流程

### 5.1 改完代码的标准动作（必做）

1. **递增版本 + 全量门禁**（自动同步 `manifest.json`、`index.html`、`boot.js`、`modules/we.js` 与文档版本，并校验 60 处 `?v=build`、CSS `!important` 预算与临时诊断残留）：
   ```powershell
   python tools/bump.py --patch
   # 仅检查不改版本：
   python tools/bump.py --check
   ```
2. **同步到扩展运行目录**：将改动的根目录文件、`modules/`、`styles/`、`host/` 同步到 `C:\Users\25039\Documents\StartPage`。
3. **重载扩展并自检**：在 `edge://extensions` 点刷新，打开新标签页，确认页脚 `build` 编号并在 F12 Console 运行：
   ```js
   __spTest.runAll()               // 健康、z-index 层级、对比度、视口边界自检
   await __spTest.checkPerf(1000)  // 1 秒帧率、p95 帧耗时、掉帧与内存
   __spDebug().moduleDebug         // 全部模块（含 nowPlaying / s2Island / we）实时诊断
   ```

### 5.2 打包与发布白名单

发布 zip **不包含** `docs/HANDOVER.md`、`debug/`、`tools/`、`CHANGELOG.md`：
```text
app.js background.js boot.js boot-theme.js boot-mode.js boot-body.js dock.js extra.js menu.js motion.js ui-registry.js
dock.css glass-real.css motion.css ui-*.css
index.html manifest.json
glass-noise.png icon*.png LICENSE README.md scripts.json .gitignore 一键安装.bat
host/SPBridge.exe host/以管理员身份运行桥接.bat
vendor/ previews/
modules/ styles/
```
同时发布独立资产 `SPBridge-<ver>.exe`，提交时务必 `git add <明确文件>`（不要 `git add -A`）。

---

## 6. 重要避坑清单

1. **实时模糊文字发白陷阱**：`ui-final.css` `[REALTIME-CONFIG]` 给玻璃组件设了白色 `-webkit-text-fill-color`，只改 `color` 不会生效，必须同时配 `-webkit-text-fill-color: currentColor`（或在 `:not(...)` 中排除）。
2. **`backdrop-filter` 动画闪烁陷阱**：不要对带 `backdrop-filter` 的容器本体做 `opacity` 动画（Chrome 动画期间会临时关闭模糊导致跳变）；动画只改尺寸/位移，淡入放在内部子元素上（灵动岛 `.s2-island` 与入场动画均遵循此规范）。
3. **圆形揭示 `html.theme-switching` 陷阱**：该类仅在 `startViewTransition` 回调内禁用 `transition`，**绝不要**禁用 `animation` 或 `backdrop-filter`，否则音乐组件会在切换结束时重播入场动画与毛玻璃跳变。
4. **CSS `!important` 预算与相对路径**：`tools/bump.py` 的 `!important` 扫描基于正则，连注释里的 `!important` 字样也会计入预算；在 `styles/` 子目录写 `url(...)` 时必须用 `../glass-noise.png` 而非 `var(--glass-noise)`（避免解析到 `styles/glass-noise.png` 404）。
5. **模块初始化顺序**：`app.js` 中 `idbApi` 必须在 `modWallpaper` / `modIcons` 之前就绪；`monet.js`、`notes-fab.js`、`debug.js`、`test-api.js` 必须在 `app.js` 之后加载；扩展页强缓存，`?v=build` 必须全部同步。
6. **SPlayer 偶发打不开（Windows `WinNAT` 端口保留）**：日志 `%APPDATA%\SPlayer\logs\*.log` 若报 `listen EACCES: permission denied 127.0.0.1:25884`，系 WSL2/Docker/Hyper-V 动态保留端口段撞到 `25884` 并留下无窗口僵尸进程，管理员终端执行 `taskkill /F /IM SPlayer.exe; net stop winnat; net start winnat` 即可恢复（可通过 `netsh int ipv4 set dynamicport tcp start=49152 num=16384` 重启后永久避免）。

---

## 7. 后续推荐待办（按优先级）

- **P0 漂浮首页实机验收** 在 edge://extensions 重新加载后打开新标签页，在设置的页面样式中选择样式三。检查切换后刷新、搜索历史、Dock 排序、音乐桥接、便签编辑，以及窄窗口和深浅主题。
- **P1（版本收尾与发布）**：在 Edge 中完整回归验证 `build 1033`（含样式三漂浮布局、样式二点击动效与底部灵动岛、WE/壁纸切换同步圆形揭示、新版 `SPBridge.exe` 本地封面显示），跑 `python tools/bump.py --check` 与 `__spTest.runAll()`，确认无误后整理 commit 并发布新 Release（当前线上停留在 `v2.43.157`）。
- **P2（CSS 数量目标已达成，继续维护）**：已完成失效声明清理、保守优先级降级、播放器滑块、搜索框、联想列表、便签、天气、设置面板、快捷弹窗、菜单及工具按钮的首轮重构，当前 655 / 655。后续按组件逐条处理真实覆盖冲突，先证明级联关系、再做三样式回归；不得直接全局引入 `@layer` 或提高选择器特异性追求减量。
- **P3（代码继续解耦）**：
  1. `tools/SPBridge/Program.cs`（~2600 行单文件）拆分为 `MediaBridge.cs`、`DownloadManager.cs`、`WeBridge.cs`、`HttpRouter.cs` 多个 partial/静态类文件；
  2. `extra.js` 剩余的 `#appmenu` / `#moremenu` 逻辑按需抽离为独立模块。

---

## 8. 快速验收清单

- [ ] `edge://extensions` 重载后页脚显示 `build 1033`，`__spTest.runAll()` 无失败项
- [ ] 样式三的两个胶囊能展开、互斥和点击外部收起，窄窗口下 Dock 不遮挡便签。
- [ ] **样式二**：底部居中灵动岛在未播放（极小音符胶囊）、播放（封面 + 歌名 + 音波 + 细进度条）、悬停（快捷切歌/暂停）、展开（完整控制卡）、多页分页点避让、实时模糊/半透明切换下全部正常
- [ ] **本地音频封面**：结束旧 `SPBridge.exe` 并重启后，SPlayer 播放本地 `.flac` / `.mp3` 无需刷新页面即可直接显示专辑封面，控制台无 404 刷屏
- [ ] **样式一 / 三**：黑胶唱片、深浅切换 760ms 圆形揭示（无卡顿/无重播入场/无颜色反转）、Dock 与样式二网格右键菜单不被遮挡且定位准确
- [ ] **WE 壁纸与下载器**：本地帧/封面模糊回退正常，设置面板各页可读性正常
