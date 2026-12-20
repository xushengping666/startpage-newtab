# StartPage · 新标签页

🌐 介绍站：[startpage.cv](https://startpage.cv) · ⬇️ [下载最新版](https://github.com/xushengping666/startpage-newtab/releases/latest)

Windows 下自用的浏览器新标签页：搜索、时钟天气、便签、Dock、壁纸、三种页面样式与 Material You 莫奈取色，外加**本地多线程下载器**和**音乐小组件**。纯前端 + 一个本地小工具，无服务器、无账号、不收集数据。

<p align="center">
  <img src="previews/style1.svg" alt="样式一 · 标准" width="32%">
  <img src="previews/style2.svg" alt="样式二 · 简洁" width="32%">
  <img src="previews/floating.svg" alt="漂浮 · Floating" width="32%">
</p>

<p align="center">样式一 · 标准　|　样式二 · 简洁　|　漂浮 · Floating</p>

<p align="center">
  <img src="previews/style1.jpg" alt="样式一 · 标准实图" width="32%">
  <img src="previews/style2.jpg" alt="样式二 · 简洁实图" width="32%">
  <img src="previews/style3.jpg" alt="漂浮 · Floating 实图" width="32%">
</p>


支持 Edge / Chrome（Manifest V3，版本 ≥ 88）。当前版本 **2.43.221 / build 1033**。

## 功能一览

**新标签页**
- 搜索：多引擎、联想、历史、`!前缀` 临时换引擎；聚焦时背景全屏虚化 + 每日一句
- 时钟 / 天气 / 便签 / 稍后阅读（Alt+R）/ 会话快照 / Dock（拖动排序、悬停放大、全局 Dock）
- 壁纸：渐变 / 图片 / 视频 / Wallpaper Engine；轮播、遮罩、模糊
- 主题：深浅 / 跟随时间 / 跟随系统；莫奈取色（TonalSpot / Vibrant）
- 三种页面样式：标准、简洁、漂浮 Floating

**Windows 增强（可选）**
- 本地多线程下载：浏览器下载交给 SPBridge，1–64 线程分段（分片数与并发按服务器实测自适应；默认直连，失败自动切代理）；失败自动回退浏览器
- 下载后校验：SHA-256；GitHub Release 自动比对官方 digest，其他站点探测同目录校验文件
- 音乐组件：系统媒体会话驱动，黑胶唱片、封面取色、控制/进度/音量

## 三种页面样式

| 样式 | 布局 |
| --- | --- |
| 样式一 | 中央时钟、底部 Dock、右侧便签；顶部搜索，保留壁纸氛围 |
| 样式二 | 搜索 + 快捷方式图标网格；左上角九宫格入口，隐藏时钟/Dock/便签 |
| 样式三 | 漂浮 · Floating，居中时钟与搜索、圆形快捷方式、右下角音乐与便签胶囊、底部 Dock |

样式三会使用莫奈动态色；样式一/二在莫奈开启时使用同一套主色生成玻璃材质，关闭莫奈则回到各自的中性样式。

## 快速安装

1. 解压发布包（右键 → 全部解压，别在压缩包里直接点开）
2. 地址栏打开 **edge://extensions** → 打开 **开发人员模式**
3. 点 **加载解压缩的扩展** → 选择里面能看到 **manifest.json** 的文件夹

可选：双击 **一键安装.bat** 自动复制并创建桌面快捷方式；Windows 增强需要安装 SPBridge。详见 [安装与配置](docs/INSTALL.md)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [安装与配置](docs/INSTALL.md) | 解压安装、SPBridge / 音乐组件、宿主构建 |
| [使用说明](docs/USAGE.md) | 功能细节、设置项、壁纸与 Wallpaper Engine |
| [脚本与自动化](docs/SCRIPTS.md) | 脚本编写、示教、UI Automation、AI 接口 |
| [常见问题](docs/FAQ.md) | 壁纸、下载、音乐组件等 |
| [开发说明](docs/DEVELOPMENT.md) | 技术栈、目录结构、模块协议、调试、发布 |
| [架构](docs/ARCHITECTURE.md) · [AI 开发](docs/AI-DEV.md) · [扩展指南](docs/EXTENDING.md) | 架构、AI 修改流程、新增样式/组件 |
| [动效规范](docs/MOTION.md) · [调试速查](docs/DEBUG.md) · [状态](docs/STATUS.md) | 动效、调试与进度 |
| [变更记录](CHANGELOG.md) · [交接文档](docs/HANDOVER.md) | 版本历史、内部架构与发布记录 |

## 最近更新

**2.43.194** 完成四阶段 CSS 优化。14 份独立样式表中的 `!important` 从 1437 处降至 944 处，减少 34.3%。详见[阶段汇总](docs/STATUS.md)和[更新记录](CHANGELOG.md)。

## 致谢

Material Color Utilities、WebWallGL、Open-Meteo、今日诗词等，详见 [引用与致谢](docs/CREDITS.md)。

[MIT](LICENSE)
