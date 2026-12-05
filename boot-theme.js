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
  setTimeout(endBoot, 1500);
  try {
    var c = JSON.parse(localStorage.getItem("startpage.v2") || "null") || {};
    if (c.intro === false) d.classList.remove("sp-intro");
    var t = c.theme || "auto";
    var light = t === "light" ? true : t === "dark" ? false :
      t === "system" ? (window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches) :
      (new Date().getHours() >= 7 && new Date().getHours() < 19);
    if (light) document.body.classList.add("light");
  } catch (e) {}
})();
