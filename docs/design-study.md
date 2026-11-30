# 界面与动效设计学习笔记

参考：
- Emil Kowalski, Great Animations — https://emilkowal.ski/ui/great-animations
- NN/g, Executing UX Animations — https://www.nngroup.com/articles/animation-duration/
- Material 3, Easing & duration — https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration
- Jake Ortega, UI Design Trends 2026 — https://jakeortega.nl/blog/ui-design-trends-2026-part-3-typography-layout-and-the-organic-turn/
- Awwwards Grid Layouts — https://www.awwwards.com/30-grid-based-websites.html

## 一、视觉

1. 一个页面只留一个主焦点：超大标题、时钟或主图，其余退后。
2. 大字要 clamp：大屏有气势，320px 仍可读；字距随字号变化，不能一套值到底。
3. 网格先成立再打破：对齐线清楚后，才做错位/破格；否则只是乱。
4. 间距用 8 的倍数；留白是层级工具，不是剩余空间。
5. 颜色一个强调色足够；中性色负责 90%，强调色只给主操作/当前状态。
6. 深度只做一层：一层玻璃 + 一层阴影；不要玻璃叠玻璃、阴影叠阴影。
7. 编辑感来自排版：大标题、小元信息、细分割线、非对称留白。
8. 有机感要克制：圆角、颗粒、轻微不规则即可，不能牺牲对比度和可读性。
9. 动效不能补救丑布局；先删无意义容器、重复标签和抢注意力的装饰。

## 二、动效

### 目的
- 反馈：按下、切换、成功/失败
- 状态变化：展开、收起、切换主题
- 空间连续：从哪来、到哪去
- 不为了“看起来高级”而动

### 时长
- 简单反馈：约 100ms
- 常规过渡：150–300ms
- 弹窗/大范围变化：200–300ms
- 400ms 以上只用于跨屏大移动
- 高频、键盘触发的操作尽量不动画

### 缓动
- 进场：ease-out（快起慢停）
- 退场：ease-in，通常比进场更快
- 直接操作/拖拽：spring，允许轻微过冲
- 进度、循环：linear
- 同一场景只用一套缓动语言

### 编排
- 同组元素错峰 20–40ms，不要所有元素同时动
- 只动 transform 和 opacity，避免 layout/paint
- 用 CSS transition 而不是 keyframes，保证可中断
- 支持 prefers-reduced-motion：改成淡入或直接切换
- 动画必须在 60fps 下运行，主线程忙时优先 CSS/WAAPI

## 三、StartPage 可落地的规则

- 时钟：超大字号 + clamp，字重 300–400，字距随尺寸收紧
- 搜索：聚焦 180ms，只改边框/阴影，不缩放
- Dock：悬停 120ms，抬升 2–4px；不要每个图标都持续漂浮
- 九宫格：展开 220ms ease-out，条目错峰 25ms
- 弹窗/设置：进场 220ms ease-out，退场 160ms ease-in
- 便签标签：下划线 180ms，内容只淡入 8px
- 样式/主题切换：圆形裁切 450–550ms，文字不缩放
- 页面图标：首次入场错峰 30–40ms；切页不重复动画
- 所有动效统一一套 easing token，禁止每处随手写 cubic-bezier
