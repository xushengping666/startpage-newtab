// 时钟模块：时间/日期/农历渲染，自动主题跨昼夜分界时重算。
// 依赖 ctx：S（设置）、applyTheme（主题重算）、autoLight（昼夜判断）、
//          hosts（组合根注入的 DOM：clock/date/simpleTime/simpleDate）。
// 对外 API：paint()（由 app.js 每秒调用；页面隐藏时跳过）。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("clock", {
    meta: { label: "时钟", description: "时间、日期、农历与自动主题切换" },

    init: function (ctx) {
      var S = ctx.S, applyTheme = ctx.applyTheme, autoLight = ctx.autoLight;
      var hosts = ctx.hosts || {};
      var clockEl = hosts.clock, dateEl = hosts.date;
      var simpleTimeEl = hosts.simpleTime, simpleDateEl = hosts.simpleDate;

      function two(n) { return n < 10 ? "0" + n : "" + n; }

      var _lastStamp = "";
      var _seg = [], _lunarCache = { key: "", v: "" };

      function renderClockText(txt) {
        if (!clockEl) return;
        if (!S.blinkColon && S.mode !== "style3") { if (clockEl.textContent !== txt) clockEl.textContent = txt; _seg = []; return; }
        var parts = txt.split(":");
        if (_seg.length !== parts.length) {
          clockEl.innerHTML = "";
          _seg = [];
          parts.forEach(function (p, i) {
            if (i) { var c = document.createElement("span"); c.className = "colon"; c.textContent = ":"; clockEl.appendChild(c); }
            var s = document.createElement("span"); s.textContent = p; clockEl.appendChild(s); _seg.push(s);
          });
        } else {
          parts.forEach(function (p, i) { if (_seg[i].textContent !== p) _seg[i].textContent = p; });
        }
      }

      function paintClock() {
        if (!clockEl || document.hidden) return;
        var d = new Date(), h = d.getHours(), m = two(d.getMinutes());
        var secPart = S.showSeconds ? (":" + two(d.getSeconds())) : "";
        var txt = S.clock24
          ? (two(h) + ":" + m + secPart)
          : ((h % 12 || 12) + ":" + m + secPart + (h < 12 ? " AM" : " PM"));
        var wd = ["星期日","星期一","星期二","星期三","星期四","星期五","星期六"][d.getDay()];
        var greeting = h < 6 ? "夜深了" : h < 12 ? "早上好" : h < 18 ? "下午好" : "晚上好";
        var detail = S.mode === "style3" ? greeting : (S.showLunar ? lunarStr(d) : "");
        var dateStr = d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 · " + wd + (detail ? " · " + detail : "");
        var stamp = txt + "|" + dateStr;
        if (stamp !== _lastStamp) {
          _lastStamp = stamp;
          renderClockText(txt);
          if (dateEl && dateEl.textContent !== dateStr) dateEl.textContent = dateStr;
          if (simpleTimeEl && simpleTimeEl.textContent !== txt) simpleTimeEl.textContent = txt;
          if (simpleDateEl && simpleDateEl.textContent !== dateStr) simpleDateEl.textContent = dateStr;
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

      var api = {
        paint: paintClock,
        debug: function () {
          return {
            text: clockEl ? clockEl.textContent : "",
            date: dateEl ? dateEl.textContent : "",
            cache: _lunarCache.v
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
