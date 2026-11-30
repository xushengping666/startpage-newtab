(function () {
  var d = document.documentElement;
  try { localStorage.removeItem("sp.bootBg"); } catch (e) {}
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
