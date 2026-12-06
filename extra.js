
(function () {
  var SP = window.__sp;
  if (!SP) return;
  var S = SP.S;
  var $ = function (id) { return document.getElementById(id); };

  var D = {
    weId: "",
    weProps: {},
    weAutoBigIds: [],
    overlay: 18, monet: true, monetVariant: "tonal", bgBlur: 0, glass: 15, glassSat: 140, glassBright: 100, glassBorder: 18, glassFill: 0, frostTextInk: "#ffffff", frostIconInk: "#ffffff",
    showSeconds: true, blinkColon: true, showLunar: true,
    showWeather: true, city: "", wcache: null, fgWeather: "", memSave: true, glassMode: "flat", searchStyle: "glass", searchBorder: 2, searchWeight: 400, globalDock: true, globalDockCount: 8, dockHandle: true, dlEnabled: false, dlType: "pcl", dlDir: "", dlFollowBrowser: true, dlThreads: 8, dlEndpoint: "http://127.0.0.1:6800/jsonrpc", dlToken: "",
    showNotes: true, notes: "", notesPinned: false,
    ctxMenu: true, prefix: true, hotkeys: true, clipHistory: true, intro: true, dockLimit: 11, dockSize: 50, dockSize2: 50, dockSize3: 50, weQuality: "high", dockMenu: true, menuLinks: [],
    slideshow: false, slideSec: 60,
    freeLayout: false, layout: {}
  };
  function ensureDefaults() {
    Object.keys(D).forEach(function (k) { if (S[k] === undefined) S[k] = D[k]; });
  }
  ensureDefaults();
  /* 默认半透明；用户仍可在设置里切回实时模糊 */
  try {
    if (!S.glassDefaultFlatApplied) {
      S.glassMode = "flat";
      S.glassDefaultFlatApplied = true;
    }
  } catch (e) {}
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
  var modNotes = MODULES.notes ? MODULES.notes.init({ S: S, $: $, SP: SP, persist: persist, applyVars: applyVars }) : null;
  var modHotkeys = MODULES.hotkeys ? MODULES.hotkeys.init({ S: S, $: $ }) : null;
  var modSearchPrefix = MODULES.searchPrefix ? MODULES.searchPrefix.init({ S: S, $: $, SP: SP, persist: persist }) : null;
  var modCtxMenu = MODULES.ctxMenu ? MODULES.ctxMenu.init({ S: S, $: $, SP: SP, persist: persist, addToMenu: addToMenu }) : null;
  var modSlideshow = MODULES.slideshow ? MODULES.slideshow.init({ S: S, SP: SP, persist: persist }) : null;
  var modBookmarks = MODULES.bookmarks ? MODULES.bookmarks.init({ S: S, SP: SP, persist: persist, hasUrl: hasUrl }) : null;
  var modDockDensity = MODULES.dockDensity ? MODULES.dockDensity.init({ $: $ }) : null;

  var syncers = [];
  function persist() {
    SP.save();
    try { SP.syncGlobalDock && SP.syncGlobalDock(); } catch (e) {}
  }
  var DEFAULT_EP = {
    pcl: "http://127.0.0.1:6806",
    aria2: "http://127.0.0.1:6800/jsonrpc",
    qb: "http://127.0.0.1:8080"
  };
  function syncDlEndpoint() {
    var ep = DEFAULT_EP[S.dlType] || DEFAULT_EP.aria2;
    S.dlEndpoint = ep;
    persist();
    try {
      var inputs = document.querySelectorAll(".panel input.txt");
      Array.prototype.forEach.call(inputs, function (el) {
        if ((el.value || "").indexOf("http") === 0) el.value = ep;
      });
    } catch (e) {}
  }

  function onChange(key) {
    if (key === "clipHistory") { try { SP.setClipWatch(S.clipHistory); } catch (e) {} }
    if (key === "dlType") { syncDlEndpoint(); try { window.__spApplyDlType && window.__spApplyDlType(); } catch (e) {} }
    applyVars();
    if (key === "showWeather" || key === "city") modWeather && modWeather.load(true);
    if (key === "showNotes") modNotes && modNotes.render();
    if (key === "showSeconds" || key === "blinkColon" || key === "showLunar") SP.paintClock();
    if (key === "slideshow" || key === "slideSec") modSlideshow && modSlideshow.start();
    if (key === "dockLimit" || key === "dockMenu") applyOverflow();
    if (key === "dockSize" || key === "dockSize2" || key === "dockSize3") { try { SP.applyDock && SP.applyDock(); } catch (e) {} }
    if (key === "weQuality") { try { window.__spSetWeQuality && window.__spSetWeQuality(); SP.toast("WE 性能档位已切换（固定 30fps，下次加载生效）"); } catch (e) {} }
  }

  /* ---------------- 变量 ---------------- */
  function hexLum(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
    if (!m) return 1;
    var r = parseInt(m[1], 16) / 255, g = parseInt(m[2], 16) / 255, b = parseInt(m[3], 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  var body = document.body;
  function applyVars() {
    var r = document.documentElement.style;
    r.setProperty("--overlay", String(S.overlay / 100));
    r.setProperty("--bg-blur", S.bgBlur + "px");
    r.setProperty("--glass", S.glass + "px");
    r.setProperty("--glass-sat", (S.glassSat == null ? 140 : S.glassSat) + "%");
    r.setProperty("--glass-bright", String((S.glassBright == null ? 100 : S.glassBright) / 100));
    r.setProperty("--glass-border-a", String((S.glassBorder == null ? 18 : S.glassBorder) / 100));
    r.setProperty("--glass-fill-a", String((S.glassFill == null ? 0 : S.glassFill) / 100));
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
    body.classList.toggle("glass-flat", S.glassMode === "flat");
    try { if (window.__applyMonet) window.__applyMonet(S.monet !== false && S.monet !== 0); } catch (e) {}
    body.classList.toggle("search-outline", S.searchStyle === "outline");
    body.classList.toggle("search-center", S.searchPos === "center");
    body.classList.toggle("notes-pinned", !!S.notesPinned);
    var pinBtn = $("notePin");
    if (pinBtn) {
      pinBtn.classList.toggle("on", !!S.notesPinned);
      pinBtn.title = S.notesPinned ? "已固定置顶（点击取消）" : "固定置顶";
    }
    r.setProperty("--search-bw", (parseInt(S.searchBorder, 10) || 2) + "px");
    r.setProperty("--search-fw", String(S.searchWeight || 400));
    body.classList.toggle("bg-blur", (S.bgBlur || 0) > 0);
    var pn = document.querySelector(".panel");
    if (pn) { pn.style.backdropFilter = "blur(" + S.glass + "px) saturate(150%)"; pn.style.webkitBackdropFilter = "blur(" + S.glass + "px) saturate(150%)"; }
    document.body.classList.toggle("layout-edit", !!S.freeLayout);
    if (S.intro) {
      /* 只加一次；后续 applyVars 不能走 else 把正在播放的入场动画移除 */
      if (!body.__introDone) {
        body.classList.add("intro");
        body.__introDone = true;
        /* booting 最晚 1500ms + 24 个图标的延迟 1320ms + 动画 620ms，留余量 */
        setTimeout(function () { body.classList.remove("intro"); }, 3600);
      }
    } else {
      body.classList.remove("intro");
    }
    applyLayout();
    modNotes && modNotes.render();
    syncTimers();
    try { applyRealtimeGlassOnly(); } catch (e) {}
  }

  /* ---------------- 布局拖动 ---------------- */
  var nodes = {
    search: function () { return document.querySelector(".searchwrap"); },
    clock: function () { return document.querySelector(".center"); },   // 时钟+日期+天气 整块
    notes: function () { return $("notes"); }
  };
  /* [GLASS-ONLY] 实时毛玻璃独立设置更新，不触碰布局/便签/主题 */
  var RT_KEYS = { glass: 1, glassSat: 1, glassBright: 1, glassBorder: 1, glassFill: 1, glassMode: 1, frostTextInk: 1, frostIconInk: 1 };
  function syncRealtimeOpts() {
    var labels = ["玻璃强度", "玻璃饱和度", "玻璃亮度", "玻璃描边", "玻璃填充", "玻璃字体颜色", "玻璃图标颜色"];
    Array.prototype.forEach.call(document.querySelectorAll("#pnlMain .row"), function (r) {
      var l = r.querySelector(".lab");
      if (l && labels.indexOf(l.textContent.trim()) >= 0) r.style.display = S.glassMode === "blur" ? "" : "none";
    });
  }
  function applyRealtimeGlassOnly() {
    var r = document.documentElement.style;
    r.setProperty("--glass", (S.glass == null ? 15 : S.glass) + "px");
    r.setProperty("--glass-sat", (S.glassSat == null ? 140 : S.glassSat) + "%");
    r.setProperty("--glass-bright", String((S.glassBright == null ? 100 : S.glassBright) / 100));
    r.setProperty("--glass-border-a", String((S.glassBorder == null ? 18 : S.glassBorder) / 100));
    r.setProperty("--glass-fill-a", String((S.glassFill == null ? 0 : S.glassFill) / 100));
    r.setProperty("--frost-ink", S.frostTextInk || "#ffffff");
    r.setProperty("--frost-icon", S.frostIconInk || S.frostTextInk || "#ffffff");
    document.body.classList.toggle("glass-flat", S.glassMode === "flat");
    try { syncRealtimeOpts(); } catch (e) {}
  }

  function applyLayout() {
    var wEl = $("weather");
    if (wEl) { wEl.style.position = ""; wEl.style.left = ""; wEl.style.top = ""; wEl.style.transform = ""; wEl.style.zIndex = ""; }
    if (S.layout && S.layout.weather) { delete S.layout.weather; persist(); }
    Object.keys(nodes).forEach(function (k) {
      var el = nodes[k]();
      if (!el) return;
      var p = S.layout && S.layout[k];
      // 便签：没有手动摆放时，默认放在右侧垂直居中（与左侧唱片对称）
      if (!p && k === "notes" && !S.freeLayout) p = { x: 90, y: 50 };
      if ((S.freeLayout || k === "notes") && p) {
        el.style.position = "absolute";
        el.style.left = p.x + "%";
        el.style.top = p.y + "%";
        el.style.transform = "translate(-50%,-50%)";
        el.style.zIndex = "4";
      } else {
        el.style.position = ""; el.style.left = ""; el.style.top = "";
        el.style.transform = ""; el.style.zIndex = "";
      }
    });
  }
  function enableDrag() {
    Object.keys(nodes).forEach(function (k) {
      var el = nodes[k]();
      if (!el || el.__dragOn) return;
      el.__dragOn = true;
      el.addEventListener("pointerdown", function (ev) {
        var isNote = (k === "notes");
        if (isNote && S.notesPinned) return;
        if (!S.freeLayout && !isNote) return;
        if (ev.target.closest && ev.target.closest("button,a")) return;
        if (ev.target.closest && ev.target.closest("input,textarea")) {
          if (!S.freeLayout) return;      // 普通模式：只有标题栏能拖
        }
        var rect = el.getBoundingClientRect();
        var sx = ev.clientX, sy = ev.clientY, moved = false;
        function move(e2) {
          if (!moved && Math.abs(e2.clientX - sx) < 6 && Math.abs(e2.clientY - sy) < 6) return;
          moved = true;
          var vw = window.innerWidth, vh = window.innerHeight;
          var cx = rect.left + rect.width / 2 + (e2.clientX - sx);
          var cy = rect.top + rect.height / 2 + (e2.clientY - sy);
          var x = cx / vw * 100;
          var y = cy / vh * 100;
          x = Math.max(5, Math.min(95, x)); y = Math.max(5, Math.min(95, y));
          S.layout = S.layout || {};
          S.layout[k] = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
          applyLayout();
        }
        function up() {
          window.removeEventListener("pointermove", move);
          window.removeEventListener("pointerup", up);
          if (moved) persist();
        }
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
      });
    });
  }

  /* ---------------- 控件 ---------------- */
  function mkRow(label) {
    var row = document.createElement("div"); row.className = "row";
    var lab = document.createElement("span"); lab.className = "lab"; lab.textContent = label;
    row.appendChild(lab);
    for (var i = 1; i < arguments.length; i++) row.appendChild(arguments[i]);
    return row;
  }
  function mkToggle(key, text) {
    var b = document.createElement("button");
    b.textContent = text;
    var sync = function () { b.classList.toggle("on", !!S[key]); };
    b.onclick = function () { S[key] = !S[key]; persist(); sync(); onChange(key); };
    sync(); syncers.push(sync);
    return b;
  }
  function mkRange(key, min, max, suffix, w) {
    var wrap = document.createElement("span");
    wrap.style.cssText = "display:inline-flex;align-items:center;gap:8px;flex:1;max-width:300px";
    var r = document.createElement("input");
    r.type = "range"; r.min = min; r.max = max; r.step = 1; r.value = S[key];
    r.style.cssText = "flex:1;accent-color:#2f6fed;cursor:pointer;max-width:" + (w || 200) + "px";
    var v = document.createElement("span");
    v.style.cssText = "font-size:12.5px;color:#8d96a5;width:52px;text-align:right";
    var sync = function () { r.value = S[key]; v.textContent = S[key] + suffix; };
    r.addEventListener("input", function () { S[key] = parseInt(r.value, 10); v.textContent = S[key] + suffix; if (RT_KEYS[key]) applyRealtimeGlassOnly(); else applyVars(); });
    r.addEventListener("change", function () { persist(); onChange(key); });
    sync(); syncers.push(sync);
    wrap.appendChild(r); wrap.appendChild(v);
    return wrap;
  }

  function mkChoice(key, opts) {
    var wrap = document.createElement("span");
    wrap.style.cssText = "display:inline-flex;gap:6px";
    var btns = [];
    opts.forEach(function (o) {
      var b = document.createElement("button");
      b.textContent = o[1];
      b.onclick = function () { S[key] = o[0]; persist(); btns.forEach(function (x, i) { x.classList.toggle("on", opts[i][0] === S[key]); }); if (RT_KEYS[key]) applyRealtimeGlassOnly(); else applyVars(); };
      btns.push(b);
      wrap.appendChild(b);
    });
    var sync = function () { btns.forEach(function (x, i) { x.classList.toggle("on", opts[i][0] === S[key]); }); };
    sync(); syncers.push(sync);
    return wrap;
  }

  function mkColor(key, label) {
    var wrap = document.createElement("span");
    wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px";
    var inp = document.createElement("input");
    inp.type = "color"; inp.value = S[key] || "#ffffff";
    inp.title = label;
    inp.style.cssText = "width:38px;height:26px;padding:0;border:1px solid #3c4655;border-radius:7px;background:none;cursor:pointer";
    var auto = document.createElement("button");
    auto.textContent = "自动";
    var sync = function () {
      if (S[key]) inp.value = S[key];
      auto.classList.toggle("on", !S[key]);
    };
    inp.addEventListener("input", function () { S[key] = inp.value; persist(); if (RT_KEYS[key]) applyRealtimeGlassOnly(); else applyVars(); });
    inp.addEventListener("change", function () { persist(); applyVars(); });
    auto.onclick = function () { S[key] = ""; persist(); if (RT_KEYS[key]) applyRealtimeGlassOnly(); else applyVars(); sync(); };
    sync(); syncers.push(sync);
    wrap.appendChild(inp); wrap.appendChild(auto);
    return wrap;
  }

  function watchDock() {
    var dock = $("dock");
    if (!dock) return;
    modDockDensity && modDockDensity.update();
    if (window.MutationObserver) {
      new MutationObserver(function () { modDockDensity && modDockDensity.update(); }).observe(dock, { childList: true });
    }
  }

  /* ---------------- 省内存：后台释放视频（状态机 + 令牌） ---------------- */
  var memState = "idle";        // idle | snapshot | restoring
  var memToken = 0;
  var memTimer = null;
  var resumeAt = 0;
  var snapActive = false;

  function grabFrame() {
    var v = $("bgvideo");
    if (!v || v.readyState < 2 || !v.videoWidth) return null;
    try {
      var w = 1280, h = Math.round(v.videoHeight * (w / v.videoWidth));
      var cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(v, 0, 0, w, h);
      return cv.toDataURL("image/jpeg", 0.82);
    } catch (err) { return null; }
  }
  function setSnapshot(data) {
    var im = $("bgimg");
    if (!im || !data) return false;
    im.src = data;
    im.style.display = "block";
    snapActive = true;
    return true;
  }
  function clearSnapshot() {
    var im = $("bgimg");
    if (im) { im.removeAttribute("src"); im.style.display = "none"; }
    snapActive = false;
  }

  function releaseVideo() {
    if (!S.memSave || S.bgMode !== "video") return;
    if (memState === "snapshot") return;
    var v = $("bgvideo");
    if (!v || !v.getAttribute("src")) return;
    memToken++;                       // 作废所有进行中的回调
    var data = grabFrame();
    if (!data) {                      // 抓不到帧 → 只暂停，绝不黑屏
      try { v.pause(); } catch (err) {}
      return;
    }
    resumeAt = v.currentTime || 0;
    setSnapshot(data);
    try { v.pause(); v.removeAttribute("src"); v.load(); } catch (err) {}
    memState = "snapshot";
  }

  function restoreVideo() {
    memToken++;
    var token = memToken;
    clearTimeout(memTimer);
    var v = $("bgvideo");
    if (!v || S.bgMode !== "video") { clearSnapshot(); memState = "idle"; return; }
    if (memState === "idle" && v.getAttribute("src")) {
      clearSnapshot();
      if (v.paused && !vidUserPaused) {
        var pp = v.play(); if (pp && pp.catch) pp.catch(function () {});
      }
      return;                      // 不重建，避免重设 src 造成的卡顿
    }

    var t = resumeAt || 0;
    memState = "restoring";
    SP.applyBackground();             // 重新挂上视频源
    if (snapActive) v.style.visibility = "hidden";

    var finished = false;
    function finish(force) {
      if (finished) return;
      if (token !== memToken) return; // 已被新的切换取代
      if (!force && v.readyState < 2) return; // 还没就绪，等事件或兜底
      finished = true;
      clearTimeout(memTimer);
      v.removeEventListener("loadeddata", onReady);
      v.removeEventListener("canplay", onReady);
      try { if (t > 0.2 && Math.abs(v.currentTime - t) > 0.25) v.currentTime = t; } catch (err) {}
      v.style.visibility = "";
      var p = v.play(); if (p && p.catch) p.catch(function () {});
      clearSnapshot();
      memState = "idle";
    }
    function onReady() { finish(false); }
    v.addEventListener("loadeddata", onReady);
    v.addEventListener("canplay", onReady);
    memTimer = setTimeout(function () { finish(true); }, 1600);
  }

  var memBlurTimer = null;
  var memFocusTimer = null;
  function onLeave() {
    clearTimeout(memFocusTimer);
    clearTimeout(memBlurTimer);
    memBlurTimer = setTimeout(releaseVideo, 700);
  }
  function onBack() {
    clearTimeout(memBlurTimer);
    clearTimeout(memFocusTimer);
    memFocusTimer = setTimeout(restoreVideo, 120);
  }
  var tWeather = null, tWatchdog = null, tTheme = null, tFocus = null;

  function themePoll() {
    if ((S.theme || "auto") !== "system") return;
    try {
      var sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (sysDark !== lastSysDark) { lastSysDark = sysDark; SP.applyTheme(); }
    } catch (e) {}
  }

  function memWatchdog() {
    if (document.hidden || !S.memSave || S.bgMode !== "video") return;
    var v = $("bgvideo");
    if (!v) return;
    if (v.style.visibility === "hidden" && memState !== "restoring") v.style.visibility = "";
    if (memState === "snapshot" && !document.hidden) restoreVideo();
    if (memState === "idle" && v.getAttribute("src") && v.paused && !vidUserPaused) {
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
  }

  var autoPaused = false;
  // 只用「完全不可见」判断（Chrome/Edge 的原生遮挡检测会置 document.hidden）
  function isFullyHidden() {
    if (document.hidden || document.visibilityState === "hidden") return true;
    try { if (window.outerWidth === 0 || window.outerHeight === 0) return true; } catch (e) {}
    return false;
  }
  var hiddenSince = 0;
  function focusGuard() {
    if (S.bgMode !== "video") return;
    var v = $("bgvideo");
    if (!v || !v.getAttribute("src")) return;
    if (isFullyHidden()) {
      if (!hiddenSince) hiddenSince = Date.now();
      if (Date.now() - hiddenSince >= 1500 && !v.paused) {   // 持续不可见才暂停
        autoPaused = true; try { v.pause(); } catch (e) {}
      }
    } else {
      hiddenSince = 0;
      if (autoPaused && v.paused && memState !== "snapshot") {
        autoPaused = false;
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      }
    }
  }

  function syncTimers() {
    var needW = !!(S.showWeather && S.city);
    if (needW && !tWeather) tWeather = setInterval(function () { if (!document.hidden) modWeather && modWeather.load(false); }, 1800000);
    if (!needW && tWeather) { clearInterval(tWeather); tWeather = null; }

    var needD = !!(S.memSave && S.bgMode === "video");
    if (needD && !tWatchdog) tWatchdog = setInterval(memWatchdog, 4000);
    if (!needD && tWatchdog) { clearInterval(tWatchdog); tWatchdog = null; }

    var needF = (S.bgMode === "video");
    if (needF && !tFocus) tFocus = setInterval(focusGuard, 1500);
    if (!needF && tFocus) { clearInterval(tFocus); tFocus = null; }

    var needT = (S.theme || "auto") === "system";
    if (needT && !tTheme) tTheme = setInterval(themePoll, 3000);
    if (!needT && tTheme) { clearInterval(tTheme); tTheme = null; }
  }

  function bindMemory() {
    var hideCheck = null;
    function delayedLeave() {
      if (hideCheck) return;
      hideCheck = setTimeout(function () {
        hideCheck = null;
        if (isFullyHidden()) onLeave();
      }, 1500);                       // 必须持续不可见 1.5s 才真的暂停/释放
    }
    function cancelLeave() {
      if (hideCheck) { clearTimeout(hideCheck); hideCheck = null; }
    }
    document.addEventListener("visibilitychange", function () {
      if (isFullyHidden()) delayedLeave();
      else { cancelLeave(); onBack(); }
    });
    // 失焦本身不暂停（遮挡类应用/悬浮栏会造成瞬时 blur）
    window.addEventListener("blur", function () {
      if (isFullyHidden()) delayedLeave();
    });
    window.addEventListener("focus", function () { cancelLeave(); onBack(); });

  }
  var vidUserPaused = false;
  var lastSysDark = null;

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
  function siteKey(u) {
    try {
      var x = new URL(u);
      var h = x.hostname.toLowerCase().replace(/^(www|m|mobile|wap)\./, "");
      var p = (x.port && x.port !== "80" && x.port !== "443") ? ":" + x.port : "";
      return h + p;
    } catch (e) { return String(u || "").toLowerCase(); }
  }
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

  function parseLinks(text) {
    return String(text || "").split("\n").map(function (line) {
      line = line.trim();
      if (!line) return null;
      var name = "", url = "";
      if (line.indexOf("|") >= 0) {
        var p = line.split("|");
        name = p[0].trim(); url = p.slice(1).join("|").trim();
      } else { url = line; }
      if (!/^https?:\/\//i.test(url)) url = "https://" + url;
      if (!name) { try { name = new URL(url).hostname.replace(/^www\./, ""); } catch (e2) { name = url; } }
      return { name: name, url: url };
    }).filter(Boolean);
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
        S: S, $: $, SP: SP, persist: persist, syncers: syncers, toast: SP.toast,
        applyVars: applyVars, onChange: onChange, applyLayout: applyLayout, applyOverflow: applyOverflow,
        mkRow: mkRow, mkRange: mkRange, mkChoice: mkChoice, mkColor: mkColor, mkToggle: mkToggle,
        modSlideshow: modSlideshow, modWeather: modWeather, modBookmarks: modBookmarks
      })
    : null;

  function boot() {
    modSettings && modSettings.restoreDl();
    modSettings && modSettings.build();
    modSettings && modSettings.bindNav();
    applyVars();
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
    if (S.playlist && S.playlist.length) { savePlaylist(S.playlist); delete S.playlist; persist(); }
    modSlideshow && modSlideshow.loadPlaylist();
    setTimeout(function () { enableDrag(); applyVars(); }, 600);

    var maskEl = $("mask");
    if (maskEl && window.MutationObserver) {
      new MutationObserver(function () {
        if (maskEl.classList.contains("on")) {
          setTimeout(function () {
            ensureDefaults();
            modSettings && modSettings.build();
            syncers.forEach(function (f) { try { f(); } catch (e) {} });
            applyVars();
          }, 20);
        }
      }).observe(maskEl, { attributes: true, attributeFilter: ["class"] });
    }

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

    // 面板打开时同步状态
    var gear = $("gear");
    if (gear) gear.addEventListener("click", function () {
      setTimeout(function () {
        ensureDefaults();
        modSettings && modSettings.build();
        syncers.forEach(function (f) { try { f(); } catch (e) {} });
        applyVars();
        // 面板打开时再加载 WE 预览图，避免启动期无谓请求
        try { if (window.__spWePreview) window.__spWePreview(); } catch (e) {}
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

  /* WE 已拆到 modules/we.js */
  var modWe = window.SPModules && window.SPModules.we
    ? window.SPModules.we.init({
        SP: window.__sp,
        S: window.__sp && window.__sp.S,
        mkRow: window.__sp && window.__sp.mkRow
      })
    : null;

})();
