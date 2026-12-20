/*
 * Dock 放大模块（弹簧物理）。
 *
 * 职责：
 * - 鼠标在 Dock 上移动时按距离放大/上浮图标；
 * - 用弹簧阻尼平滑跟随，静止后停止 rAF；
 * - 显示图标名称 nametip；移出时恢复。
 *
 * 依赖：DOM（#dock）、prefers-reduced-motion。
 * 对外：init() -> { invalidate() }（Dock 重建后清空测量缓存）。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  M.dockMagnify = {
    init: function () {
  var dockEl = document.getElementById("dock");
  var tipEl = document.createElement("div");
  tipEl.className = "nametip";
  document.body.appendChild(tipEl);
  var bases = null;
  var DOCK_REDUCE = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  var dockBox = null;
  function measureDock() {
    bases = [];
    dockBox = dockEl.getBoundingClientRect();
    Array.prototype.forEach.call(dockEl.children, function (t) {
      /* Dock 放大统一覆盖：普通图标 + 菜单/更多 + 添加按钮 */
      if (!t.classList || !(t.classList.contains("tile") || t.classList.contains("morebtn") || t.classList.contains("addbtn"))) return;
      bases.push({ el: t, c: t.offsetLeft + t.offsetWidth / 2, cy: t.offsetTop + t.offsetHeight / 2, w: t.offsetWidth });
    });
  }

  /* ===== Dock 放大：弹簧物理 =====
     鼠标只更新目标位置，springStep 用刚度/阻尼平滑追赶；
     静止后停止 rAF。调参入口在下方 DOCK_SPRING。 */
  var lastTipEl = null, lastTipName = "";
  function applyMagnify(e) {
    if (!bases || !bases.length) measureDock();
    var box = dockBox;
    if (!box) return;
    var x = e.clientX - box.left;
    var maxD = 170;
    var hovered = null, best = 0.02;
    bases.forEach(function (b) {
      var d = Math.abs(x - b.c);
      var k = Math.max(0, 1 - d / maxD);
      var s = 1 + 0.24 * k * k;
      b.el.style.transform = "translateY(" + (-(s - 1) * 30).toFixed(1) + "px) scale(" + s.toFixed(3) + ")";
      b.el.style.zIndex = k > 0.02 ? "4" : "";
      var kh = Math.max(0, 1 - d / (b.w * 0.9));
      if (kh > best) { best = kh; hovered = b; }
    });
    if (hovered) {
      var name = hovered.el.getAttribute("title") || "";
      if (name && (hovered.el !== lastTipEl || name !== lastTipName)) {
        lastTipEl = hovered.el;
        lastTipName = name;
        tipEl.textContent = name;
        tipEl.style.left = (box.left + hovered.c) + "px";
        tipEl.style.top = "auto";
        tipEl.style.bottom = (window.innerHeight - box.top + 10) + "px";
        tipEl.classList.add("on");
      }
    } else if (lastTipEl) {
      lastTipEl = null;
      lastTipName = "";
      tipEl.classList.remove("on");
    }
  }

  var DOCK_SPRING = {
    stiffness: 21,      // 刚度：越大跟随越快
    damping: 0.78,      // 阻尼：越小回弹越明显
    settleDist: 0.12,   // 静止判定距离（px）
    settleVel: 0.8,     // 静止判定速度（px/s）
    maxDt: 0.034        // 单帧最大步长，避免掉帧后爆炸
  };

  var springX = null, springV = 0, springTarget = 0, springRaf = 0, springLast = 0;
  function springStep(now) {
    springRaf = 0;
    var dt = Math.min(DOCK_SPRING.maxDt, Math.max(0.001, (now - springLast) / 1000));
    springLast = now;
    var w = DOCK_SPRING.stiffness, z = DOCK_SPRING.damping;
    var f = (springTarget - springX) * w * w - 2 * z * w * springV;
    springV += f * dt;
    springX += springV * dt;
    if (Math.abs(springTarget - springX) < DOCK_SPRING.settleDist && Math.abs(springV) < DOCK_SPRING.settleVel) {
      springX = springTarget;
      springV = 0;
      applyMagnify({ clientX: springX });
      return;
    }
    applyMagnify({ clientX: springX });
    springRaf = requestAnimationFrame(springStep);
  }
  function magnify(e) {
    springTarget = e.clientX;
    if (springX === null) springX = springTarget;
    if (DOCK_REDUCE) { applyMagnify(e); return; }
    var now = performance.now();
    // 后台标签页会暂停 rAF，旧回调可能永远不来而 springRaf 保持非 0；
    // 用时间差判定并重启，避免切回页面后 Dock 放大失效。
    if (!springRaf || now - springLast > 1000) {
      springLast = now;
      springRaf = requestAnimationFrame(springStep);
    }
  }
  function resetMagnify() {
    if (springRaf) { cancelAnimationFrame(springRaf); springRaf = 0; }
    springX = null;
    springV = 0;
    if (bases) bases.forEach(function (b) { b.el.style.transform = ""; b.el.style.zIndex = ""; });
    lastTipEl = null;
    lastTipName = "";
    tipEl.classList.remove("on");
  }

  dockEl.addEventListener("mouseenter", function () { measureDock(); });
  dockEl.addEventListener("mousemove", function (e) {
    magnify({ clientX: e.clientX });
  }, { passive: true });
  dockEl.addEventListener("mouseleave", resetMagnify);
  window.addEventListener("resize", function () { bases = null; });
      var api = {
        invalidate: function () { bases = null; },
        debug: function () {
          return {
            sameDock: dockEl === document.getElementById("dock"),
            children: dockEl ? dockEl.children.length : -1,
            bases: bases ? bases.length : null,
            springRaf: !!springRaf,
            reduce: DOCK_REDUCE
          };
        }
      };
      M.dockMagnify.api = api;
      return api;
    }
  };
})();
