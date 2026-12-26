/*
 * 核心数据与存储模块。
 *
 * 职责：
 * - DEF/KEY：默认配置与存储键；
 * - load/save：读取、迁移、去重并持久化 startpage.v2；
 * - syncGlobalDock：同步全局 Dock 所需的 chrome.storage；
 * - toast：全局提示；
 * - siteKey/canonUrl：URL 去重工具。
 *
 * 对外：window.SPCore = { KEY, DEF, S, save, toast, syncGlobalDock, siteKey, canonUrl, load }。
 * 必须在 app.js 之前加载；S 在加载时由 load() 初始化。
 */
(function () {
  var KEY = "startpage.v2";
  var DEF = {
    engine: "bing", monet: true, monetDefaultOn: 0, monetVariant: "tonal",
    bgMode: "image", weId: "", weProps: {}, weAutoBigIds: [], img: "",
    overlay: 18, bgBlur: 0, glass: 20, glassSat: 128, glassBright: 100, glassBorder: 18, glassFill: 0,
    frostTextInk: "#ffffff", frostIconInk: "#ffffff", glassMode: "flat",
    clock24: true, showSeconds: true, blinkColon: true, showLunar: true,
    theme: "auto", mode: "style1", font: "system", clockWeight: 400,
    searchStyle: "glass", searchBorder: 2, searchWeight: 400, historyLimit: 12, quoteSource: "auto",
    fgSearch: "", fgClock: "", fgBorder: "", fgWeather: "",
    showWeather: true, city: "", wcache: null, memSave: true,
    showNotes: true, notes: "", notesPinned: false,
    ctxMenu: true, prefix: true, hotkeys: true, clipHistory: true, intro: true,
    dockAlpha: 40, dockLimit: 11, dockSize: 50, dockSize2: 50, dockSize3: 50,
    dockMenu: true, menuLinks: [], globalDock: true, globalDockCount: 8, dockHandle: true,
    weQuality: "high", slideshow: false, slideSec: 60, freeLayout: false, layout: {},
    /* @full-only-start */
    dlEnabled: false, dlType: "pcl", dlDir: "", dlFollowBrowser: true, dlThreads: 8,
    dlEndpoint: "http://127.0.0.1:6800/jsonrpc", dlToken: "",
    /* @full-only-end */
    history: [], scripts: [],
    shortcuts: [
    { name: "哔哩哔哩", url: "https://www.bilibili.com", icon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAALYElEQVR42u2de4wdVR3HP+fM3Mfe3XbbbbvdR1va8pA2FZEGiLVUjRAEDQSMggYND41Ro+AjIJgYjUKUPzSIJvyhPCKt/5AQREGIFJrykEIrhAI+Srel++52u7vs3r33zsz5+cfM3L3bpXS3O3fvtJ1JbtJt75455/f4/t6nSkSI6IlsoRPkUVEsYidEj+Tsai4ZcCoTPXJm6IT4VWVGZBqQEP74mKCi0ICE+FXUBp0Qv7ZM0Anxa8sEnRC/tkzQCfFrywSd0KS2j06kv7ZaoBPi15YJCQTFDIKSp0YMSOCnRjCUaEACQQkDEvipIQwlGpBAUG1UUBIGgAh4IqiAIN4cUMULmhBU8OdaM0JJhG0RM5XAsFzkGCGl/Z+MgFbVL1FV6z3McVfErIjfM+7y03/183z/OEuyNt9es5AvnDYfLyCOqgLx73lrkM17hyl6wjWr5vPDdYuwtUIR3ftirQHhy8Zdw0VP7WdX5yhkLB9/RLjrwlZu//AiPBG0UrMmiqkg7E0vdPPAm4NgK1AKii43nbOEP2xoxQTvO+ltQIj5W3vz7OoZI12fQlsKO21hZSzueLmXn7x2EEspjMzOWBrxiW8EvrStkwfeGiSVs7FSGstWWLkUD74zTMeogw7ed0pAEEDJE1AKExDI4DPGzmh+/mofRU/41frm44ajEONLRrh2WyeP7hnGrrNxzIQRVgqMCKOOOXW8IAuFABua61jUkMJ1PCw1AU+ugJ2xuXtXPzfv6MVSvrckx0H8cU+4ausBHt0zTKrOxq0QcUsrTMHj3KYMH2pM+3ZJnQIM8KUOWupstlzUTtbSeK5MOrwrgp21+e3rA3zjpR60AkHwRHxt+YCPK4JWMOoaPvfMuzzRMUKqQvIBtFK4RY8VCzJs3thOSitETgEjHEKNRpVdwFcOFbjqmXfpyrto7UNSGR+Vwi24XL+2ifs3tE1bQgeLHlduPcDzXaPY2cmSrxUY17B+cR1/vWQFLVn7qHs7aRgQQkjlwUYdw4G8gwKe68vzvZd7KcrUKDVkwnVnL+SWtYv8dT7Au/JEuOWVPl7qHMU+AnaU8t2i5qzF/RvbWFGfwlawLJeiIaUnG281NxpRdQZ4Qhnj3xwq8si+EV44mOfNoRIDRY+SZ8jYGlfAO4ob4kttxULH8nONoG2NOcrR0tq3Q44R0lqxOGuxrjHDxuYcn185j7WNmSl7PyEZEB6ge9zlxzv72bJ3mFLJ88XLUhNiJseOgnRgO6Zl2I713crITMo5ERAhk7G4bnUjd65vZmnWrjoTqsYAV/x457ED7/GtF3voHilBxsLWChHxsV5mlhxTESbZ1BE/aBRK4UNW0WN5Y4b7Pt7K5e0N5bOcMAxwRbCV4qG9w1z/XBcosFMaz8iURnpV43zMkS6uClxU1zEo4KFPtPOV1Y1V04TIGRBu9OnuMS57er9PYT0ZEiylEAQThrpSwyEjBVorFKqcKQ1hDONz6O+XnsYlrfVVYUKkDAjzLr3jLuf+ZS/9eRdtT4T44d6lZEBDQ9amKWNV3dB9kLAMFj1GCy4IqLSGCo0IjX9Lzua1K1bTnLURFW3wZEerzn5C62evD9A/UprkBioFEuQdvnhmI189fQHnLcrSmNZoasMBgzBcMuw8VOChPUM80jEC2rcFgTOFndL0jpT4xRsD3HtBi+9ZRYibkWlAGP53jjmc/dhe8o4BNeHgKIGUggc3tXPtyvnE8dnSMcyN27txBKRi74jQkLL471Wn01JnEyUPdJTSBPB45yhjeQcr8LV96VcYz/C7Da1cu3I+jpFyNSoOH08ExwhfXtXIvR9rxbgGFVBYAK017+Udnuga9aErQqOlox6a3do7NglQLAXG8bigJcfXzljge0haYamJIkitP5ZS2FrhivD1MxdwXksOU5EkDL+3tWcsnsk4CQ7hCfx7pIRoVdYIhR8VXVMBO4p4T11fc9p8MEJYDhIE0Yr/jJSQID0Sy2zouGsYGPegAn4MvnEIw3sFsR99X7cwA4GrPNFDqOgreBRcE2lXhY46ACuYyRk1CbJwOVtPW/6FmdcAolnL31uDrcGacJ9DN2XUMRQjLpvFrjErLCOGaSJvFk5aWP4M15ot7eRk7w2tTFn35B3yrmDNAm8tpci7Qk/eKQdWcevDtOMk+VrBtr48P9jRy54Rh4VpzTfXNHHrukWYGUhL+N1f7j7EfW8PcrhkOGt+irvPb+FTLbnY9ATFpzUxCGy68g5XP9vJzr48w55h35jDbS92s3nvMHqacOSKoIE/vTPM7S92s3/MYcQzvNqX5+pnD9Cdd8tl0YQBIVYHHRFPdo0x+F6JdDaFAlK2xrI0mztGpm3Aw7TGwx3DWJYmZft/k86mGBpzeKrbj1NMTMAoNhAEMOKYcquIn4sRPGAscP2mAxuhySh4/u9SsZYCDpc8ku7oGQ4rHA9cq6MZeZL29Gm1EXJE1TCqtUzCgKM/y3N+plEr/2MrjYjQWhe2jhybFeF3lmZtRARb6fJ6AqxsSCUMeD9/XYDLljWwbmmO0piD8YRiwUXZmu+uaZoBGPnfuXnNQpSlKRZcjCeUxhw+srSeS9vqy7mrxAgfAQ0NtuZvn17OHTv72TlYoCVr8f11i9mwpA4zzXKgFbiYG5tzPHrxcn69+xD9RY/zm7Lcub6ZelvPKKY4Zbyg0ACvqE/x8KZ2SkHPThgnzCRw0kE/6ZXL53Hl8nmT14oZ7tpxy0aGdfp00K9pOL5CuFKUO6vT2k+VK+ITAceSAZW+vgREtGZlWyrrFZBMSc71tbQQ+xpEMid8sjFAnQSX0B0t3FBxZ0BGKxqCJsrQzdaBNRwqeUEXQnxZIcHuBh0PPFMe2gvP0pDSZCK24joqqRcga2tac6mgoF0hNSLsGCjEGosrz7Lj4LjfKVd5BiO052yytp5OM/fca0BY/lu3IIOq6CgwCFiaLR3DFDyDQsUmFz+lIIQi7xr+3DEMlp7U2aGM+GebZZm06jbg4tZcuassPJhlK/YdLvCjXQexgryMawTvGPNec/HxxN9LmC+6dWc/+4eKWBU9rYLfKXdpW31844Awt/LZZfNonZ+hd8xBB50FnoCVsrjnjQE0cNd5zWTj5Jgrxbgr3LGrn9/vPoSVssr3VmgFxjO0N2b4TFtD5HmkSLujPfGL6HfvPsRtL/VMnU4ETMmwdkmWG85YwIWL62jL2TWZUA8zp115l38eHOfBPUO8PVBAp/WklHVKK5xxl99sbOOWNU3lM8aSARJ0SDsGLnyig9f789iZI+ZzlcJzDXgGbE0mpWtmnAUoOgZcA5bGsvUkfLe1P856fkuOFy5b6bdTRjy8F/mARthxsHuoyCef3MehcQ87raeMiupgIEKk5ujjX4uATHIObK1wS4bmnMX2y1dx1vx0VbopqjKiFG5012CBK/7xLl0jDnbWwohM8YBUzC6L8o2xwi14tM9L8fglK/hoU7ZqrSxVG9ILsfKd0RI3bO9me+co2BptK3RwXUFcgjIVOM0egrgCrmHTsgYeuKiN1Q3pyHF/zsdUjcAf/3eYe98+zBuD4/4/qHDWJyZTekHR4ZxFdXxnzUJuPHMhWnHijqnyPjdTeQLb+8bY1pvn1cEC+0cdxlypmSYoFPUpxaqGNOubMmxaWs+mpbnyfueig25urioIXL4j1diIP61eyyHJlJ56N0Q1Iaeml3VIueLlpyriEot5FXvSam5BsWaX9sUpRa1O1ZLkiZAdJamInfwMSASxhiCQaEACQQkDEntYQx8k0YAEghIGJG55DUMgncRGtY0/EwiKoQ1ItGAOsy86SdPUNvWlk1xZbfOOOklY1jbpq5OscW0z7vYMF0r+172ISx06qaHUts5kz/IFiUbMUjDtCF8sCdFn/vwfxH6gxmyYjkgAAAAASUVORK5CYII=" },
    { name: "抖音", url: "https://www.douyin.com", icon: "data:image/png;base64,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" },
    { name: "淘宝", url: "https://www.taobao.com", icon: "data:image/png;base64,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" },
    { name: "知乎", url: "https://www.zhihu.com", icon: "data:image/png;base64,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" },
    { name: "GitHub", url: "https://github.com", icon: "data:image/png;base64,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" },
    { name: "邮箱", url: "https://mail.qq.com", icon: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAAFaElEQVR42u2dT4hVdRTHP7/fvXf+aVP+mbFcidE2KBByF9K4GBICoY3SToiglblo4SZwFwhugtpIi5BctLCICNrJjJqWAyOGNWTK2Dim45jO/fs7Le59M0+LdMY373ffm3PgwfBg7u/e8/2d7zm/8+c+IyK0SFp2oQ4R04qLhKr0ljy7aScAa1npLQfDqvJXFYyWWYAqfmUgmFZYgCp/Fa3BqvL9gmBV+X5BsKp8vyBYVb5fEKzqxK9Y3f1+rcCq8v2CoBRUMwpS8QSA0o8nGlILUApSAJR+PNKQWoBSkAKgogAoACqeJKRTqtfUvMGnkwAQoBAITT0AyAUC4wcIIy1sjXsScY/w3nwu3izBAINNu8B54OS2WoATsAZmU+GT33O+ny34MxYKTwgEBp7vM4wMBby3LWRzj1m8x66zgMbu+vW+Y++PCRN3HQOBIfQcBuQOHhTCy89avtrRy/YB21ZLaAsAjQXmMmFkLGZi3rGpx5ALiGdPbEzpi26lwo7nLN+91sf6ipZMt4ShTsqH+exqzvm5UvmpK78X/H6cQOpgU49h7Lbj06s5pvq+K84BQsmpTuDbmwX9QbnzH3WGPj7NUgj0B4avZ4pFPyDd4oQNcL+A6VgI7cO046QMA22bY0BXhcGNdUUgtOU9PihgfdhFAAAUCJl7eOcJ0B+U5j+fl+Zo2mCRDhgM4a9UiJvuyQCZK++1XaeC0OfpUyrf8OFLEW9vDbmXS0kPq/TsUvmcZ0LDl9M5hyZTkNVbr9YANHzD3wW8ezFlOhY+eDFqy9of/5bx0S8ZxkBUcb1Zi8k4oVRAZOHQZMq+8wl3spJ5M9e6SCdz5Xp3MmHf+YRDkymRXVI+azkb2th9w72GEzdyRsYSJuYdkV0KBZ8mynFSAjwx7xgZSzhxI2e415QUiKajF0HIBTZHhkv3HLvHY05O5wSm5O2VxOSuOuQFBk5O5+wej7l0z7E5qg6AaD3gP7OS60OIC9h/IeHw5RRThYrLyRcVVVhrDBy+nLL/QkJchZa5gBZkHqO8yMBgZDhyJWPvuYTZVAjMkymvkVqeTYW95xKOXMkYjAzRMkFc0xUxV1HIUI/h1EzOrtMxZ+YcYaVEeUyN4cycY9fpmFMzOUNVhtOBliRXQkkbI8PUgjA6HnP8Wr5YOHHy71xTYOD4tZzR8ZipBWFjZGpHOR1XE84F1gWlkg9cTDg4mZK5Jb/Q4PvMwcHJlAMXE1z1P3VXfscU5YuK1zdEhqNTGXvOxlyPS78QGLgeC3vOxhydytgQGYKa8n3tivIrqSMP9xh+uFXw+umYz1/pAeCdn1L+WHAM9xgyAe2KWEXJpLSEG4nw1rkEKDOtG6LOU35HAtDwCwNNHD/QIXzfNQAsFvib/kYbs9ZuY5e2JioAKgqAAqCiACgAKgqAAqCiACgAKgqAAqCiACgASxJgiGy9M5hC2UUXtLFT1LbrwQYCeKHPkDu/3cj8z6hS7mBrn2EgaF/Drm1HG3pj4mR0OGChkNrMBzdLaGChEEa3BIsTPV03pHc3gzfGFvj5rmOot15DejeTakhvZ9/i7LDpxjHVqQeOfRcSxm87+oPSL/iUzJU7f+dGyxev9rKtG8dUHx3Uvl8Ix6ZyvpkpmEn8Dmpv6TW8uSXg/e0h64IuHtTWVxXUBACa5nMDU5/OO7tWXtahr6upUVtKDaNRTUUoACoKgAKgogCsJQA0GPEYCKoFKAUpAHom8ngOVQtQClIANDXjMQ1mNT/mNwepFFRDH6BW0MYMvNVUvd/yh9V6id/ak9Wild/Cn9XKod+qa7jMC+mv7rW43G21ju631yB8ygXUIp5yY4YtXFhU6cuXfwCZlGbfn0tm1gAAAABJRU5ErkJggg==" },
    { name: "百度", url: "https://www.baidu.com", icon: "data:image/png;base64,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" },
  ] };

  var ICON_VER = 7;
  var S;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw), r = clone(DEF);
        for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; }
        if (r.mode === "simple") r.mode = "style2";
        if (!r.mode || r.mode === "standard") r.mode = "style1";
        /* 默认开启取色：老配置首次升级时自动打开一次，之后尊重用户手动关闭 */
        if (r.monetDefaultOn !== 1) { r.monet = true; r.monetDefaultOn = 1; }
        /* 默认半透明：老配置首次升级切换一次，之后尊重用户设置 */
        if (!r.glassDefaultFlatApplied) { r.glassMode = "flat"; r.glassDefaultFlatApplied = true; }
        if (!r.shortcuts || !r.shortcuts.length) r.shortcuts = clone(DEF.shortcuts);
        else r.shortcuts = dedupeShortcuts(r.shortcuts);
        if (r.menuLinks) r.menuLinks = dedupeLinks(r.menuLinks);
        if ((r.fontVer || 0) < 2) {
          if (!r.clockWeight || r.clockWeight === 600) r.clockWeight = 400;
          r.fontVer = 2;
        }
        if ((r.iconVer || 0) !== ICON_VER) {
          r.shortcuts.forEach(function (s) {
            if (s.custom) return;
            for (var di = 0; di < DEF.shortcuts.length; di++) {
              if (DEF.shortcuts[di].url === s.url) { s.icon = DEF.shortcuts[di].icon; break; }
            }
          });
          r.iconVer = ICON_VER;
        }
        if (!r.histVer) {
          r.history = (r.history || []).filter(function (h) { return !/^[!！]\s*[A-Za-z]/.test(h); });
          r.histVer = 1;
        }
        r.shortcuts.forEach(function (s) {
          if (!s.icon) {
            for (var i = 0; i < DEF.shortcuts.length; i++) {
              if (DEF.shortcuts[i].url === s.url) { s.icon = DEF.shortcuts[i].icon; break; }
            }
          }
        });
        if (window.SP_EDITION === "store") {
          if (r.bgMode === "we" || r.bgMode === "anim") r.bgMode = "image";
          if (!r.storeDefaultBgV1) {
            r.storeDefaultBgV1 = 1;
            if (r.bgMode === "grad" && !r.img && !r.imgKey) r.bgMode = "image";
          }
        }
        window.__spFirstRun = false;
        return r;
      }
    } catch (e) {}
    window.__spFirstRun = true;
    var fresh = clone(DEF);
    /* 新配置已使用半透明默认值，不能在下次读取时覆盖用户刚选的模式。 */
    fresh.glassDefaultFlatApplied = true;
    if (window.SP_EDITION === "store") {
      fresh.mode = "style1";
      fresh.bgMode = "image";
      fresh.storeDefaultBgV1 = 1;
      fresh.globalDock = false;
      fresh.clipHistory = false;
    }
    return fresh;
  }

  function autoLight(h) { return h >= 7 && h < 19; }
  function resolveLight(theme) {
    var th = theme || (S && S.theme) || "auto";
    if (th === "light") return true;
    if (th === "dark") return false;
    if (th === "system") {
      try { return !(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); } catch (e) { return false; }
    }
    return autoLight(new Date().getHours());
  }

  function syncGlobalDock() {
    if (window.SP_FEATURES && window.SP_FEATURES.globalDock === false) return;
    try {
      if (!window.chrome || !chrome.storage || !chrome.storage.local) return;
      var items = (S.shortcuts || []).slice(0, 12).map(function (s) {
        var ic = s.icon || "";
        if (ic.length > 40000) ic = "";              // 异常大的才丢弃
        return { name: s.name, url: s.url, icon: ic };
      });
      var isLight = resolveLight(S.theme || "dark");
      chrome.storage.local.set({
        spDock: {
          items: items, light: isLight,
          enabled: S.globalDock !== false,
          limit: Math.max(4, Math.min(12, parseInt(S.globalDockCount, 10) || 8)),
          handle: S.dockHandle !== false
        }
      });
    } catch (e) {}
  }

  function dedupeShortcuts(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (s) {
      if (!s || !s.url) return;
      var k = siteKey(s.url);
      var prev = seen[k];
      if (prev) {
        if (!prev.icon && s.icon) { prev.icon = s.icon; }
        if (!prev.custom && s.custom) prev.custom = true;
        if (!prev.norm && s.norm) prev.norm = true;
        if (!prev.name && s.name) prev.name = s.name;
        return;
      }
      seen[k] = s; out.push(s);
    });
    return out;
  }

  function dedupeLinks(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (m) {
      if (!m || !m.url) return;
      var k = canonUrl(m.url);
      if (seen[k]) return;
      seen[k] = 1; out.push(m);
    });
    return out;
  }

  function save() {
    try {
      S.shortcuts = dedupeShortcuts(S.shortcuts);
      localStorage.setItem(KEY, JSON.stringify(S, function (k, v) {
        if (k.charAt(0) === "_") return undefined;
        return v;
      }));
      try { syncGlobalDock(); } catch (e0) {}
      /* @full-only-start */
      if (!window.SP_FEATURES || window.SP_FEATURES.downloader !== false) {
        try {
          if (window.chrome && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({
              spDownloader: {
                enabled: !!S.dlEnabled,
                type: S.dlType || "aria2",
                endpoint: S.dlEndpoint || "http://127.0.0.1:6800/jsonrpc",
                token: S.dlToken || "",
                threads: Math.max(1, Math.min(64, parseInt(S.dlThreads, 10) || 8)),
                dir: (S.dlDir || "").trim(),
                notify: S.dlNotify || "done"
              }
            });
          }
        } catch (e1) {}
      }
      /* @full-only-end */
    } catch (e) { try { toast("保存失败：内容太大，请换小一点的图片，或改用 bg.jpg 放文件夹"); } catch (e2) { alert("保存失败"); } }
  }

  function toast(t) {
    var el = document.getElementById("pill");
    el.textContent = t;
    el.classList.add("on");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("on"); }, 5000);
  }

  function siteKey(u) {
    try {
      var x = new URL(u);
      var h = x.hostname.toLowerCase().replace(/^(www|m|mobile|wap)\./, "");
      var p = (x.port && x.port !== "80" && x.port !== "443") ? ":" + x.port : "";
      return h + p;
    } catch (e) { return String(u || "").toLowerCase(); }
  }

  function canonUrl(u) {
    try {
      var x = new URL(u);
      var h = x.hostname.toLowerCase().replace(/^(www|m|mobile|wap)\./, "");
      var port = (x.port && x.port !== "80" && x.port !== "443") ? ":" + x.port : "";
      var path = x.pathname.replace(/\/+$/, "") || "/";
      var drop = /^(utm_.*|spm|from|share_source|share_medium|fbclid|gclid|ref)$/i;
      var qs = [];
      x.searchParams.forEach(function (v, k) { if (!drop.test(k)) qs.push(k + "=" + v); });
      qs.sort();
      return h + port + path + (qs.length ? "?" + qs.join("&") : "");
    } catch (e) { return String(u || "").toLowerCase(); }
  }

  S = load();
  window.SPCore = {
    KEY: KEY,
    DEF: DEF,
    get S() { return S; },
    load: load,
    save: save,
    toast: toast,
    syncGlobalDock: syncGlobalDock,
    siteKey: siteKey,
    canonUrl: canonUrl,
    autoLight: autoLight,
    resolveLight: resolveLight
  };
})();
