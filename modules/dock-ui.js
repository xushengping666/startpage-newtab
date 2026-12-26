// Dock 渲染/尺寸模块。
//
// 职责：
// - 按 S.shortcuts 渲染 Dock 图标、添加按钮与点击动画（press + 1.1s tilebounce，1.2s 后跳转）；
// - 入场动画 body.intro 的启动与退出（与 extra.js 共用 body.__introDone）；
// - Dock 透明度、三套图标尺寸与间距的 CSS 变量。
//
// 依赖 ctx：S、makeIcon（icons 模块包装）、openPanel、invalidateMagnify（惰性闭包，
//           因为 modDockMagnify 在 app.js 后段才初始化）。
// 对外 API：paintDock/applyDock/debug。
// 调用方：app.js 的 paintDock/applyDock 包装、icons 模块注入的 paintDock、extra.js 的 SP.paintDock。
// 调试：__spDebug().moduleDebug.dockUi 可看图标数、入场状态与 Dock 尺寸设置。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("dockUi", {
    meta: { label: "Dock", description: "Dock 渲染、点击动画与尺寸" },

    init: function (ctx) {
      var S = ctx.S, makeIcon = ctx.makeIcon, openPanel = ctx.openPanel;
      var invalidateMagnify = ctx.invalidateMagnify;

      // 拖拽结束后 400ms 内抑制点击；当前 Dock 没有拖拽排序逻辑，保持 0 即可。
      // 注意：2.43.67 曾把该变量误搬进 dock-magnify，导致点击处理器 ReferenceError、动画不播放。
      var lastDragEnd = 0;

      function playDockIntro() {
        /* 与 extra.js 共用 __introDone：先到者负责添加和计时，避免两处计时器竞态 */
        if (document.body.classList.contains("mode-simple") || document.body.__introDone || S.intro === false) return;
        document.body.classList.add("intro");
        document.body.__introDone = true;
        /* booting 最晚 1500ms + 24 个图标的延迟 1320ms + 动画 620ms，留余量 */
        setTimeout(function () { document.body.classList.remove("intro"); }, 3600);
      }

      function paintDock() {
        var d = document.getElementById("dock");
        d.innerHTML = "";
        S.shortcuts.forEach(function (s) {
          var a = document.createElement("a");
          a.className = "tile"; a.href = s.url; a.title = s.name; a.draggable = false;
          a.setAttribute("aria-label", s.name || s.url);
          var ic = makeIcon(s);
          var nm = document.createElement("span"); nm.textContent = s.name;
          a.appendChild(ic); a.appendChild(nm);
          a.addEventListener("click", function (ev) {
            if (Date.now() - lastDragEnd < 400) { ev.preventDefault(); return; }
            /* 漂浮模式没有弹跳动画，直接使用链接的默认导航。 */
            if (S.mode === "style3" || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
            ev.preventDefault();
            var href = a.href;
            /* 用户开始点击，入场规则立即退出，避免覆盖 tilebounce 点击动画 */
            document.body.classList.add("intro-tiles-done");
            a.classList.remove("press");
            void a.offsetWidth;
            a.classList.add("press");
            setTimeout(function () { location.href = href; }, 1200);
          });
          a.style.setProperty("--i", String(d.childElementCount));
          d.appendChild(a);
        });
        var add = document.createElement("div");
        add.className = "addbtn"; add.textContent = ""; add.title = "添加 / 设置";
        add.setAttribute("role", "button");
        add.setAttribute("tabindex", "0");
        add.setAttribute("aria-label", "添加快捷方式或打开设置");
        add.onclick = openPanel;
        d.appendChild(add);
        if (invalidateMagnify) invalidateMagnify();
        playDockIntro();
      }

      function applyDock() {
        var v = (S.dockAlpha === undefined || S.dockAlpha === null) ? 40 : S.dockAlpha;
        v = Math.max(0, Math.min(100, v));
        var dark = (0.05 + (v / 100) * 0.28).toFixed(3);
        var light = (0.10 + (v / 100) * 0.55).toFixed(3);
        document.documentElement.style.setProperty("--dock-dark", dark);
        document.documentElement.style.setProperty("--dock-light", light);
        var ds = Math.max(32, Math.min(80, Number(S.dockSize) || 50));
        document.documentElement.style.setProperty("--dock-icon-size", ds + "px");
        document.documentElement.style.setProperty("--dock-gap", Math.max(4, Math.round(ds * .12)) + "px");
        var ds2 = Math.max(32, Math.min(80, Number(S.dockSize2) || 50));
        document.documentElement.style.setProperty("--dock-icon-size-2", ds2 + "px");
        document.documentElement.style.setProperty("--dock-gap-2", Math.max(4, Math.round(ds2 * .12)) + "px");
        var ds3 = Math.max(32, Math.min(80, Number(S.dockSize3) || 50));
        document.documentElement.style.setProperty("--dock-icon-size-3", ds3 + "px");
        document.documentElement.style.setProperty("--dock-gap-3", Math.max(4, Math.round(ds3 * .14)) + "px");
        var el = document.getElementById("dockVal");
        if (el) el.textContent = v + "%";
        var rg = document.getElementById("dockRange");
        if (rg && parseInt(rg.value, 10) !== v) rg.value = v;
      }

      var api = {
        paintDock: paintDock,
        applyDock: applyDock,
        debug: function () {
          return {
            tiles: document.querySelectorAll("#dock .tile").length,
            intro: document.body.classList.contains("intro"),
            dockAlpha: S.dockAlpha,
            dockSize: S.dockSize || 50,
            dockSize2: S.dockSize2 || 50,
            dockSize3: S.dockSize3 || 50
          };
        }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      var api = this.api;
      return api && api.debug ? api.debug() : null;
    }
  });
})();
