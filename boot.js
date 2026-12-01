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
    var m = JSON.parse(localStorage.getItem("sp.monet") || "null");
    if (m && m.vars) {
      d.classList.add("monet-cached");
      for (var k in m.vars) d.style.setProperty("--monet-" + k, m.vars[k]);
    } else {
      d.classList.add("monet-boot");
    }
  } catch (e) { d.classList.add("monet-boot"); }
  setTimeout(function () { d.classList.remove("monet-boot"); }, 900);

})();
