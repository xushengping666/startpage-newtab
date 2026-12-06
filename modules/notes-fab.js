/*
 * 样式三便签浮层模块。
 *
 * 职责：
 * - #noteFab 点击打开/关闭 #notes 浮层；
 * - 打开/关闭的过渡与焦点、外部点击/Esc 关闭。
 *
 * 注意：样式一/二的常驻便签在 modules/notes.js，不要混用。
 * 依赖：DOM（#noteFab/#notes）与 app.js 已完成的初始化；自执行，无 init。
 */
/* [S3] 便签按钮与浮层；样式一/二用的是 extra.js renderNotes，不要混用 */
(function () {
  var fab = document.getElementById("noteFab");
  var notes = document.getElementById("notes");
  if (!fab || !notes) return;
  var closeTimer = null;
  var noteAnim = null;
  function animateNote(open) {
    if (!notes.animate) return null;
    try {
      if (noteAnim) noteAnim.cancel();
      noteAnim = notes.animate(
        open
          ? [{ opacity: 0, transform: "translateY(10px) scale(.975)" }, { opacity: 1, transform: "translateY(0) scale(1)" }]
          : [{ opacity: 1, transform: "translateY(0) scale(1)" }, { opacity: 0, transform: "translateY(10px) scale(.975)" }],
        { duration: open ? 240 : 200, easing: "cubic-bezier(.2,.8,.3,1)", fill: "both" }
      );
      return noteAnim;
    } catch (e) { return null; }
  }
  function nextFrame(fn) {
    requestAnimationFrame(function () { requestAnimationFrame(fn); });
  }
  function openNotes() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    document.body.classList.remove("notes-closing");
    document.body.classList.add("notes-pop");
    notes.style.animation = "none";
    notes.style.willChange = "opacity, transform";
    notes.style.transition = "none";
    notes.style.visibility = "visible";
    notes.style.opacity = "0";
    notes.style.transform = "translateY(12px) scale(.97)";
    void notes.offsetWidth;
    nextFrame(function () {
      notes.style.transition = "opacity .3s ease, transform .4s cubic-bezier(.2,.8,.3,1)";
      notes.style.opacity = "1";
      notes.style.transform = "translateY(0) scale(1)";
    });
  }
  function closeNotes() {
    if (!document.body.classList.contains("notes-pop")) return;
    document.body.classList.remove("notes-pop");
    document.body.classList.add("notes-closing");
    notes.style.animation = "none";
    notes.style.willChange = "opacity, transform";
    notes.style.transition = "opacity .24s ease, transform .28s cubic-bezier(.2,.8,.3,1)";
    notes.style.visibility = "visible";
    notes.style.opacity = "0";
    notes.style.transform = "translateY(12px) scale(.97)";
    function hide() {
      notes.style.visibility = "hidden";
      notes.style.willChange = "";
      document.body.classList.remove("notes-closing");
      closeTimer = null;
    }
    if (closeTimer) clearTimeout(closeTimer);
    closeTimer = setTimeout(hide, 320);
  }
  fab.addEventListener("click", function (e) {
    e.stopPropagation();
    if (document.body.classList.contains("notes-pop")) closeNotes();
    else openNotes();
  });
  document.addEventListener("pointerdown", function (e) {
    if (!document.body.classList.contains("notes-pop")) return;
    if (notes.contains(e.target) || fab.contains(e.target)) return;
    closeNotes();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeNotes();
  });
})();
