/* 首帧样式模式：在样式表渲染前套用持久化模式，避免先按样式一绘制再切换 */
(function () {
  try {
    var c = JSON.parse(localStorage.getItem("startpage.v2") || "null") || {};
    var m = c.mode || "style1";
    if (m === "style3") document.documentElement.classList.add("ui-test");
  } catch (e) {}
})();
