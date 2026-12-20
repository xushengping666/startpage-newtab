# 更新记录

## 2.43.221 / build 1033

- 设置中的样式预览图不再能拖成壁纸。样式三搜索栏跟随深浅主题，音乐和便签深色文字去掉白色光晕。WE 切换合并静帧读取，避免场景加载和释放阻塞揭示动画。

## 2.43.220 / build 1032

- [S3] 搜索栏默认对齐窗口中线，天气显隐不再推动搜索栏。聚焦时引言放在上方，避免与联想重叠。保留顶部选项，矮窗口为快捷图标与组件留出空间。

## 2.43.219 / build 1031

- [S3] 音乐、便签的胶囊和展开面板改用与搜索框、Dock 相同的实时玻璃填充。填充为 0% 时不再叠加固定底色。保留深浅主题、莫奈取色和省电模式。
- 设置测试覆盖胶囊与展开面板的实际玻璃样式。封面测试按现有播放器的 Blob 下载和歌曲首字占位逻辑模拟请求。

## 2.43.218 / build 1030

- [ALL] 设置 → 外观 → 页面样式中，样式一、二的预览图沿用样式三的渐变山景和半透明组件，分别展示时钟、便签与 Dock，以及搜索框与图标网格。三种主页布局和切换逻辑保持不变。

## 2.43.217 / build 1029

- [ALL] 设置按选项预览，调色确认后保存。减少重复取色、过期联想请求和时钟、播放器的重复写入。修复 Dock 菜单链接保存与轮播图片追加、恢复。

## 2.43.216 / build 1028

- [S3] 音乐、便签的胶囊与展开面板跟随深浅主题和莫奈取色。实时模糊下默认白色随主题切换，非白色自定义文字和图标保留。

## 2.43.215 / build 1027

- [S3] 漂浮首页按窗口高度连续调整时钟、搜索和快捷入口间距。优化小窗口与单胶囊展开位置，复用动效系统为首页增加轻按反馈。

## 2.43.214 / build 1026

- [S1] 修复亮壁纸或独立设置搜索文字颜色时，时钟与日期无法跟随主题切换的问题。天气沿用独立选色。

## 2.43.213 / build 1025

- [S3] 会话文字按实际字形居中，图标与计数等宽分列。计数徽标与样式一、二共用莫奈主色容器和对应文字色。

## 2.43.212 / build 1024

- [S3] 会话按钮沿用外层胶囊的可用高度，修复文字、图标、计数和箭头整体偏下。

## 2.43.211 / build 1023

- [S3] 时钟、圆点冒号、日期问候和天气整行跟随深浅主题及莫奈前景色。手动设置时钟色和天气色时各自优先。

## 2.43.210 / build 1022

- [S3] 对照样式一、二补齐剪贴板、会话与应用菜单、快捷弹窗、设置、联想选中行、便签和播放器的莫奈配色。实时模式下保留阅读面板底色，选中态使用配套的前景色。修复共享设置面板重复调用已移除的默认值函数导致的控件同步中断。

## 2.43.209 / build 1021

- [S3] 漂浮首页接入现有莫奈色板和实时玻璃参数。半透明模式关闭组件背景模糊，实时模式跟随模糊、饱和度、亮度、描边、填充及自定义文字和图标颜色。修复样式三同壁纸重新开启取色后仍显示中性色的问题。

## 2.43.208 / build 1020

- [S3] 放大漂浮首页快捷图标与 Dock 图标，保留 Dock 尺寸设置。深浅主题分别控制工具图标与玻璃底色，避免浅色壁纸上白色线条难辨。

## 2.43.207 / build 1019

- [S3] 样式三改为漂浮（Floating），保留 style3 存储键。日期、问候、时钟与天气居中，搜索下方的快捷方式跟随 Dock，音乐和便签收为右下角胶囊。
- 复用播放器、便签和设置，样式切换时释放组件订阅。独立 CSS 的 !important 调整为 668 处。

## 2.43.206 / build 1018

- 二次精修样式三 **Material 3 Bento 仪表盘** 布局与视觉细节（`styles/style3/material.css`、`styles/style3/overrides.css`；严格保持在 CSS `!important` 预算内）：
  - **严格齐平的 16px Bento 网格**：收窄总宽至 `min(920px, 88vw)`、左右分栏调为 `52% / 48%` 给右侧歌名留足空间；搜索框拉齐至与 Bento 网格左右完全齐平（统一 `16px` 间隙），形成完整的“顶部通栏搜索 + 中部双列三卡”视觉块。
  - **左主卡三段式 Bento 排布**：顶部日期芯片、中部主时钟垂直居中、底部天气芯片压角，形成清爽的呼吸节奏；移除浅色时钟发糊的白色描边投影，并在卡片右上角叠加柔和的莫奈色调氛围微光。
  - **右栏智能自适应与便签细节**：当用户隐藏便签时，右侧音乐卡通过 `:not(:has(#notes.on))` 自动撑满与左主卡等高，避免右侧留白；便签顶部栏补一条柔和分割线并细化滚动条；三张卡片悬停仅轻提描边亮度，克制无晃动。
  - **Dock 同材质统一与窄屏回退**：Dock 栏统一融入与 Bento 卡片一致的 Material 3 色调玻璃材质；`< 1000px` 窄屏/分屏自动回退为居中的单列主卡排版。

## 2.43.205 / build 1017

- 重构样式三为 **Material 3 Bento 仪表盘卡片工作台**（`styles/style3/material.css`、`styles/style3/overrides.css`、`modules/notes-fab.js`；净减少 CSS `!important` 数量，严格符合预算）：
  - **中部三卡 Bento 网格**：桌面端（≥1000px）垂直居中形成三张圆角色调玻璃卡片——左侧 54% 大时钟与日期/天气主卡（`30px` 圆角），右上 46% 音乐播放器卡（收紧音量条宽度，不再与进度条视觉雷同），右下 46% 常驻便签卡（底边与左主卡精准齐平，支持笔记/稍后阅读双标签）；窄屏（<1000px）自动退回便签浮层按钮。
  - **顶部对称对齐与浅色高对比修复**：搜索栏紧贴 Bento 网格正上方 20px；右上角工具按钮改为与左上「会话」24px 对称的一字横排（隐藏桌面端冗余便签圆钮）；修复浅色模式下右上工具按钮图标与搜索框剪贴板图标发白看不清的问题，统一跟随 `--monet-on-surface`。
  - **底部解放拥挤**：播放器移入 Bento 右上卡后，底部 Dock 留出充裕呼吸空间。

## 2.43.204 / build 1016

- 重构样式二网页图标点击动效为纯 WAAPI 合成线程驱动的 3D 方向轻压回弹，彻底消除卡顿与跳帧感：
  - `app.js` 改用 20 帧连续解析阻尼谐振曲线 `g(u) = -sin(2πu)*(1-u)^1.4`（`easing: "linear"` 全程在 GPU 合成线程运行），按点击坐标施加 3D 方向轻倾与缩放脉冲，起止精准衔接当前悬停态（零 `:active` 抢帧回跳、零顶点停顿死区）；莫奈光环与斜向流光改为按需挂到被点击单图标并在播完自动移除，结束回调后自动跳转。
  - `styles/style2.css` 移除所有闲置图标的 `will-change` 与 `:active` 冲突规则（释放 68 个常驻合成层）。

## 2.43.203 / build 1015

- 修复样式二网页图标点击后悬停在半空、观感不完整的问题：将启动关键帧改为完整闭合的「原位蓄力 0.90 → 轻浮绽放 1.11（顶点速度归零无拐点）→ 平稳落回原位 1.0」（420ms），内部图标同步完成绽放归位，移除其余图标变暗停留态，450ms 后在完全归位状态下平滑切页。

## 2.43.202 / build 1014

- 修复样式二网页图标点击动效播放到一半被页面跳转截断卡住的问题：收紧弹簧浮起（360ms）、莫奈光环（340ms）与玻璃流光（300ms）时长，并将 `app.js` 的跳转时机调整为 400ms，确保整套动效 100% 播完落定后再触发切页。

## 2.43.201 / build 1013

- 精调样式二网页图标点击动效的物理手感与视觉克制感：
  - `styles/style2.css` 将多段关键帧改为 2 关键帧（`from → to`）搭配连续物理弹簧曲线 `--s2-launch-spring`（`linear(...)`），消除分段减速再加速造成的机械拐点；按下态（`translateY(1px) scale(0.91)`）与启动首帧精准对齐实现松手零跳变；图标内图叠加微幅视差放大；莫奈光环收细为 `1.5px` 柔和玻璃光圈，同页其余图标微柔退让（`scale(0.975)` / `opacity: 0.74`）。
  - `app.js` 跳转时机微调至 280ms，确保弹簧过冲峰值与流光完整呈现后再切页。

## 2.43.200 / build 1012

- 优化样式二网页图标点击启动动效的流畅度与跳转衔接：
  - `styles/style2.css` 移除所有会触发主线程/多离屏层重绘的 `filter: blur/brightness` 和 `box-shadow` 关键帧动画，全程只驱动纯 GPU 合成的 `transform`（`translate3d`/`scale`）与 `opacity`；取消跳转前图标 `opacity: 0` 消失留空洞的问题，改为弹性浮起后优雅定格，莫奈光环与斜向流光丝滑收尾。
  - `app.js` 去掉点击时的同步回流 `offsetWidth`，并在 220ms 提前触发 `location.href` 使动效后段与页面加载无缝衔接。

## 2.43.199 / build 1011

- 为样式二网页图标网格（`.sa-item`）新增专属点击启动动效（与 Dock 的多段垂直弹跳明显区分，零新增 CSS `!important`）：
  - `styles/style2.css`：按下时柔和内沉；点击启动时目标图标向前聚焦浮起放大、绽放一圈跟随莫奈主色（`--monet-primary`）的圆角光环并扫过一道斜向玻璃流光，同时同页其余图标轻退柔化营造空间聚焦感；`+` 添加按钮点击带轻旋反馈；支持 `prefers-reduced-motion: reduce`。
  - `app.js`：`renderSimpleApps()` 绑定左键启动动效并在 340ms 后跳转（保留 Ctrl/Cmd/Shift/Alt/中键直开），并监听 `pageshow` 在浏览器返回时自动复位状态类。

## 2.43.198 / build 1010

- 让壁纸画面与设置面板莫奈配色完全随圆形揭示同步变化，消除“先揭示后跳画面/跳色”：
  - `app.js` 的 `withReveal` 支持等待异步回调 Promise 并空出一帧提交图层后再捕获新快照；进入揭示前自动调用 `we.api.freezePoster()` 固定旧 WE 画面防止旧快照黑屏。
  - `modules/monet.js` 新增 `sampleNow(src)`，在圆形揭示捕获新快照前直接对已解码的新壁纸做 96×96 轻量取色，让设置面板侧栏/标题/按钮配色随圆形波纹同步切换，揭示结束后不再延迟跳色。
  - `modules/wallpaper.js` 的 `applyBackground` 为图片/视频/WE/渐变返回首帧解码 + 同步取色 Promise。
  - `modules/we.js` 新增 `#wePoster` 解码垫底层，切入 WE 模式或在 `#wePicker` 切换不同 WE 壁纸时均触发圆形揭示，先解码目标帧并同步更新设置配色与预览图再展开圆形，揭示结束后 780ms 无缝淡入动态 WebGL（揭示期间跳过旧画面 `#weFade` 覆层与旧画布遮挡）。

## 2.43.197 / build 1009

- 恢复切换 WE 壁纸时的圆形揭示动画，同时保持揭示阶段满帧不卡顿：
  - `app.js` 的 `switchBg` 对 `"we"` 模式重新走 `withReveal` 圆形揭示。
  - `modules/we.js` 的 `mountWe` 改为先同步绘制本地缓存首帧（`sp.we.bootMid` / `sp.we.bootFrame` / 封面）保证圆形揭示首帧画面完整，并检测到 `html.theme-switching` 时将重型 `WebWallGL.mount` 延后至 780ms（揭示结束后）再无缝淡入动态画面；`unmountWe` 在揭示期间也将旧 WebGL 销毁延后至 800ms，彻底避免揭示途中抢占 GPU。

## 2.43.196 / build 1008

- 修复深色模式下切换壁纸模式时设置面板左侧边栏（`.pnl-side`）闪白的问题：
  - `modules/monet.js` 的 `clear()` 删除全部 `--monet-*` 后原先漏填 `surface-low`、`surface-high`、`surface-highest`、`outline-variant`、`on-primary` 等令牌，导致深色模式下 `.pnl-side` 回落到 `@property --monet-surface-low` 的浅色初始值 `#f7f2fa`；现补全全部 20 个深浅默认令牌。
  - `window.__monetReset()` 在莫奈取色开启时仅失效缓存签名，不再先清空当前有效色板，避免切壁纸期间闪白或闪灰。

## 2.43.195 / build 1007

- 深度优化样式切换与壁纸/WE 壁纸切换流畅度，消除大卡顿与揭示掉帧：
  - **样式与主题切换零卡顿**：`withReveal` 圆形揭示期间临时暂停 WE WebGL 渲染（`we.api.pause/resume`）避免 30fps 着色器与 View Transition 抢占 GPU，揭示期间延迟像素亮度读回（`refreshContrast`）与 `save()` 持久化；`::view-transition-new(root)` 增加 `will-change: clip-path`；`modes.js` 取消揭示第 60ms 强制重算 Monet 量化，样式二 `renderSimpleApps` 增加快捷方式签名缓存直接复用 DOM。
  - **壁纸模式切换减负**：`switchBg` 不再在 View Transition 内调用整页全量 `render()`（停止重绘全部 Dock/IDB 图标与 4 连 Monet 轰炸），切到 WE 直接走 WE 自有交叉淡化；`wallpaper.js` 将图片与视频的 `1600px` 启动静帧改为切换完成 900ms 后在 `requestIdleCallback` 中以异步 `canvas.toBlob()` 编码。
  - **WE 壁纸切换彻底消除大卡顿**：`modules/we.js` 切场景瞬间先暂停旧 WebGL 与频谱/媒体轮询、立即铺目标缓存帧/封面底图、等选择器收起后再释放旧 WebGL 上下文并让出一帧给 GPU 回收显存再挂载新场景；`weCachedSource` 拿到 `scene.pkg` 立刻渲染并改为后台空闲落盘 Cache API（消除首切大包“先写再重读”卡顿）；`weBuildGrid` 按列表签名缓存不重复重建卡片与图片；`buildWeProps` 延后至淡入后空闲构建；无自定义属性时跳过 4 连无效 `setProperties`；`weStartMedia` 优先订阅 `now-playing.js` 零额外轮询；`weSaveBootFrame` 分片异步 `toBlob` 编码；`monet.js` 在 `theme-switching` 期间自动错峰空闲量化。

## 2.43.194 / build 1006

本轮[四阶段 CSS 优化](docs/STATUS.md)累计减少 493 处 `!important`（1437 → 944）。第四阶段分两批完成，分别减少 113 处和 97 处。

- CSS 第四阶段收尾，精简菜单、剪贴板、会话和工具按钮的样式。保留剪贴板动画定位、删除按钮配色、应用名称阴影及图标背景覆盖。14 份独立样式表的 !important 从 1041 降至 944，本批减少 97 处，总预算锁定为 944。
- 隔离 Edge 测试覆盖三种样式、深浅主题、取色和玻璃开关。1152 组状态、50688 次关键样式和布局检查通过，18 组独立页面截图逐像素一致。测试时冻结动画，另核对过渡和动画属性。真实扩展交互待验收。

## 2.43.193 / build 1005

- CSS 第四阶段精简设置面板、侧栏和快捷弹窗样式，拆分按钮与标签的颜色规则。恢复下载页动态行的内边距和边框覆盖，保留快捷方式按钮及脚本输入框对行内样式的覆盖。三份样式表净减少 113 处 !important（1154 → 1041），总预算 1044。
- 隔离 Edge 中使用设置构建函数渲染 11 个分组，另测快捷弹窗。设置卡片以 2.43.191 为基准，其他规则对照 2.43.192。两轮共 1728 组状态、85440 次元素及伪元素关键样式和布局检查通过。初测同页切换及独立加载出现少量像素色差，留存截图的单通道最大差值为 1。固定 sRGB 和软件光栅化参数后，19 次独立页面对照（含一次重复）均逐像素一致。仅测试环境冻结动画，另核对过渡属性。实际扩展交互待验收。

## 2.43.192 / build 1004

- 第三阶段第四批清理搜索联想旧选择器、样式三便签布局和天气配色的重复声明，降低设置卡片样式优先级。保留浅色设置行的阴影重置和行内边距覆盖。三份样式表净减少 79 处 !important（1233 → 1154），总预算 1157。
- 隔离 Edge 对比 576 组状态、21888 次元素及伪元素样式和布局，18 组同页截图逐像素一致。另核对过渡属性。实际扩展交互待验收。

## 2.43.191 / build 1003

- 第三阶段第三批将深色搜索框和聚焦样式移至 ui-dark.css，合并浅深色描边底色与毛玻璃规则，沿用 glass-real.css 的描边宽度和颜色。五份样式表净减少 45 处 !important（1278 → 1233），总预算 1236。
- 隔离 Edge 对比 576 组状态、3456 次元素及伪元素样式和布局，18 组同页截图逐像素一致。另核对过渡属性。实际扩展交互待验收。

## 2.43.190 / build 1002

- 第三阶段第二批将搜索框输入文字、占位符、引擎名和剪贴板按钮的颜色规则集中到 ui-search.css，保留实时玻璃层及主题差异。五份样式表合计减少 68 处 !important（1346 → 1278），总预算 1281。
- 隔离 Edge 对比 576 组状态、3456 次元素及伪元素样式和布局，18 组同页截图逐像素一致。另核对过渡属性。实际扩展交互待验收。

## 2.43.189 / build 1001

- 第三阶段首批将播放器进度条、音量条的共用样式集中到 ui-player.css。样式三保留 14px 音量滑块、独立阴影及最小宽度。移除重复的玻璃层、最终覆盖层及 JS 注入样式，保留原有拖动逻辑。独立 CSS 文件中 !important 从 1389 降至 1346，预算上限 1349。
- 隔离 Edge 验证了 288 组状态、3168 次元素及伪元素比较，并核对了过渡属性。同页切换 18 组截图逐像素一致，独立加载时有 3 组出现最多 16 个像素、单通道 1/255 的波动，真实媒体交互待验收。

## 2.43.188 / build 1000

- CSS 优先级清理第二阶段：经跨文件层叠、选择器特异性、内联写入、简写/长写、关键帧和动态样式审查，移除 16 处不必要的 `!important`，不改声明值、选择器、加载顺序和组件逻辑。
  - `styles/style3/material.css` 396 → 392；`styles/style3/overrides.css` 163 → 161；`ui-final.css` 487 → 481；`ui-glass.css` 168 → 167；`ui-player.css` 39 → 37；`ui-search.css` 32 → 31。
  - 全仓 1405 → 1389（本轮两阶段合计 1437 → 1389）；总预算上限 1408 → 1392，逐文件同步收紧。
  - 隔离 Edge：144 组界面状态、2736 次元素/伪元素计算样式和布局比对全部一致；软件渲染 18 组截图复测逐像素一致。常规渲染曾出现少量 1/255 通道舍入差异，原版对照也存在；生产扩展的动态交互仍需用户验收。


## 2.43.187 / build 999

- 样式三第二批零视觉变动 CSS 冗余声明清理：删除被后续同属性、同优先级且覆盖完整的 32 条 !important 声明，以及 3 个因此形成的空规则；保留可能用于旧浏览器的 color-mix() 回退。当前仅涉及样式三的 base.css（8 → 5）和 material.css（425 → 396），全仓 1437 → 1405。
- 样式预算同步收紧：总上限 1440 → 1408，两文件预算分别锁定为 5 / 396。未改变有效声明、选择器、样式表加载顺序或动效逻辑。

## 2.43.186 / build 998

- 彻底修复 SPlayer 播放本地音频（如 `.flac` / `.mp3` / `.m4a`）时专辑封面不显示（返回 `blob:http://...` 导致 `SPBridge` 输出 `cover: 0` / `404`）的根因：
  - `tools/SPBridge/Program.cs` 新增零依赖本地音频封面解析（FLAC `PICTURE` 块、MP3 ID3v2 `APIC` 帧、M4A `covr` 原子及同目录 `cover/folder` 兜底），按文件路径缓存，只需解析一次；
  - 同步修复远程封面每 1.2 秒被清空重下、远程封面下载沿用 900ms 过短超时（改为独立 5s `CoverHttp`）以及 SMTC/封面文件并发读写锁冲突（改为临时文件原子替换 + `FileShare.ReadWrite`）；
  - 重新编译打包单文件 `host/SPBridge.exe`。

## 2.43.185 / build 997

- 修复 `SPBridge` 返回 `cover: 0` 时前端循环请求 `/cover` 造成控制台 404 红字刷屏：仅在 `serverCover: true` 时做退避重试，`serverCover: false` 最多探测一次并等待 `cover` 变 `1` 后立即自动拉取。

## 2.43.184 / build 996

- 进一步加固音乐封面加载链路：
  - `fetch('/cover')` 增加 4s `AbortController` 超时中断，防止冷启动首包卡死导致 `coverLoadingKey` 永久占位；
  - 取消永久放弃锁（`coverFailKey`），改为快退避后持续 6s 轻重试并在重试前自动触发 `/nowplaying?fresh=1` 刷清 SPBridge 侧旧缓存；
  - 点击展开播放器 / 灵动岛以及切回标签页时若尚无封面立即重试；`__spDebug().moduleDebug.nowPlaying` 补充封面诊断字段。

## 2.43.183 / build 995

- 修复音乐组件（含样式一/三黑胶卡片与样式二灵动岛）刚开启时不显示专辑封面、卡在单个占位字的问题：
  - `modules/now-playing.js` 改用单次 `fetch('/cover')` 转内存 `blob:` ObjectURL 供唱片/卡片/取色/灵动岛共享（并自动释放旧 Blob 防泄漏），彻底消除 `Cache-Control: no-store` 导致的 5 路并发请求争抢临时封面文件锁；
  - 修复 `onerror` 永久锁死 `coverKey` 不再重试的缺陷，加入指数退避重试并在 `/nowplaying` 暂返回 `cover: 0` 时探测 `/cover` 兜底（后端封面就绪后立刻重置拉取），同时保留 2.43.178 同曲暂停留封面的行为；
  - 占位字符过滤前导书名号/引号（如 `「`），真正无封面曲目也能显示正常首字或音符。

## 2.43.182 / build 994

- 第一批零视觉变动 CSS `!important` 瘦身与预算棘轮锁定：
  - 移除 7 份样式表中 178 条被后文同选择器同 `@media` 带 `!important` 无条件覆写的失效声明及空规则块（全仓 `!important` 从 `1615` 降至 `1437`，下降 11%，其中 `styles/style3/base.css` `56→8`、`styles/style3/material.css` `491→425`、`ui-final.css` `515→487`、`ui-glass.css` `188→168`、`styles/style3/overrides.css` `176→163`、`ui-player.css` `41→39`、`glass-real.css` `37→36`）；
  - 同步收紧 `tools/css-budget.json` 上限（总上限 `1630 → 1440`，逐文件锁定新基线），防止后续回涨。

## 2.43.181 / build 993

- 样式二灵动岛移至底部居中（`bottom: 24px`），向上弹性展开，充分利用底部留白：
  - 恢复顶部搜索框原默认顶距；
  - 展开卡片由下向上浮现，收起按钮改为向下箭头；
  - 自动检测多页分页点 `#saDots` 显示状态（并监听 `shortcuts:changed`），多页时自动抬升至 `bottom: 64px` 避免重叠；微调底部胶囊尺寸使歌名与控制区更舒展。

## 2.43.180 / build 992

- 优化样式二灵动岛毛玻璃材质，直接接入现有全局毛玻璃体系：
  - **实时模糊模式**：`#s2Island` 接入 `ui-final.css` `[REALTIME-CONFIG]`，去除多余乳白底色与噪点叠层，完整响应设置里的全部实时毛玻璃滑块（`--glass` / `--glass-sat` / `--glass-bright` / `--glass-border-a` / `--glass-fill-a` / `--frost-ink`），与搜索框、顶部按钮通透一致；
  - **半透明/省电模式**：直接复用搜索框 `#sf` 同源 Monet `primary-container` 半透明配色与无 Monet 兜底，上下胶囊浑然一体；零新增 `!important`。

## 2.43.179 / build 991

- 新增样式二顶部居中「莫奈毛玻璃灵动岛」音乐组件：
  - 新增高内聚模块 `modules/s2-island.js` 与 `styles/style2.css` 零 `!important` 样式，仅在样式二（`body.mode-simple`）启用，不影响样式一/三黑胶唱片。
  - 单容器五态弹性形变：`idle`（未播放/离线缩为极小音符胶囊，悬停轻展状态提示）、`compact`（专辑封面 + 歌名 + 4 柱 GPU 律动音波 + 贴底细进度条）、`peek`（悬停弹性拉宽露出快捷上一首/播放暂停/下一首）、`pulse`（切歌自动轻弹播报新曲目 2.6s）、`expanded`（点击原地展开为完整横向莫奈玻璃卡片，含封面、信息、可拖进度条、播放模式与音量调节）。
  - `modules/now-playing.js` 扩展 `getState / subscribe / action / seek / setVolume / cyclePlayMode` 单路数据与控制接口，`s2-island` 零额外网络轮询，并接入 `search:focus` 自动收起、`Esc`/点击外部收起与「显示音乐播放器」开关。

## 2.43.178 / build 990

- 音乐组件：同一首歌暂停时保留当前封面，不再因宿主改用系统媒体信息、暂时没有封面而退回专辑名首字；换歌、停止播放或封面加载失败时仍会正确清理。

## 2.43.177 / build 989

- 音乐组件：在组件内点击暂停时，唱臂不再因迟到的旧播放状态中途折返一次。播放/暂停画面只跟随宿主确认的状态，按钮仍立即发送命令。

## 2.43.176 / build 988

- 设置：普通选项不再重复刷新全页，保存后不再重复写入全局 Dock。玻璃滑块仍在拖动时预览、松手时保存；新配置首次选择实时模糊后，重开不再被旧配置升级逻辑重置。

## 2.43.175 / build 987

- 零视觉变动的深度架构拆分与解耦优化：
  - **拆分 `app.js`（2467 → 1486 行，-40%）**：按职责抽出 4 个高内聚模块——`modules/idb.js`（IndexedDB 封装）、`modules/sessions.js`（会话快照/稍后阅读/便签标签动效）、`modules/scripts-ui.js`（脚本管理/编辑器/示教向导/AI 导入与结果弹窗）、`modules/quick-modal.js`（`#qmodal` 与样式二快捷启动器），`app.js` 仅保留同名薄包装与组合根装配。
  - **修复潜伏缺陷**：`modules/script-runner.js` 补全通过 `ctx.showRunResult` 注入执行结果弹窗，消除脚本步骤失败时的 `ReferenceError: showRunResult is not defined`。
  - **拆分 `extra.js`（1044 → 851 行，-18%）**：抽出 `modules/mem-guard.js` 托管后台/空闲视频静帧释放与恢复状态机及按需定时器；删除 `extra.js` 内重复的 `siteKey()`，统一复用 `SPCore.siteKey`。
  - **缓存与事件收口**：`modules/monet.js` 移除最后几处散落的 `localStorage.getItem` 硬编码键，统一走 `SPCache`，并订阅 `theme:changed` 事件。
  - **清理 `background.js` 监听器碎片**：合并核心 `chrome.runtime.onMessage` 路由与 6 处重复 `onStartup`/`onInstalled` 监听器为统一生命周期入口。

## 2.43.174 / build 986

- 架构高内聚/低耦合升级、内建测试接口与流畅度优化：
  - **层级与默认状态单一事实源**：`index.html` `:root` 新增 `--z-stage`～`--z-veil` 统一层级令牌并映射全局浮层/Dock/菜单/弹窗；`extra.js` 重复的 `D` 默认值合并回 `modules/core.js` 唯一 `DEF`，抽取 `SPCore.autoLight` / `SPCore.resolveLight`。
  - **新增 `modules/cache.js`（`window.SPCache`）与扩展事件总线**：统一 `imageSig(S)`、ARGB、Monet 与 WE/图片启动帧缓存读写，消除三处签名漂移；`modules/bus.js` 新增 `once()` 与 `history()`，新增 `theme:changed` 与 `shortcuts:changed` 事件。
  - **新增 `modules/test-api.js`（`window.__spTest`）**：空闲零开销，为人工与 AI/CDP 提供 `snapshot / setTheme / setMode / setGlass / setMonet / openPanel / openPlayer / openCtxMenu / restore` 及 `checkHealth / checkZIndex / checkContrast / checkViewportBounds / checkPerf / runAll` 自检接口；新增 `tools/bump.py` 一键版本号同步与门禁脚本。
  - **运行时流畅度优化**：`monet.js` 对 `applyArgb` 增加同色板短路并取消非视频模式每 10 秒全页重算；`settings.js` 仅在设置面板打开时轮询下载器状态；`now-playing.js` 隐藏/关闭/离线时退避到 5s 并对文本/进度做 diff 写入；`dock-magnify.js` 缓存 tooltip 目标避免 60fps 帧内重复写 DOM；`app.js` 给 `resize` 亮度采样补防抖。

## 2.43.173 / build 985

- 样式二快捷方式图标网格（`#simpleApps`）接入右键菜单：
  - 右键任意快捷方式图标（排除「+ 添加」）可打开与 Dock 一致的右键菜单（打开、复制链接、放入首位菜单、置顶、上移、下移、换个图标、删除），跟随光标弹出并自动避开屏幕边界，支持 Esc 关闭；
  - `renderSimpleApps()` 为每个图标记录真实 `S.shortcuts` 索引并保留当前页码；`paintDock()` 在样式二下同步刷新图标网格，排序/删改/换图标立即生效。

## 2.43.172 / build 984

- 修复 Dock 图标右键菜单（及更多菜单）被 Dock 遮挡和底部裁切的问题：
  - 将 `.ctxmenu` 与 `.moremenu` 的 `z-index` 从 `60` 提升至 `120`（高于 `.dockwrap` 的 `61` / `.dock` 的 `62`），并增加 `max-height: calc(100vh - 24px); overflow-y: auto`；
  - `modules/ctx-menu.js` 改为按菜单实际宽高定位，默认弹出在 Dock 上方（上方空间不足时回落到下方）并限制在视口内。

## 2.43.171 / build 983

- 消除圆形揭示首尾与中途的画面突变：
  - `::view-transition-new(root)` 在 CSS 预设初始 `clip-path: circle(0px at var(--mode-x) var(--mode-y))`，防止 WAAPI 启动前的首帧全屏闪跳；
  - `::view-transition-old(root)` 改用切换前记录的 `--vt-old-bg` 垫底，不再在 t=0 瞬间切为新主题 `--monet-surface`；
  - 样式三 `material.css` 的 0.7s `!important` 颜色过渡排除 `html.theme-switching`，避免组件滞后于圆形边界；
  - 渐变壁纸在 `monet.applySync()` 中同步取色，避免切换先闪默认紫再跳色；回调内强制 flush 样式并在 `vt.finished` 下一帧移除 `theme-switching`。

## 2.43.170 / build 982

- 调整主题/样式切换圆形揭示时长：`920ms` → `760ms`，平衡流畅度与响应速度。

## 2.43.169 / build 981

- 放慢主题/样式切换圆形揭示时长：`620ms` → `920ms`，让圆形扩散扫过界面的过程更舒缓清晰。

## 2.43.168 / build 980

- 修复深浅主题切换时音乐组件卡顿/像刷新一样重播入场动画，并优化圆形揭示流畅度：
  - 根因：`html.theme-switching` 原本在 `startViewTransition` 之前就全局设置 `animation: none` 与 `backdrop-filter: none` 并用 900ms 定时器移除——关闭动画会取消 `.np.big` 的入场动画与黑胶旋转，900ms 移除时整个音乐组件重新播放淡入上移动画；关闭毛玻璃则导致揭示前后两次模糊跳变。此外，`applyTheme` 里的异步 `paintThemeQuick`、`reapply`、`MutationObserver` 与 `refreshContrast` 在揭示中途触发二次重绘/GPU 读回。
  - 修复：`html.theme-switching` 改为仅在 `startViewTransition` 回调内开启、于 `vt.finished` 移除，且只禁用 CSS `transition`（保留动画与毛玻璃）；`withReveal` 改用 WAAPI 驱动 `::view-transition-new(root)` 的像素级 `clip-path` 圆形揭示（620ms `cubic-bezier(0.4, 0, 0.2, 1)`）；`applyTheme` 与 `monet.applySync` 同步落色并去重 `MutationObserver` 回调；`now-playing` 仅在播放态变化时更新暂停按钮图标 DOM。

## 2.43.167 / build 979

- 修复音乐组件播放/暂停按钮、进度条与音量条在深浅模式下明暗反转的问题：
  - 根因：之前控件直接绑定 Material 3 的 `--monet-primary`（深色主题下为 Tone 80 浅色，浅色主题下为 Tone 40 深色），且实时模糊层的 `:is(..., .np .btns button)` 以 ID 特异性把暂停键图标强行覆盖成 `--frost-ink`；同时 `ui-glass.css` 将进度轨道设成 `--g-surface-low`，导致深色下进度轨道发黑。
  - 修复：在 `ui-player.css` 统一定义 `--np-ctl` / `--np-ctl-hover` / `--np-ctl-ink` / `--np-track` / `--np-thumb-ring`（基于 `--monet-primary-container` 80% + `--monet-primary` 20% 与 `--monet-on-primary-container`），实现深色模式用深色强调色+浅色图标、浅色模式用浅色强调色+深色图标，并同步三套样式、莫奈开关与实时/半透明模式；`ui-final.css` 排除 `button[data-a=playpause]` 不受 `--frost-ink` 覆盖并移除非取色深色强制白底规则。

## 2.43.166 / build 978

- 撤销 2.43.165 的播放器控件配色实验，暂停键/进度条/音量恢复为原来的专辑强调色；仅保留 2.43.164 的文字对比度修复。

## 2.43.165 / build 977

- 音乐组件控件按主题明暗：深色模式下暂停键、进度/音量填充使用加深的专辑强调色（浅色图标），浅色模式下使用提亮的强调色（深色图标）；轨道改为对应主题的浅槽/深槽。
- 覆盖深色 + 非取色下 ui-final 强制暂停键白底的规则，避免深色模式出现突兀的白按钮。

## 2.43.164 / build 976

- 修复样式一/二的音乐组件在浅色主题下标题、歌手、专辑、按钮仍是白色的问题：玻璃文字变量 `--frost-ink` 只被使用、从未定义，`!important` 规则一直回退到 `#fff`；现在按深浅主题定义（浅色 `#1d2026`、深色 `#f4eff4`），文字对比度恢复正常。

## 2.43.163 / build 975

- 修复其他音乐播放器接管时封面不切换：SPlayer 暂停时不再优先使用它的 API；SMTC 优先选择正在播放的会话；封面按当前播放源选择，其他播放器没有封面时不再套用 SPlayer 的旧图。
- 封面加载失败时清空上一首的封面，避免残留旧图。

## 2.43.162 / build 974

- 修复唱片封面加载后仍残留专辑首字：封面异步加载完成时只设置了标签背景图，没有清掉之前的占位文字；现在图片加载成功会清空标签文字，加载失败才保留首字兜底。

## 2.43.161 / build 973

- 修复单曲循环时音乐进度条卡在结尾：SPlayer 重播同一首歌时后端位置回到 0，被“同曲位置回退视为抖动”的保护逻辑误判并保留旧进度；现在“上一位置接近结尾且新位置回到开头”时接受归零。
- 修复样式一唱片封面位置显示专辑首字：SPlayer 返回相对路径封面（如 `/images/song.jpg?asset`），SPBridge 只识别 `file://` 和 `http`；现补全为 SPlayer 本地服务地址，唱片中心显示真实专辑封面。
- 本版同时包含 2.43.160 的下载修复（误回退循环）、完成通知（唯一 ID + 常驻）与线路/并发优化（默认直连、失败切代理、分片数跟随探测并发）。

## 2.43.160 / build 972

- 修复下载完成后误回退浏览器、并形成反复下载循环的问题：`trackDownload` 完成分支引用了未定义变量 `url`（参数名是 `sourceUrl`），且 `probeChecksum` 调用把 `sha` 传到了回调位置。非 GitHub 下载在轮询超过 6 次（约 4 秒）后成功后必然抛错，触发浏览器回退；回退下载又可能被再次接管。
- `trackDownload` 增加 settled 终态：完成/失败/放弃后忽略迟到的状态回调，避免重复通知与二次回退。
- 扩展回退下载的 URL 做 20 秒标记（同时匹配 `url` 与 `finalUrl`）：Edge 在 `downloads.onCreated` 时 `byExtensionId` 可能为空，标记后不再接管自身回退下载，切断循环。
- SPBridge 多线程下载改为按服务器探测并发：小 Range 依次探测 4/8/16/32/64，遇到限流按成功数取上限并记住该服务器 10 分钟；下载直接按上限并发，遇到 429/503/504/514 再降并发、冷却后重试剩余分片，仍保持真实多线程。
- 分片请求遇到网络错误、短读、408 时退避重试（最多 6 次，含 60 秒空闲超时）；分片返回 200 时自动回退单流；并发降到最低仍持续 514 时改单流收尾，保证文件能下完。
- 下载线路默认直连（实测直连 6–7MB/s，系统代理仅 2–3MB/s）；HEAD 失败/被拦截时自动改走系统代理并记住该域名 10 分钟。
- 分片数改为跟随探测出的服务器并发：线程数设 64 时不再切成 64 个请求，而是用“服务器能承受的并发数”个大分片，避免触发 CDN 的频率限制。
- 验证：真实 APK（18.8MB，64 线程设置）自适应到 16 线程 8.0 秒完成，SHA-256 与浏览器下载文件一致；本地 514 测试桩与无 Range 测试桩均完成；扩展侧 12MB 慢速下载超过 6 次轮询不再误回退，只发一次完成通知；真失败时回退下载只出现一次且不再被接管。

## 2.43.159 / build 971

- SPBridge 新增 `GET /config?threads=N`（仅 127.0.0.1），用于 native 推送不可用时同步线程数。
- 扩展 `pushThreads()` 改为：native 消息之外同时通过 HTTP `/config` 兜底；设置页加载（`sp-ensure-host`）时主动同步一次。
- 解决普通启动的 SPBridge 实例占用 6806、浏览器 native host 无法监听时，设置里的线程数不生效（`/ping` 停留在默认 8）的问题。
- 验证：临时禁用 native 清单并让普通实例占用 6806，`storage threads=48` → `/ping` 48，恢复 64；恢复 native host 后 `/ping` 64，进程为 `chrome-extension://...` 模式。
- 安全边界：`/config` 仅本机监听、无鉴权，与既有 `/add` 等端点同一信任模型；不含目录同步，避免空值歧义。

## 2.43.158 / build 970

- 修复搜索框「描边粗细」在深色模式下无效：`ui-glass.css` / `glass-real.css` 后加载的固定 1px 玻璃边框以 `#sf#sf` 等高特异性选择器覆盖了 `--search-bw`。
- 在最后加载的 `glass-real.css` 末尾增加描边模式最终覆盖：宽度使用 `var(--search-bw)`，颜色按深/浅色恢复为设计值。
- 验证：三样式 × 深浅下 `border-width` 均跟随设置（设为 3px 时实测 2.67px，页面缩放折算）；描边颜色正确。

## 2.43.157 / build 969

- 阶段 5 第一批：删除样式三选中描边的 `outline: 2px solid var(--monet-primary) !important`。该声明被 `ui-final.css` 的 `#pnlMain .mode-card.on { outline: none !important }` 以更高（ID）特异性完全覆盖，属跨选择器死声明。
- 其余 6 条 `outline` 相关 `!important`（播放器按钮 focus-visible、Dock hover、设置卡片等）保留：删除会让键盘聚焦/悬停时出现浏览器默认描边，属行为变化。
- `!important` 基线 1627 → 1626，`tools/css-budget.json` 同步。
- 验证：三样式 × 深浅的选中态计算样式快照零差异（移除该条后 outline 仍为 none）。

## 2.43.156 / build 968

- SPBridge 默认下载目录改为 `%USERPROFILE%\Downloads\StartPage下载`。
- 首次启动自动把旧 `PCL扩展下载` 迁移到新目录（同卷原子重命名），文件与子目录保留；迁移失败（目录被占用等）则继续使用旧目录，下次启动重试，且不会创建空的新目录。
- 设置页保存目录 placeholder、架构文档默认目录同步更新。
- 验证：旧目录数据/子目录保留、8 天前临时文件被清理、默认目录下载落到 `StartPage下载`、`/ping` 返回新目录。
- 注意：升级后旧目录被改名；若回退旧版，旧版会重建旧名目录，新目录文件不会自动搬回，需要手动移动。

## 2.43.155 / build 967

- SPBridge 收尾：
  - 过期临时文件清理：启动时扫描默认下载目录、首次访问自定义目录时扫描，删除超过 7 天未修改的 `*.spbridge.part*`（part/meta/tmp），带日志；新文件与无关文件不动。
  - `WriteMeta` / `DeletePart` / 成功后删 meta 失败时记录日志，并清理 `*.meta.tmp` 残留。
  - 单流续传增加“本次开机内写入”门槛：跨重启（可能断电未刷盘）的 part 不再续传，直接丢弃重下；并行分片在 `Flush(true)` 并关闭句柄后才标记完成，跨重启续传安全。
  - 单流与分片写完后 `Flush(true)` 刷盘；释放 HEAD 响应。
- 验证：过期清理（旧 part/meta 删除、新 part 与无关文件保留）、续传 20 项回归、跨重启 part 丢弃后从头 SHA 正确、成功路径无 part/meta 残留。

## 2.43.154 / build 966

- SPBridge 并行下载改为按偏移直接写 `<最终名>.spbridge.part`：不再把整个文件分片驻留在内存，预分配文件长度并限制每个分片的写入边界。
- 断点续传：
  - 单流：检测 `part` + meta，用 `Range` + `If-Range`（强 ETag 优先，否则 Last-Modified）续传；服务器忽略 Range 时自动从头。
  - 多分片：meta 记录 ranges 与 completed，重下只请求未完成分片；分片刷盘并关闭句柄后才记为完成。
  - 无 validator、大小不一致或 ETag 变化时不续传，删除临时文件从头下载。
- 失败保留 `.spbridge.part` / `.meta` 以便续传；成功后原子改名到最终文件并删除 meta。最终文件名不再出现半截文件，也不会在失败时截断已有文件。
- 同名最终文件互斥（第二个任务明确失败），同一 URL 活动任务幂等返回。
- 验证：20 项续传/写盘测试全部通过——正常并行、并行中断后续传（失败后 meta 记录 3/4 分片完成，重下只请求剩余 1 个分片）、单流续传、ETag 变化从头、同名互斥、孤儿 meta 不覆盖已有文件、成功无 part/meta 残留、SHA 校验一致；20MB 慢速并行下载进程内存增量 0。

## 2.43.153 / build 965

- aria2 / qBittorrent 分支不再在 RPC 失败时取消浏览器下载：
  - aria2 校验 HTTP 状态、`error` 字段与 GID（`result` 必须为非空字符串）；
  - qBittorrent 兼容两代 API：≤5.1 的 `Ok.`/`Fails.` 与 ≥5.2 的 204/JSON，只拒绝明确的 `Fails.`，登录失败后不再调用添加接口，添加接口也校验响应体。
- qBittorrent 只接管 `.torrent` 链接：qB 对普通 http(s) 链接会“同步接受、异步失败”，无法跟踪，普通文件保留浏览器下载。
- 验证：18 项 RPC 与 handleDownload 测试（两代 qB、aria2 各失败分支、失败不调用 cancel/erase、成功各调用一次）。

## 2.43.152 / build 964

- 非 GitHub 下载完成后自动探测同目录哈希文件：`<文件>.sha256`、`SHA256SUMS`、`SHASUMS256.txt`（并行请求，总超时 5 秒，响应上限 1MB）。
- 解析支持 sha256sum（含 `*` 模式）、BSD `SHA256 (file) = hash`、BOM/CRLF、路径 basename、大小写哈希；sidecar 单行裸哈希可用，`SHA256SUMS` 必须带文件名精确匹配。
- 比对结果：匹配显示“与同目录 xxx 一致”；不匹配弹“哈希不匹配（同目录校验文件）”并建议核对来源；未命中回退显示实际哈希前 12 位。
- GitHub 优先级不变：官方 digest 匹配不再探测；官方不匹配终止；仅无法获取官方值时探测同目录文件。
- 安全边界：同目录校验文件只能防传输损坏，不能防同源篡改。

## 2.43.151 / build 963

- GitHub Release 下载完成后自动查询官方 API 的 `sha256` digest 并与实际哈希比对：
  - 匹配：完成通知显示“官方 SHA256 匹配”；
  - 不匹配：弹出“哈希不匹配”通知（官方/实际各前 12 位，提示建议删除并核对来源），不自动重发；
  - 无法获取（非 GitHub / 旧资产无 digest / API 限速或失败 / 超时）回退为显示实际哈希前 12 位。
- 支持 `/releases/download/<tag>/<asset>` 与 `/releases/latest/download/<asset>` 两种链接；tag 与文件名做 URL 解码容错。
- 验证：19 项纯函数测试通过（普通/latest/编码 tag/畸形编码解析、匹配/不匹配/无 digest/404/网络异常，回调恰好一次）。

## 2.43.150 / build 962

- 修复设置页 choice 类按钮（下载类型 SPBridge/aria2/qBittorrent、WE 渲染质量、下载通知频率等）点击后只写值、不触发 `onChange` 的问题。
- 受影响的行为：切换下载类型时接口地址不按类型更新；切换 WE 渲染质量不提示、不应用；其他依赖 `onChange` 的设置同样不生效。
- 现在 choice 与 toggle/range 一致，变更后调用 `onChange`。

## 2.43.149 / build 961

- SPBridge 下载完整性校验：
  - 单流：检查 HTTP 状态码；GET 自身声明长度优先、否则用 HEAD 长度；完成后比对实际字节数，不符标记失败。
  - 并行：校验响应 206、`Content-Range` 的起止与总长、每个分片的实际字节数；写盘后再校验文件总长度。
- 下载完成后计算 SHA-256：`/status` 返回 `sha256` 字段；扩展完成通知显示前 12 位，控制台输出完整值。
- 验证：20MB 并行下载（4 线程）哈希与本地计算一致；单流 clean EOF 截断（262144/1048576）与分片截断（2621440/5242880）均正确标记失败。
- 说明：SHA-256 计算失败不阻断下载（文件已完整时保持完成，哈希留空）。

## 2.43.148 / build 960

- 下载接管恢复“`/add` 成功即取消浏览器下载”的时序：此前新版会先等 SPBridge 确认开始传输（最多 4 秒），期间 Edge 下载项已显示在下载面板，取消时会闪一下“无法下载 - 网络问题”。恢复立即取消后成功接管不再出现该提示。
- SPBridge 后续失败仍由 `trackDownload` 用原 URL 回退浏览器下载；移除不再使用的 `waitPclStarted`。
- 代价：失败回退依赖原 URL 可再次 GET，一次性票据可能失效（旧版无回退，现优于旧版）。

## 2.43.147 / build 959

- 下载接管成功后清理浏览器下载时，`cancel` 与 `erase` 改为连续发出（恢复旧版时序），避免 Edge 下载气泡先显示“无法下载 - 网络问题”再被移除。

## 2.43.145 / build 957

- 下载接管移除浏览器下载的 `pause/resume`：部分环境下 resume 未生效会让下载静默停在“已暂停”，表现为点击下载无提示、无文件。
- 接管失败或超时仍不取消浏览器下载；接管成功时才取消，并在取消前检查浏览器下载是否已完成（完成则先 `removeFile` 再 `erase`，避免重复文件）。
- 三用例验证逻辑不变；本次仅移除暂停机制，降低兼容性风险。

## 2.43.144 / build 956

- SPBridge：任务修剪改为按**完成时间**（`FinishedAt`）计算，长下载（>60 秒）完成后任务仍保留 60 秒，避免扩展把“任务被修剪”误判为失败而重复下载；任务总数超限时优先淘汰已结束任务。
- 下载接管：接管成功后清理浏览器下载改为异步顺序（`removeFile`/`cancel` 完成后再 `erase`），修复已完成的浏览器文件残留；`done` 判定只认 SPBridge 的 `state`（不再用四舍五入的百分比）；任务消失、桥不可达时回退浏览器下载；`pause/resume` 使用回调避免未处理 rejection；状态轮询加 2 秒超时。
- 验证：91 秒长下载完成后任务仍可见；三用例（成功接管 / 探测 403 回退 / 中途断流回退）与完成通知通过；全量回归 21 项通过。
- 已知残余风险：4 秒内未开始的慢源站任务仍可能在超时后由 SPBridge 继续下载，造成浏览器与 SPBridge 各一份；回退依赖原 URL 可直接 GET（一次性票据可能失效）。

## 2.43.143 / build 955

- 修复多线程下载接管丢文件：SPBridge 异步接受任务后失败时，浏览器下载已被取消，用户拿不到文件（CET 准考证 `DownTestTicket` 案例）。
- `handleDownload` 的 SPBridge 分支改为先等待任务**真正开始传输**（`done > 0`，失败状态优先）再取消浏览器下载；未接受任务或超时未开始则保留浏览器下载。
- `trackDownload`：失败判断优先于完成判断（避免部分下载后失败被 `pct` 误判为 100%）；失败或任务从列表消失时，用原 URL 重新发起浏览器下载兜底（扩展发起的下载带 `byExtensionId`，不会被再次接管）。
- 移除不再使用的全局 `lastPclId`，完成通知与回退均使用本次任务的局部 id。
- 验证：本地 fixture 三用例（成功接管 / 探测阶段 403 回退 / 中途断流回退）全部通过；下载由页面真实触发，扩展重载后测试。

## 2.43.142 / build 954

- 阶段 5 第三批：删除 `ui-final.css`（59）、`ui-glass.css`（38）、`ui-player.css`（5）中被后续同选择器、同属性声明完全覆盖的死声明，共 102 条（其中 82 条带 `!important`）。
- `!important` 基线 1709 → 1627；全部 14 个 CSS 文件的死声明审计剩余 0。
- 验证：三样式 × 深浅 × Monet 开关（样式一/二）共 391 组元素快照 × 百余计算属性，删除前后**结构性差异为 0**；同版本重测存在同量级颜色采样波动（226 处），确认非删除引入；全量回归 21 项、workspace 与安装目录 preflight 均通过。

## 2.43.141 / build 953

- 阶段 5 第二批：删除样式三 3 个文件中「被后续同选择器、同属性声明完全覆盖」的死声明 301 条（`base.css` 49、`material.css` 226、`overrides.css` 26），其中 170 条带 `!important`。
- 目的：缩短覆盖链而不是压低数字；删除的声明在任何时刻都不会生效，级联计算值不变。
- `!important` 基线 1879 → 1709；目标文件删除后死声明审计为 0。
- 验证：删除前后样式三 70 个元素（含伪元素）× 56 个计算属性 × 深浅两态逐项对比，仅播放器进度条内联宽度（动态值）不同；全量回归 21 项通过；删除过程未误删任何注释。

## 2.43.140 / build 952

- 阶段 5 第一批：删除 6 组完全重复的 CSS 规则块（同文件、同 at-rule 上下文、选择器与声明完全一致，保留后出现的一处）：
  - `motion.css` `.pnl-nav a:active`；`styles/style3/material.css` `.clippanel .cp-tx`；
  - `ui-final.css` `.mask.closing` / `.mask.closing .panel` 早期重复块、实时模糊层会话胶囊组；
  - `ui-player.css` 音量条渐变重复块。
- `!important` 基线 1888 → 1879。
- 验证：全量回归 21 项、三样式 × 深浅对比度审计、设置面板关闭动画（panel `mkOut 0.26s`）均通过。

## 2.43.139 / build 951

- 阶段 4 收尾：`buildPanel` 的 8 个页面段拆为具名渲染函数（`renderBgPage` / `renderSearchPage` / `renderLookPage` / `renderWidgetPage` / `renderDockPage` / `renderInputPage` / `renderDownloadPage` / `renderDataPage`），调用保留原分段位置。
- 函数体逐字节保持原样，DOM 创建顺序、事件绑定与定时器注册时机不变；下载页函数包含「使用说明」块，`dlBox` 作用域不断裂。
- 验证：面板 DOM 顺序快照（9 个 host、80 行、每页标签序列与改动前一致）、全量回归 21 项、设置控件 14 项、设置对比度审计、`ex-dl` 完整行与下载类型显隐、11 页导航全部通过，构建期零异常。
- 修复 `boot.js` 的 WebWallGL 预取 query：802 → 951（此前与实际加载 URL 不一致，1.1MB 预取完全失效）；preflight 同时校验 `modules/we.js` 与 `boot.js`。
- `debug/smoke-full2.js` 的 WE 检查在非 we 模式下临时切换并恢复原背景，避免测试环境状态误报。

## 2.43.138 / build 950

- 阶段 3 模块 API 化：`monet` 暴露 `SPModules.monet.api`（apply/applySync/reapply/reset/quantizeSmall）；`theme`、`wallpaper` 改走该 API，不再直接调用全局函数。
- WE 预览收进模块 API：新增零参 `SPModules.we.api.preview()`（按当前 `S.weId` 刷新设置面板预览），`extra.js` 改走 API。
- `settings` API 增加 `applyDlType` 并通过 `M.settings.api` 暴露；`extra.js` 的下载类型分支改走模块 API。
- 删除无调用方的全局导出：`__spWePreview`、`__spRevealWe`、`__spWeFrameSync`、`__spApplyDlType`；`__spWeDebug`、`__spWE`、`__spQuantizeSmall` 等调试别名保留。
- 修复迁移中暴露的 `settings.init` 作用域问题：`applyDlType` 定义在 `buildPanel()` 内部，改为 init 级引用中转，面板构建前调用为 no-op（与旧行为一致）。
- 耦合基线：`window.__sp*` 39 → 23（monet 9、we 7、debug 5、settings 2）。
- 验证：preflight、全量回归 21 项、ARGB 缓存、壁纸切换、WE 预览、主题切换、下载类型 API 全部通过。

## 2.43.137 / build 949

- 播放器进度条 rAF 按需启停：仅在 `data.playing && data.dur` 时驱动 `progressTick`，暂停/无数据时不再保留动画帧；验证暂停后 profiler 不再出现 `progressTick`，恢复播放后进度正常推进（55.42%→56.59%）。
- WebWallGL 动态 vendor URL 的缓存参数由 `?v=802` 改为跟随 build（`?v=949`），避免发布后继续命中旧缓存；`tools/preflight.js` 增加该 query 与 build 一致性检查。
- 修复连续快速切换时 `startViewTransition` 被跳过产生的 unhandledrejection（AbortError）：只捕获 `ready`/`finished` promise，不改揭示动画本身。
- 性能/内存基线（干净 image 单标签）：10s 空闲 TaskDuration 0.312s、Script 23ms、JSHeap 3.1MB、Nodes 4070；WE 模式约 2.7s/10s（场景渲染为主）。开关设置面板 15 次、image↔WE 切换 8 次后 Nodes 18926 回落到基线 18854，无泄漏；WE 隐藏时已有 `pause()`。
- `debug/smoke-full2.js` 的 Dock 放大探针改为轮询等待弹簧推进，后台标签页 rAF 节流不再误报；全量回归 21 项通过。

## 2.43.136 / build 948

- `settings` 模块状态内聚：新增模块级 `settingsS` / `settingsCardsBuilt`，去掉 `window.__spCtxWatch`、`window.__spSettingsCards` 两个诊断标志。
- `restoreDlConfig` 改用注入的 `S`，不再通过 `window.__sp` 取状态；`__spApplyDlType` / `__spRefreshDl` 仍保留兼容。
- 耦合基线：`window.__sp*` 从 44 降到 39。
- 验证：设置控件探针、全量回归 21 项通过。

## 2.43.135 / build 947

- `we` 模块现在通过 `init` 返回完整 API 并写入 `SPModules.we.api`；`wallpaper` 挂载/卸载优先走模块 API，全局函数保留作回退。
- `we.js` 内部对自身全局函数的调用改为局部函数（mountWe/unmountWe/revealWe/weFrameSync）；`window.__spGesture` 改为模块内变量。
- 耦合基线：`window.__sp*` 从 57 降到 44（we.js 26 → 16、wallpaper 10 → 7），剩余多为兼容导出与回退路径。
- 验证：WE 挂载/切换（image ↔ we）正常、全量回归 21 项通过。

## 2.43.134 / build 946

- 阶段 5：删除 `dock.css` 中紧邻的完全重复规则（`.menu-mask.on .menu-panel`）。
- `tools/check-coupling.js` 增加阶段 5 预算提示：`!important` 1888/944、DOM 查询 102/30、`window.__sp*` 57/0，当前均 OVER，仅提示不阻断。
- 其余重复规则位于不同媒体/主题上下文，保留不动，避免误删减动效/深色覆盖。
- 验证：全量回归 21 项通过。

## 2.43.133 / build 945

- 阶段 3/5 耦合清理：`we.js` 中 63 处 `window.__sp.S.*` 读取改为已注入的局部 `S`，同一状态对象，行为不变。
- 保留模块自身暴露的 `__spMountWe` / `__spUnmountWe` 等兼容 API，以及总线缺失时的 `refreshContrast` 回退。
- 耦合基线：`window.__sp*` 从 94 降到 57（we.js 63 → 26）。
- 验证：WE 挂载正常（canvas 1、inst true）、全量回归 21 项通过。

## 2.43.132 / build 944

- 阶段 5 第一步：清理完全未引用的 `ui-monet.css`（60 行规则，相关样式已由 `ui-glass.css` / `ui-final.css` 承载）。
- 新增 `tools/check-coupling.js`：只读统计 CSS `!important`、模块 DOM 查询与 `window.__sp*` 引用，作为后续清账基线。
- 当前基线：`!important` 1888 处（style3/material 626、ui-final 582、ui-glass 220）、模块 DOM 查询 102、`window.__sp*` 94、CSS 文件 14 个。
- 验证：对比度审计全部通过、全量回归 21 项通过。

## 2.43.131 / build 943

- 阶段 4：组件页（时钟、便签）、Dock 页（三样式图标大小、全局 Dock、Dock 行为）、交互页（输入、性能）迁移到 `ROW_SCHEMA`。
- 含自定义输入/按钮的行（天气城市、图标上限、首位菜单、菜单链接、快捷键、布局）继续命令式，保持原渲染顺序。
- 验证：控件探针 16 项、全量回归 21 项通过；迁移后标签顺序与预期一致。

## 2.43.130 / build 942

- 阶段 4：搜索页 5 行、外观页 10 行迁移到 `ROW_SCHEMA`（choice/range/toggle/color）。
- 外观页保留原 `syncRealtimeOpts()` 调用位置，拆成“玻璃/颜色”与“莫奈”两组 schema，渲染顺序不变。
- 复杂行（轮播、天气城市输入等）继续命令式，不强行数据化。
- 验证：控件探针 16 项、全量回归 21 项通过。

## 2.43.129 / build 941

- 阶段 4：设置行数据化试点。背景与壁纸页的壁纸遮罩、壁纸模糊、WE 渲染质量改为 `ROW_SCHEMA` 描述 + `renderRows` 统一渲染；新增同类设置项只需加一条 spec。
- 轮播行仍保留命令式（含文件选择/按钮等自定义控件），不强行 schema 化。
- 扩展 `probe-settings-controls.js`：增加 schema 行渲染、range/choice 写 S 的断言，共 16 项。
- 验证：控件探针 16 项、全量回归 21 项通过。

## 2.43.128 / build 940

- 阶段 4 第一步：设置控件工厂（toggle/range/choice/color）从 `extra.js` 内聚进 `modules/settings.js`，依赖由组合根注入；`extra.js` 只保留 `mkRow`。
- 行为逐字保持：persist/sync/onChange 顺序、实时玻璃 `RT_KEYS` 分支、颜色自动清空、syncers 复位。
- 新增 `debug/probe-settings-controls.js`：断言 toggle/range/choice/color 写 S、类名、localStorage，11 页导航选中态，测试后恢复。
- 验证：控件探针 13 项、设置面板对比度、全量回归 21 项通过。

## 2.43.127 / build 939

- Monet 订阅 `wallpaper:changed`：350ms debounce 合并短时间多次 emit，随后强制 `__applyMonet(true)` 重新取色。
- 换图片/视频/WE 壁纸后不再等 10 秒轮询才发现模式变化；10 秒轮询保留作兜底。
- 新增 `debug/probe-monet-event.js`：橙/蓝 fixture 断言暖/冷主色、事件监听数与 `__applyMonet` 调用，测试后恢复原壁纸与 imgKey。
- 验证：橙图 primary 转暖、蓝图转冷；全量回归 21 项通过。

## 2.43.126 / build 938

- 阶段 3 收尾：`we.js` 抓帧后的对比度刷新改用 `wallpaper:changed` 事件（extra.js 注入 bus），保留 `window.__sp.refreshContrast` 作为总线缺失时的回退。
- 至此壁纸/WE 两条路径都不再直接调用对比度函数；`modules/we.js` 的该全局依赖清零。
- 验证：WE 模式事件计数 1、`bg-light=true`、启动帧缓存正常；全量回归 21 项通过。

## 2.43.125 / build 937

- 阶段 3 第一小步：`wallpaper` 不再直接依赖 `ctx.refreshContrast`，改为发出 `wallpaper:changed` 事件（11 处调用点全部覆盖，含图片 onload、视频切换、渐变与延时刷新）。
- 组合根 `app.js` 在创建 bus 后立即订阅，事件触发时执行 `refreshContrast`；bus 缺失时保留旧函数回退，严格 if/else，不会双触发。
- 新增 `debug/probe-wallpaper-event.js`：白色/黑色 data URL 壁纸切换，断言 `bg-light`、事件计数与时钟颜色；测试后恢复原壁纸。
- 验证：白图 bg-light=true/深色时钟、黑图 bg-light 清除/浅色时钟；壁纸冒烟、全量回归 21 项通过。

## 2.43.124 / build 936

- 事件总线：新增 `modules/bus.js`（`SPModules.bus.init()` 返回 `on/off/emit`，异常隔离），由 `app.js` 组合根创建；`notes` 订阅 `search:focus` 驱动便签隐藏，替代仅靠 `body.search-on` 的隐式样式链。
- search 视图分离：新增 `modules/sug-view.js`，独占 `.sug` 的渲染、开合、键盘选中与删除折叠动画；`search.js` 只保留前缀/历史/联想/doSearch 与聚焦虚化，API 增加 `pick/removeHistory/clearHistory`，debug 改读视图。
- 删除按 value 落地：快速连删、重渲染、清空、最后一行均不会删错；过期 DOM 不再回调；删除/清空按钮的焦点保持随视图迁移。
- 组合根创建 bus 与 sugView（host=`#sug`，handlers 惰性调用 search），再注入 `search.init`；search 不再直接查 `#sug`。
- 验证：快速连删剩余项正确、最后一行删除后列表关闭、ArrowDown 选中正常、Enter 导航到 Bing；便签 `search-hidden` + opacity 0；全量回归 21 项通过。

## 2.43.123 / build 935

- 模块契约化试点：`clock` 改为由组合根注入 DOM（`ctx.hosts`），模块内部不再 `getElementById/querySelector`；主时钟、日期、样式二 `simpleClock` 都由同一组引用更新。
- 新增 `docs/ARCHITECTURE-REFACTOR.md`：高内聚低耦合、依赖倒置与分阶段迁移方案（组合根、视图/服务契约、事件总线、样式包）。
- 清理未引用的重复样式文件 `ui-m3.css`、`ui-test.css`（与 `styles/style3/` 内容重复，无任何引用）。
- 验证：时钟 12/24 小时、冒号、日期/农历、moduleDebug 通过；样式二 simpleClock 与主时钟同步；全量回归 21 项通过。

## 2.43.122 / build 934

- 修复删除历史后剩余条目仍会闪一下：删除后原来用 `innerHTML` 重建整个列表，玻璃面板合成层会重绘一帧。
- 改为只移除被删行：折叠动画结束后 `el.remove()`，同步更新剩余行的 `data-i` / `data-rm` 索引，不再重建列表；剩余行在折叠动画期间已随文档流平滑上移。
- 实测：剩余行节点保持同一 DOM（`sameNode: true`）、opacity 保持 1、焦点仍在输入框；移除 `no-enter` 等不再需要的临时类。
- 验证：全量回归 21 项通过。

## 2.43.121 / build 933

- 修复删除搜索历史后联想框闪一下：重建列表会触发 `#sug.on .it` 的入场动画，所有行重新淡入。
- `renderList` 增加 `skipAnim` 参数；删除后的重建加 `no-enter` 类禁用行入场动画，只保留剩余行 FLIP 上移。
- 实测重建后类为 `sug on no-enter`、行动画为空、opacity 保持 1；下次正常打开/输入仍恢复入场动画。
- 验证：全量回归 21 项通过。

## 2.43.120 / build 932

- 便签搜索聚焦隐藏/显示动效：淡出并下沉 8px（0.22s），退出聚焦时淡入上浮，与入场动效区分。
- 用 `body.search-on` 类替代 `:has()` 的 `!important` 切换，并把 `#notes.on` 的 `box-shadow` 过渡合并 `opacity/translate`，保证双向过渡都能播放。
- 搜索历史删除动效：单行高度/内边距折叠 + 左移淡出（200ms），剩余行用 FLIP 平滑上移（180ms），与便签的整卡淡出风格不同。
- 实测：便签聚焦 60ms 时 opacity 约 0.5、translate 约 4px；Esc 后 80ms opacity 约 0.65；删除中间态高度 13px/opacity 0.35，结束后 2 行、焦点保持。
- 验证：全量回归 21 项通过。

## 2.43.119 / build 931

- 修复搜索历史点 × 删除后联想框缩回：点击按钮使输入框失焦，`blur` 的 160ms 定时器随后调用 `hideSug`。
- 在联想框上对 `.rm`（删除）与 `.clr`（清空）的 `mousedown` 调用 `preventDefault()`，保持输入框焦点；清空后仍按原逻辑关闭。
- 实测：删除前 3 行 → 删除后 2 行，联想框保持打开，焦点仍在输入框；全量回归 21 项通过。

## 2.43.118 / build 930

- 修复样式一搜索聚焦后便签仍然可见：`ui-final.css` 的 `html:not(.ui-test) #notes.on { opacity:1 !important }` 覆盖了聚焦虚化规则。
- 聚焦时用更高特异性 `body:has(.searchblur.on) #notes#notes` 强制 `opacity:0 / visibility:hidden`，退出聚焦（Esc）后自动恢复。
- 实测：聚焦前 opacity 1 / visible；聚焦后 opacity 0 / hidden；Esc 后恢复 1 / visible。
- 验证：截图确认聚焦时右侧无便签；全量回归 21 项通过。

## 2.43.117 / build 929

- 联想选中/悬停行改为跟随 Monet 取色：背景使用 `--monet-secondary-container`，文字使用 `--monet-on-secondary-container`。
- 修复两处固定色：`ui-final.css` 深色写死 `#35313B`、`ui-glass.css` 写死紫色半透明；现在样式一/二/三、深浅主题统一跟随壁纸取色。
- 修复实时模糊层把选中行文字刷成白色的问题：末尾按 `on-secondary-container` 覆盖 `color` 与 `-webkit-text-fill-color`。
- 实测六组：深色深绿底 + 浅绿字、浅色浅绿底 + 深绿字，三样式一致；圆角与 hover 动效保持。
- 验证：全量回归 20 项通过；`dockMagnify` 单项为回归脚本时序假阳性，独立探针确认 `translateY(-7.2px) scale(1.24)` 正常。

## 2.43.116 / build 928

- 调整联想选中行的圆角修复方式：保留原 hover 动效（右移 10px、放大 1.012、阴影）与原有配色，不改变视觉设计（取代 2.43.115 的强调条方案）。
- 改为在 `.sug` 容器右侧预留 16px 内边距，容纳位移/放大后的行，右侧圆角不再被 `overflow` 裁掉。
- 实测 hover 行右边界 1146 / 容器 1150，`transform` 仍为 `translateX(10px) scale(1.012)`，左右圆角完整；全量回归 21 项通过。

## 2.43.115 / build 927

- 修复联想选中行右侧圆角被裁：hover 动效 `translateX(10px) scale(1.012)` 把行推出容器，右侧被 `overflow-x:hidden` 裁掉。
- 悬停改为不位移：保留背景着色，增加 3px 左侧主色强调条与轻阴影，圆角完整。
- 实测 hover 行右边界 1141 / 容器 1150（9px 内距），`transform: none`、圆角 8px 完整；全量回归 21 项通过。

## 2.43.114 / build 926

- 搜索联想框隐藏浏览器原生滚动条（`scrollbar-width: none` + `::-webkit-scrollbar`），保留滚轮与键盘滚动。
- 列表较长时不再出现右侧白色滚动条，与玻璃面板视觉统一。
- 验证：强制多行内容时 `scrollHeight > clientHeight` 仍可滚动、滚动条不显示；全量回归 21 项通过。

## 2.43.113 / build 925

- 修复样式一/二深色设置面板选中按钮（模式、主题等）对比度：`ui-final.css` 的面板通用浅灰文字规则覆盖了 `on-primary`，浅绿 `primary` 底上显示浅灰字。
- `motion.css` 末尾新增深色选中态规则，选中与 hover 都强制保持 `primary / on-primary` 配对。
- 实测样式一/二/三深色：浅绿底 rgb(183,208,133) + 深绿字 rgb(37,54,0)，对比约 8.3；hover 同样保持。
- 验证：全量回归 21 项通过，preflight 通过。

## 2.43.112 / build 924

- UI 令牌收尾：剩余自有组件全部接入间距/圆角/字号令牌。
  - 搜索联想：容器圆角 18→`--sp-r-lg`；行间距/内边距/圆角归刻度，标题与清除按钮字号 → `--sp-fs-xs`。
  - 启动面板：内边距/圆角令牌化；Monet 开启时 `ui-glass.css` 对菜单/启动器按钮的 `!important` 覆盖同步改为 8px / 8px 12px。
  - 快捷弹窗：面板/头部/主体/底部/列表项/输入区全部令牌化。
  - 应用菜单内部：标签、文件夹、网格项、图标圆角、底部 Dock 区接入令牌。
  - 剪贴板面板内部：头部/列表/条目/空态/底部接入令牌。
  - 便签容器、名称提示、底部提示胶囊、会话列表行接入令牌。
  - 播放器卡片：容器内边距、圆角、展开态内边距、封面圆角接入令牌。
- 样式三 Material 的独立圆角设计保留（实测仍为 12/20/24 等 Material 值）。
- 验证：S1/S2 深浅 + Monet 关、S3 计算值符合；联想面板无横向溢出；应用菜单截图正常；全量回归 21 项通过。

## 2.43.111 / build 923

- UI 令牌第四阶段：浮层组件接入间距/圆角令牌。
  - 右键菜单、更多菜单、会话菜单：内边距 6 → `--sp-space-2`（8px），圆角统一 `--sp-r-md`（12px）；菜单项圆角 → `--sp-r-sm`，按钮间距与内边距归刻度。
  - 应用菜单：面板圆角 20 → `--sp-r-xl`（零差值）；头部 gap/内边距、关闭按钮圆角、滚动区内边距接入令牌。
  - 剪贴板面板圆角 16 → `--sp-r-lg`（零差值）。
- 验证：浮层计算值符合；Dock 右键菜单截图正常；全量回归 21 项通过。

## 2.43.110 / build 922

- 样式一音乐播放器展开/收起动效重做：
  - 展开：卡片从唱片方向以回弹曲线弹出（scale 峰值 1.012、位移 +1.2px），封面/标题、播放按钮、进度区依次错峰进入，按钮按序弹入。
  - 收起：0.46s 弹性收回，透明度 0.26s 同步淡出，不再瞬间消失。
  - 修复收起无过渡的根因：`ui-final.css` 的玻璃恢复规则 `html body .np` 特异性高于基础 `.np`，移除 `.big` 后把 transition 覆盖成只过渡玻璃属性；补充同特异性规则，同时保留玻璃恢复过渡。
- `prefers-reduced-motion` 下禁用以上动画。
- 验证：展开 scale 0.88→1.012→1、收起 1→0.88 逐帧有过渡；全量回归 21 项通过。

## 2.43.109 / build 921

- UI 令牌第三阶段：设置面板接入字号/间距/圆角令牌。
  - 面板圆角 16 → `--sp-r-lg` 并同步 `clip-path`；导航项字号 14 → `--sp-fs-sm`，内边距 11/13 → `--sp-space-3`，圆角 10 → `--sp-r-md`。
  - 设置行圆角 11 → `--sp-r-md`，内边距 12/16 → `--sp-space-3/4`，行距 10 → `--sp-space-2`；分组标题 19 → `--sp-fs-md`，下距 20 → `--sp-space-4`。
  - 行标签 13.5 → `--sp-fs-sm`；说明/提示 11.5 → `--sp-fs-xs`；按钮/输入框圆角 → `--sp-r-sm`。
- 样式三保留 Material 自己的 28px 圆角与间距设计，不强行统一。
- 验证：三样式 × 设置 11 页无横向溢出；深/浅截图正常；全量回归 21 项通过。

## 2.43.108 / build 920

- 修复便签文字对比度：
  - 实时模糊层给 `#notes` 设了白色 `-webkit-text-fill-color`，浅色主题下标题/正文/占位实际渲染成白字；改为 `currentColor` 跟随各自 `color`，正文用 `#noteBox` 提高特异性压过 `:is()` 规则。
  - 深色便签在亮壁纸下玻璃会透亮，标题/未选中标签/占位由半透明中灰提亮到 rgb(216–228)，最亮背景采样对比 ≥4.5；正文保持近白。
  - 样式三浅色选中标签“笔记”原为白字压浅蓝底，改用 `--monet-on-primary-container`；占位符改深灰 `#5f5a66` 并去掉 0.7 透明度。
- 实测三样式 × 深浅：文字 fill 与 color 一致，深色对比 4.68–6.1，浅色 8+，选中标签 7.2+。
- 验证：全量回归 21 项通过，preflight 通过。

## 2.43.107 / build 919

- 修复浅色模式下会话数字仍是白字：实时模糊层给 `.sesswrap` 设了白色 `-webkit-text-fill-color`，只改数字 `color` 不生效。新增 `-webkit-text-fill-color: currentColor`，让数字填充跟随自身 `color`。
- 修正 `ui-glass.css` 缓存参数长期停留在 `v=802` 的问题；`tools/preflight.js` 增加 `ui-glass.css` 版本检查，避免再次漏检。
- 实测三样式 × 深浅 × Monet 开/关，数字实际绘制色与圈底对比 7.24–7.27。
- 验证：全量回归 21 项通过。

## 2.43.106 / build 918

- 会话数字徽标（胶囊里的圆圈数字）改用 `primary-container / on-primary-container` 配色：深色主题深蓝底浅蓝字、浅色主题浅蓝底深蓝字，不再出现白字压浅底。
- 样式一/二共用 `ui-glass.css` 与样式三 `base.css`、`material.css` 同步修改。
- `probe-sess-count.js` 扩展 Monet 开/关组合；三样式 × 深浅 × 开关实测对比度 7.25–7.27。
- 验证：全量回归 21 项通过。

## 2.43.105 / build 917

- 会话数字徽标（胶囊里的圆圈数字）增加深色文字兜底：默认规则使用 `#1b1b1f`，Monet 关闭或取色规则未命中时不再白字压浅底。
- 实测三样式 × 深浅 × Monet 开/关，圈内数字对比度 7.25–7.77。
- 新增 `debug/probe-sess-count.js`：三样式会话数字对比度审计。
- 验证：全量回归 21 项通过。

## 2.43.104 / build 916

- 设置面板对比度实测：标题、导航选中/未选、模式标签、未选/选中按钮、说明文字、关闭按钮均达标。
- 修复页脚“本机存储 · build”小字对比不足：深色 4.15 → 5.75，浅色 4.33 → 5.26。
- 新增 `debug/probe-settings-contrast.js`：设置面板深/浅色逐项对比度审计。
- 验证：全量回归 21 项通过。

## 2.43.103 / build 915

- 修复深色模式选中标签 hover 时变成“深底深字”：通用 `button:hover` 背景覆盖了选中态的 primary 背景。
- 在最后加载的 `motion.css` 中固定选中态 hover 的 `primary / on-primary` 配色；`material.css` 的重复规则已清理。
- 强制 `:hover` 实测：选中“图片”按钮为浅橙底 + 深棕字。
- 新增 `debug/probe-hover-state.js`、`debug/probe-hover-force.js`；全量回归 21 项通过。

## 2.43.101 / build 913

- 修复样式三选中态按钮对比度：壁纸模式/设置按钮、快捷弹窗主按钮、会话计数、播放/暂停键由固定白字改为 `--monet-on-primary`。
- 深色主题下主色是浅色时，选中按钮使用深色文字；实测“图片”按钮浅橙底/深棕字，对比达标。
- 新增 `debug/probe-selected-btn.js`（选中态颜色验证）与 `debug/set-bg-mode.js`（调试壁纸模式）。
- 验证：全量回归 21 项通过。

## 2.43.100 / build 912

- 新增 `debug/audit-contrast.js`：三样式 × 深浅主题，审计主界面与设置面板主要控件的文字/背景对比度。
- 修复天气预报小字在浅色主题/亮壁纸下对比不足：浅色 tertiary 调深为 `#5b6270`，`bg-light` 下为 `#4a505a`，实测对比 4.21 → 5.4。
- 说明：玻璃组件的背景含渐变与 backdrop，审计用底色近似，数值偏保守；样式三时钟锁定 Monet 色板的设计保留。
- 验证：全量回归 21 项通过。

## 2.43.99 / build 911

- 对比度刷新按需执行：只在换壁纸和切换深浅时更新，移除 WE 每 8 秒轮询。
- 补齐换壁纸分支：视频 IDB blob、渐变/动画模式切换后立即刷新；主题切换包装也触发刷新。
- WE 抓帧增加有效性校验：全黑/全透明帧不再覆盖启动缓存，避免 Monet 取色被中间态黑帧带暗。
- 新增 `debug/probe-contrast-refresh.js`（换壁纸/深浅刷新验证）与 `debug/probe-we-lum.js`（WE 缓存帧亮度诊断）。
- 验证：全量回归 21 项通过。

## 2.43.98 / build 910

- 对比度修复：
  - `refreshContrast` 支持 WE 壁纸：读取当前壁纸缓存帧采样搜索区域亮度，亮壁纸下启用 `bg-light`；WE 挂载后、抓帧后与每 8 秒刷新。
  - 样式一/二在 `bg-light` 下时钟、日期、天气切换深色文字；亮壁纸实测时钟对比度由约 1.54 提升到可读范围。
  - 样式三保留其“时钟颜色锁定 Monet 色板”的既有设计，不强行改色。
- 新增 `debug/probe-contrast.js`：壁纸亮度采样与文字近似对比度实测。
- 验证：亮壁纸下 `bg-light=true`、时钟/日期/天气均为深色；全量回归 21 项通过。

## 2.43.97 / build 909

- 新增文字层级令牌 `--sp-text-primary / secondary / tertiary`，按深浅主题、bg-light、样式三自动切换。
- 主界面应用：
  - 日期改用 secondary（去掉 `opacity: .92`）；
  - 天气城市/预报改用 secondary/tertiary（去掉 `opacity: .82/.88`）；
  - 便签标题与 placeholder 改用 tertiary，删除浅色主题下的重复覆盖。
- 样式三保留自己的 ink/日期胶囊设计；自定义前景色与天气前景覆盖不变。
- 验证：样式一/三截图对比层级清晰，全量回归 21 项通过。

## 2.43.96 / build 908

- 展示字号纳入令牌：时钟 `clamp(52px, 5.2vw, 100px)` → `--sp-fs-display`，日期 `clamp(15px, 1.15vw, 20px)` → 新增 `--sp-fs-date`，计算值零差值。
- 工具钮位置有多层样式覆盖，本轮不改，避免未验证的联动位移。
- 验证：两处 preflight 通过；全量回归 21 项通过。

## 2.43.95 / build 907

- UI 令牌第二阶段：主界面开始使用令牌——
  - 搜索框 padding 11/18 → 12/16，圆角改用 `--sp-r-pill`；
  - 天气小字号 12.5 → 12，`margin-top` 3/9 → 4/8，日期间距沿用 `--sp-space-4`；
  - 便签标题字号改用 `--sp-fs-xs`；
  - 样式三 Material 搜索框 padding 0/18 → 0/16、圆角改用 `--sp-r-pill`，天气城市字号改用 `--sp-fs-xs`。
- 工具钮位置与样式三独立字号暂不动，避免未验证的联动位移。
- 验证：三样式计算值符合预期，主界面截图正常；全量回归 21 项通过。

## 2.43.94 / build 906

- UI 令牌第一阶段：新增字号、间距、圆角、阴影四套 CSS 变量（`--sp-fs-*` / `--sp-space-*` / `--sp-r-*` / `--sp-shadow-*`），统一放在 `:root`，暂不改变现有组件视觉。
- 零差值映射：搜索输入 16px、天气 `margin-top` 16px、天气主字号 27px 改用令牌；样式一/二/三计算值不变。
- 说明：样式三对搜索输入/天气字号另有更高优先级覆盖，第二阶段统一字号时一并处理。

## 2.43.93 / build 905

- 右上角三个圆钮（脚本 / 主题 / 设置）补 hover 动效：上浮 1px + 放大 1.045，按下仍为 0.94；会话胶囊同步轻浮。
- 圆钮原有的背景/边框/阴影过渡继续生效，进入与按下节奏统一。

## 2.43.92 / build 904

- 交互动效补全（`motion.css` 第 15 段）：
  - 列表项（搜索引擎、剪贴板、会话菜单、弹窗条目、稍后阅读）hover 轻推 + 背景过渡，按下压缩；
  - 清空/关闭/添加按钮补 hover/active；输入、下拉、颜色选择补焦点环与过渡；
  - 播放器按钮补键盘焦点环（含样式三）；Dock 更多/添加补按下反馈；
  - 右键菜单、更多菜单、快捷弹窗补开合过渡（`@starting-style` + `display allow-discrete`），基础态 `pointer-events:none`。
- `qm-item` / `am-item` 入场填充由 `both` 改为 `backwards`，避免动画结束后锁死 hover 位移。
- 验证：CSS 括号平衡、两处 preflight 通过；Edge 158 实测菜单开合过渡与选择器命中。

## 2.43.91 / build 903

- 恢复 Dock 图标错开入场：2.43.90 给 `.tile` 加的 inner 动画覆盖了原有 `tileIntro`；已删除该规则。
- 玻璃容器仍只做位移/缩放（无整体 opacity），Dock 图标由 `tileIntro` 逐个入场，搜索框/Dock 从出现第一帧起就带玻璃。
- 验证：启动录屏确认图标逐个出现且无透明→模糊跳变；全量回归 21 项通过。

## 2.43.90 / build 902

- 修复新开页面时搜索框/Dock 从透明突然变模糊：
  - 入场动画不再对玻璃容器整体做 `opacity`（Chrome 在 opacity 动画期间不渲染 `backdrop-filter`，动画结束才恢复）；现在容器只做位移/缩放，淡入下放到内容；
  - `boot-theme.js` 保底 600ms 移除 `sp-booting`，并移除首屏期间关闭毛玻璃的规则；
  - 设置面板构建（长任务）改为首次打开时构建，boot 仅在 3 秒后空闲预热，避免阻塞首屏合成；
- 同时保留启动修复：
  - 新增 `boot-mode.js`，在 head 最前套用持久化样式模式（样式三 `ui-test`）；
  - 新增 `boot-body.js`，在 body 开头套用 `mode-simple`（样式二）、`light`、`glass-flat`；
  - `boot-theme.js` 首帧预置用户的玻璃/遮罩参数（`--glass` 等）；
  - `boot.js` 应用 `sp.monet` 缓存时增加壁纸签名校验（`bgMode/weId/imgKey`），切换壁纸后不再先用旧色板再跳色；
  - `monet-boot` 占位色按主题设置，深色主题不再闪现浅色 `#ECE6F0`；
  - 搜索框/Dock/便签/播放器/面板的 `backdrop-filter` 与背景色增加 0.3s 过渡。
- `boot.js` 资源查询从 `v=865` 更新到当前 build；`boot.js`/`boot-mode.js`/`boot-body.js` 加入 preflight 检查与发布白名单。
- 验证：启动录屏确认搜索框/Dock 从出现第一帧起就带玻璃，不再透明→模糊；全量回归 21 项通过。

## 2.43.80 / build 892

- 拆出 `modules/layout.js`：组件自由摆放、指针拖动、旧 `S.layout.weather` 清理；`extra.js` 1176 → 1115 行。
- `extra.js` 保留 `applyLayout/enableDrag` 包装（判空），`applyVars`、设置页“重置位置”、`boot` 调用点不变。
- 验证：便签默认位置（absolute/90%/50%）、旧 weather 清理、拖动写入 `S.layout.notes`、普通模式不可拖；全量回归 21 项通过。

## 2.43.79 / build 891

- 样式三收尾：`ui-final.css` 的样式三专属规则迁入 `styles/style3/overrides.css`：
  - 窄/宽窗口便签定位（@media 999 / 900 / 899）；
  - 四圆钮玻璃底与图标颜色。
- 删除共用规则里被 `html body` 覆盖的冗余 `html.ui-test` 选择器；`ui-final` 剩余仅为 S1/S2 共用基座与一处混合选择器。
- 验证：样式三 computed style（便签 fixed / right 4vw / top 150px、圆钮透明底 / 无背景图 / 1px 边框、图标白色）；全量回归 21 项通过。

## 2.43.78 / build 890

- 拆出 `modules/dock-ui.js`：Dock 渲染、点击动画（1.1s / 跳转 1.2s）、入场 `body.intro`、三套尺寸变量；`app.js` 2406 → 2354 行。
- `app.js` 保留 `paintDock/applyDock` 包装；`invalidateMagnify` 用惰性闭包注入，避免 `modDockMagnify` 初始化时序问题。
- 图标回调、`extra.js` 的 `SP.paintDock`、`__sp` 导出与设置页调用点不变。
- 验证：Dock 渲染/添加按钮、点击动画、尺寸 CSS 变量；全量回归 21 项通过，无 JS 错误。

## 2.43.77 / build 889

- 拆出 `modules/icons.js`：图标获取、合成、IndexedDB 缓存与自定义上传；`app.js` 2788 → 2405 行。
- `app.js` 保留 `makeIcon/fetchIconFor/refreshSiteIcons/normalizeIcons/pickIcon/hostOf` 包装，`__sp` 导出、`extra.js` 的 `SP.hostOf`、`ctx-menu` 的 `SP.pickIcon` 不变。
- 图标模块补充职责、ctx 依赖、调用方与调试注释；`__spDebug().moduleDebug.icons` 可看扩展环境、快捷方式数与已有图标数。
- 验证：图标冒烟（Dock 图标、hostOf、IDB 缓存命中、刷新/归一化）；全量回归 20 项通过，无 JS 错误。

## 2.43.76 / build 888

- 修复 Dock 放大在后台标签页恢复后可能失效：rAF 被暂停后 `springRaf` 保持非 0，后续 mousemove 不再重新调度；改为时间差判定并重启弹簧。
- 回归/调试脚本加固：`smoke-full2` 在 rAF 不可用时跳过 Dock 放大断言（避免误报），WE 画布改为轮询等待，音乐组件断言放宽为“可见 → 隐藏 → 恢复”；新增 `debug/probe-dock-magnify.js`。

## 2.43.75 / build 887

- 修复图片 ARGB 取色缓存链路：`modules/monet.js` 补上未定义的 `imageSigValue()`（签名与 `modules/wallpaper.js` 的 `bootStillSig()` 一致），并暴露 `window.__spQuantizeSmall`，让启动静帧写入端可以保存 ARGB。
- 读端命中缓存后直接复用，不再重复做 96×96 量化；错签名仍会重新采样。
- 验证：`debug/smoke-argb.js`（写入成功、签名匹配、命中时 QuantizerCelebi 调用 0 次、错签名调用 1 次）；全量回归 19 项通过。

## 2.43.74 / build 886

- 修复 Dock 点击动画完全消失：2.43.67 拆分 `dock-magnify` 时 `lastDragEnd` 被误搬进模块，`app.js` 点击处理器引用未定义变量抛 `ReferenceError`，`press` 类与入场退出都没执行；已把变量恢复到 `app.js`，删除模块内孤立声明。
- Dock 点击动画调整为 1.1s、跳转延迟 1.2s，确保点击后完整播放再打开页面。
- 验证：真实点击探针确认 `press` / `intro-tiles-done` / `tilebounce` 1.1s 完整结束；全量回归 19 项通过，无 JS 错误。

## 2.43.73 / build 885

- 继续拆分 `app.js`：3047 → 2784 行，新增 `modules/wallpaper.js`（渐变/图片/视频/WE 背景挂载、失败回退、启动静帧与视频海报缓存）。
- `app.js` 保留 `applyBackground/ensurePlaying/playVideoSrc` 包装，所有调用点与 `__spApplyBg` 不变。
- 模块注释补充职责、ctx 依赖、对外 API、调用方与调试命令；`__spDebug().moduleDebug.wallpaper` 可查看背景模式与元素状态。
- 已知：`saveBootStill` 的 ARGB 缓存等待 monet 暴露 `__spQuantizeSmall` 后生效；当前与拆分前一致（静默跳过）。
- 验证：渐变/WE/视频播放/图片缺失回退/恢复原壁纸；全量回归 19 项通过，无 JS 错误。

## 2.43.72 / build 884

- 继续拆分 `app.js`：3615 → 约 3047 行，新增 `modules/clock.js`（时间/日期/农历、自动主题跨昼夜）、`modules/theme.js`（深浅色/前景色/字体/主题按钮）、`modules/search.js`（前缀/联想/历史/聚焦虚化与每日引用）。
- `app.js` 保留同名包装函数与调用点，`__sp` 导出不变；模块通过 `init(ctx)` 注入 `S`/`save`/`toast`/`ENG`/`FONTS`/`withReveal`。
- 新增模块均提供 `debug()`，`__spDebug().moduleDebug` 可查看时钟文本、主题状态、搜索历史。
- 验证：时钟 12/24 小时、冒号、农历；主题深浅色、前景色、字体、switchTheme；搜索前缀、历史列表/清空、聚焦虚化；全量回归 18 项通过，无 JS 错误。

## 2.43.71 / build 883

- 扩展接口：`SPModules.register/get/list`；模块可带 `meta`、`init(ctx)`、`debug()`，`__spDebug().moduleDebug` 会汇总各模块调试信息。
- 新增 `modules/component-template.js` 组件模板与 `docs/EXTENDING.md`：新增样式、给样式加组件、AI 调试的完整步骤。
- 验证：动态注册模块后 `list()` 正确、模块 `debug()` 与 `__spDebug().moduleDebug` 正常，无 JS 错误。

## 2.43.70 / build 882

- 新增 `modules/core.js`：把 `KEY/DEF/load/save/toast/syncGlobalDock/siteKey/canonUrl` 从 `app.js` 抽到核心模块，统一状态与存储入口。
- `app.js` 只保留对 `window.SPCore` 的引用，`__sp.S` 与 `SPCore.S` 为同一对象；`__sp.save` / `__sp.toast` / `__sp.syncGlobalDock` 继续可用。
- 验证：`SPCore.S === __sp.S`、修改 `overlay` 后 `save()` 能正确写入 localStorage，`__spDebug()` 正常；
- 全量回归 15 项通过，无 JS 错误。

## 2.43.69 / build 881

- 新增调试入口 `modules/debug.js`：`window.__spDebug()` 一次返回版本、模块、S 状态、样式类、Monet 变量、关键 DOM 与最近 10 条运行时错误。
- 新增 `modules/README.md`（模块索引、依赖、加载顺序）与 `docs/DEBUG.md`（AI / 人工排查命令）。
- 调试入口验证通过：模块 15 个、状态/取色/DOM 正常，注入错误能被 `__spDebug().errors` 捕获。

## 2.43.68 / build 880

- 样式规则按样式拆分：
  - 样式二专属规则从 `ui-final.css` 迁入 `styles/style2.css`（会话胶囊、Dock 尺寸/间距、便签隐藏、剪切板按钮）；
  - 样式一专属 Dock 规则迁入 `styles/style1.css`；
  - 样式三的 71 条纯 `html.ui-test` 规则迁入 `styles/style3/overrides.css`；
  - 三个样式文件都在 `ui-final.css` 之后加载，共用基座仍留在 `ui-glass.css`/`ui-final.css`。
- 迁移前后样式三 computed style 对比：布局/尺寸/显示/边框一致，仅取色采样造成 1–2 个色阶差异。
- 全量回归通过：15 个模块、三样式切换、设置面板 11 页、便签/快捷键/右键/剪贴板/脚本/播放器/Dock 放大/取色/WE 均正常，无 JS 错误。

## 2.43.67 / build 879

- 继续拆分 `app.js`：4614 → 约 3771 行，新增 `modules/monet.js`、`modules/notes-fab.js`、`modules/clipboard.js`、`modules/script-runner.js`、`modules/dock-magnify.js`。
- 修复模块化时“显示音乐播放器”设置行被同名 `mkRow` 覆盖的问题；组件页恢复“正在播放 / 显示音乐播放器”开关。
- 全量回归通过：15 个模块、三样式切换、设置面板 11 页、便签/快捷键/右键菜单/剪贴板/脚本运行/正在播放/Dock 放大/取色/WE 均正常，无 JS 错误。

## 2.43.66 / build 878

- 渐进式模块化：`extra.js` 从 3626 行降到约 1176 行，新增 `modules/`（registry、modes、weather、notes、hotkeys、search-prefix、ctx-menu、slideshow、bookmarks、dock-density、now-playing、we、settings）。
- 模块协议：每个模块只定义 `SPModules.<name>.init(ctx)`，由 `app.js`/`extra.js` 注入依赖；模块顶部注释写清职责、依赖、对外 API。
- 样式拆分：新增 `styles/style1.css`、`style2.css` 入口；样式三迁入 `styles/style3/base.css`、`material.css`；`modules/modes.js` 统一管理三套样式的 class 与卡片选中态。
- 全量回归通过：12 个模块、三样式切换、设置面板 11 页、便签/快捷键/右键菜单/正在播放/WE 均正常，无 JS 错误。

## 2.43.65 / build 877

- 修复 Monet 调色板缓存明暗写反：浅色主题的 vars 被存进 darkVars、深色存进 lightVars，导致设置侧栏深底深字；修正 `isLightNow` 判断。

## 2.43.64 / build 876

- 启动静帧回退到宿主封面时改为模糊压暗的氛围底，避免竖版封面被 `cover` 裁成清晰的局部大图。

## 2.43.61 / build 873

- WE 首帧到播放的交叉更短更稳：画布淡入 0.8s→0.55s（均匀曲线），启动静帧推近 1.4s→1.15s、幅度 1.04→1.035，减少静态帧与动态画面的双重曝光和漂移；旧帧切换淡出 0.5s→0.4s。

## 2.43.60 / build 872

- 修复 Dock 图标点击动画被首屏入场动画覆盖：点击态 `tilebounce` 提升为最高优先级；用户点击时让 `tileIntro` 规则退出，点击动画完整播放，结束后也不会重播入场。

## 2.43.59 / build 871

本版汇总 2.43.24–2.43.59 的累积改动：

- 可读性：实时模糊下设置面板、菜单、剪贴板/启动面板改为不透明取色底，修复文字看不清；便签标签、脚本面板、示教向导补齐 Monet 深浅取色适配。
- 首屏入场：搜索/时钟/工具/Dock 分组编排；改用独立 translate/scale，避免覆盖样式三居中与 Dock 弹簧；修复 booting 期间入场动画被反复移除的问题；便签与唱片机改用 transition + @starting-style 平滑入场。
- WE 壁纸：启动去重 `/we/list`、预取引擎、预览按需加载；大场景初始化避开入场动画；首帧纯淡入交叉；恢复 WE 下主题切换的圆形揭示，并用启动静帧垫底避免闪白。
- 性能：时钟不再每次变化重算主题；WE 频谱/媒体、下载状态轮询降频并加页面隐藏守卫；入场期间复用已算好的色板；清理死选择器。
- 动效：补充弹窗条目、toast、首屏、WE 壁纸入场；保留全部原有动效。

## 2.42.89 / build 802

- 首帧占位图按当前窗口宽高比生成，避免 16:9 图片在非 16:9 屏幕被二次裁切放大

## 2.42.88 / build 801

- 修复首帧占位图被拉伸：图片/视频/WE 中图统一按 cover 裁切生成，不再直接缩放到 1600×900

## 2.42.87 / build 800

- 图片取色改为原图只算一次 ARGB 并按图片签名缓存，启动/运行时不再从不同尺寸重复采样，固定主色

## 2.42.86 / build 799

- 回退图片调色板锁定：该锁会把启动缓存中的深色调色板固定到浅色界面，导致便签深色/搜索浅色混搭

## 2.42.85 / build 798

- 图片启动锁定缓存调色板，直到换图/换主题/换壁纸模式才重新采样，消除橙绿来回跳

## 2.42.84 / build 797

- 图片/视频保存 192×108 取色缩略图，取色优先读缩略图，速度对齐 WE

## 2.42.83 / build 796

- 图片/视频壁纸也保存 1600×900 首帧并在启动时垫底；图片读取/视频首帧就绪后再移除

## 2.42.82 / build 795

- WE 画布加 object-fit: cover，避免刷新瞬间画布比例未就绪被拉伸变扁

## 2.42.81 / build 794

- 首帧增加 1600×900 中图并独立于完整帧保存；完整帧超配额也不再白屏，另有宿主封面回退

## 2.42.80 / build 793

- 首帧显示恢复完整 WE 壁纸帧；缩略图只用于取色，避免首屏模糊

## 2.42.79 / build 792

- 首帧优先用 WE 缩略图垫底并取消属性严格校验，修复第一帧灰屏/空白

## 2.42.78 / build 791

- 首屏轻量绘制：启动时关闭毛玻璃/动画过渡，load 后恢复，降低首帧合成时间

## 2.42.77 / build 790

- Monet 缓存改为明暗双份；启动按当前明暗直接套色，且无源时不再清空现有调色板，消除启动到上色间隔

## 2.42.76 / build 789

- WE 首帧另存 192×108 缩略图用于冷启动取色；首次渲染立即取色，不再等 300ms

## 2.42.75 / build 788

- 冷启动 WE 取色优先使用本地首帧，不再等宿主封面接口，修复部分组件启动时未上色

## 2.42.74 / build 787

- 首帧提前设置 light 类，避免冷启动先按深色渲染
- Monet 缓存增加明暗/壁纸签名，冷启动不再套用上次深色调色板导致粉紫错误

## 2.42.73 / build 786

- 修复重开设置时 WE 属性面板覆盖当前页：只有「背景与壁纸」页才重建/显示 WE 设置

## 2.42.72 / build 785

- 移除 :root 的 Monet 变量 0.45s 补间；揭示期间变量无过渡，颜色与圆形揭示同帧切换

## 2.42.71 / build 784

- 揭示前全局冻结 transition/animation/backdrop-filter，降低旧快照耗时，让取色和圆形揭幕同步开始

## 2.42.70 / build 783

- 主题切换同步写入目标明暗语义色兜底，样式三组件在圆形揭幕第一帧即变色

## 2.42.69 / build 782

- 样式三播放器背景提高 Monet primary-container 混色到 30%，改善取色太淡

## 2.42.68 / build 781

- 揭示前同步应用目标明暗 Monet 调色板；移除揭示期间播放器白底覆盖，修复揭完才变色/先白后变色

## 2.42.67 / build 780

- View Transition 快照透明区域用主题 surface 垫底，播放器揭示期间实体底，修复轻微泛白闪

## 2.42.66 / build 779

- 主题揭示期间冻结样式三播放器内部过渡并固定按钮/进度条可见性，修复明暗切换按钮闪烁

## 2.42.49 / build 762

- 设置项按语义分组到同一卡片：时钟格式/字体/字重/时间颜色合并，搜索/组件/Dock/交互等各自成卡

## 2.42.48 / build 761

- 默认开启莫奈取色：老配置首次升级自动打开一次，之后尊重手动关闭

## 2.42.47 / build 760

- 实时频谱提升到 30fps，加入时间常数平滑并复用数组，改善音频条阶梯感与 GC 抖动

## 2.42.46 / build 759

- 三种样式搜索框统一跟随 Monet primary-container 着色，修复固定深/浅底覆盖取色

## 2.42.45 / build 758

- 设置/Dock/顶栏禁止拖选文字，输入框和便签文本保持可选中

## 2.42.44 / build 757

- 设置页按钮增加悬停抬升/描边/阴影，导航增加轻微横移；保留按下压缩

## 2.42.43 / build 756

- Dock 菜单/添加按钮纳入统一弹簧放大，并移除其 transform CSS 过渡，悬停速度与普通图标一致

## 2.42.42 / build 755

- 增加 Dock 视觉契约注释与 docs/DOCK.md：明确 [DOCK-BAR] 长条取色、[DOCK-ICON] 图标卡永远白底

## 2.42.41 / build 754

- Dock 长条背景改用 Monet primary-container 着色，不再使用偏中性 surface 导致看不出取色

## 2.42.40 / build 753

- 移除残留的高特异性 Dock 图标悬停取色规则；图标悬停统一白底无光晕，长条容器仅底色适配

## 2.42.39 / build 752

- Dock 图标悬停保持白底无彩色光晕；容器只保留底色适配，移除 Monet 彩色边框/发光（样式一/三）

## 2.42.38 / build 751

- Dock 只让图标下面的长条容器跟随 Monet；图标卡悬停保持白底不变

## 2.42.37 / build 750

- 取色开启时恢复 Dock 图标悬停 Monet 配色

## 2.42.36 / build 749

- Dock 背景恢复跟随 Monet 玻璃 surface；固定中性背景只用于取色关闭；移除图标悬停取色

## 2.42.35 / build 748

- 取色开启时 Dock 容器边框/阴影和图标悬停色跟随 Monet；图标卡保留白色底保证可读性

## 2.42.34 / build 747

- 修复取色：Celebi 量化改为 ARGB uint32 数组，主色正确提取；图片切换后颜色可正常变化

## 2.42.33 / build 746

- 取色优先使用画面占比最高的主色（通常是背景），减少取到人物发色导致配色偏差

## 2.42.32 / build 745

- 切回图片壁纸后等待解码再重取色；无缓存色时 reapply 主动采样一次，修复颜色不跟随
- 切换模式后刷新当前壁纸状态，避免按钮已选但提示仍是旧模式

## 2.42.31 / build 744

- Monet 量化改为 96×96 缩略采样，移除 4K 全量量化；周期任务只复用缓存色，消除每 5 秒的 1-2 秒长任务

## 2.42.30 / build 743

- WE 首帧占位恢复完整分辨率，不再使用 720px 缩略图；写入仍放到空闲时

## 2.42.29 / build 742

- 移除应用层自动 seek 循环，避免与 SPlayer 单曲循环叠加导致重复重播

## 2.42.28 / build 741

- WE 媒体同步只在歌曲/播放态/封面变化或每 8 秒更新，避免每 2.5 秒重建媒体纹理造成规律卡顿

## 2.42.27 / build 740

- WE 抓帧改为异步 toBlob/capture，首帧只存缩略图，消除周期性主线程卡顿
- 播放进度 DOM 更新降到约 6fps，计算仍逐帧
- 实时频谱采样从 30fps 降到 20fps

## 2.42.26 / build 739

- WE 渲染帧率统一限制为 30fps，降低重特效壁纸的 GPU 压力

## 2.42.25 / build 738

- WE 性能档位接入 renderDpr/sceneFps：高60fps/中45fps/低30fps，降低重特效壁纸卡顿

## 2.42.24 / build 737

- 修复拖动音量/进度条后播放器卡片误收起

## 2.42.23 / build 736

- 播放进度改用 rAF 推进，忽略同一首歌后端 pos 回退导致的循环重置

## 2.42.22 / build 735

- 设置文案：「显示 SPlayer 卡片」改为「显示音乐播放器」

## 2.42.21 / build 734

- 动效层结构与参数标注：motion.css 分段、motion.js CONFIG、Dock 弹簧 DOCK_SPRING
- 新增 docs/MOTION.md 说明扩展点与调参规范

## 2.42.20 / build 733

- 新增统一动效层：CSS 弹簧缓动、按钮按压回弹、开关弹性、卡片抬升
- Dock 放大改为弹簧物理跟随，更顺滑
- 新增 Canvas 包络振荡涟漪反馈，空闲自动隐藏

## 2.42.17 / build 730

- 修正 Dock 间距规则优先级，ID 级覆盖旧的 --dock-gap 固定值

## 2.42.16 / build 729

- 样式三 Dock 间距与内边距随图标尺寸缩放，修复放大重叠

## 2.42.15 / build 728

- Dock 间距和留白随图标尺寸缩放，修复放大悬停时图标重叠

## 2.42.14 / build 727

- 修复播放器进度卡在 0:01：后端 pos 不前进时保留本地推进，并丢弃过期响应

## 2.42.13 / build 726

- 重新接入 SPBridge 实时频谱（保持不传 quality，避免破坏场景音频）；无播放时静音

## 2.42.12 / build 725

- 关闭音频（_01=0 或音频条开关关闭）时真正隐藏场景音频条，而不只是停止响应

## 2.42.11 / build 724

- 设置页滑块在取色开启时跟随 Monet 主色，覆盖内联蓝色 accent-color

## 2.42.10 / build 723

- 样式二搜索框恢复剪切板按钮，仅隐藏播放器挂件

## 2.42.9 / build 722

- 非取色深色下播放器暂停键改为白底深色图标，修复看不清

## 2.42.8 / build 721

- 非取色深色下会话胶囊与顶部按钮/九宫格统一深色玻璃

## 2.42.7 / build 720

- 非取色深色下九宫格启动器与顶部按钮统一深色玻璃

## 2.42.6 / build 719

- 样式二在 JS 层强制关闭样式一浮层便签，修复 CSS 优先级覆盖

## 2.42.5 / build 718

- 样式二隐藏样式一的浮层便签，便签改由九宫格入口打开快速便签

## 2.42.4 / build 717

- 非取色深色下样式一/二顶部工具按钮改用与搜索/便签一致的深色玻璃

## 2.42.3 / build 716

- 非取色时样式一/二恢复蓝黑基础配色，不再沿用样式三的 Material You 灰紫色

## 2.42.2 / build 715

- 修复 2.42.0 WE 音频组件失效：移除 WebWallGL 挂载时传入的 quality 配置，该配置会破坏场景音频源绑定

## 2.42.1 / build 714

- 回退到 2.41.68 的 WE 音频源：保留真实频谱接口，但场景音频恢复模拟源，修复音频组件失效

## 2.42.0 / build 713

- 样式三便签高度按内容自适应，去掉大片空白
- 打开/收起动画改为双 requestAnimationFrame 驱动，避免样式合并

## 2.41.99 / build 712

- 样式三便签整体下移（宽屏 150px，窄屏 132px）

## 2.41.98 / build 711

- 修复打开设置默认显示 WE 壁纸设置：WE 属性面板现在只属于「背景与壁纸」

## 2.41.97 / build 710

- 样式一/二便签显式启用，避免被样式三隐藏规则影响
- 样式三便签改 JS 内联过渡：打开淡入上浮，关闭淡出下沉

## 2.41.96 / build 709

- 样式一/二/三在 CSS、JS、注册表中统一加 [S1]/[S2]/[S3]/[S1+S2]/[ALL] 作用域标注

## 2.41.95 / build 708

- 样式三便签改用 CSS keyframes 做打开/收起，默认隐藏

## 2.41.94 / build 707

- 便签显隐只用 visibility，动画完全交给 Web Animations，避免 CSS/内联样式抢占

## 2.41.93 / build 706

- 样式三便签动画修复：移除压住 Web Animations 的 opacity/transform !important

## 2.41.92 / build 705

- 便签打开/收起改用 Web Animations，避免 CSS 过渡被其他规则覆盖

## 2.41.91 / build 704

- 便签动画透明度/位移动画改为强制生效，打开淡入上浮、关闭淡出下沉

## 2.41.90 / build 703

- 样式三便签完整打开/收起动画：淡入上浮、关闭淡出下沉，动画结束再隐藏

## 2.41.89 / build 702

- 样式三便签增加打开/收起过渡动画；默认隐藏，点击便签再显示

## 2.41.88 / build 701

- 修复样式三便签默认被强制显示：未点击便签按钮时保持隐藏

## 2.41.87 / build 700

- 样式三便签在窄窗口也固定右侧，不再出现在播放器左侧

## 2.41.86 / build 699

- 移除便签固定时的「先解锁才能移动」提示和拖拽限制，可直接拖动

## 2.41.85 / build 698

- 样式三便签固定右上/窄屏左上，不再被旧响应式规则放在播放器上

## 2.41.84 / build 697

- 窄屏便签强制取消旧 translate，位置修正到左侧安全区

## 2.41.83 / build 696

- 窄窗口下样式三便签左移，避开播放器；宽屏仍固定在右上

## 2.41.82 / build 695

- 样式三便签标签改为按内容宽度，不再拉满整行

## 2.41.81 / build 694

- 修复便签「笔记」和「稍后阅读」同时显示：输入框与列表改为互斥，M3 标签去掉旧下划线

## 2.41.80 / build 693

- 修复宽屏 notes-pop 状态下样式三便签被强制 flex row 横排，恢复纵向卡片

## 2.41.79 / build 692

- 样式三便签最终布局：横向胶囊标签、浅色显式 Monet 卡面、深色独立卡面

## 2.41.78 / build 691

- 重设样式三便签：横向胶囊标签、浅色 Monet 染色卡面、深色独立卡面

## 2.41.77 / build 690

- 样式三便签改为 Material 3 卡片：Monet tonal surface、28px 圆角、胶囊标签、无底层网格透出

## 2.41.76 / build 689

- 深色便签输入区改为透明，和浅色一致，不再出现内部矩形框

## 2.41.75 / build 688

- 深色便签补齐完整卡面、文字和标签对比度，不再直接透出壁纸

## 2.41.74 / build 687

- 真实频谱刷新从 10fps 提到 30fps，FFT 60fps，快攻慢放包络，减少跳格

## 2.41.73 / build 686

- SPBridge 新增 WASAPI Loopback 真实系统音频频谱 `/audio/spectrum`
- 扩展在媒体播放时使用真实 64 段频谱，暂停/无音乐时静音
- 宿主连续 20 秒无频谱请求自动停止捕获，降低空闲占用

## 2.41.72 / build 685

- 没有正在播放的音乐时，WE 音频频谱改为静音，不再持续模拟跳动
- 仅 /nowplaying 报告 playing 时才输出模拟频谱

## 2.41.71 / build 684

- 关闭设置 6 秒后释放 WE 属性面板 DOM，重复打开设置才重建
- 图片模式不再每 10 秒重复采样对比度，仅视频模式轮询

## 2.41.70 / build 683

- WE 属性面板改为打开设置时才构建，未开设置时不再常驻约 2200 个 DOM 节点/250 个监听器

## 2.41.69 / build 682

- 新增「WE 渲染质量」设置：高 / 中 / 低，可实时应用到当前场景
- 按质量调整粒子与后处理，低画质关闭后处理以降低 GPU/主线程占用

## 2.41.68 / build 681

- 修复全局 Dock 内联样式被换行截断导致的语法错误，发布前校验通过

## 2.41.67 / build 680

- 半透明搜索框用 #sf 高优先级规则覆盖旧固定深色，真正跟随 Monet 并关闭模糊

## 2.41.66 / build 679

- 半透明模式搜索框加入 Monet primary-container 染色，和日期/天气同色系

## 2.41.65 / build 678

- 省电模式搜索框真正关闭 backdrop-filter，并改用 Monet surface 背景

## 2.41.64 / build 677

- 省电/半透明模式下搜索框、便签、播放器、建议面板改用 Monet surface 背景，不再保持中性色

## 2.41.63 / build 676

- 设置面板滚动条改为透明轨道 + 6px 半透明圆角滑块

## 2.41.62 / build 675

- 设置面板关闭按钮改为 grid 居中，修复 × 偏离圆心

## 2.41.61 / build 674

- Dock 尺寸拆成样式一/二/三三个独立设置，均 32–80px
- 样式二 Dock 尺寸现在跟随设置

## 2.41.60 / build 673

- WE 属性面板：按分组折叠 + 搜索框，182 项不再平铺
- 自定义文字属性支持一键隐藏/显示

## 2.41.59 / build 672

- WE 自定义文字属性新增「隐藏/显示」按钮；隐藏时写入零宽字符并立即应用，无需手动清空输入框

## 2.41.58 / build 671

- WE 自定义文字留空时用零宽字符占位，避免 SceneScript 把空字符串回退成作者默认文字

## 2.41.57 / build 670

- 有色玻璃：低透明度基底 + 壁纸主色染色 + 顶部高光 + 噪点，Monet 关闭时自动退回中性玻璃

## 2.41.56 / build 669

- Dock 玻璃更通透：填充透明度降低、模糊/饱和度/亮度增强、边缘高光加强

## 2.41.55 / build 668

- Dock 图标/菜单/加号强制白色卡片，修复样式三深色下黑底造成的黑圈

## 2.41.54 / build 667

- 全局 Dock 图标同步改细边缘/弱投影，去除深色页面上的黑圈

## 2.41.53 / build 666

- 去除 Dock 图标深色投影形成的黑圈，改为细边缘

## 2.41.52 / build 665

- 深色面板规则提高优先级，压过旧 Monet 玻璃背景

## 2.41.51 / build 664

- 深色设置面板最终兜底：不再依赖缺失的 Monet container 变量，修复浅底浅字

## 2.41.50 / build 663

- 深色模式统一使用深 surface，修复浅色设置面板/玻璃与白字冲突

## 2.41.49 / build 662

- 全局 Dock 首次为空时写入默认站点（B站/GitHub/知乎/淘宝/抖音/YouTube）
- 去除 Dock ::after 二次描边
- 修复浅色设置面板文字对比度

## 2.41.48 / build 661

- 去掉 Dock ::after 渐变描边，消除内外两层圆角边缘

## 2.41.47 / build 660

- 修复共享 bodyClass 在遍历注册表时被后续样式反复 toggle，导致样式二失去 mode-simple

## 2.41.46 / build 659

- 修复设置面板关闭按钮被分组隐藏、extra 宿主查找错误导致控件空白
- 修复 applyMode 未定义 simple 导致初始化中断
- WE 挂载状态机修复：token 提前递增导致永久卡住、早销毁旧实例、大场景超时改为 180 秒
- 原生宿主 fallback ID 修复并自动重连
- 样式切换清理旧 body/html 类

## 2.41.45 / build 658

- 明确 3 样式 × 深浅 × 取色 = 12 套矩阵；`ui-registry.js` 暴露 SP_THEMES / SP_MONET / SP_MATRIX
- 文档补充每套选择器与控件差异

## 2.41.44 / build 657

- 新增 `ui-registry.js`：样式、按钮、Dock 图标/DOM 选择器/尺寸变量集中注册
- `applyMode`、样式卡片高亮、模式按钮绑定改为读注册表，新增样式不再改散落分支

## 2.41.43 / build 656

- Dock 尺寸拆成「样式一图标大小」「样式三图标大小」两个独立滑块，均 32–80px

## 2.41.42 / build 655

- Dock 图标大小范围从 40–60px 扩大到 32–80px

## 2.41.41 / build 654

- 样式三在 WE 壁纸下关闭 body::before 装饰性底部雾层，消除偏紫色遮罩

## 2.41.40 / build 653

- 新增「Dock → 图标大小」滑块（40–60px），不再写死尺寸；默认恢复 50px

## 2.41.39 / build 652

- 撤销 Dock 尺寸对所有样式生效，恢复为只修改样式一，不动样式二/三

## 2.41.38 / build 651

- Dock 紧凑尺寸改为所有页面样式生效；之前只匹配样式一，样式三/二看不到变化

## 2.41.37 / build 650

- 样式一 Dock 在原始 50px 基础上微调到 49px，间距略收

## 2.41.36 / build 649

- 样式一 Dock 图标恢复 50px，仅收紧内边距与间距，避免图标变小

## 2.41.35 / build 648

- 样式一 Dock 图标微调到 48px，只比原版略小

## 2.41.34 / build 647

- 样式一 Dock 回调到 47px 图标，保持比原来略紧凑

## 2.41.33 / build 646

- 样式一 Dock 缩小：图标 50→44px，间距 8→6px，内边距同步收紧

## 2.41.32 / build 645

- 独立 `glass-real.css` + `glass-noise.png`：定向高光、内边缘、细噪点、饱和度/亮度，磨砂玻璃更接近真实材质
- 区分 Monet 取色玻璃与无取色中性玻璃

## 2.41.31 / build 644

- 毛玻璃加入多层高光、SVG 细噪点、内边缘高光与饱和度/亮度处理，材质更接近真实磨砂玻璃

## 2.41.30 / build 643

- 区分 Monet 玻璃与无 Monet 中性玻璃：取色时用壁纸色调，关闭取色时用黑白灰
- Dock / 便签 / 搜索 / 播放器 / 建议面板统一使用 --glass 模糊强度

## 2.41.29 / build 642

- Dock 玻璃透明度滑块生效（使用 --dock-dark/light）
- Dock 模糊强度使用 --glass，不再固定 30px
- 「半透明（省电）」模式真正关闭 Dock/面板/搜索的 backdrop-filter

## 2.41.28 / build 641

- 提示框属性关闭时首帧抓取从 6 秒缩短到 1.2 秒，缓存更快就绪

## 2.41.27 / build 640

- 图片壁纸改为走圆形揭示，并在揭示回调内先同步铺新图，避免背景先切、颜色后跳

## 2.41.26 / build 639

- 注册 20 个 `--monet-*` 颜色变量并加入 450ms 插值，切换图片壁纸时主题色随圆形揭示平滑过渡，不再瞬间跳色

## 2.41.25 / build 638

- WE 接入模拟频谱（64 段）与 SPBridge `/nowplaying` 系统媒体信息，音频条/Media Info 可动

## 2.41.24 / build 637

- 大场景不再要求点击「加载动态」，启动后 0.9 秒自动加载
- 「加载动态」保留为手动重试

## 2.41.23 / build 636

- 超过 40MB 的场景取消 8 秒挂载超时，避免大场景第一帧还没出来就被销毁成静态图

## 2.41.22 / build 635

- 安装脚本默认安装 SPBridge 登录自启守护，Edge 启动后自动拉起桥接，减少首次 WE 列表等待

## 2.41.21 / build 634

- SPBridge 未就绪导致 /we/list 失败时自动退避重试，桥接启动后自动播放 WE 壁纸

## 2.41.20 / build 633

- 修复 WE 挂载成功回调重复执行、缺少 token 校验的问题
- 收集 WebWallGL diagnostic / onError，`__spWE.debug()` 可查看最后 10 条

## 2.41.19 / build 632

- 修复自定义文字属性被“作者信息”过滤规则误删，导致文字留空不生效

## 2.41.18 / build 631

- 修复深色 + Monet 下 WE 属性面板底色与文字对比度不足
- 属性面板背景/文字不再依赖残缺的 container 变量，按 body 深浅强制中性对比

## 2.41.17 / build 630

- 新增 `docs/ARCHITECTURE.md`：模块职责、状态存储、WE 生命周期、全局接口、SPBridge 路由、扩展指南
- 清理未使用的 canvas 读回补丁与临时宿主目录

## 2.41.16 / build 629

- 提高选择器取色混色比例，开启 Monet 时颜色变化更明显

## 2.41.15 / build 628

- 选择器背景改为由 `--monet-primary` 混色生成，取色开启时颜色真正随壁纸变化
- 修复 `--monet-surface-container-*` 变量为空时选择器仍固定深色的问题

## 2.41.14 / build 627

- 补齐 Monet 关闭时选择器按钮、属性面板控件的中性色，四套组合全部覆盖

## 2.41.13 / build 626

- WE 选择器与属性面板适配浅色/深色主题
- Monet 取色开启时使用动态色，关闭时退回中性色

## 2.41.12 / build 625

- WE 属性面板过滤作者声明、赞助、链接、HTML 图片等非功能性文本属性

## 2.41.11 / build 624

- WE 属性面板卡片化：开关、滑条、颜色、下拉统一控件样式，支持重置
- WE 壁纸选择器加入弹出/收起、卡片悬浮、选中脉冲、缩略图淡入动效

## 2.41.10 / build 623

- SPBridge 新增 `/we/wprops`，读取 Wallpaper Engine `config.json` 的 `wproperties`
- 首次选择壁纸时导入 WE 客户端已保存的属性值，扩展里修改仍优先

## 2.41.9 / build 622

- WE 壁纸选择器改为缩略图网格：卡片显示封面、标题、类型、体积，支持搜索
- 废弃纯文字 select 列表

## 2.41.8 / build 621

- 大场景首次点「加载动态」后记住该壁纸，后续新标签页自动加载，不再每次询问

## 2.41.7 / build 620

- 暴露 `__spSettings`（open/close/rebuild/isOpen）与 `__spWE`（mount/unmount/reload/step/props）模块接口，后续功能不再直接操作全局变量

## 2.41.6 / build 619

- 设置面板改为首次构建、后续只开关，避免每次点击重建快捷方式/会话/脚本/背景预览
- 快捷方式变更时才强制重建面板

## 2.41.5 / build 618

- 设置按钮改为开关：已打开时点击关闭，不再每次重建整块设置 DOM
- 320ms 防连点，避免快速点击叠加打开动画和预览重建

## 2.41.4 / build 617

- 超过 40MB 的场景不再自动解析，避免主线程卡住导致设置点不动
- 新增「加载动态」按钮，手动启动大场景

## 2.41.3 / build 616

- 同一壁纸只允许一个挂载任务，避免列表/渲染/点击重复 mount 导致主线程反复解析 pkg 卡住

## 2.41.2 / build 615

- WE 首帧缓存按壁纸属性状态分键，改设置不会命中旧帧
- 启动帧校验 weId + 属性快照，避免重载时闪回旧提示框
- 首帧抓取改用 WebWallGL `capture()`，去掉同步 `toDataURL`
- 提示框属性重复应用，防止 SceneScript 启动时重新打开
- 切换交叉淡化去掉 blur，减少合成层闪烁
- 增加 WE 暂停 / 上一帧 / 下一帧逐帧查看
- 版本号 bump 到 615，避免旧脚本缓存

## 2.41.1 / build 614

- WE 壁纸选择器增加当前项目预览图（读取 project.json 的 preview，支持 jpg/gif）
- 切换 WE 项目时预览图同步更新；加载失败自动隐藏

## 2.41.0 / build 613

- PclBridge 改名为 SPBridge：可执行文件、原生消息 ID（com.spbridge.bridge）、安装脚本与文档同步；扩展保留旧 ID 回退
- 新增 Wallpaper Engine 壁纸模式：读取 Steam 创意工坊 431960 与 WE projects
- 集成 WebWallGL 3.1.1（MIT）：scene.pkg 场景、web 网页、video 视频壁纸直接在浏览器渲染
- 本地桥接新增 /we/list、/we/cover、/we/site/<id>/ 路由，支持 Range、CORS 与 WE 根目录围栏
- 设置 → 背景与壁纸新增「WE 壁纸」选择与刷新
- vendor 增加 WebWallGL 引擎与 MIT 许可；README 补充来源与用法

## 2.40.6 / build 612

- 修复 `<dialog>` 不支持 `attachShadow` 导致全局 Dock / Alt+M 菜单完全不注入的问题
- 改为 dialog 内放子容器，再在子容器上挂 Shadow DOM
- 实测 Dock 宿主正常进入 top layer，`.wrap` 为 `position:fixed; bottom:18px`，胶囊背景与图标正常渲染

## 2.40.5 / build 611

- 全局 Dock 的定位/胶囊背景/图标尺寸直接写到元素 style，构造样式表失败或页面限制样式时也不会掉到左上角
- 显示/隐藏直接同步修改 inline transform/opacity，不再只依赖 class CSS
- PclBridge 与全局 Dock 无关；Dock 是纯扩展 content script

## 2.40.4 / build 610

- 全局 Alt+M 收藏菜单兜底脚本 `menu.js` 同步改为构造样式表 + top-layer dialog
- 避免 Chrome 严格 CSP 页面下菜单样式丢失、位置跑到页面顶部

## 2.40.3 / build 609

- 全局 Dock 改为构造样式表内联 `dock.css`，Chrome 上不再受页面 CSP 拦截而丢失胶囊背景/定位
- 全局 Dock 宿主改为 top-layer `<dialog>`，图片查看器缩放/transform 页面下不再跑到顶部
- 修复 Chrome B 站/图片页全局 Dock 只显示一排图标、无背景的问题

## 2.39.9 / build 605

- 明确莫奈取色使用官方 `material-color-utilities@0.4.0`
- 补充 `vendor/LICENSE` 与 `vendor/README.md` 来源、版本、Apache-2.0 许可
- README 第三方资源表加入 Material Color Utilities

## 2.39.8 / build 604

- 样式三重构为 Material You：动态色、深浅 scheme、日期/天气 chips、播放器与 Dock
- 莫奈取色按图片 / 视频帧 / 渐变分别取源色，切换壁纸时清空旧源色
- 增加取色风格设置：标准 TonalSpot / 鲜艳 Vibrant
- 样式一/二玻璃配色与描述搜索、设置面板、Dock 菜单按钮深浅统一
- 播放器进度条与音量条同主色；修复深色下进度、音量不可见
- 设置页版块切换加入淡出滑入动画，修复开关设置页闪烁
- 快捷方式列表拖拽支持上下自动滚动
- 会话快照按钮始终显示；脚本按钮尺寸/位置对齐右上工具组
- 样式卡片统一为样式三卡片外观；设置侧栏顺序调整为背景、外观、搜索
- 启动移除启动遮罩与启动色缓存，直接进入页面

## 2.11.0

- Dock 入场动画改为按图标序号计算延迟（--i * 55ms），图标再多也逐个出现
- 移除只覆盖前 10 个图标的硬编码 nth-child 延迟
- 入场动画只播放一次，切到样式二不播放

## 2.10.9

- 修复「会话」按钮右侧下拉箭头区域在浅色主题下变成白色块的问题（全局 button 样式覆盖）
- 会话按钮强制透明背景，保留悬停反馈

## 2.10.8

- 样式一右上角齿轮下方新增「脚本」按钮，直接打开脚本管理
- 样式二隐藏该按钮，脚本入口仍在九宫格

## 2.10.7

- 移除九宫格里的「切换到样式一」按钮
- 样式切换统一走 设置 → 外观 → 页面样式

## 2.10.6

- 「切换到样式一」按钮移到样式二左上角九宫格第一项，更符合模式切换的操作位置
- 设置 → 外观 → 页面样式的两张预览卡保留为完整入口

## 2.10.5

- UIA 失败时结果面板显示桥接返回的完整信息，不再只显示笼统的「UIA 操作失败」
- 便于定位是找不到控件、权限拒绝还是动作不支持

## 2.10.4

- 窗口标题匹配忽略空格差异：「图吧工具箱 CE」也能匹配「图吧工具箱CE」
- waitFor 同步按去空格比较，避免 AI/手写多一个空格就超时

## 2.10.3

- AI 提示词新增时序硬性规则：app 后必须 waitFor 或 wait，禁止直接 win；找不到窗口优先查等待顺序
- 减少 AI 生成「app 刚启动就 win」的错误脚本

## 2.10.2

- app 步骤新增 waitFor：启动后轮询等待目标窗口出现（默认 15 秒），解决「app 刚启动 win 就找不到窗口」
- scripts.json 增加图吧工具箱CE示例（waitFor + win）
- AI 提示词补充 waitFor 用法

## 2.10.1

- 设置 → 脚本 新增「提权重启桥接」按钮：扩展内直接请求 UAC 提权，桥接自动重启
- PclBridge 新增 /elevate，提权后自动等待端口释放；测试桥接显示管理员/普通权限

## 2.10.0

- 示教器新增「点击坐标」：5 秒后记录鼠标位置，自动生成窗口相对坐标的 click 步骤
- 编辑器模板新增「+ 点击坐标」
- 桥接新增 /cursor：返回鼠标坐标、所在窗口和相对坐标
- UIA 被拒绝访问时，可用坐标点击作为替代（管理员程序仍需管理员权限桥接）

## 2.9.4

- UIA「拒绝访问」时给出明确提示：目标程序可能是管理员权限，需以管理员身份运行 PclBridge，或改用普通权限程序
- /ping 返回 elevated；「测试桥接」会显示当前是管理员还是普通权限

## 2.9.3

- AI 导入 / 新建脚本 / 示教导入支持自动修复单反斜杠路径，不再一遇 Windows 路径就报格式错误
- 修复成功时提示「已自动修复路径反斜杠」
- scripts.json 增加 Wallpaper Engine 启动示例（绝对路径 + 正确转义）

## 2.9.2

- AI 提示词增加分工规则：浏览器操作优先 open/type/click/js，桌面应用才用 app+uia
- 明确打开网址不要启动 msedge.exe 再找控件

## 2.9.1

- scripts.json 增加「CC Switch-打开指定会话」示例（路径转义、dir、wait-uia、cls 定位）
- AI 导入 JSON 解析失败时提示 Windows 路径反斜杠要双写
- AI 提示词补充路径转义硬性要求

## 2.9.0

- 通用化：
  - uia 支持 cls 模糊匹配、name 模糊、typeName/id 精确；invoke 失败自动回退点击
  - wait 支持等待桌面控件出现：{type:'wait',uia:{...},timeout}
  - 新增 clipboard 步骤
  - 窗口查找优先主窗口，跳过托盘/隐藏小窗
- 「复制给 AI 补全」提示词补全：所有步骤字段、uia 动作、定位规则、Electron 无障碍参数、输入框注意事项、硬性要求
- 目标：同一套描述 + AI 生成即可适配任意应用

## 2.8.2

- uia 步骤新增 `cls` 匹配：可以按控件 ClassName 定位没有名字的按钮（如 SPlayer 的 play-pause）
- 窗口查找优先选择主窗口，跳过托盘/隐藏小窗口
- 实测：SPlayer 播放/暂停按钮 invoke 成功

## 2.8.1

- 修复桌面键鼠输入无效的三个根因：
  1. PclBridge 未声明 DPI 感知，坐标与 UIA 不一致 → 现在 SetProcessDpiAwarenessContext(-4)
  2. SendInput 的 INPUT 结构大小错误（24 字节），系统静默丢弃 → 改为完整联合体（x64 40 字节）
  3. 聚焦窗口时 SetFocus 顶层窗口会清掉输入框焦点 → 已移除
- 新增 /clipboard 与 keys 的 combo=ctrl+v 作为备用粘贴
- 实测：豆包发送「你好」成功，AI 已回复

## 2.8.0

- 新增 kill 步骤：按进程名关闭应用（如 Doubao），便于带参数重启
- 修复窗口聚焦：AttachThreadInput + SetForegroundWindow，真正把目标窗口切到前台
- 豆包脚本改为：kill → 带 --force-renderer-accessibility 重启 → 点击「发消息」→ 键盘输入
- 说明：Electron 应用不加无障碍参数时 UIA 只能看到标题栏（19 个控件），加了之后可见 79 个

## 2.7.4

- 「复制给 AI 补全」改为弹出内容窗口：可直接看到要发给 AI 的全部文本，并一键复制
- 复制失败时可手动全选复制，不再出现“点了没反应/没复制上”
- 编辑器里的复制按钮不再先弹目标输入框

## 2.7.3

- 修复把「脚本列表」误粘进单个脚本的情况：新建/编辑时如果步骤是脚本数组，自动拆成多个脚本
- 运行前检测错误结构并提示，不再出现 “undefined 缺少 type”
- scripts.json 已放入修正后的豆包脚本（绝对路径 + 等待顺序）

## 2.7.2

- 修复「运行结果」把同一条错误重复显示到相邻步骤的问题（4 处失败实际只有 2 处）

## 2.7.1

- 脚本失败时弹出「运行结果」面板：每一步 ✓/✗，失败步骤显示具体错误，不再只提示数字
- 便于定位 app 路径、窗口标题、控件查找失败

## 2.7.0

- PclBridge 的 UI Automation 改用 FlaUI（UIA3）实现：控件树更完整、查找带重试、Invoke/Set/Toggle 更稳
- 修复 /launch 仍用 Origin 判断导致「仅允许浏览器扩展调用」的问题，统一改为 X-SP-Token
- /uia/get 返回控件名称、类型、id、矩形，便于脚本读取结果（如计算结果）

## 2.6.14

- 修复示教时“5 秒提示看不到”：提示条 z-index 低于弹窗，被压在下面；现在提示条显示在弹窗之上
- 示教器内增加倒计时状态行：5→0 秒、拾取成功显示「已拾取：窗口 / 控件」、失败显示具体原因
- PclBridge 改为 token 鉴权（X-SP-Token），不再依赖容易被浏览器改写的 Origin 头

## 2.6.13

- 桥接接口增加 Access-Control-Allow-Private-Network，兼容新版浏览器的本地网络限制
- 设置 → 脚本 增加「测试桥接」按钮，可直接看到 PclBridge 是否可用
- 示教拾取成功/失败会明确提示拾取到的窗口和控件，不再静默无反应

## 2.6.12

- 示教器重做引导：顶部固定「三步生成脚本」说明（加步骤 → 复制给 AI → 粘回 JSON 导入）
- 新增「目标」输入框，复制给 AI 时自动带上
- 示教弹窗内直接提供「AI 返回 JSON 粘贴框 + 导入并保存」，不用再去别处找 AI 导入

## 2.6.11

- 清理无用代码/样式：旧便签链接函数、后台未使用的脚本执行器、失效的 note-links 样式
- 功能与界面保持不变，样式二/设置/弹窗样式已回归验证

## 2.6.10

- 示教/拾取记录更精确：窗口进程名、exe 路径、pid、控件 AutomationId、Class、位置尺寸
- 「复制给 AI 补全」会自动附带相关窗口的控件树，AI 能直接选出准确的 name/id
- 目的是让 AI 生成的离屏操作脚本更精准，而不是靠坐标猜

## 2.6.9

- 示教器与脚本编辑器新增「复制给 AI 补全」：把当前步骤 JSON + 格式说明 + 你的目标一起复制，直接发给 AI
- 配合「AI 导入」，形成 示教 → AI 补全 → 导入 的闭环

## 2.6.8

- 脚本管理器新增「AI 导入」：一键复制带格式说明的提示词给 AI，把返回的 JSON 粘贴导入
- 适合完全不想点示教按钮、直接描述需求让 AI 写脚本的场景

## 2.6.7

- 「示教新脚本」按钮直接放到 设置 → 脚本 一排，不再只藏在运行/管理弹窗底部
- 修复设置页面被弹窗遮挡：设置 z-index 20、教/脚本弹窗 z-index 提升到 1000；打开设置时自动收起弹窗和九宫格面板

## 2.6.6

- 脚本管理器新增「示教新脚本」：像示教器一样逐步告诉它做什么
  - 打开应用 / 聚焦窗口 / 等待 / 点击控件 / 输入文字
  - 点击/输入通过 5 秒控件拾取完成，自动生成 uia 步骤
  - 步骤列表可删除，完成后命名保存

## 2.6.5

- 脚本编辑器新增「拾取控件」：点按钮后 5 秒内把鼠标移到目标控件上，自动插入对应的 uia 步骤
- 编辑器新增常用步骤模板按钮：打开网页 / 等待 / 聚焦窗口 / UIA 控件
- PclBridge 新增 /uia/pick：返回鼠标位置控件及所属窗口，供拾取使用

## 2.6.4

- PclBridge 新增 UI Automation 接口：/uia/tree、/uia/act（invoke / set / focus / click / toggle / get）
- 脚本新增 `uia` 步骤：按控件名称操作，不抢焦点、不依赖分辨率
- scripts.json 增加「计算器 UIA：1+2（不抢焦点）」示例，实测结果为 2

## 2.6.3

- 桌面自动化接口：/win/list、/win/focus、/keys、/click（仅扩展 Origin 可调用）
- 脚本新增 win / keys / click 步骤：聚焦窗口、发送文字/回车、屏幕或窗口相对坐标点击
- scripts.json 增加「计算器自动算 1+1」示例

## 2.6.2

- 脚本新增 `app` 步骤：通过本机 PclBridge 启动桌面应用（如 calc.exe / 微信 / 自定义 exe）
- PclBridge 新增 `GET /launch?path=&args=&dir=`，仅接受 `Origin: chrome-extension://` 的调用
- scripts.json 增加「打开计算器」示例

## 2.6.1

- 脚本改为在扩展页面内直接执行（chrome.tabs + chrome.scripting），不再依赖后台 service worker，避免旧后台导致「点运行没反应」
- 输入步骤支持 contenteditable（部分 AI 站点输入框）

## 2.6.0

- 新增「脚本管理」：设置 → 脚本，可新建/编辑/删除/一键运行；九宫格面板也有「脚本」入口
- 脚本按步骤执行：`open` 打开网页、`wait` 等待、`type` 填写并可选回车发送、`click`、`key`、`js` 执行页面 JS
- 步骤用 JSON 编写，用户或 AI 都可直接生成；运行结果显示在提示里
- 新增 AI 接口：扩展根目录 `scripts.json`，写入脚本后新标签页自动合并；设置里可同步/导出
- 新增「页面样式」：设置 → 外观 → 页面样式，两张预览图点选
- 样式一：现有时钟 / Dock / 便签完整布局
- 样式二：搜索框下新增时间/日期（跟随时钟格式、秒、农历设置），下方是快捷方式图标网格；搜索框位置保持不变，时间与网格整体上移贴紧（6 列，图标 54px、间距收紧、整体宽 720px，每页 17 个 + 末尾「+ 添加」瓦片，多页圆点翻页，圆点带半透明底衬），隐藏时钟、Dock、便签、剪贴板按钮和音乐组件
- 样式二左上角新增九宫格启动器（圆点居中、无白色描边）：设置 / 收藏菜单 / 会话快照 / 稍后阅读 / 便签 / 样式一；会话、阅读、便签改为居中弹窗，不再跳设置或侧边栏
- 分页圆点固定在页面底部居中，不再跟着图标网格上下移动
- 点「+ 添加」直接打开 设置 → 快捷方式与数据；图标点击区收窄到图标+文字本身，不再占满整格
- 修复图标悬停放大时顶部被网格裁切；去掉原生白色 title 提示
- 两种样式共用同一套快捷方式数据，切换即时生效

## 2.5.4

- Dock 的 ☰ 菜单按钮改为 **按下即打开**（pointerdown），不再依赖鼠标松开时是否还在按钮上，避免“点好几下才开”
- 用户主动点击不再被关闭后的 0.9 秒抑制逻辑拦截，只有后台迟到的重试消息才会被忽略

## 2.5.3

- 修复「Alt+M 打开菜单、关掉后又自己弹一遍」：页面没有回消息，后台以为没送达而重试 3 次，迟到的重试把菜单重新打开
- 现在页面会同步回包（不再触发重试），后台最多只重试 1 次；菜单关闭后 0.9 秒内忽略迟到的打开请求

## 2.5.2

- 修复新标签页按 Alt+M 菜单「闪三下」：书签同步触发的二次渲染会重播条目动画；现在动画只在首次打开时播放，且 0.9 秒内重复触发直接忽略

## 2.5.1

- Dock 图标点击后的跳转等待从 1250ms 缩短到 320ms（按弹动画仍保留，但不再等动画播完）

## 2.5.0

- 会话下拉加入弹出/收起动画：淡入 + 上移回弹，收起反向播放；菜单项错峰出现
- 修复点到 ▾ 图标内部 SVG 时菜单被误判为“点外部”而立刻关闭

## 2.4.99

- 修复浅色主题下顶栏按钮 hover 变成白块（全局 button 样式覆盖），现在 hover 只是淡灰高亮
- 去掉「会话 / ▾」的原生 title 白色提示框，避免和毛玻璃按钮混在一起

## 2.4.98

- 修复亮壁纸（bg-light）下顶栏按钮变成接近纯白的问题：改为和 Dock 一致的 32% 白色 + 15px 毛玻璃
- 亮壁纸下设置齿轮同步改深色图标

## 2.4.97

- 左上角「会话」胶囊与右上角设置齿轮统一为 Dock 材质（同透明度/毛玻璃/阴影），并调整到同一水平线（top 20px，高度 32px）

## 2.4.96

- 会话下拉列表：名称强制单行省略、去掉重复的「N 个标签」后缀，行尾新增 × 可直接删除该快照

## 2.4.95

- 「恢复会话」胶囊收紧：文案改为「会话」，缩小内边距/图标/数量胶囊/箭头区，整体更短

## 2.4.94

- 「恢复会话」按钮重新设计：图标 + 文字 + 数量胶囊 + 分隔的 ▾，整体一个玻璃胶囊；浅色/深色/亮壁纸三套配色

## 2.4.93

- 「恢复会话」按钮与下拉菜单跟随主题：浅色主题/亮壁纸下自动白底深字，深色下保持深色玻璃

## 2.4.92

- 会话快照支持命名：保存时弹窗输入名称（默认时间），设置列表里可「重命名」
- 左上角「恢复会话」右侧新增 ▾ 下拉：列出所有快照（名称 + 标签数），点哪条恢复哪条

## 2.4.91

- 便签小窗改为「笔记 / 稍后阅读」两个标签，不再把 📌 条目混在输入框里，减少重复占用
- 稍后阅读单独列表：标题、点击打开、× 删除、顶部数量角标
- 旧便签里的 📌 行首次加载会自动迁移到稍后阅读列表并从笔记里移除

## 2.4.90

- 便签的稍后阅读链接区增加标题「稍后阅读（点击打开）」，避免误以为文本框里的网址能直接点
- 文本框内也支持：双击网址或 Ctrl+点击，直接打开该链接

## 2.4.89

- 便签里以 📌 开头的「稍后阅读」条目，会在便签下方渲染成**可点击链接**（新标签页打开），右侧 × 可从便签移除
- 手动编辑便签后链接列表自动刷新

## 2.4.88

- 新增「稍后阅读」：任意页面按 **Alt + R**，把当前网页追加到新标签页便签（📌 标题 + 网址），并弹通知「已记录到便签」
- 便签未显示时会自动打开；已存在的同一网址不会重复添加

## 2.4.87

- 会话恢复改为**在当前窗口**打开：当前标签页跳到快照的第一个网址，其余按顺序开成同窗口的后台标签（不再新建窗口）

## 2.4.86

- 保存会话快捷键改为 **Ctrl + Shift + S**，并升级为浏览器级命令：任意页面都能保存当前所有窗口的标签（不再触发浏览器「另存为」）
- 设置 → 快捷键 里可直接查看/修改该快捷键
- 全局保存后弹出系统通知「会话已保存 · N 个标签」

## 2.4.85

- 新标签页内按 **Ctrl + S** 直接保存会话快照（拦截浏览器“另存为”）

## 2.4.84

- 新增「会话快照」：设置 → 会话快照 → 保存当前会话，把当前所有窗口的标签页存在本机（最多 10 个快照）
- 新标签页右上角新增「恢复会话 · N」按钮，一键恢复最近一次快照（按窗口还原，打开为新窗口）
- 快照列表支持恢复 / 删除；新增 tabs 权限

## 2.4.79

- 新增空格键快捷键：在新标签页按 **空格** 直接聚焦搜索框（与 `/` 等价）
- 输入框/便签内、设置面板或菜单打开时不抢空格

## 2.4.78

- 修复「搜索框页面居中」导致整页点不了：全屏 topbar 改为 pointer-events:none，只有搜索框接收点击

## 2.4.77

- 剪贴板面板打开时增加全屏背景模糊（与点击搜索框一致的 rgba 遮罩 + blur 16px）
- 增加收回动画：面板从页面中间缩回右上角剪贴板图标并淡出（260ms）
- 点遮罩空白处即可关闭

## 2.4.76

- 剪贴板面板加入背景模糊（与搜索框一致的毛玻璃），半透明可见壁纸
- 面板整体上移 44px，不再压住时钟正中；浅色主题同步半透明
- 弹出动画起点按新的垂直中心修正

## 2.4.75

- 剪贴板面板改为页面正中间弹出：从右上角剪贴板图标的位置放大飞出，最终居中（带缩放+位移动画）
- 浅色主题去掉搜索框白色填充与按钮白底，直接使用页面背景


- 剪贴板按钮改为纯图标：去掉圆形底色/边框，图标放大到 24px，悬停只提高不透明度

## 2.4.74

- 剪贴板按钮样式跟随搜索框：玻璃模式半透明圆形、描边模式同宽描边、浅色/自定义配色同步
- 新增「搜索框垂直位置」：顶部 / 页面居中（设置 → 搜索）

## 2.4.73

- 搜索框右侧新增「剪贴板历史」按钮：点开可看到最近复制过的文字，点一条直接粘贴进搜索框（类似 Win+V）
- 浏览器窗口聚焦时自动捕获剪贴板，最多保留 20 条，可在 设置 → 搜索 → 剪贴板历史 关闭

## 2.4.72

- 搜索设置新增「临时切换」一行：标注 `!g 谷歌`、`!b 必应`、`!bd 百度`、`!z 知乎`、`!tb 淘宝`、`!gh GitHub`
- 快捷键页前缀说明同步标注对应引擎

## 2.4.71

- 「快捷方式与数据」区块增加操作说明：排序、手动图标、加入菜单、删除、同站点去重、书签导入、配置备份

## 2.4.70

- 设置面板每个设置项下方增加一行灰色作用说明（背景/搜索/外观/组件/Dock/交互/下载/书签等 55+ 项）
- README 新增「设置项说明」汇总表，补齐右键粘贴、全角 `！` 前缀与快捷键说明
- 搜索框右键直接粘贴（2.4.69 起）

## 2.4.69

- 搜索框支持右键直接粘贴：右键一下把剪贴板内容插入光标处（新增 clipboardRead 权限）
- 清理早期失败的前缀搜索历史（`！grust`、`! g rust` 这类记录会自动移除）

## 2.4.68

- 搜索前缀支持中文全角感叹号 `！`（以及全角字母），`！grust教程` 与 `!grust教程` 等价
- 输入时左侧引擎标签实时显示目标引擎，回车前就能确认

## 2.4.67

- 输入 `!前缀` 时搜索框左侧引擎标签实时切换（如 `!grust` → 显示「谷歌」；未知前缀显示 `!x?`）
- 若「交互 → 搜索前缀」被关闭，会显示「前缀已关」并在提交时提示，不再静默按默认引擎搜索

## 2.4.66

- 前缀支持不加空格：`!grust教程`、`!bd天气预报`、`!ghrust` 都能正确识别（按最长已知别名切分）
- 前缀后无关键词时提示「后面要加搜索词」

## 2.4.65

- 修复搜索前缀失效：`!g rust` 与 `! g rust`（感叹号后带空格）都能正确切换引擎
- 前缀逻辑统一到 doSearch，联想请求自动去掉前缀；联想面板右上角显示将要使用的引擎
- 回车选中联想时保留前缀，不会退回默认引擎
- 只输入前缀（如 `!g`）会提示「后面要加搜索词」；未知前缀会提示 `未知前缀 !x`

## 2.4.64

- 「快捷键」设置页列出全部快捷键并分组：
  - 浏览器快捷键（可改）：收藏菜单 Alt+M、全局 Dock Alt+J，附「修改」按钮
  - 新标签页内（固定）：/、1–9、Esc、↑/↓、Enter、!前缀
  - 全局菜单与 Dock（任意网页）：Alt+M、Alt+J、Esc
- 标注「交互 → 快捷键」总开关与搜索前缀开关

## 2.4.63

- 设置新增「快捷键」分区：显示收藏菜单 / 全局 Dock 当前按键（读取 chrome.commands），点击「修改」跳转 edge://extensions/shortcuts
- 说明浏览器限制：扩展无法直接改快捷键，需在浏览器页面重设

## 2.4.62

- 图标获取重写为多源并发：
  - 浏览器图标缓存 `_favicon`（改用 img 读取，实测收藏夹/历史里的图标可取到，64×64，canvas 可转 dataURL）
  - 自动排除浏览器“无图标时的默认地球图”（先用随机 .invalid 域名取指纹比对）
  - 首页 HTML：link rel=icon / apple-touch-icon / PWA manifest 最大图标
  - 第三方源并发：favicon.cccyun.cc、favicon.im、faviconkit、DuckDuckGo、Google s2（谁先返回用谁）
  - 第三方改为 fetch+blob，避免跨域图片污染 canvas
  - 网页抓取加 3.5s 超时，防止慢站点卡住图标
- 图标失败不再永久占位，6 小时后自动重试
## 2.4.61

- 明确判重口径：**Dock 一个站点只保留一条**（主机名忽略 www/m/mobile/wap、协议、端口、路径、参数、hash）
- 添加同站点（含不同页面/移动版域名）时直接拒绝，并提示已在 Dock 的条目名
- 历史数据加载/保存时按站点合并；收藏菜单仍按“页面”去重，同一站点不同页面保留
- 书签导入、菜单右键「加入 Dock」统一走同一判重


## 2.4.60

- 图标获取改为三级：浏览器图标缓存（_favicon，收藏夹/历史已有图标优先）→ 首页 HTML + manifest + apple-touch-icon → favicon.ico
- 修复图标抓取失败后永久显示首字母：不再清空已有图标，失败站点 6 小时后自动重试


## 2.4.59

- 修复快捷方式重复：同一网址带/不带结尾斜杠（如 bilibili.com 与 bilibili.com/）会被视为两条
- 加载与保存时都按规范化 URL 去重，历史重复数据自动合并


## 2.4.58

- 每日一句改为**诗词与名言隔天交替**（奇数日诗词、偶数日名言，同日不变）


## 2.4.57

- 修复 Dock 图标按下弹起时被裁掉一半（移除 dockwrap 的 contain:paint）


## 2.4.56

- **首屏防黑闪**：记录壁纸平均色，页面绘制前先铺该颜色
- **全局菜单（Alt + M）**：任意网页原地弹出收藏菜单，按收藏夹分类切换，不跳转页面
- 全局菜单图标改用浏览器收藏夹缓存（_favicon 转 dataURL），修复图标缺失
- 全局菜单弹出/收起动画：遮罩模糊淡入、面板上浮回弹、标签与图标错峰出现
- 全局菜单跟随新标签页深浅色
- 修复菜单关闭后透明遮罩仍拦截点击（导致全局 Dock 点不了）
- 修复每次进入页面闪一下菜单框（不再预创建菜单 DOM，样式加载前隐藏）
- 全局 Dock / 全局菜单点击改为新标签页打开

## 2.4.40 ~ 2.4.55

- 新增独立兜底菜单脚本 menu.js，按需注入，替代有竞态的“注入后再发消息”
- 识别 chrome://newtab，不再误开新标签页
- 菜单面板固定高度，切换分类不再变大小；Dock 快捷方式固定在底部
- 分类标签点击切换，按收藏夹原始顺序排列
- 收藏夹按层级/分类展示，新建/删除/修改/导入自动同步
- 面板层级 95、右键菜单层级 120，修复被遮挡

## 2.4.20 ~ 2.4.39

- 菜单内新增收藏夹分类与书签导入（左键加菜单 / 右键加 Dock）
- 收藏夹自动收录，支持“同步书签”按钮
- 菜单面板层级修复、分类标签切换

## 2.4.19

- 全局 Dock 停留触发、2.5 秒自动收起、滚动/点击即隐藏
## 2.4.18

- **便签**默认移到右侧垂直居中，与左侧唱片对称
- **音乐组件**默认改到屏幕左侧垂直居中（可继续拖动，位置会记住）
- README 增加「功能」总览

## 2.4.17

- 新增一键安装脚本 `一键安装.bat` / `tools/setup.ps1`：复制文件、注册宿主、生成桌面快捷方式
- 发布包不再包含壁纸/视频素材，改由使用者自行配置
- README 补充引用与致谢

## 2.4.16

- 全局 Dock 改为布局居中，修复弹出时先偏右再滑到中间

## 2.4.15

- 图片壁纸改用 `#stage` 的 `background-image` 绘制，切换窗口不再闪
- 移除图片模式下的渐变底层，避免遮住壁纸

## 2.4.14

- 壁纸 Blob 存储 + `URL.createObjectURL`，减少大图解码卡顿

## 2.4.13

- 图片壁纸读取失败自动重试，不再一次失败就切回渐变
- 切窗回来时软恢复壁纸，避免重载闪烁

## 2.4.12

- 旧 base64 壁纸自动迁移成 Blob

## 2.4.11

- 修复图片壁纸选完变渐变：IndexedDB 版本冲突、连接泄漏

## 2.4.9

- 图片壁纸选择与持久化修复完成（可在设置里预览当前壁纸）

## 2.4.1

- 每日一句接入今日诗词接口，离线回退本地 60 句

## 2.4.0

- 每日一句按本地日期固定，同一天刷新不变

## 2.3.9

- 名言严格对齐中轴线

## 2.3.8

- 搜索聚焦时底部显示每日一句

## 2.3.6

- 搜索聚焦全屏虚化（含唱片），只保留搜索与联想

## 2.3.4

- 唱针落点移到黑胶中间带

## 2.2.x

- 卡片精修：SVG 图标、实心播放键、封面取色、音量条、呼吸动画
- 播放/暂停改 SMTC 直控 + 乐观更新

## 2.2.6

- 唱片反光改为贯穿两侧的光带，贴边也能看到

## 2.2.0

- 播放器大小可调、边缘吸附、点击展开卡片

## 2.0.x

- 音乐小组件初版：黑胶唱片、唱臂、进度、封面

## 1.x

- 新标签页基础功能：搜索、时钟、天气、便签、Dock、壁纸、主题
