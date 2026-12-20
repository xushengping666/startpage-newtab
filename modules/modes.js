/*
 * 样式模式模块（样式一 / 样式二 / 样式三）。
 *
 * 职责：
 * - 根据 S.mode 切换 body/html 上的状态类（样式二 body.mode-simple，样式三 html.ui-test）；
 * - 同步设置面板里的样式卡片选中态；
 * - 样式二切换后重排 simple 应用的 Dock；
 * - 模式切换后延迟重算取色。
 *
 * 模式定义仍由 ui-registry.js 提供（window.SP_MODES），本模块只负责应用。
 * 依赖 ctx：S、renderSimpleApps（app.js 内部函数）。
 * 对外：init(ctx) -> { apply(), paintCards() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.modes = {
    init: function (ctx) {
      var S = ctx.S;

      function current() {
        if (S.mode === "simple") S.mode = "style2";
        if (!S.mode || S.mode === "standard") S.mode = "style1";
        var reg = window.SP_MODES || [];
        var def = null;
        for (var i = 0; i < reg.length; i++) if (reg[i].id === S.mode) { def = reg[i]; break; }
        return def || { bodyClass: "mode-simple", bodyOn: false, htmlClass: "ui-test", htmlOn: false };
      }

      function paintCards() {
        var reg = window.SP_MODES || [];
        if (reg.length) {
          reg.forEach(function (m) {
            var el = document.getElementById(m.card);
            if (el) el.classList.toggle("on", S.mode === m.id);
          });
          return;
        }
        var c1 = document.getElementById("mode1"), c2 = document.getElementById("mode2");
        if (c1) c1.classList.toggle("on", S.mode === "style1" || !S.mode || S.mode === "standard");
        if (c2) c2.classList.toggle("on", S.mode === "style2");
        var c3 = document.getElementById("mode3");
        if (c3) c3.classList.toggle("on", S.mode === "style3");
      }

      function apply() {
        var def = current();
        if (M.busApi) M.busApi.emit("mode:changing", def.id || "style1");
        var reg = window.SP_MODES || [];
        if (reg.length) {
          var bodyClasses = {}, htmlClasses = {};
          reg.forEach(function (m) {
            if (m.bodyClass) bodyClasses[m.bodyClass] = true;
            if (m.htmlClass) htmlClasses[m.htmlClass] = true;
          });
          Object.keys(bodyClasses).forEach(function (c) {
            document.body.classList.toggle(c, c === def.bodyClass && !!def.bodyOn);
          });
          Object.keys(htmlClasses).forEach(function (c) {
            document.documentElement.classList.toggle(c, c === def.htmlClass && !!def.htmlOn);
          });
        } else {
          document.body.classList.toggle(def.bodyClass, !!def.bodyOn);
          document.documentElement.classList.toggle(def.htmlClass, !!def.htmlOn);
        }
        if (def && def.bodyOn && ctx.renderSimpleApps) ctx.renderSimpleApps();
        paintCards();
        /* 样式切换不改变壁纸与主题色板：优先同步复用已有 Monet 色板，避免在 760ms 揭示第 60ms 触发主线程重新量化掉帧 */
        try {
          var ma = window.SPModules && window.SPModules.monet && window.SPModules.monet.api;
          var synced = ma && ma.applySync ? !!ma.applySync() : false;
          if (!synced && window.__applyMonet) {
            setTimeout(function () { try { window.__applyMonet(S.monet !== false); } catch (e) {} }, 820);
          }
        } catch (e) {}
      }

      return { apply: apply, paintCards: paintCards };
    }
  };
})();
