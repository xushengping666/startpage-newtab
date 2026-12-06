/*
 * 剪贴板历史模块。
 *
 * 职责：
 * - 点击搜索框右侧按钮打开/关闭 #clipPanel；
 * - 从 chrome.storage 读取 spClipHist 并渲染列表，点击条目粘贴到搜索框；
 * - 窗口聚焦/可见时捕获剪贴板（受 S.clipHistory 控制）；
 * - 搜索框右键粘贴菜单（installPasteMenu）。
 *
 * 依赖 ctx：S、toast。
 * 对外：init(ctx) -> { installPasteMenu(input), setWatch(on), close(), capture(), render() }。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  M.clipboard = {
    init: function (ctx) {
      var S = ctx.S, toast = ctx.toast;
  function fmtClipTime(ts) {
    try {
      var d = new Date(ts || 0), n = new Date();
      var hm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
      if (d.toDateString() === n.toDateString()) return hm;
      return (d.getMonth() + 1) + "/" + d.getDate() + " " + hm;
    } catch (e) { return ""; }
  }
  function closeClipPanel() {
    var p = document.getElementById("clipPanel");
    if (!p || !p.classList.contains("on") || p.classList.contains("closing")) return;
    var blur = document.getElementById("clipBlur");
    if (blur) blur.classList.remove("on");
    p.classList.remove("pop");
    p.classList.add("closing");
    setTimeout(function () {
      p.classList.remove("on", "closing");
    }, 280);
  }
  function insertClipText(t) {
    var q = document.getElementById("q");
    if (!q) return;
    var s = q.selectionStart == null ? q.value.length : q.selectionStart;
    var e2 = q.selectionEnd == null ? q.value.length : q.selectionEnd;
    q.value = q.value.slice(0, s) + t + q.value.slice(e2);
    var pos = s + t.length;
    q.focus();
    try { q.setSelectionRange(pos, pos); } catch (e) {}
    q.dispatchEvent(new Event("input", { bubbles: true }));
    closeClipPanel();
    toast("已粘贴");
  }
  function renderClipPanel() {
    var list = document.getElementById("clipList");
    if (!list) return;
    try {
      chrome.storage.local.get("spClipHist", function (r) {
        var arr = (r && r.spClipHist) || [];
        list.innerHTML = "";
        if (!arr.length) {
          var empty = document.createElement("div");
          empty.className = "cp-empty";
          empty.textContent = "还没有记录。复制文字后会自动出现在这里。";
          list.appendChild(empty);
          return;
        }
        arr.forEach(function (it) {
          var row = document.createElement("div");
          row.className = "cp-item";
          var tx = document.createElement("div"); tx.className = "cp-tx"; tx.textContent = it.t;
          var tm = document.createElement("div"); tm.className = "cp-tm"; tm.textContent = fmtClipTime(it.at);
          row.appendChild(tx); row.appendChild(tm);
          row.onclick = function () { insertClipText(it.t); };
          list.appendChild(row);
        });
      });
    } catch (e) {}
  }
  function openClipPanel() {
    var btn = document.getElementById("clipBtn");
    var p = document.getElementById("clipPanel");
    if (!p || !btn) return;
    var r = btn.getBoundingClientRect();
    // 以图标中心为起点，向页面正中间弹出
    p.style.setProperty("--dx", Math.round(r.left + r.width / 2 - window.innerWidth / 2) + "px");
    p.style.setProperty("--dy", Math.round(r.top + r.height / 2 - (window.innerHeight / 2 - 44)) + "px");
    var blur = document.getElementById("clipBlur");
    if (blur) blur.classList.add("on");
    p.classList.remove("pop", "closing");
    void p.offsetWidth;
    p.classList.add("on", "pop");
    setTimeout(function () { p.classList.remove("pop"); }, 420);
    renderClipPanel();
  }
  function captureClip() {
    try {
      if (S && S.clipHistory === false) return;
      if (!document.hasFocus()) return;
      if (!navigator.clipboard || !navigator.clipboard.readText) return;
      navigator.clipboard.readText().then(function (t) {
        t = String(t || "");
        if (!t.trim()) return;
        try { chrome.runtime.sendMessage({ type: "sp-clip-item", text: t }); } catch (e) {}
      }, function () {});
    } catch (e) {}
  }
  function setClipWatch(on) {
    try { chrome.storage.local.set({ spClipEnabled: !!on }); } catch (e) {}
    if (on) setTimeout(captureClip, 400);
  }

  function installPasteMenu(input) {
    if (!input) return;
    input.addEventListener("contextmenu", function (ev) {
      ev.preventDefault();
      var read = null;
      try { read = navigator.clipboard && navigator.clipboard.readText(); } catch (e) {}
      if (!read) { toast("无法读取剪贴板，请检查浏览器权限"); return; }
      read.then(function (txt) {
        txt = String(txt || "");
        if (!txt) { toast("剪贴板是空的"); return; }
        var s = input.selectionStart == null ? input.value.length : input.selectionStart;
        var e = input.selectionEnd == null ? input.value.length : input.selectionEnd;
        var v = input.value;
        input.value = v.slice(0, s) + txt + v.slice(e);
        var pos = s + txt.length;
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch (err) {}
        input.dispatchEvent(new Event("input", { bubbles: true }));
        toast("已粘贴");
      }, function () { toast("无法读取剪贴板，请检查浏览器权限"); });
    });
  }

      function bindUI() {
    try {
      var cbl = document.getElementById("clipBlur");
      var cp = document.getElementById("clipPanel");
      if (cbl && cbl.parentNode !== document.body) document.body.appendChild(cbl);
      if (cp && cp.parentNode !== document.body) document.body.appendChild(cp);
    } catch (e) {}
    var btn = document.getElementById("clipBtn");
    var panel = document.getElementById("clipPanel");
    var clear = document.getElementById("clipClear");
    if (!btn || !panel) return;
    btn.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (panel.classList.contains("on")) { closeClipPanel(); return; }
      captureClip();
      setTimeout(openClipPanel, 250);
    };
    if (clear) clear.onclick = function (ev) {
      ev.stopPropagation();
      try { chrome.runtime.sendMessage({ type: "sp-clip-clear" }, function () { renderClipPanel(); }); } catch (e) {}
    };
    var clipBlurEl = document.getElementById("clipBlur");
    if (clipBlurEl) clipBlurEl.onclick = function () { closeClipPanel(); };
    document.addEventListener("pointerdown", function (ev) {
      if (!panel.classList.contains("on")) return;
      var path = ev.composedPath ? ev.composedPath() : [];
      if (path.indexOf(panel) >= 0 || path.indexOf(btn) >= 0) return;
      closeClipPanel();
    }, true);
    try {
      chrome.storage.onChanged.addListener(function (ch) {
        if (ch.spClipHist && panel.classList.contains("on")) renderClipPanel();
      });
    } catch (e) {}
    setTimeout(function () { setClipWatch(S.clipHistory !== false); }, 800);
    window.addEventListener("focus", captureClip);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) captureClip(); });
    var qEl2 = document.getElementById("q");
    if (qEl2) qEl2.addEventListener("focus", captureClip);
    setTimeout(captureClip, 1500);
      }
      bindUI();
      return { installPasteMenu: installPasteMenu, setWatch: setClipWatch, close: closeClipPanel, capture: captureClip, render: renderClipPanel };
    }
  };
})();
