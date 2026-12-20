/*
 * 会话快照、稍后阅读与便签页签交互模块。
 *
 * 职责：
 * - 封装后台会话/稍后阅读消息通道（sessPost / readPost）；
 * - 渲染会话菜单、设置页会话列表与便签稍后阅读列表；
 * - 绑定便签页签下划线动效与会话按钮交互。
 *
 * 依赖 ctx：S、save、toast。
 * 对外：init(ctx) -> { sessPost, sessTime, readPost, updateSessBtn, renderSessions,
 *                      renderReadList, saveSession, restoreSession, bindSessionUI,
 *                      bindNoteTabs, bindNoteMotion, migrateNoteReadLater, debug }
 */
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("sessions", {
    meta: { label: "会话与稍后阅读", description: "会话快照、稍后阅读列表与便签页签动效" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, toast = ctx.toast;
  function sessPost(type, extra, cb) {
    try {
      chrome.runtime.sendMessage(Object.assign({ type: type }, extra || {}), function (r) {
        void chrome.runtime.lastError;
        cb(r || {});
      });
    } catch (e) { cb({}); }
  }
  function sessTime(t) {
    try {
      var d = new Date(t);
      return (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    } catch (e) { return ""; }
  }
  var spSessions = [];
  function updateSessBtn() {
    sessPost("sp-session-list", {}, function (r) {
      spSessions = (r && r.sessions) || [];
      var wrap = document.getElementById("sessWrap");
      var b = document.getElementById("sessBtn");
      var more = document.getElementById("sessMore");
      if (!wrap || !b) return;
      var has = spSessions.length > 0;
      wrap.classList.add("on");
      if (more) more.classList.toggle("hidden", !has);
      var lb = document.getElementById("sessLabel");
      var ct = document.getElementById("sessCount");
      if (lb) lb.textContent = "会话";
      if (ct) ct.textContent = has ? String(spSessions[0].total || 0) : "0";
    });
  }
  function fillSessMenu() {
    var menu = document.getElementById("sessMenu");
    if (!menu) return;
    menu.innerHTML = "";
    if (!spSessions.length) {
      var e = document.createElement("div"); e.className = "si"; e.textContent = "还没有快照"; menu.appendChild(e); return;
    }
    spSessions.forEach(function (s) {
      var it = document.createElement("div"); it.className = "si";
      var n = document.createElement("span"); n.className = "si-name";
      n.textContent = String(s.name || "会话").replace(/\s*·\s*\d+\s*个标签\s*$/, "");
      var m = document.createElement("small"); m.textContent = (s.total || 0) + " 个";
      var x = document.createElement("span"); x.className = "si-x"; x.textContent = "×"; x.title = "删除该快照";
      x.onclick = function (ev) {
        ev.stopPropagation();
        var sid = s.id;
        sessPost("sp-session-delete", { id: sid }, function () {
          spSessions = spSessions.filter(function (z) { return z.id !== sid; });
          fillSessMenu();
          updateSessBtn();
        });
      };
      it.appendChild(n); it.appendChild(m); it.appendChild(x);
      it.onclick = function () {
        menu.classList.remove("on");
        sessPost("sp-session-restore", { id: s.id }, function (res) {
          if (!res || !res.ok) { toast(res && res.error ? res.error : "恢复失败"); return; }
          toast("已恢复 " + (res.restored || 0) + " 个标签");
        });
      };
      menu.appendChild(it);
    });
  }
  function readPost(type, extra, cb) {
    sessPost(type, extra, cb);
  }
  function renderReadList() {
    var box = document.getElementById("readList");
    if (!box) return;
    readPost("sp-readlater-list", {}, function (r) {
      var items = (r && r.items) || [];
      box.innerHTML = "";
      var cnt = document.getElementById("rlCount");
      if (cnt) cnt.textContent = String(items.length);
      if (!items.length) {
        var em = document.createElement("div"); em.className = "rl-empty";
        em.textContent = "还没有。任意网页按 Alt + R 加入稍后阅读。";
        box.appendChild(em); return;
      }
      items.forEach(function (it) {
        var row = document.createElement("div"); row.className = "rl-item";
        var t = document.createElement("span"); t.className = "rl-title"; t.textContent = it.title || it.url; t.title = it.url;
        var x = document.createElement("span"); x.className = "rl-x"; x.textContent = "×";
        x.onclick = function (ev) {
          ev.stopPropagation();
          readPost("sp-readlater-remove", { id: it.id }, function () { renderReadList(); });
        };
        row.onclick = function () { try { window.open(it.url, "_blank", "noopener"); } catch (e) {} };
        row.appendChild(t); row.appendChild(x);
        box.appendChild(row);
      });
    });
  }
  function bindNoteMotion() {
    var notes = document.getElementById("notes");
    if (!notes) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    var noteRect = null, noteRaf = 0, noteMx = 0, noteMy = 0;
    function measureNote() { noteRect = notes.getBoundingClientRect(); }
    notes.addEventListener("pointerenter", measureNote);
    window.addEventListener("resize", function () { noteRect = null; });
    notes.addEventListener("pointermove", function (e) {
      if (!noteRect) measureNote();
      if (!noteRect || !noteRect.width || !noteRect.height) return;
      noteMx = (e.clientX - noteRect.left) / noteRect.width * 100;
      noteMy = (e.clientY - noteRect.top) / noteRect.height * 100;
      if (noteRaf) return;
      noteRaf = requestAnimationFrame(function () {
        noteRaf = 0;
        notes.style.setProperty("--mx", noteMx.toFixed(1) + "%");
        notes.style.setProperty("--my", noteMy.toFixed(1) + "%");
      });
    }, { passive: true });
  }

  function moveNoteInk() {
    var wrap = document.querySelector("#notes .note-tabs");
    if (!wrap) return;
    var act = wrap.querySelector(".note-tab.on");
    if (!act) return;
    var wr = wrap.getBoundingClientRect(), ar = act.getBoundingClientRect();
    wrap.style.setProperty("--tw", ar.width.toFixed(1) + "px");
    wrap.style.setProperty("--tx", (ar.left - wr.left).toFixed(1) + "px");
  }

  function bindNoteTabs() {
    var n1 = document.getElementById("ntNotes");
    var n2 = document.getElementById("ntRead");
    var notes = document.getElementById("notes");
    if (!n1 || !n2 || !notes) return;
    function setTab(read) {
      notes.classList.toggle("read-mode", read);
      n1.classList.toggle("on", !read);
      n2.classList.toggle("on", read);
      if (read) renderReadList();
      moveNoteInk();
    }
    n1.onclick = function () { setTab(false); };
    n2.onclick = function () { setTab(true); };
    moveNoteInk();
    setTimeout(moveNoteInk, 60);
    window.addEventListener("resize", moveNoteInk);
    try {
      new MutationObserver(function () {
        if (notes.classList.contains("on")) setTimeout(moveNoteInk, 30);
      }).observe(notes, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {}
  }
  function migrateNoteReadLater() {
    var notes = S.notes || "";
    if (notes.indexOf("📌") < 0) return;
    var keep = [], moved = 0;
    notes.split("\n").forEach(function (line) {
      if (line.indexOf("📌") === 0) {
        var m = /(https?:\/\/\S+)/.exec(line);
        if (m) {
          var title = line.replace(/^📌\s*/, "").replace(m[1], "").trim() || m[1];
          readPost("sp-readlater-add", { url: m[1], title: title }, function () {});
          moved++;
          return;
        }
      }
      keep.push(line);
    });
    if (moved) {
      S.notes = keep.join("\n");
      save();
      var ta = document.getElementById("noteBox");
      if (ta) ta.value = S.notes;
    }
  }
  function renderSessions() {
    var box = document.getElementById("sessList");
    if (!box) return;
    sessPost("sp-session-list", {}, function (r) {
      var list = (r && r.sessions) || [];
      box.innerHTML = "";
      if (!list.length) {
        var e = document.createElement("div");
        e.className = "tip";
        e.textContent = "还没有快照。点上面「保存当前会话」把当前所有标签存下来。";
        box.appendChild(e);
        return;
      }
      list.forEach(function (s) {
        var row = document.createElement("div");
        row.className = "sess-item";
        var name = document.createElement("span");
        name.className = "sess-name"; name.textContent = s.name || "会话";
        var meta = document.createElement("span");
        meta.className = "sess-meta"; meta.textContent = (s.total || 0) + " 个标签";
        var rb = document.createElement("button");
        rb.textContent = "恢复"; rb.onclick = function () { restoreSession(s.id); };
        var nb = document.createElement("button");
        nb.textContent = "重命名"; nb.onclick = function () {
          var n = prompt("重命名快照", s.name || "会话");
          if (n === null) return;
          sessPost("sp-session-rename", { id: s.id, name: n }, function () { renderSessions(); updateSessBtn(); });
        };
        var db = document.createElement("button");
        db.textContent = "删除"; db.onclick = function () {
          sessPost("sp-session-delete", { id: s.id }, function () { renderSessions(); updateSessBtn(); });
        };
        row.appendChild(name); row.appendChild(meta); row.appendChild(rb); row.appendChild(nb); row.appendChild(db);
        box.appendChild(row);
      });
    });
  }
  function saveSession() {
    var def = new Date().toLocaleString("zh-CN", { hour12: false });
    var nm = prompt("快照名称", def);
    if (nm === null) return;
    nm = (nm || "").trim() || def;
    sessPost("sp-session-save", { name: nm }, function (r) {
      if (!r || !r.ok) { toast("保存失败：当前没有可保存的网页"); return; }
      toast("已保存会话：" + r.item.total + " 个标签");
      renderSessions(); updateSessBtn();
    });
  }
  function restoreSession(id) {
    sessPost("sp-session-restore", id ? { id: id } : {}, function (r) {
      if (!r || !r.ok) { toast(r && r.error ? r.error : "恢复失败"); return; }
      toast("已恢复 " + (r.restored || 0) + " 个标签");
    });
  }
  function bindSessionUI() {
    var sv = document.getElementById("sessSave");
    if (sv) sv.onclick = saveSession;
    var qb = document.getElementById("sessBtn");
    if (qb) qb.onclick = function () {
      if (spSessions.length) restoreSession("");
      else { try { saveSession(); } catch (e) {} }
    };
    var more = document.getElementById("sessMore");
    var menu = document.getElementById("sessMenu");
    if (more && menu) {
      more.onclick = function (ev) {
        ev.stopPropagation();
        fillSessMenu();
        menu.classList.toggle("on");
      };
      document.addEventListener("click", function (ev) {
        if (!menu.classList.contains("on")) return;
        if (menu.contains(ev.target) || more.contains(ev.target)) return;
        menu.classList.remove("on");
      });
    }
    renderSessions(); updateSessBtn();
  }
      var api = {
        sessPost: sessPost,
        sessTime: sessTime,
        readPost: readPost,
        updateSessBtn: updateSessBtn,
        renderSessions: renderSessions,
        renderReadList: renderReadList,
        saveSession: saveSession,
        restoreSession: restoreSession,
        bindSessionUI: bindSessionUI,
        bindNoteTabs: bindNoteTabs,
        bindNoteMotion: bindNoteMotion,
        migrateNoteReadLater: migrateNoteReadLater,
        debug: function () { return { sessions: spSessions.length }; }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      return this.api && this.api.debug ? this.api.debug() : null;
    }
  });
})();
