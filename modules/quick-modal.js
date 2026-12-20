/*
 * 快捷弹窗与样式二九宫格启动器模块。
 *
 * 职责：
 * - 管理 #qmodal 快捷弹窗（会话快照 / 稍后阅读 / 便签）；
 * - 绑定样式二左上角 #appLaunch 与 #launchPanel 启动器事件。
 *
 * 依赖 ctx：S、save、toast、openPanel、applyMode、openScriptManager、sessPost、updateSessBtn。
 * 对外：init(ctx) -> { closeQuick, openQuick, bindLauncher, debug }
 */
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("quickModal", {
    meta: { label: "快捷弹窗与启动器", description: "会话/稍后阅读/便签弹窗与样式二启动器" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, toast = ctx.toast;
      var openPanel = ctx.openPanel, applyMode = ctx.applyMode;
      var openScriptManager = ctx.openScriptManager;
      var sessPost = ctx.sessPost, updateSessBtn = ctx.updateSessBtn;
  function closeQuick() {
    var m = document.getElementById("qmodal");
    if (m) m.classList.remove("on");
  }
  function openQuick(kind) {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m || !body) return;
    m.classList.add("on");
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    if (kind === "session") {
      title.textContent = "会话快照";
      renderQuickSessions();
    } else if (kind === "read") {
      title.textContent = "稍后阅读";
      renderQuickRead();
    } else {
      title.textContent = "便签";
      var ta = document.createElement("textarea");
      ta.className = "qm-note"; ta.value = S.notes || ""; ta.placeholder = "随手记点什么…";
      var t = null;
      ta.addEventListener("input", function () {
        S.notes = ta.value;
        clearTimeout(t);
        t = setTimeout(function () {
          save();
          var nb = document.getElementById("noteBox");
          if (nb) nb.value = S.notes;
        }, 350);
      });
      body.appendChild(ta);
      setTimeout(function () { ta.focus(); }, 50);
    }
  }
  function renderQuickSessions() {
    var body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!body) return;
    var saveBtn = document.createElement("button");
    saveBtn.textContent = "保存当前会话";
    saveBtn.onclick = function () {
      var def = new Date().toLocaleString("zh-CN", { hour12: false });
      var nm = prompt("快照名称", def);
      if (nm === null) return;
      sessPost("sp-session-save", { name: (nm || "").trim() || def }, function (r) {
        if (!r || !r.ok) { toast("保存失败"); return; }
        toast("已保存会话：" + r.item.total + " 个标签");
        renderQuickSessions(); updateSessBtn();
      });
    };
    if (foot) { foot.innerHTML = ""; foot.appendChild(saveBtn); }
    sessPost("sp-session-list", {}, function (r) {
      var list = (r && r.sessions) || [];
      body.innerHTML = "";
      if (!list.length) {
        var e = document.createElement("div"); e.className = "qm-empty"; e.textContent = "还没有快照";
        body.appendChild(e); return;
      }
      list.forEach(function (s) {
        var row = document.createElement("div"); row.className = "qm-item";
        var n = document.createElement("span"); n.className = "nm"; n.textContent = s.name || "会话";
        var meta = document.createElement("span"); meta.className = "meta"; meta.textContent = (s.total || 0) + " 个";
        var rb = document.createElement("button"); rb.textContent = "恢复"; rb.style.cssText = "flex:none";
        rb.onclick = function () {
          sessPost("sp-session-restore", { id: s.id }, function (res) {
            if (!res || !res.ok) { toast(res && res.error ? res.error : "恢复失败"); return; }
            toast("已恢复 " + (res.restored || 0) + " 个标签"); closeQuick();
          });
        };
        var x = document.createElement("span"); x.className = "x"; x.textContent = "×"; x.title = "删除";
        x.onclick = function () {
          sessPost("sp-session-delete", { id: s.id }, function () { renderQuickSessions(); updateSessBtn(); });
        };
        row.appendChild(n); row.appendChild(meta); row.appendChild(rb); row.appendChild(x);
        body.appendChild(row);
      });
    });
  }
  function renderQuickRead() {
    var body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!body) return;
    if (foot) foot.innerHTML = "";
    sessPost("sp-readlater-list", {}, function (r) {
      var items = (r && r.items) || [];
      body.innerHTML = "";
      if (!items.length) {
        var e = document.createElement("div"); e.className = "qm-empty"; e.textContent = "还没有。任意网页按 Alt + R 加入。";
        body.appendChild(e); return;
      }
      items.forEach(function (it) {
        var row = document.createElement("div"); row.className = "qm-item";
        var n = document.createElement("span"); n.className = "nm"; n.textContent = it.title || it.url; n.title = it.url;
        var x = document.createElement("span"); x.className = "x"; x.textContent = "×";
        x.onclick = function (ev) {
          ev.stopPropagation();
          sessPost("sp-readlater-remove", { id: it.id }, function () { renderQuickRead(); });
        };
        row.onclick = function () { try { window.open(it.url, "_blank", "noopener"); } catch (e) {} };
        row.appendChild(n); row.appendChild(x);
        body.appendChild(row);
      });
    });
  }
  function bindLauncher() {
    var btn = document.getElementById("appLaunch");
    var panel = document.getElementById("launchPanel");
    if (!btn || !panel) return;
    btn.onclick = function (ev) {
      ev.stopPropagation();
      var open = !panel.classList.contains("on");
      if (open) {
        var br = btn.getBoundingClientRect(), pr = panel.getBoundingClientRect();
        panel.style.transformOrigin = ((br.left - pr.left + br.width / 2) | 0) + "px " + ((br.top - pr.top + br.height / 2) | 0) + "px";
        Array.prototype.forEach.call(panel.querySelectorAll(".lp-grid button"), function (b, i) {
          b.style.setProperty("--i", i);
        });
      }
      panel.classList.toggle("on", open);
    };
    panel.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button[data-act]") : null;
      if (!b) return;
      var act = b.getAttribute("data-act");
      panel.classList.remove("on");
      if (act === "settings") { openPanel(true); return; }
      if (act === "menu") { try { window.__openAppMenu && window.__openAppMenu(); } catch (e) {} return; }
      if (act === "scripts") { openScriptManager(); return; }
      if (act === "session") { openQuick("session"); return; }
      if (act === "read") { openQuick("read"); return; }
      if (act === "note") { openQuick("note"); return; }
      if (act === "style") { S.mode = "style1"; save(); applyMode(); return; }
    });
    document.addEventListener("click", function (ev) {
      if (!panel.classList.contains("on")) return;
      if (panel.contains(ev.target) || btn.contains(ev.target)) return;
      panel.classList.remove("on");
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") { panel.classList.remove("on"); closeQuick(); }
    });
    var qm = document.getElementById("qmodal");
    if (qm) {
      var qc = document.getElementById("qmClose");
      if (qc) qc.onclick = closeQuick;
      qm.addEventListener("click", function (ev) { if (ev.target === qm) closeQuick(); });
    }
  }
      var api = {
        closeQuick: closeQuick,
        openQuick: openQuick,
        bindLauncher: bindLauncher,
        debug: function () {
          var m = document.getElementById("qmodal");
          return { open: !!(m && m.classList.contains("on")) };
        }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      return this.api && this.api.debug ? this.api.debug() : null;
    }
  });
})();
