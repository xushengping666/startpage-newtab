# 动效系统结构说明

本文档说明 StartPage 当前动效层的职责划分、加载顺序、调参入口和修改规范。

## 1. 文件职责

| 文件 | 职责 | 不要放什么 |
|---|---|---|
| `motion.css` | 动效令牌、按钮/导航/卡片/开关/滑块/Dock 的 CSS 交互动效 | Canvas、业务逻辑 |
| `motion.js` | 单例 Canvas 涟漪、设置按钮弹簧脉冲、`window.SPMotion` API | 页面布局、业务状态 |
| `app.js` | Dock 放大弹簧物理（`applyMagnify` + `springStep`） | 通用按钮动画 |
| `ui-final.css` | 组件最终样式；动效只保留历史规则 | 新的全局动效 |
| `index.html` | 按顺序加载 `motion.css` / `motion.js` | 内联大段动画代码 |

## 2. 加载顺序

```text
ui-final.css
glass-real.css
motion.css        ← 动效最终覆盖
...
app.js
extra.js
motion.js         ← DOM 与业务已就绪后再挂事件
```

`motion.css` 放在最后，便于覆盖旧组件的 transition；但不要靠无限 `!important` 打架。

## 3. CSS 结构

`motion.css` 按编号分段：

```text
01 动效令牌
02 通用按钮
03 设置导航
04 样式卡片
05 WE 开关
06 .on/.primary 按钮
07 范围滑块
08 便签/播放器
09 Dock 图标
10 顶部 div 按钮
11 设置页按钮/导航悬停
12 弹窗条目 / toast 入场
13 首屏入场（搜索 / 时钟 / 工具 / Dock / 便签 / 唱片机）
14 WE 壁纸入场（启动静帧静止 / 封面模糊兜底 + 画布纯淡入）
15 交互补全（列表项轻推 / 轻量按钮 / 表单焦点环 / 浮层开合）
```

### 调参入口

修改 `:root`：

```css
--sp-ease-spring   /* 回弹曲线 */
--sp-dur-press     /* 按下时长 */
--sp-dur-spring    /* 回弹时长 */
```

组件幅度直接在对应段落改 `transform` 数值，例如：

```css
button:active { transform: scale(.955); }
```

### 修改约定

1. 只改 `transform` / `opacity` / 颜色，不改 width/height/margin。
2. 新的全局按钮动效必须排除：
   - `.tile`（Dock 有自己的变换）
   - `.mode-card`（卡片有自己的抬升）
   - `.pnl-x`（设置关闭按钮）
3. 新增组件动效时，先检查是否已有规则，避免和 `ui-final.css` 的 `!important` 冲突。
4. `prefers-reduced-motion` 下必须退化为状态切换。

## 4. Canvas 涟漪结构

`motion.js` 分段：

```text
01 CONFIG
02 Canvas 状态
03 Canvas 生命周期
04 主题色解析
05 涟漪模型
06 绘制数学
07 事件绑定
08 公开 API
```

### 数据流

```text
pointerdown
  → 命中 CONFIG.targetSelector
  → initCanvas()
  → pushRipple({x,y,t0,color,base})
  → requestAnimationFrame(draw)
  → 寿命结束
  → 清空 / display:none / 停止 rAF
```

### 数学公式

```text
env    = e^(-envelopeDecay * age)
radius = base + ringSpeed * age + ringSineAmp * sin(ringSineFreq * age)
alpha  = alphaOuter * env
```

内圈：

```text
r = radius * innerScale + innerSineAmp * sin(innerSineFreq * age)
```

粒子：

```text
angle = i * 2π / particleCount + age * particleSpin
orbit = radius * (particleOrbit + particleWobble * sin(particleWobbleFreq * age + i))
```

### 调参

在 `CONFIG` 里改：

| 参数 | 作用 |
|---|---|
| `maxRipples` | 同时涟漪数 |
| `lifeSec` | 寿命 |
| `envelopeDecay` | 衰减速度 |
| `ringSpeed` | 扩散速度 |
| `ringSineAmp/Freq` | 外圈振荡 |
| `particleCount` | 粒子数量 |
| `alpha*` | 各层透明度 |

### 性能约束

- DPR 上限 `2`
- 空闲时 Canvas `display:none`
- 无涟漪时停止 rAF
- 不监听 `pointermove`，只在 `pointerdown` 创建
- 播放器音量条不触发涟漪

## 5. Dock 放大弹簧

位置：`app.js` 的 `DOCK_SPRING`、`springStep`、`magnify`、`applyMagnify`。

```js
var DOCK_SPRING = {
  stiffness: 21,      // 刚度
  damping: 0.78,      // 阻尼
  settleDist: 0.12,   // 静止距离
  settleVel: 0.8,     // 静止速度
  maxDt: 0.034        // 最大步长
};
```

公式：

```text
force = (target - x) * stiffness^2 - 2 * damping * stiffness * velocity
velocity += force * dt
x += velocity * dt
```

调节手感：

- 想更快：提高 `stiffness`
- 想更弹：降低 `damping`
- 想更稳：提高 `damping`
- 不要去掉 `maxDt`，否则掉帧后会跳变

## 6. 公开 API

```js
window.SPMotion = {
  config,       // CONFIG 引用，可在控制台查看/改
  springEase,   // 解析式弹簧曲线
  pulse(el)     // 给任意元素做一次弹簧脉冲
};
```

示例：

```js
SPMotion.pulse(document.querySelector('#themeBtn'));
```

## 7. 修改检查清单

- [ ] 是否只改 transform/opacity/颜色？
- [ ] 是否排除了 Dock tile / mode-card / pnl-x？
- [ ] 是否在 `prefers-reduced-motion` 下退化？
- [ ] 是否新增了常驻 rAF/定时器？
- [ ] 是否在后台页导致定时器节流或空转？
- [ ] 是否检查了 `motion.css` 与 `ui-final.css` 的优先级？
- [ ] 是否前台实际测试了 hover / active / 切换 / 关闭？
