/*
 * 缓存与壁纸签名模块（单一事实源）。
 *
 * 职责：
 * - 统一管理 localStorage 中的启动静帧、缩略图、图片 ARGB 与 Monet 色板缓存；
 * - 提供唯一的 imageSig(S) 签名函数，消除 monet.js / wallpaper.js / boot.js 三处签名漂移；
 * - 提供 cache.debug() 与 cache.clear()，方便人工与 AI 测试排查缓存命中。
 *
 * 依赖：无（必须在 wallpaper.js / monet.js 之前加载）。
 * 对外：window.SPCache 与 SPModules.cache。
 */
(function () {
  var KEYS = {
    bootImage: "sp.bootImage",
    bootImageId: "sp.bootImageId",
    bootImageThumb: "sp.bootImageThumb",
    bootImageThumbId: "sp.bootImageThumbId",
    bootVideo: "sp.bootVideo",
    bootVideoId: "sp.bootVideoId",
    bootVideoThumb: "sp.bootVideoThumb",
    imgArgb: "sp.imgArgb",
    monet: "sp.monet",
    weFrame: "sp.we.bootFrame",
    weFrameId: "sp.we.bootFrameId",
    weMid: "sp.we.bootMid",
    weMidId: "sp.we.bootMidId",
    weThumb: "sp.we.bootThumb",
    weThumbId: "sp.we.bootThumbId"
  };

  function getStr(k) {
    try { return localStorage.getItem(k) || ""; } catch (e) { return ""; }
  }
  function setStr(k, v) {
    try {
      if (v === null || v === undefined) localStorage.removeItem(k);
      else localStorage.setItem(k, String(v));
      return true;
    } catch (e) { return false; }
  }
  function getJson(k) {
    try {
      var raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function setJson(k, obj) {
    try { localStorage.setItem(k, JSON.stringify(obj)); return true; } catch (e) { return false; }
  }

  /* 唯一图片签名规则：与 boot.js 保持一致 */
  function imageSig(S) {
    if (!S) return "file";
    if (S.imgKey) return "k:" + S.imgKey;
    if (S.img) return "f:" + S.img.length + ":" + S.img.slice(-18);
    return "file";
  }

  function monetSigMatches(sig, S) {
    if (!sig) return true;
    if (!S) return false;
    return (sig.bgMode || "") === (S.bgMode || "") &&
      (S.bgMode !== "we" || (sig.weId || "") === (S.weId || "")) &&
      (S.bgMode !== "image" || (sig.imgKey || "") === (S.imgKey || ""));
  }

  function getMonetPalette(isLight, S) {
    var cached = getJson(KEYS.monet);
    if (!cached || !monetSigMatches(cached.sig, S)) return null;
    var pal = isLight ? cached.lightVars : cached.darkVars;
    return (pal && pal.primary) ? pal : null;
  }

  function setMonetPalette(isLight, S, vars) {
    var cached = getJson(KEYS.monet) || {};
    cached.vars = vars;
    cached.sig = {
      light: !!isLight,
      theme: (S && S.theme) || "auto",
      bgMode: (S && S.bgMode) || "",
      weId: (S && S.weId) || "",
      imgKey: (S && S.imgKey) || ""
    };
    if (isLight) cached.lightVars = vars; else cached.darkVars = vars;
    return setJson(KEYS.monet, cached);
  }

  function getImgArgb(S) {
    var ca = getJson(KEYS.imgArgb);
    if (ca && ca.argb && ca.sig === imageSig(S)) return ca.argb;
    return 0;
  }

  function setImgArgb(S, argb) {
    if (!argb) return false;
    return setJson(KEYS.imgArgb, { sig: imageSig(S), argb: argb });
  }

  function getWeVisual(S, preferThumb) {
    var weId = (S && S.weId) || "";
    if (!weId) return "";
    var frame = getStr(KEYS.weFrame);
    var fid = getStr(KEYS.weFrameId);
    var thumb = getStr(KEYS.weThumb);
    var tid = getStr(KEYS.weThumbId);
    if (preferThumb) {
      if (thumb && tid === weId) return thumb;
      if (frame && fid === weId) return frame;
    } else {
      if (frame && fid === weId) return frame;
      if (thumb && tid === weId) return thumb;
    }
    return "";
  }

  function getImageThumb(S) {
    var th = getStr(KEYS.bootImageThumb);
    if (th && getStr(KEYS.bootImageThumbId) === imageSig(S)) return th;
    return "";
  }

  function getVideoThumb() {
    return getStr(KEYS.bootVideoThumb);
  }

  function clearVolatile() {
    [KEYS.monet, KEYS.imgArgb, KEYS.bootImage, KEYS.bootImageId, KEYS.bootImageThumb, KEYS.bootImageThumbId,
      KEYS.bootVideo, KEYS.bootVideoId, KEYS.bootVideoThumb].forEach(function (k) { setStr(k, null); });
  }

  function debug() {
    var sizes = {};
    Object.keys(KEYS).forEach(function (alias) {
      var k = KEYS[alias];
      var v = getStr(k);
      if (v) sizes[alias] = v.length;
    });
    return {
      keys: Object.keys(sizes).length,
      sizes: sizes,
      monetSig: (getJson(KEYS.monet) || {}).sig || null
    };
  }

  var api = {
    KEYS: KEYS,
    imageSig: imageSig,
    monetSigMatches: monetSigMatches,
    getMonetPalette: getMonetPalette,
    setMonetPalette: setMonetPalette,
    getImgArgb: getImgArgb,
    setImgArgb: setImgArgb,
    getWeVisual: getWeVisual,
    getImageThumb: getImageThumb,
    getVideoThumb: getVideoThumb,
    getStr: getStr,
    setStr: setStr,
    clearVolatile: clearVolatile,
    debug: debug
  };

  window.SPCache = api;
  var M = window.SPModules = window.SPModules || {};
  if (typeof M.register === "function") {
    M.register("cache", {
      meta: { label: "缓存", description: "启动静帧、缩略图、ARGB 与 Monet 缓存单一事实源" },
      api: api,
      debug: debug
    });
  } else {
    M.cache = { api: api, debug: debug };
  }
})();
