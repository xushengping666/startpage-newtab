(function () {
  var d = document.documentElement;
  try { localStorage.removeItem("sp.bootBg"); } catch (e) {}
  try {
    var cfg = JSON.parse(localStorage.getItem("startpage.v2") || "null");
    function setBoot(data) {
      if (!data) return false;
      d.classList.add("sp-boot-we");
      d.style.setProperty("--sp-boot-frame", 'url("' + data + '")');
      return true;
    }
    if (cfg && cfg.bgMode === "we") {
      /* 提前预取渲染引擎，挂载时不用再等 1.1MB 脚本 */
      try {
        var pl = document.createElement("link");
        pl.rel = "preload";
        pl.as = "script";
        pl.href = "vendor/webwallgl.global.min.js?v=802";
        document.head.appendChild(pl);
      } catch (e0) {}
      /* 首帧显示按 1600×900 中图 → 完整帧 → 宿主封面 回退；缩略图只用于取色 */
      var mid = localStorage.getItem("sp.we.bootMid");
      var midId = localStorage.getItem("sp.we.bootMidId") || "";
      var full = localStorage.getItem("sp.we.bootFrame");
      var fullId = localStorage.getItem("sp.we.bootFrameId") || "";
      var frame = (mid && midId === cfg.weId) ? ('url("' + mid + '")') :
        (full && fullId === cfg.weId ? ('url("' + full + '")') :
        (cfg.weId ? ('url("http://127.0.0.1:6806/we/cover?id=' + encodeURIComponent(cfg.weId) + '")') : ""));
      if (frame) {
        d.classList.add("sp-boot-we");
        d.style.setProperty("--sp-boot-frame", frame);
      }
    } else if (cfg && cfg.bgMode === "image") {
      var sig = cfg.imgKey ? ("k:" + cfg.imgKey) : (cfg.img ? ("f:" + cfg.img.length + ":" + cfg.img.slice(-18)) : "file");
      var bimg = localStorage.getItem("sp.bootImage");
      if (bimg && (localStorage.getItem("sp.bootImageId") || "") === sig) setBoot(bimg);
    } else if (cfg && cfg.bgMode === "video") {
      var bvid = localStorage.getItem("sp.bootVideo");
      if (bvid) setBoot(bvid);
    }
  } catch (e) {}
  try {
    var cfg2 = JSON.parse(localStorage.getItem("startpage.v2") || "null") || {};
    var theme = cfg2.theme || "auto";
    var light = theme === "light" ? true : theme === "dark" ? false :
      theme === "system" ? !(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) :
      (new Date().getHours() >= 7 && new Date().getHours() < 19);
    d.dataset.bootLight = light ? "1" : "0";
    var m = JSON.parse(localStorage.getItem("sp.monet") || "null");
    var sig = m && m.sig;
    var pal = null;
    if (m && cfg2.monet !== false) {
      /* 明暗分开缓存：先按当前明暗取，旧缓存没有再退回 vars，保证首帧有颜色 */
      pal = light ? (m.lightVars || (sig && sig.light === true ? m.vars : null))
                  : (m.darkVars || (sig && sig.light === false ? m.vars : null));
      if (!pal && m.vars && sig) pal = m.vars;
    }
    if (pal) {
      d.classList.add("monet-cached");
      for (var k in pal) d.style.setProperty("--monet-" + k, pal[k]);
    } else {
      d.classList.add("monet-boot");
    }
  } catch (e) { d.classList.add("monet-boot"); }
  setTimeout(function () { d.classList.remove("monet-boot"); }, 900);

})();
