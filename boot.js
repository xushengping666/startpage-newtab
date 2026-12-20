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
        pl.href = "vendor/webwallgl.global.min.js?v=1033";
        document.head.appendChild(pl);
      } catch (e0) {}
      /* 首帧显示按 1600×900 中图 → 完整帧 → 宿主封面 回退；缩略图只用于取色 */
      var mid = localStorage.getItem("sp.we.bootMid");
      var midId = localStorage.getItem("sp.we.bootMidId") || "";
      var full = localStorage.getItem("sp.we.bootFrame");
      var fullId = localStorage.getItem("sp.we.bootFrameId") || "";
      var fromMid = !!(mid && midId === cfg.weId);
      var fromFull = !!(full && fullId === cfg.weId);
      var frame = fromMid ? ('url("' + mid + '")') :
        (fromFull ? ('url("' + full + '")') :
        (cfg.weId ? ('url("http://127.0.0.1:6806/we/cover?id=' + encodeURIComponent(cfg.weId) + '")') : ""));
      if (frame) {
        d.classList.add("sp-boot-we");
        /* 封面通常是竖图，cover 铺满会只剩局部；标记后走模糊垫底 */
        if (!fromMid && !fromFull) d.classList.add("sp-boot-cover");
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
    /* 缓存必须属于当前壁纸；否则切换壁纸后会先用旧色板再跳色 */
    var sigOk = !sig || (
      (sig.bgMode || "") === (cfg2.bgMode || "") &&
      (cfg2.bgMode !== "we" || (sig.weId || "") === (cfg2.weId || "")) &&
      (cfg2.bgMode !== "image" || (sig.imgKey || "") === (cfg2.imgKey || ""))
    );
    if (m && cfg2.monet !== false && sigOk) {
      /* 明暗分开缓存：先按当前明暗取，旧缓存没有再退回 vars，保证首帧有颜色 */
      pal = light ? (m.lightVars || (sig && sig.light === true ? m.vars : null))
                  : (m.darkVars || (sig && sig.light === false ? m.vars : null));
      if (!pal && m.vars && sig) pal = m.vars;
    }
    /* 旧缓存可能把明暗写反；和当前主题不一致就丢弃，等重新取色 */
    function palDark(v) {
      var mm = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(v || "");
      if (!mm) return null;
      var lum = (parseInt(mm[1], 16) * .2126 + parseInt(mm[2], 16) * .7152 + parseInt(mm[3], 16) * .0722) / 255;
      return lum < .45;
    }
    var palIsDark = pal && pal.surface ? palDark(pal.surface) : null;
    if (palIsDark !== null && palIsDark === light) pal = null;
    if (pal) {
      d.classList.add("monet-cached");
      for (var k in pal) d.style.setProperty("--monet-" + k, pal[k]);
    } else {
      d.classList.add("monet-boot");
    }
  } catch (e) { d.classList.add("monet-boot"); }
  setTimeout(function () { d.classList.remove("monet-boot"); }, 900);

})();
