# 调试指南（给 AI / 人工）

## 1. 打开扩展页

`edge://extensions` → 找到“新标签页” → 点击“检查视图”或直接在新标签页按 F12。

Console 中常用的只读命令：

```js
__spDebug()                    // 版本、模块、S 状态、样式类、Monet 变量、关键 DOM、最近错误
Object.keys(window.SPModules)  // 已注册模块
__spWeDebug()                  // WE 实例、stats、属性、诊断日志
localStorage["sp.monet"]       // Monet 调色板缓存
getComputedStyle(document.querySelector('.pnl-side')).backgroundColor
```

## 2. 常见问题定位

### 颜色/明暗混搭

```js
__spDebug().monet
__spDebug().classes
```

- `--monet-surface-low` 与当前 `body.light` 明暗不一致 → 清缓存后重载：

```js
localStorage.removeItem("sp.monet");
location.reload();
```

### 样式没有生效

1. 确认当前样式：`__spDebug().state.mode` 与 `classes.html/body`；
2. 在 DevTools → Elements → Styles 看获胜规则；
3. 注意加载顺序：`styles/style3/base.css` → `styles/style3/material.css` → `ui-glass.css` → `ui-final.css` → `styles/style1.css` → `styles/style2.css` → `styles/style3/overrides.css` → `glass-real.css` → `motion.css`。

### WE 壁纸

```js
__spWeDebug()
```

- 无 `inst`：检查宿主 `SPBridge.exe` 是否在 `127.0.0.1:6806`；
- 画面不动：看 `inst.paused`、`weStatus` 文本、`__spWeDebug().diag`。

### 模块是否加载

```js
Object.keys(window.SPModules)
```

应有 22 个：`modes / ctxMenu / slideshow / bookmarks / dockDensity / nowPlaying / we / settings / clipboard / scriptRunner / dockMagnify / weather / notes / hotkeys / searchPrefix / clock / theme / search / wallpaper / icons / dockUi / layout`（`monet`、`notes-fab`、`debug` 为自执行，不注册）。

## 3. 调试 Edge 实例

日常 Edge 没有远程调试端口时，用独立 profile：

```bash
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  --user-data-dir="C:/tmp/edge-debug-profile" \
  --remote-debugging-port=9334 \
  --no-first-run --no-default-browser-check about:blank
```

- 必须使用正斜杠路径，否则 Git Bash 会转义反斜杠导致 profile 失效；
- 扩展目录必须同步到 `C:\Users\25039\Documents\StartPage`；
- CDP 脚本可放在临时目录，不要放进仓库。

## 4. 发布前检查

```bash
node tools/preflight.js
node debug/smoke-full2.js
```

再解压发布 zip，对包内 JS 跑 `node --check`，确认 `manifest.json` 版本、`index.html` build、全部资源 query（含 `ui-glass.css` / `glass-real.css`）一致。
