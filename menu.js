/* 兜底：当前页没有新版 dock.js 时，注入这个脚本提供 Alt+M 菜单 */
(function () {
  if (window.__spMenuScript) return;
  window.__spMenuScript = true;
  if (location.protocol === "chrome-extension:" || location.protocol === "edge:") return;

  var host = document.createElement("dialog");
  host.style.cssText = "display:block;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;z-index:2147483647;pointer-events:none;overflow:visible";
  var shell = document.createElement("div");
  shell.style.cssText = "position:fixed;inset:0;pointer-events:none";
  host.appendChild(shell);
  var sh = shell.attachShadow({ mode: "open" });
  var menuCSS = ":host{all:initial}\n.hot{position:fixed;left:0;right:0;bottom:0;height:10px;pointer-events:auto}\n.wrap{position:fixed;left:0;right:0;bottom:18px;display:flex;justify-content:center;transform:translateY(140%);opacity:0;transition:transform .28s cubic-bezier(.2,.9,.3,1),opacity .22s ease;pointer-events:none}\n.wrap.on{transform:translateY(0);opacity:1;pointer-events:auto}\n.dock{display:flex;flex:0 0 auto;align-items:center;gap:10px;padding:10px 12px;border-radius:22px;\n  background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);\n  backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);\n  box-shadow:0 16px 44px rgba(0,0,0,.28);font-family:\"Microsoft YaHei UI\",system-ui,sans-serif}\n.dock.light{background:rgba(255,255,255,.72);border-color:rgba(0,0,0,.08);box-shadow:0 14px 36px rgba(0,0,0,.16)}\n.it{width:44px;height:44px;border-radius:13px;background:#fff;display:grid;place-items:center;overflow:hidden;\n  cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.22);transition:transform .16s ease;text-decoration:none}\n.it:hover{transform:translateY(-4px) scale(1.06)}\n.it img{width:26px;height:26px;object-fit:contain;display:block}\n.it span{font-size:16px;font-weight:600;color:#262b36}\n.tip{font-size:11px;color:rgba(255,255,255,.75);margin-left:4px;letter-spacing:.5px}\n.dock.light .tip{color:rgba(20,24,32,.55)}\n.handle{position:fixed;left:50%;bottom:5px;width:44px;height:5px;border-radius:3px;transform:translateX(-50%);\n  background:rgba(255,255,255,.45);box-shadow:0 1px 6px rgba(0,0,0,.25);pointer-events:auto;cursor:pointer;\n  transition:background .18s,opacity .18s;opacity:.55}\n.handle:hover{background:rgba(255,255,255,.85);opacity:1}\n\n\n/* ===== 全局收藏菜单（Alt+M） ===== */\n.menu-mask{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,.42);backdrop-filter:blur(0px);-webkit-backdrop-filter:blur(0px);pointer-events:none;opacity:0;transition:opacity .22s ease,backdrop-filter .28s ease;z-index:2147483647;font-family:\"Microsoft YaHei UI\",system-ui,sans-serif}\n.menu-mask.on{opacity:1;pointer-events:auto;backdrop-filter:blur(9px);-webkit-backdrop-filter:blur(9px)}\n.menu-panel{transform:translateY(20px) scale(.93);opacity:0;transition:transform .36s cubic-bezier(.16,1,.3,1),opacity .24s ease;will-change:transform,opacity;width:min(1080px,92vw);height:min(80vh,760px);background:rgba(24,26,32,.97);color:#e7ecf4;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(0,0,0,.5)}\n.menu-head{display:flex;gap:10px;padding:14px 18px;align-items:center}\n.menu-search{flex:1;height:38px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:inherit;padding:0 16px;font-size:14px;outline:none}\n.menu-search::placeholder{color:rgba(255,255,255,.45)}\n.menu-x{width:32px;height:32px;border-radius:50%;border:0;background:rgba(255,255,255,.1);color:inherit;font-size:18px;cursor:pointer}\n.menu-tabs{display:flex;flex-wrap:wrap;gap:8px;padding:0 18px 10px}\n.menu-tab{padding:4px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:transparent;color:inherit;font-size:12.5px;cursor:pointer}\n.menu-tab:hover{background:rgba(255,255,255,.1)}\n.menu-tab.on{background:#3b82f6;border-color:#3b82f6;color:#fff}\n.menu-body{flex:1;min-height:0;overflow-y:auto;padding:6px 18px 16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px 10px;align-content:start}\n.menu-item{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 6px 10px;border-radius:12px;text-decoration:none;color:inherit;font-size:12.5px}\n.menu-item:hover{background:rgba(255,255,255,.08)}\n.menu-item img,.menu-item .ph{width:46px;height:46px;border-radius:12px;object-fit:contain}\n.menu-item .ph{display:grid;place-items:center;background:rgba(255,255,255,.14);font-size:19px;font-weight:600}\n.menu-item span{max-width:96px;text-align:center;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}\n.menu-empty{grid-column:1/-1;color:rgba(255,255,255,.5);font-size:13px;padding:18px 4px}\n.menu-foot{flex:0 0 auto;border-top:1px solid rgba(255,255,255,.1);padding:10px 18px 14px;max-height:34vh;overflow-y:auto}\n.menu-sec{font-size:12px;color:rgba(255,255,255,.5);margin-bottom:8px}\n.menu-dock{display:flex;gap:8px;flex-wrap:wrap}\n.menu-it-sm{width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.92);display:grid;place-items:center;overflow:hidden}\n.menu-it-sm img{width:26px;height:26px;object-fit:contain}\n\n/* 浅色主题（跟随新标签页的深浅） */\n.menu-mask.light .menu-panel{background:rgba(252,252,253,.985);color:#1f2430;border-color:rgba(0,0,0,.08);box-shadow:0 30px 80px rgba(0,0,0,.18)}\n.menu-mask.light .menu-search{background:#fff;border-color:rgba(0,0,0,.1);color:#1f2430}\n.menu-mask.light .menu-search::placeholder{color:rgba(0,0,0,.4)}\n.menu-mask.light .menu-x{background:rgba(0,0,0,.06);color:#1f2430}\n.menu-mask.light .menu-tab{border-color:rgba(0,0,0,.1);color:#1f2430;background:transparent}\n.menu-mask.light .menu-tab:hover{background:rgba(0,0,0,.05)}\n.menu-mask.light .menu-tab.on{background:#3b82f6;border-color:#3b82f6;color:#fff}\n.menu-mask.light .menu-item:hover{background:rgba(0,0,0,.05)}\n.menu-mask.light .menu-item .ph{background:rgba(0,0,0,.07);color:#1f2430}\n.menu-mask.light .menu-empty{color:rgba(0,0,0,.45)}\n.menu-mask.light .menu-foot{border-top-color:rgba(0,0,0,.08)}\n.menu-mask.light .menu-sec{color:rgba(0,0,0,.45)}\n\n.menu-mask.on .menu-panel{transform:none;opacity:1}\n\n.menu-mask.on .menu-panel{transform:none;opacity:1}\n@keyframes mItemIn{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}\n.menu-mask.on .menu-tab{animation:mItemIn .30s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i,0) * 22ms)}\n.menu-mask.on .menu-item{animation:mItemIn .32s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(60ms + var(--i,0) * 16ms)}\n.menu-mask:not(.on) .menu-tab,.menu-mask:not(.on) .menu-item{animation:none}\n@media (prefers-reduced-motion: reduce){.menu-mask,.menu-panel,.menu-tab,.menu-item{transition:none !important;animation:none !important}}\n";
  try {
    var msheet = new CSSStyleSheet();
    msheet.replaceSync(menuCSS);
    sh.adoptedStyleSheets = [msheet];
  } catch (e) {
    var mstyle = document.createElement("style");
    mstyle.textContent = menuCSS;
    sh.appendChild(mstyle);
  }

  var mask = document.createElement("div");
  mask.className = "menu-mask";
  mask.innerHTML = '<div class="menu-panel"><div class="menu-head"><input class="menu-search" placeholder="搜索收藏" autocomplete="off"><button class="menu-x" title="关闭">×</button></div><div class="menu-tabs"></div><div class="menu-body"></div><div class="menu-foot"><div class="menu-sec">Dock 快捷方式</div><div class="menu-dock"></div></div></div>';
  sh.appendChild(mask);
  document.documentElement.appendChild(host);
  try { host.show(); } catch (e) {}

  var panel = mask.querySelector(".menu-panel");
  var input = mask.querySelector(".menu-search");
  var tabs = mask.querySelector(".menu-tabs");
  var body = mask.querySelector(".menu-body");
  var dockRow = mask.querySelector(".menu-dock");
  var data = null, tab = "收藏夹栏";

  function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return ""; } }
  function loadIcons(el) {
    if (!el) return;
    var imgs = Array.prototype.slice.call(el.querySelectorAll("img[data-u]"));
    if (!imgs.length) return;
    var urls = imgs.map(function (i) { return i.getAttribute("data-u"); });
    try {
      chrome.runtime.sendMessage({ type: "sp-icons", urls: urls }, function (res) {
        var icons = (res && res.icons) || {};
        imgs.forEach(function (img) {
          var u = img.getAttribute("data-u");
          if (icons[u]) { img.onerror = null; img.src = icons[u]; }
        });
      });
    } catch (e) {}
  }
  function label(d) { if (d === "收藏夹栏") return "收藏夹栏"; if (d.indexOf("收藏夹栏 / ") === 0) return d.slice(7); return d; }
  function render() {
    var q = (input.value || "").trim().toLowerCase();
    var list = data || [];
    var dirs = [], seen = {};
    list.forEach(function (it) { if (!seen[it.dir]) { seen[it.dir] = 1; dirs.push(it.dir); } });
    var bi = dirs.indexOf("收藏夹栏"); if (bi > 0) { dirs.splice(bi, 1); dirs.unshift("收藏夹栏"); }
    if (dirs.indexOf(tab) < 0) tab = dirs[0] || "收藏夹栏";
    tabs.innerHTML = "";
    dirs.forEach(function (d) {
      var n = list.filter(function (it) { return it.dir === d; }).length;
      var b = document.createElement("button");
      b.className = "menu-tab" + (!q && d === tab ? " on" : "");
      b.textContent = label(d) + " " + n;
      b.style.setProperty("--i", String(dirs.indexOf(d)));
      b.onclick = function (ev) { ev.stopPropagation(); tab = d; render(); };
      tabs.appendChild(b);
    });
    var items = list.filter(function (it) {
      if (q && (it.name + " " + it.url).toLowerCase().indexOf(q) < 0) return false;
      return q ? true : it.dir === tab;
    });
    body.innerHTML = "";
    if (!items.length) { var e = document.createElement("div"); e.className = "menu-empty"; e.textContent = "没有匹配的收藏"; body.appendChild(e); }
    items.slice(0, 120).forEach(function (it, idx) {
      var a = document.createElement("div");
      a.className = "menu-item"; a.setAttribute("role", "link"); a.tabIndex = 0;
      a.style.setProperty("--i", String(Math.min(idx, 24))); a.title = it.name + "  " + it.url;
      var img = document.createElement("img");
      img.setAttribute("data-u", it.url);
      img.src = hostOf(it.url) ? "https://" + hostOf(it.url) + "/favicon.ico" : "";
      img.onerror = function () { var d = document.createElement("div"); d.className = "ph"; d.textContent = (it.name || "?").slice(0, 1); this.replaceWith(d); };
      var sp = document.createElement("span"); sp.textContent = it.name || hostOf(it.url);
      a.appendChild(img); a.appendChild(sp);
      a.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        window.open(it.url, "_blank", "noopener");
      };
      a.onkeydown = function (ev) { if (ev.key === "Enter") a.onclick(ev); };
      body.appendChild(a);
    });
    loadIcons(body);
  }
  function show() {
    if (host.style.visibility === "hidden") { window.__spMenuPending = true; return; }
    try {
      chrome.storage.local.get("spUi", function (r) {
        var light = (!r || !r.spUi) ? true : !!r.spUi.light;
        mask.classList.toggle("light", light);
      });
    } catch (e) {}
    mask.classList.add("on");
    if (data) { render(); }
    else {
      chrome.runtime.sendMessage({ type: "sp-get-bookmarks" }, function (res) { data = (res && res.items) || []; render(); });
    }
    try {
      chrome.storage.local.get("spDock", function (r) {
        var items = ((r && r.spDock && r.spDock.items) || []).slice(0, 12);
        dockRow.innerHTML = "";
        items.forEach(function (s) {
          var a = document.createElement("div"); a.className = "menu-it-sm"; a.title = s.name; a.setAttribute("role", "link");
          var im = document.createElement("img"); im.src = s.icon || ("https://" + hostOf(s.url) + "/favicon.ico");
          im.onerror = function () { this.style.display = "none"; };
          a.appendChild(im);
          a.onclick = function (ev) { ev.preventDefault(); window.open(s.url, "_blank", "noopener"); };
          dockRow.appendChild(a);
        });
      });
    } catch (e) {}
    setTimeout(function () { input.focus(); }, 60);
  }
  function hide() { mask.classList.remove("on"); }
  mask.addEventListener("click", function (e) { if (e.target === mask) hide(); });
  document.addEventListener("pointerdown", function (e) {
    if (!mask.classList.contains("on")) return;
    var path = e.composedPath ? e.composedPath() : [];
    if (path.indexOf(panel) >= 0) return;
    if (panel.contains(e.target)) return;
    hide();
  }, true);
  mask.querySelector(".menu-x").onclick = hide;
  input.addEventListener("input", render);
  input.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); }, true);
  chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
  if (m && m.type === "sp-open-menu") { try { show(); } catch (e) {} try { sendResponse({ ok: true }); } catch (e) {} return true; }
});
  show();
})();
