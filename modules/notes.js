/*
 * 样式一/二常驻便签模块。
 *
 * 职责：
 * - 控制 #notes 的 .on（样式二不显示浮层便签）；
 * - 同步 #noteBox 内容；
 * - 输入时 400ms 防抖持久化；
 * - 固定按钮切换 notesPinned，并调用 applyVars 让布局立即生效。
 *
 * 注意：样式三的便签是 #noteFab 打开的浮层，逻辑在 notes-fab.js，不要混用。
 * 依赖 ctx：S、$、SP（toast）、persist、applyVars。
 * 对外：init(ctx) -> { render(), bind() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.notes = {
    init: function (ctx) {
      var S = ctx.S, $ = ctx.$, SP = ctx.SP, persist = ctx.persist, applyVars = ctx.applyVars;
      var bus = ctx.bus;
      var noteTimer = null;

      /* 搜索聚焦时由事件驱动隐藏便签，不再只依赖 body.search-on 的隐式样式链 */
      if (bus) bus.on("search:focus", function (on) {
        var box = $("notes");
        if (box) box.classList.toggle("search-hidden", !!on);
      });

      function renderNotes() {
        var box = $("notes");
        if (!box) return;
        /* [S2] 样式二不显示样式一的浮层便签 */
        var noteVisible = !!S.showNotes && S.mode !== "style2";
        box.classList.toggle("on", noteVisible);
        if (S.mode === "style2") box.classList.remove("on");
        var ta = $("noteBox");
        if (ta && ta.value !== S.notes) ta.value = S.notes || "";
        if (bus) bus.emit("notes:rendered");
      }
      function bindPin() {
        var b = $("notePin");
        if (!b) return;
        b.onclick = function (e) {
          e.stopPropagation();
          S.notesPinned = !S.notesPinned;
          persist();
          applyVars();
          SP.toast(S.notesPinned ? "便签已固定：始终置顶显示" : "便签已取消固定");
        };
      }
      function bindNotes() {
        var ta = $("noteBox");
        if (!ta) return;
        ta.addEventListener("input", function () {
          S.notes = ta.value;
          clearTimeout(noteTimer);
          noteTimer = setTimeout(persist, 400);
        });
      }

      return {
        render: renderNotes,
        bind: function () { bindNotes(); bindPin(); }
      };
    }
  };
})();
