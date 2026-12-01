# StartPage 扩展架构与接口

> 版本：2.41.16 / build 629  
> 适用范围：Windows Edge / Chrome 的新标签页扩展 + 本机 SPBridge + Wallpaper Engine 渲染

---

## 1. 总体结构

 ```mermaid
flowchart TB
  subgraph Page[新标签页 index.html]
    BOOT[boot.js<br/>启动帧/Monet缓存]
    APP[app.js<br/>状态/背景/主题/Dock/设置]
    EXTRA[extra.js<br/>设置控件/播放器/WE/会话]
    CSS[ui-*.css<br/>基础/M3/玻璃/Monet]
  end

  subgraph BG[扩展后台]
    BACKGROUND[background.js<br/>原生宿主/下载/通知]
    MENU[menu.js<br/>Alt+M 菜单]
    DOCKJS[dock.js<br/>全站 Dock 内容脚本]
  end

  subgraph Host[本机]
    SPBRIDGE[SPBridge.exe<br/>HTTP 127.0.0.1:6806<br/>原生消息 stdio]
    WE[Wallpaper Engine<br/>创意工坊 431960]
  end

  APP <--> EXTRA
  APP --> CSS
  APP -->|chrome.runtime| BACKGROUND
  EXTRA -->|fetch| SPBRIDGE
  SPBRIDGE --> WE
  BACKGROUND -->|connectNative| SPBRIDGE
  DOCKJS -->|chrome.storage| BACKGROUND
 ```

---

## 2. 文件职责

| 文件 | 职责 |
|---|---|
| `index.html` | 新标签页 DOM、样式入口、脚本入口、设置面板骨架 |
| `boot.js` | 首屏最早执行：Monet 缓存、WE 启动帧、减少白/黑闪 |
| `app.js` | 主状态、配置、背景、主题/Monet、时钟、搜索、Dock、设置面板、会话/脚本章节 |
| `extra.js` | 设置里的扩展控件、播放器、天气、便签、WE 壁纸、缓存、逐帧、属性面板 |
| `background.js` | Service Worker：原生宿主连接、下载进度、通知、剪贴板/会话转发 |
| `dock.js` | 全站悬浮 Dock 内容脚本（Shadow DOM + dialog top-layer） |
| `menu.js` | 全站 Alt+M 收藏菜单 |
| `ui-final.css` | 最终覆盖层：设置、Dock、WE 面板/选择器、启动帧 |
| `ui-m3.css` | Material 3 基础组件 |
| `ui-glass.css` | 玻璃/模糊效果 |
| `ui-monet.css` | Monet 变量映射 |
| `ui-dark.css` | 深色主题兜底 |
| `ui-contrast.css` | 对比度/可读性修正 |
| `vendor/webwallgl.global.min.js` | WebWallGL 3.1.1（MIT） |
| `host/SPBridge.exe` | 本机宿主（构建产物，不入库） |
| `tools/SPBridge/` | C# 宿主源码 |
| `tools/install-host.ps1` | 注册原生宿主、写 bridge.json |
| `tools/install-watch.ps1` | 登录守护 |

---

## 3. 启动流程

 ```mermaid
sequenceDiagram
  participant B as 浏览器
  participant Boot as boot.js
  participant App as app.js
  participant Extra as extra.js
  participant Bridge as SPBridge

  B->>Boot: 解析 head
  Boot->>Boot: 读 sp.monet 缓存变量
  Boot->>Boot: 读 startpage.v2 + sp.we.bootFrame*
  Boot-->>B: 设置 html 启动帧/主题
  B->>App: 执行 app.js
  App->>App: 读 startpage.v2，render()
  App->>Extra: 执行 extra.js
  Extra->>Bridge: GET /we/list（若 bgMode=we）
  Extra->>Bridge: GET /we/wprops（导入 WE 已保存属性）
  Extra->>Bridge: GET /we/site/... （scene.pkg）
  Extra->>Extra: WebWallGL.mount()
 ```

### 3.1 首屏不闪的关键

1. `boot.js` 在 `<head>` 执行。
2. 只有 `bgMode === "we"` 且启动帧的 `weId + 属性快照` 与当前一致才使用。
3. `html.sp-boot-we::before` 固定在 `z-index:-1`，`body` 透明，避免灰色遮罩。
4. WE 场景 canvas 在 `onReady` 前保持 `opacity:0`；首帧缓存/启动帧垫底。
5. 抓帧在场景稳定后执行，避免把作者提示框/启动动画写进缓存。

---

## 4. 状态与存储

### 4.1 主配置

`localStorage["startpage.v2"]`，由 `app.js` 的 `DEF` 定义默认值：

 ```js
{
  engine: "bing", monet: true, monetVariant: "tonal",
  bgMode: "video",          // grad | image | video | we
  weId: "", weProps: {}, weAutoBigIds: [],
  img: "", theme: "auto", mode: "standard",
  dockAlpha: 40, font: "system", clockWeight: 400,
  historyLimit: 12, fgSearch: "", fgClock: "", fgBorder: "",
  history: [], scripts: [], shortcuts: [...]
}
 ```

### 4.2 WE 相关存储

| 存储 | 内容 |
|---|---|
| `localStorage["sp.we.bootFrame"]` | 最近一次干净首帧 dataURL |
| `sp.we.bootFrameId` | 该帧对应 `weId` |
| `sp.we.bootFrameProps` | 该帧对应属性快照 JSON |
| IndexedDB `spWeFrames` / `frames` | 首帧缓存：key = `weId:size:propsHash` |
| Cache API `sp-we-pkg-v1` | `scene.pkg` 持久字节缓存（跨页面刷新） |
| `S.weAutoBigIds` | 已同意自动加载的大场景 ID 列表 |

### 4.3 其他

| 存储 | 内容 |
|---|---|
| `localStorage["sp.monet"]` | `{vars}` Monet CSS 变量缓存 |
| `chrome.storage.local.spDock` | 全站 Dock 配置 |
| `chrome.storage.local.spClipHist` | 剪贴板历史 |
| `chrome.storage.local.spDownloader` | 下载器状态 |
| `chrome.storage.local.spSessions` | 会话快照 |
| `chrome.storage.local.spReadLater` | 稍后阅读 |
| `chrome.storage.local.spUi` | UI 亮暗提示 |

---

## 5. 前端模块接口

### 5.1 `window.__sp`

页面内唯一主接口：

 ```js
__sp.S                    // 当前配置对象（getter）
__sp.save()               // 保存配置
__sp.render()             // 全量重绘
__sp.paintDock()
__sp.paintClock()
__sp.applyTheme()
__sp.applyBackground()
__sp.applyColors()
__sp.toast(msg)
__sp.openPanel()
__sp.setImageFile(file)
__sp.setVideoFile(file)
__sp.setClipWatch(on)
__sp.idbGet / idbPut / idbDel
__sp.DEF
 ```

### 5.2 `window.__spSettings`

供后续模块打开设置，不直接操作 DOM：

 ```js
__spSettings.open()
__spSettings.close()
__spSettings.rebuild()   // 强制重建（快捷方式变化时）
__spSettings.isOpen()
 ```

### 5.3 `window.__spWE`

WE 模块边界：

 ```js
__spWE.mount(id?)        // 挂载指定/当前壁纸
__spWE.unmount()         // 销毁并释放画布
__spWE.reload()          // 重新读 /we/list
__spWE.step(n)           // 逐帧：pause + step(n, 60)
__spWE.props()           // 当前生效属性
__spWE.debug()           // 调试状态（实例/统计/缓存键）
 ```

---

## 6. 背景系统

### 6.1 模式

| 模式 | DOM | 说明 |
|---|---|---|
| `grad` | `#fx` | 动态渐变 |
| `image` | `#bgimg` | 图片/轮播 |
| `video` | `#bgvideo` | 视频，静音自动播放 |
| `we` | `#weStage` | WebWallGL 实时渲染 |

切换入口：`app.js` 的 `switchBg()` → `applyBackground()`。

### 6.2 WE 挂载生命周期

 ```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Listed: /we/list
  Listed --> Loading: mount(weId)
  Loading --> Ready: mount() resolve / onReady
  Loading --> Timeout: 8s 看门狗
  Ready --> Loading: 切换壁纸
  Ready --> Idle: 非 WE 模式
  Timeout --> Listed: 保留缓存帧
 ```

不变量：

1. 同一 `weId` 同时只允许一个挂载任务。
2. 已挂载同 `weId` 直接返回，不重复创建。
3. 切换壁纸才 `destroy` 旧实例。
4. 超过 40MB 默认不自动解析；首次点「加载动态」后写入 `weAutoBigIds`，后续自动。
5. 首帧抓取必须等作者提示框/启动动画结束；目前延迟 6 秒。
6. 设置变化只 `setProperties`，不重新拉 pkg。

---

## 7. WE 属性与缓存

### 7.1 属性来源

1. `project.json.general.properties`：作者默认值
2. WE 客户端 `config.json → wproperties`：用户已保存值（`/we/wprops` 导入，扩展内修改优先）
3. `S.weProps[weId]`：扩展内覆盖值

### 7.2 控件类型

| 类型 | 控件 |
|---|---|
| `bool` | 滑动开关 |
| `slider` | range + 数值 |
| `color` | color picker，WE `"r g b"` ↔ hex |
| `combo` | select |
| `textinput` / `text` | input / textarea |
| `group` | 分组标题 |

声明、赞助、链接、HTML 图片属性由 `weInfoOnly()` 过滤。

### 7.3 缓存键

 ```text
weId : fileSize : hash(排序后的 weProps)
```

用途：

- 设置变化 → 新键，不命中旧帧
- 旧帧保留，不删除，避免退回 preview
- 启动帧额外校验 `weId + 属性快照`

### 7.4 抓帧

使用 WebWallGL：

 ```js
await inst.capture({ type: "image/jpeg", quality: 0.82 })
```

不用 `canvas.toDataURL()`，避免主线程同步读回和 `preserveDrawingBuffer`。

---

## 8. SPBridge 宿主

### 8.1 标识

| 项 | 值 |
|---|---|
| 可执行文件 | `host/SPBridge.exe` |
| 原生消息 ID | `com.spbridge.bridge` |
| 旧 ID 回退 | `com.pclbridge.bridge` |
| HTTP | `http://127.0.0.1:6806` |
| 默认目录 | `%USERPROFILE%\Downloads\PCL扩展下载` |

### 8.2 HTTP 接口

| 方法/路径 | 说明 |
|---|---|
| `GET /ping` | 名称/版本/线程/管理员状态 |
| `GET /status` | 下载任务 |
| `POST /add` | 新建下载 |
| `POST /launch` | 启动应用 |
| `/win/list` `/win/focus` `/win/rect` | 窗口 |
| `/clipboard` `/clipboard/history` | 剪贴板 |
| `/keys` `/type` `/click` `/cursor` | 输入 |
| `/uia/tree` `/uia/act` `/uia/pick` | UIA |
| `/nowplaying` `/cover` `/volume` `/media` | SMTC/媒体 |
| `GET /we/list` | WE 项目列表 |
| `GET /we/cover?id=<hex>` | 项目预览图 |
| `GET /we/site/<hex>/<rel>` | WE 资源（Range/CORS） |
| `GET /we/wprops?id=<hex>` | WE 客户端属性值 |

### 8.3 WE 安全围栏

- 只允许 `chrome-extension://` / `edge-extension://` / `null` Origin
- `id` 是项目绝对路径的 UTF-8 hex
- `/we/site` 解析后必须仍在项目目录内
- scene 文件不启用 HTTP 缓存，避免脏读

---

## 9. 后台与内容脚本

### 9.1 `background.js`

- 连接 `com.spbridge.bridge`，失败回退旧 ID
- 维护下载任务/进度通知
- 转发剪贴板、会话、稍后阅读
- `chrome.runtime.onMessage` 类型：`sp-open-menu`、`sp-toggle-dock` 等

### 9.2 `dock.js`

- `<all_urls>` 注入
- 宿主 `<dialog>` + 子容器 Shadow DOM
- 关键 CSS 用 `CSSStyleSheet` 内嵌，避免页面 CSP 拦截
- 图标异步加载，后续可做 favicon 缓存/固定槽位优化

### 9.3 `menu.js`

- Alt+M 收藏菜单
- 同样使用 dialog + Shadow DOM + 内嵌 CSS

---

## 10. 新功能接入规范

### 10.1 新增设置项

1. 在 `index.html` 设置面板加 DOM。
2. 在 `app.js DEF` / `extra.js D` 加默认值。
3. 在 `apply*` 函数中读取状态，不要直接改全局。
4. 需要重绘时调 `__sp.save()` + 对应 `paint/apply`，不要全量 `render()`。

### 10.2 新增 WE 控件类型

在 `buildWeProps()` 增加 `type` 分支，值写入 `state[key]` 后调用：

 ```js
SP.save();
weApplyProps(true);
```

### 10.3 新增 SPBridge 路由

1. C# 增加 `Handle` 分支或 `/we/` 分支。
2. 加 CORS：`Cors(ctx)`。
3. 在扩展里统一通过 `weBase()` 拼接。
4. 路径参数必须做白名单/目录围栏。

### 10.4 新增背景源

实现：

 ```js
{
  async project(),
  async scenePkg(signal),
  key
}
```

再在 `__spMountWe` 的 source 选择处接入。

---

## 11. 性能规则

必须遵守：

1. 不在 200ms 循环里读 WebGL canvas。
2. 不用 `canvas.toDataURL()` 做缓存；用实例 `capture()`。
3. 同一 `weId` 不重复 mount。
4. 设置面板只构建一次；快捷方式变化才 `openPanel(true)`。
5. 长任务不放在首屏同步路径。
6. 大场景不自动解析；用户授权一次后记录 ID。
7. 首帧缓存/启动帧必须带状态键，避免串画面。
8. 切离 WE 时保留 pkg 缓存（`releasePkgCache:false`）。

---

## 12. 当前已知限制 / 路线

- WebWallGL 首次解析 100MB+ scene.pkg 仍会占主线程；彻底解决需要宿主端预解包或独立渲染进程。
- 音频可视化（SoundBar/Media Info/Music）需要先接 WebAudio/SMTC。
- 全站 Dock 图标仍异步加载，存在布局跳变，建议 favicon 本地缓存 + 固定槽位。
- WE 选择器已支持缩略图/搜索/主题，但 50+ 项目时可加虚拟列表。

---

## 13. 发布

1. 更新 `manifest.json` 版本与 `index.html` 的 `?v=` / build。
2. 更新 `CHANGELOG.md`。
3. 重新加载扩展，Ctrl+R 验证。
4. 打包 `StartPage-<ver>.zip`（含 host/SPBridge.exe、vendor）。
5. GitHub Release。
