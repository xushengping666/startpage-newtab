# StartPage 架构审视：高内聚、低耦合与依赖倒置

> 版本基线：2.43.122 / build 934
> 目的：找出“改一处、坏一片”的耦合来源，给出可渐进落地的契约化方案。

---

## 1. 判断标准

- **高内聚**：一个模块只有一个变更理由；功能、数据、视图放在一起，但边界清楚。
- **低耦合**：模块之间只通过稳定契约交互，不依赖对方内部实现、全局变量名或 DOM 结构。
- **依赖倒置（DIP）**：高层策略（启动、状态、生命周期）不依赖低层细节（具体 DOM、具体样式）；双方依赖抽象。
- **组合根（Composition Root）**：依赖装配只发生在一个地方，业务模块不自己找依赖。
- **端口—适配器**：核心暴露“端口”（数据、事件、渲染锚点），外部样式/视图作为“适配器”实现。

一句话：**核心决定“有什么、什么时候”，外部实现决定“长什么样、怎么画”。**

---

## 2. 现状证据

### 2.1 已经做得好的部分

- `SPModules.register/get/list` 提供了统一注册表，模块边界有名字。
- 大多数模块通过 `init(ctx)` 接收依赖，不直接引用其他模块的内部变量。
- 样式按样式一/二/三分层，UI 令牌（`--sp-*`）已落地，字号/间距/圆角有稳定刻度。
- 有 `__spDebug()`、`moduleDebug`、21 项 CDP 回归和截图验证，具备安全迁移的基础。

### 2.2 耦合热点（实测）

| 热点 | 证据 | 为什么会“牵一发” |
| --- | --- | --- |
| 组合根与业务混杂 | `app.js` + `extra.js` 约 3469 行，既装配模块又实现功能 | 改启动/设置/背景常要动这两个大文件 |
| 依赖注入是“参数袋” | 每个 `init({...})` 字段不同：`S/$/SP/persist/applyVars/mkRow/withReveal…` | 新依赖要改调用点；模块不知道契约全貌 |
| 模块直接查 DOM | 20 个模块共 107 处 `getElementById/querySelector`；settings 18、theme 14、clipboard 14、wallpaper 9、search 7 | DOM 结构变化会跨模块失效 |
| 全局名字协议 | 37 处 `window.__sp`（we.js 为主）；还有 `__spMountWe`、`__spQuantizeSmall`、`__spApplyMonetSync`、`__spRefreshDl` 等 | 模块靠全局函数互相寻找，加载顺序与命名成为隐式契约 |
| 手写加载顺序 | `index.html` 36 个 `<script>`，顺序固定 | 新模块要改入口；自执行模块依赖 app.js 已初始化 |
| CSS 覆盖链 | 全项目 **2489 处 `!important`**：style3/material 582、ui-m3 581、ui-final 573、ui-glass 216、style3/overrides 191 | 样式生效靠特异性竞争，改一层可能压过另一层 |
| 重复/死样式文件 | `ui-m3.css`、`ui-test.css` 与 `styles/style3/` 内容重复，且未被 `index.html` 引用 | 改样式容易改错副本，维护面翻倍 |
| 视图与样式不分离 | 部分模块自己注入 `<style>`（now-playing）、自己拼 DOM 与类名 | 换渲染/换样式必须改逻辑模块 |

### 2.3 真实“牵一发”案例

- 拆模块时 `lastDragEnd` 被误搬，点击处理器悬空引用，整个 Dock 点击动画消失。
- 实时模糊层给玻璃容器设白色 `-webkit-text-fill-color`，只改 `color` 不生效，会话数字/便签先后踩坑。
- `ui-final.css` 的 `html body .np` 特异性覆盖基础 `.np` 的 transition，播放器收起瞬间完成。
- `ui-glass.css?v=802` 长期未升，内容更新后浏览器仍读旧缓存。
- `#notes.on` 的 `!important` 显式开关覆盖搜索聚焦规则，便签在虚化时仍可见。

这些都不是“功能写错”，而是**隐式契约**（全局变量、DOM 类名、CSS 特异性、缓存参数）没有被显式定义和守护。

---

## 3. 目标架构

```text
┌─────────────────────────────────────────────┐
│ 组合根 app.js / boot*.js                     │
│ 只负责：创建 services、注册 views、启动顺序   │
└───────────────┬─────────────────────────────┘
                │ 注入
┌───────────────▼─────────────────────────────┐
│ 核心 core：状态 / 存储 / 事件总线 / 注册表    │
│ 稳定契约：state、storage、bus、toast、theme   │
└───────┬──────────────────────┬──────────────┘
        │                      │
┌───────▼─────────┐   ┌────────▼──────────────┐
│ 服务 services    │   │ 视图 views            │
│ wallpaper/search │   │ clock/notes/settings  │
│ we/monet         │   │ 只依赖 host + services│
└───────┬─────────┘   └────────┬──────────────┘
        │                      │
┌───────▼──────────────────────▼──────────────┐
│ 样式包 shells：style1 / style2 / style3      │
│ 只依赖 data-sp-* 锚点，不依赖内部 DOM 层级   │
└─────────────────────────────────────────────┘
```

### 3.1 组件契约（视图端口）

```js
SPModules.registerView("clock", {
  // host 由壳提供；组件不查 document
  mount: function (host, services) {
    var el = document.createElement("div");
    el.className = "sp-clock";
    host.appendChild(el);
    var unsub = services.state.subscribe(paint);
    function paint(s) { /* 只写自己的 el */ }
    return {
      update: paint,
      unmount: function () { unsub(); el.remove(); }
    };
  }
});
```

规则：

1. 组件只操作自己的 `host` 子树，不 `document.getElementById`。
2. 组件不直接调用其他组件；通过 `services.bus.emit/on` 通信。
3. 组件不写死样式值，使用 `data-sp-*` 锚点 + CSS 令牌。
4. 组件返回 `update/unmount`，生命周期由壳管理。

### 3.2 服务契约

```js
services = {
  state:   { get, set, subscribe },   // 取代散落的 S 读写
  storage: { get, set, save },        // 取代 persist/save 参数袋
  bus:     { on, off, emit },         // 取代跨模块全局函数
  toast:   function (msg) {},
  theme:   { mode, subscribe }
};
```

模块声明依赖：

```js
SPModules.register("weather", {
  deps: ["state", "storage", "bus"],
  mount: function (host, services) { /* ... */ }
});
```

注册表按 `deps` 拓扑初始化，入口不再手写顺序。

### 3.3 样式包契约（渲染外部化）

- 核心只输出稳定锚点：`data-sp-component="clock"`、`data-sp-part="time"`、状态类 `is-on/is-off`。
- 每套样式是一个独立包（`styles/style1.css` 等），只通过锚点定制，禁止依赖 `.wrap > .row > div:nth-child(2)` 这类内部结构。
- 新增样式 = 新增一个样式包 + 在 `ui-registry.js` 注册一项；核心代码零改动。
- 逐步把 `!important` 从“跨层契约”降级为“包内细节”，并设预算（如单文件 ≤ 50 处，新增必须说明理由）。

### 3.4 事件契约

| 事件 | 发布者 | 订阅者 | 状态 |
| --- | --- | --- | --- |
| `search:focus` | search | notes（隐藏便签） | 已实现 2.43.124 |
| `wallpaper:changed` | wallpaper / we | contrast、monet（dock 待接） | 已接入 contrast/monet 2.43.127 |
| `theme:changed` | theme | views、monet | 规划 |
| `we:frame` | we | monet、boot | 规划 |
| `history:changed` | search | 设置页统计（可选） | 可选 |

`wallpaper:changed` 的 payload 为 `{ mode: S.bgMode }`；当前只有 contrast 消费。重复 apply/回退重试也会 emit，monet/dock 接入前需先定义“重复变化”的语义。

替代当前的 `refreshContrast()`、`__spMountWe()`、`__spApplyMonetSync()` 直接调用。迁移期可保留同名适配器，内部转为事件。

---

## 4. 迁移路线（每次只动一个边界）

### 阶段 0：先立契约，不碰功能

- 新增 `docs/CONTRACTS.md`（组件/服务/样式锚点/事件四类契约）。
- 清理死文件：确认无引用后删除 `ui-m3.css`、`ui-test.css`（与 style3 重复）。
- 加一个只读检查脚本 `tools/check-coupling.js`：统计模块内 `document.*`、`window.__sp*`、`!important` 数量，作为迁移基线。
- 目标：不改行为，先让“耦合”可见、可度量。

### 阶段 1：低风险试点（clock）—— 已完成 2.43.123

- `clock` 已改为由组合根注入 `hosts`，模块内无 DOM 查询。
- 验收：时钟功能、12/24 小时、日期/农历、样式二 simpleClock、回归全过。

### 阶段 2：search 数据与视图分离 —— 已完成 2.43.124

- 历史/联想/doSearch 留在 `search`；列表渲染、开合、键盘选中、删除动画抽到 `modules/sug-view.js`。
- 删除按 value 回调，快速连删/最后一行/过期 DOM 均安全；`notes` 订阅 `search:focus` 驱动便签隐藏。
- 验收：删除历史、联想、键盘选择、Enter 导航、聚焦虚化、便签隐藏全部回归。

### 阶段 3：事件总线替换全局函数 —— 已完成（调试别名保留）

- 已完成：`bus` 适配器与 `wallpaper:changed` 消费者（contrast/monet/WE 抓帧/notes）。
- 已完成（2.43.135）：wallpaper 经 `SPModules.we.api` 挂载/卸载；we 内部调用局部化。
- 已完成（2.43.138）：monet 暴露模块 API（apply/applySync/reapply/reset/quantizeSmall），theme/wallpaper 改走 API；we 预览收进 `__spWE.preview()`；settings API 增加 `applyDlType`；删除 `__spWePreview/__spRevealWe/__spWeFrameSync/__spApplyDlType` 导出。
- 基线（2.43.138）：`window.__sp*` 23 处（monet 9 为 API 转发/别名、we 7 为调试兼容、debug 5、settings 2）。
- 结论：跨模块调用已全部收口；剩余 23 处均为调试入口/API 转发/既有死引用（`__spRefreshDl`），按“保留调试入口”原则不再删除。阶段 3 视为完成。

### 阶段 4：settings 视图包（收益最大）—— 进行中

- 已完成：控件工厂内聚进 `settings.js`（2.43.128）；背景/搜索/外观/组件/Dock/交互页的简单行改用 `ROW_SCHEMA`（2.43.129–131）。
- 已完成（2.43.139）：8 个页面段拆为具名渲染函数，调用保留原位置；DOM 顺序与事件绑定不变，新增/修改一页只需定位对应函数。
- 待办：复杂行（文件选择、按钮组、城市输入）按设计保留命令式；若后续需要，再把页函数提升为可注入的 renderer。

- 设置面板是 107 处 DOM 查询里最多的一块（18 处），也是“改一项设置要懂整个面板”的来源。
- 定义表单 schema：`{ key, type, label, options, onChange }`，每页一个 render 定义；核心只负责收集/提交。
- 把“每页渲染”作为外部实现，新增设置项只加 schema + 一个渲染函数。
- 验收：设置 11 页、对比度、快捷方式增删改、导出导入全部回归。

### 阶段 5：CSS 数量目标已达成，样式包契约化仍在进行

[CSS 四阶段优化](STATUS.md)属于架构路线中的阶段 5。架构阶段 4 单独跟踪设置面板重构。

- 已完成：删除未引用的 `ui-monet.css`；新增 `tools/check-coupling.js` 基线工具。
- 已完成（2.43.140）：删除 6 组完全重复的规则块（同上下文、同选择器、同声明），`!important` 1888 → 1879。
- 已完成（2.43.141）：样式三 3 个文件删除被后续同选择器同属性覆盖的死声明 301 条，`!important` 1879 → 1709。
- 已完成（2.43.142）：ui-final/ui-glass/ui-player 删除同类死声明 102 条，`!important` 1709 → 1627；全部文件死声明审计为 0。
- 基线（2.43.142）：`!important` 1627、模块 DOM 查询 102、`window.__sp*` 23、CSS 文件 14 个。
- 已完成（工具）：新增 `tools/css-budget.json` 按文件预算基线，`tools/check-coupling.js` 会对比并报告 `REGRESSION`，防止新增 `!important` 回涨。
- 已完成（2.43.182）：批量清理失效声明，1615 → 1437。
- 已完成（2.43.187）：清理 32 条被后续完整覆盖的死声明，删除 3 个空规则，1437 → 1405。
- 已完成（2.43.188）：跨 CSS 文件保守分析级联胜负，在不改值与选择器的前提下移除 16 处不必要的优先级标记，1405 → 1389；当前总预算 1392。
- 验证：跨文件静态级联审查；144 组状态、2736 次计算样式/布局比对、18 组隔离软件渲染截图复测通过。真实扩展动态交互仍需验收。

- 2.43.189 第三阶段首批将播放器进度条、音量条的共用样式集中到 ui-player.css。样式三保留 14px 音量滑块、独立阴影及最小宽度。移除重复的玻璃层、最终覆盖层及 JS 注入样式，保留原有拖动逻辑。独立 CSS 文件中 !important 从 1389 降至 1346，预算上限 1349。

- 2.43.190 第三阶段第二批将搜索框输入文字、占位符、引擎名和剪贴板按钮的颜色规则集中到 ui-search.css，保留实时玻璃层及主题差异。五份样式表合计减少 68 处 !important（1346 → 1278），总预算 1281。

- 2.43.191 第三阶段第三批将深色搜索框和聚焦样式移至 ui-dark.css，合并浅深色描边底色与毛玻璃规则，沿用 glass-real.css 的描边宽度和颜色。五份样式表净减少 45 处 !important（1278 → 1233），总预算 1236。

- 2.43.192 第三阶段第四批清理搜索联想旧选择器、样式三便签布局和天气配色的重复声明，降低设置卡片样式优先级。保留浅色设置行的阴影重置和行内边距覆盖。三份样式表净减少 79 处 !important（1233 → 1154），总预算 1157。

- 2.43.193 CSS 第四阶段精简设置面板、侧栏和快捷弹窗样式，拆分按钮与标签的颜色规则。恢复下载页动态行的内边距和边框覆盖，保留快捷方式按钮及脚本输入框对行内样式的覆盖。三份样式表净减少 113 处 !important（1154 → 1041），总预算 1044。

- 2.43.194 CSS 第四阶段收尾，精简菜单、剪贴板、会话和工具按钮的样式。保留剪贴板动画定位、删除按钮配色、应用名称阴影及图标背景覆盖。14 份独立样式表的 !important 从 1041 降至 944，本批减少 97 处，总预算锁定为 944。

**后续维护**　2.43.194 已达到 944 处目标。继续调整样式时，先核对级联关系和脚本写入的行内样式，再按三种样式和深浅主题回归。

- 合并 `style3` 与历史 `ui-*` 的重复规则，`ui-final` 只保留兼容垫片并逐步清空。
- 每套样式包按锚点重写选择器；新增样式不改核心。
- `tools/check-coupling.js` 已报告总数和逐文件预算。超出预算时在 PR 中说明原因。
- 验收：三样式 × 深浅截图一致；新增样式只需 1 个包文件。

### 性能与内存基线（2.43.137）

- 干净 image 单标签、空闲 10s：TaskDuration 0.312s、Script 23ms、Layout 3ms、RecalcStyle 63ms、JSHeap 3.1MB、Nodes 4070。
- WE 模式同条件约 2.7s/10s，主要是场景渲染；播放器暂停时进度 rAF 不再运行，页面隐藏时 WE 调用 `pause()`。
- 泄漏矩阵：开关设置面板 15 次后 Nodes +2001（设置面板首次构建后常驻，属预期）；image↔WE 切换 8 次后 Nodes 回落到基线，JSHeap 无增长。
- 复测：`node debug/probe-memory-leak.js`（需调试端口 9334）；全量回归 `node debug/smoke-full2.js`。

---

## 5. 优先级与收益/风险

| 优先级 | 动作 | 收益 | 风险 |
| --- | --- | --- | --- |
| P0 | 阶段 0（契约文档 + 死文件 + 度量） | 立即降低改错文件的概率 | 低 |
| P1 | 阶段 1（clock 试点） | 验证契约，建立样板 | 低 |
| P1 | 阶段 3（事件总线适配器） | 减少跨模块全局调用 | 中（需兼容层） |
| P2 | 阶段 2（search 视图） | 搜索改动局部化 | 中 |
| P2 | 阶段 4（settings schema） | 设置扩展成本大幅下降 | 中高（面板大） |
| P3 | 阶段 5（样式包清账） | 样式改动不再跨层 | 高（视觉回归需截图） |

---

## 6. 度量目标（迁移后）

| 指标 | 当前 | 目标 |
| --- | --- | --- |
| 模块直接 DOM 查询 | 107 处 | 视图模块外 < 30 处 |
| `window.__sp*` 全局引用 | 37+ 处 | 除 debug 兼容外 0 |
| `!important` | 2489 处 | 降低 50% 以上 |
| 新增一个组件的文件数 | 模块 + index + CSS + 注册 | 1 个模块 + 1 个样式包 |
| 新增一个样式的文件数 | 多个覆盖层 | 1 个样式包 + 1 个注册项 |
| 单功能改动涉及文件 | 常见 3–6 个 | ≤ 3 个 |

---

## 7. 不做什么

- 不引入框架、打包器或运行时依赖；保持原生 MV3。
- 不一次性重写 `app.js`/`extra.js`；用适配器逐段下沉。
- 不改样式三的既有视觉；契约化只改“定位方式”，不改设计。
- 不追求“零全局”；保留 `__sp`/`__spDebug` 作为调试兼容层。
- 不为小功能设计大框架；契约保持最小（mount/update/unmount + services + bus）。

---

## 8. 当前进度与下一步

已完成：

1. 阶段 0：清理 `ui-m3.css`、`ui-test.css`；契约文档与审视基线落地。
2. 阶段 1：`clock` 注入 `hosts`（2.43.123）。
3. 阶段 2：`search` 视图分离 + 事件总线首个真实消费者 `notes`（2.43.124）。

下一步优先级：

1. 用 `bus` 替换 `refreshContrast` / `__spMountWe` 等跨模块全局函数（阶段 3）。
2. 设置面板 schema 化（阶段 4），降低新增设置项成本。
3. 样式包契约化与 `!important` 清账（阶段 5）。

完成后，新增/修改时钟只需动 `modules/clock.js` 和对应样式包，搜索列表只需动 `sug-view.js`，不再需要理解 `app.js` 的闭包与 `index.html` 的 DOM 结构。
