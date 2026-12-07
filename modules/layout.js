// 布局拖动模块：搜索/时钟/便签的自由摆放与指针拖动。
//
// 职责：
// - applyLayout：按 S.layout 摆放组件（search/clock/notes），便签默认右侧垂直居中；
// - enableDrag：给节点绑定 pointerdown/pointermove/pointerup，拖动时更新 S.layout 并持久化；
// - 兼容旧版 S.layout.weather（已废弃，加载时清理）。
//
// 依赖 ctx：S、$、persist。
// 对外 API：applyLayout/enableDrag/debug。
// 调用方：extra.js 的 applyLayout/enableDrag 包装（applyVars、settings 注入、boot）。
// 调试：__spDebug().moduleDebug.layout 可看 freeLayout、notesPinned 与已保存布局。
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("layout", {
    meta: { label: "布局", description: "组件自由摆放与拖动" },

    init: function (ctx) {
      var S = ctx.S, $ = ctx.$, persist = ctx.persist;

      /* ---------------- 布局拖动 ---------------- */
      var nodes = {
        search: function () { return document.querySelector(".searchwrap"); },
        clock: function () { return document.querySelector(".center"); },   // 时钟+日期+天气 整块
        notes: function () { return $("notes"); }
      };

      function applyLayout() {
        var wEl = $("weather");
        if (wEl) { wEl.style.position = ""; wEl.style.left = ""; wEl.style.top = ""; wEl.style.transform = ""; wEl.style.zIndex = ""; }
        if (S.layout && S.layout.weather) { delete S.layout.weather; persist(); }
        Object.keys(nodes).forEach(function (k) {
          var el = nodes[k]();
          if (!el) return;
          var p = S.layout && S.layout[k];
          // 便签：没有手动摆放时，默认放在右侧垂直居中（与左侧唱片对称）
          if (!p && k === "notes" && !S.freeLayout) p = { x: 90, y: 50 };
          if ((S.freeLayout || k === "notes") && p) {
            el.style.position = "absolute";
            el.style.left = p.x + "%";
            el.style.top = p.y + "%";
            el.style.transform = "translate(-50%,-50%)";
            el.style.zIndex = "4";
          } else {
            el.style.position = ""; el.style.left = ""; el.style.top = "";
            el.style.transform = ""; el.style.zIndex = "";
          }
        });
      }

      function enableDrag() {
        Object.keys(nodes).forEach(function (k) {
          var el = nodes[k]();
          if (!el || el.__dragOn) return;
          el.__dragOn = true;
          el.addEventListener("pointerdown", function (ev) {
            var isNote = (k === "notes");
            if (isNote && S.notesPinned) return;
            if (!S.freeLayout && !isNote) return;
            if (ev.target.closest && ev.target.closest("button,a")) return;
            if (ev.target.closest && ev.target.closest("input,textarea")) {
              if (!S.freeLayout) return;      // 普通模式：只有标题栏能拖
            }
            var rect = el.getBoundingClientRect();
            var sx = ev.clientX, sy = ev.clientY, moved = false;
            function move(e2) {
              if (!moved && Math.abs(e2.clientX - sx) < 6 && Math.abs(e2.clientY - sy) < 6) return;
              moved = true;
              var vw = window.innerWidth, vh = window.innerHeight;
              var cx = rect.left + rect.width / 2 + (e2.clientX - sx);
              var cy = rect.top + rect.height / 2 + (e2.clientY - sy);
              var x = cx / vw * 100;
              var y = cy / vh * 100;
              x = Math.max(5, Math.min(95, x)); y = Math.max(5, Math.min(95, y));
              S.layout = S.layout || {};
              S.layout[k] = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
              applyLayout();
            }
            function up() {
              window.removeEventListener("pointermove", move);
              window.removeEventListener("pointerup", up);
              if (moved) persist();
            }
            window.addEventListener("pointermove", move);
            window.addEventListener("pointerup", up);
          });
        });
      }

      var api = {
        applyLayout: applyLayout,
        enableDrag: enableDrag,
        debug: function () {
          return {
            freeLayout: !!S.freeLayout,
            notesPinned: !!S.notesPinned,
            keys: Object.keys(S.layout || {}),
            notes: (S.layout || {}).notes || null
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
