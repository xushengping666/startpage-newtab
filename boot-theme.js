/* 首帧主题：在 body 刚出现时先打 light 类，避免冷启动按深色渲染一瞬再切浅色 */
(function () {
  var d = document.documentElement;
  /* 首屏先走轻量绘制：关闭毛玻璃/动画，load 或超时后恢复 */
  d.classList.add("sp-booting");
  /* 默认按会播放入场处理：在 sp-booting 期间先把首屏组件藏住，避免先显示再消失 */
  d.classList.add("sp-intro");
  var bootDone = false;
  function endBoot() {
    if (bootDone) return;
    bootDone = true;
    d.classList.remove("sp-booting");
  }
  try {
    if (document.readyState === "complete") setTimeout(endBoot, 60);
    else window.addEventListener("load", function () { setTimeout(endBoot, 60); });
  } catch (e) {}
  /* load 可能被 WE/大图拖到 1.5s；保底提前到 600ms，避免玻璃长时间透明后突然出现 */
  setTimeout(endBoot, 600);
  try {
    var c = JSON.parse(localStorage.getItem("startpage.v2") || "null") || {};
    if (c.intro === false) d.classList.remove("sp-intro");
    var t = c.theme || "auto";
    var light = t === "light" ? true : t === "dark" ? false :
      t === "system" ? (window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches) :
      (new Date().getHours() >= 7 && new Date().getHours() < 19);
    /* 首帧就套用样式模式类，避免先按样式一渲染、applyMode 后再整页切换 */
    var mode = c.mode || "style1";
    if (mode === "style3") d.classList.add("ui-test");
    /* 首帧就应用用户的玻璃/遮罩参数，避免 applyVars 后再变一次（实时模糊下会看到跳变） */
    var r = d.style;
    if (c.glass != null) r.setProperty("--glass", c.glass + "px");
    if (c.glassSat != null) r.setProperty("--glass-sat", c.glassSat + "%");
    if (c.glassBright != null) r.setProperty("--glass-bright", String(c.glassBright / 100));
    if (c.glassBorder != null) r.setProperty("--glass-border-a", String(c.glassBorder / 100));
    if (c.glassFill != null) r.setProperty("--glass-fill-a", String(c.glassFill / 100));
    if (c.overlay != null) r.setProperty("--overlay", String(c.overlay / 100));
    if (c.bgBlur != null) r.setProperty("--bg-blur", c.bgBlur + "px");
    function applyBodyClasses() {
      if (!document.body) {
        document.addEventListener("DOMContentLoaded", applyBodyClasses, { once: true });
        return;
      }
      if (light) document.body.classList.add("light");
      /* flat 模式尽早打类，避免首帧先按实时模糊渲染再关闭 */
      if (c.glassMode !== "blur") document.body.classList.add("glass-flat");
      if (mode === "style2" || mode === "simple") document.body.classList.add("mode-simple");
    }
    applyBodyClasses();
  } catch (e) {}
})();
