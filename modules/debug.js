/*
 * 调试入口模块。
 *
 * 职责：
 * - 收集最近的 JS 运行时错误（window error / unhandledrejection）；
 * - 提供 window.__spDebug()：一次返回版本、模块、状态、样式类、Monet 变量、关键 DOM、最近错误。
 *
 * 不修改业务逻辑；加载在 app.js 之后即可。调用时再读取 window.__sp，避免初始化顺序问题。
 */
(function () {
  var errors = [];
  window.__spErrors = errors;

  function push(err) {
    var msg = "";
    try {
      msg = String((err && (err.message || err.reason)) || err || "");
    } catch (e) { msg = "unknown"; }
    errors.push({ t: Date.now(), msg: msg });
    if (errors.length > 20) errors.shift();
  }

  window.addEventListener("error", function (e) { push(e.error || e.message); });
  window.addEventListener("unhandledrejection", function (e) { push(e.reason); });

  window.__spDebug = function () {
    var SP = window.__sp;
    var S = SP && SP.S;
    var root = getComputedStyle(document.documentElement);
    var foot = document.querySelector(".pnl-foot");
    return {
      version: (window.chrome && chrome.runtime && chrome.runtime.getManifest)
        ? chrome.runtime.getManifest().version : "",
      build: foot ? foot.textContent : "",
      modules: Object.keys(window.SPModules || {}),
      state: S ? {
        mode: S.mode,
        theme: S.theme,
        bgMode: S.bgMode,
        weId: S.weId,
        monet: S.monet,
        monetVariant: S.monetVariant,
        glassMode: S.glassMode,
        intro: S.intro,
        showNowPlaying: S.showNowPlaying,
        clipHistory: S.clipHistory
      } : null,
      classes: {
        html: document.documentElement.className,
        body: document.body.className
      },
      monet: {
        primary: root.getPropertyValue("--monet-primary").trim(),
        surface: root.getPropertyValue("--monet-surface").trim(),
        surfaceLow: root.getPropertyValue("--monet-surface-low").trim(),
        onSurfaceVariant: root.getPropertyValue("--monet-on-surface-variant").trim()
      },
      dom: {
        search: !!document.getElementById("sf"),
        dock: !!document.getElementById("dock"),
        notes: !!document.getElementById("notes"),
        panel: !!document.querySelector("#mask .panel"),
        weCanvas: !!document.querySelector("#weStage canvas")
      },
      errors: errors.slice(-10)
    };
  };
})();
