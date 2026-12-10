# StartPage · 新标签页

Windows 下自用的浏览器新标签页：搜索、时钟天气、便签、Dock、壁纸、三种页面样式与 Material You 莫奈取色，外加**本地多线程下载器**和**音乐小组件**。纯前端 + 一个本地小工具，无服务器、无账号、不收集数据。

![界面预览](docs/preview.png)

<p align="center">
  <img src="docs/search-focus.png" alt="搜索聚焦：背景虚化 + 每日一句" width="760">
</p>

支持 Edge / Chrome（Manifest V3，版本 ≥ 88）。

> **当前版本：2.43.153 / build 965**
>
> 架构与模块边界：[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) ·
> AI 修改指南：[docs/AI-DEV.md](docs/AI-DEV.md) ·
> 新增样式/组件：[docs/EXTENDING.md](docs/EXTENDING.md) ·
> 动效规范：[docs/MOTION.md](docs/MOTION.md) ·
> 状态与待办：[docs/STATUS.md](docs/STATUS.md) ·
> 调试脚本：[debug/README.md](debug/README.md)

---

## 功能

**新标签页**
- 搜索框：多引擎、搜索联想、历史记录；支持 `!前缀` 临时换引擎（详见下方）
- 点搜索框进入聚焦模式：背景全屏虚化，底部显示每日一句（诗词与名言隔天交替，联网取诗词，离线/名言日用本地 60 句）
- 时钟：12/24 小时、日期、农历、节气
- 天气：Open-Meteo，三日预报，可自动定位或手填城市
- 便签：分「笔记 / 稍后阅读」两个标签，自动保存，右侧垂直居中，可自由拖动
- 稍后阅读：任意页面按 **Alt + R**，把当前网页收进便签的「稍后阅读」列表，点击直接打开
- 会话快照：保存当前所有窗口的标签页（可命名，最多 10 个），新标签页左上角一键恢复或按 ▾ 选具体快照
- Dock：图标、拖动排序、右键菜单、悬停放大、磨砂玻璃
- 浏览器书签自动收录：菜单「已添加」顶部一排**分类标签**（收藏夹栏 / vpn / 工具 …），点标签切换该分类下的网站；Dock 快捷方式固定在面板底部
  - 新建/删除收藏后会自动同步（约 0.8 秒）
  - 切回浏览器窗口时也会同步
  - 菜单「已添加」旁有「同步书签」按钮可手动刷新
  - **右键任一菜单项 → 加入 Dock** 即可放到桌面栏
- 全局 Dock：任何网页都能唤出同一排快捷方式——鼠标在屏幕底部停留 0.3 秒，或按 `Alt + J`；显示 2.5 秒后自动收起，滚动/点击页面立刻隐藏
- 壁纸：静态渐变 / 图片 / 视频 / Wallpaper Engine，支持轮播、遮罩、模糊
- Wallpaper Engine：通过本机 SPBridge + WebWallGL 直接渲染 `scene` 场景、`web` 网页、`video` 视频壁纸（Scene 不需要 WE 在后台运行）
- 主题：深色 / 浅色 / 跟随时间 / 跟随系统
- 莫奈取色：从图片、视频当前帧或渐变背景提取源色，生成 Material You 深浅色板；可选标准 TonalSpot 或鲜艳 Vibrant
- 三种页面样式，设置 → 外观 → 页面样式里带预览图切换

**Windows 增强（可选）**
- 多线程下载：浏览器下载交给本地 `SPBridge`，HTTP Range 分段并发（1–64 线程），带进度/暂停/继续
- 音乐组件：屏幕左侧吸一张黑胶唱片，点开有封面、歌名、控制、进度、音量；封面主色会染到卡片
- 播放控制走 Windows 系统媒体会话（SMTC），暂停抬针、播放旋转

### 三种页面样式

| 样式 | 布局 |
| --- | --- |
| 样式一 | 中央时钟、底部 Dock、右侧便签；顶部搜索，保留壁纸氛围 |
| 样式二 | 搜索 + 快捷方式图标网格；左上角九宫格入口，隐藏时钟/Dock/便签 |
| 样式三 | Material You 仪表盘：搜索、日期/天气 chips、中央时钟、常驻播放器、Material Dock 与工具按钮 |

样式三会使用莫奈动态色；样式一/二在莫奈开启时使用同一套主色生成玻璃材质，关闭莫奈则回到各自的中性样式。

---

## 安装（3 步）

1. **解压**发布包（右键 → 全部解压，别在压缩包里直接点开）
2. 地址栏打开 **edge://extensions** → 右下角打开 **开发人员模式**
3. 点 **加载解压缩的扩展** → 选择解压出来、里面能看到 **manifest.json** 的文件夹

新开一个标签页就生效了。

> Chrome 用户把地址换成 **chrome://extensions**，步骤一样。
>
> 想省事：解压后双击 **一键安装.bat**，它会复制文件、生成桌面快捷方式，然后你只需做完上面第 2~3 步。

### 壁纸

**仓库和安装包都不带壁纸/视频**，首次打开是主题渐变，自行配置：

- 设置（右上角齿轮）→ 背景与壁纸 → 选「图片」→ 选择图片
- 或者把图片/视频直接**拖到页面上**
- 或者命名为 **bg.mp4** / **bg.jpg** 放进扩展目录

### Wallpaper Engine 壁纸

需要本机 **SPBridge** 正在运行（安装下载器时会一起注册）。

1. 设置 → 背景与壁纸 → 模式选 **WE 壁纸**
2. 下拉框会列出 Steam 创意工坊 `431960` 和 WE `projects` 里的项目
3. 选一个即可：`scene` 场景由 WebWallGL 实时渲染，`web` 网页壁纸和 `video` 视频壁纸也能直接播放

Scene 壁纸不需要 Wallpaper Engine 在后台运行；复杂场景仍受显卡和 WebGL 性能影响。

### 下载器 / 音乐组件（可选）

需要 **SPBridge.exe**（Windows 原生宿主）：

1. 双击解压目录里的 **tools\安装下载器.bat**
2. **完全关闭浏览器**（任务管理器确认没有 msedge.exe），重新打开

验证：地址栏打开 **http://127.0.0.1:6806/ping**，有 JSON 返回即正常。

- 下载器：网页下载自动进扩展面板，支持 1–64 线程分段下载
- 音乐组件：播放器（如 [SPlayer](https://github.com/imsyy/SPlayer)）放歌时，屏幕边缘出现黑胶唱片，点开有封面、控制、进度、音量

卸载注册：**tools\卸载下载器.bat**。

---

## 用法

| 操作 | 效果 |
|---|---|
| **/** 或 **空格** | 聚焦搜索框 |
| **Alt + J** | 任意网页唤出全局 Dock（底部停留 0.3 秒也会出现；点图标默认新标签打开） |
| **Alt + M** | 当前页面弹出收藏菜单（浮层，不跳转页面），Esc / 点空白关闭；点收藏默认新标签打开 |
| **1–9** | 打开对应快捷方式 |
| **Alt + R** | 把当前网页加入稍后阅读（写入新标签页便签） |
| **Ctrl + Shift + S** | 保存当前会话快照（任意页面，浏览器级快捷键） |
| **Esc** | 关闭设置 / 退出搜索框 / 关闭收藏菜单 / 收起全局 Dock |
| **↑ / ↓** | 在搜索联想里上下选择（Enter 打开选中项） |
| **!g** **!b** **!bd** **!z** **!tb** **!gh** | 临时切换搜索引擎 |
| 左上角「会话 · N」 | 一键恢复最近一次会话快照（当前窗口打开） |
| 左上角 ▾ | 选择任意一个快照恢复（带命名） |
| 右键搜索框 | 直接把剪贴板内容粘贴到光标处 |
| 搜索框右侧剪贴板按钮 | 打开最近复制列表，点一条粘贴（类似 Win+V，浏览器聚焦时捕获） |
| 点击搜索框 | 全屏虚化 + 每日一句（联网失败用本地 60 句） |
| 点击唱片 | 展开歌曲卡片；拖唱片可换位置、靠边自动吸附 |

### 搜索前缀怎么用

在搜索框里把前缀写在最前面（`!grust`、`!g rust`、`! g rust`、中文 `！grust` 都行，**只对这一次搜索生效**，不会改掉你设置里的默认引擎）：

| 写法 | 实际去搜 |
|---|---|
| `!ghelectron` / `!gh electron` | 在 GitHub 搜 electron |
| `!b 显卡驱动` | 用 Bing 搜显卡驱动 |
| `!z 耳机推荐` | 用知乎搜耳机推荐 |
| `!tb 机械键盘` | 在淘宝搜机械键盘 |
| `!bd 天气预报` | 用百度搜天气预报 |
| `!g rust 教程` | 用 Google 搜 rust 教程 |

适合“平时用 Bing，偶尔想直接去 GitHub / 淘宝搜一下”的场景：不用进设置改引擎，也不用打开对应网站再点搜索框。

## 设置项说明

设置面板里每一项下面都有一行灰色说明，这里做汇总。

### 背景与壁纸

| 项 | 作用 |
| --- | --- |
| 模式 | 渐变最省电；图片/视频更有氛围；WE 壁纸直接读 Wallpaper Engine 创意工坊 |
| WE 壁纸 | 需要 SPBridge；列出 Wallpaper Engine 的 scene/web/video 项目，带预览图，选中即实时渲染 |
| 来源 | 选本地图片/视频，或把 `bg.mp4` / `bg.jpg` 放进扩展文件夹 |
| 当前壁纸 | 显示当前壁纸；读取失败点「存储自检」 |
| 壁纸遮罩 | 黑色蒙层浓度，越高文字越清楚 |
| 壁纸模糊 | 模糊半径，越大越柔和（更耗 GPU） |
| 轮播 | 多图定时切换，间隔越短越费电 |

### 搜索与外观

| 项 | 作用 |
| --- | --- |
| 搜索引擎 | 默认引擎；输入时可用 `!` / `！` 前缀临时切换 |
| 临时切换 | `!g` 谷歌、`!b` 必应、`!bd` 百度、`!z` 知乎、`!tb` 淘宝、`!gh` GitHub |
| 剪贴板历史 | 记录最近复制的文字，搜索框右侧按钮查看（最多 20 条） |
| 垂直位置 | 搜索框放顶部，或移到页面垂直居中（居中时时钟会排在下方） |
| 历史条数 | 聚焦时最多显示几条历史，0 关闭 |
| 搜索框样式 / 边框粗细 / 字重 / 颜色 | 搜索框外观 |
| 文字颜色 / 时间颜色 / 边框颜色 | 时钟与文字的配色 |
| 主题 | 深色 / 浅色 / 跟随时间 / 跟随系统 |
| 莫奈取色 | 开关；从当前图片 / 视频帧 / 渐变取源色 |
| 莫奈风格 | 标准 TonalSpot（Android 12/13 默认）或鲜艳 Vibrant |
| 页面样式 | 样式一 / 样式二 / 样式三，带预览图点选 |
| 时钟格式 | 12 或 24 小时制 |
| 字体 / 字重 | 时钟与界面字体、数字粗细 |
| Dock 玻璃 / 玻璃强度 / 玻璃模式 | Dock 与面板的透明与毛玻璃效果 |

### 组件

| 项 | 作用 |
| --- | --- |
| 天气 | 顶部天气组件（Open-Meteo） |
| 时钟 | 中央时钟开关 |
| 便签 | 右侧便签，分「笔记 / 稍后阅读」两个标签，内容存本机 |
| 便签上沿 | 便签距页面顶部的位置 |
| 显示秒数 | 时钟是否带秒 |
| 正在播放 / 唱片尺寸 | 左下角黑胶与右下角音乐卡片 |

### Dock 与菜单

| 项 | 作用 |
| --- | --- |
| 全局 Dock | 任意网页底部停留唤出 Dock（Alt+J） |
| Dock 行为 | 图标数量、菜单按钮、底部把手 |
| 收藏菜单 | Alt+M 菜单的显示设置 |
| 布局 | 组件自由拖动与位置 |

### 交互 / 性能 / 下载接管

| 项 | 作用 |
| --- | --- |
| 搜索前缀 | 开启 `!b` `!g` 等临时切换引擎 |
| 快捷键 | 页面内快捷键总开关 |
| 后台释放视频内存 | 切走时释放视频解码内存 |
| 拦截浏览器下载 | 把下载交给本机 SPBridge |
| 当前状态 / 线程数 / 保存目录 / 下载通知 | 下载器连接与行为 |
| 接口地址 | 本机下载器地址，默认 `http://127.0.0.1:6806` |

### 快捷方式与数据

| 操作 | 作用 |
| --- | --- |
| ↑ / ↓ 或拖动图标 | 调整 Dock 顺序 |
| 图标 | 手动上传图标图片 |
| →菜单 | 把这条快捷方式加进收藏菜单 |
| 删除 | 只从 Dock 移除，不影响浏览器书签 |
| 添加 | 名称 + 网址；同一站点只保留一条 |
| 从书签栏导入 | 批量导入收藏夹，自动去重 |
| 重新抓取图标 | 重新请求所有站点图标 |
| 导出 / 导入配置 | 备份与恢复设置 |
| 恢复默认 | 清空当前设置 |
## 脚本完整流程（详细）

### 入口

设置（右上角齿轮）→ 左侧「脚本」，这一排按钮：

| 按钮 | 作用 |
|---|---|
| 新建脚本 | 打开 JSON 编辑器，手写/粘贴 |
| 示教新脚本 | 逐步点选，自动生成步骤 |
| 运行 / 管理 | 列出脚本，运行、编辑、AI 导入、同步、新建 |
| 同步脚本文件 | 重新读取扩展目录的 scripts.json |
| 导出 | 把当前全部脚本复制成 JSON |

九宫格（样式二左上角）→「脚本」也能打开运行/管理面板。

### 方式一：示教

1. 点「示教新脚本」
2. 按顺序点：
   - **打开应用**：填 `notepad.exe` 或绝对路径
   - **聚焦窗口**：填窗口标题的一部分（仅键鼠模拟需要）
   - **等待**：填毫秒
   - **点击控件**：点按钮后 5 秒内把鼠标移到目标控件上
   - **输入文字**：先拾取输入框，再填要输入的内容
3. 步骤会实时列在下面，× 可删
4. 点「复制给 AI 补全」可把草稿 + 控件树发给 AI；或点「完成」直接命名保存

### 方式二：AI 生成 / 导入

运行/管理 →「AI 导入」：

1. 「复制提示词」得到带格式说明的提示词
2. 发给 AI，得到 `[{"name":"...","steps":[...]}]`
3. 粘贴到下方文本框 →「导入」
4. 回到列表点运行

### 方式三：scripts.json（AI 文件接口）

扩展根目录 `scripts.json`：

```json
[
  {
    "id": "ai-唯一标识",
    "name": "计算器 1+2",
    "steps": [
      {"type":"app","path":"calc.exe"},
      {"type":"wait","ms":2000},
      {"type":"uia","action":"invoke","title":"计算器","name":"一","typeName":"Button"}
    ]
  }
]
```

- 新标签页加载时自动合并（约 1 秒后）
- 也可点「同步脚本文件」立即拉取
- 用户编辑过的文件脚本标记为 user，不会被覆盖
- 用户删除过的 id 会记住，不会被文件重新加回来

### 运行方式

- 运行器直接在扩展页面里执行（`chrome.tabs` + `chrome.scripting`），不依赖后台 Worker
- 按 steps 顺序执行；失败步骤记入日志，最后提示「完成 / N 处失败」
- 桌面步骤（app/uia/win/keys/click）需要 SPBridge 在运行

### 步骤类型

| type | 作用 | 示例 |
|---|---|---|
| open | 打开网址 | `{"type":"open","url":"https://www.bing.com"}` |
| wait | 等待毫秒或控件出现 | `{"type":"wait","ms":1500}` / `{"type":"wait","selector":"textarea"}` |
| type | 网页输入框填字 | `{"type":"type","selector":"#q","text":"x","submit":true}` |
| click | 网页点击 | `{"type":"click","selector":"#btn"}` |
| key | 网页按键 | `{"type":"key","selector":"body","key":"Enter"}` |
| js | 网页执行 JS | `{"type":"js","code":"document.title"}` |
| app | 启动桌面应用 | `{"type":"app","path":"calc.exe"}` |
| uia | 按控件操作（推荐） | `{"type":"uia","action":"invoke","title":"计算器","name":"一","typeName":"Button"}` |
| win | 聚焦窗口 | `{"type":"win","title":"Notepad"}` |
| keys | 向窗口发文字 | `{"type":"keys","title":"Notepad","text":"hi","enter":true}` |
| click | 桌面坐标点击 | `{"type":"click","x":100,"y":200}` |

uia 的 `action` 支持：invoke / set / get / toggle / focus / click。

### 控件怎么找

- 示教/编辑里点「拾取控件」，5 秒内把鼠标移到目标控件
- 拾取结果包含：窗口标题、进程名、exe 路径、pid、控件 name/type/id/class/rect
- 需要整棵控件树：浏览器打开 `http://127.0.0.1:6806/uia/tree?title=窗口名`
- 窗口标题：`http://127.0.0.1:6806/win/list`

### 已知限制

- UIA 控件名跟应用和系统语言有关
- 键鼠模拟会抢焦点、依赖分辨率，仅作兜底
- `js` 受目标网站 CSP 限制
- 商店/UWP 应用路径可能需要 `shell:AppsFolder\...`

## 脚本管理

设置 → 脚本 → 「新建脚本」，或用左上角九宫格 → 脚本。步骤用 JSON 写：

```json
[
  {"type":"open","url":"https://chatgpt.com"},
  {"type":"wait","selector":"textarea","timeout":15000},
  {"type":"type","selector":"textarea","text":"帮我写一份周报","submit":true}
]
```

支持步骤：

| type | 作用 |
| --- | --- |
| open | 打开网址（默认新标签） |
| wait | 等 `ms` 毫秒，或等 `selector` 出现 |
| type | 往 `selector` 填 `text`；`submit:true` 会回车发送 |
| click | 点击 `selector` |
| key | 向 `selector` 发按键（默认 Enter） |
| js | 在页面里执行一段 JS（受目标网站 CSP 限制） |
| app | 启动桌面应用：`{"type":"app","path":"calc.exe"}`，可加 `args` / `dir`；需要 SPBridge 在运行 |
| win | 聚焦窗口：`{"type":"win","title":"计算器"}` |
| keys | 向窗口发送文字：`{"type":"keys","title":"计算器","text":"1+1","enter":true}` |
| click | 点击：`{"type":"click","x":100,"y":200}`，或 `title` + `rx`/`ry` 相对窗口 |
| uia | UI Automation 按控件操作：`{"type":"uia","action":"invoke","title":"计算器","name":"一","typeName":"Button"}`；不抢焦点、不依赖分辨率 |

保存后点「运行」即可一键执行；九宫格 → 脚本也能直接运行。用户或 AI 都可以直接写这段 JSON 添加脚本。

### 启动桌面应用

脚本里用 `app` 步骤，需要本机 **SPBridge** 在运行（安装下载器后自动启动）：

```json
{"type":"app","path":"calc.exe"}
{"type":"app","path":"C:\\Program Files\\Tencent\\WeChat\\WeChat.exe"}
```

SPBridge 的 `/launch` 只接受 `Origin: chrome-extension://` 的调用，普通网页无法调用。

### 示教 → AI 补全 → 导入

示教器负责把「打开哪个应用、点哪个控件」录成草稿；AI 负责补提示词、等待、判断等细节：

1. 示教器加几步 → 点「复制给 AI 补全」（会带格式说明和你的目标）
2. 把内容发给 AI，AI 返回完整 JSON
3. 脚本管理器 →「AI 导入」→ 粘贴 → 导入

编辑已有脚本时，也有同样的「复制给 AI 补全」按钮。

### 最省事：让 AI 写

脚本管理器 → 「AI 导入」：

1. 点「复制提示词」，把说明和需求发给 AI
2. 把 AI 返回的 JSON 粘到下面，点「导入」

也可以直接把想要的操作告诉我（比如「打开微信给文件传输助手发一句话」），我写进 `scripts.json`，你同步即可。

### 示教（逐步教它做）

设置 → 脚本 → 示教新脚本：

1. 点「打开应用」填表达式（如 notepad.exe）
2. 点「点击控件」→ 5 秒内把鼠标移到目标按钮
3. 点「输入文字」→ 拾取输入框 → 填要输入的内容
4. 需要时加「等待」「聚焦窗口」
5. 「完成」命名保存，生成完整步骤

步骤会实时列出来，可单条删除；适合不知道怎么手写 JSON 的场景。

### 怎么快速写精细脚本

1. 设置 → 脚本 → 新建脚本
2. 点「拾取控件」→ 5 秒内把鼠标移到目标按钮/输入框上
   → 自动插入一条 `uia` 步骤（按钮默认 invoke，输入框默认 set）
3. 用「+ 打开网页 / + 等待 / + 聚焦窗口」补前置步骤
4. 保存 → 运行

也可以用 SPBridge 的 `/uia/tree?title=窗口名` 导出控件名，再让 AI 写步骤。

### UI Automation（推荐）

优先用 `uia` 按控件名操作，不抢焦点、不受窗口位置影响：

```json
[
  {"type":"app","path":"calc.exe"},
  {"type":"wait","ms":2200},
  {"type":"uia","action":"invoke","title":"计算器","name":"一","typeName":"Button"},
  {"type":"uia","action":"invoke","title":"计算器","name":"加","typeName":"Button"},
  {"type":"uia","action":"invoke","title":"计算器","name":"二","typeName":"Button"},
  {"type":"uia","action":"invoke","title":"计算器","name":"等于","typeName":"Button"},
  {"type":"uia","action":"get","title":"计算器","id":"CalculatorResults","typeName":"Text"}
]
```

支持 action：`invoke` / `set` / `get` / `toggle` / `focus` / `click`。

控件名因应用和系统语言而异，可用 SPBridge 的 `/uia/tree?title=窗口名` 查看。

### 桌面自动化（键鼠兜底）

需要 SPBridge 在运行。先聚焦窗口再发按键：

```json
[
  {"type":"app","path":"calc.exe"},
  {"type":"wait","ms":1800},
  {"type":"win","title":"计算器"},
  {"type":"keys","title":"计算器","text":"1+1","enter":true}
]
```

- `win` / `click` 用窗口标题模糊匹配（不区分大小写）
- 找不到窗口时 `keys` 会直接报错，**不会**把按键发到别的窗口
- `click` 支持屏幕坐标 `x/y`，或相对窗口的 `rx/ry`
- 键鼠模拟依赖焦点和分辨率，界面一变可能失效

### AI 接入（脚本接口）

AI 直接写扩展根目录的 [scripts.json](scripts.json)：

```json
[
  {
    "id": "ai-唯一标识",
    "name": "打开必应搜索",
    "steps": [
      {"type":"open","url":"https://www.bing.com"},
      {"type":"wait","selector":"#sb_form_q","timeout":15000},
      {"type":"type","selector":"#sb_form_q","text":"DeepSeek","submit":true}
    ]
  }
]
```

- 新标签页加载时自动合并；也可点 设置 → 脚本 → 同步脚本文件
- 用户手动编辑过的脚本会标记为 user，不会被文件覆盖
- 用户删除过的 id 会记录，不会再次被同步回来
- 设置里的「导出」会把当前全部脚本复制成 JSON，可直接交给 AI 参考格式

### 样式二里添加图标

样式二网格末尾有一个虚线「+ 添加」瓦片：

- 点它 → 直接打开 设置 → 快捷方式与数据，在列表里新增/编辑
- 也可以从收藏菜单右键任一网站 → 加入 Dock，两种样式共用同一份快捷方式
- 图标缩小到 58px，一页 6×3 共 17 个 + 添加位，超过自动分页

### 会话快照

| 操作 | 作用 |
| --- | --- |
| 保存当前会话 | 弹窗命名后保存当前所有窗口的标签页（最多 10 个快照） |
| 恢复 | 在当前窗口恢复：当前标签跳到第一个网址，其余开成同窗口的后台标签 |
| ▾ 下拉 | 左上角「恢复会话」旁，选择任意一个快照恢复 |
| 重命名 | 在设置列表里点「重命名」改快照名称 |
| 删除 | 移除该快照（下拉里点 × 也可以） |
| 主题 | 按钮/下拉跟随深浅色，亮壁纸下自动切浅色玻璃 |

### 快捷键

设置 → 快捷键里列出全部按键：浏览器级（`Alt+M` / `Alt+J` / `Ctrl+Shift+S` / `Alt+R`）可点「修改」跳转 Edge 快捷键页；页面内（`/`、`1–9`、`Esc`、`↑/↓`、`Enter`、`!前缀`）固定，可在「交互」整体开关。

---

## 最近更新

完整记录见 [CHANGELOG.md](CHANGELOG.md)。

| 版本 | 内容 |
|---|---|
| 2.43.112 | UI 令牌收尾：联想、启动器、快捷弹窗、应用菜单内部、剪贴板内部、便签、播放器卡片全部接入令牌 |
| 2.43.111 | UI 令牌第四阶段：右键/更多/会话/应用菜单与剪贴板面板接入间距/圆角令牌 |
| 2.43.110 | 播放器展开/收起动效重做：回弹曲线、内容分层错峰进入、修复收起被覆盖的 transition |
| 2.43.109 | UI 令牌第三阶段：设置面板字号/间距/圆角接入令牌 |
| 2.43.108 | 修复便签文字对比度：text-fill 跟随 color、深色玻璃透光下提亮、样式三选中标签改 on-container |
| 2.43.107 | 修复浅色会话数字白字；`ui-glass.css` 缓存参数纳入 preflight |
| 2.43.106 | 会话数字徽标改用 primary-container 配色，三样式 × 深浅 × Monet 实测 7.25+ |
| 2.43.104 | 设置面板对比度实测与页脚修复 |
| 2.43.103 | 修复深色选中标签 hover 变“深底深字” |
| 2.43.101 | 样式三选中态按钮改用 on-primary 文字色 |
| 2.43.100 | 全组件对比度审计脚本；天气小字对比 4.21 → 5.4 |
| 2.43.99 | 对比度改为换壁纸/深浅时刷新；WE 抓帧黑帧校验 |
| 2.43.98 | WE 壁纸对比度采样：亮壁纸下 bg-light 时钟/日期/天气切深色 |
| 2.43.97 | 文字层级令牌：日期/天气/便签改为主/次/弱三档 |
| 2.43.94–96 | UI 令牌：字号/间距/圆角/阴影变量与主界面映射 |
| 2.43.66–93 | 模块化拆分（22 个注册模块）、样式按一/二/三分层、启动与入场动效修复 |
| 2.43.77 | 发布 v2.43.77（build 889） |
| 2.43.67 | 模块化阶段性发布 v2.43.67（build 879） |
| 2.41.x | WE 壁纸选择器预览、SPBridge 桥接 |

---

## 常见问题

**壁纸变成渐变 / 刷新没了？** 设置 → 背景与壁纸 → 点「存储自检」，把提示内容提 issue。

**切窗时壁纸闪一下？** 现已改为 #stage 背景绘制，旧版才有这个问题。

**音乐组件不显示？** 先确认 **127.0.0.1:6806/ping** 通，且播放器走系统媒体会话（Windows 音量浮窗能看到曲目）。

**下载慢 / 线程不生效？** 服务器需支持 Range；走代理时线程太多反而更慢，建议 16–32。

**更新后？** 扩展管理页点卡片上的「重新加载」。

**Chrome 全局 Dock 跑到左上 / 没有胶囊背景？** 2.40.6 起 Dock 关键定位/背景直接内联到元素，并同时使用构造样式表 + top-layer dialog；2.40.4 同步修复 Alt+M 收藏菜单。到扩展管理页重新加载后生效。SPBridge 与全局 Dock 无关。

**启动时白屏一下？** 浏览器在新标签页提交前会先画一张空白页，扩展页面无法覆盖这段；项目已移除启动遮罩和启动色缓存，页面会直接渲染。不同 Edge 版本白帧长度不同，目前没有可靠的页面内方案。

---

## 引用与致谢

| 资源 | 用途 | 说明 |
|---|---|---|
| [Material Color Utilities](https://github.com/material-foundation/material-color-utilities) | 莫奈 / Material You 取色 | Apache-2.0，0.4.0，见 `vendor/README.md` |
| [WebWallGL](https://github.com/oneincase/webwallgl) | Wallpaper Engine scene/web 浏览器渲染 | MIT，3.1.1，见 `vendor/WEBWALLGL-LICENSE` |
| [dsh-wallpaper-engine](https://github.com/elysia395/dsh-wallpaper-engine) | WE 场景/媒体桥接参考 | MIT |
| [Open-Meteo](https://open-meteo.com/) | 天气 / 城市搜索 | 免费、无需 Key |
| [今日诗词](https://www.jinrishici.com/) | 每日一句 | v1.jinrishici.com |
| Bing / 百度搜索建议 | 搜索联想 | 对应官方接口 |
| [favicon.cccyun.cc](https://favicon.cccyun.cc/) | 站点图标抓取 | 图标版权归各站点 |
| [SPlayer](https://github.com/imsyy/SPlayer) | 测试用播放器 | 无代码依赖，任何支持系统媒体会话的播放器都行 |
| PCL2 | 命名与分段下载思路参考 | 无代码关联 |
| aria2 | 可选下载后端 | 默认用内置 SPBridge |

- 代码为原创，[MIT](LICENSE) 许可；第三方接口各有条款，商业使用请自行确认
- README 截图里的壁纸、插画、封面是**本地个人素材，不在仓库内**，版权归原作者

---

## 开发者

### 技术栈

- 原生 HTML / CSS / JavaScript，无构建步骤；Manifest V3，未打包加载。
- 页面逻辑已模块化：`app.js` 约 2350 行、`extra.js` 约 1115 行，另有 22 个注册模块与 3 个自执行模块（`modules/`）。
- 样式按样式一/二/三分层，`motion.css` 最后加载；UI 令牌定义在 `index.html` 的 `:root`。
- 本机能力由 `tools/SPBridge`（C# / .NET 8）提供，扩展与本机只通过 `127.0.0.1:6806` 和原生消息通信。

### 目录结构

```text
index.html            DOM、内联基础样式、脚本入口与 build 号、UI 令牌 :root
app.js / extra.js     页面编排与扩展层（保留兼容导出，逐步下沉到 modules/）
modules/              注册模块：registry/core/clock/theme/search/wallpaper/we/settings…
styles/               style1.css、style2.css、style3/ 三样式专属规则
ui-*.css              历史样式层（ui-final 不是最后加载）
boot*.js              首帧模式/主题/玻璃参数预置
motion.css            交互与入场动效（最后加载）
debug/                CDP 冒烟、探针、打包脚本（不进入发布 zip）
tools/preflight.js    发布门禁：语法、版本、资源 query、临时诊断
tools/SPBridge/       本机宿主源码
docs/                 架构、AI 开发、调试、扩展、动效、状态文档
```

### 模块协议

```js
SPModules.register("example", {
  meta: { label: "示例" },
  init: function (ctx) {
    var S = ctx.S;                    // 只用 ctx 注入的依赖
    function run() { /* ... */ }
    return { run: run, debug: function () { return { ok: true }; } };
  },
  debug: function () { return this.api ? this.api.debug() : null; }
});
```

- 每个模块只做两件事：注册 `{ init(ctx) }`；由 `init` 返回对外 API。
- 模块内部不直接访问 `app.js` / `extra.js` 的闭包变量。
- 文件头注释写清：职责、依赖的 `ctx`、对外 API、调用方、调试入口。
- 完整模块表与加载顺序见 [modules/README.md](modules/README.md)；新增样式/组件见 [docs/EXTENDING.md](docs/EXTENDING.md)。

### 样式与令牌

- 样式一：`html:not(.ui-test)` 且 body 无 `mode-simple`。
- 样式二：`body.mode-simple`。
- 样式三：`html.ui-test`（Material You 独立圆角/间距设计）。
- 共用基座在 `ui-glass.css` / `ui-final.css`；专属规则放 `styles/style1.css`、`styles/style2.css`、`styles/style3/`。
- UI 令牌：`--sp-fs-*`、`--sp-space-*`、`--sp-r-*`、`--sp-shadow-*`、`--sp-text-*`，新组件优先使用令牌，避免硬编码。
- 注意：`ui-final.css` 不是最后加载；实时模糊层（`html body:not(.glass-flat)`）会给玻璃文字设白色 `-webkit-text-fill-color`，只改 `color` 不生效，需同时设 `-webkit-text-fill-color: currentColor`。

### 调试与回归

```bash
# 独立调试 Edge（端口 9334）
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank

node debug/smoke-full2.js          # 全量回归（模块、时钟、主题、搜索、壁纸、设置 11 页…）
node tools/preflight.js            # 发布门禁
```

页内入口：`__spDebug()`、`__spDebug().moduleDebug`、`SPModules.list()`、`__spWeDebug()`。详见 [docs/DEBUG.md](docs/DEBUG.md) 与 [debug/README.md](debug/README.md)。

### 发布

```bash
node tools/preflight.js
powershell -NoProfile -ExecutionPolicy Bypass -File debug/pack.ps1 -Version 2.43.112
# 检查 C:\tmp\sp-check-<版本>：manifest、build、?v=、node --check、无临时诊断
git add <明确文件> && git commit -m "release: vX.Y.Z (build N)"
git push origin main
git tag vX.Y.Z && git push origin vX.Y.Z
gh release create vX.Y.Z <zip> <SPBridge.exe> --title "vX.Y.Z · build N" --notes-file release.md
```

发布前必须同步 `manifest.json` 的 `version`、`index.html` 的 `build N` 与全部资源 `?v=N`；`HANDOVER.md` 不进入发布 zip。

### 宿主构建

```bash
cd tools/SPBridge
dotnet publish -c Release -r win-x64 --self-contained false -p:PublishSingleFile=true -o ../../pcl
```

宿主本地接口（仅 127.0.0.1:6806）：`/ping` `/status` `/add` `/pause|resume|remove` `/nowplaying` `/media` `/cover` `/volume`。

### 文档地图

| 文档 | 内容 |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 总体架构、启动链、状态存储、样式体系、接口、发布 |
| [docs/AI-DEV.md](docs/AI-DEV.md) | 面向 AI 的定位、修改、验证流程与常见坑 |
| [docs/EXTENDING.md](docs/EXTENDING.md) | 给样式加组件、新增样式、调试步骤 |
| [docs/MOTION.md](docs/MOTION.md) | 动效规范与曲线 |
| [docs/DEBUG.md](docs/DEBUG.md) | 调试命令速查 |
| [docs/STATUS.md](docs/STATUS.md) | 当前版本、已完成、待办 |
| [debug/README.md](debug/README.md) | 回归/探针脚本清单 |
| [CHANGELOG.md](CHANGELOG.md) | 版本变更记录 |

---

[MIT](LICENSE)
