// 图标模块：Dock/快捷方式图标的获取、合成、缓存与自定义上传。
//
// 职责：
// - 为快捷方式生成图标节点（内置图标、首字母渐变、网站 favicon）；
// - 多级获取：浏览器 favicon 缓存 → 网页 <link> / PWA manifest → 第三方图标源；
// - IndexedDB 缓存（icon:<host>:v3），减少重复网络请求；
// - 自定义图标上传（pickIcon）。
//
// 依赖 ctx：S、DEF、save、idbGet、idbPut、paintDock、openPanel。
// 对外 API：makeIcon/fetchIconFor/refreshSiteIcons/normalizeIcons/pickIcon/hostOf/debug。
// 调用方：app.js 的同名包装（paintDock、renderSimpleApps、设置页、__sp 导出）、
//           extra.js 的 SP.hostOf、ctx-menu 的 SP.pickIcon。
// 调试：__spDebug().moduleDebug.icons 可看是否扩展环境、快捷方式总数与已有图标数。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("icons", {
    meta: { label: "图标", description: "图标获取、合成、缓存与自定义上传" },

    init: function (ctx) {
      var S = ctx.S, DEF = ctx.DEF, save = ctx.save;
      var idbGet = ctx.idbGet, idbPut = ctx.idbPut;
      var paintDock = ctx.paintDock, openPanel = ctx.openPanel;

      function colorOf(s) {
        var h = 0;
        for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
        return "linear-gradient(135deg, hsl(" + h + ",62%,55%), hsl(" + ((h + 45) % 360) + ",64%,42%))";
      }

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


      var api = {
        makeIcon: makeIcon,
        fetchIconFor: fetchIconFor,
        refreshSiteIcons: refreshSiteIcons,
        normalizeIcons: normalizeIcons,
        pickIcon: pickIcon,
        hostOf: hostOf,
        debug: function () {
          var list = S.shortcuts || [];
          return {
            ext: IS_EXT,
            shortcuts: list.length,
            withIcon: list.filter(function (x) { return x && x.icon; }).length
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
