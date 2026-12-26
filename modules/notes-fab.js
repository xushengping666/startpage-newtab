/* [S3] 便签预览只读摘要，编辑与保存仍由 notes.js 管理。 */
(function (M) {
  "use strict";
  M.notesFab = { init: function ({ S, bus }) {
    const notes = document.getElementById("notes");
    const box = document.getElementById("noteBox");
    const fab = document.getElementById("noteFab");
    const preview = document.getElementById("floatNote");
    function show(open) {
      document.body.classList.toggle("notes-pop", open);
      fab.setAttribute("aria-expanded", String(open));
      fab.setAttribute("aria-label", open ? "收起便签" : "展开便签");
      if (open && !notes.classList.contains("read-mode")) box.focus({preventScroll:true});
    }
    function update() {
      fab.hidden = S.showNotes === false;
      if (fab.hidden) show(false);
      preview.textContent = box.value.trim().split(/\r?\n/, 1)[0] || "随手记点什么…";
    }
    function outside(event) {
      if (document.body.classList.contains("notes-pop") && !notes.contains(event.target) && !fab.contains(event.target)) show(false);
    }
    function escape(event) {
      if (event.key === "Escape") show(false);
    }
    let release;
    fab.setAttribute("aria-controls", "notes");
    function setActive(active, beforeOpen) {
      show(false);
      if (active) {
        fab.onclick = () => {
          const open = !document.body.classList.contains("notes-pop");
          if (open) beforeOpen();
          show(open);
        };
        update();
        release = bus.on("notes:rendered", update);
        box.addEventListener("input", update);
        document.addEventListener("pointerdown", outside, true);
        document.addEventListener("keydown", escape);
      } else {
        fab.onclick = null;
        release?.();
        box.removeEventListener("input", update);
        document.removeEventListener("pointerdown", outside, true);
        document.removeEventListener("keydown", escape);
      }
    }
    return { setActive, close: () => show(false) };
  }};
})(window.SPModules);
