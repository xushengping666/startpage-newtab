
(function () {
  var core = window.SPCore;
  var KEY = core.KEY, DEF = core.DEF;
  var S = core.S, objUrl = null;
  var save = core.save, toast = core.toast, syncGlobalDock = core.syncGlobalDock;
  var siteKey = core.siteKey, canonUrl = core.canonUrl;

  var ENG = {
    bing: { n: "必应", u: "https://cn.bing.com/search?q=" },
    baidu: { n: "百度", u: "https://www.baidu.com/s?wd=" },
    google: { n: "谷歌", u: "https://www.google.com/search?q=" },
    zhihu: { n: "知乎", u: "https://www.zhihu.com/search?type=content&q=" },
    taobao: { n: "淘宝", u: "https://s.taobao.com/search?q=" },
    github: { n: "GitHub", u: "https://github.com/search?q=" }
  };
  // 时钟已拆到 modules/clock.js（2.43.72）；此处保留包装供调用点与 __sp 导出使用
  var modClock = window.SPModules && window.SPModules.clock
    ? window.SPModules.clock.init({
        S: S, applyTheme: applyTheme, autoLight: autoLight,
        hosts: {
          clock: document.getElementById("clock"),
          date: document.getElementById("date"),
          simpleTime: document.querySelector("#simpleClock .sc-time"),
          simpleDate: document.querySelector("#simpleClock .sc-date")
        }
      })
    : null;

  /* 组合根：创建事件总线，供模块间通信（notes 订阅 search:focus 等） */
  var appBus = window.SPModules && window.SPModules.bus ? window.SPModules.bus.init() : null;
  if (window.SPModules) {
    Object.defineProperty(window.SPModules, "busApi", { value: appBus, configurable: true });
  }
  /* 壁纸变化 → 对比度刷新；订阅必须在 render/applyBackground 之前完成 */
  if (appBus) appBus.on("wallpaper:changed", function () { refreshContrast(); });
  function paintClock() { if (modClock) modClock.paint(); }

  /* IndexedDB 读写已拆到 modules/idb.js，必须在 wallpaper/icons 初始化之前就绪 */
  var idbApi = (window.SPModules && window.SPModules.idb && window.SPModules.idb.api) || null;
  function idbOpen() { return idbApi ? idbApi.open() : Promise.reject(new Error("idb unavailable")); }
  function idbReset() { if (idbApi) idbApi.reset(); }
  function idbPut(k, val) { return idbApi ? idbApi.put(k, val) : Promise.reject(new Error("idb unavailable")); }
  function idbDel(k) { return idbApi ? idbApi.del(k) : Promise.reject(new Error("idb unavailable")); }
  function idbGet(k) { return idbApi ? idbApi.get(k) : Promise.resolve(null); }

  // 壁纸/背景已拆到 modules/wallpaper.js（2.43.73）
  // 包装保留原函数名，所有调用点与 __sp 导出不变
  var modWallpaper = window.SPModules && window.SPModules.wallpaper
    ? window.SPModules.wallpaper.init({
        S: S, save: save, toast: toast,
        idbGet: idbGet, idbPut: idbPut, idbReset: idbReset,
        refreshContrast: refreshContrast,
        bus: appBus
      })
    : null;
  function applyBackground() { if (modWallpaper) modWallpaper.applyBackground(); }
  function ensurePlaying() { if (modWallpaper) modWallpaper.ensurePlaying(); }
  function playVideoSrc(src) { if (modWallpaper) modWallpaper.playVideoSrc(src); }

  window.__spApplyBg = function () { try { applyBackground(); } catch (e) {} };

  // 图标已拆到 modules/icons.js（2.43.77）；包装保留原函数名与返回值
  // 既有死变量（全仓无引用），按原状保留
  var AUTO_ALL_ICONS = false;
  var modIcons = window.SPModules && window.SPModules.icons
    ? window.SPModules.icons.init({
        S: S, DEF: DEF, save: save,
        idbGet: idbGet, idbPut: idbPut,
        paintDock: paintDock, openPanel: openPanel
      })
    : null;
  function makeIcon(s) {
    if (modIcons) return modIcons.makeIcon(s);
    var d = document.createElement("div"); d.className = "icon"; return d;
  }
  function fetchIconFor(s) {
    return modIcons ? modIcons.fetchIconFor(s) : Promise.reject(new Error("icons-unavailable"));
  }
  function refreshSiteIcons() { if (modIcons) modIcons.refreshSiteIcons(); }
  function normalizeIcons() { if (modIcons) modIcons.normalizeIcons(); }
  function hostOf(u) { return modIcons ? modIcons.hostOf(u) : ""; }
  // Dock 渲染/尺寸已拆到 modules/dock-ui.js（2.43.78）
  // invalidateMagnify 必须是惰性闭包：modDockMagnify 在 app.js 后段才初始化
  // 注意：icons 只能在异步回调里调用 paintDock，modDockUi 赋值前同步调用会静默不渲染
  var modDockUi = window.SPModules && window.SPModules.dockUi
    ? window.SPModules.dockUi.init({
        S: S,
        makeIcon: makeIcon,
        openPanel: openPanel,
        invalidateMagnify: function () { if (modDockMagnify) modDockMagnify.invalidate(); }
      })
    : null;
  function paintDock() {
    if (modDockUi) modDockUi.paintDock();
    if (isStyle2()) renderSimpleApps(true);
    else saRenderedSig = "";
    if (appBus) appBus.emit("shortcuts:changed", { count: (S.shortcuts || []).length });
  }
  function applyDock() { if (modDockUi) modDockUi.applyDock(); }

  var FONTS = {
    system: '"Microsoft YaHei UI","Microsoft YaHei","Segoe UI",system-ui,sans-serif',
    segvar: '"Segoe UI Variable Display","Segoe UI Variable Text","Segoe UI",sans-serif',
    segoe: '"Segoe UI","Segoe UI Semilight",Tahoma,sans-serif',
    bahnschrift: 'Bahnschrift,"Segoe UI",sans-serif',
    candara: 'Candara,"Segoe UI",sans-serif',
    yahei: '"Microsoft YaHei UI Light","Microsoft YaHei","微软雅黑 Light",sans-serif',
    dengxian: 'DengXian,"等线",sans-serif',
    helvetica: '"Helvetica Neue",Helvetica,Arial,sans-serif',
    georgia: 'Georgia,"Times New Roman",serif',
    consolas: 'Consolas,Menlo,monospace'
  };

  // 主题已拆到 modules/theme.js（2.43.72）；FONTS 就绪后再初始化
  var modTheme = window.SPModules && window.SPModules.theme
    ? window.SPModules.theme.init({ S: S, save: save, FONTS: FONTS, withReveal: withReveal })
    : null;

  function sampleLum(el, rect) {
    return new Promise(function (res) {
      try {
        var vw = window.innerWidth, vh = window.innerHeight;
        var sw = el.videoWidth || el.naturalWidth || 0;
        var sh = el.videoHeight || el.naturalHeight || 0;
        if (!sw || !sh) return res(null);
        var scale = Math.max(vw / sw, vh / sh);
        var dw = sw * scale, dh = sh * scale;
        var ox = (vw - dw) / 2, oy = (vh - dh) / 2;
        var sx = Math.max(0, (rect.left - ox) / scale);
        var sy = Math.max(0, (rect.top - oy) / scale);
        var sWidth = Math.min(sw - sx, Math.max(1, rect.width / scale));
        var sHeight = Math.min(sh - sy, Math.max(1, rect.height / scale));
        var cv = document.createElement("canvas");
        cv.width = 40; cv.height = 14;
        var ctx = cv.getContext("2d");
        ctx.drawImage(el, sx, sy, sWidth, sHeight, 0, 0, 40, 14);
        var d = ctx.getImageData(0, 0, 40, 14).data;
        var sum = 0, n = 0;
        for (var i = 0; i < d.length; i += 4) {
          sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
          n++;
        }
        res(n ? sum / n : null);
      } catch (e) { res(null); }
    });
  }

  window.addEventListener("blur", function () {
    document.body.classList.add("window-blur");
    var vb = document.getElementById("bgvideo");
    if (vb && !vb.paused) { vb.dataset.wasPlaying = "1"; vb.pause(); }
  });
  window.addEventListener("focus", function () {
    document.body.classList.remove("window-blur");
    var vb = document.getElementById("bgvideo");
    setTimeout(ensurePlaying, 150);
    if (vb && vb.dataset.wasPlaying === "1") {
      vb.dataset.wasPlaying = "";
      var pp = vb.play(); if (pp && pp.catch) pp.catch(function () {});
    }
  });

  document.addEventListener("visibilitychange", function () {
    var hidden = document.hidden;
    document.body.classList.toggle("page-hidden", hidden);
    var vid = document.getElementById("bgvideo");
    if (hidden) {
      if (vid && !vid.paused) { vid.dataset.wasPlaying = "1"; vid.pause(); }
    } else {
      if (vid && vid.dataset.wasPlaying === "1") {
        vid.dataset.wasPlaying = "";
        var p = vid.play(); if (p && p.catch) p.catch(function () {});
      }
      try { paintClock(); } catch (e) {}
      refreshContrast();
      setTimeout(ensurePlaying, 120);
      // 回到页面时修复壁纸（窗口切换/通知抢焦点后偶发丢图）
      try {
        if (S.bgMode === "image") {
          var st3 = document.getElementById("stage");
          if (st3 && st3.style.backgroundImage) return;   // stage 兜着，不重载
          setTimeout(function () {
            try {
              var st4 = document.getElementById("stage");
              if (S.bgMode === "image" && (!st4 || !st4.style.backgroundImage)) applyBackground();
            } catch (e2) {}
          }, 350);
        }
      } catch (e) {}
    }
  });

  // 背景自愈：图片模式下背景元素被隐藏时，自动重新应用
  setInterval(function () {
    try {
      if (S.bgMode !== "image") return;
      var b = document.getElementById("bgimg");
      var st2 = document.getElementById("stage");
      if (st2 && st2.style.backgroundImage) return;   // stage 已有壁纸，无需干预
      if (!b) return;
      if (!b.getAttribute("src") && (S.img || S.imgKey)) applyBackground();
    } catch (e) {}
  }, 15000);

  var contrastDeferTimer = 0;
  function refreshContrast() {
    /* 揭示动画期间延后像素亮度采样，避免 getImageData GPU 读回导致掉帧 */
    if (document.documentElement.classList.contains("theme-switching")) {
      clearTimeout(contrastDeferTimer);
      contrastDeferTimer = setTimeout(refreshContrast, 320);
      return;
    }
    var mode = S.bgMode;
    var form = document.getElementById("sf");
    /* WE：用当前壁纸缓存帧采样，让 bg-light 也能跟随动态壁纸 */
    if (mode === "we") {
      var url = window.SPCache ? window.SPCache.getWeVisual(S, false) : "";
      if (!url) {
        var frame = localStorage.getItem("sp.we.bootFrame");
        var fid = localStorage.getItem("sp.we.bootFrameId") || "";
        var thumb = localStorage.getItem("sp.we.bootThumb");
        var tid = localStorage.getItem("sp.we.bootThumbId") || "";
        url = (frame && fid === S.weId) ? frame : ((thumb && tid === S.weId) ? thumb : "");
      }
      if (!url || !form) {
        document.body.classList.remove("bg-light", "bg-very-light");
        return;
      }
      var img = window.__spWeLumImg;
      if (!img || img.__src !== url) {
        img = new Image();
        img.__src = url;
        img.src = url;
        window.__spWeLumImg = img;
      }
      if (!img.complete || !img.naturalWidth) {
        img.onload = function () { if (S.bgMode === "we") refreshContrast(); };
        return;
      }
      sampleLum(img, form.getBoundingClientRect()).then(function (lum) {
        if (lum === null) return;
        document.body.classList.toggle("bg-light", lum > 0.18);
        document.body.classList.toggle("bg-very-light", lum > 0.72);
      });
      return;
    }
    var src = (mode === "video") ? document.getElementById("bgvideo")
            : (mode === "image") ? document.getElementById("bgimg") : null;
    var ok = !!src && !!form && (mode === "video" ? src.videoWidth > 0 : src.naturalWidth > 0);
    if (!ok) {
      document.body.classList.remove("bg-light", "bg-very-light");
      return;
    }
    sampleLum(src, form.getBoundingClientRect()).then(function (lum) {
      if (lum === null) return;
      document.body.classList.toggle("bg-light", lum > 0.18);
      document.body.classList.toggle("bg-very-light", lum > 0.72);
    });
  }

  function applyFont() { if (modTheme) modTheme.applyFont(); }

  function applyColors() { if (modTheme) modTheme.applyColors(); }

  function applyHistoryLimit() {
    var lim = (S.historyLimit === undefined || S.historyLimit === null) ? 12 : S.historyLimit;
    lim = Math.max(0, Math.min(50, lim));
    if ((S.history || []).length > lim) S.history = (S.history || []).slice(0, lim);
    var el = document.getElementById("histVal");
    if (el) el.textContent = lim === 0 ? "不记录" : lim + " 条";
    var rg = document.getElementById("histRange");
    if (rg && parseInt(rg.value, 10) !== lim) rg.value = lim;
  }

  // applyDock 已拆到 modules/dock-ui.js（2.43.78）

  function autoLight(h) { return modTheme ? modTheme.autoLight(h) : (h >= 7 && h < 19); }

  function applyTheme() { if (modTheme) modTheme.applyTheme(); setTimeout(refreshContrast, 0); }

  // 跟随系统深浅色变化
  try {
    if (!window.__spThemeWatch) {
      window.__spThemeWatch = true;
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onChg = function () { if ((S.theme || "auto") === "system") { try { applyTheme(); } catch (e) {} } };
      if (mq.addEventListener) mq.addEventListener("change", onChg);
      else if (mq.addListener) mq.addListener(onChg);
    }
  } catch (e) {}

  function isStyle2() { return (S.mode || "style1") === "style2" || S.mode === "simple"; }
  /* 模式切换委托给 modules/modes.js；脚本缺失时保持原状，避免样式类被误清空 */
  var modModes = null;
  function ensureModes() {
    if (!modModes && window.SPModules && window.SPModules.modes) {
      modModes = window.SPModules.modes.init({ S: S, renderSimpleApps: renderSimpleApps });
    }
    return modModes;
  }
  function applyMode() {
    if (ensureModes()) modModes.apply();
  }
  function paintStyleCards() {
    if (ensureModes()) modModes.paintCards();
  }
  var saCurPage = 0;
  var saRenderedSig = "";
  function simpleAppsSig() {
    var list = S.shortcuts || [];
    var parts = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s && s.url) parts.push((s.name || "") + "|" + s.url + "|" + (s.icon || "") + "|" + (s.iconUrl || "") + "|" + (s.color || ""));
    }
    return parts.join(";;");
  }
  function renderSimpleApps(force) {
    var track = document.getElementById("saTrack");
    var dots = document.getElementById("saDots");
    if (!track || !dots) return;
    /* 样式二切换时若快捷方式未变化且 DOM 已存在，直接复用避免重建全部图标与重查 IDB */
    var sig = simpleAppsSig();
    if (!force && sig === saRenderedSig && track.children.length) return;
    saRenderedSig = sig;
    var list = [];
    (S.shortcuts || []).forEach(function (s, idx) {
      if (s && s.url) list.push({ item: s, idx: idx });
    });
    var per = 17, pages = [];
    for (var i = 0; i < list.length; i += per) pages.push(list.slice(i, i + per));
    if (!pages.length) pages = [[]];
    track.innerHTML = "";
    pages.forEach(function (page) {
      var pg = document.createElement("div"); pg.className = "sa-page";
      page.forEach(function (entry) {
        var s = entry.item;
        var a = document.createElement("a");
        a.className = "sa-item"; a.href = s.url; a.draggable = false;
        a.dataset.idx = String(entry.idx);
        var ic = makeIcon(s);
        var nm = document.createElement("span"); nm.className = "sa-name"; nm.textContent = s.name || hostOf(s.url);
        a.appendChild(ic); a.appendChild(nm);
        a.addEventListener("click", function (ev) {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
          var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (reduce || !ic.animate) return;
          ev.preventDefault();
          if (a.__saLaunching) return;
          a.__saLaunching = true;
          var href = a.href;
          var rect = ic.getBoundingClientRect();
          var dx = rect.width ? Math.max(-1, Math.min(1, ((ev.clientX - rect.left) / rect.width) * 2 - 1)) : 0;
          var dy = rect.height ? Math.max(-1, Math.min(1, ((ev.clientY - rect.top) / rect.height) * 2 - 1)) : 0;
          var hovered = false;
          try { hovered = a.matches(":hover"); } catch (e) {}
          var baseY = hovered ? -3 : 0;
          var baseS = hovered ? 1.05 : 1;
          /* 连续解析阻尼谐振曲线 g(u) = -sin(2πu)*(1-u)^1.4：起止精准落回当前姿态，零跳帧、零悬空停顿 */
          var frames = [];
          var steps = 20;
          for (var k = 0; k <= steps; k++) {
            var u = k / steps;
            var g = -Math.sin(Math.PI * 2 * u) * Math.pow(1 - u, 1.4);
            var sc = baseS + g * 0.20;
            var ty = baseY - g * 5.2;
            var rx = dy * g * 18;
            var ry = -dx * g * 18;
            frames.push({
              offset: u,
              transform: "perspective(420px) translate3d(0," + ty.toFixed(2) + "px,0) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")"
            });
          }
          var anim = ic.animate(frames, { duration: 380, easing: "linear", fill: "none" });
          /* 临时莫奈光环与玻璃流光，仅挂载在当前被点击的单个图标上，播完立即移除不占常驻图层 */
          var ring = document.createElement("span");
          ring.className = "sa-launch-ring";
          a.insertBefore(ring, ic);
          ring.animate([
            { opacity: 0, transform: "translate3d(0," + baseY + "px,0) scale(0.95)" },
            { opacity: 0.78, offset: 0.24 },
            { opacity: 0, transform: "translate3d(0," + (baseY - 2) + "px,0) scale(1.48)" }
          ], { duration: 360, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }).onfinish = function () {
            try { ring.remove(); } catch (e) {}
          };
          var sheen = document.createElement("span");
          sheen.className = "sa-launch-sheen";
          ic.appendChild(sheen);
          sheen.animate([
            { opacity: 0, transform: "translate3d(-120%,0,0) skewX(-12deg)" },
            { opacity: 1, offset: 0.2 },
            { opacity: 0, transform: "translate3d(120%,0,0) skewX(-12deg)" }
          ], { duration: 320, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }).onfinish = function () {
            try { sheen.remove(); } catch (e) {}
          };
          var navigated = false;
          var goHref = function () {
            if (navigated) return;
            navigated = true;
            location.href = href;
          };
          anim.onfinish = function () { setTimeout(goHref, 24); };
          setTimeout(goHref, 430);
        });
        pg.appendChild(a);
      });
      if (page === pages[pages.length - 1]) {
        var add = document.createElement("a");
        add.className = "sa-item sa-add"; add.href = "javascript:void(0)"; add.title = "添加快捷方式";
        add.innerHTML = '<div class="sa-add-icon">+</div><span class="sa-name">添加</span>';
        add.onclick = function (ev) {
          ev.preventDefault();
          try { openPanel(true); } catch (e) {}
          setTimeout(function () {
            var n = document.querySelector('[data-t="s-data"]');
            if (n) n.click();
          }, 80);
        };
        pg.appendChild(add);
      }
      track.appendChild(pg);
    });
    dots.style.display = pages.length > 1 ? "flex" : "none";
    dots.innerHTML = "";
    function go(p) {
      saCurPage = Math.max(0, Math.min(pages.length - 1, p));
      track.style.transform = "translateX(" + (-saCurPage * 100) + "%)";
      [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === saCurPage); });
    }
    pages.forEach(function (_, i) {
      var d = document.createElement("div"); d.className = "sa-dot"; d.onclick = function () { go(i); };
      dots.appendChild(d);
    });
    go(saCurPage);
  }
  window.addEventListener("pageshow", function () {
    var track = document.getElementById("saTrack");
    if (!track) return;
    track.querySelectorAll(".sa-item").forEach(function (el) { el.__saLaunching = false; });
    track.querySelectorAll(".sa-launch-ring, .sa-launch-sheen").forEach(function (n) { n.remove(); });
  });
  function paintThemeBtns() { if (modTheme) modTheme.paintThemeBtns(); }

  function paintEngine() { document.getElementById("engBtn").textContent = ENG[S.engine].n; }

  function paintModeBtns() {
    var map = { grad: "mGrad", image: "mImg", video: "mVid", we: "mWE" };
    ["mGrad","mImg","mVid","mWE"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.classList.remove("on");
    });
    var el = document.getElementById(map[S.bgMode] || "mGrad");
    if (el) el.classList.add("on");
  }

  function render() {
    window.__spUiReady = true;
    if (S.bgMode === "anim") { S.bgMode = "grad"; try { save(); } catch (e) {} }
    paintClock(); paintDock(); paintEngine(); paintModeBtns(); applyMode(); applyTheme(); paintThemeBtns(); applyDock(); applyFont(); applyHistoryLimit(); applyColors(); applyBackground();
    try { if (window.__applyMonet) window.__applyMonet(S.monet !== false); } catch (e) {}
  }

  // pickIcon 已拆到 modules/icons.js（2.43.77）
  function pickIcon(i) { if (modIcons) modIcons.pickIcon(i); }
  function openShortcutSettings() {
    var url = "chrome://extensions/shortcuts";
    try {
      chrome.tabs.create({ url: url }, function () {
        if (chrome.runtime.lastError) fallback();
      });
    } catch (e) { fallback(); }
    function fallback() {
      try { navigator.clipboard.writeText(url); } catch (e2) {}
      toast("浏览器禁止扩展直接打开该页，已复制地址：" + url);
    }
  }

  function renderKeysSection() {
    var box = document.getElementById("ex-keys");
    if (!box) return;
    box.innerHTML = "";

    function head(text) {
      var h = document.createElement("div");
      h.textContent = text;
      h.style.cssText = "margin:16px 0 8px;font-size:12px;font-weight:600;letter-spacing:1px;color:#7f8899";
      box.appendChild(h);
    }
    function row(label, key, desc, btn) {
      var r = document.createElement("div");
      r.className = "row";
      var lab = document.createElement("span"); lab.className = "lab"; lab.textContent = label;
      var k = document.createElement("kbd"); k.textContent = key;
      k.style.cssText = "margin-right:12px;padding:4px 10px;border-radius:7px;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.14);font-size:12.5px;font-family:Consolas,Monaco,monospace;white-space:nowrap";
      var d = document.createElement("span");
      d.textContent = desc || "";
      d.style.cssText = "flex:1;font-size:12px;color:#8d96a5";
      r.appendChild(lab); r.appendChild(k); r.appendChild(d);
      if (btn) { r.appendChild(btn); }
      box.appendChild(r);
      return k;
    }

    /* ---- 浏览器级（可改） ---- */
    var FEAT_K = window.SP_FEATURES || {};
    head("浏览器快捷键（可在 edge://extensions/shortcuts 修改）");
    var cmds = [
      { label: "收藏菜单", name: "open-menu", def: "Alt + M", desc: "任意网页原地弹出收藏菜单", feat: "globalDock" },
      { label: "全局 Dock", name: "toggle-dock", def: "Alt + J", desc: "任意网页唤出底部 Dock", feat: "globalDock" },
      { label: "保存会话快照", name: "save-session", def: "Ctrl + Shift + S", desc: "任意页面保存当前所有窗口的标签" },
      { label: "加入稍后阅读", name: "read-later", def: "Alt + R", desc: "把当前网页追加到便签" }
    ].filter(function (c) { return !c.feat || FEAT_K[c.feat] !== false; });
    var kbds = {};
    cmds.forEach(function (c) {
      var b = document.createElement("button"); b.textContent = "修改";
      b.onclick = openShortcutSettings;
      kbds[c.name] = row(c.label, c.def, c.desc, b);
    });

    /* ---- 新标签页内（固定） ---- */
    head("新标签页内（固定；总开关在「交互 → 快捷键」）");
    row("搜索", "/ 或 空格", "聚焦搜索框");
    row("数字", "1 – 9", "打开 Dock 第 N 个快捷方式");
    row("Esc", "Esc", "关闭设置面板 / 退出搜索框 / 关闭收藏菜单");
    row("联想选择", "↑ / ↓", "在搜索联想列表中上下移动");
    row("执行", "Enter", "打开选中的联想项，或直接搜索");
    row("前缀", "!g !b !bd !z !tb !gh", "!g 谷歌 · !b 必应 · !bd 百度 · !z 知乎 · !tb 淘宝 · !gh GitHub");

    /* ---- 全局菜单 / Dock（固定） ---- */
    if (FEAT_K.globalDock !== false) {
      head("全局菜单与 Dock（任意网页）");
      row("打开菜单", "Alt + M", "浮层打开，不跳转；点空白或 Esc 关闭");
      row("唤出 Dock", "Alt + J", "鼠标在屏幕底部停留 0.3 秒也会自动出现");
      row("收起 Dock", "Esc", "或滚动页面、点击别处");
    }

    var tip = document.createElement("div"); tip.className = "tip";
    tip.textContent = "浏览器快捷键由 Edge 统一管理，扩展不能直接改；点「修改」会打开 edge://extensions/shortcuts。页面内快捷键目前固定，可在「交互」里整体开关。";
    box.appendChild(tip);

    try {
      if (chrome.commands && chrome.commands.getAll) {
        chrome.commands.getAll(function (list) {
          (list || []).forEach(function (c) {
            if (kbds[c.name]) kbds[c.name].textContent = c.shortcut || "未分配";
          });
        });
      }
    } catch (e) {}
  }

  var SETTING_TIPS = {
      "模式": "壁纸类型：渐变最省电，图片/视频更有氛围",
      "来源": "选择本地图片/视频，或把文件命名为 bg.mp4 / bg.jpg 放进扩展文件夹",
      "当前壁纸": "当前使用的壁纸；读取失败可点「存储自检」排查",
      "壁纸遮罩": "壁纸上的黑色蒙层浓度，越高文字越清楚",
      "壁纸模糊": "壁纸模糊半径，越大越柔和（更耗 GPU）",
      "轮播": "多张图片定时切换，间隔越短越费电",
      "搜索引擎": "默认搜索引擎；输入时可用 !前缀 临时切换",
      "临时切换": "前缀后接搜索词，只对这一次生效；中文 ！ 也可以",
      "剪贴板历史": "记住最近复制过的文字（浏览器聚焦时捕获），点搜索框右侧按钮选一条粘贴",
      "垂直位置": "搜索框放顶部，或移到页面垂直居中的位置",
      "页面样式": "样式一常驻显示便签，样式二采用快捷方式网格，样式三将音乐和便签收为漂浮胶囊。",
      "会话快照": "保存当前所有窗口的标签页，下次打开可一键恢复（保存在本机）",
      "脚本": "示教三步：① 加步骤 ② 复制给 AI 补全 ③ 把 AI 返回的 JSON 粘贴导入；也可直接运行",
      "历史条数": "聚焦搜索框时最多显示几条历史，0 为关闭",
      "搜索框样式": "搜索框外观风格",
      "边框粗细": "搜索框描边宽度",
      "搜索框字重": "搜索框文字粗细",
      "文字颜色": "时钟与主要文字颜色",
      "边框颜色": "搜索框描边颜色",
      "主题": "深色 / 浅色 / 跟随时间 / 跟随系统",
      "时钟格式": "12 小时制或 24 小时制",
      "字体": "时钟与界面使用的字体",
      "字重": "时钟数字粗细",
      "时间颜色": "时钟单独的颜色，留空则跟随文字颜色",
      "Dock 玻璃": "Dock 背景透明度",
      "玻璃强度": "Dock 与面板的毛玻璃模糊强度",
      "玻璃模式": "玻璃质感：普通或扁平",
      "正在播放": "右下角显示当前音乐播放状态",
      "唱片尺寸": "左下角黑胶唱片的大小",
      "天气": "顶部天气组件开关（Open-Meteo）",
      "时钟": "中央时钟开关",
      "便签": "右侧便签；分「笔记 / 稍后阅读」两个标签，Alt+R 可把当前网页收进稍后阅读",
      "便签上沿": "便签距离页面顶部的位置",
      "显示秒数": "时钟是否显示秒",
      "全局 Dock": "任意网页底部停留即可唤出 Dock（也可 Alt+J）",
      "快捷键": "查看全部快捷键；浏览器级可点「修改」跳转设置",
      "Dock 行为": "Dock 图标数量、菜单按钮与把手显示",
      "布局": "组件位置与自由拖动",
      "输入": "搜索前缀、页面内快捷键开关",
      "性能": "视频内存释放等省电选项",
      /* @full-only-start */
      "收藏菜单": "Alt+M 收藏菜单的显示设置",
      "下载接管": "让扩展接管浏览器下载，转给本机 SPBridge 下载器",
      "当前状态": "下载器连接状态（需先运行安装脚本）",
      "线程数": "单个任务的下载线程数上限；分片数与并发会按服务器实测自适应，默认直连、失败自动切代理",
      "保存目录": "下载文件的保存位置",
      "下载通知": "下载完成时是否弹系统通知",
      "操作": "测试连接、打开下载器或卸载",
      "接口地址": "本机下载器地址，默认 http://127.0.0.1:6806",
      "坐标": "音乐播放器窗口坐标（用于歌词/封面联动）",
      "Token": "音乐播放器联动所需的本机令牌",
      /* @full-only-end */
      "书签": "把浏览器收藏夹导入为 Dock 快捷方式"
  };
  function annotateSettings() {
    var rows = document.querySelectorAll("#mask .row");
    Array.prototype.forEach.call(rows, function (row) {
      if (row.querySelector(".row-tip")) return;
      if (row.querySelector(".desc")) return;          // 快捷键行已有说明
      var lab = row.querySelector(".lab");
      if (!lab) return;
      var key = (lab.textContent || "").trim();
      var tip = SETTING_TIPS[key];
      if (!tip) return;
      var s = document.createElement("span");
      s.className = "row-tip";
      s.textContent = tip;
      s.style.cssText = "flex-basis:100%;font-size:11.5px;line-height:1.55;color:#8d96a5;margin-top:5px";
      row.style.flexWrap = "wrap";
      row.appendChild(s);
    });
  }

  /* 会话快照 / 稍后阅读、脚本界面、快捷弹窗已分别拆到 modules/sessions.js、scripts-ui.js、quick-modal.js */
  var BRIDGE_HEADERS = {};
  /* @full-only-start */
  var BRIDGE_TOKEN = "sp-bridge-7f3a9c2e5b1d4a6f";
  BRIDGE_HEADERS = { "X-SP-Token": BRIDGE_TOKEN };
  /* @full-only-end */

  var modSessions = window.SPModules && window.SPModules.sessions
    ? window.SPModules.sessions.init({ S: S, save: save, toast: toast })
    : null;
  function sessPost(type, extra, cb) { if (modSessions) modSessions.sessPost(type, extra, cb); else if (cb) cb({}); }
  function sessTime(t) { return modSessions ? modSessions.sessTime(t) : ""; }
  function updateSessBtn() { if (modSessions) modSessions.updateSessBtn(); }
  function renderReadList() { if (modSessions) modSessions.renderReadList(); }
  function bindNoteMotion() { if (modSessions) modSessions.bindNoteMotion(); }
  function bindNoteTabs() { if (modSessions) modSessions.bindNoteTabs(); }
  function migrateNoteReadLater() { if (modSessions) modSessions.migrateNoteReadLater(); }
  function renderSessions() { if (modSessions) modSessions.renderSessions(); }
  function saveSession() { if (modSessions) modSessions.saveSession(); }
  function bindSessionUI() { if (modSessions) modSessions.bindSessionUI(); }

  var modScriptsUi = window.SPModules && window.SPModules.scriptsUi
    ? window.SPModules.scriptsUi.init({
        S: S, save: save, toast: toast,
        bridgeHeaders: BRIDGE_HEADERS,
        runScript: function (sc) { if (modScriptRunner) modScriptRunner.run(sc); },
        closeQuick: function () { closeQuick(); }
      })
    : null;
  function renderScripts() { if (modScriptsUi) modScriptsUi.renderScripts(); }
  function syncFileScripts(showToast, cb) { if (modScriptsUi) modScriptsUi.syncFileScripts(showToast, cb); else if (cb) cb(); }
  function exportScripts() { if (modScriptsUi) modScriptsUi.exportScripts(); }
  function openScriptEditor(id) { if (modScriptsUi) modScriptsUi.openScriptEditor(id); }
  function openTeachWizard() { if (modScriptsUi) modScriptsUi.openTeachWizard(); }
  function openScriptManager() { if (modScriptsUi) modScriptsUi.openScriptManager(); }
  function showRunResult(sc, log) { if (modScriptsUi) modScriptsUi.showRunResult(sc, log); }

  var modQuickModal = window.SPModules && window.SPModules.quickModal
    ? window.SPModules.quickModal.init({
        S: S, save: save, toast: toast,
        openPanel: function (f) { openPanel(f); },
        applyMode: function () { applyMode(); },
        openScriptManager: openScriptManager,
        sessPost: sessPost,
        updateSessBtn: updateSessBtn
      })
    : null;
  function closeQuick() { if (modQuickModal) modQuickModal.closeQuick(); }
  function openQuick(kind) { if (modQuickModal) modQuickModal.openQuick(kind); }
  function bindLauncher() { if (modQuickModal) modQuickModal.bindLauncher(); }

  var panelCloseTimer = null;
  function closePanel() {
    var m = document.getElementById("mask");
    if (!m || !m.classList.contains("on") || m.classList.contains("closing")) return;
    m.classList.add("closing");
    if (panelCloseTimer) clearTimeout(panelCloseTimer);
    panelCloseTimer = setTimeout(function () {
      panelCloseTimer = null;
      m.classList.remove("on");
      m.classList.remove("closing");
      notifyPanelClose();
    }, 380);
  }
  var panelBuilt = false;
  function notifyPanelClose() {
    try { window.dispatchEvent(new CustomEvent("sp:panel-close")); } catch (e) {}
  }
  function notifyPanelOpen() {
    try { window.dispatchEvent(new CustomEvent("sp:panel-open")); } catch (e) {}
  }
  function openPanel(force) {
    var mk0 = document.getElementById("mask");
    if (panelBuilt && !force && mk0) {
      if (panelCloseTimer) { clearTimeout(panelCloseTimer); panelCloseTimer = null; }
      mk0.classList.remove("closing");
      mk0.classList.add("on");
      notifyPanelOpen();
      return;
    }
    try { closeQuick(); } catch (e) {}
    try { var lp = document.getElementById("launchPanel"); if (lp) lp.classList.remove("on"); } catch (e) {}
    setTimeout(function () { try { window.__spUpdateBgPrev && window.__spUpdateBgPrev(); } catch (e) {} }, 280);
    var mk = document.getElementById("mask");
    if (panelCloseTimer) { clearTimeout(panelCloseTimer); panelCloseTimer = null; }
    var wasOpen = mk.classList.contains("on") && !mk.classList.contains("closing");
    mk.classList.remove("closing");
    if (!wasOpen) mk.classList.add("on");
    notifyPanelOpen();
    var l = document.getElementById("list");
    l.innerHTML = "";
    S.shortcuts.forEach(function (s, i) {
      var row = document.createElement("div"); row.className = "item";
      var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = s.name;
      var ur = document.createElement("span"); ur.className = "ur"; ur.textContent = s.url;
      var dh = document.createElement("span");
      dh.textContent = "⠿";
      dh.title = "拖动调整顺序（也可选中后按 ↑ ↓）";
      dh.setAttribute("aria-label", "拖动排序 " + (s.name || ""));
      dh.tabIndex = 0;
      dh.style.cssText = "cursor:grab;color:#8d96a5;font-size:15px;width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none;user-select:none;border:1px solid rgba(140,150,170,.28);touch-action:none;outline:none;transition:background .15s,border-color .15s";
      dh.addEventListener("keydown", function (ev) {
        if (ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
        ev.preventDefault();
        var to = i + (ev.key === "ArrowUp" ? -1 : 1);
        if (to < 0 || to >= S.shortcuts.length) return;
        var item = S.shortcuts.splice(i, 1)[0];
        S.shortcuts.splice(to, 0, item);
        save(); paintDock(); openPanel(true);
        setTimeout(function () {
          var h = document.querySelectorAll("#list .item")[to];
          var hd = h && h.querySelector("span[title^='拖动']");
          if (hd) hd.focus();
        }, 30);
      });
      dh.addEventListener("pointerdown", function (ev) {
        if (ev.button) return;
        ev.preventDefault();
        var list = row.parentNode;
        var panel = row.closest(".panel");
        var scroller = row.closest(".pnl-main") || panel;
        var lastY = ev.clientY;
        var autoTimer = null;
        var rect = row.getBoundingClientRect();
        var offsetY = ev.clientY - rect.top;
        var ghost = row.cloneNode(true);
        ghost.classList.add("drag-ghost");
        ghost.style.width = rect.width + "px";
        ghost.style.left = rect.left + "px";
        ghost.style.top = rect.top + "px";
        ghost.style.height = rect.height + "px";
        document.body.appendChild(ghost);

        var ph = document.createElement("div");
        ph.className = "drag-ph";
        ph.style.height = rect.height + "px";
        list.insertBefore(ph, row);
        row.classList.add("drag-origin");
        document.body.classList.add("row-dragging");
        dh.style.cursor = "grabbing";
        try { dh.setPointerCapture(ev.pointerId); } catch (e) {}
        autoTimer = setInterval(autoScroll, 16);

        function cleanup() {
          if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
          document.removeEventListener("pointermove", onMove);
          document.removeEventListener("pointerup", onUp);
          document.removeEventListener("pointercancel", onCancel);
          document.removeEventListener("keydown", onKey);
          window.removeEventListener("blur", onCancel);
          document.body.classList.remove("row-dragging");
          dh.style.cursor = "grab";
          try { dh.releasePointerCapture(ev.pointerId); } catch (e) {}
          if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
          if (ph.parentNode) ph.parentNode.removeChild(ph);
          row.classList.remove("drag-origin");
        }

        // 一次拖动期间只有占位符移动。先集中读行位置，实际换位后再批量写入动画。
        var rows = Array.from(list.querySelectorAll(".item")).filter(function (x) { return x !== row; });
        function placeAt(y) {
          var before = null;
          var tops = [];
          for (var k = 0; k < rows.length; k++) {
            var r = rows[k].getBoundingClientRect();
            tops.push(r.top);
            if (!before && y < r.top + r.height / 2) {
              before = rows[k];
              if (ph.nextElementSibling === before) return;
            }
          }
          if (ph.nextElementSibling === before) return;
          list.insertBefore(ph, before);
          var deltas = rows.map(function (x, idx) {
            return tops[idx] - x.getBoundingClientRect().top;
          });
          rows.forEach(function (x, idx) {
            if (Math.abs(deltas[idx]) <= 1) return;
            x.style.transition = "none";
            x.style.transform = "translateY(" + deltas[idx] + "px)";
          });
          void list.offsetHeight;
          requestAnimationFrame(function () {
            rows.forEach(function (x) {
              x.style.transition = "transform .42s var(--spring-ease, cubic-bezier(.2,.8,.3,1))";
              x.style.transform = "";
            });
          });
        }
        function autoScroll() {
          if (!scroller) return;
          var pr = scroller.getBoundingClientRect();
          var edge = 70;
          var dy = 0;
          if (lastY < pr.top + edge) dy = -Math.max(6, Math.min(22, (pr.top + edge - lastY) / 2));
          else if (lastY > pr.bottom - edge) dy = Math.max(6, Math.min(22, (lastY - (pr.bottom - edge)) / 2));
          if (dy) { scroller.scrollTop += dy; placeAt(lastY); }
        }
        function onMove(e) {
          lastY = e.clientY;
          placeAt(lastY);
          ghost.style.top = (lastY - offsetY) + "px";
        }

        function onUp() {
          var to = 0;
          for (var el = ph.previousElementSibling; el; el = el.previousElementSibling) {
            if (el.classList && el.classList.contains("item") && !el.classList.contains("drag-origin")) to++;
          }
          cleanup();
          if (to !== i) {
            var item = S.shortcuts.splice(i, 1)[0];
            S.shortcuts.splice(to, 0, item);
            save(); paintDock(); openPanel(true);
            setTimeout(function () {
              var el = document.querySelectorAll("#list .item")[to];
              if (!el) return;
              el.classList.add("drop-pop");
              setTimeout(function () { el.classList.remove("drop-pop"); }, 460);
            }, 20);
          }
        }
        function onCancel() { cleanup(); }
        function onKey(e) { if (e.key === "Escape") cleanup(); }

        document.addEventListener("pointermove", onMove);
        document.addEventListener("pointerup", onUp);
        document.addEventListener("pointercancel", onCancel);
        document.addEventListener("keydown", onKey);
        window.addEventListener("blur", onCancel);
      });
      var mv = document.createElement("span");
      mv.style.cssText = "display:inline-flex;gap:2px;margin-right:4px;flex:none";
      var ub = document.createElement("button");
      ub.textContent = "↑"; ub.title = "上移";
      ub.setAttribute("aria-label", "上移 " + (s.name || ""));
      ub.style.cssText = "background:none;border:0;color:" + (i === 0 ? "#3c4350" : "#8fb4ff") + ";cursor:pointer;font-size:15px;padding:0 3px;line-height:1";
      if (i === 0) ub.disabled = true;
      ub.onclick = function () {
        if (i <= 0) return;
        var t = S.shortcuts[i - 1]; S.shortcuts[i - 1] = S.shortcuts[i]; S.shortcuts[i] = t;
        save(); paintDock(); openPanel(true);
      };
      var db = document.createElement("button");
      db.textContent = "↓"; db.title = "下移";
      db.setAttribute("aria-label", "下移 " + (s.name || ""));
      db.style.cssText = "background:none;border:0;color:" + (i === S.shortcuts.length - 1 ? "#3c4350" : "#8fb4ff") + ";cursor:pointer;font-size:15px;padding:0 3px;line-height:1";
      if (i === S.shortcuts.length - 1) db.disabled = true;
      db.onclick = function () {
        if (i >= S.shortcuts.length - 1) return;
        var t2 = S.shortcuts[i + 1]; S.shortcuts[i + 1] = S.shortcuts[i]; S.shortcuts[i] = t2;
        save(); paintDock(); openPanel(true);
      };
      mv.appendChild(ub); mv.appendChild(db);
      var up = document.createElement("button");
      up.textContent = "图标"; up.style.cssText = "background:none;border:0;color:#8fb4ff;cursor:pointer;font-size:13px;";
      up.onclick = function () { pickIcon(i); };
      var del = document.createElement("button"); del.className = "del"; del.textContent = "删除";
      del.onclick = function () { S.shortcuts.splice(i, 1); save(); openPanel(true); paintDock(); };
      row.appendChild(mv); row.appendChild(nm); row.appendChild(ur); row.appendChild(up); row.appendChild(del); row.appendChild(dh); l.appendChild(row);
    });
    paintModeBtns(); paintThemeBtns(); applyDock(); applyFont(); applyHistoryLimit(); applyColors(); renderKeysSection(); annotateSettings(); renderSessions(); renderScripts();
    panelBuilt = true;
  }

  /* Dock 放大/弹簧已拆到 modules/dock-magnify.js */
  var modDockMagnify = window.SPModules && window.SPModules.dockMagnify
    ? window.SPModules.dockMagnify.init()
    : null;

  var sbBtn = document.getElementById("scriptBtn");
  if (sbBtn) sbBtn.onclick = openScriptManager;
  (function () {
    var gearBusy = false;
    (document.getElementById("gear") || {}).onclick = function () {
      if (gearBusy) return;
      gearBusy = true;
      setTimeout(function () { gearBusy = false; }, 320);
      var mk = document.getElementById("mask");
      if (mk && mk.classList.contains("on")) closePanel();
      else openPanel();
    };
  })();
  (document.getElementById("close") || {}).onclick = closePanel;
  window.__spSettings = {
    open: function () { openPanel(); },
    close: closePanel,
    rebuild: function () { openPanel(true); },
    isOpen: function () { var m = document.getElementById("mask"); return !!(m && m.classList.contains("on")); }
  };
  (document.getElementById("mask") || {}).onclick = function (e) {
    if (e.target.id === "mask") closePanel();
  };

  function switchBg(mode, el) {
    if (S.bgMode === mode) return;
    withReveal(el, function () {
      S.bgMode = mode;
      paintModeBtns();
      return applyBackground();
    }, {
      onAfter: function () {
        try { save(); } catch (e) {}
        try { window.__spUpdateBgPrev && window.__spUpdateBgPrev(); } catch (e) {}
      }
    });
  }
  ["mGrad", "mAnim", "mImg", "mVid", "mWE"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.onclick = function () {
      var map = { mGrad: "grad", mAnim: "anim", mImg: "image", mVid: "video", mWE: "we" };
      switchBg(map[id], el);
    };
  });

  (document.getElementById("engBtn") || {}).onclick = function () {
    S.engine = S.engine === "bing" ? "baidu" : "bing"; save(); paintEngine();
  };
  (document.getElementById("eBing") || {}).onclick = function () { S.engine = "bing"; save(); paintEngine(); };
  (document.getElementById("eBaidu") || {}).onclick = function () { S.engine = "baidu"; save(); paintEngine(); };
  var revealToken = 0;
  function withReveal(el, apply, opts) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var onAfter = opts && typeof opts.onAfter === "function" ? opts.onAfter : null;
    if (reduce || !document.startViewTransition || !el) {
      apply();
      if (onAfter) onAfter();
      return;
    }
    var r = el.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var root = document.documentElement;
    var px = x.toFixed(1) + "px", py = y.toFixed(1) + "px", pr = Math.ceil(rad) + "px";
    var myToken = ++revealToken;
    var oldBg = "";
    try { oldBg = getComputedStyle(root).getPropertyValue("--monet-surface").trim(); } catch (e) {}
    root.style.setProperty("--mode-x", px);
    root.style.setProperty("--mode-y", py);
    root.style.setProperty("--vt-old-bg", oldBg || (document.body.classList.contains("light") ? "#FDF8FD" : "#1B1B1F"));
    /* 揭示动画期间临时暂停 WE WebGL 并用静帧垫底，避免旧快照透明黑屏及 30fps 着色器抢占 GPU */
    var weApi = window.SPModules && window.SPModules.we && window.SPModules.we.api;
    var pausedWeForReveal = false;
    try {
      if (S.bgMode === "we" && weApi && typeof weApi.freezePoster === "function") weApi.freezePoster();
      if (weApi && typeof weApi.isRunning === "function" && weApi.isRunning()) {
        weApi.pause();
        pausedWeForReveal = true;
      }
    } catch (e) {}
    function finishReveal() {
      if (myToken === revealToken) {
        root.classList.remove("theme-switching");
        if (pausedWeForReveal) {
          try { if (weApi && typeof weApi.resume === "function") weApi.resume(); } catch (e) {}
        }
        try { if (weApi && typeof weApi.unfreezePoster === "function") weApi.unfreezePoster(); } catch (e) {}
      }
      if (onAfter) {
        try { onAfter(); } catch (e) {}
      }
    }
    // 连续快速切换时前一个 view transition 会被跳过，其 promise 以 AbortError 拒绝；此处吞掉避免 unhandledrejection
    // theme-switching 仅在回调内部开启、finished 下一帧移除：旧快照不被污染，新快照无过渡滞后，且支持异步等待目标壁纸解码完成后再展开揭示
    var vt = document.startViewTransition(function () {
      root.classList.add("theme-switching");
      var ret = apply();
      if (ret && typeof ret.then === "function") {
        // 更新回调完成前浏览器暂停绘制。静帧解码后直接交还控制权，不能在此等待下一帧。
        return ret.catch(function () {});
      }
      void root.offsetHeight;
    });
    if (vt) {
      if (vt.ready) {
        vt.ready.then(function () {
          try {
            root.animate(
              {
                clipPath: [
                  "circle(0px at " + px + " " + py + ")",
                  "circle(" + pr + " at " + px + " " + py + ")"
                ]
              },
              {
                duration: (opts && opts.duration) || 760,
                easing: (opts && opts.easing) || "cubic-bezier(0.4, 0, 0.2, 1)",
                fill: "both",
                pseudoElement: "::view-transition-new(root)"
              }
            );
          } catch (e) {}
        }).catch(function () {});
      }
      if (vt.finished) {
        vt.finished.catch(function () {}).then(function () {
          requestAnimationFrame(finishReveal);
        });
      }
    } else {
      finishReveal();
    }
  }

  function switchMode(mode, el) {
    if (S.mode === mode) return;
    withReveal(el, function () {
      S.mode = mode; applyMode();
    }, {
      onAfter: function () {
        try { save(); } catch (e) {}
      }
    });
  }

  function switchTheme(theme, el) { if (modTheme) modTheme.switchTheme(theme, el); }

  (function bindModes() {
    var reg = window.SP_MODES || [];
    if (!reg.length) return;
    reg.forEach(function (m) {
      var el = document.getElementById(m.card);
      if (el) el.onclick = function () { switchMode(m.id, el); };
    });
  })();
  var tDarkEl = document.getElementById("tDark");
  if (tDarkEl) tDarkEl.onclick = function () { switchTheme("dark", tDarkEl); };
  var tLightEl = document.getElementById("tLight");
  if (tLightEl) tLightEl.onclick = function () { switchTheme("light", tLightEl); };
  var tAutoEl = document.getElementById("tAuto");
  if (tAutoEl) tAutoEl.onclick = function () { switchTheme("auto", tAutoEl); };
  var tSysEl = document.getElementById("tSys");
  if (tSysEl) tSysEl.onclick = function () { switchTheme("system", tSysEl); };

  var quickThemeBtn = document.getElementById("themeBtn");
  function paintThemeQuick() { if (modTheme) modTheme.paintThemeQuick(); }
  if (quickThemeBtn) {
    quickThemeBtn.onclick = function () {
      var to = document.body.classList.contains("light") ? "dark" : "light";
      switchTheme(to, quickThemeBtn);
    };
    setTimeout(paintThemeQuick, 200);
  }


  // 系统深浅色变化时自动跟随
  try {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if ((S.theme || "auto") === "system") applyTheme();
    });
  } catch (e) {}

  (function () {
    var hr = document.getElementById("histRange");
    if (hr) hr.addEventListener("input", function () {
      S.historyLimit = parseInt(hr.value, 10);
      applyHistoryLimit();
    });
    if (hr) hr.addEventListener("change", function () { save(); });
  })();

  (function () {
    var rg = document.getElementById("dockRange");
    if (rg) rg.addEventListener("input", function () {
      S.dockAlpha = parseInt(rg.value, 10);
      applyDock();
    });
    if (rg) rg.addEventListener("change", function () { save(); });
  })();

  (function () {
    var sel = document.getElementById("fontSel");
    if (sel) sel.addEventListener("change", function () { S.font = sel.value; save(); applyFont(); });
    [["w300",300],["w400",400],["w600",600],["w700",700]].forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (el) el.addEventListener("click", function () { S.clockWeight = p[1]; save(); applyFont(); });
    });
  })();

  (document.getElementById("h24") || {}).onclick = function () { S.clock24 = true; save(); paintClock(); };
  (document.getElementById("h12") || {}).onclick = function () { S.clock24 = false; save(); paintClock(); };

  document.getElementById("bgDiag") && ((document.getElementById("bgDiag") || {}).onclick = function () {
    var out = [];
    function done() { toast(out.join(" · ")); }
    var okIdb = false;
    idbPut("__selftest", "ok-" + Date.now()).then(function () {
      return idbGet("__selftest");
    }).then(function (v) {
      okIdb = (v === String(v) || typeof v === "string") && String(v).indexOf("ok-") === 0;
      out.push("IDB:" + (okIdb ? "正常" : "读取异常"));
    }).catch(function (e) {
      out.push("IDB:失败(" + ((e && e.message) || "?") + ")");
    }).then(function () {
      try {
        var probe = new Array(200001).join("x");
        localStorage.setItem("__probe", probe);
        localStorage.removeItem("__probe");
        out.push("本地存储:可写");
      } catch (e2) {
        out.push("本地存储:已满/不可写");
      }
      out.push("图片:" + (S.imgKey ? "IDB" : (S.img ? "本地" : "未设置")));
      out.push("模式:" + S.bgMode);
      done();
    });
  });
    (document.getElementById("pickImg") || {}).onclick = function () { document.getElementById("fileImg").click(); };
  function updateBgPrev() {
    var im2 = document.getElementById("bgPrev");
    var tip = document.getElementById("bgPrevTip");
    if (!im2 || !tip) return;
    if (S.bgMode !== "image") { im2.style.display = "none"; tip.textContent = "当前不是图片模式"; return; }
    function show(src) {
      if (!src) { im2.style.display = "none"; tip.textContent = "图片读取失败"; return; }
      im2.src = src; im2.style.display = "block";
      im2.onload = function () { tip.textContent = im2.naturalWidth + " × " + im2.naturalHeight; };
    }
    if (S.img) { show(S.img); return; }
    if (!S.imgKey) {
      show("default-bg.jpg");
      return;
    }
    tip.textContent = "读取中…";
    idbGet(S.imgKey).then(function (v) {
      if (v && typeof v !== "string") { show(URL.createObjectURL(v)); }
      else { show(v); }
    }, function () { tip.textContent = "读取失败（请重选一次）"; });
  }
  window.__spUpdateBgPrev = updateBgPrev;

  function setImageFile(f) {
    if (!f) return;
    if (f.size > 40 * 1024 * 1024) { toast("图片太大（>40MB），请先压缩"); return; }
    toast("正在处理图片…");
    var r = new FileReader();
    r.onerror = function () { toast("读取文件失败，换一张试试"); };
    r.onload = function (ev) {
      var img = new Image();
      img.onerror = function () {
        toast("这个格式不支持，请用 jpg / png / webp / bmp");
      };
      img.onload = function () {
        try {
          var max = 2560, sc = Math.min(1, max / Math.max(img.width, img.height));
          var cv = document.createElement("canvas");
          cv.width = Math.round(img.width * sc);
          cv.height = Math.round(img.height * sc);
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          var dataUrl = cv.toDataURL("image/jpeg", 0.85);
          try {
            var sx = Math.max(1, Math.floor(cv.width / 16)), sy = Math.max(1, Math.floor(cv.height / 16));
            var sd = cv.getContext("2d").getImageData(Math.floor(cv.width / 2) - sx, Math.floor(cv.height / 2) - sy, sx * 2, sy * 2).data;
            var rr = 0, gg = 0, bb = 0, nn = 0;
            for (var pi = 0; pi < sd.length; pi += 4) { rr += sd[pi]; gg += sd[pi + 1]; bb += sd[pi + 2]; nn++; }
            if (nn) S.bgAvg = "rgb(" + Math.round(rr / nn) + "," + Math.round(gg / nn) + "," + Math.round(bb / nn) + ")";
          } catch (e) {}
          if (!dataUrl || dataUrl.length < 200) { toast("图片转换失败，换一张试试"); return; }
          S.bgMode = "image";
          var dims = cv.width + "×" + cv.height;
          var saveBlob = new Promise(function (res) {
            try { cv.toBlob(function (b) { res(b || null); }, "image/jpeg", 0.85); }
            catch (e) { res(null); }
          });
          saveBlob.then(function (blob) {
            return idbPut("bgimage", blob || dataUrl);
          }).then(function () {
            S.imgKey = "bgimage"; S.img = "";
            try { save(); } catch (e) {}
            try {
              withReveal(document.getElementById("mImg"), function () {
                try {
                  var st = document.getElementById("stage");
                  if (st) {
                    st.style.backgroundImage = 'url("' + dataUrl + '")';
                    st.style.backgroundSize = "cover";
                    st.style.backgroundPosition = "center";
                    st.style.backgroundRepeat = "no-repeat";
                  }
                } catch (e0) {}
                paintModeBtns();
                updateBgPrev();
                try {
                  var ma = window.SPModules && window.SPModules.monet && window.SPModules.monet.api;
                  if (ma && ma.sampleNow) ma.sampleNow(img);
                } catch (e1) {}
                return applyBackground();
              });
            } catch (e) { render(); updateBgPrev(); }
            toast("图片壁纸已设置（" + dims + "）");
          }).catch(function (err) {
            // IDB 不可用：压到 1280 再塞 localStorage
            try {
              var sc2 = Math.min(1, 1280 / Math.max(img.width, img.height));
              var cv2 = document.createElement("canvas");
              cv2.width = Math.round(img.width * sc2);
              cv2.height = Math.round(img.height * sc2);
              cv2.getContext("2d").drawImage(img, 0, 0, cv2.width, cv2.height);
              var small = cv2.toDataURL("image/jpeg", 0.78);
              S.img = small; S.imgKey = ""; save(); render(); updateBgPrev();
              toast("已用备用存储保存（" + cv2.width + "×" + cv2.height + "）");
            } catch (e2) {
              S.img = ""; S.imgKey = "";
              try { save(); } catch (e3) {}
              render(); updateBgPrev();
              toast("保存失败：" + ((err && err.message) || "存储不可用") + "；请先清空壁纸再试");
            }
          });
        } catch (err) {
          toast("处理图片出错：" + (err && err.message ? err.message : "未知"));
        }
      };
      img.src = ev.target.result;
    };
    r.readAsDataURL(f);
  }

  document.getElementById("fileImg").onchange = function (e) {
    var f = e.target.files && e.target.files[0];
    if (f) setImageFile(f);
    e.target.value = "";
  };

  (document.getElementById("pickVid") || {}).onclick = function () { document.getElementById("fileVid").click(); };
  function setVideoFile(f) {
    S.bgMode = "video"; save();
    if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (er) {} }
    objUrl = URL.createObjectURL(f);
    playVideoSrc(objUrl);
    paintModeBtns();
    idbPut("bgvideo", f).then(function () {
      toast("视频已保存，下次打开自动播放");
    }, function () {
      toast("浏览器不允许持久保存，本次会话内有效（建议改用 bg.mp4 方式）");
    });
  }

  document.getElementById("fileVid").onchange = function (e) {
    var f = e.target.files && e.target.files[0];
    if (f) setVideoFile(f);
    e.target.value = "";
  };

  var useFileBtn = document.getElementById("useBgFile");
  if (useFileBtn) useFileBtn.onclick = function () {
    idbDel("bgvideo").then(function () {
      S.bgMode = "video";
      save();
      applyBackground();
      paintModeBtns();
      toast("已改用文件夹中的 bg.mp4");
    }, function () {
      S.bgMode = "video"; save(); applyBackground(); paintModeBtns();
      toast("已切回视频模式");
    });
  };

  document.addEventListener("dragover", function (e) {
    var dt = e.dataTransfer;
    var hasFiles = !!(dt && dt.types && Array.prototype.indexOf.call(dt.types, "Files") >= 0);
    if (!hasFiles) return;            // 拖链接/文字时不显示「松开即可设为壁纸」
    e.preventDefault();
    document.body.classList.add("dropping");
  });
  document.addEventListener("dragleave", function (e) {
    if (!e.relatedTarget) document.body.classList.remove("dropping");
  });
  document.addEventListener("drop", function (e) {
    var dt0 = e.dataTransfer;
    var isFile = !!(dt0 && dt0.types && Array.prototype.indexOf.call(dt0.types, "Files") >= 0);
    document.body.classList.remove("dropping");
    if (!isFile) {                      // 非文件（链接/文本）→ 忽略，避免误设壁纸
      e.preventDefault();
      return;
    }
    e.preventDefault();
    var dt = e.dataTransfer;
    var f = dt && dt.files && dt.files[0];
    if (!f) return;
    if (/^image\//i.test(f.type)) { setImageFile(f); toast("正在设置图片壁纸…"); }
    else if (/^video\//i.test(f.type)) { setVideoFile(f); toast("正在设置视频壁纸…"); }
    else toast("只支持图片或视频文件");
  });

  function normBmUrl(u) {
    try {
      var x = new URL(u);
      var p = x.pathname.replace(/\/$/, "");
      return (x.origin + p + x.search).toLowerCase();
    } catch (e) { return String(u || "").toLowerCase(); }
  }
  function importBookmarks(scope) {
    if (!window.chrome || !chrome.bookmarks || !chrome.bookmarks.getTree) { toast("当前环境读不到书签到数据"); return; }
    chrome.bookmarks.getTree(function (tree) {
      var out = [];
      function walk(n) {
        if (!n) return;
        if (n.url && /^https?:/i.test(n.url)) out.push({ name: (n.title || "").trim(), url: n.url });
        (n.children || []).forEach(walk);
      }
      var root = (tree && tree[0] && tree[0].children) || [];
      if (scope === "bar") {
        var bar = root.filter(function (n) { return n.id === "1"; })[0] || root[0];
        (bar && bar.children || []).forEach(walk);
      } else {
        root.forEach(walk);
      }
      var seen = {};
      (S.shortcuts || []).forEach(function (s) { seen[siteKey(s.url)] = 1; });
      var added = 0, dup = 0, cap = 120;
      out.forEach(function (b) {
        if (added >= cap) return;
        var key = siteKey(b.url);
        if (seen[key]) { dup++; return; }
        seen[key] = 1;
        var nm = (b.name || "").slice(0, 24);
        if (!nm) { try { nm = new URL(b.url).hostname.replace(/^www\./, ""); } catch (e) { nm = "书签"; } }
        S.shortcuts.push({ name: nm, url: b.url, fromBookmark: true });
        added++;
      });
      if (added) { save(); paintDock(); openPanel(true); try { refreshSiteIcons(); } catch (e) {} try { applyGlobalDock(); } catch (e) {} }
      toast("已导入 " + added + " 个书签" + (dup ? "，跳过 " + dup + " 个重复" : "") + (added >= cap ? "（单次上限 " + cap + "）" : ""));
    });
  }
  var bmBar = document.getElementById("bmBar"), bmAll = document.getElementById("bmAll");
  if (bmBar) bmBar.onclick = function () { importBookmarks("bar"); };
  if (bmAll) bmAll.onclick = function () { importBookmarks("all"); };

  (document.getElementById("add") || {}).onclick = function () {
    var n = document.getElementById("newName").value.trim();
    var u = document.getElementById("newUrl").value.trim();
    if (!n || !u) return;
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    var sk = siteKey(u);
    var dupItem = (S.shortcuts || []).filter(function (s) { return siteKey(s.url) === sk; })[0];
    if (dupItem) { toast("该站点已在 Dock：" + dupItem.name); return; }
    var item = { name: n, url: u };
    S.shortcuts.push(item);
    save(); openPanel(true); paintDock();
    toast("正在获取 " + n + " 的图标…");
    fetchIconFor(item).then(function () {
      save(); paintDock(); openPanel(true);
      toast("图标已获取并保存到本地");
    }, function () {
      toast("没找到图标，下次打开会再试一次；也可点「图标」手动上传");
    });
    document.getElementById("newName").value = "";
    document.getElementById("newUrl").value = "";
  };

  (function () {
    var cs = document.getElementById("cSearch");
    if (cs) cs.addEventListener("input", function () { S.fgSearch = cs.value; applyColors(); });
    if (cs) cs.addEventListener("change", function () { save(); toast("搜索框颜色：" + cs.value.toUpperCase()); });
    var as = document.getElementById("cSearchAuto");
    if (as) as.onclick = function () { S.fgSearch = ""; save(); applyColors(); toast("搜索框颜色已恢复自动"); };

    var cb = document.getElementById("cBorder");
    if (cb) cb.addEventListener("input", function () { S.fgBorder = cb.value; applyColors(); });
    if (cb) cb.addEventListener("change", function () { save(); toast("搜索框边框：" + cb.value.toUpperCase()); });
    var ab = document.getElementById("cBorderAuto");
    if (ab) ab.onclick = function () { S.fgBorder = ""; save(); applyColors(); toast("边框颜色已恢复自动"); };

    var cc = document.getElementById("cClock");
    if (cc) cc.addEventListener("input", function () { S.fgClock = cc.value; applyColors(); });
    if (cc) cc.addEventListener("change", function () { save(); toast("时间颜色：" + cc.value.toUpperCase()); });
    var ac = document.getElementById("cClockAuto");
    if (ac) ac.onclick = function () { S.fgClock = ""; save(); applyColors(); toast("时间颜色已恢复自动"); };
  })();

  (document.getElementById("refetchIcons") || {}).onclick = function () {
    var defUrls = DEF.shortcuts.map(function (x) { return x.url; });
    var all = (S.shortcuts || []).filter(function (s) { return defUrls.indexOf(s.url) < 0; });
    if (!all.length) { toast("只有内置的 7 个快捷方式，它们用的是内置图标"); return; }
    var manual = all.filter(function (s) { return s.custom; });
    var targets = all;
    if (manual.length) {
      var names = manual.map(function (s) { return s.name; }).join("、");
      var go = confirm("检测到 " + manual.length + " 个手动设置的图标：\n" + names + "\n\n确定重新抓取会覆盖它们，继续吗？");
      if (!go) { targets = all.filter(function (s) { return !s.custom; }); }
    }
    if (!targets.length) { toast("已取消，手动图标保持不变"); return; }
    targets.forEach(function (s) { s.icon = null; s.iconV = 2; s.custom = false; s.norm = false; });
    save(); paintDock();
    toast("正在抓取 " + targets.length + " 个站点的高清图标…");
    var done = 0, ok = 0;
    targets.forEach(function (s) {
      fetchIconFor(s).then(function () { ok++; }, function () {}).then(function () {
        done++;
        if (done === targets.length) {
          save(); paintDock(); openPanel(true);
          toast("已更新 " + ok + "/" + targets.length + " 个图标" + (ok < targets.length ? "（部分站点没提供高清图）" : ""));
        }
      });
    });
  };

  (document.getElementById("exportCfg") || {}).onclick = function () {
    try {
      var slim = {};
      Object.keys(S).forEach(function (k) { if (k !== "playlist" && k.charAt(0) !== "_") slim[k] = S[k]; });
      var data = JSON.stringify(slim, null, 2);
      var blob = new Blob([data], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "startpage-config.json";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast("配置已导出，可在新标签页里导入");
    } catch (e) { toast("导出失败：" + e.message); }
  };

  (document.getElementById("importCfg") || {}).onclick = function () { document.getElementById("cfgFile").click(); };
  document.getElementById("cfgFile").onchange = function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function (ev) {
      try {
        var o = JSON.parse(ev.target.result);
        if (!o || typeof o !== "object") throw new Error("格式不对");
        ["engine","bgMode","img","clock24","theme","dockAlpha","font","clockWeight","historyLimit","fgSearch","fgClock","fgBorder","history","shortcuts","overlay","bgBlur","glass","showSeconds","blinkColon","showLunar","showWeather","city","fgWeather","showNotes","notes","notesPinned","imgKey","ctxMenu","prefix","hotkeys","intro","slideshow","slideSec","freeLayout","layout"].forEach(function (k) {
          if (o[k] !== undefined) S[k] = o[k];
        });
        // —— 配置校验：坏字段回退默认，避免 render 时报错 ——
        if (!Array.isArray(S.shortcuts)) S.shortcuts = clone(DEF.shortcuts);
        S.shortcuts = S.shortcuts.filter(function (x) { return x && typeof x.url === "string" && x.url; });
        if (!S.shortcuts.length) S.shortcuts = clone(DEF.shortcuts);
        if (!Array.isArray(S.history)) S.history = [];
        if (S.layout && typeof S.layout !== "object") S.layout = {};
        ["overlay","bgBlur","glass","historyLimit","clockWeight","dockAlpha"].forEach(function (k) {
          if (S[k] !== undefined && (!isFinite(Number(S[k])))) S[k] = DEF[k];
        });
        if (S.img && typeof S.img !== "string") S.img = "";
        if (window.SP_EDITION === "store" && (S.bgMode === "we" || S.bgMode === "anim")) S.bgMode = "image";
        save();
        render();
        openPanel();
        toast("配置已导入");
      } catch (err) { toast("导入失败：" + err.message); }
    };
    rd.readAsText(f);
    e.target.value = "";
  };

  (document.getElementById("reset") || {}).onclick = function () {
    if (!confirm("恢复默认？壁纸和 Dock 都会被重置。")) return;
    var d0 = clone(DEF);
    d0.glassDefaultFlatApplied = true;
    if (window.SP_EDITION === "store") {
      d0.bgMode = "image";
      d0.storeDefaultBgV1 = 1;
      d0.globalDock = false;
      d0.clipHistory = false;
    }
    Object.keys(S).forEach(function (k) { delete S[k]; });
    Object.keys(d0).forEach(function (k) { S[k] = d0[k]; });
    try { localStorage.removeItem("sp.bootImage"); localStorage.removeItem("sp.bootImageId"); } catch (e) {}
    save(); render(); openPanel(true);
  };

  // 搜索已拆到 modules/search.js（2.43.72）；列表视图由组合根注入
  var modSugView = window.SPModules && window.SPModules.sugView
    ? window.SPModules.sugView.init({
        host: document.getElementById("sug"),
        handlers: {
          onPick: function (v) { if (modSearch) modSearch.pick(v); },
          onRemove: function (v) { if (modSearch) modSearch.removeHistory(v); },
          onClear: function () { if (modSearch) modSearch.clearHistory(); }
        }
      })
    : null;
  var modSearch = window.SPModules && window.SPModules.search
    ? window.SPModules.search.init({ S: S, save: save, toast: toast, ENG: ENG, sugView: modSugView, bus: appBus })
    : null;

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && /^s$/i.test(e.key) && !e.altKey) {
      e.preventDefault();
      saveSession();
      return;
    }
    var _ae = document.activeElement;
    var _typing = _ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(_ae.tagName) || _ae.isContentEditable);
    var _panelOn = document.getElementById("mask").classList.contains("on");
    var _menuOn = (function () {
      var m = document.getElementById("appmenu");
      return !!(m && m.classList.contains("on"));
    })();
    var _clipOn = (function () {
      var c = document.getElementById("clipPanel");
      return !!(c && c.classList.contains("on"));
    })();
    var _interactive = _ae && /^(BUTTON|A)$/.test(_ae.tagName);
    if ((e.key === "/" || e.code === "Space" || e.key === " ") && !_typing && !_panelOn && !_menuOn && !_clipOn && _ae !== document.getElementById("q") && !_interactive) {
      e.preventDefault(); document.getElementById("q").focus();
    }
    if (e.key === "Escape") {
      closePanel();
      document.getElementById("q").blur();
    }
  });

  save();
  /* 脚本执行器已拆到 modules/script-runner.js */
  var modScriptRunner = window.SPModules && window.SPModules.scriptRunner
    ? window.SPModules.scriptRunner.init({ toast: toast, showRunResult: showRunResult })
    : null;
  /* 剪贴板已拆到 modules/clipboard.js；必须在 S 赋值之后初始化 */
  var modClipboard = window.SPModules && window.SPModules.clipboard
    ? window.SPModules.clipboard.init({ S: S, toast: toast })
    : null;
  if (modClipboard) modClipboard.installPasteMenu(document.getElementById("q"));
  try {
    var _pm = /[?&]mode=(style1|style2|style3)/.exec(location.search);
    if (_pm) S.mode = _pm[1];
  } catch (e) {}
  (function migrateBigImage() {
    try {
      if (S.img && S.img.indexOf("data:") === 0 && S.img.length > 600000 && !S.imgKey) {
        idbPut("bgimage", S.img).then(function () {
          S.imgKey = "bgimage"; S.img = "";
          try { save(); } catch (e) {}
          if (S.bgMode === "image") applyBackground();
        }, function () {});
      }
    } catch (e) {}
  })();
  refreshSiteIcons();
  render();
  (function showFirstRunTip() {
    var DISMISS_KEY = "sp.welcomeDismissed";
    try {
      if (!window.__spFirstRun || localStorage.getItem(DISMISS_KEY)) return;
    } catch (e) { return; }
    var box = document.createElement("aside");
    box.id = "welcomeTip";
    box.className = "welcome-tip";
    box.setAttribute("role", "status");
    box.setAttribute("aria-label", "首次使用提示");
    box.innerHTML =
      '<div class="welcome-tip-hd"><span>快速上手</span>' +
      '<button type="button" class="welcome-tip-x" aria-label="关闭首次使用提示" title="关闭">×</button></div>' +
      '<ul>' +
      '<li>右上角齿轮打开设置</li>' +
      '<li>设置里可切换三种样式和壁纸</li>' +
      '<li>Dock 的 ＋ 添加快捷方式</li>' +
      '</ul>';
    var x = box.querySelector(".welcome-tip-x");
    if (x) {
      x.onclick = function () {
        try { localStorage.setItem(DISMISS_KEY, "1"); } catch (e) {}
        box.remove();
      };
    }
    document.body.appendChild(box);
  })();
  refreshContrast();
  setInterval(function () {
    if (document.hidden) return;
    if (S.bgMode !== "video") return;
    refreshContrast();
  }, 10000);
  var resizeContrastTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeContrastTimer);
    resizeContrastTimer = setTimeout(refreshContrast, 300);
  }, { passive: true });
  normalizeIcons();
  var snEl = document.getElementById("scriptNew");
  if (snEl) snEl.onclick = function () { openScriptEditor(null); };
  var stEl = document.getElementById("scriptTeach");
  if (stEl) stEl.onclick = openTeachWizard;
  var smEl = document.getElementById("scriptManage");
  if (smEl) smEl.onclick = openScriptManager;
  var ssEl = document.getElementById("scriptSync");
  if (ssEl) ssEl.onclick = function () { syncFileScripts(true); };
  var seEl = document.getElementById("scriptExport");
  if (seEl) seEl.onclick = exportScripts;
  /* @full-only-start */
  var sevEl = document.getElementById("scriptElevate");
  if (sevEl) sevEl.onclick = function () {
    toast("正在请求管理员权限…");
    fetch("http://127.0.0.1:6806/elevate", { cache: "no-store", headers: BRIDGE_HEADERS })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || "提权失败");
        toast("请在 UAC 弹窗点「是」，桥接会自动重启");
        setTimeout(function () {
          fetch("http://127.0.0.1:6806/ping", { cache: "no-store" })
            .then(function (r) { return r.json(); })
            .then(function (p) { toast("桥接当前：" + (p && p.elevated ? "管理员" : "普通权限")); })
            .catch(function () {});
        }, 4000);
      })
      .catch(function (e) { toast("提权失败：" + (e && e.message ? e.message : e)); });
  };
  var sdEl = document.getElementById("scriptDiag");
  if (sdEl) sdEl.onclick = function () {
    toast("正在检查桥接…");
    fetch("http://127.0.0.1:6806/ping", { cache: "no-store", headers: BRIDGE_HEADERS })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error("ping 返回异常");
        return fetch("http://127.0.0.1:6806/win/list", { cache: "no-store", headers: BRIDGE_HEADERS });
      })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var n = (j && j.windows) ? j.windows.length : 0;
        toast("桥接正常" + (j && j.elevated ? "（管理员）" : "（普通权限）") + "：检测到 " + n + " 个窗口");
      })
      .catch(function (e) { toast("桥接不可用：" + (e && e.message ? e.message : e)); });
  };
  /* @full-only-end */
  setTimeout(bindSessionUI, 700);
  setTimeout(bindLauncher, 750);
  setTimeout(function () { syncFileScripts(false); }, 1100);
  setTimeout(function () { migrateNoteReadLater(); renderReadList(); }, 900);
  setTimeout(bindNoteTabs, 950);
    setTimeout(bindNoteMotion, 950);
  try {
    chrome.storage.onChanged.addListener(function (ch) {
      if (ch && ch.spReadLater) renderReadList();
    });
  } catch (e) {}

  setInterval(paintClock, 1000);
  setTimeout(ensurePlaying, 1500);


  window.__sp = {
    syncGlobalDock: syncGlobalDock,
    get S() { return S; },
    applyDock: applyDock,
    ENG: ENG,
    save: save, render: render, paintDock: paintDock, paintClock: paintClock, applyTheme: applyTheme,
    applyBackground: applyBackground, applyColors: applyColors, withReveal: withReveal,
    toast: toast, hostOf: hostOf, openPanel: openPanel,
    setImageFile: setImageFile, setVideoFile: setVideoFile,
    setClipWatch: modClipboard && modClipboard.setWatch,
    closeClipPanel: modClipboard && modClipboard.close,
    idbGet: idbGet, idbPut: idbPut, idbDel: idbDel,
    DEF: DEF, refreshContrast: refreshContrast, pickIcon: pickIcon
  };
})();

