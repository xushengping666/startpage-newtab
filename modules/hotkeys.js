/*
 * 全局快捷键模块。
 *
 * 规则：
 * - 输入框/可编辑区域里不抢键；
 * - 带 Ctrl/Meta/Alt 的组合不处理；
 * - `/` 聚焦搜索；Esc 优先关设置面板，其次清空搜索；
 * - 非输入、面板未开时，1–9 打开对应 Dock 快捷方式。
 *
 * 依赖 ctx：S（hotkeys/shortcuts）、$（q/mask/close）。
 * 对外：init(ctx) -> { bind() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.hotkeys = {
    init: function (ctx) {
      var S = ctx.S, $ = ctx.$;

      function bindKeys() {
        document.addEventListener("keydown", function (e) {
          if (!S.hotkeys) return;
          var tag = (e.target.tagName || "").toLowerCase();
          var typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          var panelOpen = document.getElementById("mask").classList.contains("on");
          if (e.key === "/" && !typing && !panelOpen) { e.preventDefault(); $("q").focus(); return; }
          if (e.key === "Escape") {
            if (document.getElementById("mask").classList.contains("on")) { $("close").click(); return; }
            var q = $("q"); q.value = ""; q.blur(); return;
          }
          if (!typing && !panelOpen && /^[1-9]$/.test(e.key)) {
            var i = parseInt(e.key, 10) - 1;
            if (S.shortcuts[i]) { e.preventDefault(); location.href = S.shortcuts[i].url; }
          }
        });
      }

      return { bind: bindKeys };
    }
  };
})();
