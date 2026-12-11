# StartPage 项目状态

更新时间：2026-12-08

## 当前版本

- 版本：`2.43.166 / build 978`（未发布）
- GitHub 最新 Release：`v2.43.157`
- 扩展 ID：`jbbpipijnhljkkhdbfimmohcdjmlfcnf`
- 源码目录：`C:\Users\25039\Documents\deepseek-harness\default-workspace\StartPage`
- 扩展加载目录：`C:\Users\25039\Documents\StartPage`

## 已完成

### 模块化拆分

| 版本 | 内容 |
| --- | --- |
| 2.43.66 | `extra.js` 3626 → 1176 行，新增 `modules/` 基础模块 |
| 2.43.67 | 拆 `app.js` 4614 → 3771 行；新增 monet/notes-fab/clipboard/script-runner/dock-magnify |
| 2.43.68 | 样式规则按样式拆分：`styles/style1.css`、`styles/style2.css`、`styles/style3/` |
| 2.43.69 | 新增 `modules/debug.js`、`__spDebug()`、模块索引 |
| 2.43.70 | 新增 `modules/core.js`（KEY/DEF/load/save/toast 等） |
| 2.43.71 | 模块协议 `register/get/list` + `meta/init/debug`，新增扩展开发手册与组件模板 |
| 2.43.72 | 新增 `modules/clock.js`、`theme.js`、`search.js`；app.js → 3047 行 |
| 2.43.73 | 新增 `modules/wallpaper.js`；app.js → 2784 行 |
| 2.43.74 | 修复 Dock 点击动画消失（`lastDragEnd` 误搬），动画 1.1s / 跳转 1.2s |
| 2.43.75 | 修复图片 ARGB 取色缓存链路：monet 暴露 `__spQuantizeSmall`，补 `imageSigValue()`（与 wallpaper `bootStillSig()` 一致） |
| 2.43.76 | 修复后台标签页恢复后 Dock 放大失效（rAF 暂停导致 `springRaf` 卡住）；加固回归脚本 |
| 2.43.77 | 拆出 `icons.js`（图标获取/合成/IDB 缓存/自定义上传）；app.js 2788 → 2405 行 |
| 2.43.78 | 拆出 `dock-ui.js`（Dock 渲染/点击动画/尺寸）；app.js 2406 → 2354 行 |
| 2.43.79 | 样式三收尾：`ui-final` 剩余样式三规则迁入 `styles/style3/overrides.css` |
| 2.43.80 | 拆出 `layout.js`（自由摆放/拖动）；extra.js 1176 → 1115 行 |
| 2.43.90 | 修复新开页面透明→模糊跳变：入场动画不再对玻璃容器做 opacity，设置面板懒构建，boot 首帧模式与玻璃参数预置 |
| 2.43.91 | 恢复 Dock 图标错开入场（删除覆盖 tileIntro 的 inner 规则），保留首帧玻璃 |
| 2.43.92 | 交互动效补全：列表项、轻量按钮、表单焦点、播放器焦点、Dock 更多/添加、浮层开合 |
| 2.43.93 | 右上角圆钮补 hover 上浮/放大动效 |
| 2.43.94 | UI 令牌第一阶段：字号/间距/圆角/阴影变量 + 三处零差值映射 |
| 2.43.95 | UI 令牌第二阶段：搜索框/天气/便签标题映射到令牌，样式三同步 |
| 2.43.96 | 显示字号令牌化：时钟/日期使用 --sp-fs-display / --sp-fs-date |
| 2.43.97 | 文字层级令牌：日期/天气/便签改为主/次/弱三档文字色 |
| 2.43.98 | WE 对比度采样：亮壁纸下 bg-light 时钟/日期/天气切深色 |
| 2.43.99 | 对比度改为换壁纸/深浅时刷新；WE 抓帧黑帧校验 |
| 2.43.100 | 全组件对比度审计脚本；天气预报小字对比 4.21 → 5.4 |
| 2.43.101 | 样式三选中态按钮改用 on-primary 文字色 |
| 2.43.103 | 修复选中标签 hover 被通用 hover 覆盖为深底深字 |
| 2.43.104 | 设置面板对比度实测；页脚深/浅对比度修复 |
| 2.43.105 | 会话数字徽标深色文字兜底；三样式对比度实测 |
| 2.43.106 | 会话数字徽标改用 primary-container 配色；三样式 × 深浅 × Monet 实测 7.25+ |
| 2.43.107 | 修复浅色会话数字白字：text-fill 跟随 color；ui-glass 缓存参数纳入 preflight |
| 2.43.108 | 修复便签文字对比度：text-fill 跟随 color；深色玻璃透光下提亮标签/占位；样式三选中标签改 on-container |
| 2.43.109 | UI 令牌第三阶段：设置面板字号/间距/圆角接入令牌；样式三保留 Material 设计 |
| 2.43.110 | 播放器展开/收起动效：回弹曲线、内容错峰、收起修复被覆盖的 transition |
| 2.43.111 | UI 令牌第四阶段：右键/更多/会话/应用菜单与剪贴板面板接入间距/圆角令牌 |
| 2.43.112 | UI 令牌收尾：联想/启动器/快捷弹窗/应用菜单内部/剪贴板内部/便签/播放器卡片 |
| 2.43.113 | 修复样式一/二深色选中按钮被面板浅灰文字覆盖，选中与 hover 保持 on-primary |
| 2.43.114 | 联想框隐藏原生滚动条，保留滚轮/键盘滚动 |
| 2.43.115 | 修复联想选中行右侧圆角被 hover 位移裁切；改为强调条 + 轻阴影 |
| 2.43.116 | 恢复原 hover 动效与配色，改为容器右侧预留空间容纳位移（取代 115 方案） |
| 2.43.117 | 联想选中行背景/文字改为 Monet secondary-container 取色，三样式深浅统一 |
| 2.43.118 | 修复样式一搜索聚焦后便签仍可见，聚焦时隐藏、Esc 恢复 |
| 2.43.119 | 修复搜索历史点删除后联想框缩回，保持输入框焦点 |
| 2.43.120 | 便签聚焦淡出/上浮动效；历史删除折叠 + 剩余行 FLIP 上移 |
| 2.43.121 | 修复删除历史后联想框闪烁：重建时禁用行入场动画 |
| 2.43.122 | 删除历史只移除单行，不再重建列表，消除剩余条目闪烁 |
| 2.43.123 | 架构契约化试点：clock 注入 hosts；新增架构审视文档；清理重复样式文件 |
| 2.43.124 | 事件总线；search 视图分离（sug-view）；删除按 value、notes 订阅 search:focus |
| 2.43.125 | wallpaper 事件化：wallpaper:changed 替代直接 refreshContrast；新增亮/暗图探针 |
| 2.43.126 | WE 抓帧刷新改用 wallpaper:changed，we.js 的全局对比度依赖清零 |
| 2.43.127 | Monet 订阅 wallpaper:changed（350ms debounce）事件驱动取色 |
| 2.43.128 | 设置控件工厂内聚进 settings.js；extra.js 只留 mkRow；新增控件探针 |
| 2.43.129 | 设置行数据化试点：背景页 3 行改用 ROW_SCHEMA + renderRows |
| 2.43.130 | 搜索页 5 行、外观页 10 行迁移到 ROW_SCHEMA |
| 2.43.131 | 组件页、Dock 页、交互页简单行迁移到 ROW_SCHEMA |
| 2.43.132 | 阶段 5：清理未引用 ui-monet.css；新增耦合基线工具（!important 1888 / DOM 102 / 全局 94） |
| 2.43.133 | we.js 的 window.__sp.S 改为注入 S；全局引用 94 → 57 |
| 2.43.134 | 阶段 5：清理 dock.css 重复规则；基线工具增加预算提示 |
| 2.43.135 | we 暴露模块 API；wallpaper 走 API 挂载/卸载；全局引用 57 → 44 |
| 2.43.136 | settings 模块状态内聚；全局引用 44 → 39 |

当前规模：

- `app.js` 约 2354 行
- `extra.js` 约 1115 行
- 注册模块 22 个：modes、ctxMenu、slideshow、bookmarks、dockDensity、nowPlaying、we、settings、clipboard、scriptRunner、dockMagnify、weather、notes、hotkeys、searchPrefix、clock、theme、search、wallpaper、icons、dockUi、layout
- 自执行模块：monet、notes-fab、debug（不注册）

### 调试基础设施

- `window.__spDebug()`：版本、模块、S、样式类、Monet、DOM、最近错误、`moduleDebug`
- `window.__spWeDebug()`：WE 实例、状态、诊断
- `debug/`：全量回归、各模块冒烟、ARGB/图标缓存冒烟、Dock UI/动画探针、版本检查、打包脚本
- `docs/AI-DEV.md`：AI 调试修改技术文档
- `docs/DEBUG.md`、`docs/EXTENDING.md`、`modules/README.md`：专项文档

### 近期修复

- 2.43.60：Dock 点击动画被入场动画覆盖
- 2.43.64：WE 封面回退模糊压暗
- 2.43.65：Monet 缓存明暗写反
- 2.43.74：Dock 点击无动画（`lastDragEnd` 悬空引用）
- 2.43.160：修复非 GitHub 下载成功后误回退并循环下载；SPBridge 自适应并发与 514 限流重试，保持真实多线程
- 2.43.161：修复单曲循环时进度条卡在结尾；下载默认直连、失败切代理，分片数跟随探测并发
- 2.43.162：修复唱片封面加载后仍残留占位首字
- 2.43.163：其他播放器接管时标题/封面正确切换
- 2.43.164：修复浅色主题下音乐组件文字仍为白色
- 2.43.165：音乐组件按钮/进度条按主题明暗
- 2.43.166：回退 2.43.165 的控件配色

## 待办

### P2：继续拆分

- `extra.js` 剩余为菜单/图标升级/启动/内存协调层，强耦合；布局拖动已拆出，其余建议保留

### P3：样式与死代码

- `ui-final` 的样式三专属规则已迁入 `styles/style3/overrides.css`；剩余为 S1/S2 共用基座与混合选择器
- `anim` 死分支（既有行为）：`mAnim` 无按钮，`anim` 会被强制转 `grad`，`wallpaper.js` 的 anim 分支不可达

### 回归缺口

- 视频 IDB blob 成功路径
- 图片 IDB / 外链成功路径
- 启动静帧写入（`sp.bootImage*`）

## 发布流程

```bash
node tools/preflight.js
powershell -NoProfile -ExecutionPolicy Bypass -File debug/pack.ps1 -Version 2.43.75
# 检查 C:\tmp\sp-check-<版本>：manifest、build、v=query、node --check、无临时诊断
git add <明确文件>
git commit -m "release: vX.Y.Z (build N)"
git push origin main
git tag vX.Y.Z && git push origin vX.Y.Z
gh release create vX.Y.Z C:\tmp\StartPage-X.Y.Z.zip C:\tmp\SPBridge-X.Y.Z.exe \
  --title "vX.Y.Z · build N" --notes-file release.md
```

网络不通时设置 `HTTPS_PROXY=http://127.0.0.1:7897`。

## 文档索引

- `docs/HANDOVER.md`：架构、模块表、发布与踩坑（不进入发布 zip）
- `CHANGELOG.md`：版本变更记录
- `docs/AI-DEV.md`：AI 调试修改技术文档
- `docs/DEBUG.md`：调试命令速查
- `docs/EXTENDING.md`：新增样式/组件步骤
- `modules/README.md`：模块协议与加载顺序
- `debug/README.md`：回归与探针脚本
