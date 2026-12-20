/*
 * 壁纸轮播模块。
 *
 * 职责：
 * - 从 IndexedDB 读取轮播列表（pl:0…、plCount）；
 * - 按 S.slideSec 定时切换图片壁纸，页面隐藏时不切；
 * - 只有一张时直接设为壁纸，不启动定时器；
 * - 导入新图片时缩放到最长边 2560 后写入 IndexedDB。
 *
 * 依赖 ctx：S、SP（idbPut/idbGet/idbDel/applyBackground/toast）、appendIndexed、persist。
 * 对外：init(ctx) -> { loadPlaylist(), start(), addFile(file), clear() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.slideshow = {
    init: function (ctx) {
      var S = ctx.S, SP = ctx.SP, persist = ctx.persist;
      var slideTimer = null;

      var count = 0, generation = 0;
      // 串行导入，避免多张大图同时解码，并保证 pl:n 和数量按选择顺序写入。
      var pending = Promise.resolve();
      function loadPlaylist() {
        pending = SP.idbGet("plCount").then(async function (n) {
          if (Number.isSafeInteger(n) && n > 0) {
            count = n;
          } else {
            var legacy = Array.isArray(S.playlist) ? S.playlist : await SP.idbGet("playlist");
            if (Array.isArray(legacy) && legacy.length) {
              for (var i = 0; i < legacy.length; i++) await SP.idbPut("pl:" + i, legacy[i]);
              await SP.idbPut("plCount", legacy.length);
              count = legacy.length;
              if (legacy === S.playlist) { delete S.playlist; persist(); }
            }
          }
          start();
        }).catch(function () { SP.toast("轮播列表读取失败"); });
        return pending;
      }
      function start() {
        clearInterval(slideTimer);
        var current = ++generation;
        if (!S.slideshow || !count) return;
        function show(index) {
          var key = "pl:" + index;
          SP.idbGet(key).then(function (data) {
            if (current !== generation || !S.slideshow) return;
            // 老版本可能误把图片写成数字 1，不能把它交给壁纸加载器。
            if (!(data instanceof Blob) && !(typeof data === "string" && data)) return;
            if (S.bgMode === "image" && !S.img && S.imgKey === key) return;
            S.slideIdx = index;
            S.img = "";
            S.imgKey = key;
            S.bgMode = "image";
            persist();
            SP.applyBackground();
          }, function () {});
        }
        if (count === 1) { show(0); return; }
        var cursor = S.slideIdx || 0;
        slideTimer = setInterval(function () {
          if (document.hidden) return;
          cursor = (cursor + 1) % count;
          show(cursor);
        }, Math.max(10, S.slideSec || 60) * 1000);
      }
      async function encode(file) {
        var url = URL.createObjectURL(file);
        try {
          var img = new Image();
          img.src = url;
          await img.decode();
          var sc = Math.min(1, 2560 / Math.max(img.width, img.height));
          var cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(img.width * sc));
          cv.height = Math.max(1, Math.round(img.height * sc));
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          return await new Promise(function (resolve, reject) {
            cv.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error("jpeg")); }, "image/jpeg", 0.86);
          });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      function addFile(file) {
        pending = pending.then(async function () {
          var image = await encode(file);
          count = await ctx.appendIndexed("pl:", "plCount", image);
          start();
          SP.toast("已加入轮播（共 " + count + " 张）");
        }).catch(function () { SP.toast("轮播图片添加失败，请检查图片和存储空间"); });
        return pending;
      }
      function clear() {
        clearInterval(slideTimer);
        generation++;
        pending = pending.then(async function () {
          // 清空轮播后保留当前壁纸，避免下次追加覆盖同名的 pl:0。
          var key = S.imgKey;
          if (/^pl:\d+$/.test(key)) {
            var still = await SP.idbGet(key);
            if (still && S.imgKey === key) {
              await SP.idbPut("pl:still", still);
              if (S.imgKey === key) { S.imgKey = "pl:still"; persist(); }
            }
          }
          await SP.idbDel("playlist");
          await SP.idbPut("plCount", 0);
          count = 0;
          start();
          SP.toast("轮播已清空");
        }).catch(function () { SP.toast("轮播列表清空失败"); });
        return pending;
      }

      return { loadPlaylist: loadPlaylist, start: start, addFile: addFile, clear: clear };
    }
  };
})();
