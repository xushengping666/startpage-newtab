/* 首帧 body 类：在组件渲染前套用样式二/主题/玻璃模式，避免先按默认样式再切换 */
(function () {
  try {
    var c = JSON.parse(localStorage.getItem("startpage.v2") || "null") || {};
    var b = document.body;
    if (!b) return;
    var t = c.theme || "auto";
    var light = t === "light" ? true : t === "dark" ? false :
      t === "system" ? (window.matchMedia && !window.matchMedia("(prefers-color-scheme: dark)").matches) :
      (new Date().getHours() >= 7 && new Date().getHours() < 19);
    if (light) b.classList.add("light");
    if (c.glassMode !== "blur") b.classList.add("glass-flat");
    if (c.mode === "style2" || c.mode === "simple") b.classList.add("mode-simple");
  } catch (e) {}
})();
