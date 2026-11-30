# 莫奈取色规范

## 四种状态

| 状态 | 取色来源 | 色板 |
|---|---|---|
| 莫奈 ON / 浅色 | 当前壁纸（图片/视频帧/渐变） | SchemeTonalSpot(light) |
| 莫奈 ON / 深色 | 同一个源色 | SchemeTonalSpot(dark) |
| 莫奈 OFF / 浅色 | 不取壁纸 | 默认 Material 浅色紫 |
| 莫奈 OFF / 深色 | 不取壁纸 | 默认 Material 深色紫 |

ON 的深浅是同一源色的两套 tone 映射；OFF 的深浅是两套固定的默认色板，完全不读壁纸。

## 源色隔离

- 图片：只读当前图片，图片没加载好先清空，500ms 重试
- 视频：只读当前视频帧，1.5s 更新一次；没有帧时先清空
- 静态/动态渐变：只读 #fx 当前渐变
- 切换壁纸类型：立即 clear()，并清掉 lastArgb

## 色调映射（TonalSpot）

| 角色 | Light | Dark |
|---|---|---|
| primary | 40 | 80 |
| onPrimary | 100 | 20 |
| primaryContainer | 90 | 30 |
| onPrimaryContainer | 10 | 90 |
| secondary | 40 | 80 |
| secondaryContainer | 90 | 30 |
| surface | 99 | 6 |
| onSurface | 10 | 90 |
| surfaceVariant | 90 | 30 |
| onSurfaceVariant | 30 | 80 |
| outline | 50 | 60 |

## 默认色板（OFF）

浅色（中性）：
#5D5D63 / #E3E1E6 / #FCF8F8 / #1B1B1F

深色（中性）：
#CAC5CB / #49454F / #131316 / #E6E0E9

## 实现位置

- app.js: applyArgb / clear / __applyMonet / __reapplyMonet
- ui-m3.css: 样式三组件变量
- ui-glass.css: 样式一/二玻璃（OFF 时整体禁用）
- ui-final.css: 搜索框 / chips 最终覆盖

## 设置

外观 → 莫奈取色（开关）
外观 → 莫奈风格（标准 TonalSpot / 鲜艳 Vibrant）
