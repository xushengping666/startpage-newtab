/*
 * 自动化与人工测试接口模块（空闲零开销）。
 *
 * 职责：
 * - 为人工（DevTools Console）与 AI / CDP 回归脚本提供统一的 window.__spTest 接口；
 * - 控制入口：snapshot / setTheme / setMode / setGlass / setMonet / openPanel / closePanel /
 *            openPlayer / openCtxMenu / closeCtxMenu / restore；
 * - 断言入口：checkHealth / checkZIndex / checkContrast / checkViewportBounds / checkPerf / runAll。
 *
 * 约束：
 * - 加载时不启动定时器、不监听全局事件、不创建 DOM，未调用时零性能开销；
 * - 放在 modules/debug.js 之后加载。
 */
(function () {
  function parseRgb(str) {
    if (!str) return null;
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i.exec(str);
    if (!m) return null;
    return {
      r: Math.round(parseFloat(m[1])),
      g: Math.round(parseFloat(m[2])),
      b: Math.round(parseFloat(m[3])),
      a: m[4] === undefined ? 1 : parseFloat(m[4])
    };
  }
  function relLum(c) {
    var ch = [c.r, c.g, c.b].map(function (v) {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function contrastRatio(fg, bg) {
    if (!fg || !bg) return null;
    var l1 = relLum(fg), l2 = relLum(bg);
    if (l1 < l2) { var t = l1; l1 = l2; l2 = t; }
    return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
  }
  function blendOver(fg, bg) {
    if (!fg) return bg;
    if (!bg || fg.a >= 1) return fg;
    var a = fg.a;
    return {
      r: Math.round(fg.r * a + bg.r * (1 - a)),
      g: Math.round(fg.g * a + bg.g * (1 - a)),
      b: Math.round(fg.b * a + bg.b * (1 - a)),
      a: 1
    };
  }
  function zNum(sel) {
    var el = document.querySelector(sel);
    if (!el) return null;
    var z = parseInt(getComputedStyle(el).zIndex, 10);
    return isNaN(z) ? 0 : z;
  }
  function getSP() { return window.__sp || null; }
  function getMods() { return window.SPModules || {}; }

  function snapshot() {
    var SP = getSP();
    var S = SP && SP.S;
    var root = getComputedStyle(document.documentElement);
    var np = document.querySelector(".np");
    var npBtn = document.querySelector(".np .btns button[data-a=playpause]");
    var foot = document.querySelector(".pnl-foot");
    return {
      version: (window.chrome && chrome.runtime && chrome.runtime.getManifest)
        ? chrome.runtime.getManifest().version : "",
      build: foot ? foot.textContent.trim() : "",
      state: S ? {
        mode: S.mode || "style1",
        theme: S.theme || "auto",
        bgMode: S.bgMode || "",
        glassMode: S.glassMode || "flat",
        monet: S.monet !== false && S.monet !== 0,
        monetVariant: S.monetVariant || "tonal",
        showNowPlaying: S.showNowPlaying !== false,
        shortcutsCount: (S.shortcuts || []).length
      } : null,
      classes: {
        html: document.documentElement.className,
        body: document.body.className,
        light: document.body.classList.contains("light")
      },
      monet: {
        primary: root.getPropertyValue("--monet-primary").trim(),
        primaryContainer: root.getPropertyValue("--monet-primary-container").trim(),
        onPrimaryContainer: root.getPropertyValue("--monet-on-primary-container").trim(),
        surface: root.getPropertyValue("--monet-surface").trim()
      },
      player: np ? {
        open: np.classList.contains("big"),
        ctlBg: npBtn ? getComputedStyle(npBtn).backgroundColor : "",
        ctlInk: npBtn ? getComputedStyle(npBtn).color : ""
      } : null,
      zIndex: {
        dockwrap: zNum(".dockwrap"),
        dock: zNum(".dock"),
        ctxmenu: zNum("#ctxmenu"),
        moremenu: zNum("#moremenu"),
        qmodal: zNum("#qmodal")
      },
      bus: getMods().busApi && getMods().busApi.debug ? getMods().busApi.debug() : null,
      cache: window.SPCache && window.SPCache.debug ? window.SPCache.debug() : null,
      domNodes: document.getElementsByTagName("*").length,
      errors: (window.__spErrors || []).slice(-10)
    };
  }

  function setTheme(theme, opts) {
    var SP = getSP();
    if (!SP || !SP.S) return false;
    var reveal = !!(opts && opts.reveal);
    if (reveal) {
      var btn = document.getElementById("themeBtn");
      var tm = getMods().theme && getMods().theme.api;
      if (tm && tm.switchTheme && btn) {
        tm.switchTheme(theme, btn);
        return true;
      }
    }
    SP.S.theme = theme;
    SP.save();
    SP.applyTheme();
    try {
      var tm2 = getMods().theme && getMods().theme.api;
      if (tm2 && tm2.paintThemeBtns) tm2.paintThemeBtns();
    } catch (e) {}
    return true;
  }

  function setMode(mode) {
    var SP = getSP();
    if (!SP || !SP.S) return false;
    SP.S.mode = mode;
    SP.save();
    var m = getMods().modes && getMods().modes.api;
    if (m && m.apply) m.apply();
    else if (SP.render) SP.render();
    return true;
  }

  function setGlass(mode) {
    var SP = getSP();
    if (!SP || !SP.S) return false;
    SP.S.glassMode = mode === "blur" ? "blur" : "flat";
    SP.save();
    document.body.classList.toggle("glass-flat", SP.S.glassMode === "flat");
    return true;
  }

  function setMonet(on, variant) {
    var SP = getSP();
    if (!SP || !SP.S) return false;
    SP.S.monet = !!on;
    if (variant === "tonal" || variant === "vibrant") SP.S.monetVariant = variant;
    SP.save();
    var ma = getMods().monet && getMods().monet.api;
    if (ma && ma.apply) ma.apply(!!on);
    else if (window.__applyMonet) window.__applyMonet(!!on);
    return true;
  }

  function openPanel(tab) {
    if (window.__spSettings && window.__spSettings.open) window.__spSettings.open();
    if (tab) {
      var a = document.querySelector('#pnlNav a[data-t="' + tab + '"]');
      if (a) a.click();
    }
    return !!(window.__spSettings && window.__spSettings.isOpen && window.__spSettings.isOpen());
  }

  function closePanel() {
    if (window.__spSettings && window.__spSettings.close) window.__spSettings.close();
    return !(window.__spSettings && window.__spSettings.isOpen && window.__spSettings.isOpen());
  }

  function openPlayer(open) {
    var np = getMods().nowPlaying && getMods().nowPlaying.api;
    if (np && np.setOpen) {
      np.setOpen(open !== false);
      return np.isOpen();
    }
    var el = document.querySelector(".np");
    if (!el) return false;
    el.classList.toggle("big", open !== false);
    return el.classList.contains("big");
  }

  function openCtxMenu(index) {
    var i = typeof index === "number" ? index : 0;
    var isS2 = document.body.classList.contains("mode-simple");
    var list = isS2
      ? document.querySelectorAll("#simpleApps .sa-item:not(.sa-add)")
      : document.querySelectorAll("#dock .tile");
    var target = list[i];
    if (!target) return { ok: false, reason: "no target icon at index " + i };
    var r = target.getBoundingClientRect();
    var ev = new MouseEvent("contextmenu", {
      bubbles: true, cancelable: true, view: window,
      clientX: Math.round(r.left + r.width / 2),
      clientY: Math.round(r.top + r.height / 2)
    });
    target.dispatchEvent(ev);
    var menu = document.getElementById("ctxmenu");
    var mr = menu ? menu.getBoundingClientRect() : null;
    return {
      ok: !!(menu && menu.classList.contains("on")),
      items: menu ? menu.querySelectorAll("button").length : 0,
      rect: mr ? { left: Math.round(mr.left), top: Math.round(mr.top), right: Math.round(mr.right), bottom: Math.round(mr.bottom) } : null
    };
  }

  function closeCtxMenu() {
    var menu = document.getElementById("ctxmenu");
    if (menu) menu.classList.remove("on");
    return true;
  }

  function restore(snap) {
    if (!snap || !snap.state) return false;
    var st = snap.state;
    setMode(st.mode);
    setGlass(st.glassMode);
    setMonet(st.monet, st.monetVariant);
    setTheme(st.theme);
    return true;
  }

  function checkHealth() {
    var SP = getSP();
    var mods = getMods();
    var issues = [];
    if (!SP) issues.push("window.__sp missing");
    if (!window.SPCore) issues.push("window.SPCore missing");
    if (SP && window.SPCore && SP.S !== window.SPCore.S) issues.push("SP.S !== SPCore.S");
    if (!window.SPCache) issues.push("window.SPCache missing");
    if (!mods.busApi) issues.push("SPModules.busApi missing");
    var errs = window.__spErrors || [];
    if (errs.length) issues.push("runtime errors: " + errs.length);
    return { ok: issues.length === 0, issues: issues, modules: mods.list ? mods.list().length : 0 };
  }

  function checkZIndex() {
    var z = {
      dockwrap: zNum(".dockwrap"),
      dock: zNum(".dock"),
      ctxmenu: zNum("#ctxmenu"),
      moremenu: zNum("#moremenu"),
      qmodal: zNum("#qmodal")
    };
    var issues = [];
    if (z.ctxmenu !== null && z.dock !== null && z.ctxmenu <= z.dock) {
      issues.push("ctxmenu (" + z.ctxmenu + ") <= dock (" + z.dock + ")");
    }
    if (z.moremenu !== null && z.dock !== null && z.moremenu <= z.dock) {
      issues.push("moremenu (" + z.moremenu + ") <= dock (" + z.dock + ")");
    }
    if (z.qmodal !== null && z.ctxmenu !== null && z.qmodal <= z.ctxmenu) {
      issues.push("qmodal (" + z.qmodal + ") <= ctxmenu (" + z.ctxmenu + ")");
    }
    return { ok: issues.length === 0, zIndex: z, issues: issues };
  }

  function checkContrast() {
    var results = [];
    var isLight = document.body.classList.contains("light");
    var baseCard = isLight ? { r: 245, g: 246, b: 248, a: 1 } : { r: 26, g: 26, b: 32, a: 1 };

    var pp = document.querySelector(".np .btns button[data-a=playpause]");
    if (pp) {
      var cs = getComputedStyle(pp);
      var bg = blendOver(parseRgb(cs.backgroundColor), baseCard);
      var fg = parseRgb(cs.color);
      var cr = contrastRatio(fg, bg);
      results.push({ name: "player.playpause", cr: cr, min: 4.5, ok: cr === null || cr >= 4.5 });
    }
    var tt = document.querySelector(".np .tt");
    var np = document.querySelector(".np");
    if (tt && np) {
      var bg2 = blendOver(parseRgb(getComputedStyle(np).backgroundColor), baseCard);
      var fg2 = parseRgb(getComputedStyle(tt).color);
      var cr2 = contrastRatio(fg2, bg2);
      results.push({ name: "player.title", cr: cr2, min: 4.5, ok: cr2 === null || cr2 >= 4.5 });
    }
    var issues = results.filter(function (r) { return !r.ok; }).map(function (r) {
      return r.name + " contrast " + r.cr + " < " + r.min;
    });
    return { ok: issues.length === 0, results: results, issues: issues };
  }

  function checkViewportBounds() {
    var sels = [".ctxmenu.on", ".moremenu.on", ".np.big"];
    var issues = [];
    var checked = [];
    var W = window.innerWidth, H = window.innerHeight;
    sels.forEach(function (s) {
      var el = document.querySelector(s);
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var out = r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1;
      checked.push({ selector: s, left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), ok: !out });
      if (out) issues.push(s + " exceeds viewport (" + W + "x" + H + ")");
    });
    return { ok: issues.length === 0, checked: checked, issues: issues };
  }

  function checkPerf(durationMs) {
    var dur = Math.max(250, Math.min(5000, parseInt(durationMs, 10) || 1000));
    return new Promise(function (resolve) {
      var deltas = [];
      var start = 0, last = 0;
      function tick(ts) {
        if (!start) { start = ts; last = ts; requestAnimationFrame(tick); return; }
        deltas.push(ts - last);
        last = ts;
        if (ts - start < dur) { requestAnimationFrame(tick); return; }
        var sorted = deltas.slice().sort(function (a, b) { return a - b; });
        var sum = deltas.reduce(function (a, b) { return a + b; }, 0);
        var avg = deltas.length ? sum / deltas.length : 0;
        var p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
        var dropped = deltas.filter(function (d) { return d > 25; }).length;
        var heap = (performance && performance.memory && performance.memory.usedJSHeapSize)
          ? Math.round(performance.memory.usedJSHeapSize / 104857.6) / 10 : null;
        resolve({
          ok: p95 <= 34,
          durationMs: Math.round(ts - start),
          frames: deltas.length,
          fps: avg > 0 ? Math.round(10000 / avg) / 10 : 0,
          avgFrameMs: Math.round(avg * 100) / 100,
          p95FrameMs: Math.round(p95 * 100) / 100,
          droppedFrames: dropped,
          domNodes: document.getElementsByTagName("*").length,
          jsHeapMB: heap
        });
      }
      requestAnimationFrame(tick);
    });
  }

  function runAll() {
    var results = {
      health: checkHealth(),
      zIndex: checkZIndex(),
      contrast: checkContrast(),
      viewportBounds: checkViewportBounds()
    };
    var passed = [], failed = [];
    Object.keys(results).forEach(function (k) {
      if (results[k].ok) passed.push(k);
      else failed.push({ name: k, issues: results[k].issues || [] });
    });
    return { ok: failed.length === 0, passed: passed, failed: failed, results: results };
  }

  var api = {
    snapshot: snapshot,
    setTheme: setTheme,
    setMode: setMode,
    setGlass: setGlass,
    setMonet: setMonet,
    openPanel: openPanel,
    closePanel: closePanel,
    openPlayer: openPlayer,
    openCtxMenu: openCtxMenu,
    closeCtxMenu: closeCtxMenu,
    restore: restore,
    checkHealth: checkHealth,
    checkZIndex: checkZIndex,
    checkContrast: checkContrast,
    checkViewportBounds: checkViewportBounds,
    checkPerf: checkPerf,
    runAll: runAll
  };

  window.__spTest = api;
  var M = window.SPModules = window.SPModules || {};
  if (typeof M.register === "function") {
    M.register("testApi", {
      meta: { label: "测试接口", description: "面向人工与 AI 的状态控制、健康/层级/对比度/帧率自检接口" },
      api: api,
      debug: function () { return { available: Object.keys(api) }; }
    });
  }
})();
