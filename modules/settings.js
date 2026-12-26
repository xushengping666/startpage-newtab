/*
 * 设置面板模块。
 *
 * 职责：
 * - 构建设置面板的所有行、开关、按钮（buildPanel）；
 * - 设置卡片分组（groupSettingsCards）；
 * - 页面导航与切换动画（bindPanelNav）；
 * - 下载配置恢复、下载类型同步（restoreDlConfig / applyDlType）。
 *
 * 依赖 ctx：S、$、SP、persist、syncers、preview、onChange、applyLayout、
 *   applyOverflow、mkRow、modSlideshow、modBookmarks。
 * 对外：init(ctx) -> { build(), bindNav(), restoreDl() }。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  function parseLinks(text) {
    return String(text || "").split("\n").map(function (line) {
      line = line.trim();
      if (!line) return null;
      var name = "", url = "";
      if (line.indexOf("|") >= 0) {
        var p = line.split("|");
        name = p[0].trim(); url = p.slice(1).join("|").trim();
      } else { url = line; }
      if (!/^https?:\/\//i.test(url)) url = "https://" + url;
      if (!name) { try { name = new URL(url).hostname.replace(/^www\./, ""); } catch (e2) { name = url; } }
      return { name: name, url: url };
    }).filter(Boolean);
  }

  var settingsS = null;
  var settingsCardsBuilt = false;
  M.settings = {
    init: function (ctx) {
      var S = ctx.S, $ = ctx.$, SP = ctx.SP, persist = ctx.persist, syncers = ctx.syncers;
      settingsS = S;
      var preview = ctx.preview, onChange = ctx.onChange;
      var applyLayout = ctx.applyLayout, applyOverflow = ctx.applyOverflow;
      var mkRow = ctx.mkRow;
      var modSlideshow = ctx.modSlideshow, modBookmarks = ctx.modBookmarks;
      /* applyDlType 定义在 buildPanel 内部（依赖面板 DOM 行），由它构建时回填给 API */
      var applyDlTypeRef = null;

      /* ===== 设置控件工厂（只服务设置面板，依赖由组合根注入） ===== */
      function mkToggle(key, text) {
        var b = document.createElement("button");
        b.textContent = text;
        var sync = function () { b.classList.toggle("on", !!S[key]); };
        b.onclick = function () { S[key] = !S[key]; persist(); sync(); onChange(key); };
        sync(); syncers.push(sync);
        return b;
      }
      function mkRange(key, min, max, suffix, w) {
        var wrap = document.createElement("span");
        wrap.style.cssText = "display:inline-flex;align-items:center;gap:8px;flex:1;max-width:300px";
        var r = document.createElement("input");
        r.type = "range"; r.min = min; r.max = max; r.step = 1; r.value = S[key];
        r.style.cssText = "flex:1;accent-color:#2f6fed;cursor:pointer;max-width:" + (w || 200) + "px";
        var v = document.createElement("span");
        v.style.cssText = "font-size:12.5px;color:#8d96a5;width:52px;text-align:right";
        var sync = function () { r.value = S[key]; v.textContent = S[key] + suffix; };
        function previewRange() {
          var next = parseInt(r.value, 10);
          if (S[key] === next) return;
          S[key] = next;
          v.textContent = next + suffix;
          preview(key);
        }
        r.addEventListener("input", previewRange);
        r.addEventListener("change", function () {
          previewRange();
          persist();
          onChange(key);
        });
        sync(); syncers.push(sync);
        wrap.appendChild(r); wrap.appendChild(v);
        return wrap;
      }
      function mkChoice(key, opts, beforeSave) {
        var wrap = document.createElement("span");
        wrap.style.cssText = "display:inline-flex;flex-wrap:wrap;gap:6px";
        var btns = [];
        opts.forEach(function (o) {
          var b = document.createElement("button");
          b.textContent = o[1];
          b.onclick = function () {
            if (S[key] === o[0]) return;
            S[key] = o[0];
            if (beforeSave) beforeSave(o[0]);
            persist();
            sync();
            if (key === "glassMode") syncGlassRows();
            onChange(key);
          };
          btns.push(b);
          wrap.appendChild(b);
        });
        var sync = function () { btns.forEach(function (x, i) { x.classList.toggle("on", opts[i][0] === S[key]); }); };
        sync(); syncers.push(sync);
        return wrap;
      }
      function mkColor(key, label) {
        var wrap = document.createElement("span");
        wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px";
        var inp = document.createElement("input");
        inp.type = "color"; inp.value = S[key] || "#ffffff";
        inp.title = label;
        inp.style.cssText = "width:38px;height:26px;padding:0;border:1px solid #3c4655;border-radius:7px;background:none;cursor:pointer";
        var auto = document.createElement("button");
        auto.textContent = "自动";
        var sync = function () {
          if (S[key]) inp.value = S[key];
          auto.classList.toggle("on", !S[key]);
        };
        // 拖动取色器只预览，确认时再写配置和跨页存储。
        function previewColor() {
          S[key] = inp.value;
          preview(key);
        }
        inp.addEventListener("input", previewColor);
        inp.addEventListener("change", function () {
          if (S[key] !== inp.value) previewColor();
          persist();
          sync();
        });
        auto.onclick = function () { S[key] = ""; preview(key); persist(); sync(); };
        sync(); syncers.push(sync);
        wrap.appendChild(inp); wrap.appendChild(auto);
        return wrap;
      }
  /* 简单设置行的数据定义：新增同类项只需在对应页面数组里加一条 */
  var ROW_SCHEMA = {
    "ex-bg": [
      { label: "壁纸遮罩", controls: [{ t: "range", key: "overlay", min: 0, max: 80, suffix: "%" }] },
      { label: "壁纸模糊", controls: [{ t: "range", key: "bgBlur", min: 0, max: 24, suffix: "px" }] },
      { label: "WE 渲染质量", feat: "we", controls: [{ t: "choice", key: "weQuality", opts: [["high", "高"], ["medium", "中"], ["low", "低"]] }] }
    ],
    "ex-search": [
      { label: "搜索框样式", controls: [{ t: "choice", key: "searchStyle", opts: [["glass", "玻璃（同 Dock）"], ["outline", "描边"]] }] },
      { label: "描边粗细", controls: [{ t: "range", key: "searchBorder", min: 1, max: 6, suffix: "px", w: 160 }] },
      { label: "搜索框字重", controls: [{ t: "choice", key: "searchWeight", opts: [[300, "细"], [400, "常规"], [600, "较粗"], [700, "粗"]] }] },
      { label: "剪贴板历史", feat: "clipboard", controls: [{ t: "toggle", key: "clipHistory", text: "记录（类似 Win+V）" }] },
      { label: "垂直位置", controls: [{ t: "choice", key: "searchPos", opts: [["top", "顶部"], ["center", "页面居中"]] }] },
      { label: "每日一言", controls: [{ t: "choice", key: "quoteSource", opts: [["auto", "多源精选"], ["jinrishici", "今日诗词"], ["hitokoto_lit", "文学哲思"], ["hitokoto_film", "经典影视"], ["shanbay", "双语金句"], ["local", "典藏本地"]] }] }
    ],
    "ex-look": [
      { label: "玻璃强度", blurOnly: true, controls: [{ t: "range", key: "glass", min: 0, max: 40, suffix: "px" }] },
      { label: "玻璃渲染", controls: [{ t: "choice", key: "glassMode", opts: [["blur", "实时模糊"], ["flat", "半透明（省电）"]] }] },
      { label: "玻璃饱和度", blurOnly: true, controls: [{ t: "range", key: "glassSat", min: 100, max: 220, suffix: "%" }] },
      { label: "玻璃亮度", blurOnly: true, controls: [{ t: "range", key: "glassBright", min: 60, max: 140, suffix: "%" }] },
      { label: "玻璃描边", blurOnly: true, controls: [{ t: "range", key: "glassBorder", min: 0, max: 60, suffix: "%" }] },
      { label: "玻璃填充", blurOnly: true, controls: [{ t: "range", key: "glassFill", min: 0, max: 40, suffix: "%" }] },
      { label: "玻璃字体颜色", blurOnly: true, controls: [{ t: "color", key: "frostTextInk", text: "实时毛玻璃字体颜色" }] },
      { label: "玻璃图标颜色", blurOnly: true, controls: [{ t: "color", key: "frostIconInk", text: "实时毛玻璃图标颜色" }] }
    ],
    "ex-look-monet": [
      { label: "莫奈取色", controls: [{ t: "toggle", key: "monet", text: "跟随壁纸取色" }] },
      { label: "莫奈风格", controls: [{ t: "choice", key: "monetVariant", opts: [["tonal", "标准 TonalSpot"], ["vibrant", "鲜艳 Vibrant"]] }] }
    ],
    "ex-widget": [
      { label: "时钟", controls: [{ t: "toggle", key: "showSeconds", text: "显示秒数" }, { t: "toggle", key: "blinkColon", text: "冒号呼吸" }, { t: "toggle", key: "showLunar", text: "农历" }] },
      { label: "便签", controls: [{ t: "toggle", key: "showNotes", text: "显示便签" }] }
    ],
    "ex-dock": [
      { label: "样式一图标大小", controls: [{ t: "range", key: "dockSize", min: 32, max: 80, suffix: "px", w: 180 }] },
      { label: "样式二图标大小", controls: [{ t: "range", key: "dockSize2", min: 32, max: 80, suffix: "px", w: 180 }] },
      { label: "样式三图标大小", controls: [{ t: "range", key: "dockSize3", min: 32, max: 80, suffix: "px", w: 180 }] }
    ],
    "ex-dock-global": [
      { label: "全局 Dock", feat: "globalDock", controls: [{ t: "toggle", key: "globalDock", text: "在任意网页启用" }, { t: "range", key: "globalDockCount", min: 4, max: 12, suffix: " 个", w: 150 }, { t: "toggle", key: "dockHandle", text: "底部把手" }] }
    ],
    "ex-dock-behavior": [
      { label: "Dock 行为", controls: [{ t: "toggle", key: "ctxMenu", text: "右键菜单" }, { t: "toggle", key: "intro", text: "入场动画" }] }
    ],
    "ex-input": [
      { label: "输入", controls: [{ t: "toggle", key: "prefix", text: "搜索前缀 !b !g" }, { t: "toggle", key: "hotkeys", text: "快捷键" }] },
      { label: "性能", controls: [{ t: "toggle", key: "memSave", text: "后台释放视频内存" }] }
    ]
  };
  function controlEl(c) {
    if (!c) return null;
    if (c.t === "range") return mkRange(c.key, c.min, c.max, c.suffix, c.w);
    if (c.t === "choice") return mkChoice(c.key, c.opts);
    if (c.t === "toggle") return mkToggle(c.key, c.text);
    if (c.t === "color") return mkColor(c.key, c.text);
    return null;
  }

  var panelMain = $("pnlMain"), mask = $("mask");
  var refreshDownload = null;
  var glassRows = [];
  function syncGlassRows() {
    var display = S.glassMode === "blur" ? "" : "none";
    glassRows.forEach(function (row) { row.style.display = display; });
  }

  var panelBuilt = false;
  function buildPanel() {
    if (panelBuilt) return;
    panelBuilt = true;
    var box = document.getElementById("extras");
    if (box && box.__built) return;
    if (box) box.__built = true;
    var add = function (id, el) {
      var host = document.getElementById(id);
      if (!host) { try { console.warn("[settings] missing host", id); } catch (e) {} return; }
      if (el) host.appendChild(el);
    };
    var btn = function (text, fn) {
      var b = document.createElement("button"); b.textContent = text; b.onclick = fn; return b;
    };
    var FEAT = window.SP_FEATURES || {};
    var renderRows = function (hostId, specs) {
      (specs || []).forEach(function (spec) {
        if (spec.feat && FEAT[spec.feat] === false) return;
        var kids = (spec.controls || []).map(controlEl).filter(Boolean);
        var row = mkRow.apply(null, [spec.label].concat(kids));
        if (spec.blurOnly) glassRows.push(row);
        add(hostId, row);
      });
    };

    /* ---- 背景与壁纸 ---- */
    renderBgPage();

    /* ---- 搜索 ---- */
    renderSearchPage();

    /* ---- 外观 ---- */
    renderLookPage();

    /* ---- 组件 ---- */
    renderWidgetPage();

    /* ---- Dock 与菜单 ---- */
    renderDockPage();

    /* ---- 交互 ---- */
    renderInputPage();

    /* ---- 下载接管 ---- */
    if (FEAT.downloader !== false) renderDownloadPage();

/* ---- 数据 ---- */
    renderDataPage();

    try { groupSettingsCards(); } catch (e) {}

    function renderBgPage() {
    renderRows("ex-bg", ROW_SCHEMA["ex-bg"]);
    add("ex-bg", mkRow("轮播",
      mkToggle("slideshow", "启用轮播"), mkRange("slideSec", 10, 300, "s"),
      btn("添加图片", function () { $("slideFile").click(); }),
      btn("清空", function () { if (modSlideshow) modSlideshow.clear(); }),
      (function () {
        var i = document.createElement("input");
        i.type = "file"; i.accept = "image/*"; i.multiple = true; i.id = "slideFile"; i.style.display = "none";
        i.addEventListener("change", function () {
          Array.prototype.forEach.call(i.files, function (f) { modSlideshow && modSlideshow.addFile(f); });
          i.value = "";
        });
        return i;
      })()
    ));
    }

    function renderSearchPage() {
    renderRows("ex-search", ROW_SCHEMA["ex-search"]);
    }

    function renderLookPage() {
    renderRows("ex-look", ROW_SCHEMA["ex-look"]);
    renderRows("ex-look", ROW_SCHEMA["ex-look-monet"]);
    syncGlassRows();
    syncers.push(syncGlassRows);
    }

    function renderWidgetPage() {
    add("ex-widget", mkRow("天气", mkToggle("showWeather", "显示天气"),
      mkColor("fgWeather", "天气颜色"),
      (function () {
        var inp = document.createElement("input");
        inp.type = "text"; inp.placeholder = "城市，如 上海";
        inp.value = S.city || "";
        inp.className = "txt";
        inp.style.width = "130px";
        inp.addEventListener("change", function () { S.city = inp.value.trim(); persist(); onChange("city"); });
        return inp;
      })()
    ));
    renderRows("ex-widget", ROW_SCHEMA["ex-widget"]);
    }

    function renderDockPage() {
    renderRows("ex-dock", ROW_SCHEMA["ex-dock"]);
    add("ex-dock", mkRow("图标上限", mkRange("dockLimit", 4, 24, " 个"),
      btn("全部显示", function () { S.dockLimit = 24; persist(); syncers.forEach(function (f) { try { f(); } catch (e) {} }); applyOverflow(); })));
    add("ex-dock", mkRow("首位菜单", mkToggle("dockMenu", "显示菜单按钮"),
      btn("编辑链接", function () {
        var ta = document.getElementById("menuLinksBox");
        if (ta) { ta.style.display = ta.style.display === "none" ? "block" : "none"; if (ta.style.display === "block") ta.focus(); }
      })));
    (function () {
      var wrap = document.createElement("div");
      wrap.className = "row";
      wrap.style.cssText = "align-items:stretch;flex-direction:column;gap:8px";
      var tip = document.createElement("div");
      tip.style.cssText = "font-size:12px;color:#8d96a5;line-height:1.6";
      tip.innerHTML = "每行一个链接，格式：<b>名称|网址</b>（省略名称就用域名）";
      var ta = document.createElement("textarea");
      ta.id = "menuLinksBox";
      ta.className = "txt";
      ta.style.cssText = "display:none;width:100%;height:110px;resize:vertical;font-family:Consolas,monospace";
      ta.value = (S.menuLinks || []).map(function (l) { return l.name + "|" + l.url; }).join(String.fromCharCode(10));
      ta.addEventListener("change", function () {
        S.menuLinks = parseLinks(ta.value);
        persist(); applyOverflow();
        SP.toast("菜单已更新（" + S.menuLinks.length + " 项）");
      });
      wrap.appendChild(tip); wrap.appendChild(ta);
      add("ex-dock", wrap);
    })();
    renderRows("ex-dock", ROW_SCHEMA["ex-dock-global"]);
    if (FEAT.globalDock !== false) {
      add("ex-dock", mkRow("快捷键",
        (function () {
          var b = document.createElement("button");
          b.textContent = "修改 Alt+J";
          b.onclick = function () { window.open("edge://extensions/shortcuts", "_blank"); };
          return b;
        })()
      ));
    }
    renderRows("ex-dock", ROW_SCHEMA["ex-dock-behavior"]);
    }

    function renderInputPage() {
    add("ex-input", mkRow("布局",
      mkToggle("freeLayout", "自由拖动组件"),
      btn("重置位置", function () { S.layout = {}; persist(); applyLayout(); SP.toast("位置已重置"); })
    ));
    renderRows("ex-input", ROW_SCHEMA["ex-input"]);
    }

    function renderDownloadPage() {
  /* @full-only-start */
  function sendBg(msg, cb) {
    try {
      chrome.runtime.sendMessage(msg, function (res) {
        var err = chrome.runtime.lastError;
        if (err) {
          var m = err.message || "";
          if (m.indexOf("Receiving end does not exist") >= 0 || m.indexOf("context invalidated") >= 0 || m.indexOf("Extension context") >= 0) {
            SP.toast("页面是更新前的旧版本：按 Ctrl+R 刷新后再试");
            return;
          }
          SP.toast("后台无响应：" + m);
          return;
        }
        cb(res);
      });
    } catch (e) {
      SP.toast("页面需刷新（Ctrl+R）后才能调用后台");
    }
  }

  (function autoUpdate() {
    try {
      var cur = (document.querySelector(".pnl-foot").textContent.match(/build (\d+)/) || [])[1] || "";
      var last = localStorage.getItem("spBuildReloaded") || "";
      if (cur && cur !== last) {
        localStorage.setItem("spBuildReloaded", cur);
        setTimeout(function () {
          try { chrome.runtime.reload(); } catch (e) {}
        }, 800);
      }
    } catch (e) {}
  })();

  (function ensureHost() {
    var tries = 0;
    function ping() {
      tries++;
      try {
        chrome.runtime.sendMessage({ type: "sp-ensure-host" }, function () { void chrome.runtime.lastError; });
      } catch (e) {}
    }
    ping();
    var t = setInterval(function () { if (tries >= 3) { clearInterval(t); return; } ping(); }, 15000);
  })();

  (function ctxWatch() {
    var warned = false;
    setInterval(function () {
      var ok = false;
      try { ok = !!(chrome && chrome.runtime && chrome.runtime.id); } catch (e) {}
      if (!ok && !warned) {
        warned = true;
        SP.toast("扩展已更新：请按 Ctrl+R 刷新页面");
      }
    }, 15000);
  })();

  var dlBox = document.getElementById("ex-dl");
  function dlRow() {
    var r = mkRow.apply(null, arguments);
    if (dlBox) dlBox.appendChild(r);
    return r;
  }
  function dlTitle(text) {
    var d = document.createElement("div");
    d.className = "row";
    d.style.cssText = "padding:14px 0 4px;font-size:12px;letter-spacing:1px;color:#8d96a5";
    d.textContent = text;
    if (dlBox) dlBox.appendChild(d);
    return d;
  }

  var endpointInput;
  var endpoints = { pcl: "http://127.0.0.1:6806", aria2: "http://127.0.0.1:6800/jsonrpc", qb: "http://127.0.0.1:8080" };
  dlRow("接管下载",
    mkToggle("dlEnabled", "拦截浏览器下载"),
    mkChoice("dlType", [["pcl", "SPBridge"], ["aria2", "aria2"], ["qb", "qBittorrent"]], function (type) {
      S.dlEndpoint = endpoints[type];
      endpointInput.value = S.dlEndpoint;
      applyDlType();
    })
  );

  var statusText;
  var dlStatusRow = dlRow("当前状态",
    (function () {
      var s = document.createElement("span");
      statusText = s;
      s.id = "dlStatus";
      s.style.cssText = "font-size:12.5px;color:#e0a04a";
      s.textContent = "检测中…";
      return s;
    })()
  );

  function refreshDlStatus() {
    var el = statusText;
    if (!el) return;
    fetch("http://127.0.0.1:6806/ping", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var on = !!S.dlEnabled;
        el.style.color = on ? "#3ecf8e" : "#e0a04a";
        el.textContent = j.threads + " 线程 · " + (on ? "接管已开启" : "接管未开启");
      })
      .catch(function () {
        el.style.color = "#e06c6c";
        el.textContent = "下载器未运行（双击 tools\\安装下载器.bat 后重启 Edge）";
      });
  }
  if (dlStatusRow) { dlStatusRow.style.cursor = "pointer"; dlStatusRow.title = "点击刷新"; dlStatusRow.addEventListener("click", refreshDlStatus); }
  function isPanelOpen() {
    return !!(mask && mask.classList.contains("on") && !mask.classList.contains("closing"));
  }
  refreshDownload = refreshDlStatus;
  // 后台状态仅在下载页可见时轮询，切回此页立即刷新。
  function refreshVisibleDownload() {
    if (!document.hidden && isPanelOpen() && mask.querySelector('#pnlNav a.on[data-t="s-dl"]')) refreshDlStatus();
  }
  window.addEventListener("sp:panel-open", refreshVisibleDownload);
  setInterval(function () { if (S.dlEnabled) refreshVisibleDownload(); }, 5000);

  var dlPcl = [];

  dlPcl.push(dlRow("线程数", mkRange("dlThreads", 1, 64, " 线程", 170),
    (function () {
      var s = document.createElement("span");
      s.style.cssText = "font-size:12px;color:#8d96a5";
      s.textContent = "1 = 单线程；分片数与并发按服务器实测自适应";
      return s;
    })()
  ));

  dlPcl.push(dlRow("保存目录", (function () {
    var inp = document.createElement("input");
    inp.type = "text"; inp.className = "txt"; inp.style.width = "250px";
    inp.value = S.dlDir || "";
    inp.placeholder = "留空 = 下载\\StartPage下载";
    inp.addEventListener("change", function () {
      S.dlDir = inp.value.trim(); persist();
      SP.toast(S.dlDir ? ("保存到：" + S.dlDir) : "已恢复默认目录");
    });
    return inp;
  })()));

  dlPcl.push(dlRow("下载通知",
    mkChoice("dlNotify", [["done", "仅完成"], ["steps", "每 25%"], ["steps10", "每 10%"]])
  ));

  dlPcl.push(dlRow("操作",
    (function () {
      var b = document.createElement("button");
      b.textContent = "检查状态";
      b.onclick = function () { refreshDlStatus(); SP.toast("已刷新状态"); };
      return b;
    })(),
    (function () {
      var b = document.createElement("button");
      b.textContent = "强制启动";
      b.onclick = function () {
        SP.toast("正在尝试启动…");
        try {
          chrome.runtime.sendMessage({ type: "sp-force-start" }, function (res) {
            var err = chrome.runtime.lastError;
            if (err) { SP.toast(err.message.indexOf("Receiving end") >= 0 ? "页面是旧版本，按 Ctrl+R" : ("后台无响应：" + err.message)); return; }
            if (res && res.ok) {
              S.dlEnabled = true; S.dlType = "pcl"; persist();
              try { var tg = document.querySelector('[data-k="dlEnabled"]'); if (tg) tg.classList.add("on"); } catch (e) {}
              refreshDlStatus();
              SP.toast("已启动 · " + (res.info || "") + " · 接管已开启");
            } else {
              SP.toast("启动失败：" + ((res && res.err) || "未知"));
            }
          });
        } catch (e) { SP.toast("页面需刷新（Ctrl+R）后再试"); }
      };
      return b;
    })(),
    (function () {
      var b = document.createElement("button");
      b.textContent = "打开目录";
      b.onclick = function () {
        try { chrome.runtime.sendMessage({ type: "sp-open-dl-folder" }, function () { void chrome.runtime.lastError; }); } catch (e) {}
        SP.toast("正在打开下载目录…");
      };
      return b;
    })()
  ));

  var dlExt = [];
  dlExt.push(dlTitle("外部下载器"));
  dlExt.push(dlRow("接口地址", (function () {
    var inp = document.createElement("input");
    inp.type = "text"; inp.className = "txt"; inp.style.width = "250px";
    endpointInput = inp;
    inp.value = S.dlEndpoint || endpoints.aria2;
    inp.addEventListener("change", function () { S.dlEndpoint = inp.value.trim(); persist(); });
    return inp;
  })()));
  dlExt.push(dlRow("密钥 / Token", (function () {
    var inp = document.createElement("input");
    inp.type = "text"; inp.className = "txt"; inp.style.width = "170px";
    inp.value = S.dlToken || "";
    inp.placeholder = "可留空";
    inp.addEventListener("change", function () { S.dlToken = inp.value.trim(); persist(); });
    return inp;
  })()));

  function applyDlType() {
    var isPcl = (S.dlType || "pcl") === "pcl";
    dlPcl.forEach(function (el) { if (el) el.style.display = isPcl ? "" : "none"; });
    dlExt.forEach(function (el) { if (el) el.style.display = isPcl ? "none" : ""; });
  }
  applyDlTypeRef = applyDlType;
  applyDlType();
  syncers.push(applyDlType);

  // 教程
  (function () {
    var wrap = document.createElement("div");
    wrap.className = "row";
    wrap.style.cssText = "align-items:stretch;flex-direction:column;gap:5px;margin-top:16px;padding-top:12px;border-top:1px solid rgba(255,255,255,.07)";
    var h = document.createElement("div");
    h.style.cssText = "font-size:12px;letter-spacing:1px;color:#8d96a5";
    h.textContent = "使用说明";
    var body = document.createElement("div");
    body.style.cssText = "font-size:12.5px;line-height:1.8;color:#b9c3d2";
    body.innerHTML = [
      "① 双击扩展目录里 <b>tools\\安装下载器.bat</b>（一次即可）",
      "② 完全退出 Edge 后重新打开",
      "③ 上面「当前状态」显示线程数即为成功",
      "④ 打开「拦截浏览器下载」后，下载自动走多线程"
    ].join("<br>");
    wrap.appendChild(h); wrap.appendChild(body);
    if (dlBox) dlBox.appendChild(wrap);
  })();
  /* @full-only-end */
    }

    function renderDataPage() {
    add("ex-data", mkRow("书签", btn("从书签栏导入", function () { modBookmarks && modBookmarks.importFromBar(); })));
    }
  }

  function groupSettingsCards() {
    if (settingsCardsBuilt) return;
    settingsCardsBuilt = true;
    var main = panelMain;
    if (!main) return;
    function makeCard(rows) {
      if (!rows.length || rows.length < 2) return;
      var card = document.createElement("div");
      card.className = "settings-card";
      rows[0].parentNode.insertBefore(card, rows[0]);
      rows.forEach(function (row) { card.appendChild(row); });
    }
    function wrapHost(id) {
      var host = document.getElementById(id);
      if (!host) return;
      var rows = Array.prototype.filter.call(host.children, function (el) { return el.classList && el.classList.contains("row"); });
      makeCard(rows);
    }
    ["ex-bg", "ex-search", "ex-look", "ex-widget", "ex-dock", "ex-input", "ex-keys", "ex-snap", "ex-script", "ex-dl", "ex-data"].forEach(wrapHost);
    function wrapLabels(labels) {
      var rows = Array.prototype.filter.call(main.children, function (el) {
        if (!el.classList || !el.classList.contains("row")) return false;
        var lab = el.querySelector(".lab");
        return lab && labels.indexOf(lab.textContent.trim()) >= 0;
      });
      makeCard(rows);
    }
    wrapLabels(["主题", "页面样式"]);
    wrapLabels(["时钟格式", "字体", "字重", "时间颜色"]);
    /* 背景页顶部与外观页一致：完整版合入模式 + WE 壁纸，商店版合入模式 + 来源 */
    if (window.SP_FEATURES && window.SP_FEATURES.we === false) wrapLabels(["模式", "来源"]);
    else wrapLabels(["模式", "WE 壁纸"]);
  }

  function bindPanelNav() {
    var nav = document.getElementById("pnlNav");
    var main = panelMain;
    if (!nav || !main || nav.__on) return;
    nav.__on = true;
    var closeBtn = document.getElementById("pnlClose");
    if (closeBtn) closeBtn.style.display = "";

    // 按 .grp 切分内容区
    var groups = [];
    var cur = null;
    [].slice.call(main.children).forEach(function (el) {
      if (el.id === "pnlClose") return;
      if (el.classList && el.classList.contains("grp")) {
        cur = { id: el.id, els: [el] };
        groups.push(cur);
      } else if (cur) {
        cur.els.push(el);
      } else {
        if (!groups.length) { groups.push({ id: "", els: [] }); cur = groups[0]; }
        groups[0].els.push(el);
      }
    });

    var links = Array.from(nav.querySelectorAll("a[data-t]"));
    var switchTimer = null, enterTimer = null, revision = 0;
    function show(id) {
      var current = ++revision;
      if (id === "s-dl" && refreshDownload) refreshDownload();
      clearTimeout(enterTimer);
      var animate = !!(mask && mask.classList.contains("on") && !mask.classList.contains("closing"));
      function applyNow() {
        groups.forEach(function (g) {
          g.els.forEach(function (el) { el.style.display = (g.id === id) ? "" : "none"; });
        });
        // [S1/S2/S3] WE 属性面板只属于「背景与壁纸」，不能出现在组件等其它页
        var wp = document.getElementById("weProps");
        var wf = document.getElementById("weFrameBar");
        if (id !== "s-bg") {
          if (wp) wp.style.display = "none";
          if (wf) wf.style.display = "none";
        } else if (wp && wp.childElementCount) {
          wp.style.display = "";
        }
        main.scrollTop = 0;
      }
      links.forEach(function (a) {
        a.classList.toggle("on", a.getAttribute("data-t") === id);
      });
      if (!animate) {
        if (switchTimer) clearTimeout(switchTimer);
        main.classList.remove("pnl-switching", "pnl-enter");
        applyNow();
        return;
      }
      if (switchTimer) clearTimeout(switchTimer);
      main.classList.remove("pnl-enter");
      main.classList.add("pnl-switching");
      switchTimer = setTimeout(function () {
        applyNow();
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (current !== revision) return;
            main.classList.remove("pnl-switching");
            main.classList.add("pnl-enter");
            enterTimer = setTimeout(function () { main.classList.remove("pnl-enter"); }, 420);
          });
        });
      }, 150);
    }

    nav.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[data-t]") : null;
      if (!a) return;
      e.preventDefault();
      show(a.getAttribute("data-t"));
    });

    // 侧栏搜索过滤：同时检索导航标题与各分组正文（含底部版本说明：版本/纯净版/完整版）
    var box = document.getElementById("pnlFilter");
    if (box && !box.__on) {
      box.__on = true;
      var groupById = {};
      groups.forEach(function (g) { if (g.id) groupById[g.id] = g; });
      function linkMatches(a, q) {
        if (!q) return true;
        var id = a.getAttribute("data-t");
        var text = (a.textContent || "");
        var g = groupById[id];
        if (g && g.els) {
          g.els.forEach(function (el) { text += " " + (el.textContent || ""); });
        }
        if (id === "s-data") text += " 版本 纯净版 完整版 版本说明";
        return text.toLowerCase().indexOf(q) >= 0;
      }
      box.addEventListener("input", function () {
        var q = (box.value || "").trim().toLowerCase();
        var firstVisible = null;
        var activeHidden = false;
        links.forEach(function (a) {
          var ok = linkMatches(a, q);
          a.style.display = ok ? "" : "none";
          if (ok && !firstVisible) firstVisible = a;
          if (!ok && a.classList.contains("on")) activeHidden = true;
        });
        if (q && firstVisible && (activeHidden || (firstVisible.getAttribute("data-t") === "s-data" && /版本|纯净版|完整版/.test(q)))) {
          var targetId = firstVisible.getAttribute("data-t");
          if (!firstVisible.classList.contains("on")) show(targetId);
          if (targetId === "s-data" && /版本|纯净版|完整版/.test(q)) {
            setTimeout(function () {
              var note = document.getElementById("editionNote");
              if (note && note.scrollIntoView) note.scrollIntoView({ block: "nearest" });
            }, 180);
          }
        }
      });
    }

    // 右上角关闭
    if (closeBtn && !closeBtn.__on) {
      closeBtn.__on = true;
      closeBtn.addEventListener("click", function () {
        var c = document.getElementById("close");
        if (c) c.click();
      });
    }

    var first = links.find(function (a) { return a.classList.contains("on"); }) || links[0];
    if (first) show(first.getAttribute("data-t"));
  }

  function restoreDlConfig() {
    if (window.SP_FEATURES && window.SP_FEATURES.downloader === false) return;
    try {
      if (!window.chrome || !chrome.storage || !chrome.storage.local) return;
      chrome.storage.local.get("spDownloader", function (r) {
        var d = r && r.spDownloader;
        if (!d) return;
        var S = settingsS;
        if (!S) return;
        if (typeof d.enabled === "boolean") S.dlEnabled = d.enabled;
        if (d.type) S.dlType = d.type;
        if (d.notify) S.dlNotify = d.notify;
        if (d.threads) S.dlThreads = d.threads;
        if (typeof d.dir === "string") S.dlDir = d.dir;
        try {
          var tg = document.querySelector('[data-k="dlEnabled"]');
          if (tg) tg.classList.toggle("on", !!S.dlEnabled);
        } catch (e) {}
        try { window.__spRefreshDl && window.__spRefreshDl(); } catch (e) {}
      });
    } catch (e) {}
  }
      var api = {
        build: buildPanel, bindNav: bindPanelNav, restoreDl: restoreDlConfig,
        applyDlType: function () { if (applyDlTypeRef) applyDlTypeRef(); }
      };
      M.settings.api = api;
      return api;
    }
  };
})();
