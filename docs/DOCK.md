# Dock 视觉契约

> 修改 Dock 颜色前先读这里，避免再把「容器」和「图标卡」混在一起。

## 三层结构

| 层 | 选择器 | 是否跟随取色 | 说明 |
|---|---|---|---|
| [DOCK-BAR] | `#dock` | ✅ 是 | 图标下面的整条长框，唯一允许上色的层 |
| [DOCK-ICON] | `.tile .icon` | ❌ 否 | 图标卡，永远白底 |
| [DOCK-META] | `.morebtn` / `.addbtn` | ❌ 否 | 添加/更多按钮，白底 |

## 正确写法

```css
/* [DOCK-BAR] 只给长条上色 */
html:not(.ui-test):not(.monet-off) body #dock {
  background: color-mix(
    in srgb,
    var(--monet-primary-container, #EADDFF) 64%,
    transparent
  ) !important;
  border-color: rgba(255,255,255,.16) !important;
}

/* [DOCK-ICON] 图标悬停永远白底 */
html body #dock .tile:hover .icon {
  background: #ffffff !important;
  box-shadow: 0 3px 9px rgba(0,0,0,.12) !important;
  outline: none !important;
}
```

## 禁止

1. **不要**给 `#dock .tile:hover .icon` 加 `background: var(--monet-*)`
2. **不要**给图标卡加彩色 `box-shadow` / `outline`
3. **不要**用 `--monet-surface` 给长条上色，surface 接近灰白，看起来像没生效
4. **不要**用低特异性规则覆盖 `#dock` 的最终规则
5. 修改后确认：
   - 样式一、二、三分别悬停图标
   - 图标卡白底不变
   - 长条底色随壁纸取色变化

## 代码位置

- 契约与最终覆盖：`ui-final.css` 末尾 `[DOCK]` 段
- 图标生成：`app.js` `makeIcon()` 的 `[DOCK-ICON]` 注释
- 动效：`motion.css` 第 09 段
