# debug/ 调试与回归脚本

本目录存放可复用的 CDP 冒烟、探针与打包脚本；不进入发布 zip。

## 前置

1. 启动独立调试 Edge（正斜杠路径）：

```bash
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank
```

2. 确认扩展已加载：扩展 ID `jbbpipijnhljkkhdbfimmohcdjmlfcnf`。
3. 改完代码后，先在 `edge://extensions` 点一次“重新加载”，脚本才会读取新文件。

## 脚本

| 脚本 | 用途 |
| --- | --- |
| `smoke-full2.js` | 全量回归：模块数、时钟、主题、搜索、壁纸、三样式、设置 11 页、脚本、音乐、便签、快捷键、右键、剪贴板、Dock 放大、WE |
| `smoke-clock.js` | 时钟：12/24 小时、冒号、日期/农历、moduleDebug |
| `smoke-theme.js` | 主题：深浅色、前景色、字体、switchTheme |
| `smoke-search.js` | 搜索：前缀、历史列表/清空、聚焦虚化 |
| `smoke-background.js` | 壁纸：渐变/WE/视频/图片回退/恢复；会临时改 `S.bgMode` 并恢复 |
| `smoke-extend.js` | 模块接口：register/get/list、模块 debug、`__spDebug().moduleDebug` |
| `smoke-argb.js` | 图片 ARGB 缓存：写入端、签名一致性、命中/未命中（QuantizerCelebi 计数） |
| `smoke-icons.js` | 图标模块：Dock 图标、hostOf、IDB 缓存命中、刷新/归一化 |
| `smoke-dock-ui.js` | Dock UI：渲染/添加按钮、尺寸 CSS 变量、moduleDebug |
| `probe-style3-overrides.js` | 样式三：便签定位、四圆钮玻璃底/图标颜色 |
| `probe-monet-boot.js` | 启动时间线：Monet 表面色、玻璃底色、模糊与 sp-booting |
| `probe-boot-sig.js` | 篡改 `sp.monet` 签名验证启动缓存校验 |
| `probe-we.js` | WE 画布/实例状态（大场景初始化可达 8 秒） |
| `switch-mode.js` | 调试辅助：切换样式模式并持久化（`node switch-mode.js mode2`） |
| `probe-boot-frames.js` | 启动录屏：保存新标签页加载早期帧到 `C:/tmp/boot-frames` |
| `audit-contrast.js` | 全组件对比度审计：三样式 × 深浅，主界面 + 设置面板 |
| `probe-contrast.js` | 壁纸亮度采样与文字近似对比度（`bg-light` 是否生效） |
| `probe-contrast-refresh.js` | 换壁纸/切换深浅后对比度是否刷新 |
| `probe-we-lum.js` | WE 缓存帧亮度诊断（黑帧/透明帧校验） |
| `probe-ui-metrics.js` | 主界面字号/间距/圆角/位置度量（令牌映射前后对比） |
| `probe-selected-btn.js` | 选中态按钮颜色验证（样式三壁纸模式按钮） |
| `probe-hover-state.js` | 鼠标悬停选中态按钮的颜色验证 |
| `probe-hover-force.js` | 用 CDP 强制 `:hover` 精确验证选中态样式 |
| `probe-settings-contrast.js` | 设置面板深/浅色逐项对比度审计 |
| `probe-sess-count.js` | 会话数字徽标：三样式 × 深浅 × Monet 开关对比度 |
| `probe-search-contract.js` | 搜索视图契约：便签事件隐藏、键盘选中、快速连删、最后一行、选中删除复位、Enter 导航 |
| `probe-wallpaper-event.js` | 壁纸事件：白/黑图切换断言 bg-light、`wallpaper:changed` 计数与时钟颜色 |
| `probe-monet-event.js` | Monet 事件：橙/蓝图 fixture 断言暖/冷主色与 `__applyMonet` 调用 |
| `probe-settings-controls.js` | 设置控件：schema 行渲染、toggle/range/choice/color 写 S、类名、持久化与 11 页导航 |
| `set-bg-mode.js` | 调试辅助：设置壁纸模式并应用（`node set-bg-mode.js we`） |
| `smoke-layout.js` | 布局：便签默认位置、旧 weather 清理、拖动、普通模式限制 |
| `probe-dock-anim.js` | 只加 `.press` 类，读取 `tilebounce` 时长与关键帧位移 |
| `probe-dock-click.js` | 真实点击路径：临时把 tile href 改为 `javascript:void(0)`，观察 press/动画，不跳转 |
| `probe-dock-magnify.js` | Dock 放大：窗口/Dock/tile 位置、mouseenter/mousemove 后的 transform 与 nametip |
| `check-build.js` | 读取页面 version/build/页脚，确认新模块已加载 |
| `cdp-probe.js` | 检查扩展页是否真的加载了扩展资源（默认端口 9333，可用参数改 9334） |
| `probe-storage-paths.js` | 图片/视频 IDB 读写、应用、启动静帧与 ARGB 缓存写入；结束恢复原值 |
| `test-settings-commit.js` | 隔离 Chromium 扩展：设置保存/整刷计数、玻璃实时预览、松手持久化、旧配置兼容 |
| `test-we-switch.js` | 使用模拟壁纸验证 WE 揭示、场景释放及挂载顺序，无需运行 SPBridge |
| `test-player-pause.js` | 隔离 Chromium：真实播放器模块配模拟宿主，验证暂停/恢复时唱臂只归位一次、命令不重复 |
| `test-player-cover.js` | 隔离 Chromium：暂停保留封面、恢复不闪回、换歌/停止/加载失败清理与加载竞态 |
| `pack.ps1` | 源码预检 + 按清单打包 ZIP + 检查独立解压成品；不安装、不发布 |

## 运行

```bash
node debug/smoke-full2.js
node debug/probe-dock-click.js
powershell -NoProfile -File debug/pack.ps1
# 两个隔离 Chromium 测试不连接本机音乐软件；需要 playwright-core 与 CHROME_BIN。
NODE_PATH="%APPDATA%/npm/node_modules/@playwright/cli/node_modules" CHROME_BIN="<chrome.exe>" node debug/test-settings-commit.js
NODE_PATH="%APPDATA%/npm/node_modules/@playwright/cli/node_modules" CHROME_BIN="<chrome.exe>" node debug/test-we-switch.js
NODE_PATH="%APPDATA%/npm/node_modules/@playwright/cli/node_modules" CHROME_BIN="<chrome.exe>" node debug/test-player-pause.js
NODE_PATH="%APPDATA%/npm/node_modules/@playwright/cli/node_modules" CHROME_BIN="<chrome.exe>" node debug/test-player-cover.js
```

脚本默认连接 `http://127.0.0.1:9334`，并在 `chrome-extension://jbbpipijnhljkkhdbfimmohcdjmlfcnf/index.html` 打开页面。

## 判读

- 脚本输出 JSON；看 `failed` 与 `errors` 两个数组，均为空才算通过。
- `smoke-full2.js` 会临时改 `S.scripts`、便签、历史等并恢复；失败时先看 `__spDebug().errors`。
- 真实点击探针只改临时 DOM 的 href，不改源码。
- 若 Edge 端口未启动，脚本会报 fetch 失败；先执行上面的启动命令。
