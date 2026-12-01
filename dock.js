/* 全局浮动 Dock：任意网页按 Alt+J 或鼠标移到屏幕底部唤出 */
(function () {
  if (location.protocol === "chrome-extension:") return;   // 新标签页自己已经有 Dock
  if (window.__spGlobalDock) return;
  window.__spGlobalDock = true;

  /*
   * 用 top-layer dialog 挂 Dock：
   * 图片查看器等页面可能对 <html> 做 transform，普通 fixed 会跟着图片坐标走，
   * 导致 Dock 跑到页面顶部。dialog.show() 不受祖先 transform/clip 影响。
   */
  var host = document.createElement("dialog");
  host.style.cssText = "display:block;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;z-index:2147483646;pointer-events:none;overflow:visible";
  var shell = document.createElement("div");
  shell.style.cssText = "position:fixed;inset:0;pointer-events:none";
  host.appendChild(shell);
  var root = shell.attachShadow({ mode: "open" });
  /* __spDockBaseCSS: 关键布局内联，避免图片页 CSP 拦截 dock.css */
  var baseStyle = document.createElement("style");
  baseStyle.textContent = ":host{all:initial}\\n.hot{position:fixed;left:0;right:0;bottom:0;height:10px;pointer-events:auto}\\n.wrap{position:fixed;left:0;right:0;bottom:18px;display:flex;justify-content:center;transform:translateY(140%);opacity:0;transition:transform .28s cubic-bezier(.2,.9,.3,1),opacity .22s ease;pointer-events:none}\\n.wrap.on{transform:translateY(0);opacity:1;pointer-events:auto}\\n.dock{display:flex;flex:0 0 auto;align-items:center;gap:10px;padding:10px 12px;border-radius:22px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);box-shadow:0 16px 44px rgba(0,0,0,.28);font-family:\\\"Microsoft YaHei UI\\\",system-ui,sans-serif}\\n.dock.light{background:rgba(255,255,255,.72);border-color:rgba(0,0,0,.08);box-shadow:0 14px 36px rgba(0,0,0,.16)}\\n.it{width:44px;height:44px;border-radius:13px;background:#fff;display:grid;place-items:center;overflow:hidden;cursor:pointer;box-shadow:0 3px 9px rgba(0,0,0,.12);border:1px solid rgba(255,255,255,.16);transition:transform .16s ease;text-decoration:none}\\n.it:hover{transform:translateY(-4px) scale(1.06)}\\n.it img{width:26px;height:26px;object-fit:contain;display:block}\\n.it span{font-size:16px;font-weight:600;color:#262b36}\\n.tip{font-size:11px;color:rgba(255,255,255,.75);margin-left:4px;letter-spacing:.5px}\\n.dock.light .tip{color:rgba(20,24,32,.55)}\n.dock.light .it{border-color:rgba(0,0,0,.06);box-shadow:0 3px 9px rgba(0,0,0,.08)}\\n.handle{position:fixed;left:50%;bottom:5px;width:44px;height:5px;border-radius:3px;transform:translateX(-50%);background:rgba(255,255,255,.45);box-shadow:0 1px 6px rgba(0,0,0,.25);pointer-events:auto;cursor:pointer;transition:background .18s,opacity .18s;opacity:.55}\\n.handle:hover{background:rgba(255,255,255,.85);opacity:1}";
  root.appendChild(baseStyle);
  /* 全文内联为构造样式表：不依赖 <link>，也不受页面 CSP 限制 */
  var dockCSS = ":host{all:initial}\n.hot{position:fixed;left:0;right:0;bottom:0;height:10px;pointer-events:auto}\n.wrap{position:fixed;left:0;right:0;bottom:18px;display:flex;justify-content:center;transform:translateY(140%);opacity:0;transition:transform .28s cubic-bezier(.2,.9,.3,1),opacity .22s ease;pointer-events:none}\n.wrap.on{transform:translateY(0);opacity:1;pointer-events:auto}\n.dock{display:flex;flex:0 0 auto;align-items:center;gap:10px;padding:10px 12px;border-radius:22px;\n  background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);\n  backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);\n  box-shadow:0 16px 44px rgba(0,0,0,.28);font-family:\"Microsoft YaHei UI\",system-ui,sans-serif}\n.dock.light{background:rgba(255,255,255,.72);border-color:rgba(0,0,0,.08);box-shadow:0 14px 36px rgba(0,0,0,.16)}\n.it{width:44px;height:44px;border-radius:13px;background:#fff;display:grid;place-items:center;overflow:hidden;\n  cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.22);transition:transform .16s ease;text-decoration:none}\n.it:hover{transform:translateY(-4px) scale(1.06)}\n.it img{width:26px;height:26px;object-fit:contain;display:block}\n.it span{font-size:16px;font-weight:600;color:#262b36}\n.tip{font-size:11px;color:rgba(255,255,255,.75);margin-left:4px;letter-spacing:.5px}\n.dock.light .tip{color:rgba(20,24,32,.55)}\n.handle{position:fixed;left:50%;bottom:5px;width:44px;height:5px;border-radius:3px;transform:translateX(-50%);\n  background:rgba(255,255,255,.45);box-shadow:0 1px 6px rgba(0,0,0,.25);pointer-events:auto;cursor:pointer;\n  transition:background .18s,opacity .18s;opacity:.55}\n.handle:hover{background:rgba(255,255,255,.85);opacity:1}\n\n\n/* ===== 全局收藏菜单（Alt+M） ===== */\n.menu-mask{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,.42);backdrop-filter:blur(0px);-webkit-backdrop-filter:blur(0px);pointer-events:none;opacity:0;transition:opacity .22s ease,backdrop-filter .28s ease;z-index:2147483647;font-family:\"Microsoft YaHei UI\",system-ui,sans-serif}\n.menu-mask.on{opacity:1;pointer-events:auto;backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px)}\n.menu-panel{transform:translateY(20px) scale(.93);opacity:0;transition:transform .36s cubic-bezier(.16,1,.3,1),opacity .24s ease;will-change:transform,opacity;width:min(1080px,92vw);height:min(80vh,760px);background:rgba(24,26,32,.97);color:#e7ecf4;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(0,0,0,.5)}\n.menu-head{display:flex;gap:10px;padding:14px 18px;align-items:center}\n.menu-search{flex:1;height:38px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:inherit;padding:0 16px;font-size:14px;outline:none}\n.menu-search::placeholder{color:rgba(255,255,255,.45)}\n.menu-x{width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:inherit;font-size:18px;cursor:pointer}\n.menu-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:0 18px 10px}\n.menu-tab{padding:4px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:transparent;color:inherit;font-size:12.5px;cursor:pointer}\n.menu-tab:hover{background:rgba(255,255,255,.1)}\n.menu-tab.on{background:#3b82f6;border-color:#3b82f6;color:#fff}\n.menu-body{flex:1;min-height:0;overflow-y:auto;padding:6px 18px 16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px 10px;align-content:start}\n.menu-item{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 6px 10px;border-radius:12px;text-decoration:none;color:inherit;font-size:12.5px}\n.menu-item:hover{background:rgba(255,255,255,.08)}\n.menu-item img,.menu-item .ph{width:46px;height:46px;border-radius:12px;object-fit:contain}\n.menu-item .ph{display:grid;place-items:center;background:rgba(255,255,255,.14);font-size:19px;font-weight:600}\n.menu-item span{max-width:96px;text-align:center;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}\n.menu-empty{grid-column:1/-1;color:rgba(255,255,255,.5);font-size:13px;padding:18px 4px}\n.menu-foot{flex:0 0 auto;border-top:1px solid rgba(255,255,255,.1);padding:10px 18px 14px;max-height:34vh;overflow-y:auto}\n.menu-sec{font-size:12px;color:rgba(255,255,255,.5);margin-bottom:8px}\n.menu-dock{display:flex;gap:8px;flex-wrap:wrap}\n.menu-it-sm{width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.92);display:grid;place-items:center;overflow:hidden}\n.menu-it-sm img{width:26px;height:26px;object-fit:contain}\n\n/* 浅色主题（跟随新标签页的深浅） */\n.menu-mask.light .menu-panel{background:rgba(252,252,253,.985);color:#1f2430;border-color:rgba(0,0,0,.08);box-shadow:0 30px 80px rgba(0,0,0,.18)}\n.menu-mask.light .menu-search{background:#fff;border-color:rgba(0,0,0,.1);color:#1f2430}\n.menu-mask.light .menu-search::placeholder{color:rgba(0,0,0,.4)}\n.menu-mask.light .menu-x{background:rgba(0,0,0,.06);color:#1f2430}\n.menu-mask.light .menu-tab{border-color:rgba(0,0,0,.1);color:#1f2430;background:transparent}\n.menu-mask.light .menu-tab:hover{background:rgba(0,0,0,.05)}\n.menu-mask.light .menu-tab.on{background:#3b82f6;border-color:#3b82f6;color:#fff}\n.menu-mask.light .menu-item:hover{background:rgba(0,0,0,.05)}\n.menu-mask.light .menu-item .ph{background:rgba(0,0,0,.07);color:#1f2430}\n.menu-mask.light .menu-empty{color:rgba(0,0,0,.45)}\n.menu-mask.light .menu-foot{border-top-color:rgba(0,0,0,.08)}\n.menu-mask.light .menu-sec{color:rgba(0,0,0,.45)}\n\n.menu-mask.on .menu-panel{transform:none;opacity:1}\n\n.menu-mask.on .menu-panel{transform:none;opacity:1}\n@keyframes mItemIn{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}\n.menu-mask.on .menu-tab{animation:mItemIn .30s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i,0) * 22ms)}\n.menu-mask.on .menu-item{animation:mItemIn .32s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(60ms + var(--i,0) * 16ms)}\n.menu-mask:not(.on) .menu-tab,.menu-mask:not(.on) .menu-item{animation:none}\n@media (prefers-reduced-motion: reduce){.menu-mask,.menu-panel,.menu-tab,.menu-item{transition:none !important;animation:none !important}}\n";
  try {
    var sheet = new CSSStyleSheet();
    sheet.replaceSync(dockCSS);
    root.adoptedStyleSheets = [sheet];
  } catch (e) {
    var baseEl = document.createElement("style");
    baseEl.textContent = dockCSS;
    root.appendChild(baseEl);
  }


  var hot = document.createElement("div"); hot.className = "hot";
  hot.style.cssText = "position:fixed;left:0;right:0;bottom:0;height:10px;pointer-events:auto";
  var wrap = document.createElement("div"); wrap.className = "wrap";
  wrap.style.cssText = "position:fixed;left:0;right:0;bottom:18px;display:flex;justify-content:center;transform:translateY(140%);opacity:0;transition:transform .28s cubic-bezier(.2,.9,.3,1),opacity .22s ease;pointer-events:none";
  var dock = document.createElement("div"); dock.className = "dock";
  dock.style.cssText = "display:flex;flex:0 0 auto;align-items:center;gap:10px;padding:10px 12px;border-radius:22px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);-webkit-backdrop-filter:blur(18px) saturate(150%);backdrop-filter:blur(18px) saturate(150%);box-shadow:0 16px 44px rgba(0,0,0,.28);font-family:\"Microsoft YaHei UI\",system-ui,sans-serif";
  wrap.appendChild(dock);
  root.appendChild(hot); root.appendChild(wrap);
  document.documentElement.appendChild(host);
  try { host.show(); } catch (e) {}

  var hideTimer = null, shown = false;

  function paint(items) {
    dock.innerHTML = "";
    if (!items || !items.length) {
      var t = document.createElement("div"); t.className = "tip";
      t.textContent = "还没有快捷方式";
      dock.appendChild(t);
      return;
    }
    items.slice(0, 12).forEach(function (s) {
      var a = document.createElement("a");
      a.className = "it"; a.setAttribute("role", "link"); a.tabIndex = 0;
      a.style.cssText = "width:44px;height:44px;border-radius:13px;background:#fff;display:grid;place-items:center;overflow:hidden;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.22);transition:transform .16s ease;text-decoration:none";
      a.title = s.name || s.url;
      var fav = "";
      try { fav = "https://" + new URL(s.url).hostname + "/favicon.ico"; } catch (e) {}
      var ic = s.icon || fav;
      if (ic) {
        var img = document.createElement("img"); img.src = ic; img.alt = "";
        img.style.cssText = "width:26px;height:26px;object-fit:contain;display:block";
        img.onerror = function () {
          if (ic !== fav && fav) { ic = fav; img.src = fav; return; }   // 退一步用 favicon
          img.style.display = "none";
          a.appendChild(fallback(s.name));
        };
        a.appendChild(img);
      } else {
        a.appendChild(fallback(s.name));
      }
      a.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      window.open(s.url, "_blank", "noopener");
    };
    dock.appendChild(a);
    });
  }
  function fallback(name) {
    var sp = document.createElement("span");
    sp.textContent = (name || "?").trim().charAt(0).toUpperCase();
    return sp;
  }

  var DEFAULT_ITEMS = [
    { name: "哔哩哔哩", url: "https://www.bilibili.com/" },
    { name: "GitHub", url: "https://github.com/" },
    { name: "知乎", url: "https://www.zhihu.com/" },
    { name: "淘宝", url: "https://www.taobao.com/" },
    { name: "抖音", url: "https://www.douyin.com/" },
    { name: "YouTube", url: "https://www.youtube.com/" }
  ];
  var DOCK_VERSION = 1;
  var cfg = { enabled: true, handle: true };
  function loadCfg(cb) {
    try {
      chrome.storage.local.get("spDock", function (r) {
        var d = r && r.spDock ? r.spDock : {};
        cfg.enabled = d.enabled !== false;
        cfg.handle = d.handle !== false;
        handle.style.display = cfg.handle ? "" : "none";
        if (cb) cb();
      });
    } catch (e) { if (cb) cb(); }
  }
  loadCfg();
  try { chrome.storage.onChanged.addListener(function (ch) { if (ch.spDock) loadCfg(function () { if (shown) show(); }); }); } catch (e) {}

  function show() {
    if (!cfg.enabled) return;
    clearTimeout(hideTimer);
    if (shown) return;
    shown = true;
    wrap.classList.add("on");
    wrap.style.transform = "translateY(0)";
    wrap.style.opacity = "1";
    wrap.style.pointerEvents = "auto";
    chrome.storage.local.get("spDock", function (r) {
      var d = r && r.spDock ? r.spDock : {};
      if ((!Array.isArray(d.items) || !d.items.length) && d.seeded !== DOCK_VERSION) {
        d.items = DEFAULT_ITEMS.slice();
        d.seeded = DOCK_VERSION;
        try { chrome.storage.local.set({ spDock: d }); } catch (e) {}
      }
      dock.classList.toggle("light", !!d.light);
      var items = (d.items || []).slice(0, d.limit || 8);
      paint(items);
    });
  }
  function hide(delay) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      shown = false;
      wrap.classList.remove("on");
      wrap.style.transform = "translateY(140%)";
      wrap.style.opacity = "0";
      wrap.style.pointerEvents = "none";
    }, delay == null ? 600 : delay);
  }
  function toggle() { shown ? hide(0) : show(); }

  hot.addEventListener("mouseenter", function () { show(); });

  // 底部停留 280ms 才唤出，避免鼠标扫过/点页脚时误弹
  var dwellTimer = null, hideTimer2 = null, overDock = false;
  document.addEventListener("mousemove", function (e) {
    var nearBottom = e.clientY >= window.innerHeight - 8;
    if (nearBottom) {
      if (!shown && !dwellTimer) {
        dwellTimer = setTimeout(function () { dwellTimer = null; show(); }, 280);
      }
    } else {
      if (dwellTimer) { clearTimeout(dwellTimer); dwellTimer = null; }
      if (shown && !overDock && e.clientY < window.innerHeight - 120) hide(300);
    }
  }, true);

  // 页面滚动 / 点击 → 立即收起（不挡页脚链接）
  function fromDock(e) {
    var p = e.composedPath ? e.composedPath() : [];
    return p.indexOf(dock) >= 0 || p.indexOf(handle) >= 0 || p.indexOf(wrap) >= 0;
  }
  document.addEventListener("wheel", function (e) { if (shown && !fromDock(e)) hide(120); }, { capture: true, passive: true });
  document.addEventListener("click", function (e) { if (shown && !fromDock(e)) hide(100); }, true);

  // 显示 2.5s 后自动收起（鼠标停在 Dock 上时不算）
  var autoTimer = null;
  var _show = show;
  show = function () {
    _show();
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () { if (!overDock) hide(0); }, 2500);
  };
  dock.addEventListener("mouseenter", function () { overDock = true; clearTimeout(autoTimer); });
  dock.addEventListener("mouseleave", function () { overDock = false; autoTimer = setTimeout(function () { hide(300); }, 800); });

  // 底部常驻一个小把手，点一下也能开
  var handle = document.createElement("div");
  handle.className = "handle";
  handle.title = "点击打开 Dock（Alt+J）";
  handle.addEventListener("click", function (e) { e.stopPropagation(); toggle(); });
  root.appendChild(handle);
  wrap.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
  wrap.addEventListener("mouseleave", function () { hide(700); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") hide(0);
  }, true);
  chrome.runtime.onMessage.addListener(function (m) {
    if (!m) return;
    if (m.type === "sp-toggle-dock") toggle();
  });
  window.addEventListener("blur", function () { hide(0); });
})();