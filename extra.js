
(function () {
  var SP = window.__sp;
  if (!SP) return;
  var S = SP.S;
  var $ = function (id) { return document.getElementById(id); };

  /* 所有默认字段已收口到 modules/core.js 的 DEF；这里只做兜底补齐 */
  var DEF_CORE = window.SPCore && window.SPCore.DEF;
  if (DEF_CORE) {
    Object.keys(DEF_CORE).forEach(function (k) { if (S[k] === undefined) S[k] = DEF_CORE[k]; });
  }
  SP.save();
  /* 主 IIFE 之外的模块（正在播放/WE）通过 __sp 访问设置行工厂 */
  try { SP.mkRow = mkRow; } catch (e) {}

  /*
   * 模块实例化。
   * modules/*.js 在 index.html 中先于 extra.js 加载，只定义 init(ctx)，不执行逻辑。
   * 这里统一传入共享依赖，后续调用点通过 modXxx 访问，避免模块直接依赖 extra.js 闭包。
   */
  var MODULES = window.SPModules || {};
  var modWeather = MODULES.weather ? MODULES.weather.init({ S: S, $: $, persist: persist }) : null;
  var modNotes = MODULES.notes ? MODULES.notes.init({ S: S, $: $, SP: SP, persist: persist, applyVars: applyNotePin, bus: window.SPModules && window.SPModules.busApi }) : null;
  var modHotkeys = MODULES.hotkeys ? MODULES.hotkeys.init({ S: S, $: $ }) : null;
  var modSearchPrefix = MODULES.searchPrefix ? MODULES.searchPrefix.init({ S: S, $: $, SP: SP, persist: persist }) : null;
  var modCtxMenu = MODULES.ctxMenu ? MODULES.ctxMenu.init({ S: S, $: $, SP: SP, persist: persist, addToMenu: addToMenu }) : null;
  var modSlideshow = MODULES.slideshow && MODULES.idb && MODULES.idb.api
    ? MODULES.slideshow.init({ S: S, SP: SP, persist: persist, appendIndexed: MODULES.idb.api.appendIndexed })
    : null;
  var modBookmarks = MODULES.bookmarks ? MODULES.bookmarks.init({ S: S, SP: SP, persist: persist, hasUrl: hasUrl }) : null;
  var modDockDensity = MODULES.dockDensity ? MODULES.dockDensity.init({ $: $ }) : null;

  var syncers = [];
  function persist() {
    SP.save();
  }
  /* 提交时只通知当前选项的使用方，滑动期间由 previewSetting 单独处理。 */
  function onChange(key) {
    switch (key) {
      case "glassMode": body.classList.toggle("glass-flat", S.glassMode === "flat"); break;
      case "glass": applyPanelBlur(); break;
      case "monet": case "monetVariant": applyMonet(); break;
      case "searchStyle": case "searchWeight": case "searchPos": applySearch(); break;
      case "clipHistory": if (SP.setClipWatch) SP.setClipWatch(S.clipHistory); break;
      case "showWeather": case "city":
        syncTimers();
        if (modWeather) modWeather.load(true);
        break;
      case "showNotes": if (modNotes) modNotes.render(); break;
      case "showSeconds": case "blinkColon": case "showLunar": SP.paintClock(); break;
      case "slideshow": case "slideSec": if (modSlideshow) modSlideshow.start(); break;
      case "dockLimit": case "dockMenu": applyOverflow(); break;
      case "dockSize": case "dockSize2": case "dockSize3": if (SP.applyDock) SP.applyDock(); break;
      case "freeLayout": applyLayoutMode(); break;
      case "intro": applyIntro(); break;
      case "memSave": syncTimers(); break;
      case "weQuality":
        if (window.__spSetWeQuality) window.__spSetWeQuality();
        SP.toast("WE 性能档位已切换（固定 30fps，下次加载生效）");
        break;
    }
  }

  /* ---------------- 变量 ---------------- */
  function hexLum(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
    if (!m) return 1;
    var r = parseInt(m[1], 16) / 255, g = parseInt(m[2], 16) / 255, b = parseInt(m[3], 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  var body = document.body;
  function applyWeatherColor(r) {
    if (S.fgWeather) {
      r.setProperty("--fg-weather", S.fgWeather);
      r.setProperty("--fg-weather-shadow", hexLum(S.fgWeather) > 0.6
        ? "0 2px 14px rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.35)"
        : "0 2px 16px rgba(255,255,255,.85), 0 1px 3px rgba(255,255,255,.6)");
      body.classList.add("weather-fg");
    } else {
      r.removeProperty("--fg-weather");
      r.removeProperty("--fg-weather-shadow");
      body.classList.remove("weather-fg");
    }
  }
  function applyNotePin() {
    body.classList.toggle("notes-pinned", !!S.notesPinned);
    var pinBtn = $("notePin");
    if (pinBtn) {
      pinBtn.classList.toggle("on", !!S.notesPinned);
      pinBtn.title = S.notesPinned ? "已固定置顶（点击取消）" : "固定置顶";
      pinBtn.setAttribute("aria-label", S.notesPinned ? "取消固定便签位置" : "固定便签位置");
    }
  }
  function applyIntro() {
    if (S.intro) {
      /* 只加一次；后续刷新 不能走 else 把正在播放的入场动画移除 */
      if (!body.__introDone) {
        body.classList.add("intro");
        body.__introDone = true;
        /* booting 最晚 1500ms + 24 个图标的延迟 1320ms + 动画 620ms，留余量 */
        setTimeout(function () { body.classList.remove("intro"); }, 3600);
      }
    } else {
      body.classList.remove("intro");
    }
  }
  function applySearch() {
    body.classList.toggle("search-outline", S.searchStyle === "outline");
    body.classList.toggle("search-center", S.searchPos === "center");
    body.classList.toggle("search-top", S.searchPos === "top");
    document.documentElement.style.setProperty("--search-fw", String(S.searchWeight || 400));
  }
  function applyPanelBlur() {
    var panel = document.querySelector(".panel");
    if (!panel) return;
    var filter = "blur(" + S.glass + "px) saturate(150%)";
    panel.style.backdropFilter = filter;
    panel.style.webkitBackdropFilter = filter;
  }
  function applyMonet() {
    if (window.__applyMonet) window.__applyMonet(S.monet !== false && S.monet !== 0);
  }
  function applyLayoutMode() {
    body.classList.toggle("layout-edit", !!S.freeLayout);
    applyLayout();
  }

  /* 首屏和控件预览使用同一组映射。没有实时视觉效果的滑块只更新旁边的数值。 */
  var previews = {
    overlay: function (r) { r.setProperty("--overlay", String(S.overlay / 100)); },
    bgBlur: function (r) {
      r.setProperty("--bg-blur", S.bgBlur + "px");
      body.classList.toggle("bg-blur", (S.bgBlur || 0) > 0);
    },
    searchBorder: function (r) { r.setProperty("--search-bw", (parseInt(S.searchBorder, 10) || 2) + "px"); },
    fgWeather: applyWeatherColor,
    glass: function (r) { r.setProperty("--glass", (S.glass == null ? 15 : S.glass) + "px"); },
    glassSat: function (r) { r.setProperty("--glass-sat", (S.glassSat == null ? 140 : S.glassSat) + "%"); },
    glassBright: function (r) { r.setProperty("--glass-bright", String((S.glassBright == null ? 100 : S.glassBright) / 100)); },
    glassBorder: function (r) { r.setProperty("--glass-border-a", String((S.glassBorder == null ? 18 : S.glassBorder) / 100)); },
    glassFill: function (r) { r.setProperty("--glass-fill-a", String((S.glassFill == null ? 0 : S.glassFill) / 100)); },
    frostTextInk: function (r) {
      r.setProperty("--frost-custom-ink", /^#fff(?:fff)?$/i.test(S.frostTextInk) ? "" : S.frostTextInk || "");
      r.setProperty("--frost-ink", S.frostTextInk || "#ffffff");
      if (!S.frostIconInk) r.setProperty("--frost-icon", S.frostTextInk || "#ffffff");
    },
    frostIconInk: function (r) {
      r.setProperty("--frost-custom-icon", /^#fff(?:fff)?$/i.test(S.frostIconInk) ? "" : S.frostIconInk || "");
      r.setProperty("--frost-icon", S.frostIconInk || S.frostTextInk || "#ffffff");
    }
  };
  function previewSetting(key) {
    if (previews[key]) previews[key](document.documentElement.style);
  }
  function applyVars() {
    Object.keys(previews).forEach(previewSetting);
    body.classList.toggle("glass-flat", S.glassMode === "flat");
    applyMonet();
    applySearch();
    applyNotePin();
    applyPanelBlur();
    applyLayoutMode();
    applyIntro();
    if (modNotes) modNotes.render();
    syncTimers();
  }

  /* ---------------- 布局拖动（已拆到 modules/layout.js，2.43.80） ---------------- */
  var modLayout = MODULES.layout ? MODULES.layout.init({ S: S, $: $, persist: persist }) : null;
  function applyLayout() { if (modLayout) modLayout.applyLayout(); }
  function enableDrag() { if (modLayout) modLayout.enableDrag(); }

  /* ---------------- 控件 ---------------- */
  function mkRow(label) {
    var row = document.createElement("div"); row.className = "row";
    var lab = document.createElement("span"); lab.className = "lab"; lab.textContent = label;
    row.appendChild(lab);
    for (var i = 1; i < arguments.length; i++) row.appendChild(arguments[i]);
    return row;
  }
  function watchDock() {
    var dock = $("dock");
    if (!dock) return;
    modDockDensity && modDockDensity.update();
    if (window.MutationObserver) {
      new MutationObserver(function () { modDockDensity && modDockDensity.update(); }).observe(dock, { childList: true });
    }
  }

  /* ---------------- 省内存与按需定时守护（已拆到 modules/mem-guard.js） ---------------- */
  var modMemGuard = MODULES.memGuard
    ? MODULES.memGuard.init({ S: S, SP: SP, $: $, modWeather: modWeather })
    : null;
  function syncTimers() { if (modMemGuard) modMemGuard.syncTimers(); }
  function bindMemory() { if (modMemGuard) modMemGuard.bindMemory(); }
  /* ---------------- Dock 首位菜单 ---------------- */
  var applying = false;
  function dockLimit() {
    return Math.max(4, Math.min(24, parseInt(S.dockLimit, 10) || 11));
  }
  function addToMenu(name, url) {
    S.menuLinks = S.menuLinks || [];
    for (var i = 0; i < S.menuLinks.length; i++) {
      if (S.menuLinks[i].url === url) { SP.toast("已在菜单里：" + name); return false; }
    }
    S.menuLinks.push({ name: name, url: url });
    persist(); applyOverflow();
    SP.toast("已放入菜单：" + name);
    return true;
  }

  var HD_CANDS = ["/apple-touch-icon.png", "/apple-touch-icon-precomposed.png", "/favicon.ico"];
  function hdKey(url) { try { return "hi:" + new URL(url).hostname; } catch (e) { return ""; } }
  function blobToDataUrl(b) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(b);
    });
  }
  function fetchWithTimeout(u, ms) {
    return new Promise(function (res, rej) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; rej(new Error("timeout")); } }, ms);
      fetch(u, { cache: "force-cache", credentials: "omit" }).then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.blob();
      }).then(function (b) {
        if (done) return;
        done = true; clearTimeout(timer); res(b);
      }, function (e) {
        if (done) return;
        done = true; clearTimeout(timer); rej(e);
      });
    });
  }
  function upgradeIcon(img, url) {
    if (window.SP_EDITION === "store") return;
    var key = hdKey(url);
    if (!key) return;
    var apply = function (dataUrl) {
      if (!dataUrl) return;
      var probe = new Image();
      probe.onload = function () { if (probe.naturalWidth > (img.naturalWidth || 0)) img.src = dataUrl; };
      probe.src = dataUrl;
    };
    SP.idbGet(key).then(function (cached) { if (cached) { apply(cached); return; } }, function () {});
    (function tryNext(i) {
      if (i >= HD_CANDS.length) return;
      var host = key.slice(3);
      fetchWithTimeout("https://" + host + HD_CANDS[i], 1600).then(blobToDataUrl).then(function (dataUrl) {
        if (!dataUrl) throw new Error("empty");
        SP.idbPut(key, dataUrl);
        apply(dataUrl);
      }).catch(function () { tryNext(i + 1); });
    })(0);
  }

  function iconFor(url) {
    for (var i = 0; i < (S.shortcuts || []).length; i++) {
      if (S.shortcuts[i].url === url && S.shortcuts[i].icon) return S.shortcuts[i].icon;
    }
    // 优先用浏览器自带的收藏夹图标缓存（需要 favicon 权限）
    try {
      if (window.chrome && chrome.runtime && chrome.runtime.getURL && /^https?:/i.test(url)) {
        return chrome.runtime.getURL("/_favicon/?pageUrl=" + encodeURIComponent(url) + "&size=128");
      }
    } catch (e) {}
    var h = SP.hostOf(url);
    return h ? ("https://" + h + "/favicon.ico") : "";
  }

  var dockMO = null;
  function syncIntroDelay() {
    var dock = $("dock");
    if (!dock) return;
    var n = dock.querySelectorAll(".tile").length;
    var add = dock.querySelector(".addbtn");
    if (add) add.style.animationDelay = (n * 0.07).toFixed(3) + "s";
    var more = dock.querySelector(".morebtn");
    if (more) more.style.animationDelay = "0s";
  }
  function applyOverflow() {
    var dock = $("dock");
    if (!dock) return;
    var tiles = [].slice.call(dock.querySelectorAll(".tile"));
    var lim = dockLimit();
    var over = tiles.length > lim;
    var needMenu = !!S.dockMenu || over;
    syncIntroDelay();
    var btn = dock.querySelector(".morebtn");

    var hiddenOk = tiles.every(function (t, i) {
      return t.classList.contains("dock-hidden") === (over && i >= lim);
    });
    // 状态没变就不动 DOM，避免自身触发 MutationObserver 造成重建循环
    if (needMenu && btn && hiddenOk && btn.__lim === lim && btn.__over === over) {
      modDockDensity && modDockDensity.update();
      return;
    }

    if (dockMO) dockMO.disconnect();
    tiles.forEach(function (t, i) { t.classList.toggle("dock-hidden", over && i >= lim); });
    if (btn) btn.remove();
    if (needMenu) {
      var b = document.createElement("div");
      b.className = "morebtn";
      b.textContent = "";
      b.title = S.dockMenu ? "菜单" : ("还有 " + (tiles.length - lim) + " 个");
      b.setAttribute("role", "button");
      b.setAttribute("tabindex", "0");
      b.setAttribute("aria-label", S.dockMenu ? "打开 Dock 收藏菜单" : "展开更多快捷方式");
      b.__lim = lim;
      b.__over = over;
      b.onclick = function (ev) { ev.stopPropagation(); openAppMenu(); };
      b.addEventListener("pointerdown", function (ev) {
        if (ev.button !== 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        openAppMenu();
      });
      dock.insertBefore(b, dock.firstChild);
    }
    modDockDensity && modDockDensity.update();
    if (dockMO) dockMO.observe(dock, { childList: true });
  }

  function amItem(name, url, icon) {
    var a = document.createElement("a");
    a.className = "am-item";
    a.href = url;
    a.title = name + "  " + url;
    if (icon) {
      var im = document.createElement("img");
      im.src = icon;
      im.onerror = function () { var d = document.createElement("div"); d.className = "ph"; d.textContent = (name || "?").slice(0, 1); this.replaceWith(d); };
      im.onload = function () { try { if (im.naturalWidth && im.naturalWidth < 64) upgradeIcon(im, url); } catch (e) {} };
      a.appendChild(im);
    } else {
      var ph = document.createElement("div");
      ph.className = "ph";
      ph.textContent = (name || "?").slice(0, 1);
      a.appendChild(ph);
    }
    var sp = document.createElement("span");
    sp.textContent = name;
    a.appendChild(sp);
    return a;
  }

  function fillGrid(gridEl, list, iconOf) {
    gridEl.innerHTML = "";
    list.forEach(function (it, idx) {
      var node = amItem(it.name, it.url, iconOf ? iconOf(it) : "");
      node.dataset.url = it.url;
      node.style.setProperty("--i", idx);
      gridEl.appendChild(node);
    });
    if (!list.length) {
      var d = document.createElement("div");
      d.className = "am-empty";
      d.textContent = "（空）用右键「放入首位菜单」或设置里添加";
      gridEl.appendChild(d);
    }
  }

  var bmInited = false;
  var siteKey = (window.SPCore && window.SPCore.siteKey) || function (u) { return String(u || "").toLowerCase(); };
  function normU(u) { try { var x = new URL(u); return (x.origin + x.pathname.replace(/\/$/, "") + x.search).toLowerCase(); } catch (e) { return String(u || "").toLowerCase(); } }
  function hasUrl(u) {
    var k = siteKey(u);
    return (S.shortcuts || []).some(function (s) { return siteKey(s.url) === k; });
  }
  function hasMenuUrl(u) {
    var k = normU(u);
    return (S.menuLinks || []).some(function (s) { return normU(s.url) === k; });
  }
  function showCtx(ev, items) {
    var menu = $("ctxmenu");
    if (!menu) return;
    ev.preventDefault();
    menu.innerHTML = "";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.textContent = it[0];
      if (it[2]) b.className = "danger";
      b.onclick = function () { menu.classList.remove("on"); it[1](); };
      menu.appendChild(b);
    });
    menu.style.left = Math.min(ev.clientX, window.innerWidth - 190) + "px";
    menu.style.top = Math.min(ev.clientY, window.innerHeight - 260) + "px";
    menu.style.zIndex = "120";   // 菜单面板 z-index 70，右键菜单要盖在它上面
    menu.classList.add("on");
  }

  // 自动把浏览器书签导入菜单栏；用户删掉的会记进 bmSkip，不再自动加回
  function autoBookmarksIntoMenu(cb) {
    if (!(window.chrome && chrome.bookmarks && chrome.bookmarks.getTree)) { if (cb) cb(0); return; }
    chrome.bookmarks.getTree(function (tree) {
      var out = [];
      function walk(n, path) {
        if (!n) return;
        if (n.url && /^https?:/i.test(n.url)) {
          out.push({ node: n, dir: path.length ? path.join(" / ") : "收藏夹栏" });
          return;
        }
        var p = path;
        if (n.id === "1") p = ["收藏夹栏"];
        else if (n.id === "2") p = ["其他收藏夹"];
        else if (n.title) p = path.concat(n.title);
        (n.children || []).forEach(function (c) { walk(c, p); });
      }
      ((tree && tree[0] && tree[0].children) || []).forEach(function (c) { walk(c, []); });
      S.menuLinks = S.menuLinks || [];
      var skip = S.bmSkip || [];
      var seen = {};
      S.menuLinks.forEach(function (m) { seen[normU(m.url)] = 1; });
      skip.forEach(function (u) { seen[u] = 1; });
      var added = 0, changedDir = 0, cap = 500;
      // 已有条目也要更新所在分类（早期版本导入的没有 dir 或分类已变）
      var byUrl = {};
      S.menuLinks.forEach(function (m) { byUrl[normU(m.url)] = m; });
      out.forEach(function (item) {
        var n = item.node;
        var k = normU(n.url);
        var dir = item.dir || "收藏夹栏";
        if (byUrl[k]) {
          if (byUrl[k].dir !== dir) { byUrl[k].dir = dir; changedDir++; }
          return;
        }
        if (added >= cap) return;
        seen[k] = 1;
        var nm = (n.title || "").trim().slice(0, 40);
        if (!nm) { try { nm = new URL(n.url).hostname.replace(/^www\./, ""); } catch (e) { nm = "书签"; } }
        var obj = { name: nm, url: n.url, fromBookmark: true, dir: dir };
        S.menuLinks.push(obj);
        byUrl[k] = obj;
        added++;
      });
      if (added || changedDir) persist();
      bmInited = true;
      window.__bmStat = { total: out.length, added: added, fixed: changedDir, menu: (S.menuLinks || []).length, gen: Date.now() };
      updateBmStat();
      if (cb) cb(added);
    });
  }
  function updateBmStat() {
    var el = $("amStat");
    if (!el) return;
    var st = window.__bmStat;
    if (!st) { el.textContent = ""; return; }
    el.textContent = "收藏夹 " + st.total + " 条 · 菜单 " + st.menu + " 条";
  }

  function addDockFromMenu(l) {
    if (hasUrl(l.url)) { SP.toast("已经在 Dock 里了"); return; }
    S.shortcuts.push({ name: l.name, url: l.url, fromBookmark: true });
    persist(); SP.paintDock();
    try { SP.syncGlobalDock && SP.syncGlobalDock(); } catch (e) {}
    renderAppMenu(($("amSearch") && $("amSearch").value) || "");
    SP.toast("已加入 Dock：" + l.name);
  }

  function renderAppMenu(filter) {
    var q = (filter || "").trim().toLowerCase();
    var mine = (S.menuLinks || []).filter(function (l) { return !q || (l.name + " " + l.url).toLowerCase().indexOf(q) >= 0; });
    var dock = (S.shortcuts || []).filter(function (s) { return !q || (s.name + " " + s.url).toLowerCase().indexOf(q) >= 0; });
    renderMineGrouped(mine);
    fillGrid($("amGridDock"), dock, function (s) { return s.icon || iconFor(s.url); });
    bindMenuCtx();
  }

  var amTab = "收藏夹栏";
  function renderMineGrouped(list) {
    var wrap = $("amMineWrap");
    if (!wrap) return;
    var q = (($("amSearch") && $("amSearch").value) || "").trim().toLowerCase();
    var filtering = !!q;

    // 所有分类（按路径字符串去重），收藏夹栏排最前
    var dirs = [], seenDir = {};
    list.forEach(function (l) {
      var d = l.dir || "收藏夹栏";
      if (!seenDir[d]) { seenDir[d] = 1; dirs.push(d); }
    });
    // 收藏夹栏置顶，其余保持收藏夹里的原始顺序
    var barIdx = dirs.indexOf("收藏夹栏");
    if (barIdx > 0) { dirs.splice(barIdx, 1); dirs.unshift("收藏夹栏"); }
    if (dirs.indexOf(amTab) < 0) amTab = dirs[0] || "收藏夹栏";

    function tabLabel(d) {
      if (d === "收藏夹栏") return "收藏夹栏";
      if (d.indexOf("收藏夹栏 / ") === 0) return d.slice(7);
      return d;
    }
    wrap.innerHTML = "";

    // 顶部一行分类
    var tabs = document.createElement("div");
    tabs.className = "am-tabs";
    dirs.forEach(function (d) {
      var n = list.filter(function (l) { return (l.dir || "收藏夹栏") === d; }).length;
      var b = document.createElement("button");
      b.className = "am-tab" + (!filtering && d === amTab ? " on" : "");
      b.textContent = tabLabel(d) + " " + n;
      b.onclick = function (ev) {
        ev.stopPropagation();
        amTab = d;
        renderMineGrouped(list);
        bindMenuCtx();
      };
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    // 内容：搜索时跨分类显示，否则只显示当前分类
    var items = list.filter(function (l) {
      var d = l.dir || "收藏夹栏";
      if (filtering) return true;
      return d === amTab;
    });
    if (items.length) {
      var g = document.createElement("div");
      g.className = "am-grid";
      fillGrid(g, items, function (l) { return iconFor(l.url); });
      wrap.appendChild(g);
    } else {
      var empty = document.createElement("div");
      empty.className = "am-empty";
      empty.textContent = "这个分类下没有网站";
      wrap.appendChild(empty);
    }
  }

  function bindMenuCtx() {
    var grid = $("amMineWrap");
    if (!grid) return;
    Array.prototype.forEach.call(grid.querySelectorAll(".am-item"), function (a) {
      if (a.__ctx) return;
      a.__ctx = true;
      a.addEventListener("contextmenu", function (ev) {
        var url = a.dataset.url, l = null, idx = -1;
        (S.menuLinks || []).forEach(function (m, k) { if (m.url === url) { l = m; idx = k; } });
        if (!l) return;
        showCtx(ev, [
          ["打开链接", function () { location.href = l.url; }],
          ["加入 Dock", function () { addDockFromMenu(l); }],
          ["从菜单移除", function () {
            var removed = S.menuLinks.splice(idx, 1)[0];
            S.bmSkip = S.bmSkip || [];
            if (removed && removed.fromBookmark) S.bmSkip.push(normU(removed.url));
            persist();
            renderAppMenu(($("amSearch") && $("amSearch").value) || "");
            SP.toast("已从菜单移除（不会再自动导入）");
          }, true]
        ]);
      });
    });
  }

  // 启动即同步一次，之后书签有增减也自动更新菜单
  setTimeout(function () { try { autoBookmarksIntoMenu(); } catch (e) {} }, 1200);
  try {
    if (window.chrome && chrome.bookmarks && chrome.bookmarks.onCreated) {
      var bmTimer = null;
      var bmSync = function () {
        clearTimeout(bmTimer);
        bmTimer = setTimeout(function () {
          autoBookmarksIntoMenu(function (n) {
            if (n && $("appmenu") && $("appmenu").classList.contains("on")) renderAppMenu(($("amSearch") && $("amSearch").value) || "");
          });
        }, 800);
      };
      chrome.bookmarks.onCreated.addListener(bmSync);
      chrome.bookmarks.onRemoved.addListener(bmSync);
      chrome.bookmarks.onChanged.addListener(bmSync);
      if (chrome.bookmarks.onMoved) chrome.bookmarks.onMoved.addListener(bmSync);
      if (chrome.bookmarks.onImportEnded) chrome.bookmarks.onImportEnded.addListener(bmSync);
      var bmFocusTimer = null;
      var bmFocusSync = function () {
        clearTimeout(bmFocusTimer);
        bmFocusTimer = setTimeout(function () {
          autoBookmarksIntoMenu(function (n) {
            if (n) {
              if ($("appmenu") && $("appmenu").classList.contains("on")) renderAppMenu(($("amSearch") && $("amSearch").value) || "");
              SP.toast("已同步 " + n + " 个新书签");
            }
          });
        }, 1200);
      };
      window.addEventListener("focus", bmFocusSync);
    }
  } catch (e) {}

  function bindSyncBtn() {
    var b = $("amSync");
    if (!b || b.__on) return;
    b.__on = true;
    b.onclick = function (ev) {
      ev.stopPropagation();
      autoBookmarksIntoMenu(function (n) {
        renderAppMenu(($("amSearch") && $("amSearch").value) || "");
        SP.toast(n ? ("已导入 " + n + " 个新书签") : "书签已是最新");
      });
    };
  }

  var lastMenuOpenAt = 0;
  var menuClosedAt = 0;
  function openAppMenu(fromMessage) {
    var box = $("appmenu");
    if (!box) return;
    var now = Date.now();
    // 已经打开时，短时间内的重复触发（pointerdown + click）直接忽略
    if (box.classList.contains("on") && now - lastMenuOpenAt < 600) return;
    // 只拦截「后台消息」的迟到重试；用户主动点 ☰ 不受影响
    if (fromMessage && !box.classList.contains("on") && now - menuClosedAt < 900) return;
    lastMenuOpenAt = now;
    menuClosedAt = 0;
    var m = $("moremenu");
    if (m) m.classList.remove("on");
    bindSyncBtn();
    updateBmStat();
    renderAppMenu("");
    autoBookmarksIntoMenu(function (n) { if (n) renderAppMenu(($("amSearch") && $("amSearch").value) || ""); });
    var inp = $("amSearch");
    if (inp) inp.value = "";
    box.classList.remove("closing");
    box.classList.add("on", "anim");
    setTimeout(function () { box.classList.remove("anim"); }, 900);
    setTimeout(function () { if (inp) inp.focus(); }, 60);
  }
  window.__openAppMenu = openAppMenu;
  try {
    if (window.chrome && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
        if (m && m.type === "sp-open-menu") {
          try { openAppMenu(true); } catch (e) {}
          try { sendResponse({ ok: true }); } catch (e) {}
          return true;
        }
      });
    }
  } catch (e) {}
  (function hashMenu() {
    try {
      if (location.hash.indexOf("menu") < 0) return;
      setTimeout(function () { try { openAppMenu(); history.replaceState(null, "", location.pathname); } catch (e) {} }, 900);
    } catch (e) {}
  })();

  function closeAppMenu() {
    var box = $("appmenu");
    if (!box || !box.classList.contains("on") || box.classList.contains("closing")) return;
    box.classList.add("closing");
    setTimeout(function () { box.classList.remove("on"); box.classList.remove("closing"); menuClosedAt = Date.now(); }, 380);
  }
  function bindAppMenu() {
    var box = $("appmenu");
    if (!box) return;
    var closeBtn = $("amClose");
    if (closeBtn) closeBtn.onclick = closeAppMenu;
    box.addEventListener("click", function (e) { if (e.target === box) closeAppMenu(); });
    var inp = $("amSearch");
    if (inp) inp.addEventListener("input", function () { renderAppMenu(inp.value); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.classList.contains("on")) { closeAppMenu(); e.stopPropagation(); }
    }, true);
  }

  function showMoreMenu(anchor, lim, over) {
    var menu = $("moremenu");
    if (!menu) return;
    if (menu.classList.contains("on")) { menu.classList.remove("on"); return; }
    menu.innerHTML = "";
    function addItem(name, url) {
      var b = document.createElement("button");
      var ic = iconFor(url);
      if (ic) {
        var im = document.createElement("img");
        im.src = ic; im.onerror = function () { this.style.display = "none"; };
        b.appendChild(im);
      }
      var sp = document.createElement("span");
      sp.textContent = name;
      b.appendChild(sp);
      b.onclick = function () { menu.classList.remove("on"); location.href = url; };
      menu.appendChild(b);
    }
    (S.menuLinks || []).forEach(function (l) { addItem(l.name, l.url); });
    if (S.menuLinks && S.menuLinks.length && over) {
      var hr = document.createElement("div");
      hr.style.cssText = "height:1px;margin:5px 6px;background:rgba(255,255,255,.14)";
      menu.appendChild(hr);
    }
    if (over) {
      S.shortcuts.slice(lim).forEach(function (s) {
        var b = document.createElement("button");
        if (s.icon) { var im = document.createElement("img"); im.src = s.icon; b.appendChild(im); }
        var sp = document.createElement("span"); sp.textContent = s.name; b.appendChild(sp);
        b.onclick = function () { menu.classList.remove("on"); location.href = s.url; };
        menu.appendChild(b);
      });
    }
    if (!menu.children.length) {
      var tip = document.createElement("button");
      tip.textContent = "还没有配置链接（设置 → 菜单按钮）";
      tip.style.opacity = ".6";
      tip.onclick = function () { menu.classList.remove("on"); SP.openPanel(); };
      menu.appendChild(tip);
    }
    var r = anchor.getBoundingClientRect();
    menu.classList.add("on");
    var mw = menu.offsetWidth, mh = menu.offsetHeight;
    menu.style.left = Math.max(10, Math.min(r.left, window.innerWidth - mw - 10)) + "px";
    menu.style.top = Math.max(10, r.top - mh - 12) + "px";
  }

  function watchDock2() {
    var dock = $("dock");
    if (!dock) return;
    applyOverflow();
    bindAppMenu();
    if (window.MutationObserver) {
      dockMO = new MutationObserver(function () { setTimeout(applyOverflow, 0); });
      dockMO.observe(dock, { childList: true });
    }
    document.addEventListener("pointerdown", function (e) {
      var m = $("moremenu");
      if (m && m.classList.contains("on") && !m.contains(e.target)) m.classList.remove("on");
    }, true);
  }

  /* 设置面板已拆到 modules/settings.js */
  var modSettings = window.SPModules && window.SPModules.settings
    ? window.SPModules.settings.init({
        S: S, $: $, SP: SP, persist: persist, syncers: syncers,
        preview: previewSetting, onChange: onChange, applyLayout: applyLayout, applyOverflow: applyOverflow,
        mkRow: mkRow,
        modSlideshow: modSlideshow, modBookmarks: modBookmarks
      })
    : null;

  function boot() {
    /* 先应用首屏样式：设置面板构建较慢，若排在其后会看到玻璃延迟出现 */
    applyVars();
    modSettings && modSettings.restoreDl();
    /* 设置面板首次打开时也会构建；这里只在首屏稳定后空闲预热，避免长任务阻塞玻璃合成 */
    function warmPanel() {
      if (!modSettings) return;
      modSettings.build();
      modSettings.bindNav();
    }
    setTimeout(function () {
      if (window.requestIdleCallback) window.requestIdleCallback(warmPanel, { timeout: 1500 });
      else warmPanel();
    }, 3000);
    watchDock();
    watchDock2();
    bindMemory();
    ["mGrad", "mAnim", "mImg", "mVid", "useBgFile"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", function () { setTimeout(syncTimers, 50); });
    });
    modNotes && modNotes.bind();
    window.addEventListener("online", function () { if (modWeather) { modWeather.reset(); modWeather.load(true); } });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && S.showWeather && S.city) {
        var stale = !S.wcache || !S.wcache.d || (Date.now() - S.wcache.t > 1800000);
        if (stale && modWeather) modWeather.load(true);
      }
    });
    modCtxMenu && modCtxMenu.bind();
    modHotkeys && modHotkeys.bind();
    modSearchPrefix && modSearchPrefix.bind();
    enableDrag();
    modWeather && modWeather.load(false);
    modSlideshow && modSlideshow.loadPlaylist();
    // 样式、系统主题改变时只同步相关状态，不借用其它控件的刷新。
    if (MODULES.busApi) {
      MODULES.busApi.on("mode:changing", function () { if (modNotes) modNotes.render(); applyLayout(); });
      MODULES.busApi.on("theme:changed", syncTimers);
    }

    // 默认值已在初始化时由 DEF 补齐。齿轮、Dock 等入口共用一次打开同步。
    window.addEventListener("sp:panel-open", function () {
      if (!modSettings) return;
      warmPanel();
      syncers.forEach(function (f) { try { f(); } catch (e) {} });
    });

    // 设置列表每行加「→菜单」按钮
    var listEl = $("list");
    if (listEl && window.MutationObserver) {
      new MutationObserver(function () {
        var rows = listEl.querySelectorAll(".item");
        Array.prototype.forEach.call(rows, function (row, i) {
          if (row.querySelector(".to-menu")) return;
          var del = row.querySelector(".del");
          if (!del || !del.parentNode) return;
          var b = document.createElement("button");
          b.className = "to-menu";
          b.textContent = "→菜单";
          b.style.cssText = "background:none;border:0;color:#8fb4ff;cursor:pointer;font-size:12.5px;padding:0 6px";
          b.onclick = function () {
            var s = S.shortcuts[i];
            if (s) addToMenu(s.name, s.url);
          };
          del.parentNode.insertBefore(b, del);
        });
      }).observe(listEl, { childList: true });
    }

    // 设置面板打开后按需加载 WE 预览。
    window.addEventListener("sp:panel-open", function () {
      setTimeout(function () {
        // 面板打开时再加载 WE 预览图，避免启动期无谓请求
        try { var wa = window.SPModules && window.SPModules.we && window.SPModules.we.api; if (wa && wa.preview) wa.preview(); } catch (e) {}
      }, 30);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();


/* ===== 正在播放（SPlayer 联动，A 胶囊 / B 卡片 两态） ===== */
(function () {
  /* 正在播放 / WE 已拆到 modules/；这里只负责初始化并注入共享依赖 */
  var modNowPlaying = window.SPModules && window.SPModules.nowPlaying
    ? window.SPModules.nowPlaying.init({
        SP: window.__sp,
        S: window.__sp && window.__sp.S,
        mkRow: window.__sp && window.__sp.mkRow
      })
    : null;

  /* 样式二顶部灵动岛已拆到 modules/s2-island.js，复用 modNowPlaying 单路数据与控制 */
  var modS2Island = window.SPModules && window.SPModules.s2Island && modNowPlaying
    ? window.SPModules.s2Island.init({
        S: window.__sp && window.__sp.S,
        nowPlaying: modNowPlaying,
        bus: window.SPModules.busApi
      })
    : null;

  /* 样式三与样式二共享播放器和图标服务。 */
  var modules = window.SPModules;
  if (modules.floating && modules.notesFab && modules.icons.api) {
    var settings = window.__sp.S;
    modules.floating.init({
      S: settings, bus: modules.busApi, player: modNowPlaying,
      makeIcon: modules.icons.api.makeIcon, notes: modules.notesFab.init({ S: settings, bus: modules.busApi })
    });
  }

  /* WE 已拆到 modules/we.js */
  var modWe = window.SPModules && window.SPModules.we
    ? window.SPModules.we.init({
        SP: window.__sp,
        S: window.__sp && window.__sp.S,
        mkRow: window.__sp && window.__sp.mkRow,
        bus: window.SPModules.busApi
      })
    : null;

})();
