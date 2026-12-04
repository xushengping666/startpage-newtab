# 毛玻璃模式解耦约定

## 两个独立状态

| 状态 | 判定 | 作用范围 |
|---|---|---|
| 实时模糊 | `body:not(.glass-flat)` | 透明底 + backdrop-filter |
| 半透明省电 | `body.glass-flat` | 有底色、无 backdrop-filter |

## 硬性规则

1. 实时模糊规则必须写在 `body:not(.glass-flat)` 下，禁止写成无作用域的通用规则。
2. 半透明规则必须写在 `body.glass-flat` 下。
3. 两个模式不得共用内联 `background` / `backdrop-filter` / `color`。
   切换模式时必须清理由另一模式写入的内联样式。
4. 实时模糊只改视觉层，不得调用：
   - 布局
   - 便签渲染
   - 主题/取色
   - Dock 重排
5. 字体/图标颜色只属于实时模糊；半透明模式使用 Monet 表面色。
6. 样式一/二/三的差异通过 `ui-test` 等样式类隔离，不靠覆盖彼此的通用选择器。

## 选择器约定

```css
/* 实时 */
html body:not(.glass-flat) #sf#sf { ... }

/* 半透明 */
html body.glass-flat #sf#sf { ... }
```

## 代码归属

- CSS：`ui-final.css` 末尾的 `[REALTIME-ONLY]` 段
- 模式开关：`extra.js` 中 `body.classList.toggle("glass-flat", ...)`
- 不允许在 `app.js` / `extra.js` 中为毛玻璃做全局重排或重渲染。
