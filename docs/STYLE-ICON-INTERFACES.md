# 样式与图标接口清单

> 版本：2.41.44 / build 657  
> 目标：样式、按钮、Dock 图标、尺寸变量的唯一入口都集中在 `ui-registry.js` 与本文档。

---

## 1. 总入口

文件：

```text
ui-registry.js
```

加载顺序：

```text
boot.js → ui-registry.js → app.js → extra.js
```

全局对象：

```js
SP_MODES     // 页面样式注册表
SP_ICONS     // 图标/按钮/DOM 选择器注册表
__spStyles   // SP_MODES 别名
__spIcons    // SP_ICONS 别名
```

以后新增样式或图标，**先改注册表，再改 CSS / 逻辑**。

---

## 2. 页面样式

| 样式 | id | 模式卡片 | body 类 | html 类 | Dock 尺寸设置 | Dock CSS 变量 |
|---|---|---|---|---|---|---|
| 样式一 | `style1` | `#mode1` | 无 | 无 | `dockSize` | `--dock-icon-size` |
| 样式二 | `style2` | `#mode2` | `mode-simple` | 无 | `dockSize` | `--dock-icon-size` |
| 样式三 | `style3` | `#mode3` | 无 | `ui-test` | `dockSize3` | `--dock-icon-size-3` |

### 2.1 样式注册结构

```js
{
  id: "style3",
  label: "样式三",
  card: "mode3",
  bodyClass: "mode-simple",
  bodyOn: false,
  htmlClass: "ui-test",
  htmlOn: true,
  dockSizeKey: "dockSize3",
  dockVar: "--dock-icon-size-3"
}
```

### 2.2 样式相关函数

| 函数 | 作用 |
|---|---|
| `switchMode(id, el)` | 圆形揭示切换样式 |
| `applyMode()` | 根据注册表切换 body/html 类 |
| `paintStyleCards()` | 高亮当前模式卡片 |
| `isStyle2()` | 兼容旧判断 |
| `paintStyleCards` | 由 `SP_MODES` 遍历 |

### 2.3 新增样式步骤

1. 在 `ui-registry.js` 的 `MODES` 增加一项。
2. `index.html` 增加模式卡片按钮，id 与注册表 `card` 一致。
3. 写对应 CSS：
   - `html.ui-test` 或 `body.mode-simple`
   - 或新增自己的 root 类。
4. 如需要独立 Dock 尺寸：
   - 增加设置键，例如 `dockSize4`
   - `applyDock()` 写对应 CSS 变量
   - 在 `SP_ICONS.dock` 登记选择器。

---

## 3. 顶部与搜索图标

注册表：

```js
SP_ICONS.top = [
  { id: "scriptBtn", label: "脚本", selector: "#scriptBtn" },
  { id: "themeBtn",  label: "主题", selector: "#themeBtn" },
  { id: "gear",      label: "设置", selector: "#gear" }
];

SP_ICONS.search = [
  { id: "engBtn",  label: "搜索引擎", selector: "#engBtn" },
  { id: "clipBtn", label: "剪贴板", selector: "#clipBtn" }
];
```

### 3.1 顶部按钮

| id | 图标含义 | 点击行为 | 相关 CSS |
|---|---|---|---|
| `scriptBtn` | 脚本管理器 | `openScriptManager()` | `.gear`、`.gear svg` |
| `themeBtn` | 主题切换 | 循环深/浅/自动 | `.gear` |
| `gear` | 设置 | 打开/关闭设置 | `.gear` |

尺寸：

- 按钮 40×40
- SVG 20×20
- 位置：右上角 24 / 74 / 124px

### 3.2 搜索区域

| id | 图标含义 | 点击行为 |
|---|---|---|
| `engBtn` | 当前搜索引擎 | Bing / Baidu 切换 |
| `clipBtn` | 剪贴板历史 | 打开剪贴板面板 |

搜索表单：`form#sf`；输入：`#q`。

---

## 4. Dock 图标

### 4.1 数据结构

`S.shortcuts` 每项：

```js
{
  name: "哔哩哔哩",       // 显示名 / 首字母 fallback
  url: "https://www.bilibili.com",
  icon: "data:image/png;base64,...", // 可选，自定义或缓存图标
  custom: true,            // 用户手动选择过图标
  norm: true,              // 已经过 composeTile 归一化
  iconV: 2,                // 图标缓存版本
  iconTryAt: 0             // 上次抓取时间
}
```

### 4.2 DOM 结构

```html
<a class="tile" href="...">
  <div class="icon"><img /></div>
  <span>名称</span>
</a>
<div class="morebtn"></div>
<div class="addbtn"></div>
```

### 4.3 选择器与尺寸变量

```js
SP_ICONS.dock = {
  tile: ".dock .tile",
  icon: ".dock .tile .icon",
  more: ".dock .morebtn",
  add: ".dock .addbtn",
  sizeVar1: "--dock-icon-size",
  sizeVar3: "--dock-icon-size-3",
  gapVar1: "--dock-gap",
  gapVar3: "--dock-gap-3",
  sizeSetting1: "dockSize",
  sizeSetting3: "dockSize3"
}
```

### 4.4 生成流程

```text
paintDock()
  → makeIcon(shortcut)
      → 有 s.icon：直接 img
      → 无 s.icon：首字母色块 + 异步 fetchIconFor()
          → extIcon() / resolveIconOnce()
          → 成功后 composeTile() 归一化
          → save() + paintDock()
```

### 4.5 图标函数

| 函数 | 作用 |
|---|---|
| `paintDock()` | 根据 `S.shortcuts` 重建 Dock |
| `makeIcon(s)` | 生成单个图标 DOM |
| `fetchIconFor(s)` | 抓取并写入 `s.icon` |
| `iconFor(url)` | 查找已有图标 / favicon 兜底（extra.js） |
| `pickIcon(i)` | 用户选择本地图标，写入 `composeTile` |
| `composeTile(img,size)` | 白底、裁剪、缩放成统一图标 |
| `refreshSiteIcons()` | 后台补齐缺失站点图标 |
| `normalizeIcons()` | 旧图标归一化 |

### 4.6 样式一 Dock

- 图标默认 50px
- 设置：`dockSize` 32–80
- CSS 变量：`--dock-icon-size`
- 间距：`--dock-gap`
- 选择器：`html:not(.ui-test) body:not(.mode-simple) #dock`

### 4.7 样式三 Dock

- 图标默认 50px
- 设置：`dockSize3` 32–80
- CSS 变量：`--dock-icon-size-3`
- 间距：`--dock-gap-3`
- 选择器：`html.ui-test body #dock`

### 4.8 点击与排序

| 交互 | 实现 |
|---|---|
| 单击打开 | `modules/dock-ui.js` 的 `paintDock` 内 `click`，1.1s `tilebounce`，1.2s 后跳转 |
| 拖动排序 | `openPanel` 快捷方式列表拖拽 |
| 上移/下移 | 列表 ↑ ↓ 按钮 |
| 删除 | 列表「删除」 |
| 添加 | Dock 末尾 `.addbtn` → 设置 |
| 溢出菜单 | `.morebtn` / `applyOverflow()` |

---

## 5. 其他图标

| 区域 | id / 类 | 说明 |
|---|---|---|
| 会话快照 | `#sessBtn` `#sessMore` | 左上角会话胶囊 |
| 便签 | `#noteFab` `#notes` | 右侧便签 |
| 音乐播放器 | `.np` | 右下角 Now Playing |
| 天气 | `#weather` | 顶部天气组件 |
| WE 壁纸 | `#wePickBtn` `#weRefresh` `#weLoad` | 设置里的 WE 选择/刷新/加载 |
| WE 逐帧 | `#wePause` `#wePrev` `#weNext` | 暂停/上一帧/下一帧 |

---

## 6. 全局 Dock / 菜单

文件：

- `dock.js`：全站 Dock 内容脚本
- `menu.js`：Alt+M 收藏菜单

### 6.1 全局 Dock 数据

`chrome.storage.local.spDock`：

```js
{
  enabled: true,
  handle: true,
  items: [{ name, url, icon }]
}
```

### 6.2 全局 Dock DOM

```text
dialog.dock-host
  └─ shell (Shadow DOM)
       ├─ .hot
       ├─ .wrap
       └─ .dock
            ├─ a.it
            └─ ...
```

样式：

- 宿主 `<dialog>` top-layer
- Shadow DOM 构造样式表
- 关键尺寸内联，避免页面 CSP

### 6.3 菜单

`menu.js` 使用同样的 dialog + Shadow DOM，图标来源：

- 浏览器书签
- `chrome.storage.local.spIcons`
- 站点 favicon

---

## 7. 扩展图标

| 文件 | 用途 |
|---|---|
| `icon16.png` | 工具栏 16px |
| `icon32.png` | 工具栏 32px |
| `icon48.png` | 扩展管理页 48px |
| `icon128.png` | 商店/安装页 128px |

注册在 `manifest.json → icons`。

---

## 8. 修改检查清单

修改样式/图标后按顺序确认：

1. `node --check ui-registry.js app.js extra.js`
2. 扩展重载
3. 新标签页 Ctrl+R
4. 检查：
   - 当前样式类（`html.ui-test` / `body.mode-simple`）
   - Dock 计算尺寸（`getComputedStyle`）
   - 注册表 `SP_MODES` / `SP_ICONS`
5. 样式一/二/三各看一遍
6. Monet 开/关各看一遍

---

## 9. 相关文档

- 总体架构：[ARCHITECTURE.md](ARCHITECTURE.md)
- 更新记录：[`../CHANGELOG.md`](../CHANGELOG.md)

---

## 10. 样式 × 深浅 × 取色矩阵

当前共有：

```text
3 种页面样式 × 2 种深浅 × 2 种取色状态 = 12 套
```

### 10.1 三个轴

| 轴 | 取值 | 判定 |
|---|---|---|
| 页面样式 | `style1` / `style2` / `style3` | `S.mode`；类 `body.mode-simple` / `html.ui-test` |
| 深浅 | 浅色 / 深色 | `body.light` 有 = 浅色，无 = 深色 |
| 取色 | 开启 / 关闭 | `body.monet-off` 无 = 取色开启，有 = 关闭 |

### 10.2 12 套选择器

| 样式 | 浅色 + 取色 | 浅色 + 不取色 | 深色 + 取色 | 深色 + 不取色 |
|---|---|---|---|---|
| 样式一 | `html body.light` | `html body.light.monet-off` | `html body:not(.light)` | `html body:not(.light).monet-off` |
| 样式二 | `html body.mode-simple.light` | `html body.mode-simple.light.monet-off` | `html body.mode-simple:not(.light)` | `html body.mode-simple:not(.light).monet-off` |
| 样式三 | `html.ui-test body.light` | `html.ui-test body.light.monet-off` | `html.ui-test body:not(.light)` | `html.ui-test body:not(.light).monet-off` |

### 10.3 控件差异

| 控件 | 样式一 | 样式二 | 样式三 |
|---|---|---|---|
| Dock 图标大小 | `dockSize` / `--dock-icon-size` | 共用 `dockSize` | `dockSize3` / `--dock-icon-size-3` |
| Dock 间距 | `--dock-gap` | 共用 | `--dock-gap-3` |
| 玻璃材质 | Monet 取色玻璃 / 中性玻璃 | 同 | 同 |
| 底部装饰雾层 | 无 | 无 | `body::before`；WE 模式下已关闭 |
| 搜索框 | 玻璃/描边 | 简版 | 下划线极简 |
| 便签 | 卡片 | 简版 | 卡片 + 底部装饰 |

### 10.4 代码入口

```js
SP_MODES    // 3 个样式
SP_THEMES   // light / dark
SP_MONET    // monet-on / monet-off
SP_MATRIX   // 预先展开的 12 套
```

每项包含：

```js
{
  key: "style3-dark-monet-on",
  style: "style3",
  theme: "dark",
  monet: "monet-on",
  selector: "html.ui-test body:not(.light)",
  dockSizeKey: "dockSize3",
  dockVar: "--dock-icon-size-3"
}
```

以后新增样式必须同时确认这 12 套，而不是只看默认样式。
