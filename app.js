
(function () {
  var KEY = "startpage.v2";
  var DEF = { engine: "bing", monet: true, monetDefaultOn: 0, monetVariant: "tonal", bgMode: "video", weId: "", weProps: {}, weAutoBigIds: [], img: "", clock24: true, theme: "auto", mode: "standard", dockAlpha: 40, dockSize: 50, dockSize2: 50, dockSize3: 50, weQuality: "high", font: "system", clockWeight: 400, historyLimit: 12, fgSearch: "", fgClock: "", fgBorder: "", history: [], scripts: [],
    shortcuts: [
    { name: "哔哩哔哩", url: "https://www.bilibili.com", icon: "data:image/png;base64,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" },
    { name: "抖音", url: "https://www.douyin.com", icon: "data:image/png;base64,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" },
    { name: "淘宝", url: "https://www.taobao.com", icon: "data:image/png;base64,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" },
    { name: "知乎", url: "https://www.zhihu.com", icon: "data:image/png;base64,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" },
    { name: "GitHub", url: "https://github.com", icon: "data:image/png;base64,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" },
    { name: "邮箱", url: "https://mail.qq.com", icon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAFaElEQVR42u2dT4hVdRTHP7/fvXf+aVP+mbFcidE2KBByF9K4GBICoY3SToiglblo4SZwFwhugtpIi5BctLCICNrJjJqWAyOGNWTK2Dim45jO/fs7Le59M0+LdMY373ffm3PgwfBg7u/e8/2d7zm/8+c+IyK0SFp2oQ4R04qLhKr0ljy7aScAa1npLQfDqvJXFYyWWYAqfmUgmFZYgCp/Fa3BqvL9gmBV+X5BsKp8vyBYVb5fEKzqxK9Y3f1+rcCq8v2CoBRUMwpS8QSA0o8nGlILUApSAJR+PNKQWoBSkAKgogAoACqeJKRTqtfUvMGnkwAQoBAITT0AyAUC4wcIIy1sjXsScY/w3nwu3izBAINNu8B54OS2WoATsAZmU+GT33O+ny34MxYKTwgEBp7vM4wMBby3LWRzj1m8x66zgMbu+vW+Y++PCRN3HQOBIfQcBuQOHhTCy89avtrRy/YB21ZLaAsAjQXmMmFkLGZi3rGpx5ALiGdPbEzpi26lwo7nLN+91sf6ipZMt4ShTsqH+exqzvm5UvmpK78X/H6cQOpgU49h7Lbj06s5pvq+K84BQsmpTuDbmwX9QbnzH3WGPj7NUgj0B4avZ4pFPyDd4oQNcL+A6VgI7cO046QMA22bY0BXhcGNdUUgtOU9PihgfdhFAAAUCJl7eOcJ0B+U5j+fl+Zo2mCRDhgM4a9UiJvuyQCZK++1XaeC0OfpUyrf8OFLEW9vDbmXS0kPq/TsUvmcZ0LDl9M5hyZTkNVbr9YANHzD3wW8ezFlOhY+eDFqy9of/5bx0S8ZxkBUcb1Zi8k4oVRAZOHQZMq+8wl3spJ5M9e6SCdz5Xp3MmHf+YRDkymRXVI+azkb2th9w72GEzdyRsYSJuYdkV0KBZ8mynFSAjwx7xgZSzhxI2e415QUiKajF0HIBTZHhkv3HLvHY05O5wSm5O2VxOSuOuQFBk5O5+wej7l0z7E5qg6AaD3gP7OS60OIC9h/IeHw5RRThYrLyRcVVVhrDBy+nLL/QkJchZa5gBZkHqO8yMBgZDhyJWPvuYTZVAjMkymvkVqeTYW95xKOXMkYjAzRMkFc0xUxV1HIUI/h1EzOrtMxZ+YcYaVEeUyN4cycY9fpmFMzOUNVhtOBliRXQkkbI8PUgjA6HnP8Wr5YOHHy71xTYOD4tZzR8ZipBWFjZGpHOR1XE84F1gWlkg9cTDg4mZK5Jb/Q4PvMwcHJlAMXE1z1P3VXfscU5YuK1zdEhqNTGXvOxlyPS78QGLgeC3vOxhydytgQGYKa8n3tivIrqSMP9xh+uFXw+umYz1/pAeCdn1L+WHAM9xgyAe2KWEXJpLSEG4nw1rkEKDOtG6LOU35HAtDwCwNNHD/QIXzfNQAsFvib/kYbs9ZuY5e2JioAKgqAAqCiACgAKgqAAqCiACgAKgqAAqCiACgASxJgiGy9M5hC2UUXtLFT1LbrwQYCeKHPkDu/3cj8z6hS7mBrn2EgaF/Drm1HG3pj4mR0OGChkNrMBzdLaGChEEa3BIsTPV03pHc3gzfGFvj5rmOot15DejeTakhvZ9/i7LDpxjHVqQeOfRcSxm87+oPSL/iUzJU7f+dGyxev9rKtG8dUHx3Uvl8Ix6ZyvpkpmEn8Dmpv6TW8uSXg/e0h64IuHtTWVxXUBACa5nMDU5/OO7tWXtahr6upUVtKDaNRTUUoACoKgAKgogCsJQA0GPEYCKoFKAUpAHom8ngOVQtQClIANDXjMQ1mNT/mNwepFFRDH6BW0MYMvNVUvd/yh9V6id/ak9Wild/Cn9XKod+qa7jMC+mv7rW43G21ju631yB8ygXUIp5yY4YtXFhU6cuXfwCZlGbfn0tm1gAAAABJRU5ErkJggg==" },
    { name: "百度", url: "https://www.baidu.com", icon: "data:image/png;base64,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" },
  ] };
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
  var ICON_VER = 7;
  var S, objUrl = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw), r = clone(DEF);
        for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; }
        if (r.mode === "simple") r.mode = "style2";
        if (!r.mode || r.mode === "standard") r.mode = "style1";
        /* 默认开启取色：老配置首次升级时自动打开一次，之后尊重用户手动关闭 */
        if (r.monetDefaultOn !== 1) { r.monet = true; r.monetDefaultOn = 1; }
        if (!r.shortcuts || !r.shortcuts.length) r.shortcuts = clone(DEF.shortcuts);
        else r.shortcuts = dedupeShortcuts(r.shortcuts);
        if (r.menuLinks) r.menuLinks = dedupeLinks(r.menuLinks);
        if ((r.fontVer || 0) < 2) {
          if (!r.clockWeight || r.clockWeight === 600) r.clockWeight = 400;
          r.fontVer = 2;
        }
        if ((r.iconVer || 0) !== ICON_VER) {
          r.shortcuts.forEach(function (s) {
            if (s.custom) return;
            for (var di = 0; di < DEF.shortcuts.length; di++) {
              if (DEF.shortcuts[di].url === s.url) { s.icon = DEF.shortcuts[di].icon; break; }
            }
          });
          r.iconVer = ICON_VER;
        }
        if (!r.histVer) {
          r.history = (r.history || []).filter(function (h) { return !/^[!！]\s*[A-Za-z]/.test(h); });
          r.histVer = 1;
        }
        r.shortcuts.forEach(function (s) {
          if (!s.icon) {
            for (var i = 0; i < DEF.shortcuts.length; i++) {
              if (DEF.shortcuts[i].url === s.url) { s.icon = DEF.shortcuts[i].icon; break; }
            }
          }
        });
        return r;
      }
    } catch (e) {}
    return clone(DEF);
  }
  function syncGlobalDock() {
    try {
      if (!window.chrome || !chrome.storage || !chrome.storage.local) return;
      var items = (S.shortcuts || []).slice(0, 12).map(function (s) {
        var ic = s.icon || "";
        if (ic.length > 40000) ic = "";              // 异常大的才丢弃
        return { name: s.name, url: s.url, icon: ic };
      });
      var isLight = false;
      try {
        var th = S.theme || "dark";
        if (th === "light") isLight = true;
        else if (th === "system") isLight = !window.matchMedia("(prefers-color-scheme: dark)").matches;
        else if (th === "auto") { var h = new Date().getHours(); isLight = h >= 7 && h < 19; }
      } catch (e) {}
      chrome.storage.local.set({
        spDock: {
          items: items, light: isLight,
          enabled: S.globalDock !== false,
          limit: Math.max(4, Math.min(12, parseInt(S.globalDockCount, 10) || 8)),
          handle: S.dockHandle !== false
        }
      });
    } catch (e) {}
  }

  function dedupeShortcuts(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (s) {
      if (!s || !s.url) return;
      var k = siteKey(s.url);
      var prev = seen[k];
      if (prev) {
        if (!prev.icon && s.icon) { prev.icon = s.icon; }
        if (!prev.custom && s.custom) prev.custom = true;
        if (!prev.norm && s.norm) prev.norm = true;
        if (!prev.name && s.name) prev.name = s.name;
        return;
      }
      seen[k] = s; out.push(s);
    });
    return out;
  }
  function dedupeLinks(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (m) {
      if (!m || !m.url) return;
      var k = canonUrl(m.url);
      if (seen[k]) return;
      seen[k] = 1; out.push(m);
    });
    return out;
  }
  function save() {
    try {
      S.shortcuts = dedupeShortcuts(S.shortcuts);
      localStorage.setItem(KEY, JSON.stringify(S, function (k, v) {
        if (k.charAt(0) === "_") return undefined;
        return v;
      }));
      try { syncGlobalDock(); } catch (e0) {}
      try {
        if (window.chrome && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({
            spDownloader: {
              enabled: !!S.dlEnabled,
              type: S.dlType || "aria2",
              endpoint: S.dlEndpoint || "http://127.0.0.1:6800/jsonrpc",
              token: S.dlToken || "",
              threads: Math.max(1, Math.min(64, parseInt(S.dlThreads, 10) || 8)),
              dir: (S.dlDir || "").trim(),
              notify: S.dlNotify || "done"
            }
          });
        }
      } catch (e1) {}
    } catch (e) { try { toast("保存失败：内容太大，请换小一点的图片，或改用 bg.jpg 放文件夹"); } catch (e2) { alert("保存失败"); } }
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

  function toast(t) {
    var el = document.getElementById("pill");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("on"); }, 5000);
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
    bases = null;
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
  function applyMode() {
    if (S.mode === "simple") S.mode = "style2";
    if (!S.mode || S.mode === "standard") S.mode = "style1";
    var reg = window.SP_MODES || [];
    var def = null;
    for (var mi = 0; mi < reg.length; mi++) if (reg[mi].id === S.mode) { def = reg[mi]; break; }
    if (!def) def = { bodyClass: "mode-simple", bodyOn: false, htmlClass: "ui-test", htmlOn: false };
    if (reg.length) {
      var bodyClasses = {}, htmlClasses = {};
      reg.forEach(function (m) {
        if (m.bodyClass) bodyClasses[m.bodyClass] = true;
        if (m.htmlClass) htmlClasses[m.htmlClass] = true;
      });
      Object.keys(bodyClasses).forEach(function (c) {
        document.body.classList.toggle(c, c === def.bodyClass && !!def.bodyOn);
      });
      Object.keys(htmlClasses).forEach(function (c) {
        document.documentElement.classList.toggle(c, c === def.htmlClass && !!def.htmlOn);
      });
    } else {
      document.body.classList.toggle(def.bodyClass, !!def.bodyOn);
      document.documentElement.classList.toggle(def.htmlClass, !!def.htmlOn);
    }
    if (def && def.bodyOn) renderSimpleApps();
    paintStyleCards();
    try { if (window.__applyMonet) setTimeout(function () { window.__applyMonet(S.monet !== false); }, 60); } catch (e) {}
  }
  function paintStyleCards() {
    var reg = window.SP_MODES || [];
    if (reg.length) {
      reg.forEach(function (m) {
        var el = document.getElementById(m.card);
        if (el) el.classList.toggle("on", S.mode === m.id);
      });
      return;
    }
    var c1 = document.getElementById("mode1"), c2 = document.getElementById("mode2");
    if (c1) c1.classList.toggle("on", S.mode === "style1" || !S.mode || S.mode === "standard");
    if (c2) c2.classList.toggle("on", isStyle2());
    var c3 = document.getElementById("mode3");
    if (c3) c3.classList.toggle("on", S.mode === "style3");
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

  function fmtClipTime(ts) {
    try {
      var d = new Date(ts || 0), n = new Date();
      var hm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
      if (d.toDateString() === n.toDateString()) return hm;
      return (d.getMonth() + 1) + "/" + d.getDate() + " " + hm;
    } catch (e) { return ""; }
  }
  function closeClipPanel() {
    var p = document.getElementById("clipPanel");
    if (!p || !p.classList.contains("on") || p.classList.contains("closing")) return;
    var blur = document.getElementById("clipBlur");
    if (blur) blur.classList.remove("on");
    p.classList.remove("pop");
    p.classList.add("closing");
    setTimeout(function () {
      p.classList.remove("on", "closing");
    }, 280);
  }
  function insertClipText(t) {
    var q = document.getElementById("q");
    if (!q) return;
    var s = q.selectionStart == null ? q.value.length : q.selectionStart;
    var e2 = q.selectionEnd == null ? q.value.length : q.selectionEnd;
    q.value = q.value.slice(0, s) + t + q.value.slice(e2);
    var pos = s + t.length;
    q.focus();
    try { q.setSelectionRange(pos, pos); } catch (e) {}
    q.dispatchEvent(new Event("input", { bubbles: true }));
    closeClipPanel();
    toast("已粘贴");
  }
  function renderClipPanel() {
    var list = document.getElementById("clipList");
    if (!list) return;
    try {
      chrome.storage.local.get("spClipHist", function (r) {
        var arr = (r && r.spClipHist) || [];
        list.innerHTML = "";
        if (!arr.length) {
          var empty = document.createElement("div");
          empty.className = "cp-empty";
          empty.textContent = "还没有记录。复制文字后会自动出现在这里。";
          list.appendChild(empty);
          return;
        }
        arr.forEach(function (it) {
          var row = document.createElement("div");
          row.className = "cp-item";
          var tx = document.createElement("div"); tx.className = "cp-tx"; tx.textContent = it.t;
          var tm = document.createElement("div"); tm.className = "cp-tm"; tm.textContent = fmtClipTime(it.at);
          row.appendChild(tx); row.appendChild(tm);
          row.onclick = function () { insertClipText(it.t); };
          list.appendChild(row);
        });
      });
    } catch (e) {}
  }
  function openClipPanel() {
    var btn = document.getElementById("clipBtn");
    var p = document.getElementById("clipPanel");
    if (!p || !btn) return;
    var r = btn.getBoundingClientRect();
    // 以图标中心为起点，向页面正中间弹出
    p.style.setProperty("--dx", Math.round(r.left + r.width / 2 - window.innerWidth / 2) + "px");
    p.style.setProperty("--dy", Math.round(r.top + r.height / 2 - (window.innerHeight / 2 - 44)) + "px");
    var blur = document.getElementById("clipBlur");
    if (blur) blur.classList.add("on");
    p.classList.remove("pop", "closing");
    void p.offsetWidth;
    p.classList.add("on", "pop");
    setTimeout(function () { p.classList.remove("pop"); }, 420);
    renderClipPanel();
  }
  function captureClip() {
    try {
      if (S && S.clipHistory === false) return;
      if (!document.hasFocus()) return;
      if (!navigator.clipboard || !navigator.clipboard.readText) return;
      navigator.clipboard.readText().then(function (t) {
        t = String(t || "");
        if (!t.trim()) return;
        try { chrome.runtime.sendMessage({ type: "sp-clip-item", text: t }); } catch (e) {}
      }, function () {});
    } catch (e) {}
  }
  function setClipWatch(on) {
    try { chrome.storage.local.set({ spClipEnabled: !!on }); } catch (e) {}
    if (on) setTimeout(captureClip, 400);
  }

  function installPasteMenu(input) {
    if (!input) return;
    input.addEventListener("contextmenu", function (ev) {
      ev.preventDefault();
      var read = null;
      try { read = navigator.clipboard && navigator.clipboard.readText(); } catch (e) {}
      if (!read) { toast("无法读取剪贴板，请检查浏览器权限"); return; }
      read.then(function (txt) {
        txt = String(txt || "");
        if (!txt) { toast("剪贴板是空的"); return; }
        var s = input.selectionStart == null ? input.value.length : input.selectionStart;
        var e = input.selectionEnd == null ? input.value.length : input.selectionEnd;
        var v = input.value;
        input.value = v.slice(0, s) + txt + v.slice(e);
        var pos = s + txt.length;
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch (err) {}
        input.dispatchEvent(new Event("input", { bubbles: true }));
        toast("已粘贴");
      }, function () { toast("无法读取剪贴板，请检查浏览器权限"); });
    });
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
      var rb = document.createElement("button"); rb.textContent = "运行"; rb.onclick = function () { runScript(sc); };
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

  function runStepsLocal(sc) {
    var steps = sc.steps || [], log = [], tabId = null, i = 0;
    function done() {
      var fails = log.filter(function (x) { return x.err; });
      toast(fails.length ? "脚本完成，" + fails.length + " 处失败，点提示看详情" : "脚本完成");
      if (fails.length) { console.warn("脚本错误", fails); showRunResult(sc, log); }
    }
    function waitSel(sel, timeout, cb) {
      var start = Date.now();
      (function poll() {
        if (!tabId) { cb(); return; }
        chrome.scripting.executeScript({ target: { tabId: tabId }, func: function (s) { return !!document.querySelector(s); }, args: [sel] }, function (res) {
          void chrome.runtime.lastError;
          var ok = res && res[0] && res[0].result;
          if (ok || Date.now() - start > timeout) cb();
          else setTimeout(poll, 300);
        });
      })();
    }
    function after(res) {
      void chrome.runtime.lastError;
      var r = res && res[0] && res[0].result;
      if (!r || !r.ok) log.push({ step: i, err: (r && r.err) || "执行失败" });
      next();
    }
    function next() {
      if (i >= steps.length) { done(); return; }
      var st = steps[i++];
      if (!st || !st.type) { log.push({ step: i, err: "缺少 type" }); next(); return; }
      if (st.type === "clipboard") {
        bridgeCall("/clipboard?text=" + encodeURIComponent(st.text || ""), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "写剪贴板失败" });
          next();
        });
        return;
      }
      if (st.type === "kill") {
        bridgeCall("/kill?name=" + encodeURIComponent(st.name || st.process || ""), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "关闭失败" });
          next();
        });
        return;
      }
      if (st.type === "app") {
        var qs = "path=" + encodeURIComponent(st.path || st.app || "") +
                 "&args=" + encodeURIComponent(st.args || "") +
                 "&dir=" + encodeURIComponent(st.dir || "");
        fetch("http://127.0.0.1:6806/launch?" + qs, { cache: "no-store", headers: BRIDGE_HEADERS })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j || !j.ok) { log.push({ step: i, err: (j && j.error) || "启动失败" }); next(); return; }
            var wf = st.waitFor;
            if (wf) {
              var want = typeof wf === "string" ? wf : (wf.title || "");
              var deadline = Date.now() + (st.timeout || 15000);
              (function poll() {
                if (Date.now() > deadline) { log.push({ step: i, err: "等待窗口超时：" + want }); next(); return; }
                fetch("http://127.0.0.1:6806/win/list", { cache: "no-store", headers: BRIDGE_HEADERS })
                  .then(function (r) { return r.json(); })
                  .then(function (l) {
                    var wantN = want.replace(/\s+/g, "").toLowerCase();
                    var found = (l.windows || []).some(function (w) {
                      var t = w.title || "";
                      return t.indexOf(want) >= 0 || t.replace(/\s+/g, "").toLowerCase().indexOf(wantN) >= 0;
                    });
                    if (found) next(); else setTimeout(poll, 500);
                  })
                  .catch(function () { setTimeout(poll, 800); });
              })();
              return;
            }
            setTimeout(next, st.wait || 0);
          })
          .catch(function () { log.push({ step: i, err: "本机桥接未运行（SPBridge）" }); next(); });
        return;
      }
      if (st.type === "uia") {
        var uq = "/uia/act?action=" + encodeURIComponent(st.action || "invoke") +
                 "&title=" + encodeURIComponent(st.title || "") +
                 "&name=" + encodeURIComponent(st.name || "") +
                 "&type=" + encodeURIComponent(st.typeName || st.controlType || "") +
                 "&id=" + encodeURIComponent(st.id || "") +
                 "&cls=" + encodeURIComponent(st.cls || st.className || "") +
                 "&value=" + encodeURIComponent(st.value || "");
        bridgeCall(uq, function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && (j.error || j.message)) || ("UIA 操作失败" + (j ? "：" + JSON.stringify(j).slice(0, 160) : "（桥接无响应）")) });
          next();
        });
        return;
      }
      if (st.type === "win") {
        bridgeCall("/win/focus?title=" + encodeURIComponent(st.title || "") + "&hwnd=" + encodeURIComponent(st.hwnd || ""), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "找不到窗口" });
          next();
        });
        return;
      }
      if (st.type === "keys") {
        bridgeCall("/keys?title=" + encodeURIComponent(st.title || "") + "&hwnd=" + encodeURIComponent(st.hwnd || "") +
          "&text=" + encodeURIComponent(st.text || "") + "&enter=" + (st.enter ? "1" : "0"), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "发送失败" });
          next();
        });
        return;
      }
      if (st.type === "click") {
        var cq = "/click?title=" + encodeURIComponent(st.title || "") + "&hwnd=" + encodeURIComponent(st.hwnd || "");
        if (st.rx !== undefined || st.ry !== undefined) cq += "&rx=" + (st.rx || 0) + "&ry=" + (st.ry || 0);
        else cq += "&x=" + (st.x || 0) + "&y=" + (st.y || 0);
        bridgeCall(cq, function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "点击失败" });
          next();
        });
        return;
      }
      if (st.type === "open") {
        chrome.tabs.create({ url: String(st.url || ""), active: st.active !== false }, function (tab) {
          if (chrome.runtime.lastError || !tab) { log.push({ step: i, err: "打开失败" }); next(); return; }
          tabId = tab.id;
          var waited = 0;
          (function poll() {
            chrome.tabs.get(tab.id, function (t) {
              if (chrome.runtime.lastError) { next(); return; }
              if (t.status === "complete" || waited > (st.timeout || 10000)) { next(); return; }
              waited += 300; setTimeout(poll, 300);
            });
          })();
        });
        return;
      }
      if (st.type === "wait") {
        if (st.selector) { waitSel(st.selector, st.timeout || 15000, next); return; }
        if (st.uia) {
          var deadline = Date.now() + (st.timeout || 15000);
          var probe = function () {
            if (Date.now() > deadline) { log.push({ step: i, err: "等待控件超时" }); next(); return; }
            bridgeCall("/uia/act?action=get&title=" + encodeURIComponent(st.uia.title || st.title || "") +
              "&name=" + encodeURIComponent(st.uia.name || "") +
              "&type=" + encodeURIComponent(st.uia.typeName || "") +
              "&id=" + encodeURIComponent(st.uia.id || "") +
              "&cls=" + encodeURIComponent(st.uia.cls || ""), function (j) {
              if (j && j.ok) next(); else setTimeout(probe, 400);
            });
          };
          probe();
          return;
        }
        setTimeout(next, st.ms || 800);
        return;
      }
      if (!tabId) { log.push({ step: i, err: "没有目标标签页，先写一步 open" }); next(); return; }
      var target = { tabId: tabId };
      if (st.type === "type") {
        chrome.scripting.executeScript({ target: target, func: function (sel, text, submit) {
          var el = document.querySelector(sel);
          if (!el) return { ok: false, err: "找不到 " + sel };
          el.focus();
          if (el.isContentEditable) {
            el.textContent = text;
            el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
          } else {
            var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
            el.dispatchEvent(new Event("input", { bubbles: true }));
          }
          if (submit) el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
          return { ok: true };
        }, args: [st.selector || "textarea", st.text || "", !!st.submit] }, after);
        return;
      }
      if (st.type === "click") {
        chrome.scripting.executeScript({ target: target, func: function (sel) { var el = document.querySelector(sel); if (!el) return { ok: false, err: "找不到 " + sel }; el.click(); return { ok: true }; }, args: [st.selector || ""] }, after);
        return;
      }
      if (st.type === "key") {
        chrome.scripting.executeScript({ target: target, func: function (sel, key) { var el = sel ? document.querySelector(sel) : document.activeElement; if (!el) return { ok: false, err: "找不到 " + sel }; el.dispatchEvent(new KeyboardEvent("keydown", { key: key, code: key, keyCode: 13, which: 13, bubbles: true })); el.dispatchEvent(new KeyboardEvent("keyup", { key: key, code: key, keyCode: 13, which: 13, bubbles: true })); return { ok: true }; }, args: [st.selector || "", st.key || "Enter"] }, after);
        return;
      }
      if (st.type === "js") {
        chrome.scripting.executeScript({ target: target, world: "MAIN", func: function (code) { try { var r = (0, eval)(code); return { ok: true, value: String(r === undefined ? "" : r) }; } catch (e) { return { ok: false, err: String(e && e.message || e) }; } }, args: [String(st.code || "")] }, after);
        return;
      }
      log.push({ step: i, err: "未知步骤类型：" + st.type }); next();
    }
    next();
  }
  function runScript(sc) {
    if (!sc || !sc.steps || !sc.steps.length) { toast("脚本没有步骤"); return; }
    if (sc.steps[0] && Array.isArray(sc.steps[0].steps) && !sc.steps[0].type) {
      toast("这个脚本存的是脚本列表，不是步骤。请删除后重新用「AI 导入」或「同步脚本文件」");
      return;
    }
    toast("脚本开始运行…");
    runStepsLocal(sc);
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
        rb.onclick = function () { runScript(sc); };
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

  var dockEl = document.getElementById("dock");
  var tipEl = document.createElement("div");
  tipEl.className = "nametip";
  document.body.appendChild(tipEl);
  var bases = null;
  var DOCK_REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var dockBox = null;
  function measureDock() {
    bases = [];
    dockBox = dockEl.getBoundingClientRect();
    Array.prototype.forEach.call(dockEl.children, function (t) {
      /* Dock 放大统一覆盖：普通图标 + 菜单/更多 + 添加按钮 */
      if (!t.classList || !(t.classList.contains("tile") || t.classList.contains("morebtn") || t.classList.contains("addbtn"))) return;
      bases.push({ el: t, c: t.offsetLeft + t.offsetWidth / 2, cy: t.offsetTop + t.offsetHeight / 2, w: t.offsetWidth });
    });
  }

  /* ===== Dock 放大：弹簧物理 =====
     鼠标只更新目标位置，springStep 用刚度/阻尼平滑追赶；
     静止后停止 rAF。调参入口在下方 DOCK_SPRING。 */
  function applyMagnify(e) {
    if (!bases || !bases.length) measureDock();
    var box = dockBox;
    if (!box) return;
    var x = e.clientX - box.left;
    var maxD = 170;
    var hovered = null, best = 0.02;
    bases.forEach(function (b) {
      var d = Math.abs(x - b.c);
      var k = Math.max(0, 1 - d / maxD);
      var s = 1 + 0.24 * k * k;
      b.el.style.transform = "translateY(" + (-(s - 1) * 30).toFixed(1) + "px) scale(" + s.toFixed(3) + ")";
      b.el.style.zIndex = k > 0.02 ? "4" : "";
      var kh = Math.max(0, 1 - d / (b.w * 0.9));
      if (kh > best) { best = kh; hovered = b; }
    });
    if (hovered) {
      var name = hovered.el.getAttribute("title") || "";
      if (name) {
        tipEl.textContent = name;
        tipEl.style.left = (box.left + hovered.c) + "px";
        tipEl.style.top = "auto";
        tipEl.style.bottom = (window.innerHeight - box.top + 10) + "px";
        tipEl.classList.add("on");
      }
    } else {
      tipEl.classList.remove("on");
    }
  }

  var DOCK_SPRING = {
    stiffness: 21,      // 刚度：越大跟随越快
    damping: 0.78,      // 阻尼：越小回弹越明显
    settleDist: 0.12,   // 静止判定距离（px）
    settleVel: 0.8,     // 静止判定速度（px/s）
    maxDt: 0.034        // 单帧最大步长，避免掉帧后爆炸
  };

  var springX = null, springV = 0, springTarget = 0, springRaf = 0, springLast = 0;
  function springStep(now) {
    springRaf = 0;
    var dt = Math.min(DOCK_SPRING.maxDt, Math.max(0.001, (now - springLast) / 1000));
    springLast = now;
    var w = DOCK_SPRING.stiffness, z = DOCK_SPRING.damping;
    var f = (springTarget - springX) * w * w - 2 * z * w * springV;
    springV += f * dt;
    springX += springV * dt;
    if (Math.abs(springTarget - springX) < DOCK_SPRING.settleDist && Math.abs(springV) < DOCK_SPRING.settleVel) {
      springX = springTarget;
      springV = 0;
      applyMagnify({ clientX: springX });
      return;
    }
    applyMagnify({ clientX: springX });
    springRaf = requestAnimationFrame(springStep);
  }
  function magnify(e) {
    springTarget = e.clientX;
    if (springX === null) springX = springTarget;
    if (DOCK_REDUCE) { applyMagnify(e); return; }
    if (!springRaf) {
      springLast = performance.now();
      springRaf = requestAnimationFrame(springStep);
    }
  }
  function resetMagnify() {
    if (springRaf) { cancelAnimationFrame(springRaf); springRaf = 0; }
    springX = null;
    springV = 0;
    if (bases) bases.forEach(function (b) { b.el.style.transform = ""; b.el.style.zIndex = ""; });
    tipEl.classList.remove("on");
  }

  var lastDragEnd = 0;

  dockEl.addEventListener("mouseenter", function () { measureDock(); });
  dockEl.addEventListener("mousemove", function (e) {
    magnify({ clientX: e.clientX });
  }, { passive: true });
  dockEl.addEventListener("mouseleave", resetMagnify);
  window.addEventListener("resize", function () { bases = null; });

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

  installPasteMenu(document.getElementById("q"));
  (function bindClipUI() {
    try {
      var cbl = document.getElementById("clipBlur");
      var cp = document.getElementById("clipPanel");
      if (cbl && cbl.parentNode !== document.body) document.body.appendChild(cbl);
      if (cp && cp.parentNode !== document.body) document.body.appendChild(cp);
    } catch (e) {}
    var btn = document.getElementById("clipBtn");
    var panel = document.getElementById("clipPanel");
    var clear = document.getElementById("clipClear");
    if (!btn || !panel) return;
    btn.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (panel.classList.contains("on")) { closeClipPanel(); return; }
      captureClip();
      setTimeout(openClipPanel, 250);
    };
    if (clear) clear.onclick = function (ev) {
      ev.stopPropagation();
      try { chrome.runtime.sendMessage({ type: "sp-clip-clear" }, function () { renderClipPanel(); }); } catch (e) {}
    };
    var clipBlurEl = document.getElementById("clipBlur");
    if (clipBlurEl) clipBlurEl.onclick = function () { closeClipPanel(); };
    document.addEventListener("pointerdown", function (ev) {
      if (!panel.classList.contains("on")) return;
      var path = ev.composedPath ? ev.composedPath() : [];
      if (path.indexOf(panel) >= 0 || path.indexOf(btn) >= 0) return;
      closeClipPanel();
    }, true);
    try {
      chrome.storage.onChanged.addListener(function (ch) {
        if (ch.spClipHist && panel.classList.contains("on")) renderClipPanel();
      });
    } catch (e) {}
    setTimeout(function () { setClipWatch(S.clipHistory !== false); }, 800);
    window.addEventListener("focus", captureClip);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) captureClip(); });
    var qEl2 = document.getElementById("q");
    if (qEl2) qEl2.addEventListener("focus", captureClip);
    setTimeout(captureClip, 1500);
  })();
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

  function siteKey(u) {
    try {
      var x = new URL(u);
      var h = x.hostname.toLowerCase().replace(/^(www|m|mobile|wap)\./, "");
      var p = (x.port && x.port !== "80" && x.port !== "443") ? ":" + x.port : "";
      return h + p;
    } catch (e) { return String(u || "").toLowerCase(); }
  }
  function canonUrl(u) {
    try {
      var x = new URL(u);
      var h = x.hostname.toLowerCase().replace(/^(www|m|mobile|wap)\./, "");
      var port = (x.port && x.port !== "80" && x.port !== "443") ? ":" + x.port : "";
      var path = x.pathname.replace(/\/+$/, "") || "/";
      var drop = /^(utm_.*|spm|from|share_source|share_medium|fbclid|gclid|ref)$/i;
      var qs = [];
      x.searchParams.forEach(function (v, k) { if (!drop.test(k)) qs.push(k + "=" + v); });
      qs.sort();
      return h + port + path + (qs.length ? "?" + qs.join("&") : "");
    } catch (e) { return String(u || "").toLowerCase(); }
  }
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

  S = load();
  save();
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
    setImageFile: setImageFile, setVideoFile: setVideoFile, setClipWatch: setClipWatch, closeClipPanel: closeClipPanel,
    idbGet: idbGet, idbPut: idbPut, idbDel: idbDel,
    DEF: DEF, refreshContrast: refreshContrast, pickIcon: pickIcon
  };
})();

/* [S3] 便签按钮与浮层；样式一/二用的是 extra.js renderNotes，不要混用 */
(function () {
  var fab = document.getElementById("noteFab");
  var notes = document.getElementById("notes");
  if (!fab || !notes) return;
  var closeTimer = null;
  var noteAnim = null;
  function animateNote(open) {
    if (!notes.animate) return null;
    try {
      if (noteAnim) noteAnim.cancel();
      noteAnim = notes.animate(
        open
          ? [{ opacity: 0, transform: "translateY(10px) scale(.975)" }, { opacity: 1, transform: "translateY(0) scale(1)" }]
          : [{ opacity: 1, transform: "translateY(0) scale(1)" }, { opacity: 0, transform: "translateY(10px) scale(.975)" }],
        { duration: open ? 240 : 200, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }
      );
      return noteAnim;
    } catch (e) { return null; }
  }
  function nextFrame(fn) {
    requestAnimationFrame(function () { requestAnimationFrame(fn); });
  }
  function openNotes() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    document.body.classList.remove("notes-closing");
    document.body.classList.add("notes-pop");
    notes.style.animation = "none";
    notes.style.willChange = "opacity, transform";
    notes.style.transition = "none";
    notes.style.visibility = "visible";
    notes.style.opacity = "0";
    notes.style.transform = "translateY(12px) scale(.97)";
    void notes.offsetWidth;
    nextFrame(function () {
      notes.style.transition = "opacity .3s ease, transform .4s cubic-bezier(.2,.8,.3,1)";
      notes.style.opacity = "1";
      notes.style.transform = "translateY(0) scale(1)";
    });
  }
  function closeNotes() {
    if (!document.body.classList.contains("notes-pop")) return;
    document.body.classList.remove("notes-pop");
    document.body.classList.add("notes-closing");
    notes.style.animation = "none";
    notes.style.willChange = "opacity, transform";
    notes.style.transition = "opacity .24s ease, transform .28s cubic-bezier(.2,.8,.3,1)";
    notes.style.visibility = "visible";
    notes.style.opacity = "0";
    notes.style.transform = "translateY(12px) scale(.97)";
    function hide() {
      notes.style.visibility = "hidden";
      notes.style.willChange = "";
      document.body.classList.remove("notes-closing");
      closeTimer = null;
    }
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(hide, 320);
  }
  fab.addEventListener("click", function (e) {
    e.stopPropagation();
    if (document.body.classList.contains("notes-pop")) closeNotes();
    else openNotes();
  });
  document.addEventListener("pointerdown", function (e) {
    if (!document.body.classList.contains("notes-pop")) return;
    if (notes.contains(e.target) || fab.contains(e.target)) return;
    closeNotes();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeNotes();
  });
})();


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
        var isLightNow = !document.body.classList.contains("light");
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
          var sig = SP.S.imgKey ? ("k:" + SP.S.imgKey) : (SP.S.img ? ("f:" + SP.S.img.length + ":" + SP.S.img.slice(-18)) : "file");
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
})();
