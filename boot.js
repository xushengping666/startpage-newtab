(function () {
  var d = document.documentElement;
  try { localStorage.removeItem("sp.bootBg"); } catch (e) {}
  try {
    var cfg = JSON.parse(localStorage.getItem("startpage.v2") || "null");
    if (cfg && cfg.bgMode === "we") {
      var f = localStorage.getItem("sp.we.bootFrame");
      var sid = localStorage.getItem("sp.we.bootFrameId") || "";
      var savedProps = localStorage.getItem("sp.we.bootFrameProps") || "{}";
      var nowProps = JSON.stringify(cfg.weProps && cfg.weProps[cfg.weId] || {});
      var norm = function (s) {
        try {
          var o = JSON.parse(s), k = Object.keys(o).sort(), r = {};
          k.forEach(function (x) { r[x] = o[x]; });
          return JSON.stringify(r);
        } catch (e) { return "{}"; }
      };
      if (f && sid === cfg.weId && norm(savedProps) === norm(nowProps)) {
        d.classList.add("sp-boot-we");
        d.style.setProperty("--sp-boot-frame", 'url("' + f + '")');
      }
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
