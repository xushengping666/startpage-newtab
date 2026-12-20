/*
 * Monet 取色模块。
 *
 * 职责：
 * - 从壁纸（图片/视频/WE 画布/缓存首帧）采样主色；
 * - 生成 --monet-* 语义色板，供全站组件使用；
 * - 暴露 window.__applyMonet / __reapplyMonet / __spApplyMonetSync / __monetReset。
 *
 * 依赖：window.__sp、window.MCU（vendor/monet.js）、DOM 中的壁纸元素。
 * 自执行；必须在 app.js 之后加载。
 */
/* ===== 莫奈取色：从壁纸提取主色并生成 Material 色板 ===== */
(function () {
  var SP = window.__sp;
  if (!SP) return;
  var root = document.documentElement;
  var token = 0;
  var KEYS = [
    "primary","on-primary","primary-container","on-primary-container",
    "secondary","on-secondary","secondary-container","on-secondary-container",
    "surface","surface-low","surface-2","surface-high","surface-3","surface-highest",
    "on-surface","on-surface-variant","outline","outline-variant",
    "inverse-surface","inverse-on-surface"
  ];
  function clear() {
    token++;
    /* 切回中性色后，重新开启同一张壁纸也要重新应用色板。 */
    lastAppliedKey = "";
    root.classList.remove("monet-boot");
    for (var i = root.style.length - 1; i >= 0; i--) {
      var nm = root.style[i];
      if (nm && nm.indexOf("--monet-") === 0) root.style.removeProperty(nm);
    }
    var defaults = {
      "primary": "#5D5D63",
      "on-primary": "#FFFFFF",
      "primary-container": "#E3E1E6",
      "on-primary-container": "#1B1B1F",
      "secondary": "#5E5E63",
      "on-secondary": "#FFFFFF",
      "secondary-container": "#E4E1E6",
      "on-secondary-container": "#1B1B1F",
      "surface": "#FCF8F8",
      "surface-low": "#F6F3F6",
      "surface-2": "#F1EFF2",
      "surface-high": "#ECE9EE",
      "surface-3": "#E7E5E8",
      "surface-highest": "#E2E0E5",
      "on-surface": "#1B1B1F",
      "on-surface-variant": "#47464B",
      "outline": "#77767B",
      "outline-variant": "#CAC4D0",
      "inverse-surface": "#313033",
      "inverse-on-surface": "#F4EFF4"
    };
    if (!document.body.classList.contains("light")) {
      defaults = {
        "primary": "#CAC5CB",
        "on-primary": "#323035",
        "primary-container": "#49454F",
        "on-primary-container": "#E6E0E9",
        "secondary": "#CAC5CB",
        "on-secondary": "#323035",
        "secondary-container": "#4A454E",
        "on-secondary-container": "#E6E0E9",
        "surface": "#131316",
        "surface-low": "#131316",
        "surface-2": "#1F1F23",
        "surface-high": "#1F1F23",
        "surface-3": "#2A2A2F",
        "surface-highest": "#2A2A2F",
        "on-surface": "#E6E0E9",
        "on-surface-variant": "#CAC4D0",
        "outline": "#938F99",
        "outline-variant": "#49454F",
        "inverse-surface": "#E6E0E9",
        "inverse-on-surface": "#1B1B1F"
      };
    }
    KEYS.forEach(function (k) {
      if (defaults[k]) root.style.setProperty("--monet-" + k, defaults[k]);
      else root.style.removeProperty("--monet-" + k);
    });
  }
  function hsl(h, s, l) { return "hsl(" + Math.round((h + 360) % 360) + " " + Math.round(s * 100) + "% " + Math.round(l * 100) + "%)"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  var lastArgb = 0;
  var lastMode = "";
  var lastAppliedKey = "";
  var monetRetryTimer = null;
  var weMonetImg = null, weMonetUrl = "";
  function applyArgb(argb, force) {
    if (SP.S.monet === false || SP.S.monet === 0) return;
    lastArgb = argb;
    lastMode = SP.S.bgMode;
    try {
      var mcu = window.MCU;
      var isDark = !document.body.classList.contains("light");
      var variantName = SP.S.monetVariant === "vibrant" ? "vibrant" : "tonal";
      var keyNow = argb + ":" + (isDark ? "d" : "l") + ":" + variantName;
      /* 相同主色与主题已应用时直接跳过，避免定时轮询触发全页样式重算与存储写入 */
      if (!force && keyNow === lastAppliedKey && !root.classList.contains("monet-boot")) return;
      var s = null;
      /* 使用 Android 官方 Vibrant 方案：源色不变，仅换 tone 映射 */
      try {
        var variant = variantName === "vibrant" ? mcu.SchemeVibrant : mcu.SchemeTonalSpot;
        if (variant && mcu.Hct) {
          s = new variant(mcu.Hct.fromInt(argb), isDark, 0);
        }
      } catch (e) { s = null; }
      if (!s) {
        var theme = mcu.themeFromSourceColor(argb);
        s = isDark ? theme.schemes.dark : theme.schemes.light;
      }
      var hex = mcu.hexFromArgb;
      var vars = {};
      var set = function (k, v) {
        if (!v) return;
        var val = typeof v === "string" ? v : hex(v);
        vars[k] = val;
        root.style.setProperty("--monet-" + k, val);
      };
      set("primary", s.primary);
      set("primary-container", s.primaryContainer);
      set("on-primary-container", s.onPrimaryContainer);
      set("secondary-container", s.secondaryContainer);
      set("on-secondary-container", s.onSecondaryContainer);
      set("surface", s.surface);
      set("surface-2", s.surfaceContainerHigh || s.surface);
      set("surface-3", s.surfaceContainerHighest || s.surface);
      set("on-surface", s.onSurface);
      set("on-surface-variant", s.onSurfaceVariant);
      set("outline", s.outline);
      set("outline-variant", s.outlineVariant);
      set("on-primary", s.onPrimary);
      set("secondary", s.secondary);
      set("on-secondary", s.onSecondary);
      set("surface-low", s.surfaceContainerLow || s.surface);
      set("surface-high", s.surfaceContainerHigh || s.surface);
      set("surface-highest", s.surfaceContainerHighest || s.surface);
      set("inverse-surface", s.inverseSurface);
      set("inverse-on-surface", s.inverseOnSurface);
      if (isDark) {
        set("surface-2", s.surface);
        set("surface-3", s.surface);
        set("surface-low", s.surface);
        set("surface-high", s.surface);
        set("surface-highest", s.surface);
      }
      lastAppliedKey = keyNow;
      try {
        var isLightNow = !isDark;
        if (window.SPCache) {
          window.SPCache.setMonetPalette(isLightNow, SP.S, vars);
        } else {
          var cached = {};
          try { cached = JSON.parse(localStorage.getItem("sp.monet") || "{}") || {}; } catch (e2) {}
          cached.vars = vars;
          cached.sig = {
            light: isLightNow,
            theme: SP.S.theme || "auto",
            bgMode: SP.S.bgMode || "",
            weId: SP.S.weId || "",
            imgKey: SP.S.imgKey || ""
          };
          if (isLightNow) cached.lightVars = vars; else cached.darkVars = vars;
          localStorage.setItem("sp.monet", JSON.stringify(cached));
        }
      } catch (e) {}
      root.classList.remove("monet-boot");
    } catch (e) {}
  }
  /* 只保留最近一次 96×96 采样（36 KiB）。同一帧复用主色，深浅和风格仍由 applyArgb 判断。 */
  var samplePixels = null, sampleArgb = 0;
  function sameSample(frame) {
    if (!samplePixels) return false;
    for (var i = 0; i < frame.length; i++) {
      if (frame[i] !== samplePixels[i]) return false;
    }
    return true;
  }
  function quantizeSmall(src, w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(src, 0, 0, w, h);
    var data = ctx.getImageData(0, 0, w, h).data;
    if (!window.MCU || !window.MCU.QuantizerCelebi || !window.MCU.Score) return 0;
    var frame = w === 96 && h === 96 ? new Uint32Array(data.buffer, data.byteOffset, data.length / 4) : null;
    if (frame && sameSample(frame)) return sampleArgb;
    /* Celebi 接受的是 ARGB uint32 数组，不是 RGBA 字节；直接传 bytes 会得到错误主色 */
    var pixels = [];
    for (var i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 255) continue;
      pixels.push(((255 << 24) | (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]) >>> 0);
    }
    if (!pixels.length) return 0;
    var q = window.MCU.QuantizerCelebi.quantize(pixels, 96);
    /* 优先取画面中占比最高的主色（通常是背景），避免只取到人物发色等高饱和小面积颜色 */
    var best = 0, bestN = 0, total = 0;
    if (q && q.forEach) {
      q.forEach(function (n, argb) {
        total += n;
        var r = (argb >> 16) & 255, g = (argb >> 8) & 255, b = argb & 255;
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        if (mx < 28 || mn > 242) return;
        if (n > bestN) { bestN = n; best = argb; }
      });
    }
    if (!best || !total || bestN / total <= 0.12) {
      var ranked = window.MCU.Score.score(q);
      best = ranked && ranked.length ? ranked[0] : 0;
    }
    if (frame && best) { samplePixels = frame; sampleArgb = best; }
    return best;
  }
  /* 图片 ARGB 缓存签名：必须与 modules/wallpaper.js 的 bootStillSig() 完全一致。
     两处任一处修改时同步另一处，否则 sp.imgArgb 永远 miss，图片每次都会重新量化。 */
  function imageSigValue() {
    if (window.SPCache) return window.SPCache.imageSig(SP.S);
    if (SP.S.imgKey) return "k:" + SP.S.imgKey;
    if (SP.S.img) return "f:" + SP.S.img.length + ":" + SP.S.img.slice(-18);
    return "file";
  }
  /* 供 modules/wallpaper.js 的 saveBootStill 写入启动静帧 ARGB 缓存。
     写端有存在性判断；本文件未加载或异常时跳过调用，下次页面加载补齐。 */
  window.__spQuantizeSmall = quantizeSmall;

  function sample(src) {
    var my = ++token;
    if (!src) return;
    /* 统一先缩到 96×96 再量化：避免对 4K 封面/画布做全量 Celebi 量化造成 1-2 秒冻结 */
    if (src.tagName === "IMG" || src.tagName === "CANVAS" || src.tagName === "VIDEO") {
      if (src.tagName === "IMG" && (!src.complete || !src.naturalWidth)) {
        if (monetRetryTimer) clearTimeout(monetRetryTimer);
        monetRetryTimer = setTimeout(function () { try { window.__applyMonet(SP.S.monet !== false); } catch (e) {} }, 320);
        return;
      }
      try {
        var argb = quantizeSmall(src, 96, 96);
        if (argb && my === token) { applyArgb(argb); return; }
      } catch (e) {}
    }
  }
  function source() {
    try {
      if (SP.S.bgMode === "we" && SP.S.weId) {
        /* 冷启动优先用本机已保存的 WE 首帧取色，不依赖宿主/封面接口先就绪 */
        try {
          var weCached = window.SPCache ? window.SPCache.getWeVisual(SP.S, true) : "";
          if (weCached) {
            if (weMonetUrl !== weCached) {
              weMonetUrl = weCached;
              weMonetImg = new Image();
              weMonetImg.src = weCached;
            }
            return weMonetImg;
          }
        } catch (e) {}
        var weUrl = "http://127.0.0.1:6806/we/cover?id=" + encodeURIComponent(SP.S.weId);
        if (weUrl !== weMonetUrl) {
          weMonetUrl = weUrl;
          weMonetImg = new Image();
          weMonetImg.crossOrigin = "anonymous";
          weMonetImg.src = weUrl;
        }
        return weMonetImg;
      }
      if (SP.S.bgMode === "image") {
        try {
          var ith = window.SPCache ? window.SPCache.getImageThumb(SP.S) : "";
          if (ith) {
            if (weMonetUrl !== ith) { weMonetUrl = ith; weMonetImg = new Image(); weMonetImg.src = ith; }
            return weMonetImg;
          }
        } catch (e) {}
        var st = document.getElementById("stage");
        var bg = st && st.style.backgroundImage;
        var m = bg && /url\(["']?(.*?)["']?\)/.exec(bg);
        if (m && m[1]) { var t = new Image(); t.src = m[1]; return t; }
        var im = document.getElementById("bgimg");
        if (im && im.naturalWidth > 0) return im;
      }
      if (SP.S.bgMode === "video") {
        try {
          var vth = window.SPCache ? window.SPCache.getVideoThumb() : "";
          if (vth) {
            if (weMonetUrl !== vth) { weMonetUrl = vth; weMonetImg = new Image(); weMonetImg.src = vth; }
            return weMonetImg;
          }
        } catch (e) {}
        var v = document.getElementById("bgvideo");
        if (v && v.readyState >= 2 && v.videoWidth) return v;
      }
      if (SP.S.bgMode === "grad" || SP.S.bgMode === "anim") {
        var fx = document.getElementById("fx");
        var g = fx && getComputedStyle(fx).backgroundImage;
        var cols = g && g.match(/rgba?\([^)]+\)/g);
        if (cols && cols.length) {
          var c = document.createElement("canvas");
          c.width = 48; c.height = 32;
          var cx = c.getContext("2d");
          for (var i = 0; i < cols.length; i++) {
            cx.fillStyle = cols[i];
            cx.fillRect((i * 48) / cols.length, 0, 48 / cols.length + 1, 32);
          }
          return c;
        }
      }
    } catch (e) {}
    return null;
  }
  var observedLight = document.body.classList.contains("light");
  window.__spApplyMonetSync = function () {
    try {
      var nowLight = document.body.classList.contains("light");
      if (SP.S.monet === false || SP.S.monet === 0) {
        clear();
        observedLight = nowLight;
        return true;
      }
      if (SP.S.bgMode === "grad" || SP.S.bgMode === "anim") {
        var gSrc = source();
        if (gSrc) {
          sample(gSrc);
          observedLight = nowLight;
          return true;
        }
        return false;
      }
      if (lastArgb) {
        applyArgb(lastArgb);
        observedLight = nowLight;
        return true;
      }
      /* 尚未完成本次采样时，先从已缓存的同壁纸明暗色板同步落色，避免切换瞬间闪默认紫 */
      var pal = window.SPCache ? window.SPCache.getMonetPalette(nowLight, SP.S) : null;
      if (pal && pal.primary) {
        for (var k in pal) {
          if (pal[k]) root.style.setProperty("--monet-" + k, pal[k]);
        }
        lastAppliedKey = "";
        observedLight = nowLight;
        return true;
      }
    } catch (e) {}
    return false;
  };
  window.__monetReset = function () {
    lastArgb = 0;
    lastAppliedKey = "";
    lastMode = SP.S.bgMode;
    /* 取色开启时保留当前有效色板直到新壁纸取色落定，避免切壁纸期间侧边栏/面板闪白或闪灰 */
    if (SP.S.monet === false || SP.S.monet === 0) clear();
  };
  window.__reapplyMonet = function () {
    if (SP.S.monet === false || SP.S.monet === 0) { window.__applyMonet(false); return; }
    if (lastMode && lastMode !== SP.S.bgMode) { window.__applyMonet(true); return; }
    if (SP.S.bgMode === "grad" || SP.S.bgMode === "anim") {
      setTimeout(function () { try { window.__applyMonet(true); } catch (e) {} }, 40);
      return;
    }
    if (lastArgb) applyArgb(lastArgb);
  };
  try {
    if (!window.__monetThemeObserver) {
      window.__monetThemeObserver = true;
      var bodyEl = document.body;
      observedLight = bodyEl.classList.contains("light");
      var obs = new MutationObserver(function () {
        var nowLight = bodyEl.classList.contains("light");
        if (nowLight === observedLight) return;
        observedLight = nowLight;
        try { if (window.__reapplyMonet) window.__reapplyMonet(); } catch (e) {}
      });
      obs.observe(bodyEl, { attributes: true, attributeFilter: ["class"] });
    }
  } catch (e) {}
  window.__applyMonet = function (on) {
    if (on === false || on === 0 || SP.S.monet === false || SP.S.monet === 0) {
      document.documentElement.classList.add("monet-off");
      document.body.classList.add("monet-off");
      clear();
      return;
    }
    document.documentElement.classList.remove("monet-off");
    document.body.classList.remove("monet-off");
    /* 入场期间复用已算好的色板，避免重复量化抢主线程 */
    if (document.body.classList.contains("intro") && lastArgb) { applyArgb(lastArgb); return; }
    /* 图片：命中一次性 ARGB 缓存就不再从不同尺寸的图重复采样 */
    if (SP.S.bgMode === "image") {
      try {
        var cachedArgb = window.SPCache ? window.SPCache.getImgArgb(SP.S) : 0;
        if (cachedArgb) { applyArgb(cachedArgb); return; }
      } catch (e) {}
    }
    var src = source();
    if (!src) {
      if (lastMode !== SP.S.bgMode) { lastMode = SP.S.bgMode; }
      if ((SP.S.bgMode === "video" || SP.S.bgMode === "image") && !monetRetryTimer) {
        monetRetryTimer = setTimeout(function () {
          monetRetryTimer = null;
          try { window.__applyMonet(true); } catch (e) {}
        }, 500);
      }
      return;
    }
    if (src.tagName === "IMG" && !src.complete) { src.onload = function () { sample(src); }; return; }
    sample(src);
  };
  try {
    var vEl = document.getElementById("bgvideo");
    if (vEl && !vEl.__videoMonetBound) {
      vEl.__videoMonetBound = true;
      var videoSampleTimer = 0;
      ["loadeddata","playing","seeked"].forEach(function (ev) {
        vEl.addEventListener(ev, function () {
          clearTimeout(videoSampleTimer);
          videoSampleTimer = setTimeout(function () {
            if (SP.S.bgMode === "video" && SP.S.monet) window.__applyMonet(true);
          }, 300);
        });
      });
    }
  } catch (e) {}
  /* 仅视频壁纸按 10s 定时采样；图片/WE/渐变完全事件驱动，空闲零重算 */
  setInterval(function () {
    if (document.hidden) return;
    if (SP.S.bgMode !== "video" || !SP.S.monet) return;
    try { window.__applyMonet(true); } catch (e) {}
  }, 10000);

  /* 事件驱动：壁纸变化合并 350ms 去抖重取；主题变化同步校验 */
  try {
    var bus = window.SPModules && window.SPModules.busApi;
    if (bus) {
      var monetEvtTimer = 0;
      bus.on("wallpaper:changed", function () {
        clearTimeout(monetEvtTimer);
        var delay = document.documentElement.classList.contains("theme-switching") ? 820 : 350;
        monetEvtTimer = setTimeout(function () {
          var run = function () { try { window.__applyMonet(true); } catch (e) {} };
          if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 600 });
          else run();
        }, delay);
      });
      bus.on("theme:changed", function () {
        var nowLight = document.body.classList.contains("light");
        if (nowLight === observedLight) return;
        observedLight = nowLight;
        try { window.__reapplyMonet && window.__reapplyMonet(); } catch (e) {}
      });
    }
  } catch (e) {}

  /* 供切壁纸圆形揭示前同步采样已解码元素，让设置面板和壁纸配色随圆形边界同步变化 */
  function sampleNow(src) {
    if (SP.S.monet === false || SP.S.monet === 0) { clear(); return true; }
    if (src && (src.tagName === "IMG" || src.tagName === "CANVAS" || src.tagName === "VIDEO")) {
      var ok = src.tagName === "VIDEO" ? (src.readyState >= 2 && src.videoWidth > 0)
             : src.tagName === "IMG" ? (src.complete && src.naturalWidth > 0) : true;
      if (ok) {
        try {
          var argb = quantizeSmall(src, 96, 96);
          if (argb) { applyArgb(argb); return true; }
        } catch (e) {}
      }
    }
    try {
      var fallback = source();
      if (fallback) {
        if (fallback.tagName !== "IMG" || (fallback.complete && fallback.naturalWidth > 0)) {
          var argb2 = quantizeSmall(fallback, 96, 96);
          if (argb2) { applyArgb(argb2); return true; }
        }
      }
    } catch (e2) {}
    return false;
  }
  window.__spSampleMonetNow = sampleNow;

  /* 模块 API：跨模块调用统一走这里；方法惰性转发，避免捕获尚未赋值的全局别名。
     原有 window.__sp* 别名保留，供调试与旧脚本兼容。 */
  try {
    var monetApi = {
      apply: function (on) { return window.__applyMonet ? window.__applyMonet(on) : undefined; },
      applySync: function () { return window.__spApplyMonetSync ? window.__spApplyMonetSync() : undefined; },
      sampleNow: function (src) { return sampleNow(src); },
      reapply: function () { return window.__reapplyMonet ? window.__reapplyMonet() : undefined; },
      reset: function () { return window.__monetReset ? window.__monetReset() : undefined; },
      quantizeSmall: function (img, w, h) { return window.__spQuantizeSmall ? window.__spQuantizeSmall(img, w, h) : 0; },
      debug: function () {
        return {
          enabled: SP.S.monet !== false && SP.S.monet !== 0,
          variant: SP.S.monetVariant || "tonal",
          lastArgb: lastArgb || 0,
          lastAppliedKey: lastAppliedKey || ""
        };
      }
    };
    (window.SPModules = window.SPModules || {}).monet = { api: monetApi, debug: monetApi.debug };
  } catch (e) {}
})();
