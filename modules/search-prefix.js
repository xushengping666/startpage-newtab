/*
 * 搜索前缀模块（!g / !b / !gh 等）。
 *
 * 职责：
 * - 在搜索表单提交阶段（capture）解析前缀；
 * - 临时切换 S.engine，让本次提交走对应引擎，随后恢复原引擎；
 * - 未知前缀提示 toast 并阻止提交。
 *
 * 依赖 ctx：S（prefix/engine/shortcuts）、$（sf/q）、SP（ENG/toast）、persist。
 * 对外：init(ctx) -> { bind() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  var PMAP = { g: "google", gg: "google", b: "bing", bd: "baidu", z: "zhihu", tb: "taobao", gh: "github" };

  M.searchPrefix = {
    init: function (ctx) {
      var S = ctx.S, $ = ctx.$, SP = ctx.SP, persist = ctx.persist;

      function bindPrefix() {
        var sf = $("sf");
        if (!sf) return;
        sf.addEventListener("submit", function (e) {
          if (!S.prefix) return;
          var q = $("q");
          var m = /^!([a-z]{1,3})\s+([\s\S]+)$/i.exec(q.value.trim());
          if (!m) return;
          var eng = PMAP[m[1].toLowerCase()];
          if (!eng || !SP.ENG[eng]) { e.preventDefault(); e.stopPropagation(); SP.toast("未知前缀 !" + m[1]); return; }
          var prev = S.engine;
          S.engine = eng;
          q.value = m[2];
          setTimeout(function () { S.engine = prev; persist(); }, 0);
        }, true);
      }

      return { bind: bindPrefix };
    }
  };
})();
