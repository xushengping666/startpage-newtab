// 主题模块：深浅色应用、自定义前景色、字体、主题按钮态与带揭示的主题切换。
// 依赖 ctx：S（设置）、save（持久化）、FONTS（字体表）、withReveal（app.js 提供的揭示动画）。
// 对外 API：applyTheme/applyColors/applyFont/autoLight/paintThemeBtns/paintThemeQuick/switchTheme。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("theme", {
    meta: { label: "主题", description: "深浅色、前景色、字体与主题切换" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, FONTS = ctx.FONTS, withReveal = ctx.withReveal;

      /* monet.js 在模块加载后才挂 API，此处必须调用时惰性读取 */
      function monetApi() {
        try { var m = window.SPModules && window.SPModules.monet; return m && m.api ? m.api : null; } catch (e) { return null; }
      }

      function autoLight(h) {
        return (window.SPCore && window.SPCore.autoLight) ? window.SPCore.autoLight(h) : (h >= 7 && h < 19);
      }

      function paintThemeQuick() {
        var quickThemeBtn = document.getElementById("themeBtn");
        if (!quickThemeBtn) return;
        var isLight = document.body.classList.contains("light");
        quickThemeBtn.innerHTML = isLight
          ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 14.6A8.6 8.6 0 019.4 3.8a8.6 8.6 0 1010.8 10.8z"/></svg>'
          : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.6"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/></svg>';
        quickThemeBtn.title = isLight ? "切换到深色" : "切换到浅色";
        quickThemeBtn.setAttribute("aria-label", isLight ? "切换到深色主题" : "切换到浅色主题");
      }

      function applyTheme() {
        var t = S.theme || "auto";
        var light = (window.SPCore && window.SPCore.resolveLight)
          ? window.SPCore.resolveLight(t)
          : (t === "light" ? true : t === "dark" ? false :
            t === "system" ? (function () { try { return !window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (e) { return false; } })()
            : autoLight(new Date().getHours()));
        document.body.classList.toggle("light", light);
        try { paintThemeQuick(); } catch (e) {}
        /* 优先同步套用真实 Monet / 非取色色板；仅在尚未取到主色或渐变壁纸时落兜底色并异步重算 */
        var synced = false;
        try { var ma = monetApi(); if (ma && ma.applySync) synced = !!ma.applySync(); } catch (e) {}
        if (!synced) {
          try {
            var pal = light ? {
              surface: "#FDF8FD", "surface-low": "#F7F2FA", "surface-high": "#ECE6F0",
              "surface-2": "#F3EDF7", "surface-3": "#ECE6F0",
              "on-surface": "#1D1B20", "on-surface-variant": "#49454F",
              primary: "#6750A4", "on-primary": "#FFFFFF",
              "primary-container": "#EADDFF", "on-primary-container": "#21005D",
              "secondary-container": "#E8DEF8", "on-secondary-container": "#1D192B",
              outline: "#79747E", "outline-variant": "#CAC4D0"
            } : {
              surface: "#1B1B1F", "surface-low": "#1B1B1F", "surface-high": "#1B1B1F",
              "surface-2": "#211F26", "surface-3": "#2B2930",
              "on-surface": "#E6E0E9", "on-surface-variant": "#CAC4D0",
              primary: "#D0BCFF", "on-primary": "#381E72",
              "primary-container": "#4A4458", "on-primary-container": "#E8DEF8",
              "secondary-container": "#4A4458", "on-secondary-container": "#E8DEF8",
              outline: "#938F99", "outline-variant": "#49454F"
            };
            var rs = document.documentElement.style;
            Object.keys(pal).forEach(function (k) { rs.setProperty("--monet-" + k, pal[k]); });
          } catch (e) {}
          try { setTimeout(function () { try { var m2 = monetApi(); if (m2) m2.reapply(); } catch (e) {} }, 0); } catch (e) {}
        }
        try { if (window.chrome && chrome.storage && chrome.storage.local) chrome.storage.local.set({ spUi: { light: light } }); } catch (e) {}
        try {
          var bus = window.SPModules && window.SPModules.busApi;
          if (bus) bus.emit("theme:changed", { theme: t, light: light });
        } catch (e) {}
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

      function paintThemeBtns() {
        var map = { dark: "tDark", light: "tLight", auto: "tAuto", system: "tSys" };
        ["tDark","tLight","tAuto","tSys"].forEach(function (id) { var el = document.getElementById(id); if (el) el.classList.remove("on"); });
        var el = document.getElementById(map[S.theme || "auto"]);
        if (el) el.classList.add("on");
      }

      function switchTheme(theme, el) {
        if (S.theme === theme) return;
        withReveal(el, function () {
          S.theme = theme; applyTheme(); paintThemeBtns();
        }, {
          onAfter: function () {
            try { save(); } catch (e) {}
          }
        });
      }

      var api = {
        applyTheme: applyTheme,
        applyColors: applyColors,
        applyFont: applyFont,
        autoLight: autoLight,
        paintThemeBtns: paintThemeBtns,
        paintThemeQuick: paintThemeQuick,
        switchTheme: switchTheme,
        debug: function () {
          return {
            theme: S.theme || "auto",
            light: document.body.classList.contains("light"),
            fgSearch: S.fgSearch || null,
            fgClock: S.fgClock || null,
            font: S.font || "system"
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
