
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
  var PREFIX_ENG = { g: "google", gg: "google", b: "bing", bd: "baidu", z: "zhihu", tb: "taobao", gh: "github" };
  var sugLabel = null;
  function parseSearchPrefix(text) {
    if (S && S.prefix === false) return null;
    var raw = String(text || "").trim().replace(/^！/, "!");
    var m = /^!\s*([a-zＡ-Ｚａ-ｚ]{1,8})([\s\S]*)$/i.exec(raw);
    if (!m) return null;
    var letters = m[1].replace(/[Ａ-Ｚａ-ｚ]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    }).toLowerCase();
    var rest = m[2] || "";
    // 取“最长且已知”的别名：!ghrust -> gh + rust，!grust -> g + rust
    var alias = null;
    for (var len = Math.min(letters.length, 3); len >= 1; len--) {
      var a = letters.slice(0, len);
      if (PREFIX_ENG[a]) { alias = a; break; }
    }
    if (!alias) return { alias: letters, engine: null, query: ((rest ? letters.slice(0) + rest : letters)).trim() };
    var query = (letters.slice(alias.length) + rest).trim();
    return { alias: alias, engine: PREFIX_ENG[alias], query: query };
  }


  function two(n) { return n < 10 ? "0" + n : "" + n; }

  var _lastStamp = "";
  var _seg = [], _lunarCache = { key: "", v: "" };

  function renderClockText(txt) {
    var el = document.getElementById("clock");
    if (!S.blinkColon) { if (el.textContent !== txt) el.textContent = txt; _seg = []; return; }
    var parts = txt.split(":");
    if (_seg.length !== parts.length) {
      el.innerHTML = "";
      _seg = [];
      parts.forEach(function (p, i) {
        if (i) { var c = document.createElement("span"); c.className = "colon"; c.textContent = ":"; el.appendChild(c); }
        var s = document.createElement("span"); s.textContent = p; el.appendChild(s); _seg.push(s);
      });
    } else {
      parts.forEach(function (p, i) { if (_seg[i].textContent !== p) _seg[i].textContent = p; });
    }
  }

  function paintClock() {
    if (document.hidden) return;
    var d = new Date(), h = d.getHours(), m = two(d.getMinutes());
    var secPart = S.showSeconds ? (":" + two(d.getSeconds())) : "";
    var txt = S.clock24
      ? (two(h) + ":" + m + secPart)
      : ((h % 12 || 12) + ":" + m + secPart + (h < 12 ? " AM" : " PM"));
    var wd = ["星期日","星期一","星期二","星期三","星期四","星期五","星期六"][d.getDay()];
    var lunar = S.showLunar ? lunarStr(d) : "";
    var dateStr = d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 · " + wd + (lunar ? " · " + lunar : "");
    var stamp = txt + "|" + dateStr;
    if (stamp !== _lastStamp) {
      _lastStamp = stamp;
      renderClockText(txt);
      document.getElementById("date").textContent = dateStr;
      var sc = document.getElementById("simpleClock");
      if (sc) {
        var st = sc.querySelector(".sc-time"), sd = sc.querySelector(".sc-date");
        if (st) st.textContent = txt;
        if (sd) sd.textContent = dateStr;
      }
      // 自动主题只在跨过昼夜分界时重算，避免每次时钟变化重复计算主题与写存储
      if ((S.theme || "auto") === "auto") {
        if (autoLight(h) !== document.body.classList.contains("light")) applyTheme();
      }
    }
  }

  function cnDayNum(n) {
    var dg = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
    if (n <= 0) return "";
    if (n <= 10) return "初" + dg[n];
    if (n < 20) return "十" + dg[n - 10];
    if (n === 20) return "二十";
    if (n < 30) return "廿" + dg[n - 20];
    return "三十";
  }

  function lunarStr(d) {
    var key = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
    if (_lunarCache.key === key) return _lunarCache.v;
    try {
      var mo = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { month: "long" }).format(d);
      var dy = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { day: "numeric" }).format(d).replace(/[^0-9]/g, "");
      var n = parseInt(dy, 10);
      var out = mo + (n ? cnDayNum(n) : "");
      _lunarCache = { key: key, v: out };
      return out;
    } catch (e) { return ""; }
  }

  var v = document.getElementById("bgvideo");
  var im = document.getElementById("bgimg");
  var fx = document.getElementById("fx");
  var weStage = document.getElementById("weStage");
  var fxRaf = null, fxT0 = 0;
  function stopFxMotion() {
    if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = null; }
    fx.style.transform = "";
  }
  function startFxMotion() {
    stopFxMotion();
    fxT0 = performance.now();
    function tick(t) {
      if (S.bgMode !== "anim") { fxRaf = null; return; }
      var s = (t - fxT0) / 1000;
      var x = Math.sin(s / 9) * 7.5;
      var y = Math.cos(s / 11.5) * 5.5;
      var sc = 1.07 + (Math.sin(s / 13) + 1) / 2 * 0.11;
      fx.style.transform = "translate3d(" + x.toFixed(2) + "%," + y.toFixed(2) + "%,0) scale(" + sc.toFixed(3) + ")";
      fxRaf = requestAnimationFrame(tick);
    }
    fxRaf = requestAnimationFrame(tick);
  }

  window.__spApplyBg = function () { try { applyBackground(); } catch (e) {} };

  var lastBootStill = "";
  function bootStillSig() {
    if (S.imgKey) return "k:" + S.imgKey;
    if (S.img) return "f:" + S.img.length + ":" + S.img.slice(-18);
    return "file";
  }
  function drawBootCover(ctx, src, W, H) {
    var sw = src.videoWidth || src.naturalWidth || src.width || 0;
    var sh = src.videoHeight || src.naturalHeight || src.height || 0;
    if (!sw || !sh) return;
    var s = Math.max(W / sw, H / sh);
    var dw = sw * s, dh = sh * s;
    ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }
  function saveBootStill(url) {
    var sig = bootStillSig();
    if (!url || !sig || url === lastBootStill) return;
    lastBootStill = url;
    var img = new Image();
    img.onload = function () {
      try {
        var c = document.createElement("canvas");
        c.width = 1600; c.height = Math.max(400, Math.round(1600 * window.innerHeight / Math.max(1, window.innerWidth)));
        drawBootCover(c.getContext("2d"), img, c.width, c.height);
        localStorage.setItem("sp.bootImage", c.toDataURL("image/jpeg", .8));
        localStorage.setItem("sp.bootImageId", sig);
        try {
          var t2 = document.createElement("canvas");
          t2.width = 192; t2.height = 108;
          drawBootCover(t2.getContext("2d"), img, 192, 108);
          localStorage.setItem("sp.bootImageThumb", t2.toDataURL("image/jpeg", .72));
          localStorage.setItem("sp.bootImageThumbId", sig);
        } catch (e2) {}
        try {
          /* 同一张原图只算一次 ARGB，之后启动/运行时都用这一份 */
          var argb = quantizeSmall(img, 96, 96);
          if (argb) localStorage.setItem("sp.imgArgb", JSON.stringify({ sig: sig, argb: argb }));
        } catch (e3) {}
      } catch (e) {}
    };
    img.src = url;
  }
  function setStageWall(url) {
    try {
      var st = document.getElementById("stage");
      if (!st) return;
      if (url) {
        st.style.backgroundImage = 'url("' + url + '")';
        st.style.backgroundSize = "cover";
        st.style.backgroundPosition = "center";
        st.style.backgroundRepeat = "no-repeat";
        if (S.bgMode === "image") saveBootStill(url);
      } else {
        st.style.backgroundImage = "";
      }
    } catch (e) {}
  }

  function hideAll(releaseVideo, keepImage) {
    stopFxMotion();
    if (weStage) weStage.style.display = "none";
    fx.style.display = "none";
    if (!keepImage) im.style.display = "none";
    v.style.display = "none";
    try { v.pause(); } catch (e) {}
    if (releaseVideo && v.getAttribute("src")) {
      try { v.removeAttribute("src"); v.load(); } catch (e2) {}
    }
  }

  function armGesturePlay() {
    if (window.__spGesture) return;
    window.__spGesture = true;
    var once = function () {
      window.__spGesture = false;
      document.removeEventListener("pointerdown", once);
      document.removeEventListener("keydown", once);
      ensurePlaying();
    };
    document.addEventListener("pointerdown", once);
    document.addEventListener("keydown", once);
  }

  function ensurePlaying() {
    if (S.bgMode !== "video") return;
    var vv = document.getElementById("bgvideo");
    if (!vv || !vv.src) return;
    if (!vv.paused) return;
    vv.muted = true;
    var p = vv.play();
    if (p && p.catch) p.catch(function () { armGesturePlay(); });
  }

  function playVideoSrc(src) {
    try {
      if (window.__vidBlobUrl && window.__vidBlobUrl !== src) URL.revokeObjectURL(window.__vidBlobUrl);
      window.__vidBlobUrl = (src && src.indexOf("blob:") === 0) ? src : "";
    } catch (e) {}
    hideAll();
    v.onerror = null;
    v.src = src;
    v.style.display = "block";
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }


  function fallbackToAnim(msg) {
    S.bgMode = "grad"; save(); applyBackground();
    if (msg) toast(msg);
  }

  var lastVideoPosterAt = 0;
  function saveBootVideoPoster(v) {
    try {
      if (!v || !v.videoWidth || !v.videoHeight) return;
      if (Date.now() - lastVideoPosterAt < 5000) return;
      lastVideoPosterAt = Date.now();
      var c = document.createElement("canvas");
      c.width = 1600; c.height = Math.max(400, Math.round(1600 * window.innerHeight / Math.max(1, window.innerWidth)));
      drawBootCover(c.getContext("2d"), v, c.width, c.height);
      localStorage.setItem("sp.bootVideo", c.toDataURL("image/jpeg", .8));
      localStorage.setItem("sp.bootVideoId", "video");
      try {
        var tc = document.createElement("canvas");
        tc.width = 192; tc.height = 108;
        drawBootCover(tc.getContext("2d"), v, 192, 108);
        localStorage.setItem("sp.bootVideoThumb", tc.toDataURL("image/jpeg", .72));
      } catch (e2) {}
    } catch (e) {}
  }
  function applyBackground() {
    var mode = S.bgMode;
    if (mode === "grad" || mode === "anim") { try { document.documentElement.classList.remove("sp-boot-we"); } catch (e) {} }
    try {
      var prevMode = document.body.dataset.bgMode || "";
      document.body.dataset.bgMode = mode;
      document.documentElement.classList.toggle("we-bg", mode === "we");
      if (prevMode && prevMode !== mode && window.__monetReset) window.__monetReset();
    } catch (e) {}
    if (mode !== "image") setStageWall("");
    hideAll(mode !== "video", mode === "image");
    var wr = document.getElementById("weRow");
    if (wr) wr.style.display = (mode === "we") ? "" : "none";
    if (mode !== "we" && window.__spUnmountWe) { try { window.__spUnmountWe(); } catch (e) {} }
    if (mode === "we") {
      hideAll(true, false);
      if (weStage) weStage.style.display = "block";
      try { if (window.__spMountWe) window.__spMountWe(S.weId); } catch (e) {}
      return;
    }
    if (mode === "video") {
      var settled = false, timer = null;
      var useFile = function () {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        v.onerror = function () {
          if (!S.videoWarned) {
            S.videoWarned = true;
            try { save(); } catch (e) {}
            fallbackToAnim("没找到视频，已切回动态渐变。把视频命名 bg.mp4 放进文件夹即可自动播放");
          } else {
            fallbackToAnim("");
          }
        };
        v.onloadeddata = function () {
          hideAll(); v.style.display = "block"; refreshContrast(); saveBootVideoPoster(v);
          try { document.documentElement.classList.remove("sp-boot-we"); } catch (e) {}
          var pp = v.play(); if (pp && pp.catch) pp.catch(function () { armGesturePlay(); });
        };
        v.oncanplay = function () { ensurePlaying(); };
        v.src = "bg.mp4";
        v.style.display = "block";
        var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () { armGesturePlay(); });
      };
      timer = setTimeout(useFile, 800);
      idbGet("bgvideo").then(function (blob) {
        if (settled) return;
        if (blob && blob.size) { settled = true; clearTimeout(timer); playVideoSrc(URL.createObjectURL(blob)); }
        else { useFile(); }
      }, function () { useFile(); });
      return;
    }
    if (mode === "image") {
      /* 图片可能异步解码，稍后重新取一次色；96×96 采样成本很低 */
      setTimeout(function () { try { if (window.__applyMonet) window.__applyMonet(S.monet !== false); } catch (e) {} }, 360);
      // 图片模式下由 #stage 的 background-image 承担显示，隐藏渐变层避免盖住
      fx.style.display = "none"; fx.className = ""; stopFxMotion();
      im.onerror = function () { im.style.display = "none"; fallbackToAnim("图片加载失败，已切回渐变"); toast("壁纸图片加载失败，请换一张 jpg/png 再试"); };
      if (S.img) {
        im.src = S.img;
        im.style.display = "none";
        setStageWall(S.img);
        im.onload = function () { setStageWall(im.currentSrc || im.src); refreshContrast(); };
        setTimeout(refreshContrast, 150);
        return;
      }
      if (S.imgKey) {
        var tries = 2;
        var loadKeyed = function () {
          idbGet(S.imgKey).then(function (v) {
            if (!v) throw new Error("empty");
            im.onerror = function () { im.style.display = "none"; toast("壁纸图片解码失败，请重新选择"); };
            if (typeof v === "string") {
              im.src = v;
              setStageWall(v);
              // 旧数据：大 base64 自动转成 Blob，减少下次加载/切窗时的解码卡顿
              if (v.length > 900000 && S.imgKey) {
                fetch(v).then(function (r) { return r.blob(); }).then(function (b2) {
                  if (b2 && b2.size > 0) idbPut(S.imgKey, b2);
                }).catch(function () {});
              }
            }
            else {
              try { if (im.__blobUrl) URL.revokeObjectURL(im.__blobUrl); } catch (e0) {}
              var u = URL.createObjectURL(v);
              im.__blobUrl = u;
              im.src = u;
              setStageWall(u);
            }
            im.style.display = "none";
            im.onload = function () { try { setStageWall(im.currentSrc || im.src); } catch (e) {} refreshContrast(); };
            setTimeout(refreshContrast, 150);
          }).catch(function () {
            if (tries-- > 0) { try { idbReset(); } catch (e) {} setTimeout(loadKeyed, 350); return; }
            // 多次失败不切模式，保留已加载的画面，等自愈重试
            if (im.getAttribute("src")) { im.style.display = "block"; refreshContrast(); return; }
            im.style.display = "none";
            toast("壁纸读取失败，稍后自动重试；可重新选择图片");
          });
        };
        loadKeyed();
        return;
      }
      var cands = ["bg.jpg", "bg.jpeg", "bg.png", "bg.webp"];
      var ci = 0;
      var tryNext = function () {
        if (ci >= cands.length) { fallbackToAnim("没找到图片，已切回动态渐变。把图片命名为 bg.jpg 放进文件夹，或直接拖到页面上"); return; }
        im.onerror = function () { ci++; tryNext(); };
        im.onload = function () { setStageWall(im.currentSrc || im.src); im.style.display = "none"; refreshContrast(); };
        im.src = cands[ci];
        im.style.display = "block";
      };
      tryNext();
      return;
    }
    if (mode === "grad") { fx.style.display = "block"; fx.className = ""; stopFxMotion(); return; }
    fx.style.display = "block"; fx.className = "anim";
    startFxMotion();
  }

  function colorOf(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return "linear-gradient(135deg, hsl(" + h + ",62%,55%), hsl(" + ((h + 45) % 360) + ",64%,42%))";
  }

  var AUTO_ALL_ICONS = false;
  var IS_EXT = (function () { try { return !!(window.chrome && chrome.runtime && chrome.runtime.id); } catch (e) { return false; } })();

  function trimBox(img) {
    if (!img.width || !img.height) return null;
    var c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    var ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    var d;
    try { d = ctx.getImageData(0, 0, c.width, c.height).data; } catch (e) { return null; }
    var minX = c.width, minY = c.height, maxX = -1, maxY = -1;
    for (var y = 0; y < c.height; y++) {
      for (var x = 0; x < c.width; x++) {
        var i = (y * c.width + x) * 4;
        if (d[i + 3] < 24) continue;
        if (d[i] > 244 && d[i + 1] > 244 && d[i + 2] > 244) continue;
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (maxX < 0) return null;
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  function composeTile(img, size, ratio) {
    var r = ratio || 0.74;
    var cv = document.createElement("canvas");
    cv.width = size; cv.height = size;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    var box = trimBox(img) || { x: 0, y: 0, w: img.width, h: img.height };
    var inner = size * r;
    var sc = Math.min(inner / box.w, inner / box.h);
    var w = Math.max(1, Math.round(box.w * sc)), hh = Math.max(1, Math.round(box.h * sc));
    ctx.drawImage(img, box.x, box.y, box.w, box.h, (size - w) / 2, (size - hh) / 2, w, hh);
    return cv.toDataURL("image/png");
  }

  function loadImgToDataUrl(url, size) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        try { res(composeTile(img, size)); } catch (e) { rej(e); }
      };
      img.onerror = function () { rej(new Error("img")); };
      img.src = url;
    });
  }

  function pickBestIcon(doc, host) {
    var links = Array.prototype.slice.call(doc.querySelectorAll("link[rel]"));
    var best = null, bestScore = -1;
    links.forEach(function (l) {
      var rel = (l.getAttribute("rel") || "").toLowerCase();
      if (rel.indexOf("icon") < 0) return;
      var href = l.getAttribute("href");
      if (!href || /^data:/.test(href)) return;
      var sizes = (l.getAttribute("sizes") || "").toLowerCase();
      var px = 0, m = sizes.match(/(\d+)x(\d+)/);
      if (m) px = parseInt(m[1], 10);
      var score = px;
      if (/apple-touch-icon/.test(rel)) score += 40;
      if (/(^|\s)icon(\s|$)/.test(rel)) score += 20;
      if (/svg/.test((l.getAttribute("type") || "").toLowerCase()) || /\.svg(\?|#|$)/i.test(href)) score += 60;
      try { href = new URL(href, "https://" + host + "/").toString(); } catch (e) { return; }
      if (score > bestScore) { bestScore = score; best = href; }
    });
    return best;
  }

  function downloadTile(url) {
    return fetch(url, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status);
      return r.blob();
    }).then(function (blob) {
      var obj = URL.createObjectURL(blob);
      return loadImgToDataUrl(obj, 96).then(
        function (d) { URL.revokeObjectURL(obj); return d; },
        function (err) { URL.revokeObjectURL(obj); throw err; }
      );
    });
  }

  // 从 PWA manifest 里找最大图标（通常是 192/512，最清晰）
  function expandManifest(url) {
    return fetch(url, { credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error("manifest");
      return r.json();
    }).then(function (m) {
      if (!m || !m.icons || !m.icons.length) return null;
      var best = null, bestPx = -1;
      m.icons.forEach(function (ic) {
        var px = 0;
        var mm = String(ic.sizes || "").match(/(\d+)\s*x\s*(\d+)/);
        if (mm) px = parseInt(mm[1], 10);
        if (/svg/i.test(ic.type || "") || /\.svg(\?|$)/i.test(ic.src || "")) px += 200;
        if (px > bestPx) { bestPx = px; best = ic.src; }
      });
      if (!best) return null;
      try { return new URL(best, url).toString(); } catch (e2) { return null; }
    }).catch(function () { return null; });
  }

  // 用 <img> 读浏览器图标缓存（fetch 读 chrome-extension://_favicon 不可靠）
  function loadIconViaImage(url, timeoutMs) {
    return new Promise(function (res, rej) {
      var img = new Image();
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; rej(new Error("timeout")); } }, timeoutMs || 2500);
      img.onload = function () {
        if (done) return;
        if (!img.naturalWidth || img.naturalWidth < 8) { done = true; clearTimeout(timer); return rej(new Error("tiny")); }
        try {
          var d = loadImgToDataUrl(img.src, 96);
          done = true; clearTimeout(timer);
          d.then(res, rej);
        } catch (e) { done = true; clearTimeout(timer); rej(e); }
      };
      img.onerror = function () { if (!done) { done = true; clearTimeout(timer); rej(new Error("img")); } };
      img.src = url;
    });
  }

  // 浏览器对“没有图标的网址”会返回一张默认地球图，先算出它的指纹再排除
  var defaultFavPromise = null;
  function isDefaultFavicon(dataUrl) {
    if (!defaultFavPromise) {
      defaultFavPromise = new Promise(function (res) {
        try {
          var probe = "https://cnat-no-favicon-" + Date.now() + ".invalid/";
          loadIconViaImage(chrome.runtime.getURL("/_favicon/?pageUrl=" + encodeURIComponent(probe) + "&size=128"), 2500)
            .then(res, function () { res(""); });
        } catch (e) { res(""); }
      });
    }
    return defaultFavPromise.then(function (d) { return !!d && d === dataUrl; });
  }

  function browserFavicon(s) {
    try {
      if (!(window.chrome && chrome.runtime && chrome.runtime.getURL)) return Promise.reject(new Error("no-api"));
      var tries = [s.url];
      try {
        var o = new URL(s.url);
        tries.push(o.origin + "/", o.origin);
      } catch (e) {}
      var i = 0;
      function next() {
        if (i >= tries.length) return Promise.reject(new Error("favicon-cache-miss"));
        var page = tries[i++];
        var u = chrome.runtime.getURL("/_favicon/?pageUrl=" + encodeURIComponent(page) + "&size=128");
        return loadIconViaImage(u, 2500).then(function (d) {
          return isDefaultFavicon(d).then(function (isDef) {
            if (isDef) return next();
            return d;
          });
        }, next);
      }
      return next();
    } catch (e) { return Promise.reject(e); }
  }

  // 第三方图标源：并发尝试，先成功且尺寸够大的胜出
  function thirdPartyIcon(host) {
    if (!host) return Promise.reject(new Error("host"));
    var list = [
      "https://favicon.cccyun.cc/" + host,
      "https://favicon.im/" + host + "?size=128",
      "https://api.faviconkit.com/" + host + "/128",
      "https://icons.duckduckgo.com/ip3/" + host + ".ico",
      "https://www.google.com/s2/favicons?domain=" + host + "&sz=128"
    ];
    return new Promise(function (res, rej) {
      var pending = list.length, done = false;
      list.forEach(function (u) {
        // 走 fetch+blob，避免 <img> 跨域把 canvas 污染导致 toDataURL 失败
        downloadTile(u).then(function (d) {
          if (done) return;
          done = true; res(d);
        }, function () {
          if (--pending <= 0 && !done) { done = true; rej(new Error("third-none")); }
        });
      });
    });
  }

  function withTimeout(promise, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error("timeout")); }, ms);
      promise.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }

  function extIcon(s) {
    var host = hostOf(s.url);
    if (!host) return Promise.reject(new Error("host"));
    var key = "icon:" + host + ":v3";
    return idbGet(key).then(function (c) {
      if (c) return c;
      return browserFavicon(s)
        .catch(function () { return withTimeout(webIcon(s, host), 3500); })
        .catch(function () { return thirdPartyIcon(host); });
    }).then(function (dataUrl) {
      if (!dataUrl) throw new Error("none");
      return idbPut(key, dataUrl).then(function () { return dataUrl; });
    });
  }

  function webIcon(s, host) {
    return (function () {
      return fetch("https://" + host + "/", { credentials: "omit" })
        .then(function (r) { return r.ok ? r.text() : ""; })
        .catch(function () { return ""; })
        .then(function (html) {
          var cands = [];
          var doc = null;
          if (html) { try { doc = new DOMParser().parseFromString(html, "text/html"); } catch (e) {} }
          if (doc) {
            var best = pickBestIcon(doc, host);
            if (best) cands.push(best);
            var man = doc.querySelector('link[rel~="manifest"]');
            var mhref = man && man.getAttribute("href");
            if (mhref) {
              try { cands.push({ manifest: new URL(mhref, "https://" + host + "/").toString() }); } catch (e3) {}
            }
          }
          cands.push("https://" + host + "/apple-touch-icon.png");
          cands.push("https://" + host + "/apple-touch-icon-precomposed.png");
          cands.push("https://" + host + "/favicon.ico");
          return cands;
        })
        .then(function (cands) {
          return new Promise(function (resolve, reject) {
            var i = 0;
            function next() {
              if (i >= cands.length) return reject(new Error("none"));
              var c = cands[i++];
              if (c && typeof c === "object" && c.manifest) {
                expandManifest(c.manifest).then(function (u) {
                  if (!u) return next();
                  downloadTile(u).then(resolve, next);
                }, next);
                return;
              }
              downloadTile(c).then(resolve, next);
            }
            next();
          });
        });
    })();
  }

  var FAVOR_API = "https://favicon.cccyun.cc/";
  function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return ""; } }
  function fetchIconFor(s) {
    return new Promise(function (res, rej) {
      if (IS_EXT) {
        extIcon(s).then(function (d) { s.icon = d; s.norm = true; s.iconV = 2; res(d); }, rej);
      } else {
        resolveIconOnce(s, function (ok) { ok ? res(s.icon) : rej(new Error("fail")); });
      }
    });
  }

  /* Dock 图标固定为白色卡片；不要按主题改图标底色，只做投影/边缘统一。 */
  function makeIcon(s) {
    var ic = document.createElement("div");
    ic.className = "icon";
    if (s.icon) {
      var i0 = document.createElement("img");
      i0.src = s.icon;
      i0.style.objectFit = "cover";
      ic.appendChild(i0);
      return ic;
    }
    ic.style.background = colorOf(s.name);
    ic.textContent = s.name.slice(0, 1);
    if (!s.icon && !s._retried) {
      s._retried = true;
      setTimeout(function () {
        fetchIconFor(s).then(function () { save(); paintDock(); }, function () {});
      }, 120);
    }
    var host = hostOf(s.url);
    if (!host) return ic;
    var img = document.createElement("img");
    img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
    var stage = 0;
    img.onerror = function () {
      stage++;
      if (stage === 1) { img.src = FAVOR_API + host; return; }
      img.onerror = null;
      if (img.parentNode) img.parentNode.removeChild(img);
    };
    img.onload = function () {
      ic.textContent = "";
      ic.classList.add("light");
      if (!img.parentNode) ic.appendChild(img);
    };
    img.src = "https://" + host + "/favicon.ico";
    return ic;
  }

  function refreshSiteIcons() {
    var defUrls = DEF.shortcuts.map(function (x) { return x.url; });
    var changed = false;
    (S.shortcuts || []).forEach(function (s) {
      if (defUrls.indexOf(s.url) >= 0) return;   // 默认 7 个：固定内置图标
      if (s.iconV === 2 || s.icon) return;       // 已有图标：不再清空
      var now = Date.now();
      if (s.iconTryAt && now - s.iconTryAt < 6 * 3600 * 1000) return;   // 6 小时内只试一次
      s.iconTryAt = now;
      changed = true;
      fetchIconFor(s).then(function (d) {
        if (!d) return;
        save(); paintDock();
      }, function () {});
    });
    if (changed) save();
  }

  function normalizeIcons() {
    (S.shortcuts || []).forEach(function (s) {
      if (!s.icon || s.norm) return;
      var img = new Image();
      img.onload = function () {
        try {
          s.icon = composeTile(img, 96);
          s.norm = true;
          save();
          paintDock();
        } catch (e) {}
      };
      img.src = s.icon;
    });
  }

  function playDockIntro() {
    /* 与 extra.js 共用 __introDone：先到者负责添加和计时，避免两处计时器竞态 */
    if (document.body.classList.contains("mode-simple") || document.body.__introDone || S.intro === false) return;
    document.body.classList.add("intro");
    document.body.__introDone = true;
    /* booting 最晚 1500ms + 24 个图标的延迟 1320ms + 动画 620ms，留余量 */
    setTimeout(function () { document.body.classList.remove("intro"); }, 3600);
  }

  function paintDock() {
    var d = document.getElementById("dock");
    d.innerHTML = "";
    S.shortcuts.forEach(function (s) {
      var a = document.createElement("a");
      a.className = "tile"; a.href = s.url; a.title = s.name; a.draggable = false;
      var ic = makeIcon(s);
      var nm = document.createElement("span"); nm.textContent = s.name;
      a.appendChild(ic); a.appendChild(nm);
      a.addEventListener("click", function (ev) {
        if (Date.now() - lastDragEnd < 400) { ev.preventDefault(); return; }
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
        ev.preventDefault();
        var href = a.href;
        /* 用户开始点击，入场规则立即退出，避免覆盖 tilebounce 点击动画 */
        document.body.classList.add("intro-tiles-done");
        a.classList.remove("press");
        void a.offsetWidth;
        a.classList.add("press");
        setTimeout(function () { location.href = href; }, 320);
      });
      a.style.setProperty("--i", String(d.childElementCount));
      d.appendChild(a);
    });
    var add = document.createElement("div");
    add.className = "addbtn"; add.textContent = ""; add.title = "添加 / 设置";
    add.onclick = openPanel;
    d.appendChild(add);
    modDockMagnify && modDockMagnify.invalidate();
    playDockIntro();
  }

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

  function refreshContrast() {
    var mode = S.bgMode;
    var src = (mode === "video") ? document.getElementById("bgvideo")
            : (mode === "image") ? document.getElementById("bgimg") : null;
    var form = document.getElementById("sf");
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

  function applyFont() {
    var f = FONTS[S.font] || FONTS.system;
    var w = S.clockWeight || 400;
    document.documentElement.style.setProperty("--clock-font", f);
    document.documentElement.style.setProperty("--clock-weight", w);
    var sel = document.getElementById("fontSel");
    if (sel && sel.value !== (S.font || "system")) sel.value = S.font || "system";
    ["w300","w400","w600","w700"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.toggle("on", String(w) === id.slice(1));
    });
  }

  function hexLum(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "");
    if (!m) return 1;
    var r = parseInt(m[1], 16) / 255, g = parseInt(m[2], 16) / 255, b = parseInt(m[3], 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function applyColors() {
    var root = document.documentElement;
    var any = false;
    if (S.fgSearch) {
      any = true;
      root.style.setProperty("--fg-search", S.fgSearch);
      root.style.setProperty("--fg-search-shadow", hexLum(S.fgSearch) > 0.6
        ? "0 1px 3px rgba(0,0,0,.55), 0 0 10px rgba(0,0,0,.35)"
        : "0 1px 3px rgba(255,255,255,.65), 0 0 10px rgba(255,255,255,.45)");
    } else {
      root.style.removeProperty("--fg-search");
      root.style.removeProperty("--fg-search-shadow");
    }
    if (S.fgClock) {
      any = true;
      root.style.setProperty("--fg-clock", S.fgClock);
      root.style.setProperty("--fg-clock-shadow", hexLum(S.fgClock) > 0.6
        ? "0 2px 22px rgba(0,0,0,.35), 0 1px 4px rgba(0,0,0,.35)"
        : "0 2px 24px rgba(255,255,255,.85), 0 1px 4px rgba(255,255,255,.6)");
    } else {
      root.style.removeProperty("--fg-clock");
      root.style.removeProperty("--fg-clock-shadow");
    }
    if (S.fgBorder) {
      document.documentElement.style.setProperty("--fg-border", S.fgBorder);
      document.body.classList.add("custom-border");
    } else {
      document.documentElement.style.removeProperty("--fg-border");
      document.body.classList.remove("custom-border");
    }

    document.body.classList.toggle("custom-fg", any);
    var a = document.getElementById("cSearch");
    if (a && S.fgSearch) a.value = S.fgSearch;
    var b = document.getElementById("cClock");
    if (b && S.fgClock) b.value = S.fgClock;
    var sv = document.getElementById("cSearchVal");
    if (sv) sv.textContent = S.fgSearch ? String(S.fgSearch).toUpperCase() : "自动";
    var cv = document.getElementById("cClockVal");
    if (cv) cv.textContent = S.fgClock ? String(S.fgClock).toUpperCase() : "自动";
    var bv = document.getElementById("cBorderVal");
    if (bv) bv.textContent = S.fgBorder ? String(S.fgBorder).toUpperCase() : "自动";
    var bi = document.getElementById("cBorder");
    if (bi && S.fgBorder) bi.value = S.fgBorder;
    var b3 = document.getElementById("cBorderAuto");
    if (b3) b3.classList.toggle("on", !S.fgBorder);
    var b1 = document.getElementById("cSearchAuto");
    if (b1) b1.classList.toggle("on", !S.fgSearch);
    var b2 = document.getElementById("cClockAuto");
    if (b2) b2.classList.toggle("on", !S.fgClock);
  }

  function applyHistoryLimit() {
    var lim = (S.historyLimit === undefined || S.historyLimit === null) ? 12 : S.historyLimit;
    lim = Math.max(0, Math.min(50, lim));
    if ((S.history || []).length > lim) S.history = (S.history || []).slice(0, lim);
    var el = document.getElementById("histVal");
    if (el) el.textContent = lim === 0 ? "不记录" : lim + " 条";
    var rg = document.getElementById("histRange");
    if (rg && parseInt(rg.value, 10) !== lim) rg.value = lim;
  }

  function applyDock() {
    var v = (S.dockAlpha === undefined || S.dockAlpha === null) ? 40 : S.dockAlpha;
    v = Math.max(0, Math.min(100, v));
    var dark = (0.05 + (v / 100) * 0.28).toFixed(3);
    var light = (0.10 + (v / 100) * 0.55).toFixed(3);
    document.documentElement.style.setProperty("--dock-dark", dark);
    document.documentElement.style.setProperty("--dock-light", light);
    var ds = Math.max(32, Math.min(80, Number(S.dockSize) || 50));
    document.documentElement.style.setProperty("--dock-icon-size", ds + "px");
    document.documentElement.style.setProperty("--dock-gap", Math.max(4, Math.round(ds * .12)) + "px");
    var ds2 = Math.max(32, Math.min(80, Number(S.dockSize2) || 50));
    document.documentElement.style.setProperty("--dock-icon-size-2", ds2 + "px");
    document.documentElement.style.setProperty("--dock-gap-2", Math.max(4, Math.round(ds2 * .12)) + "px");
    var ds3 = Math.max(32, Math.min(80, Number(S.dockSize3) || 50));
    document.documentElement.style.setProperty("--dock-icon-size-3", ds3 + "px");
    document.documentElement.style.setProperty("--dock-gap-3", Math.max(4, Math.round(ds3 * .14)) + "px");
    var el = document.getElementById("dockVal");
    if (el) el.textContent = v + "%";
    var rg = document.getElementById("dockRange");
    if (rg && parseInt(rg.value, 10) !== v) rg.value = v;
  }

  function autoLight(h) { return h >= 7 && h < 19; }

  function applyTheme() {
    setTimeout(function () { try { if (typeof paintThemeQuick === "function") paintThemeQuick(); } catch (e) {} }, 0);
    var t = S.theme || "auto";
    var light;
    if (t === "light") light = true;
    else if (t === "dark") light = false;
    else if (t === "system") {
      try { light = !window.matchMedia("(prefers-color-scheme: dark)").matches; }
      catch (e) { light = false; }
    } else { light = autoLight(new Date().getHours()); }
    document.body.classList.toggle("light", light);
    /* 同步兜底：目标明暗先落一整套语义色，保证揭示快照里的组件立刻变色 */
    try {
      var pal = light ? {
        surface: "#FDF8FD", "surface-2": "#F3EDF7", "surface-3": "#ECE6F0",
        "on-surface": "#1D1B20", "on-surface-variant": "#49454F",
        primary: "#6750A4", "primary-container": "#EADDFF",
        "on-primary-container": "#21005D", outline: "#79747E"
      } : {
        surface: "#1B1B1F", "surface-2": "#211F26", "surface-3": "#2B2930",
        "on-surface": "#E6E0E9", "on-surface-variant": "#CAC4D0",
        primary: "#D0BCFF", "primary-container": "#4A4458",
        "on-primary-container": "#E8DEF8", outline: "#938F99"
      };
      var rs = document.documentElement.style;
      Object.keys(pal).forEach(function (k) { rs.setProperty("--monet-" + k, pal[k]); });
    } catch (e) {}
    try { if (window.__spApplyMonetSync) window.__spApplyMonetSync(); } catch (e) {}
    try { setTimeout(function () { if (window.__reapplyMonet) window.__reapplyMonet(); }, 0); } catch (e) {}
    try { if (window.chrome && chrome.storage && chrome.storage.local) chrome.storage.local.set({ spUi: { light: light } }); } catch (e) {}
  }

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
  function renderSimpleApps() {
    var track = document.getElementById("saTrack");
    var dots = document.getElementById("saDots");
    if (!track || !dots) return;
    var list = (S.shortcuts || []).filter(function (s) { return s && s.url; });
    var per = 17, pages = [];
    for (var i = 0; i < list.length; i += per) pages.push(list.slice(i, i + per));
    if (!pages.length) pages = [[]];
    track.innerHTML = "";
    pages.forEach(function (page) {
      var pg = document.createElement("div"); pg.className = "sa-page";
      page.forEach(function (s) {
        var a = document.createElement("a");
        a.className = "sa-item"; a.href = s.url;
        var ic = makeIcon(s);
        var nm = document.createElement("span"); nm.className = "sa-name"; nm.textContent = s.name || hostOf(s.url);
        a.appendChild(ic); a.appendChild(nm);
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
    var cur = 0;
    function go(p) {
      cur = Math.max(0, Math.min(pages.length - 1, p));
      track.style.transform = "translateX(" + (-cur * 100) + "%)";
      [].forEach.call(dots.children, function (d, i) { d.classList.toggle("on", i === cur); });
    }
    pages.forEach(function (_, i) {
      var d = document.createElement("div"); d.className = "sa-dot"; d.onclick = function () { go(i); };
      dots.appendChild(d);
    });
    go(0);
  }
  function paintThemeBtns() {
    var map = { dark: "tDark", light: "tLight", auto: "tAuto", system: "tSys" };
    ["tDark","tLight","tAuto","tSys"].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.remove("on"); });
    var el = document.getElementById(map[S.theme || "auto"]);
    if (el) el.classList.add("on");
  }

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

  function resolveIconOnce(s, done) {
    var host = hostOf(s.url);
    if (!host) { done(false, "网址无法解析"); return; }
    var cands = [
      FAVOR_API + host,
      "https://" + host + "/apple-touch-icon.png",
      "https://" + host + "/favicon.ico"
    ];
    var i = 0;
    function next() {
      if (i >= cands.length) { done(false, "站点没提供可保存的图标"); return; }
      var url = cands[i++];
      var img = new Image();
      img.crossOrigin = "anonymous";
      var settled = false;
      var t = setTimeout(function () { if (!settled) { settled = true; next(); } }, 6000);
      img.onload = function () {
        if (settled) return; settled = true; clearTimeout(t);
        try {
          s.icon = composeTile(img, 96);
          s.norm = true;
          done(true, "");
        } catch (e) { next(); }
      };
      img.onerror = function () { if (settled) return; settled = true; clearTimeout(t); next(); };
      img.src = url;
    }
    next();
  }

  var iconPickIndex = -1;
  function pickIcon(i) {
    iconPickIndex = i;
    var inp = document.getElementById("fileIcon");
    if (!inp) {
      inp = document.createElement("input");
      inp.type = "file"; inp.accept = "image/*"; inp.id = "fileIcon"; inp.style.display = "none";
      inp.onchange = function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f || iconPickIndex < 0) return;
        var r = new FileReader();
        r.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            S.shortcuts[iconPickIndex].icon = composeTile(img, 96);
            S.shortcuts[iconPickIndex].custom = true;
            S.shortcuts[iconPickIndex].norm = true;
            save(); paintDock(); openPanel(true);
          };
          img.src = ev.target.result;
        };
        r.readAsDataURL(f);
        inp.value = "";
      };
      document.body.appendChild(inp);
    }
    inp.click();
  }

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
    head("浏览器快捷键（可在 edge://extensions/shortcuts 修改）");
    var cmds = [
      { label: "收藏菜单", name: "open-menu", def: "Alt + M", desc: "任意网页原地弹出收藏菜单" },
      { label: "全局 Dock", name: "toggle-dock", def: "Alt + J", desc: "任意网页唤出底部 Dock" },
      { label: "保存会话快照", name: "save-session", def: "Ctrl + Shift + S", desc: "任意页面保存当前所有窗口的标签" },
      { label: "加入稍后阅读", name: "read-later", def: "Alt + R", desc: "把当前网页追加到便签" }
    ];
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
    head("全局菜单与 Dock（任意网页）");
    row("打开菜单", "Alt + M", "浮层打开，不跳转；点空白或 Esc 关闭");
    row("唤出 Dock", "Alt + J", "鼠标在屏幕底部停留 0.3 秒也会自动出现");
    row("收起 Dock", "Esc", "或滚动页面、点击别处");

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
      "页面样式": "样式一：时钟 / Dock / 便签齐全；样式二：只留搜索和快捷方式图标网格",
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
      "收藏菜单": "Alt+M 收藏菜单的显示设置",
      "下载接管": "让扩展接管浏览器下载，转给本机 SPBridge 下载器",
      "当前状态": "下载器连接状态（需先运行安装脚本）",
      "线程数": "单个任务的下载线程数，越大越快也越占带宽",
      "保存目录": "下载文件的保存位置",
      "下载通知": "下载完成时是否弹系统通知",
      "操作": "测试连接、打开下载器或卸载",
      "接口地址": "本机下载器地址，默认 http://127.0.0.1:6806",
      "坐标": "音乐播放器窗口坐标（用于歌词/封面联动）",
      "Token": "音乐播放器联动所需的本机令牌",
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

  function sessPost(type, extra, cb) {
    try {
      chrome.runtime.sendMessage(Object.assign({ type: type }, extra || {}), function (r) {
        void chrome.runtime.lastError;
        cb(r || {});
      });
    } catch (e) { cb({}); }
  }
  function sessTime(t) {
    try {
      var d = new Date(t);
      return (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    } catch (e) { return ""; }
  }
  var spSessions = [];
  function updateSessBtn() {
    sessPost("sp-session-list", {}, function (r) {
      spSessions = (r && r.sessions) || [];
      var wrap = document.getElementById("sessWrap");
      var b = document.getElementById("sessBtn");
      var more = document.getElementById("sessMore");
      if (!wrap || !b) return;
      var has = spSessions.length > 0;
      wrap.classList.add("on");
      if (more) more.classList.toggle("hidden", !has);
      var lb = document.getElementById("sessLabel");
      var ct = document.getElementById("sessCount");
      if (lb) lb.textContent = "会话";
      if (ct) ct.textContent = has ? String(spSessions[0].total || 0) : "0";
    });
  }
  function fillSessMenu() {
    var menu = document.getElementById("sessMenu");
    if (!menu) return;
    menu.innerHTML = "";
    if (!spSessions.length) {
      var e = document.createElement("div"); e.className = "si"; e.textContent = "还没有快照"; menu.appendChild(e); return;
    }
    spSessions.forEach(function (s) {
      var it = document.createElement("div"); it.className = "si";
      var n = document.createElement("span"); n.className = "si-name";
      n.textContent = String(s.name || "会话").replace(/\s*·\s*\d+\s*个标签\s*$/, "");
      var m = document.createElement("small"); m.textContent = (s.total || 0) + " 个";
      var x = document.createElement("span"); x.className = "si-x"; x.textContent = "×"; x.title = "删除该快照";
      x.onclick = function (ev) {
        ev.stopPropagation();
        var sid = s.id;
        sessPost("sp-session-delete", { id: sid }, function () {
          spSessions = spSessions.filter(function (z) { return z.id !== sid; });
          fillSessMenu();
          updateSessBtn();
        });
      };
      it.appendChild(n); it.appendChild(m); it.appendChild(x);
      it.onclick = function () {
        menu.classList.remove("on");
        sessPost("sp-session-restore", { id: s.id }, function (res) {
          if (!res || !res.ok) { toast(res && res.error ? res.error : "恢复失败"); return; }
          toast("已恢复 " + (res.restored || 0) + " 个标签");
        });
      };
      menu.appendChild(it);
    });
  }
  function readPost(type, extra, cb) {
    sessPost(type, extra, cb);
  }
  function renderReadList() {
    var box = document.getElementById("readList");
    if (!box) return;
    readPost("sp-readlater-list", {}, function (r) {
      var items = (r && r.items) || [];
      box.innerHTML = "";
      var cnt = document.getElementById("rlCount");
      if (cnt) cnt.textContent = String(items.length);
      if (!items.length) {
        var em = document.createElement("div"); em.className = "rl-empty";
        em.textContent = "还没有。任意网页按 Alt + R 加入稍后阅读。";
        box.appendChild(em); return;
      }
      items.forEach(function (it) {
        var row = document.createElement("div"); row.className = "rl-item";
        var t = document.createElement("span"); t.className = "rl-title"; t.textContent = it.title || it.url; t.title = it.url;
        var x = document.createElement("span"); x.className = "rl-x"; x.textContent = "×";
        x.onclick = function (ev) {
          ev.stopPropagation();
          readPost("sp-readlater-remove", { id: it.id }, function () { renderReadList(); });
        };
        row.onclick = function () { try { window.open(it.url, "_blank", "noopener"); } catch (e) {} };
        row.appendChild(t); row.appendChild(x);
        box.appendChild(row);
      });
    });
  }
  function bindNoteMotion() {
    var notes = document.getElementById("notes");
    if (!notes) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    var noteRect = null, noteRaf = 0, noteMx = 0, noteMy = 0;
    function measureNote() { noteRect = notes.getBoundingClientRect(); }
    notes.addEventListener("pointerenter", measureNote);
    window.addEventListener("resize", function () { noteRect = null; });
    notes.addEventListener("pointermove", function (e) {
      if (!noteRect) measureNote();
      if (!noteRect || !noteRect.width || !noteRect.height) return;
      noteMx = (e.clientX - noteRect.left) / noteRect.width * 100;
      noteMy = (e.clientY - noteRect.top) / noteRect.height * 100;
      if (noteRaf) return;
      noteRaf = requestAnimationFrame(function () {
        noteRaf = 0;
        notes.style.setProperty("--mx", noteMx.toFixed(1) + "%");
        notes.style.setProperty("--my", noteMy.toFixed(1) + "%");
      });
    }, { passive: true });
  }

  function moveNoteInk() {
    var wrap = document.querySelector("#notes .note-tabs");
    if (!wrap) return;
    var act = wrap.querySelector(".note-tab.on");
    if (!act) return;
    var wr = wrap.getBoundingClientRect(), ar = act.getBoundingClientRect();
    wrap.style.setProperty("--tw", ar.width.toFixed(1) + "px");
    wrap.style.setProperty("--tx", (ar.left - wr.left).toFixed(1) + "px");
  }

  function bindNoteTabs() {
    var n1 = document.getElementById("ntNotes");
    var n2 = document.getElementById("ntRead");
    var notes = document.getElementById("notes");
    if (!n1 || !n2 || !notes) return;
    function setTab(read) {
      notes.classList.toggle("read-mode", read);
      n1.classList.toggle("on", !read);
      n2.classList.toggle("on", read);
      if (read) renderReadList();
      moveNoteInk();
    }
    n1.onclick = function () { setTab(false); };
    n2.onclick = function () { setTab(true); };
    moveNoteInk();
    setTimeout(moveNoteInk, 60);
    window.addEventListener("resize", moveNoteInk);
    try {
      new MutationObserver(function () {
        if (notes.classList.contains("on")) setTimeout(moveNoteInk, 30);
      }).observe(notes, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {}
  }
  function migrateNoteReadLater() {
    var notes = S.notes || "";
    if (notes.indexOf("📌") < 0) return;
    var keep = [], moved = 0;
    notes.split("\n").forEach(function (line) {
      if (line.indexOf("📌") === 0) {
        var m = /(https?:\/\/\S+)/.exec(line);
        if (m) {
          var title = line.replace(/^📌\s*/, "").replace(m[1], "").trim() || m[1];
          readPost("sp-readlater-add", { url: m[1], title: title }, function () {});
          moved++;
          return;
        }
      }
      keep.push(line);
    });
    if (moved) {
      S.notes = keep.join("\n");
      save();
      var ta = document.getElementById("noteBox");
      if (ta) ta.value = S.notes;
    }
  }
  function renderSessions() {
    var box = document.getElementById("sessList");
    if (!box) return;
    sessPost("sp-session-list", {}, function (r) {
      var list = (r && r.sessions) || [];
      box.innerHTML = "";
      if (!list.length) {
        var e = document.createElement("div");
        e.className = "tip";
        e.textContent = "还没有快照。点上面「保存当前会话」把当前所有标签存下来。";
        box.appendChild(e);
        return;
      }
      list.forEach(function (s) {
        var row = document.createElement("div");
        row.className = "sess-item";
        var name = document.createElement("span");
        name.className = "sess-name"; name.textContent = s.name || "会话";
        var meta = document.createElement("span");
        meta.className = "sess-meta"; meta.textContent = (s.total || 0) + " 个标签";
        var rb = document.createElement("button");
        rb.textContent = "恢复"; rb.onclick = function () { restoreSession(s.id); };
        var nb = document.createElement("button");
        nb.textContent = "重命名"; nb.onclick = function () {
          var n = prompt("重命名快照", s.name || "会话");
          if (n === null) return;
          sessPost("sp-session-rename", { id: s.id, name: n }, function () { renderSessions(); updateSessBtn(); });
        };
        var db = document.createElement("button");
        db.textContent = "删除"; db.onclick = function () {
          sessPost("sp-session-delete", { id: s.id }, function () { renderSessions(); updateSessBtn(); });
        };
        row.appendChild(name); row.appendChild(meta); row.appendChild(rb); row.appendChild(nb); row.appendChild(db);
        box.appendChild(row);
      });
    });
  }
  function saveSession() {
    var def = new Date().toLocaleString("zh-CN", { hour12: false });
    var nm = prompt("快照名称", def);
    if (nm === null) return;
    nm = (nm || "").trim() || def;
    sessPost("sp-session-save", { name: nm }, function (r) {
      if (!r || !r.ok) { toast("保存失败：当前没有可保存的网页"); return; }
      toast("已保存会话：" + r.item.total + " 个标签");
      renderSessions(); updateSessBtn();
    });
  }
  function restoreSession(id) {
    sessPost("sp-session-restore", id ? { id: id } : {}, function (r) {
      if (!r || !r.ok) { toast(r && r.error ? r.error : "恢复失败"); return; }
      toast("已恢复 " + (r.restored || 0) + " 个标签");
    });
  }
  function bindSessionUI() {
    var sv = document.getElementById("sessSave");
    if (sv) sv.onclick = saveSession;
    var qb = document.getElementById("sessBtn");
    if (qb) qb.onclick = function () {
      if (spSessions.length) restoreSession("");
      else { try { saveSession(); } catch (e) {} }
    };
    var more = document.getElementById("sessMore");
    var menu = document.getElementById("sessMenu");
    if (more && menu) {
      more.onclick = function (ev) {
        ev.stopPropagation();
        fillSessMenu();
        menu.classList.toggle("on");
      };
      document.addEventListener("click", function (ev) {
        if (!menu.classList.contains("on")) return;
        if (menu.contains(ev.target) || more.contains(ev.target)) return;
        menu.classList.remove("on");
      });
    }
    renderSessions(); updateSessBtn();
  }

  function saveScripts() { save(); renderScripts(); }
  function renderScripts() {
    var box = document.getElementById("scriptList");
    if (!box) return;
    var list = S.scripts || [];
    box.innerHTML = "";
    if (!list.length) {
      var e = document.createElement("div"); e.className = "tip"; e.textContent = "还没有脚本。点「新建脚本」添加。"; box.appendChild(e); return;
    }
    list.forEach(function (sc) {
      var row = document.createElement("div"); row.className = "sess-item";
      var n = document.createElement("span"); n.className = "sess-name"; n.textContent = sc.name || "未命名";
      var m = document.createElement("span"); m.className = "sess-meta"; m.textContent = (sc.steps || []).length + " 步";
      var rb = document.createElement("button"); rb.textContent = "运行"; rb.onclick = function () { modScriptRunner && modScriptRunner.run(sc); };
      var eb = document.createElement("button"); eb.textContent = "编辑"; eb.onclick = function () { openScriptEditor(sc.id); };
      var db = document.createElement("button"); db.textContent = "删除"; db.onclick = function () {
        S.scripts = (S.scripts || []).filter(function (x) { return x.id !== sc.id; });
        if (sc.src === "file") {
          S.scriptDeleted = S.scriptDeleted || [];
          if (S.scriptDeleted.indexOf(sc.id) < 0) S.scriptDeleted.push(sc.id);
        }
        saveScripts();
      };
      row.appendChild(n); row.appendChild(m); row.appendChild(rb); row.appendChild(eb); row.appendChild(db);
      box.appendChild(row);
    });
  }
  function findScript(id) { return (S.scripts || []).filter(function (x) { return x.id === id; })[0] || null; }
  function syncFileScripts(showToast, cb) {
    try {
      fetch(chrome.runtime.getURL("scripts.json") + "?t=" + Date.now(), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (arr) {
          if (!Array.isArray(arr)) arr = [];
          var added = 0, changed = 0;
          S.scripts = S.scripts || [];
          var deleted = S.scriptDeleted || [];
          arr.forEach(function (x) {
            if (!x || !x.steps || !Array.isArray(x.steps)) return;
            var id = x.id || ("file-" + (x.name || Date.now()));
            if (deleted.indexOf(id) >= 0) return;
            var cur = findScript(id);
            if (!cur) {
              S.scripts.push({ id: id, name: x.name || "AI 脚本", steps: x.steps, src: "file" });
              added++;
            } else if (cur.src === "file") {
              cur.name = x.name || cur.name; cur.steps = x.steps; changed++;
            }
          });
          if (added || changed) save();
          renderScripts();
          if (showToast) toast("脚本文件已同步：新增 " + added + "，更新 " + changed);
          if (cb) cb(added, changed);
        })
        .catch(function () { if (showToast) toast("没有可读取的 scripts.json"); if (cb) cb(0, 0); });
    } catch (e) { if (cb) cb(0, 0); }
  }
  function exportScripts() {
    var txt = JSON.stringify(S.scripts || [], null, 2);
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = txt; ta.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("脚本 JSON 已复制"); }
      catch (e) { toast("复制失败，请手动选择控制台输出"); console.log(txt); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast("脚本 JSON 已复制"); }, fallback);
    } else fallback();
  }
  function insertStepTemplate(ta, step) {
    var arr = [];
    try { arr = JSON.parse(ta.value || "[]"); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr.push(step);
    ta.value = JSON.stringify(arr, null, 2);
  }
  function parseScriptJson(text) {
    text = (text || "").trim();
    if (!text) return [];
    try { return JSON.parse(text); } catch (e) {}
    var fixed = text.replace(/\\(.)/g, function (m, ch) {
      if ('"\\/bfnrtu'.indexOf(ch) >= 0) return m;
      return "\\\\" + ch;
    });
    var obj = JSON.parse(fixed);
    toast("已自动修复路径反斜杠");
    return obj;
  }

  function openScriptEditor(id) {
    var sc = id ? findScript(id) : null;
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = sc ? "编辑脚本" : "新建脚本";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    var nm = document.createElement("input");
    nm.type = "text"; nm.placeholder = "脚本名称，例如：打开 ChatGPT 发提示词";
    nm.value = sc ? sc.name : "";
    nm.style.cssText = "width:100%;margin-bottom:8px;padding:9px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;font-size:13px;outline:none";
    var ta = document.createElement("textarea");
    ta.className = "qm-note"; ta.style.height = "250px"; ta.spellcheck = false;
    ta.placeholder = '[\n  {"type":"open","url":"https://chatgpt.com"},\n  {"type":"wait","selector":"textarea","timeout":15000},\n  {"type":"type","selector":"textarea","text":"帮我写一个周报","submit":true}\n]';
    ta.value = sc ? JSON.stringify(sc.steps || [], null, 2) : "";
    var hint = document.createElement("div");
    hint.className = "tip"; hint.style.cssText = "font-size:11.5px;margin-top:6px";
    hint.textContent = "步骤类型：open / app / kill / clipboard / uia / win / keys / click / wait / type / key / js。桌面操作需 SPBridge。type 的 submit:true 会回车发送。";
    var tpl = document.createElement("div");
    tpl.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:8px 0";
    function tplBtn(label, step) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = label;
      b.style.cssText = "font-size:11.5px;padding:4px 9px";
      b.onclick = function () { insertStepTemplate(ta, step); };
      tpl.appendChild(b);
    }
    tplBtn("+ 打开网页", { type: "open", url: "https://" });
    tplBtn("+ 等待", { type: "wait", ms: 1500 });
    tplBtn("+ 聚焦窗口", { type: "win", title: "" });
    tplBtn("+ UIA 控件", { type: "uia", action: "invoke", title: "", name: "", typeName: "Button" });
    tplBtn("+ 点击坐标", { type: "click", title: "", rx: 0, ry: 0 });
    body.appendChild(nm); body.appendChild(tpl); body.appendChild(ta); body.appendChild(hint);
    var pickB = document.createElement("button"); pickB.textContent = "拾取控件";
    pickB.onclick = function () {
      toast("5 秒内把鼠标移到目标控件上…");
      bridgeCall("/uia/pick?seconds=5", function (j) {
        if (!j || !j.ok) { toast(j && j.error ? j.error : "拾取失败（需要 SPBridge 在运行）"); return; }
        var el = j.element || {};
        var act = /Button/i.test(el.type || "") ? "invoke" : (/Edit|Document|ComboBox/i.test(el.type || "") ? "set" : "click");
        var step = { type: "uia", action: act, title: j.window || "", name: el.name || "", typeName: el.type || "", id: el.id || "" };
        if (act === "set") step.value = "";
        if (el.cls) step.cls = el.cls;
        if (el.left !== undefined) step.rect = { left: el.left, top: el.top, width: el.width, height: el.height };
        if (j.windowProcess) step.process = j.windowProcess;
        if (j.windowPath) step.path = j.windowPath;
        if (j.windowPid) step.pid = j.windowPid;
        insertStepTemplate(ta, step);
        toast("已插入：" + (el.name || el.type || "控件"));
      });
    };
    var sv = document.createElement("button"); sv.textContent = "保存";
    sv.onclick = function () {
      var steps;
      try { steps = parseScriptJson(ta.value); } catch (e) { toast("步骤 JSON 格式错误"); return; }
      if (!Array.isArray(steps)) { toast("步骤必须是数组"); return; }
      var name = (nm.value || "").trim() || "未命名脚本";
      if (steps.length && steps[0] && Array.isArray(steps[0].steps) && !steps[0].type) {
        S.scripts = S.scripts || [];
        var n = 0;
        steps.forEach(function (x) {
          if (!x || !Array.isArray(x.steps) || !x.steps.length) return;
          S.scripts.push({ id: "sc" + Date.now().toString(36) + n, name: x.name || ("脚本" + (n + 1)), steps: x.steps });
          n++;
        });
        saveScripts(); closeQuick(); toast("已按脚本列表导入 " + n + " 个脚本");
        return;
      }
      if (sc) { sc.name = name; sc.steps = steps; if (sc.src === "file") sc.src = "user"; }
      else { S.scripts = S.scripts || []; S.scripts.push({ id: "sc" + Date.now().toString(36), name: name, steps: steps }); }
      saveScripts(); closeQuick(); toast("脚本已保存");
    };
    var aiB = document.createElement("button"); aiB.textContent = "复制给 AI 补全";
    aiB.onclick = function () {
      var arr = [];
      try { arr = JSON.parse(ta.value || "[]"); } catch (e) { arr = []; }
      copyForAi(arr, "");
    };
    if (foot) { foot.appendChild(aiB); foot.appendChild(pickB); foot.appendChild(sv); }
    setTimeout(function () { nm.focus(); }, 50);
  }
  function bridgeCall(path, cb) {
    fetch("http://127.0.0.1:6806" + path, { cache: "no-store", headers: BRIDGE_HEADERS })
      .then(function (r) { return r.json(); })
      .then(function (j) { cb(j); })
      .catch(function (e) { cb({ ok: false, error: "本机桥接不可用：" + (e && e.message ? e.message : e) }); });
  }
  var BRIDGE_TOKEN = "sp-bridge-7f3a9c2e5b1d4a6f";
  var BRIDGE_HEADERS = { "X-SP-Token": BRIDGE_TOKEN };
  function showRunResult(sc, log) {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "运行结果：" + (sc.name || "脚本");
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    (sc.steps || []).forEach(function (st, idx) {
      var e = null;
      log.forEach(function (x) { if (x.step === idx + 1) e = e || x; });
      var row = document.createElement("div");
      row.className = "qm-item";
      row.style.alignItems = "flex-start";
      var icon = document.createElement("span");
      icon.textContent = e ? "✗" : "✓";
      icon.style.cssText = "flex:none;font-weight:700;color:" + (e ? "#ff8a8a" : "#4ade80");
      var txt = document.createElement("span");
      txt.className = "nm";
      txt.style.whiteSpace = "normal";
      txt.textContent = (idx + 1) + ". " + st.type + " " + (st.name || st.title || st.path || st.selector || st.text || st.ms || "") + (e ? " — " + e.err : "");
      row.appendChild(icon); row.appendChild(txt);
      body.appendChild(row);
    });
    var b = document.createElement("button"); b.textContent = "关闭"; b.onclick = closeQuick;
    if (foot) foot.appendChild(b);
  }

  function openAiImport() {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "AI 生成 / 导入脚本";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";

    var promptText = "请帮我写一个 StartPage 脚本，只输出 JSON 数组，不要解释。\n" +
      "格式：[{\"name\":\"脚本名\",\"steps\":[...]}]\n" +
      "可用步骤：\n" +
      "{\"type\":\"open\",\"url\":\"https://...\"}\n" +
      "{\"type\":\"wait\",\"ms\":1500} 或 {\"type\":\"wait\",\"selector\":\"textarea\"}\n" +
      "{\"type\":\"type\",\"selector\":\"textarea\",\"text\":\"你好\",\"submit\":true}\n" +
      "{\"type\":\"app\",\"path\":\"notepad.exe\"}\n" +
      "{\"type\":\"uia\",\"action\":\"invoke\",\"title\":\"计算器\",\"name\":\"一\",\"typeName\":\"Button\"}\n" +
      "{\"type\":\"keys\",\"title\":\"Notepad\",\"text\":\"hello\",\"enter\":true}\n" +
      "我的操作需求：";

    var tip = document.createElement("div");
    tip.className = "tip"; tip.style.cssText = "font-size:12px;margin-bottom:6px";
    tip.textContent = "把需求发给 AI（或直接告诉我），把 AI 返回的 JSON 粘到下面导入。";
    var ta = document.createElement("textarea");
    ta.className = "qm-note"; ta.style.height = "130px"; ta.value = promptText;
    var copyB = document.createElement("button"); copyB.textContent = "复制提示词";
    copyB.onclick = function () {
      var done = function () { toast("提示词已复制"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(promptText).then(done, done);
      else done();
    };
    var impTa = document.createElement("textarea");
    impTa.className = "qm-note"; impTa.style.height = "120px";
    impTa.placeholder = '粘贴 AI 返回的 JSON，例如 [{"name":"打开必应","steps":[...]}]';
    var impB = document.createElement("button"); impB.textContent = "导入";
    impB.onclick = function () {
      var arr;
      try { arr = parseScriptJson(impTa.value); } catch (e) { toast("JSON 格式错误：Windows 路径的反斜杠要写成 \\\\"); return; }
      if (!Array.isArray(arr)) arr = [arr];
      var n = 0;
      S.scripts = S.scripts || [];
      arr.forEach(function (x) {
        if (!x || !Array.isArray(x.steps) || !x.steps.length) return;
        S.scripts.push({ id: "sc" + Date.now().toString(36) + n, name: x.name || "AI 脚本", steps: x.steps });
        n++;
      });
      if (!n) { toast("没有可导入的步骤"); return; }
      saveScripts(); closeQuick(); toast("已导入 " + n + " 个脚本");
    };
    body.appendChild(tip); body.appendChild(ta);
    body.appendChild(copyB);
    var hr = document.createElement("div"); hr.style.height = "8px"; body.appendChild(hr);
    body.appendChild(impTa);
    if (foot) foot.appendChild(impB);
    setTimeout(function () { ta.focus(); ta.select(); }, 50);
  }

  function copyText(text) {
    var done = function () { toast("已复制，发给 AI 即可"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
  }
  function showAiPayload(text) {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "发给 AI 的内容";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    var tip = document.createElement("div");
    tip.className = "tip"; tip.style.cssText = "font-size:12px;margin-bottom:6px";
    tip.textContent = "点「复制」后粘贴给 AI；如果复制失败，可手动全选复制。";
    var ta = document.createElement("textarea");
    ta.className = "qm-note"; ta.style.height = "240px"; ta.value = text;
    body.appendChild(tip); body.appendChild(ta);
    var copy = document.createElement("button"); copy.textContent = "复制";
    copy.onclick = function () {
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      if (ok) { toast("已复制，发给 AI 即可"); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast("已复制"); }, function () { toast("复制失败，请手动全选复制"); });
      } else toast("复制失败，请手动全选复制");
    };
    var close = document.createElement("button"); close.textContent = "关闭"; close.onclick = closeQuick;
    if (foot) { foot.appendChild(close); foot.appendChild(copy); }
    setTimeout(function () { ta.focus(); ta.select(); }, 80);
  }

  function copyForAi(steps, goal) {
    steps = steps || [];
    var titles = [];
    steps.forEach(function (s) { if (s && s.title && titles.indexOf(s.title) < 0) titles.push(s.title); });
    titles = titles.slice(0, 3);
    var ctx = [];
    var left = titles.length;
    function finish() {
      var payload = [
        "我在用 StartPage 的脚本系统，请把草稿补全/修正成可运行脚本。",
        "只输出 JSON 数组：[{\"name\":\"脚本名\",\"steps\":[...]}]，不要解释。",
        "",
        "步骤类型：",
        "1) open: {type:'open',url}",
        "2) wait: {type:'wait',ms} 或 {type:'wait',selector} 或 {type:'wait',uia:{title,name,typeName,id,cls},timeout}",
        "3) type: {type:'type',selector,text,submit}",
        "4) click: {type:'click',selector} 网页；桌面 {type:'click',title,rx,ry}",
        "5) key: {type:'key',selector,key}",
        "6) js: {type:'js',code}",
        "7) app: {type:'app',path,args,dir,waitFor,timeout}；waitFor 写窗口标题片段，会等窗口出现再继续",
        "8) win: {type:'win',title}",
        "9) keys: {type:'keys',title,text,enter,combo}",
        "10) uia: {type:'uia',action,title,name,typeName,id,cls,value}",
        "11) kill: {type:'kill',name}",
        "12) clipboard: {type:'clipboard',text}",
        "",
        "uia.action 支持：invoke / set / get / toggle / focus / click。",
        "uia 定位规则：提供的字段同时匹配（name 模糊、cls 模糊、typeName 精确、id 精确）；按钮没有名字时用 cls 里的稳定片段（如 play-pause）。",
        "invoke 不支持时会自动回退为点击。",
        "",
        "硬性要求：",
        "- app.path 必须是绝对路径，不要只写应用名；JSON 中的反斜杠必须双写，例如 D:\\\\App\\\\app.exe。",
        "- app 后禁止直接写 win：要么给 app 加 waitFor:'窗口标题片段'，要么先写一个等待（如 wait 5000），再写 win。",
        "- win / uia 之前必须确保窗口已经出现；如果之前没有 waitFor，就先加 wait 或 waitFor。",
        "- 运行结果里出现「找不到窗口」，优先检查是不是 app 后缺少等待，而不是标题写错。",
        "- Electron/Chromium 应用（豆包、SPlayer 等）如果控件树只有标题栏，给 app 加 args:'--force-renderer-accessibility'，并先 kill 再启动。",
        "- contenteditable/Electron 输入框不要用 uia.set，改成先 uia click 聚焦，再 keys 输入，最后 enter。",
        "- 每步之间加合理 wait，等待界面加载。",
        "- 尽量用 uia + cls/id/name 定位，少用坐标；坐标点击仅作兜底。",
        "- 浏览器里的操作（打开网站、点网页按钮、填网页表单）优先用 open / type / click / js，不要用 app + uia 去点浏览器界面。",
        "- app + uia 只用于桌面应用内部（如 SPlayer、CC Switch、豆包）。",
        "- 打开网址不要启动 msedge.exe 再找控件，直接 {type:'open',url:'https://...'}。",
        "- 只使用上面列出的步骤类型和字段，不要编造。",
        "",
        "草稿步骤（含控件 id/class/进程信息）：",
        JSON.stringify(steps, null, 2),
        "",
        "参考控件树：",
        JSON.stringify(ctx, null, 2),
        "",
        "我的目标：" + ((goal || "").trim() || "（未填写）")
      ].join("\n");
      showAiPayload(payload);
    }
    if (!left) { finish(); return; }
    titles.forEach(function (t) {
      bridgeCall("/uia/tree?title=" + encodeURIComponent(t) + "&limit=150", function (j) {
        if (j && j.ok) ctx.push({ window: t, controls: j.controls || [] });
        if (--left === 0) finish();
      });
    });
  }
  function openTeachWizard() {
    var steps = [];
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "示教新脚本";
    body.innerHTML = ""; foot.innerHTML = "";

    var guide = document.createElement("div");
    guide.style.cssText = "font-size:12px;line-height:1.8;background:color-mix(in srgb, var(--monet-primary, #6750a4) 10%, transparent);border:1px solid color-mix(in srgb, var(--monet-primary, #6750a4) 25%, transparent);border-radius:10px;padding:9px 12px;margin-bottom:10px";
    guide.innerHTML = "<b>三步生成脚本：</b><br>① 用下面的按钮加步骤（打开应用 / 点击控件 / 输入文字）<br>② 点「复制给 AI 补全」，把内容发给 AI，并告诉它你要做什么<br>③ 把 AI 返回的 JSON 粘到最下面的输入框，点「导入并保存」";
    body.appendChild(guide);

    var goal = document.createElement("input");
    goal.type = "text";
    goal.placeholder = "你的目标，例如：打开计算器算 1+2（复制给 AI 时会一起带上）";
    goal.style.cssText = "width:100%;margin-bottom:8px;padding:9px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;font-size:12.5px;outline:none";
    body.appendChild(goal);

    function addStep(s) { steps.push(s); renderList(); }
    function renderList() {
      listWrap.innerHTML = "";
      if (!steps.length) {
        listWrap.textContent = "还没有步骤：点上面的按钮开始示教";
        listWrap.style.color = "var(--monet-on-surface-variant, #8d96a5)";
        return;
      }
      listWrap.style.color = "";
      steps.forEach(function (s, idx) {
        var d = document.createElement("div");
        d.style.cssText = "display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid color-mix(in srgb, var(--monet-outline, #79747e) 24%, transparent)";
        var t = document.createElement("span");
        t.style.flex = "1"; t.style.fontSize = "12px";
        t.textContent = (idx + 1) + ". " + s.type + "  " + (s.name || s.title || s.path || s.value || s.ms || "");
        var x = document.createElement("span"); x.textContent = "×"; x.style.cssText = "cursor:pointer;color:var(--monet-on-surface-variant, #8d96a5);padding:0 4px";
        x.onclick = function () { steps.splice(idx, 1); renderList(); };
        d.appendChild(t); d.appendChild(x); listWrap.appendChild(d);
      });
    }

    var acts = [
      ["打开应用", function () {
        var p = prompt("应用路径或名称", "notepad.exe");
        if (p) addStep({ type: "app", path: p });
      }],
      ["聚焦窗口", function () {
        var t = prompt("窗口标题（可只写一部分）", "");
        if (t) addStep({ type: "win", title: t });
      }],
      ["等待", function () {
        var ms = prompt("等待毫秒数", "1500");
        if (ms) addStep({ type: "wait", ms: parseInt(ms, 10) || 1000 });
      }],
      ["点击控件", function () {
        var sec = 5;
        status.style.color = "#3b82f6";
        status.textContent = sec + " 秒后自动拾取：请把鼠标停在目标控件上，别移开…";
        var iv = setInterval(function () { sec--; if (sec >= 0) status.textContent = sec + " 秒后自动拾取：请把鼠标停在目标控件上，别移开…"; }, 1000);
        bridgeCall("/uia/pick?seconds=5", function (j) {
          clearInterval(iv);
          if (!j || !j.ok) { status.style.color = "#ff8a8a"; status.textContent = "拾取失败：" + (j && j.error ? j.error : "需要 SPBridge 在运行"); return; }
          var el = j.element || {};
          var stp = { type: "uia", action: /Button/i.test(el.type || "") ? "invoke" : "click", title: j.window || "", name: el.name || "", typeName: el.type || "", id: el.id || "" };
          if (el.cls) stp.cls = el.cls;
          if (el.left !== undefined) stp.rect = { left: el.left, top: el.top, width: el.width, height: el.height };
          if (j.windowProcess) stp.process = j.windowProcess;
          if (j.windowPath) stp.path = j.windowPath;
          if (j.windowPid) stp.pid = j.windowPid;
          addStep(stp);
          status.style.color = "#4ade80";
          status.textContent = "已拾取：" + (j.window || "窗口") + " / " + (el.name || el.type || "控件");
        });
      }],
      ["输入文字", function () {
        var sec2 = 5;
        status.style.color = "#3b82f6";
        status.textContent = sec2 + " 秒后自动拾取输入框：请把鼠标停在输入框上…";
        var iv2 = setInterval(function () { sec2--; if (sec2 >= 0) status.textContent = sec2 + " 秒后自动拾取输入框：请把鼠标停在输入框上…"; }, 1000);
        bridgeCall("/uia/pick?seconds=5", function (j) {
          clearInterval(iv2);
          if (!j || !j.ok) { status.style.color = "#ff8a8a"; status.textContent = "拾取失败：" + (j && j.error ? j.error : "需要 SPBridge 在运行"); return; }
          var el = j.element || {};
          var txt = prompt("要输入的文字", "");
          if (txt === null) return;
          var stp = { type: "uia", action: "set", title: j.window || "", name: el.name || "", typeName: el.type || "", id: el.id || "", value: txt };
          if (el.cls) stp.cls = el.cls;
          if (el.left !== undefined) stp.rect = { left: el.left, top: el.top, width: el.width, height: el.height };
          if (j.windowProcess) stp.process = j.windowProcess;
          if (j.windowPath) stp.path = j.windowPath;
          if (j.windowPid) stp.pid = j.windowPid;
          addStep(stp);
          status.style.color = "#4ade80";
          status.textContent = "已拾取输入框：" + (el.name || el.type || "") + "，已填入文字";
        });
      }],
      ["点击坐标", function () {
        var sec3 = 5;
        status.style.color = "#3b82f6";
        status.textContent = sec3 + " 秒后记录鼠标位置：把鼠标停在要点击的位置…";
        var iv3 = setInterval(function () { sec3--; if (sec3 >= 0) status.textContent = sec3 + " 秒后记录鼠标位置：把鼠标停在要点击的位置…"; }, 1000);
        bridgeCall("/cursor?seconds=5", function (j) {
          clearInterval(iv3);
          if (!j || !j.ok) { status.style.color = "#ff8a8a"; status.textContent = "记录失败：" + (j && j.error ? j.error : "需要 SPBridge 在运行"); return; }
          var stp;
          if (j.window && j.window.width >= 200 && j.window.height >= 100) {
            stp = { type: "click", title: j.window.title, rx: j.rx, ry: j.ry };
          } else {
            stp = { type: "click", x: j.x, y: j.y };
          }
          addStep(stp);
          status.style.color = "#4ade80";
          status.textContent = "已记录坐标：" + (stp.title ? stp.title + " 相对 (" + stp.rx + "," + stp.ry + ")" : "屏幕 (" + stp.x + "," + stp.y + ")");
        });
      }]
    ];
    var row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px";
    acts.forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a[0];
      b.onclick = a[1]; row.appendChild(b);
    });
    body.appendChild(row);

    var status = document.createElement("div");
    status.style.cssText = "font-size:12px;color:var(--monet-on-surface-variant, #8d96a5);min-height:18px;margin-bottom:6px";
    status.textContent = "选择上面的按钮开始示教";
    body.appendChild(status);

    var listWrap = document.createElement("div");
    listWrap.style.cssText = "max-height:150px;overflow:auto;font-size:12px;line-height:1.6;padding:4px 0";
    body.appendChild(listWrap);
    renderList();

    var impLabel = document.createElement("div");
    impLabel.className = "tip"; impLabel.style.cssText = "font-size:11.5px;margin:10px 0 4px";
    impLabel.textContent = "AI 返回的 JSON 粘贴到这里（可以是整段脚本，也可以只是步骤数组）：";
    body.appendChild(impLabel);

    var impTa = document.createElement("textarea");
    impTa.className = "qm-note"; impTa.style.height = "90px"; impTa.spellcheck = false;
    impTa.placeholder = '[{"type":"app","path":"calc.exe"}, ...]';
    body.appendChild(impTa);

    function saveImported() {
      var data;
      try { data = parseScriptJson(impTa.value); } catch (e) { toast("JSON 格式错误"); return; }
      if (!Array.isArray(data)) data = [data];
      var scriptsToSave = [];
      if (data.length && data[0] && Array.isArray(data[0].steps)) {
        data.forEach(function (x) { if (x && Array.isArray(x.steps) && x.steps.length) scriptsToSave.push({ name: x.name || "AI 脚本", steps: x.steps }); });
      } else if (data.length) {
        var name = prompt("脚本名称", goal.value.trim() || "AI 脚本");
        if (name === null) return;
        scriptsToSave.push({ name: (name || "").trim() || "AI 脚本", steps: data });
      }
      if (!scriptsToSave.length) { toast("没有可导入的步骤"); return; }
      S.scripts = S.scripts || [];
      scriptsToSave.forEach(function (x, idx) {
        S.scripts.push({ id: "sc" + Date.now().toString(36) + idx, name: x.name, steps: x.steps });
      });
      saveScripts(); closeQuick(); toast("已保存 " + scriptsToSave.length + " 个脚本");
    }

    var impBtn = document.createElement("button"); impBtn.textContent = "导入并保存";
    impBtn.onclick = saveImported;
    var saveBtn = document.createElement("button"); saveBtn.textContent = "保存示教脚本";
    saveBtn.onclick = function () {
      if (!steps.length) { toast("还没有步骤"); return; }
      var name = prompt("脚本名称", goal.value.trim() || "示教脚本");
      if (name === null) return;
      S.scripts = S.scripts || [];
      S.scripts.push({ id: "sc" + Date.now().toString(36), name: (name || "").trim() || "示教脚本", steps: steps.slice() });
      saveScripts(); closeQuick(); toast("示教脚本已保存");
    };
    var copyBtn = document.createElement("button"); copyBtn.textContent = "复制给 AI 补全";
    copyBtn.onclick = function () { copyForAi(steps, goal.value); };
    var cancel = document.createElement("button"); cancel.textContent = "取消";
    cancel.onclick = closeQuick;
    foot.appendChild(cancel); foot.appendChild(copyBtn); foot.appendChild(saveBtn);
    body.appendChild(impBtn);
    setTimeout(function () { goal.focus(); }, 60);
  }

  function openScriptManager() {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "脚本";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    var list = S.scripts || [];
    if (!list.length) {
      var e = document.createElement("div"); e.className = "qm-empty"; e.textContent = "还没有脚本";
      body.appendChild(e);
    } else {
      list.forEach(function (sc) {
        var row = document.createElement("div"); row.className = "qm-item";
        var n = document.createElement("span"); n.className = "nm"; n.textContent = sc.name || "未命名";
        var meta = document.createElement("span"); meta.className = "meta"; meta.textContent = (sc.steps || []).length + " 步";
        var rb = document.createElement("button"); rb.textContent = "运行"; rb.style.cssText = "flex:none";
        rb.onclick = function () { modScriptRunner && modScriptRunner.run(sc); };
        var eb = document.createElement("span"); eb.className = "x"; eb.textContent = "✎"; eb.title = "编辑";
        eb.onclick = function () { openScriptEditor(sc.id); };
        row.appendChild(n); row.appendChild(meta); row.appendChild(rb); row.appendChild(eb);
        body.appendChild(row);
      });
    }
    var nb = document.createElement("button"); nb.textContent = "新建脚本";
    nb.onclick = function () { openScriptEditor(null); };
    var sb = document.createElement("button"); sb.textContent = "同步脚本文件";
    sb.onclick = function () { syncFileScripts(true, function () { openScriptManager(); }); };
    var tb = document.createElement("button"); tb.textContent = "示教新脚本";
    tb.onclick = openTeachWizard;
    var ab = document.createElement("button"); ab.textContent = "AI 导入";
    ab.onclick = openAiImport;
    if (foot) { foot.appendChild(ab); foot.appendChild(tb); foot.appendChild(sb); foot.appendChild(nb); }
  }

  function closeQuick() {
    var m = document.getElementById("qmodal");
    if (m) m.classList.remove("on");
  }
  function openQuick(kind) {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m || !body) return;
    m.classList.add("on");
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    if (kind === "session") {
      title.textContent = "会话快照";
      renderQuickSessions();
    } else if (kind === "read") {
      title.textContent = "稍后阅读";
      renderQuickRead();
    } else {
      title.textContent = "便签";
      var ta = document.createElement("textarea");
      ta.className = "qm-note"; ta.value = S.notes || ""; ta.placeholder = "随手记点什么…";
      var t = null;
      ta.addEventListener("input", function () {
        S.notes = ta.value;
        clearTimeout(t);
        t = setTimeout(function () {
          save();
          var nb = document.getElementById("noteBox");
          if (nb) nb.value = S.notes;
        }, 350);
      });
      body.appendChild(ta);
      setTimeout(function () { ta.focus(); }, 50);
    }
  }
  function renderQuickSessions() {
    var body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!body) return;
    var saveBtn = document.createElement("button");
    saveBtn.textContent = "保存当前会话";
    saveBtn.onclick = function () {
      var def = new Date().toLocaleString("zh-CN", { hour12: false });
      var nm = prompt("快照名称", def);
      if (nm === null) return;
      sessPost("sp-session-save", { name: (nm || "").trim() || def }, function (r) {
        if (!r || !r.ok) { toast("保存失败"); return; }
        toast("已保存会话：" + r.item.total + " 个标签");
        renderQuickSessions(); updateSessBtn();
      });
    };
    if (foot) { foot.innerHTML = ""; foot.appendChild(saveBtn); }
    sessPost("sp-session-list", {}, function (r) {
      var list = (r && r.sessions) || [];
      body.innerHTML = "";
      if (!list.length) {
        var e = document.createElement("div"); e.className = "qm-empty"; e.textContent = "还没有快照";
        body.appendChild(e); return;
      }
      list.forEach(function (s) {
        var row = document.createElement("div"); row.className = "qm-item";
        var n = document.createElement("span"); n.className = "nm"; n.textContent = s.name || "会话";
        var meta = document.createElement("span"); meta.className = "meta"; meta.textContent = (s.total || 0) + " 个";
        var rb = document.createElement("button"); rb.textContent = "恢复"; rb.style.cssText = "flex:none";
        rb.onclick = function () {
          sessPost("sp-session-restore", { id: s.id }, function (res) {
            if (!res || !res.ok) { toast(res && res.error ? res.error : "恢复失败"); return; }
            toast("已恢复 " + (res.restored || 0) + " 个标签"); closeQuick();
          });
        };
        var x = document.createElement("span"); x.className = "x"; x.textContent = "×"; x.title = "删除";
        x.onclick = function () {
          sessPost("sp-session-delete", { id: s.id }, function () { renderQuickSessions(); updateSessBtn(); });
        };
        row.appendChild(n); row.appendChild(meta); row.appendChild(rb); row.appendChild(x);
        body.appendChild(row);
      });
    });
  }
  function renderQuickRead() {
    var body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!body) return;
    if (foot) foot.innerHTML = "";
    sessPost("sp-readlater-list", {}, function (r) {
      var items = (r && r.items) || [];
      body.innerHTML = "";
      if (!items.length) {
        var e = document.createElement("div"); e.className = "qm-empty"; e.textContent = "还没有。任意网页按 Alt + R 加入。";
        body.appendChild(e); return;
      }
      items.forEach(function (it) {
        var row = document.createElement("div"); row.className = "qm-item";
        var n = document.createElement("span"); n.className = "nm"; n.textContent = it.title || it.url; n.title = it.url;
        var x = document.createElement("span"); x.className = "x"; x.textContent = "×";
        x.onclick = function (ev) {
          ev.stopPropagation();
          sessPost("sp-readlater-remove", { id: it.id }, function () { renderQuickRead(); });
        };
        row.onclick = function () { try { window.open(it.url, "_blank", "noopener"); } catch (e) {} };
        row.appendChild(n); row.appendChild(x);
        body.appendChild(row);
      });
    });
  }
  function bindLauncher() {
    var btn = document.getElementById("appLaunch");
    var panel = document.getElementById("launchPanel");
    if (!btn || !panel) return;
    btn.onclick = function (ev) {
      ev.stopPropagation();
      var open = !panel.classList.contains("on");
      if (open) {
        var br = btn.getBoundingClientRect(), pr = panel.getBoundingClientRect();
        panel.style.transformOrigin = ((br.left - pr.left + br.width / 2) | 0) + "px " + ((br.top - pr.top + br.height / 2) | 0) + "px";
        Array.prototype.forEach.call(panel.querySelectorAll(".lp-grid button"), function (b, i) {
          b.style.setProperty("--i", i);
        });
      }
      panel.classList.toggle("on", open);
    };
    panel.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button[data-act]") : null;
      if (!b) return;
      var act = b.getAttribute("data-act");
      panel.classList.remove("on");
      if (act === "settings") { openPanel(true); return; }
      if (act === "menu") { try { window.__openAppMenu && window.__openAppMenu(); } catch (e) {} return; }
      if (act === "scripts") { openScriptManager(); return; }
      if (act === "session") { openQuick("session"); return; }
      if (act === "read") { openQuick("read"); return; }
      if (act === "note") { openQuick("note"); return; }
      if (act === "style") { S.mode = "style1"; save(); applyMode(); return; }
    });
    document.addEventListener("click", function (ev) {
      if (!panel.classList.contains("on")) return;
      if (panel.contains(ev.target) || btn.contains(ev.target)) return;
      panel.classList.remove("on");
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { panel.classList.remove("on"); closeQuick(); }
    });
    var qm = document.getElementById("qmodal");
    if (qm) {
      var qc = document.getElementById("qmClose");
      if (qc) qc.onclick = closeQuick;
      qm.addEventListener("click", function (ev) { if (ev.target === qm) closeQuick(); });
    }
  }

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

        function placeAt(y) {
          var before = null;
          var rows = [].slice.call(list.querySelectorAll(".item")).filter(function (x) { return x !== row; });
          for (var k = 0; k < rows.length; k++) {
            var r = rows[k].getBoundingClientRect();
            if (y < r.top + r.height / 2) { before = rows[k]; break; }
          }
          var prev = new Map();
          rows.forEach(function (x) { prev.set(x, x.getBoundingClientRect().top); });
          if (before) list.insertBefore(ph, before); else list.appendChild(ph);
          rows.forEach(function (x) {
            var nt = x.getBoundingClientRect().top;
            var d = prev.get(x) - nt;
            if (Math.abs(d) > 1) {
              x.style.transition = "none";
              x.style.transform = "translateY(" + d + "px)";
            }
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
          ghost.style.top = (e.clientY - offsetY) + "px";
          lastY = e.clientY;
          placeAt(lastY);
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
      ub.style.cssText = "background:none;border:0;color:" + (i === 0 ? "#3c4350" : "#8fb4ff") + ";cursor:pointer;font-size:15px;padding:0 3px;line-height:1";
      if (i === 0) ub.disabled = true;
      ub.onclick = function () {
        if (i <= 0) return;
        var t = S.shortcuts[i - 1]; S.shortcuts[i - 1] = S.shortcuts[i]; S.shortcuts[i] = t;
        save(); paintDock(); openPanel(true);
      };
      var db = document.createElement("button");
      db.textContent = "↓"; db.title = "下移";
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
      S.bgMode = mode; save(); render();
      try { window.__spUpdateBgPrev && window.__spUpdateBgPrev(); } catch (e) {}
      setTimeout(function () { try { window.__spUpdateBgPrev && window.__spUpdateBgPrev(); } catch (e) {} }, 220);
    });
    [120, 350, 900, 1800].forEach(function (ms) {
      setTimeout(function () { try { if (window.__applyMonet) window.__applyMonet(S.monet !== false); } catch (e) {} }, ms);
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
  function withReveal(el, apply) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !document.startViewTransition || !el) { apply(); return; }
    var r = el.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var root = document.documentElement;
    root.style.setProperty("--mode-x", x.toFixed(0) + "px");
    root.style.setProperty("--mode-y", y.toFixed(0) + "px");
    root.style.setProperty("--mode-r", rad.toFixed(0) + "px");
    document.startViewTransition(apply);
  }

  function switchMode(mode, el) {
    if (S.mode === mode) return;
    withReveal(el, function () {
      S.mode = mode; save(); applyMode();
    });
  }

  function switchTheme(theme, el) {
    if (S.theme === theme) return;
    document.documentElement.classList.add("theme-switching");
    setTimeout(function () { document.documentElement.classList.remove("theme-switching"); }, 900);
    withReveal(el, function () {
      S.theme = theme; save(); applyTheme(); paintThemeBtns();
      try { if (window.__spApplyMonetSync) window.__spApplyMonetSync(); } catch (e) {}
    });
  }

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
  function paintThemeQuick() {
    if (!quickThemeBtn) return;
    var isLight = document.body.classList.contains("light");
    quickThemeBtn.innerHTML = isLight
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 14.6A8.6 8.6 0 019.4 3.8a8.6 8.6 0 1010.8 10.8z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.6"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/></svg>';
    quickThemeBtn.title = isLight ? "切换到深色" : "切换到浅色";
  }
  if (quickThemeBtn) {
    quickThemeBtn.onclick = function () {
      var to = document.body.classList.contains("light") ? "dark" : "light";
      switchTheme(to, quickThemeBtn);
      setTimeout(paintThemeQuick, 60);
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
    if (!S.imgKey) { im2.style.display = "none"; tip.textContent = "未选择图片"; return; }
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
                render(); updateBgPrev();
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
    Object.keys(S).forEach(function (k) { delete S[k]; });
    Object.keys(d0).forEach(function (k) { S[k] = d0[k]; });
    save(); render(); openPanel(true);
  };

  var sugEl = document.getElementById("sug");
  var qEl = document.getElementById("q");

  /* 搜索聚焦：除搜索框与联想外全部虚化 */
  var blurEl = document.createElement("div");
  blurEl.className = "searchblur";
  (document.querySelector(".ui") || document.body).appendChild(blurEl);
  var quoteEl = document.createElement("div");
  quoteEl.className = "searchquote";
  blurEl.appendChild(quoteEl);
  var QUOTES = [
    ["生活不是等待风暴过去，而是学会在雨中跳舞。","维维安·格林"],
    ["我们都在阴沟里，但仍有人仰望星空。","奥斯卡·王尔德"],
    ["慢慢来，比较快。","木心"],
    ["未经审视的生活不值得过。","苏格拉底"],
    ["重要的不是知道得多，而是知道得真。","笛卡尔"],
    ["真正的自由，是不被情绪牵着走。","爱比克泰德"],
    ["种一棵树最好的时间是十年前，其次是现在。","谚语"],
    ["所谓自由，就是被别人讨厌。","岸见一郎"],
    ["一切伟大的行动和思想，都有一个微不足道的开始。","加缪"],
    ["愿你走出半生，归来仍是少年。","佚名"],
    ["我们唯一恐惧的，就是恐惧本身。","罗斯福"],
    ["人生如逆旅，我亦是行人。","苏轼"],
    ["长风破浪会有时，直挂云帆济沧海。","李白"],
    ["纸上得来终觉浅，绝知此事要躬行。","陆游"],
    ["博学之，审问之，慎思之，明辨之，笃行之。","《礼记》"],
    ["路漫漫其修远兮，吾将上下而求索。","屈原"],
    ["天下难事，必作于易；天下大事，必作于细。","老子"],
    ["不积跬步，无以至千里；不积小流，无以成江海。","荀子"],
    ["知之为知之，不知为不知，是知也。","孔子"],
    ["己所不欲，勿施于人。","孔子"],
    ["学而不思则罔，思而不学则殆。","孔子"],
    ["君子坦荡荡，小人长戚戚。","孔子"],
    ["天行健，君子以自强不息。","《周易》"],
    ["非淡泊无以明志，非宁静无以致远。","诸葛亮"],
    ["先天下之忧而忧，后天下之乐而乐。","范仲淹"],
    ["海纳百川，有容乃大；壁立千仞，无欲则刚。","林则徐"],
    ["横眉冷对千夫指，俯首甘为孺子牛。","鲁迅"],
    ["我以我血荐轩辕。","鲁迅"],
    ["自在飞花轻似梦，无边丝雨细如愁。","秦观"],
    ["落霞与孤鹜齐飞，秋水共长天一色。","王勃"],
    ["青山遮不住，毕竟东流去。","辛弃疾"],
    ["众里寻他千百度，蓦然回首，那人却在灯火阑珊处。","辛弃疾"],
    ["欲把西湖比西子，淡妆浓抹总相宜。","苏轼"],
    ["夜阑卧听风吹雨，铁马冰河入梦来。","陆游"],
    ["莫听穿林打叶声，何妨吟啸且徐行。","苏轼"],
    ["竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。","苏轼"],
    ["行到水穷处，坐看云起时。","王维"],
    ["心之所向，素履以往；生如逆旅，一苇以航。","《诗经》化用"],
    ["愿你成为自己的太阳，无需凭借谁的光。","佚名"],
    ["把每一天活成最后一天，也别把今天活成末日。","佚名"],
    ["与其抱怨黑暗，不如点亮一支蜡烛。","佚名"],
    ["你若盛开，清风自来。","佚名"],
    ["人生没有白走的路，每一步都算数。","佚名"],
    ["所有的坚持，终将美好。","佚名"],
    ["不必因為走得太慢而焦慮，重要的是不停下。","佚名"],
    ["把喜欢的事做到极致，便是才华。","佚名"],
    ["允许一切发生，也允许自己慢慢来。","佚名"],
    ["别急，时间会替你筛掉不重要的东西。","佚名"],
    ["愿你相对辛苦但绝对优秀。","佚名"],
    ["做你喜欢的事，就不算在工作。","巴菲特"],
    ["如果你知道自己要去哪里，全世界都会为你让路。","佚名"],
    ["勇气不是没有恐惧，而是带着恐惧继续前行。","马克·吐温"],
    ["成功的秘诀在于坚持到最后一分钟。","爱迪生"],
    ["天才是百分之一的灵感加百分之九十九的汗水。","爱迪生"],
    ["我思故我在。","笛卡尔"],
    ["人生而自由，却无往不在枷锁之中。","卢梭"],
    ["凡是过往，皆为序章。","莎士比亚"],
    ["簡洁是终极的精致。","达·芬奇"],
    ["把时间花在值得的人和事上。","佚名"],
    ["不要因为走得太远，而忘记为什么出发。","纪伯伦"]
  ];
  var QUOTE_CACHE = "spQuoteDaily2";
  function renderQuote(text, by) {
    quoteEl.innerHTML = '“' + text + '”<span class="by">— ' + by + '</span>';
  }
  function todayKey() {
    var n = new Date();
    return n.getFullYear() + "-" + (n.getMonth() + 1) + "-" + n.getDate();
  }
  function localDaily() {
    var now = new Date();
    var dayNum = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    var q = QUOTES[((dayNum % QUOTES.length) + QUOTES.length) % QUOTES.length];
    return { t: q[0], f: q[1] };
  }
  function showQuote() {
    var key = todayKey();
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(QUOTE_CACHE) || "null"); } catch (e) {}
    if (cached && cached.k === key && cached.t) { renderQuote(cached.t, cached.f || ""); return; }

    var fallback = localDaily();
    // 按日期隔天交替：一天名言，一天诗词
    var now2 = new Date();
    var dayNum2 = Math.floor(Date.UTC(now2.getFullYear(), now2.getMonth(), now2.getDate()) / 86400000);
    var mode = ((dayNum2 % 2) + 2) % 2;      // 0 = 名言，1 = 诗词（隔天交替）
    renderQuote(fallback.t, fallback.f);      // 先给本地兜底
    if (mode === 0) {
      try { localStorage.setItem(QUOTE_CACHE, JSON.stringify({ k: key, t: fallback.t, f: fallback.f, src: "local" })); } catch (e) {}
      return;                                  // 名言日：不联网，直接用本地
    }
    fetch("https://v1.jinrishici.com/all.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.content) return;
        var by = (j.author || "") + (j.origin ? "《" + j.origin + "》" : "");
        renderQuote(j.content, by || "佚名");
        try { localStorage.setItem(QUOTE_CACHE, JSON.stringify({ k: key, t: j.content, f: by })); } catch (e) {}
      })
      .catch(function () {});
  }
  function showSearchBlur() { showQuote(); blurEl.classList.add("on"); }
  function hideSearchBlur() { blurEl.classList.remove("on"); }
  qEl.addEventListener("focus", showSearchBlur);
  qEl.addEventListener("blur", function () {
    setTimeout(function () {
      var a = document.activeElement;
      if (a && a.closest && a.closest(".searchwrap")) return;
      hideSearchBlur();
    }, 160);
  });
  blurEl.addEventListener("mousedown", function (ev) { ev.preventDefault(); hideSearchBlur(); qEl.blur(); });
  qEl.addEventListener("keydown", function (ev) { if (ev.key === "Escape") { hideSearchBlur(); qEl.blur(); } });
  var sf = document.getElementById("sf");
  if (sf) sf.addEventListener("submit", function () { hideSearchBlur(); });
  var sugItems = [], selIdx = -1, sugTimer = null, jsonpN = 0;

  function hideSug() { sugEl.classList.remove("on"); sugItems = []; selIdx = -1; }

  function pushHistory(q) {
    var lim = (S.historyLimit === undefined || S.historyLimit === null) ? 12 : S.historyLimit;
    if (!lim) return;
    if (!q || q.length > 60) return;
    S.history = (S.history || []).filter(function (x) { return x !== q; });
    S.history.unshift(q);
    S.history = S.history.slice(0, lim);
    save();
  }

  function renderList(kind, list, q) {
    sugItems = list.slice();
    selIdx = -1;
    if (!list.length) { hideSug(); return; }
    var html = "";
    if (kind === "history") {
      html += '<div class="hd"><b>搜索历史</b><span class="clr" id="clrHis">清空</span></div>';
    } else {
      html += '<div class="hd"><b>搜索建议</b><span style="opacity:.6">' + (sugLabel || (S.engine === "baidu" ? "百度" : "必应")) + '</span></div>';
    }
    list.forEach(function (s, i) {
      var t = s.replace(/[<>&"]/g, function (c) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]; });
      html += '<div class="it" data-i="' + i + '"><span class="tx">' + t + '</span>' +
              (kind === "history" ? '<span class="rm" data-rm="' + i + '">&#10005;</span>' : '') + '</div>';
    });
    sugEl.innerHTML = html;
    sugEl.classList.add("on");
    var clr = document.getElementById("clrHis");
    if (clr) clr.onclick = function (ev) { ev.stopPropagation(); S.history = []; save(); hideSug(); };
    Array.prototype.forEach.call(sugEl.querySelectorAll(".it"), function (el) {
      el.onclick = function (ev) {
        if (ev.target.dataset && ev.target.dataset.rm !== undefined) {
          var i = parseInt(ev.target.dataset.rm, 10);
          S.history.splice(i, 1); save();
          if (S.history.length) renderList("history", S.history, ""); else hideSug();
          ev.stopPropagation();
          return;
        }
        var v = sugItems[parseInt(el.dataset.i, 10)];
        qEl.value = v;
        hideSug();
        doSearch(v);
      };
    });
  }

  function jsonp(url, cb, cs) {
    var name = "__sp_cb" + (++jsonpN);
    var sc = document.createElement("script");
    var done = false;
    function cleanup() {
      if (done) return; done = true;
      try { delete window[name]; } catch (e) { window[name] = undefined; }
      if (sc.parentNode) sc.parentNode.removeChild(sc);
    }
    window[name] = function (d) { cleanup(); cb(d); };
    sc.charset = cs || "utf-8";
    sc.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "cb=" + name;
    sc.onerror = function () { cleanup(); cb(null); };
    document.body.appendChild(sc);
    setTimeout(function () { if (!done) { cleanup(); cb(null); } }, 2500);
  }

  function applySug(list, q) {
    var raw = qEl.value.trim();
    var cur = parseSearchPrefix(raw);
    var curQ = cur ? cur.query : raw;
    if (curQ !== q) return;
    sugLabel = cur ? (cur.engine ? ENG[cur.engine].n : "未知前缀 !" + cur.alias) : null;
    list = (list || []).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    if (!list.length) { hideSug(); return; }
    renderList("sug", list.slice(0, 8), q);
  }

  function tryJson(urls) {
    var i = 0;
    function step() {
      if (i >= urls.length) return Promise.reject(new Error("all-failed"));
      var u = urls[i++];
      return fetch(u, { credentials: "omit", cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
        .then(function (t) { if (!t || t.length < 2) throw new Error("empty"); return t; })
        .catch(function (err) { console.warn("[联想] 失败:", u, err && err.message); return step(); });
    }
    return step();
  }

  function parseBing(txt) {
    try {
      var d = JSON.parse(txt);
      if (Array.isArray(d) && Array.isArray(d[1])) return d[1];
      if (d && d.AS && d.AS.Results) {
        var out = [];
        d.AS.Results.forEach(function (r) {
          (r.Suggests || []).forEach(function (x) { if (x && x.Txt) out.push(x.Txt); });
        });
        return out;
      }
    } catch (e) {}
    var m = /\["([\s\S]*)"\]/.exec(txt);
    return [];
  }

  function parseBaiduJson(txt) {
    try {
      var d = JSON.parse(txt);
      if (d && Array.isArray(d.g)) return d.g.map(function (x) { return x.q; }).filter(Boolean);
      if (d && Array.isArray(d.s)) return d.s;
    } catch (e) {}
    return [];
  }

  function parseBaiduGbk(txt) {
    var m = /s\s*:\s*(\[[\s\S]*?\])/.exec(txt || "");
    if (!m) return [];
    try { return JSON.parse(m[1]); } catch (e) { return []; }
  }

  function fetchSuggest(q) {
    var pfSug = parseSearchPrefix(qEl.value.trim());
    var engineNow = (pfSug && pfSug.engine) ? pfSug.engine : S.engine;
    var isBaidu = (engineNow === "baidu");
    var isExt = !!(window.chrome && chrome.runtime && chrome.runtime.id);

    if (!isExt) {
      // 普通网页：JSONP 可用
      var url = isBaidu
        ? "https://suggestion.baidu.com/su?wd=" + encodeURIComponent(q)
        : "https://api.bing.com/qsonhs.aspx?type=cb&q=" + encodeURIComponent(q);
      jsonp(url, function (d) {
        var list = [];
        if (d) {
          if (isBaidu) { list = d.s || []; }
          else if (d.AS && d.AS.Results) {
            d.AS.Results.forEach(function (r) {
              (r.Suggests || []).forEach(function (x) { if (x && x.Txt) list.push(x.Txt); });
            });
          }
        }
        applySug(list, q);
      }, isBaidu ? "gbk" : "utf-8");
      return;
    }

    // 扩展环境：fetch 多端点兜底
    var urls = isBaidu
      ? [
          "https://www.baidu.com/sugrec?prod=pc&wd=" + encodeURIComponent(q),
          "https://suggestion.baidu.com/su?wd=" + encodeURIComponent(q) + "&json=1",
          "https://cn.bing.com/osjson.aspx?query=" + encodeURIComponent(q)
        ]
      : [
          "https://cn.bing.com/osjson.aspx?query=" + encodeURIComponent(q),
          "https://api.bing.com/osjson.aspx?query=" + encodeURIComponent(q),
          "https://www.bing.com/osjson.aspx?query=" + encodeURIComponent(q),
          "https://www.baidu.com/sugrec?prod=pc&wd=" + encodeURIComponent(q)
        ];

    tryJson(urls).then(function (txt) {
      var list = isBaidu ? parseBaiduJson(txt) : parseBing(txt);
      if (!list.length) list = parseBaiduJson(txt).length ? parseBaiduJson(txt) : parseBing(txt);
      applySug(list, q);
    }).catch(function () {
      console.warn("[联想] 所有端点均失败");
      hideSug();
    });
  }

  function doSearch(q) {
    q = (q || "").trim();
    if (!q) return;
    if (/^[!！]/.test(q) && S.prefix === false && /^[!！]\s*[a-z]/i.test(q)) {
      toast("搜索前缀已关闭：设置 → 交互 → 搜索前缀");
    }
    var pf = parseSearchPrefix(q);
    if (pf) {
      if (!pf.engine) { toast("未知前缀 !" + pf.alias); q = pf.query; }
      else {
        if (!pf.query) { toast("前缀 !" + pf.alias + " 后面要加搜索词"); return; }
        pushHistory(pf.query);
        location.href = ENG[pf.engine].u + encodeURIComponent(pf.query);
        return;
      }
    }
    pushHistory(q);
    if (/^https?:\/\//i.test(q)) { location.href = q; return; }
    if (/^[\w-]+(\.[\w-]+)+([\/?#].*)?$/.test(q) && q.indexOf(" ") < 0) { location.href = "https://" + q; return; }
    location.href = ENG[S.engine].u + encodeURIComponent(q);
  }

  qEl.addEventListener("focus", function () {
    if (!qEl.value.trim() && (S.history || []).length) renderList("history", S.history, "");
  });

  qEl.addEventListener("input", function () {
    clearTimeout(sugTimer);
    var raw = qEl.value.trim();
    if (!raw) {
      if ((S.history || []).length) renderList("history", S.history, ""); else hideSug();
      return;
    }
    var pf2 = parseSearchPrefix(raw);
    var engBtn = document.getElementById("engBtn");
    if (engBtn) {
      if (pf2 && pf2.engine) { engBtn.textContent = ENG[pf2.engine].n; engBtn.style.color = ""; }
      else if (pf2) { engBtn.textContent = "!" + pf2.alias + "?"; engBtn.style.color = "#ff8f8f"; }
      else if (/^[!！]/.test(raw) && S.prefix === false) { engBtn.textContent = "前缀已关"; engBtn.style.color = "#ff8f8f"; }
      else { engBtn.textContent = ENG[S.engine].n; engBtn.style.color = ""; }
    }
    var q = pf2 ? pf2.query : raw;
    if (!q) { hideSug(); return; }
    sugTimer = setTimeout(function () { fetchSuggest(q); }, 220);
  });

  qEl.addEventListener("blur", function () { setTimeout(hideSug, 160); });

  qEl.addEventListener("keydown", function (e) {
    if (!sugEl.classList.contains("on") || !sugItems.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); selIdx = Math.min(selIdx + 1, sugItems.length - 1); mark(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); selIdx = Math.max(selIdx - 1, -1); mark(); }
    else if (e.key === "Enter" && selIdx >= 0) {
      e.preventDefault();
      var v = sugItems[selIdx];
      var pfEnter = parseSearchPrefix(qEl.value);
      qEl.value = pfEnter ? ("!" + pfEnter.alias + " " + v) : v;
      hideSug();
      doSearch(qEl.value);
    }
    function mark() {
      Array.prototype.forEach.call(sugEl.querySelectorAll(".it"), function (el, i) {
        el.classList.toggle("sel", i === selIdx);
      });
    }
  });

  document.getElementById("sf").onsubmit = function (e) {
    e.preventDefault();
    hideSug();
    doSearch(qEl.value);
  };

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
    if ((e.key === "/" || e.code === "Space" || e.key === " ") && !_typing && !_panelOn && !_menuOn && !_clipOn && _ae !== qEl && !_interactive) {
      e.preventDefault(); qEl.focus();
    }
    if (e.key === "Escape") {
      closePanel();
      document.getElementById("q").blur();
    }
  });

  var __idbP = null;
  function idbOpen() {
    if (__idbP) return __idbP;
    __idbP = new Promise(function (resolve, reject) {
      function openWith(version) {
        var rq = version ? indexedDB.open("startpage", version) : indexedDB.open("startpage");
        rq.onupgradeneeded = function () {
          try { if (!rq.result.objectStoreNames.contains("assets")) rq.result.createObjectStore("assets"); } catch (e) {}
        };
        rq.onsuccess = function () {
          var db = rq.result;
          if (!db.objectStoreNames.contains("assets")) {
            var v = db.version + 1;
            try { db.close(); } catch (e) {}
            __idbP = null;
            openWith(v);
            return;
          }
          db.onversionchange = function () { try { db.close(); } catch (e) {} __idbP = null; };
          resolve(db);
        };
        rq.onerror = function () { __idbP = null; reject(rq.error || new Error("idb")); };
        rq.onblocked = function () { __idbP = null; reject(new Error("idb blocked：请关闭其他新标签页后重试")); };
      }
      try { openWith(0); } catch (e) { __idbP = null; reject(e); }
    });
    return __idbP;
  }
  function idbReset() { __idbP = null; }
  function idbPut(k, val) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("assets", "readwrite");
        tx.objectStore("assets").put(val, k);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { idbReset(); rej(tx.error); };
      });
    });
  }
  function idbDel(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("assets", "readwrite");
        tx.objectStore("assets").delete(k);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }

  function idbGet(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("assets", "readonly");
        var rq = tx.objectStore("assets").get(k);
        rq.onsuccess = function () { res(rq.result || null); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }

  save();
  /* 脚本执行器已拆到 modules/script-runner.js */
  var modScriptRunner = window.SPModules && window.SPModules.scriptRunner
    ? window.SPModules.scriptRunner.init({ toast: toast })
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
  refreshContrast();
  setInterval(function () {
    if (document.hidden) return;
    if (S.bgMode !== "video") return;
    refreshContrast();
  }, 10000);
  window.addEventListener("resize", function () { setTimeout(refreshContrast, 300); });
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
    applyBackground: applyBackground, applyColors: applyColors,
    toast: toast, hostOf: hostOf, openPanel: openPanel,
    setImageFile: setImageFile, setVideoFile: setVideoFile,
    setClipWatch: modClipboard && modClipboard.setWatch,
    closeClipPanel: modClipboard && modClipboard.close,
    idbGet: idbGet, idbPut: idbPut, idbDel: idbDel,
    DEF: DEF, refreshContrast: refreshContrast, pickIcon: pickIcon
  };
})();

