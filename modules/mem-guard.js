/*
 * 后台省内存与定时守护模块（视频释放状态机 + 天气/系统主题轮询）。
 *
 * 职责：
 * - 页面不可见持续 1.5s 后抓取当前帧快照并释放视频解码器，返回时无黑屏无缝恢复；
 * - 按当前配置动态启停天气、看门狗、遮挡暂停与系统主题轮询定时器。
 *
 * 依赖 ctx：S、SP、$、modWeather。
 * 对外：init(ctx) -> { syncTimers, bindMemory, debug }
 */
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("memGuard", {
    meta: { label: "省内存守护", description: "视频后台静帧释放状态机与按需定时器" },

    init: function (ctx) {
      var S = ctx.S, SP = ctx.SP, $ = ctx.$, modWeather = ctx.modWeather;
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

      var api = {
        syncTimers: syncTimers,
        bindMemory: bindMemory,
        debug: function () {
          return {
            memState: memState,
            snapActive: snapActive,
            timers: { weather: !!tWeather, watchdog: !!tWatchdog, focus: !!tFocus, theme: !!tTheme }
          };
        }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      return this.api && this.api.debug ? this.api.debug() : null;
    }
  });
})();
