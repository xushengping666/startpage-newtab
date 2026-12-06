/*
 * 天气模块。
 *
 * 职责：
 * - 根据 S.city 调用 Open-Meteo 地理编码 + 天气预报；
 * - 结果写入 S.wcache 并持久化，30 分钟内直接复用缓存；
 * - 请求失败时指数退避重试（4s/12s/30s/2min/5min/10min），页面隐藏时不发请求。
 *
 * 依赖 ctx：S（状态）、$（按 id 取 DOM）、persist（保存设置）。
 * 对外：init(ctx) -> {
 *   load(force)  强制/按缓存刷新天气；
 *   reset()      网络恢复时清空失败计数，配合 load(true) 使用。
 * }
 * 调用方：extra.js 的 onChange、初始化、online/visibilitychange 监听、天气定时器。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  var WCODE = { 0:"晴",1:"大部晴",2:"多云",3:"阴",45:"雾",48:"雾凇",51:"毛毛雨",53:"毛毛雨",55:"毛毛雨",56:"冻雨",57:"冻雨",61:"小雨",63:"中雨",65:"大雨",66:"冻雨",67:"冻雨",71:"小雪",73:"中雪",75:"大雪",77:"雪粒",80:"阵雨",81:"阵雨",82:"强阵雨",85:"阵雪",86:"阵雪",95:"雷阵雨",96:"雷阵雨",99:"雷阵雨" };

  M.weather = {
    init: function (ctx) {
      var S = ctx.S, $ = ctx.$, persist = ctx.persist;
      var wRetry = 0, wTimer = null, wSeq = 0;

      function wText(c) { return WCODE[c] || "天气"; }
      function wFetch(url) {
        var ctl = null, t = null;
        try {
          ctl = new AbortController();
          t = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 8000);
        } catch (e) {}
        return fetch(url, ctl ? { signal: ctl.signal } : undefined)
          .then(function (r) { if (!r.ok) throw new Error("http" + r.status); return r.json(); })
          .finally(function () { if (t) clearTimeout(t); });
      }
      function wFail() {
        var box = $("weather");
        // 有旧数据就先显示旧的，避免整块消失
        if (S.wcache && S.wcache.d) { renderWeather(S.wcache.d); }
        else if (box) { box.classList.remove("on"); }
        wRetry++;
        if (wRetry > 6) wRetry = 6;
        var delay = [4000, 12000, 30000, 120000, 300000, 600000][Math.min(wRetry - 1, 5)];
        clearTimeout(wTimer);
        wTimer = setTimeout(function () { if (!document.hidden) loadWeather(true); }, delay);
      }
      function loadWeather(force) {
        var box = $("weather");
        if (!box) return;
        if (!S.showWeather || !S.city) { box.classList.remove("on"); clearTimeout(wTimer); return; }
        // 缓存新鲜就直接用
        if (!force && S.wcache && S.wcache.d && Date.now() - S.wcache.t < 1800000) { renderWeather(S.wcache.d); return; }
        // 缓存过期但存在 → 先把旧的显示出来，再后台刷新
        if (S.wcache && S.wcache.d) renderWeather(S.wcache.d);
        var mySeq = ++wSeq;
        wFetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=zh&format=json&name=" + encodeURIComponent(S.city))
          .then(function (g) {
            var it = g.results && g.results[0];
            if (!it) throw new Error("city-not-found");
            return wFetch("https://api.open-meteo.com/v1/forecast?latitude=" + it.latitude + "&longitude=" + it.longitude +
              "&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=3");
          })
          .then(function (d) {
            if (mySeq !== wSeq) return;                 // 期间又换了城市 → 丢弃旧结果
            if (!d || !d.current) throw new Error("bad-data");
            S.wcache = { t: Date.now(), d: d };
            wRetry = 0;
            persist();
            renderWeather(d);
          })
          .catch(function () { if (mySeq === wSeq) wFail(); });
      }
      function renderWeather(d) {
        var box = $("weather");
        if (!box || !d || !d.current) return;
        var cur = d.current;
        box.innerHTML =
          '<div class="w-main">' + Math.round(cur.temperature_2m) + '° <span style="font-size:15px;opacity:.85">' + wText(cur.weather_code) + '</span></div>' +
          '<div class="w-city">' + (S.city || "") + '</div>' +
          '<div class="w-days">' + (d.daily.time || []).map(function (t, i) {
            var wd = ["日","一","二","三","四","五","六"][new Date(t).getDay()];
            return '<span>周' + wd + ' ' + Math.round(d.daily.temperature_2m_max[i]) + '°/' + Math.round(d.daily.temperature_2m_min[i]) + '°</span>';
          }).join("") + '</div>';
        box.classList.add("on");
      }

      return {
        load: loadWeather,
        reset: function () { wRetry = 0; }
      };
    }
  };
})();
