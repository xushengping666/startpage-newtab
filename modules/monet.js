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
  var KEYS = ["primary","primary-container","on-primary-container","secondary-container","on-secondary-container","surface","surface-2","surface-3","on-surface","on-surface-variant","outline"];
  function clear() {
    token++;
    root.classList.remove("monet-boot");
    for (var i = root.style.length - 1; i >= 0; i--) {
      var nm = root.style[i];
      if (nm && nm.indexOf("--monet-") === 0) root.style.removeProperty(nm);
    }
    var defaults = {
      "primary": "#5D5D63",
      "primary-container": "#E3E1E6",
      "on-primary-container": "#1B1B1F",
      "secondary-container": "#E4E1E6",
      "on-secondary-container": "#1B1B1F",
      "surface": "#FCF8F8",
      "surface-2": "#F1EFF2",
      "surface-3": "#E7E5E8",
      "on-surface": "#1B1B1F",
      "on-surface-variant": "#47464B",
      "outline": "#77767B"
    };
    if (!document.body.classList.contains("light")) {
      defaults = {
        "primary": "#CAC5CB",
        "primary-container": "#49454F",
        "on-primary-container": "#E6E0E9",
        "secondary-container": "#4A454E",
        "on-secondary-container": "#E6E0E9",
        "surface": "#131316",
        "surface-2": "#1F1F23",
        "surface-3": "#2A2A2F",
        "on-surface": "#E6E0E9",
        "on-surface-variant": "#CAC4D0",
        "outline": "#938F99"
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
  var monetRetryTimer = null;
  var weMonetImg = null, weMonetUrl = "";
  function applyArgb(argb) {
    if (SP.S.monet === false || SP.S.monet === 0) return;
    lastArgb = argb;
    lastMode = SP.S.bgMode;
    try {
      var mcu = window.MCU;
      var isDark = !document.body.classList.contains("light");
      var s = null;
      /* 使用 Android 官方 Vibrant 方案：源色不变，仅换 tone 映射 */
      try {
        var variant = SP.S.monetVariant === "vibrant" ? mcu.SchemeVibrant : mcu.SchemeTonalSpot;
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
      try {
        var cached = {};
        try { cached = JSON.parse(localStorage.getItem("sp.monet") || "{}") || {}; } catch (e2) {}
        var isLightNow = !isDark;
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
      } catch (e) {}
      root.classList.remove("monet-boot");
    } catch (e) {}
  }
  function quantizeSmall(src, w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(src, 0, 0, w, h);
    var data = ctx.getImageData(0, 0, w, h).data;
    if (!window.MCU || !window.MCU.QuantizerCelebi || !window.MCU.Score) return 0;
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
    if (best && total && bestN / total > 0.12) return best;
    var ranked = window.MCU.Score.score(q);
    return ranked && ranked.length ? ranked[0] : 0;
  }
  /* 图片 ARGB 缓存签名：必须与 modules/wallpaper.js 的 bootStillSig() 完全一致。
     两处任一处修改时同步另一处，否则 sp.imgArgb 永远 miss，图片每次都会重新量化。 */
  function imageSigValue() {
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
          var thumb = localStorage.getItem("sp.we.bootThumb");
          var thumbId = localStorage.getItem("sp.we.bootThumbId") || "";
          if (thumb && thumbId === SP.S.weId) {
            if (weMonetUrl !== thumb) {
              weMonetUrl = thumb;
              weMonetImg = new Image();
              weMonetImg.src = thumb;
            }
            return weMonetImg;
          }
          var boot = localStorage.getItem("sp.we.bootFrame");
          var bootId = localStorage.getItem("sp.we.bootFrameId") || "";
          if (boot && bootId === SP.S.weId) {
            if (weMonetUrl !== boot) {
              weMonetUrl = boot;
              weMonetImg = new Image();
              weMonetImg.src = boot;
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
          var sig = imageSigValue();
          var ith = localStorage.getItem("sp.bootImageThumb");
          if (ith && (localStorage.getItem("sp.bootImageThumbId") || "") === sig) {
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
          var vth = localStorage.getItem("sp.bootVideoThumb");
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
  window.__spApplyMonetSync = function () {
    try { if (lastArgb) applyArgb(lastArgb); } catch (e) {}
  };
  window.__monetReset = function () {
    lastArgb = 0;
    lastMode = SP.S.bgMode;
    clear();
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
      var lastLight = bodyEl.classList.contains("light");
      var obs = new MutationObserver(function () {
        var nowLight = bodyEl.classList.contains("light");
        if (nowLight === lastLight) return;
        lastLight = nowLight;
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
        var ca = JSON.parse(localStorage.getItem("sp.imgArgb") || "null");
        if (ca && ca.argb && ca.sig === imageSigValue()) { applyArgb(ca.argb); return; }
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
      ["loadeddata","playing","seeked"].forEach(function (ev) {
        vEl.addEventListener(ev, function () { setTimeout(function () { try { window.__applyMonet(true); } catch (e) {} }, 300); });
      });
    }
  } catch (e) {}
  /* 定期只复用已算好的 ARGB，不再每 5 秒对 4K 封面做全量量化 */
  setInterval(function () {
    if (document.hidden) return;
    try { window.__reapplyMonet(); } catch (e) {}
    try { if (SP.S.bgMode === "video") window.__applyMonet(SP.S.monet !== false); } catch (e) {}
  }, 10000);

  /* 壁纸变化事件：合并 350ms 内的重复 emit，强制重取一次色 */
  try {
    var bus = window.SPModules && window.SPModules.busApi;
    if (bus) {
      var monetEvtTimer = 0;
      bus.on("wallpaper:changed", function () {
        clearTimeout(monetEvtTimer);
        monetEvtTimer = setTimeout(function () {
          try { window.__applyMonet(true); } catch (e) {}
        }, 350);
      });
    }
  } catch (e) {}

  /* 模块 API：跨模块调用统一走这里；方法惰性转发，避免捕获尚未赋值的全局别名。
     原有 window.__sp* 别名保留，供调试与旧脚本兼容。 */
  try {
    var monetApi = {
      apply: function (on) { return window.__applyMonet ? window.__applyMonet(on) : undefined; },
      applySync: function () { return window.__spApplyMonetSync ? window.__spApplyMonetSync() : undefined; },
      reapply: function () { return window.__reapplyMonet ? window.__reapplyMonet() : undefined; },
      reset: function () { return window.__monetReset ? window.__monetReset() : undefined; },
      quantizeSmall: function (img, w, h) { return window.__spQuantizeSmall ? window.__spQuantizeSmall(img, w, h) : 0; }
    };
    (window.SPModules = window.SPModules || {}).monet = { api: monetApi };
  } catch (e) {}
})();
