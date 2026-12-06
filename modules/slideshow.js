/*
 * 壁纸轮播模块。
 *
 * 职责：
 * - 从 IndexedDB 读取轮播列表（pl:0…、plCount）；
 * - 按 S.slideSec 定时切换图片壁纸，页面隐藏时不切；
 * - 只有一张时直接设为壁纸，不启动定时器；
 * - 导入新图片时缩放到最长边 2560 后写入 IndexedDB。
 *
 * 依赖 ctx：S、SP（idbPut/idbGet/applyBackground/toast）、persist。
 * 对外：init(ctx) -> { loadPlaylist(), start(), addFile(file) }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.slideshow = {
    init: function (ctx) {
      var S = ctx.S, SP = ctx.SP, persist = ctx.persist;
      var slideTimer = null;

      function listOf() { return S._plMeta || []; }
      function savePlaylist(v) {
        S._plMeta = v.map(function () { return 1; });
        v.forEach(function (data, i) { SP.idbPut("pl:" + i, data); });
        SP.idbPut("plCount", v.length);
      }
      function loadPlaylist() {
        SP.idbGet("playlist").then(function (v) {
          if (Array.isArray(v)) { savePlaylist(v); start(); }
        }, function () {});
      }
      function start() {
        clearInterval(slideTimer);
        if (!S.slideshow || !listOf().length) return;
        if (listOf().length === 1) {                 // 只有一张：直接设为壁纸，不轮换
          SP.idbGet("pl:0").then(function (data) {
            if (!data) return;
            S.slideIdx = 0; S.img = data; S.bgMode = "image"; persist(); SP.applyBackground();
          }, function () {});
          return;
        }
        slideTimer = setInterval(function () {
          if (document.hidden) return;
          var list = listOf();
          if (list.length < 2) return;
          var n = list.length;
          S.slideIdx = ((S.slideIdx || 0) + 1) % n;
          SP.idbGet("pl:" + S.slideIdx).then(function (data) {
            if (!data) return;
            S.img = data;
            S.bgMode = "image";
            persist(); SP.applyBackground();
            data = null;
          }, function () {});
        }, Math.max(10, S.slideSec || 60) * 1000);
      }
      function addFile(f) {
        var r = new FileReader();
        r.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            var max = 2560, sc = Math.min(1, max / Math.max(img.width, img.height));
            var cv = document.createElement("canvas");
            cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
            cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
            var idx = listOf().length;
            SP.idbPut("pl:" + idx, cv.toDataURL("image/jpeg", 0.86));
            var arr = listOf().slice();
            arr.push(1);
            savePlaylist(arr);
            start();
            SP.toast("已加入轮播（共 " + arr.length + " 张）");
          };
          img.src = ev.target.result;
        };
        r.readAsDataURL(f);
      }

      return { loadPlaylist: loadPlaylist, start: start, addFile: addFile };
    }
  };
})();
