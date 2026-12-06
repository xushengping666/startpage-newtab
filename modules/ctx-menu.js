/*
 * Dock 图标右键菜单模块。
 *
 * 职责：
 * - 在 Dock 图标上右键时生成菜单（打开、复制、放入首位菜单、排序、换图标、删除）；
 * - 点击菜单外部时关闭；
 * - 排序/删除后持久化并重绘 Dock。
 *
 * 依赖 ctx：S、$、SP（toast/openPanel/pickIcon/paintDock）、persist、addToMenu。
 * 对外：init(ctx) -> { bind() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.ctxMenu = {
    init: function (ctx) {
      var S = ctx.S, $ = ctx.$, SP = ctx.SP, persist = ctx.persist, addToMenu = ctx.addToMenu;

      function moveTo(from, to) {
        if (to < 0 || to >= S.shortcuts.length) return;
        var it = S.shortcuts.splice(from, 1)[0];
        S.shortcuts.splice(to, 0, it);
        persist(); SP.paintDock();
      }

      function bind() {
        var dock = $("dock"), menu = $("ctxmenu");
        if (!dock || !menu) return;
        var curIdx = -1;
        dock.addEventListener("contextmenu", function (ev) {
          if (!S.ctxMenu) return;
          var a = ev.target.closest(".tile");
          if (!a) return;
          ev.preventDefault();
          var tiles = Array.prototype.slice.call(dock.querySelectorAll(".tile"));
          curIdx = tiles.indexOf(a);
          if (curIdx < 0 || curIdx >= S.shortcuts.length) return;
          var it = S.shortcuts[curIdx];
          menu.innerHTML = "";
          var items = [
            ["打开 " + it.name, function () { location.href = it.url; }],
            ["复制链接", function () { navigator.clipboard.writeText(it.url).then(function () { SP.toast("已复制"); }); }],
            ["放入首位菜单", function () { if (addToMenu) addToMenu(it.name, it.url); }],
            ["置顶", function () { moveTo(curIdx, 0); }],
            ["上移", function () { moveTo(curIdx, curIdx - 1); }],
            ["下移", function () { moveTo(curIdx, curIdx + 1); }],
            ["换个图标", function () { SP.openPanel(); setTimeout(function () { SP.pickIcon(curIdx); }, 120); }],
            ["删除", function () { S.shortcuts.splice(curIdx, 1); persist(); SP.paintDock(); }, true]
          ];
          items.forEach(function (it2) {
            var b = document.createElement("button");
            b.textContent = it2[0];
            if (it2[2]) b.className = "danger";
            b.onclick = function () { menu.classList.remove("on"); it2[1](); };
            menu.appendChild(b);
          });
          menu.style.left = Math.min(ev.clientX, window.innerWidth - 190) + "px";
          menu.style.top = Math.min(ev.clientY, window.innerHeight - 260) + "px";
          menu.classList.add("on");
        });
        document.addEventListener("pointerdown", function (e) {
          if (!menu.contains(e.target)) menu.classList.remove("on");
        }, true);
      }

      return { bind: bind };
    }
  };
})();
