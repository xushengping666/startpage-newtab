/* [ALL] 动效层：CSS 弹簧缓动 + Canvas 包络振荡反馈 */
(function () {
  "use strict";
  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  if (reduce) return;

  var canvas = null, ctx = null, dpr = 1, raf = 0, ripples = [];
  var COLORS = ["#6d8dff", "#ff8a7a", "#79d6b0", "#c9a7ff", "#ffd166"];

  function resize() {
    if (!canvas) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
    canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initCanvas() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.id = "spMotionCanvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;contain:strict;display:none;";
    document.documentElement.appendChild(canvas);
    ctx = canvas.getContext("2d", { alpha: true });
    resize();
    window.addEventListener("resize", resize, { passive: true });
  }

  function parseAccent(el) {
    var c = "";
    try {
      c = getComputedStyle(el).getPropertyValue("--monet-primary").trim();
      if (!c) c = getComputedStyle(document.documentElement).getPropertyValue("--monet-primary").trim();
    } catch (e) {}
    if (!c) c = "#6d8dff";
    if (/^#[0-9a-f]{3,8}$/i.test(c) || /^rgb/i.test(c)) return c;
    return "#6d8dff";
  }

  function pushRipple(ev, el) {
    var r = el.getBoundingClientRect();
    var x = ev.clientX, y = ev.clientY;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
    canvas.style.display = "block";
    if (ripples.length > 7) ripples.shift();
    ripples.push({
      x: x, y: y,
      t0: performance.now(),
      color: parseAccent(el),
      base: Math.max(18, Math.min(64, Math.min(r.width, r.height) * 0.28))
    });
    if (!raf) raf = requestAnimationFrame(draw);
  }

  function draw(now) {
    if (!ctx) { raf = 0; return; }
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    var alive = [];
    for (var i = 0; i < ripples.length; i++) {
      var p = ripples[i];
      var age = (now - p.t0) / 1000;
      if (age > 0.68) continue;
      alive.push(p);
      var env = Math.exp(-age * 3.4);
      var radius = p.base + age * 90 + Math.sin(age * 22) * 5;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = 0.22 * env;
      ctx.lineWidth = 1.6 + 1.6 * env;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.14 * env;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 0.72 + Math.sin(age * 30) * 3, 0, Math.PI * 2);
      ctx.stroke();
      for (var k = 0; k < 6; k++) {
        var a = k * Math.PI / 3 + age * 2.6;
        var rr = radius * (0.55 + 0.12 * Math.sin(age * 12 + k));
        ctx.globalAlpha = 0.20 * env;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr, 1.1 + env * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ripples = alive;
    if (ripples.length) raf = requestAnimationFrame(draw);
    else { raf = 0; ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); if (canvas) canvas.style.display = "none"; }
  }

  function onDown(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    var el = ev.target && ev.target.closest ? ev.target.closest("button, .gear, #scriptBtn, #themeBtn, .sessbtn, .sesscaret, .tile, .mode-card, .pnl-nav a, .we-switch, input[type=range]") : null;
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
    if (el.closest && el.closest(".np .vol")) return;
    initCanvas();
    pushRipple(ev, el);
  }

  document.addEventListener("pointerdown", onDown, { capture: true, passive: true });

  document.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest(".panel button") : null;
    if (!b || b.classList.contains("mode-card") || b.classList.contains("pnl-x")) return;
    if (!b.animate) return;
    b.animate([
      { transform: "scale(1)" },
      { transform: "scale(.965)", offset: .18 },
      { transform: "scale(1.025)", offset: .55 },
      { transform: "scale(1)" }
    ], { duration: 460, easing: "cubic-bezier(.34,1.56,.64,1)" });
  }, true);

  function springEase(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-6.5 * t) * Math.cos(9.2 * t);
  }

  window.SPMotion = {
    springEase: springEase,
    pulse: function (el) {
      if (!el || !el.animate) return;
      el.animate([
        { transform: "scale(.96)" },
        { transform: "scale(1.012)", offset: .55 },
        { transform: "scale(1)" }
      ], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" });
    }
  };
})();
