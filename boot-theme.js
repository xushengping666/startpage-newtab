/* 临时错误捕获 */
window.addEventListener("error", function (e) {
  try {
    var d = document.getElementById("spErr");
    if (!d) { d = document.createElement("div"); d.id = "spErr"; d.style.cssText = "position:fixed;left:8px;top:8px;z-index:2147483647;background:#500;color:#fff;font:12px monospace;padding:8px;max-width:90vw;white-space:pre-wrap;"; document.documentElement.appendChild(d); }
    d.textContent = "ERR " + e.message + "\n" + (e.filename || "") + ":" + (e.lineno || "");
  } catch (x) {}
});
window.addEventListener("unhandledrejection", function (e) {
  try {
    var d = document.getElementById("spErr");
    if (!d) { d = document.createElement("div"); d.id = "spErr"; d.style.cssText = "position:fixed;left:8px;top:8px;z-index:2147483647;background:#500;color:#fff;font:12px monospace;padding:8px;max-width:90vw;white-space:pre-wrap;"; document.documentElement.appendChild(d); }
    d.textContent = "REJ " + String(e.reason && (e.reason.stack || e.reason.message || e.reason));
  } catch (x) {}
});
/* 首帧主题：在 body 刚出现时先打 light 类，避免冷启动按深色渲染一瞬再切浅色 */
(function () {
  var d = document.documentElement;
  /* 首屏先走轻量绘制：关闭毛玻璃/动画，load 或超时后恢复 */
  d.classList.add("sp-booting");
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
    var t = c.theme || "auto";
    var light = t === "light" ? true : t === "dark" ? false :
      t === "system" ? (window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches) :
      (new Date().getHours() >= 7 && new Date().getHours() < 19);
    if (light) document.body.classList.add("light");
  } catch (e) {}
})();
