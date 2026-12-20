/* ==========================================================================
   [ALL] motion.js — Canvas 包络振荡反馈 + 按钮回弹
   --------------------------------------------------------------------------
   职责：
   1. 单例全屏 Canvas，绘制点击位置的衰减振荡涟漪
   2. 设置面板按钮切换时的弹簧脉冲
   3. 暴露 window.SPMotion 供其它模块调用

   不负责：
   - CSS 缓动/时长（motion.css）
   - Dock 放大弹簧（app.js 的 DOCK_SPRING）

   生命周期：
   pointerdown → 命中交互元素 → initCanvas()
   → pushRipple() → requestAnimationFrame(draw)
   → 所有涟漪结束后清空并隐藏 Canvas、停止 rAF

   性能约束：
   - 同时最多 7 个涟漪
   - DPR 上限 2
   - 空闲时 display:none，不保留全屏合成层
   - 单次涟漪约 680ms

   调参入口：
   - CONFIG：涟漪数量、寿命、包络、半径、粒子、颜色
   - springEase：解析式弹簧曲线（供外部参考）
   ========================================================================== */
(function () {
  "use strict";

  /* ===== 01. 配置 ===== */
  var CONFIG = {
    maxRipples: 7,          // 同时存在的最大涟漪数
    lifeSec: 0.68,          // 单个涟漪寿命（秒）
    envelopeDecay: 3.4,     // 指数衰减系数：alpha = base * e^(-decay * age)
    ringSpeed: 90,          // 外圈扩散速度（px/s）
    ringSineAmp: 5,         // 外圈正弦扰动幅度（px）
    ringSineFreq: 22,       // 外圈正弦频率（rad/s）
    innerScale: 0.72,       // 内圈相对半径
    innerSineAmp: 3,
    innerSineFreq: 30,
    particleCount: 6,       // 环绕粒子数
    particleSpin: 2.6,      // 粒子公转速度（rad/s）
    particleOrbit: 0.55,    // 粒子轨道半径 / 主半径
    particleWobble: 0.12,   // 粒子轨道扰动幅度
    particleWobbleFreq: 12,
    particleSize: 1.1,
    particleSizeEnv: 1.4,
    alphaOuter: 0.22,
    alphaInner: 0.14,
    alphaParticle: 0.20,
    lineWidthBase: 1.6,
    lineWidthEnv: 1.6,
    dprCap: 2,
    pulseDuration: 460,
    pulseEasing: "cubic-bezier(.34,1.56,.64,1)",
    accentFallback: "#6d8dff",
    targetSelector: [
      "button", ".gear", "#scriptBtn", "#themeBtn",
      ".sessbtn", ".sesscaret", ".tile", ".mode-card",
      "html.ui-test #floatLinks a", "html.ui-test #engBtn", "html.ui-test #dock :is(.morebtn,.addbtn)",
      ".pnl-nav a", ".we-switch", "input[type=range]"
    ].join(", ")
  };

  var reduce = false;
  try {
    reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}
  if (reduce) return;

  /* ===== 02. Canvas 状态 ===== */
  var canvas = null;
  var ctx = null;
  var dpr = 1;
  var raf = 0;
  var ripples = [];

  /* ===== 03. Canvas 生命周期 ===== */
  function resize() {
    if (!canvas) return;
    dpr = Math.min(CONFIG.dprCap, window.devicePixelRatio || 1);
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
    canvas.style.cssText =
      "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;" +
      "z-index:2147483000;contain:strict;display:none;";
    document.documentElement.appendChild(canvas);
    ctx = canvas.getContext("2d", { alpha: true });
    resize();
    window.addEventListener("resize", resize, { passive: true });
  }

  function showCanvas() {
    if (canvas) canvas.style.display = "block";
  }

  function hideCanvasIfIdle() {
    if (!canvas) return;
    canvas.style.display = "none";
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  /* ===== 04. 主题色解析 =====
     优先读取元素上的 --monet-primary，再退回根变量，最后用默认色。 */
  function parseAccent(el) {
    var c = "";
    try {
      c = getComputedStyle(el).getPropertyValue("--monet-primary").trim();
      if (!c) c = getComputedStyle(document.documentElement).getPropertyValue("--monet-primary").trim();
    } catch (e) {}
    if (!c) c = CONFIG.accentFallback;
    if (/^#[0-9a-f]{3,8}$/i.test(c) || /^rgb/i.test(c)) return c;
    return CONFIG.accentFallback;
  }

  /* ===== 05. 涟漪模型 ===== */
  function pushRipple(ev, el) {
    var r = el.getBoundingClientRect();
    var x = ev.clientX;
    var y = ev.clientY;

    /* 点在元素外（键盘/程序触发）时不画 */
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;

    showCanvas();
    if (ripples.length >= CONFIG.maxRipples) ripples.shift();

    ripples.push({
      x: x,
      y: y,
      t0: performance.now(),
      color: parseAccent(el),
      base: Math.max(18, Math.min(64, Math.min(r.width, r.height) * 0.28))
    });

    if (!raf) raf = requestAnimationFrame(draw);
  }

  /* ===== 06. 绘制：包络 + 正弦曲线 =====
     外圈：base + v*t + A*sin(w*t)
     透明度：A0 * e^(-decay*t)
     内圈与粒子同相位偏移，形成“弹簧扩散”而不是普通水波。 */
  function draw(now) {
    if (!ctx) {
      raf = 0;
      return;
    }

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    var alive = [];

    for (var i = 0; i < ripples.length; i++) {
      var p = ripples[i];
      var age = (now - p.t0) / 1000;
      if (age > CONFIG.lifeSec) continue;
      alive.push(p);

      var env = Math.exp(-age * CONFIG.envelopeDecay);
      var radius = p.base + age * CONFIG.ringSpeed + Math.sin(age * CONFIG.ringSineFreq) * CONFIG.ringSineAmp;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;

      /* 外圈 */
      ctx.globalAlpha = CONFIG.alphaOuter * env;
      ctx.lineWidth = CONFIG.lineWidthBase + CONFIG.lineWidthEnv * env;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      /* 内圈：反向相位 */
      ctx.globalAlpha = CONFIG.alphaInner * env;
      ctx.beginPath();
      ctx.arc(
        p.x,
        p.y,
        radius * CONFIG.innerScale + Math.sin(age * CONFIG.innerSineFreq) * CONFIG.innerSineAmp,
        0, Math.PI * 2
      );
      ctx.stroke();

      /* 环绕粒子 */
      for (var k = 0; k < CONFIG.particleCount; k++) {
        var a = k * Math.PI * 2 / CONFIG.particleCount + age * CONFIG.particleSpin;
        var rr = radius * (CONFIG.particleOrbit + CONFIG.particleWobble * Math.sin(age * CONFIG.particleWobbleFreq + k));
        ctx.globalAlpha = CONFIG.alphaParticle * env;
        ctx.beginPath();
        ctx.arc(
          p.x + Math.cos(a) * rr,
          p.y + Math.sin(a) * rr,
          CONFIG.particleSize + env * CONFIG.particleSizeEnv,
          0, Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }

    ripples = alive;
    if (ripples.length) {
      raf = requestAnimationFrame(draw);
    } else {
      raf = 0;
      hideCanvasIfIdle();
    }
  }

  /* ===== 07. 事件绑定 ===== */
  function onPointerDown(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    var el = ev.target && ev.target.closest ? ev.target.closest(CONFIG.targetSelector) : null;
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
    /* 播放器音量条自己有拖动反馈，避免涟漪干扰 */
    if (el.closest && el.closest(".np .vol")) return;
    initCanvas();
    pushRipple(ev, el);
  }

  document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });

  /* 设置按钮切换后的弹簧脉冲（补充 CSS :active） */
  document.addEventListener("click", function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest(".panel button") : null;
    if (!b || b.classList.contains("mode-card") || b.classList.contains("pnl-x")) return;
    if (!b.animate) return;
    b.animate([
      { transform: "scale(1)" },
      { transform: "scale(.965)", offset: .18 },
      { transform: "scale(1.025)", offset: .55 },
      { transform: "scale(1)" }
    ], { duration: CONFIG.pulseDuration, easing: CONFIG.pulseEasing });
  }, true);

  /* ===== 08. 公开 API ===== */
  function springEase(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-6.5 * t) * Math.cos(9.2 * t);
  }

  window.SPMotion = {
    config: CONFIG,
    springEase: springEase,
    pulse: function (el) {
      if (!el || !el.animate) return;
      el.animate([
        { transform: "scale(.96)" },
        { transform: "scale(1.012)", offset: .55 },
        { transform: "scale(1)" }
      ], { duration: 420, easing: CONFIG.pulseEasing });
    }
  };
})();
