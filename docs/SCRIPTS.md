# 脚本与自动化

> 返回 [README](../README.md)。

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

AI 直接写扩展根目录的 [scripts.json](../scripts.json)：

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
