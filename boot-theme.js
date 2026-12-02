/* 首帧主题：在 body 刚出现时先打 light 类，避免冷启动按深色渲染一瞬再切浅色 */
(function () {
  try {
    var c = JSON.parse(localStorage.getItem("startpage.v2") || "null") || {};
    var t = c.theme || "auto";
    var light = t === "light" ? true : t === "dark" ? false :
      t === "system" ? (window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches) :
      (new Date().getHours() >= 7 && new Date().getHours() < 19);
    if (light) document.body.classList.add("light");
  } catch (e) {}
})();
