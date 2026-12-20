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
        var dock = $("dock"), simpleApps = $("simpleApps"), menu = $("ctxmenu");
        if (!menu || (!dock && !simpleApps)) return;

        function openMenu(ev, curIdx, aboveDock) {
          if (curIdx < 0 || curIdx >= S.shortcuts.length) return;
          var it = S.shortcuts[curIdx];
          if (!it) return;
          menu.innerHTML = "";
          var items = [
            ["打开 " + (it.name || ""), function () { location.href = it.url; }],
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
          menu.classList.add("on");
          var mw = menu.offsetWidth || 180;
          var mh = menu.offsetHeight || 340;
          var pad = 12;
          var left = Math.max(pad, Math.min(ev.clientX, window.innerWidth - mw - pad));
          var top;
          if (aboveDock && dock) {
            var dockRect = dock.getBoundingClientRect();
            /* Dock 图标：优先弹出在 Dock 上方，避免被 Dock 挡住或超出视口底部；上方不足时回落到下方 */
            top = dockRect.top - mh - 10;
            if (top < pad) top = Math.min(window.innerHeight - mh - pad, dockRect.bottom + 10);
          } else {
            /* 样式二图标网格：跟随鼠标弹出，底部空间不足时向上翻转 */
            top = (ev.clientY + mh + pad <= window.innerHeight) ? ev.clientY : (ev.clientY - mh);
          }
          top = Math.max(pad, Math.min(top, window.innerHeight - mh - pad));
          menu.style.left = Math.round(left) + "px";
          menu.style.top = Math.round(top) + "px";
        }

        if (dock) {
          dock.addEventListener("contextmenu", function (ev) {
            if (!S.ctxMenu) return;
            var a = ev.target.closest(".tile");
            if (!a) return;
            ev.preventDefault();
            var tiles = Array.prototype.slice.call(dock.querySelectorAll(".tile"));
            openMenu(ev, tiles.indexOf(a), true);
          });
        }

        if (simpleApps) {
          simpleApps.addEventListener("contextmenu", function (ev) {
            if (!S.ctxMenu) return;
            var a = ev.target.closest(".sa-item:not(.sa-add)");
            if (!a) return;
            ev.preventDefault();
            var idx = parseInt(a.dataset.idx, 10);
            if (isNaN(idx)) {
              var all = Array.prototype.slice.call(simpleApps.querySelectorAll(".sa-item:not(.sa-add)"));
              idx = all.indexOf(a);
            }
            openMenu(ev, idx, false);
          });
        }

        document.addEventListener("pointerdown", function (e) {
          if (!menu.contains(e.target)) menu.classList.remove("on");
        }, true);
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && menu.classList.contains("on")) menu.classList.remove("on");
        });
      }

      return { bind: bind };
    }
  };
})();
