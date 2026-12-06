/*
 * Dock 密度模块。
 *
 * 职责：统计 Dock 中未隐藏的图标数量，超过 12 个时给 body 加 dock-dense，
 * 由 CSS 收紧图标间距/尺寸。
 *
 * 依赖 ctx：$（dock）。
 * 对外：init(ctx) -> { update() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.dockDensity = {
    init: function (ctx) {
      var $ = ctx.$;

      function update() {
        var dock = $("dock");
        if (!dock) return;
        var n = dock.querySelectorAll(".tile:not(.dock-hidden)").length;
        var dense = n > 12;
        if (document.body.classList.contains("dock-dense") !== dense) {
          document.body.classList.toggle("dock-dense", dense);
        }
      }

      return { update: update };
    }
  };
})();
