// 壁纸/背景模块：渐变、动态渐变、图片、视频、Wallpaper Engine 四种背景的挂载与回退。
//
// 职责：
// - 管理 #bgvideo / #bgimg / #fx / #weStage 的显示与释放；
// - 图片模式优先 IndexedDB 存储（S.imgKey）→ 外链（S.img）→ 目录 bg.jpg/bg.jpeg/bg.png/bg.webp；
// - 视频模式优先 IndexedDB（bgvideo）→ 目录 bg.mp4，失败回退动态渐变；
// - 保存启动静帧/视频海报（sp.bootImage*、sp.bootVideo*），供 boot.js 首帧使用；
// - WE 模式交由 we 模块 API（SPModules.we.api）挂载。
//
// 依赖 ctx：S（设置）、save（持久化）、toast（提示）、idbGet/idbPut/idbReset（图片视频存储）、
//           bus（壁纸变化事件）、refreshContrast（总线缺失时的回退）。
// 对外 API：applyBackground()、ensurePlaying()、playVideoSrc(src)、debug()。
// 调用方：app.js 的 applyBackground/ensurePlaying/playVideoSrc 包装，以及 __spApplyBg。
// 调试：__spDebug().moduleDebug.wallpaper 可查看当前模式与元素状态；切换壁纸后看 #fx/#weStage 的 display。
//
// 注意：saveBootStill 里的 ARGB 缓存调用 monet 模块 API 的 quantizeSmall；
//       monet 未就绪时跳过调用，下次页面加载补齐。写入签名必须与 monet.imageSigValue() 一致。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("wallpaper", {
    meta: { label: "壁纸", description: "渐变/图片/视频/WE 背景的挂载、回退与启动静帧" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, toast = ctx.toast;
      var idbGet = ctx.idbGet, idbPut = ctx.idbPut, idbReset = ctx.idbReset;
      var refreshContrast = ctx.refreshContrast;
      var bus = ctx.bus;
      var gestureBusy = false;
      function weApi() {
        var m = window.SPModules && window.SPModules.we;
        return m && m.api ? m.api : null;
      }
      /* monet.js 在模块加载后才挂 API，调用时惰性读取 */
      function monetApi() {
        try { var m = window.SPModules && window.SPModules.monet; return m && m.api ? m.api : null; } catch (e) { return null; }
      }

      /* 壁纸变化统一走事件；总线缺失时回退旧函数，二者只执行一个 */
      function notifyWallpaperChanged() {
        if (bus) { bus.emit("wallpaper:changed", { mode: S.bgMode }); return; }
        if (typeof refreshContrast === "function") refreshContrast();
      }

      var v = document.getElementById("bgvideo");
      var im = document.getElementById("bgimg");
      var fx = document.getElementById("fx");
      var weStage = document.getElementById("weStage");
      var fxRaf = null, fxT0 = 0;

      // 动态渐变的缓慢漂移；只有 S.bgMode === "anim" 时继续调度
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

      // 启动静帧：图片模式把当前壁纸压成 1600px JPEG 存 localStorage，boot.js 首帧直接复用
      var lastBootStill = "";
      function bootStillSig() {
        if (window.SPCache && typeof window.SPCache.imageSig === "function") return window.SPCache.imageSig(S);
        if (S.imgKey) return "k:" + S.imgKey;
        if (S.img) return "f:" + S.img.length + ":" + S.img.slice(-18);
        return "file";
      }
      function drawBootCover(ctx2, src, W, H) {
        var sw = src.videoWidth || src.naturalWidth || src.width || 0;
        var sh = src.videoHeight || src.naturalHeight || src.height || 0;
        if (!sw || !sh) return;
        var s = Math.max(W / sw, H / sh);
        var dw = sw * s, dh = sh * s;
        ctx2.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
      function canvasToDataUrlAsync(canvas, quality) {
        return new Promise(function (resolve) {
          if (!canvas) { resolve(""); return; }
          if (canvas.toBlob) {
            try {
              canvas.toBlob(function (blob) {
                if (!blob) { resolve(""); return; }
                var fr = new FileReader();
                fr.onload = function () { resolve(String(fr.result || "")); };
                fr.onerror = function () { resolve(""); };
                fr.readAsDataURL(blob);
              }, "image/jpeg", quality);
              return;
            } catch (e) {}
          }
          try { resolve(canvas.toDataURL("image/jpeg", quality)); } catch (e2) { resolve(""); }
        });
      }
      function runIdle(fn, timeout) {
        if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: timeout || 4000 });
        else setTimeout(fn, 80);
      }
      var bootStillTimer = 0;
      function saveBootStill(url) {
        var sig = bootStillSig();
        if (!url || !sig || url === lastBootStill) return;
        lastBootStill = url;
        clearTimeout(bootStillTimer);
        /* 延后到壁纸/样式切换动画完成后再空闲异步编码，避免切壁纸时主线程同步 JPEG 编码掉帧 */
        bootStillTimer = setTimeout(function () {
          runIdle(function () {
            if (S.bgMode !== "image" || bootStillSig() !== sig) return;
            var img = new Image();
            img.onload = function () {
              if (S.bgMode !== "image" || bootStillSig() !== sig) return;
              /* 先算轻量 96×96 ARGB 与 192×108 缩略图 */
              try {
                var mq = monetApi();
                var argb = mq ? mq.quantizeSmall(img, 96, 96) : 0;
                if (argb) {
                  if (window.SPCache) window.SPCache.setImgArgb(S, argb);
                  else localStorage.setItem("sp.imgArgb", JSON.stringify({ sig: sig, argb: argb }));
                }
              } catch (e3) {}
              try {
                var t2 = document.createElement("canvas");
                t2.width = 192; t2.height = 108;
                drawBootCover(t2.getContext("2d"), img, 192, 108);
                canvasToDataUrlAsync(t2, .72).then(function (thumbData) {
                  if (!thumbData || bootStillSig() !== sig) return;
                  try {
                    localStorage.setItem("sp.bootImageThumb", thumbData);
                    localStorage.setItem("sp.bootImageThumbId", sig);
                  } catch (e2) {}
                });
              } catch (e2) {}
              /* 再空闲异步编码 1600px 启动静帧 */
              runIdle(function () {
                if (S.bgMode !== "image" || bootStillSig() !== sig) return;
                try {
                  var c = document.createElement("canvas");
                  c.width = 1600; c.height = Math.max(400, Math.round(1600 * window.innerHeight / Math.max(1, window.innerWidth)));
                  drawBootCover(c.getContext("2d"), img, c.width, c.height);
                  canvasToDataUrlAsync(c, .8).then(function (fullData) {
                    if (!fullData || bootStillSig() !== sig) return;
                    try {
                      localStorage.setItem("sp.bootImage", fullData);
                      localStorage.setItem("sp.bootImageId", sig);
                    } catch (e) {}
                  });
                } catch (e) {}
              }, 6000);
            };
            img.src = url;
          }, 4000);
        }, 900);
      }

      // #stage 是启动/加载期间垫在底层的壁纸层；图片模式同时负责更新启动静帧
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

      // 隐藏所有背景层；releaseVideo 用于切离视频时清空 src，避免继续占用解码器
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

      // 浏览器阻止自动播放时，等用户第一次点击/按键再恢复视频
      function armGesturePlay() {
        if (gestureBusy) return;
        gestureBusy = true;
        var once = function () {
          gestureBusy = false;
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
        setTimeout(notifyWallpaperChanged, 300);
      }

      // 视频/图片加载失败时统一退回动态渐变，并提示原因（只提示一次 videoWarned）
      function fallbackToAnim(msg) {
        S.bgMode = "grad"; save(); applyBackground();
        if (msg) toast(msg);
      }

      var lastVideoPosterAt = 0;
      function saveBootVideoPoster(video) {
        try {
          if (!video || !video.videoWidth || !video.videoHeight) return;
          if (Date.now() - lastVideoPosterAt < 5000) return;
          lastVideoPosterAt = Date.now();
          runIdle(function () {
            if (S.bgMode !== "video" || !video.videoWidth || !video.videoHeight) return;
            try {
              var tc = document.createElement("canvas");
              tc.width = 192; tc.height = 108;
              drawBootCover(tc.getContext("2d"), video, 192, 108);
              canvasToDataUrlAsync(tc, .72).then(function (thumbData) {
                if (!thumbData) return;
                try { localStorage.setItem("sp.bootVideoThumb", thumbData); } catch (e2) {}
              });
            } catch (e2) {}
            runIdle(function () {
              if (S.bgMode !== "video" || !video.videoWidth || !video.videoHeight) return;
              try {
                var c = document.createElement("canvas");
                c.width = 1600; c.height = Math.max(400, Math.round(1600 * window.innerHeight / Math.max(1, window.innerWidth)));
                drawBootCover(c.getContext("2d"), video, c.width, c.height);
                canvasToDataUrlAsync(c, .8).then(function (fullData) {
                  if (!fullData) return;
                  try {
                    localStorage.setItem("sp.bootVideo", fullData);
                    localStorage.setItem("sp.bootVideoId", "video");
                  } catch (e) {}
                });
              } catch (e) {}
            }, 6000);
          }, 4000);
        } catch (e) {}
      }

      function waitImgReady(imgEl, timeoutMs) {
        return new Promise(function (resolve) {
          if (!imgEl) { resolve(); return; }
          var done = false;
          var finish = function () { if (!done) { done = true; clearTimeout(tm); resolve(); } };
          var tm = setTimeout(finish, timeoutMs || 500);
          var onReady = function () {
            if (typeof imgEl.decode === "function") imgEl.decode().then(finish, finish);
            else finish();
          };
          if (imgEl.complete && imgEl.naturalWidth > 0) { onReady(); return; }
          var prevLoad = imgEl.onload, prevErr = imgEl.onerror;
          imgEl.onload = function () {
            if (prevLoad) { try { prevLoad.apply(this, arguments); } catch (e) {} }
            onReady();
          };
          imgEl.onerror = function () {
            if (prevErr) { try { prevErr.apply(this, arguments); } catch (e) {} }
            finish();
          };
        });
      }
      function waitVideoReady(vidEl, timeoutMs) {
        return new Promise(function (resolve) {
          if (!vidEl) { resolve(); return; }
          if (vidEl.readyState >= 2 && vidEl.videoWidth > 0) { resolve(); return; }
          var done = false;
          var finish = function () {
            if (done) return;
            done = true;
            clearTimeout(tm);
            vidEl.removeEventListener("loadeddata", finish);
            vidEl.removeEventListener("error", finish);
            resolve();
          };
          var tm = setTimeout(finish, timeoutMs || 550);
          vidEl.addEventListener("loadeddata", finish, { once: true });
          vidEl.addEventListener("error", finish, { once: true });
        });
      }
      function sampleMonetForReveal(src) {
        try {
          var ma = monetApi();
          if (ma && typeof ma.sampleNow === "function") ma.sampleNow(src);
        } catch (e) {}
      }

      function applyBackground() {
        var mode = S.bgMode;
        if (mode === "grad" || mode === "anim") { try { document.documentElement.classList.remove("sp-boot-we"); } catch (e) {} }
        try {
          var prevMode = document.body.dataset.bgMode || "";
          document.body.dataset.bgMode = mode;
          document.documentElement.classList.toggle("we-bg", mode === "we");
          if (prevMode && prevMode !== mode) { var mm = monetApi(); if (mm) mm.reset(); }
        } catch (e) {}
        if (mode !== "image") setStageWall("");
        hideAll(mode !== "video", mode === "image");
        var wr = document.getElementById("weRow");
        if (wr) wr.style.display = (mode === "we") ? "" : "none";
        if (mode !== "we") {
          var wu = weApi();
          if (wu) { try { wu.unmount(); } catch (e) {} }
        }

        // WE：交给 we 模块 API；返回首帧解码 + 莫奈取色 Promise，供圆形揭示同步换画面与设置色
        if (mode === "we") {
          hideAll(true, false);
          if (weStage) weStage.style.display = "block";
          var wm = weApi();
          var pWe = null;
          if (wm && wm.mount) { try { pWe = wm.mount(S.weId, { waitVisual: true }); } catch (e) {} }
          setTimeout(notifyWallpaperChanged, 900);
          return Promise.resolve(pWe);
        }

        // 视频：先查 IndexedDB（用户选的视频），没有则等 800ms 后尝试目录 bg.mp4
        if (mode === "video") {
          return new Promise(function (resolveReady) {
            var readyDone = false;
            var markReady = function () {
              if (readyDone) return;
              readyDone = true;
              sampleMonetForReveal(v);
              resolveReady();
            };
            var settled = false, timer = null;
            var useFile = function () {
              if (settled) return;
              settled = true;
              if (timer) clearTimeout(timer);
              v.onerror = function () {
                markReady();
                if (!S.videoWarned) {
                  S.videoWarned = true;
                  try { save(); } catch (e) {}
                  fallbackToAnim("没找到视频，已切回动态渐变。把视频命名 bg.mp4 放进文件夹即可自动播放");
                } else {
                  fallbackToAnim("");
                }
              };
              v.onloadeddata = function () {
                hideAll(); v.style.display = "block"; notifyWallpaperChanged(); saveBootVideoPoster(v);
                try { document.documentElement.classList.remove("sp-boot-we"); } catch (e) {}
                var pp = v.play(); if (pp && pp.catch) pp.catch(function () { armGesturePlay(); });
                markReady();
              };
              v.oncanplay = function () { ensurePlaying(); };
              v.src = "bg.mp4";
              v.style.display = "block";
              var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () { armGesturePlay(); });
              waitVideoReady(v, 550).then(markReady);
            };
            timer = setTimeout(useFile, 800);
            idbGet("bgvideo").then(function (blob) {
              if (settled) return;
              if (blob && blob.size) {
                settled = true; clearTimeout(timer);
                playVideoSrc(URL.createObjectURL(blob));
                waitVideoReady(v, 550).then(markReady);
              } else {
                useFile();
              }
            }, function () { useFile(); });
            setTimeout(markReady, 600);
          });
        }

        // 图片：S.img（外链）→ IndexedDB（S.imgKey）→ 目录候选图；等解码 + 取色完成后再展开圆形揭示
        if (mode === "image") {
          fx.style.display = "none"; fx.className = ""; stopFxMotion();
          im.onerror = function () { im.style.display = "none"; fallbackToAnim("图片加载失败，已切回渐变"); toast("壁纸图片加载失败，请换一张 jpg/png 再试"); };
          if (S.img) {
            im.src = S.img;
            im.style.display = "none";
            setStageWall(S.img);
            im.onload = function () { setStageWall(im.currentSrc || im.src); notifyWallpaperChanged(); };
            setTimeout(notifyWallpaperChanged, 150);
            return waitImgReady(im, 500).then(function () { sampleMonetForReveal(im); });
          }
          if (S.imgKey) {
            return new Promise(function (resolveReady) {
              var readyDone = false;
              var markReady = function () {
                if (readyDone) return;
                readyDone = true;
                sampleMonetForReveal(im);
                resolveReady();
              };
              var tries = 2;
              var loadKeyed = function () {
                idbGet(S.imgKey).then(function (val) {
                  if (!val) throw new Error("empty");
                  im.onerror = function () { im.style.display = "none"; toast("壁纸图片解码失败，请重新选择"); markReady(); };
                  if (typeof val === "string") {
                    im.src = val;
                    setStageWall(val);
                    if (val.length > 900000 && S.imgKey) {
                      fetch(val).then(function (r) { return r.blob(); }).then(function (b2) {
                        if (b2 && b2.size > 0) idbPut(S.imgKey, b2);
                      }).catch(function () {});
                    }
                  } else {
                    try { if (im.__blobUrl) URL.revokeObjectURL(im.__blobUrl); } catch (e0) {}
                    var u = URL.createObjectURL(val);
                    im.__blobUrl = u;
                    im.src = u;
                    setStageWall(u);
                  }
                  im.style.display = "none";
                  im.onload = function () { try { setStageWall(im.currentSrc || im.src); } catch (e) {} notifyWallpaperChanged(); };
                  setTimeout(notifyWallpaperChanged, 150);
                  waitImgReady(im, 500).then(markReady);
                }).catch(function () {
                  if (tries-- > 0) { try { idbReset(); } catch (e) {} setTimeout(loadKeyed, 350); return; }
                  if (im.getAttribute("src")) { im.style.display = "block"; notifyWallpaperChanged(); markReady(); return; }
                  im.style.display = "none";
                  toast("壁纸读取失败，稍后自动重试；可重新选择图片");
                  markReady();
                });
              };
              loadKeyed();
              setTimeout(markReady, 600);
            });
          }
          var cands = ["bg.jpg", "bg.jpeg", "bg.png", "bg.webp"];
          var ci = 0;
          return new Promise(function (resolveReady) {
            var readyDone = false;
            var markReady = function () {
              if (readyDone) return;
              readyDone = true;
              sampleMonetForReveal(im);
              resolveReady();
            };
            var tryNext = function () {
              if (ci >= cands.length) { markReady(); fallbackToAnim("没找到图片，已切回动态渐变。把图片命名为 bg.jpg 放进文件夹，或直接拖到页面上"); return; }
              im.onerror = function () { ci++; tryNext(); };
              im.onload = function () { setStageWall(im.currentSrc || im.src); im.style.display = "none"; notifyWallpaperChanged(); markReady(); };
              im.src = cands[ci];
              im.style.display = "block";
            };
            tryNext();
            setTimeout(markReady, 550);
          });
        }
        if (mode === "grad") {
          fx.style.display = "block"; fx.className = ""; stopFxMotion();
          sampleMonetForReveal(null);
          notifyWallpaperChanged();
          return Promise.resolve();
        }
        fx.style.display = "block"; fx.className = "anim";
        startFxMotion();
        sampleMonetForReveal(null);
        notifyWallpaperChanged();
        return Promise.resolve();
      }

      var api = {
        applyBackground: applyBackground,
        ensurePlaying: ensurePlaying,
        playVideoSrc: playVideoSrc,
        debug: function () {
          var video = document.getElementById("bgvideo");
          return {
            mode: S.bgMode || "",
            dataMode: (document.body.dataset.bgMode || ""),
            fxDisplay: fx ? fx.style.display : null,
            weStageDisplay: weStage ? weStage.style.display : null,
            video: video ? { hasSrc: !!video.getAttribute("src"), paused: video.paused, width: video.videoWidth } : null,
            bootStill: !!localStorage.getItem("sp.bootImage"),
            bootPoster: !!localStorage.getItem("sp.bootVideo"),
            imgSource: S.img ? ("url/" + S.img.length) : (S.imgKey ? ("idb/" + S.imgKey) : "file"),
            stageBg: (document.getElementById("stage") || { style: {} }).style.backgroundImage || "",
            weId: S.weId || ""
          };
        }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      var api = this.api;
      return api && api.debug ? api.debug() : null;
    }
  });
})();
