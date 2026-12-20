/*
 * 脚本编辑、示教向导、AI 导入与脚本管理弹窗模块。
 *
 * 职责：
 * - 设置页脚本列表渲染、文件同步与导出；
 * - 脚本编辑器、示教录制向导、AI 提示词生成与导入、运行结果弹窗。
 *
 * 依赖 ctx：S、save、toast、bridgeHeaders、runScript、closeQuick。
 * 对外：init(ctx) -> { renderScripts, syncFileScripts, exportScripts, openScriptEditor,
 *                      openTeachWizard, openScriptManager, showRunResult, debug }
 */
(function () {
  var M = window.SPModules;
  if (!M || typeof M.register !== "function") return;

  M.register("scriptsUi", {
    meta: { label: "脚本界面", description: "脚本列表、编辑器、示教向导与 AI 导入" },

    init: function (ctx) {
      var S = ctx.S, save = ctx.save, toast = ctx.toast;
      var BRIDGE_HEADERS = ctx.bridgeHeaders || {};
      var runScript = ctx.runScript || function () {};
      var closeQuick = ctx.closeQuick || function () {};
  function saveScripts() { save(); renderScripts(); }
  function renderScripts() {
    var box = document.getElementById("scriptList");
    if (!box) return;
    var list = S.scripts || [];
    box.innerHTML = "";
    if (!list.length) {
      var e = document.createElement("div"); e.className = "tip"; e.textContent = "还没有脚本。点「新建脚本」添加。"; box.appendChild(e); return;
    }
    list.forEach(function (sc) {
      var row = document.createElement("div"); row.className = "sess-item";
      var n = document.createElement("span"); n.className = "sess-name"; n.textContent = sc.name || "未命名";
      var m = document.createElement("span"); m.className = "sess-meta"; m.textContent = (sc.steps || []).length + " 步";
      var rb = document.createElement("button"); rb.textContent = "运行"; rb.onclick = function () { runScript(sc); };
      var eb = document.createElement("button"); eb.textContent = "编辑"; eb.onclick = function () { openScriptEditor(sc.id); };
      var db = document.createElement("button"); db.textContent = "删除"; db.onclick = function () {
        S.scripts = (S.scripts || []).filter(function (x) { return x.id !== sc.id; });
        if (sc.src === "file") {
          S.scriptDeleted = S.scriptDeleted || [];
          if (S.scriptDeleted.indexOf(sc.id) < 0) S.scriptDeleted.push(sc.id);
        }
        saveScripts();
      };
      row.appendChild(n); row.appendChild(m); row.appendChild(rb); row.appendChild(eb); row.appendChild(db);
      box.appendChild(row);
    });
  }
  function findScript(id) { return (S.scripts || []).filter(function (x) { return x.id === id; })[0] || null; }
  function syncFileScripts(showToast, cb) {
    try {
      fetch(chrome.runtime.getURL("scripts.json") + "?t=" + Date.now(), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (arr) {
          if (!Array.isArray(arr)) arr = [];
          var added = 0, changed = 0;
          S.scripts = S.scripts || [];
          var deleted = S.scriptDeleted || [];
          arr.forEach(function (x) {
            if (!x || !x.steps || !Array.isArray(x.steps)) return;
            var id = x.id || ("file-" + (x.name || Date.now()));
            if (deleted.indexOf(id) >= 0) return;
            var cur = findScript(id);
            if (!cur) {
              S.scripts.push({ id: id, name: x.name || "AI 脚本", steps: x.steps, src: "file" });
              added++;
            } else if (cur.src === "file") {
              cur.name = x.name || cur.name; cur.steps = x.steps; changed++;
            }
          });
          if (added || changed) save();
          renderScripts();
          if (showToast) toast("脚本文件已同步：新增 " + added + "，更新 " + changed);
          if (cb) cb(added, changed);
        })
        .catch(function () { if (showToast) toast("没有可读取的 scripts.json"); if (cb) cb(0, 0); });
    } catch (e) { if (cb) cb(0, 0); }
  }
  function exportScripts() {
    var txt = JSON.stringify(S.scripts || [], null, 2);
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = txt; ta.style.cssText = "position:fixed;left:-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("脚本 JSON 已复制"); }
      catch (e) { toast("复制失败，请手动选择控制台输出"); console.log(txt); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast("脚本 JSON 已复制"); }, fallback);
    } else fallback();
  }
  function insertStepTemplate(ta, step) {
    var arr = [];
    try { arr = JSON.parse(ta.value || "[]"); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    arr.push(step);
    ta.value = JSON.stringify(arr, null, 2);
  }
  function parseScriptJson(text) {
    text = (text || "").trim();
    if (!text) return [];
    try { return JSON.parse(text); } catch (e) {}
    var fixed = text.replace(/\\(.)/g, function (m, ch) {
      if ('"\\/bfnrtu'.indexOf(ch) >= 0) return m;
      return "\\\\" + ch;
    });
    var obj = JSON.parse(fixed);
    toast("已自动修复路径反斜杠");
    return obj;
  }

  function openScriptEditor(id) {
    var sc = id ? findScript(id) : null;
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = sc ? "编辑脚本" : "新建脚本";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    var nm = document.createElement("input");
    nm.type = "text"; nm.placeholder = "脚本名称，例如：打开 ChatGPT 发提示词";
    nm.value = sc ? sc.name : "";
    nm.style.cssText = "width:100%;margin-bottom:8px;padding:9px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;font-size:13px;outline:none";
    var ta = document.createElement("textarea");
    ta.className = "qm-note"; ta.style.height = "250px"; ta.spellcheck = false;
    ta.placeholder = '[\n  {"type":"open","url":"https://chatgpt.com"},\n  {"type":"wait","selector":"textarea","timeout":15000},\n  {"type":"type","selector":"textarea","text":"帮我写一个周报","submit":true}\n]';
    ta.value = sc ? JSON.stringify(sc.steps || [], null, 2) : "";
    var hint = document.createElement("div");
    hint.className = "tip"; hint.style.cssText = "font-size:11.5px;margin-top:6px";
    hint.textContent = "步骤类型：open / app / kill / clipboard / uia / win / keys / click / wait / type / key / js。桌面操作需 SPBridge。type 的 submit:true 会回车发送。";
    var tpl = document.createElement("div");
    tpl.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:8px 0";
    function tplBtn(label, step) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = label;
      b.style.cssText = "font-size:11.5px;padding:4px 9px";
      b.onclick = function () { insertStepTemplate(ta, step); };
      tpl.appendChild(b);
    }
    tplBtn("+ 打开网页", { type: "open", url: "https://" });
    tplBtn("+ 等待", { type: "wait", ms: 1500 });
    tplBtn("+ 聚焦窗口", { type: "win", title: "" });
    tplBtn("+ UIA 控件", { type: "uia", action: "invoke", title: "", name: "", typeName: "Button" });
    tplBtn("+ 点击坐标", { type: "click", title: "", rx: 0, ry: 0 });
    body.appendChild(nm); body.appendChild(tpl); body.appendChild(ta); body.appendChild(hint);
    var pickB = document.createElement("button"); pickB.textContent = "拾取控件";
    pickB.onclick = function () {
      toast("5 秒内把鼠标移到目标控件上…");
      bridgeCall("/uia/pick?seconds=5", function (j) {
        if (!j || !j.ok) { toast(j && j.error ? j.error : "拾取失败（需要 SPBridge 在运行）"); return; }
        var el = j.element || {};
        var act = /Button/i.test(el.type || "") ? "invoke" : (/Edit|Document|ComboBox/i.test(el.type || "") ? "set" : "click");
        var step = { type: "uia", action: act, title: j.window || "", name: el.name || "", typeName: el.type || "", id: el.id || "" };
        if (act === "set") step.value = "";
        if (el.cls) step.cls = el.cls;
        if (el.left !== undefined) step.rect = { left: el.left, top: el.top, width: el.width, height: el.height };
        if (j.windowProcess) step.process = j.windowProcess;
        if (j.windowPath) step.path = j.windowPath;
        if (j.windowPid) step.pid = j.windowPid;
        insertStepTemplate(ta, step);
        toast("已插入：" + (el.name || el.type || "控件"));
      });
    };
    var sv = document.createElement("button"); sv.textContent = "保存";
    sv.onclick = function () {
      var steps;
      try { steps = parseScriptJson(ta.value); } catch (e) { toast("步骤 JSON 格式错误"); return; }
      if (!Array.isArray(steps)) { toast("步骤必须是数组"); return; }
      var name = (nm.value || "").trim() || "未命名脚本";
      if (steps.length && steps[0] && Array.isArray(steps[0].steps) && !steps[0].type) {
        S.scripts = S.scripts || [];
        var n = 0;
        steps.forEach(function (x) {
          if (!x || !Array.isArray(x.steps) || !x.steps.length) return;
          S.scripts.push({ id: "sc" + Date.now().toString(36) + n, name: x.name || ("脚本" + (n + 1)), steps: x.steps });
          n++;
        });
        saveScripts(); closeQuick(); toast("已按脚本列表导入 " + n + " 个脚本");
        return;
      }
      if (sc) { sc.name = name; sc.steps = steps; if (sc.src === "file") sc.src = "user"; }
      else { S.scripts = S.scripts || []; S.scripts.push({ id: "sc" + Date.now().toString(36), name: name, steps: steps }); }
      saveScripts(); closeQuick(); toast("脚本已保存");
    };
    var aiB = document.createElement("button"); aiB.textContent = "复制给 AI 补全";
    aiB.onclick = function () {
      var arr = [];
      try { arr = JSON.parse(ta.value || "[]"); } catch (e) { arr = []; }
      copyForAi(arr, "");
    };
    if (foot) { foot.appendChild(aiB); foot.appendChild(pickB); foot.appendChild(sv); }
    setTimeout(function () { nm.focus(); }, 50);
  }
  function bridgeCall(path, cb) {
    fetch("http://127.0.0.1:6806" + path, { cache: "no-store", headers: BRIDGE_HEADERS })
      .then(function (r) { return r.json(); })
      .then(function (j) { cb(j); })
      .catch(function (e) { cb({ ok: false, error: "本机桥接不可用：" + (e && e.message ? e.message : e) }); });
  }
  function showRunResult(sc, log) {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "运行结果：" + (sc.name || "脚本");
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    (sc.steps || []).forEach(function (st, idx) {
      var e = null;
      log.forEach(function (x) { if (x.step === idx + 1) e = e || x; });
      var row = document.createElement("div");
      row.className = "qm-item";
      row.style.alignItems = "flex-start";
      var icon = document.createElement("span");
      icon.textContent = e ? "✗" : "✓";
      icon.style.cssText = "flex:none;font-weight:700;color:" + (e ? "#ff8a8a" : "#4ade80");
      var txt = document.createElement("span");
      txt.className = "nm";
      txt.style.whiteSpace = "normal";
      txt.textContent = (idx + 1) + ". " + st.type + " " + (st.name || st.title || st.path || st.selector || st.text || st.ms || "") + (e ? " — " + e.err : "");
      row.appendChild(icon); row.appendChild(txt);
      body.appendChild(row);
    });
    var b = document.createElement("button"); b.textContent = "关闭"; b.onclick = closeQuick;
    if (foot) foot.appendChild(b);
  }

  function openAiImport() {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "AI 生成 / 导入脚本";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";

    var promptText = "请帮我写一个 StartPage 脚本，只输出 JSON 数组，不要解释。\n" +
      "格式：[{\"name\":\"脚本名\",\"steps\":[...]}]\n" +
      "可用步骤：\n" +
      "{\"type\":\"open\",\"url\":\"https://...\"}\n" +
      "{\"type\":\"wait\",\"ms\":1500} 或 {\"type\":\"wait\",\"selector\":\"textarea\"}\n" +
      "{\"type\":\"type\",\"selector\":\"textarea\",\"text\":\"你好\",\"submit\":true}\n" +
      "{\"type\":\"app\",\"path\":\"notepad.exe\"}\n" +
      "{\"type\":\"uia\",\"action\":\"invoke\",\"title\":\"计算器\",\"name\":\"一\",\"typeName\":\"Button\"}\n" +
      "{\"type\":\"keys\",\"title\":\"Notepad\",\"text\":\"hello\",\"enter\":true}\n" +
      "我的操作需求：";

    var tip = document.createElement("div");
    tip.className = "tip"; tip.style.cssText = "font-size:12px;margin-bottom:6px";
    tip.textContent = "把需求发给 AI（或直接告诉我），把 AI 返回的 JSON 粘到下面导入。";
    var ta = document.createElement("textarea");
    ta.className = "qm-note"; ta.style.height = "130px"; ta.value = promptText;
    var copyB = document.createElement("button"); copyB.textContent = "复制提示词";
    copyB.onclick = function () {
      var done = function () { toast("提示词已复制"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(promptText).then(done, done);
      else done();
    };
    var impTa = document.createElement("textarea");
    impTa.className = "qm-note"; impTa.style.height = "120px";
    impTa.placeholder = '粘贴 AI 返回的 JSON，例如 [{"name":"打开必应","steps":[...]}]';
    var impB = document.createElement("button"); impB.textContent = "导入";
    impB.onclick = function () {
      var arr;
      try { arr = parseScriptJson(impTa.value); } catch (e) { toast("JSON 格式错误：Windows 路径的反斜杠要写成 \\\\"); return; }
      if (!Array.isArray(arr)) arr = [arr];
      var n = 0;
      S.scripts = S.scripts || [];
      arr.forEach(function (x) {
        if (!x || !Array.isArray(x.steps) || !x.steps.length) return;
        S.scripts.push({ id: "sc" + Date.now().toString(36) + n, name: x.name || "AI 脚本", steps: x.steps });
        n++;
      });
      if (!n) { toast("没有可导入的步骤"); return; }
      saveScripts(); closeQuick(); toast("已导入 " + n + " 个脚本");
    };
    body.appendChild(tip); body.appendChild(ta);
    body.appendChild(copyB);
    var hr = document.createElement("div"); hr.style.height = "8px"; body.appendChild(hr);
    body.appendChild(impTa);
    if (foot) foot.appendChild(impB);
    setTimeout(function () { ta.focus(); ta.select(); }, 50);
  }

  function copyText(text) {
    var done = function () { toast("已复制，发给 AI 即可"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
  }
  function showAiPayload(text) {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "发给 AI 的内容";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    var tip = document.createElement("div");
    tip.className = "tip"; tip.style.cssText = "font-size:12px;margin-bottom:6px";
    tip.textContent = "点「复制」后粘贴给 AI；如果复制失败，可手动全选复制。";
    var ta = document.createElement("textarea");
    ta.className = "qm-note"; ta.style.height = "240px"; ta.value = text;
    body.appendChild(tip); body.appendChild(ta);
    var copy = document.createElement("button"); copy.textContent = "复制";
    copy.onclick = function () {
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      if (ok) { toast("已复制，发给 AI 即可"); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast("已复制"); }, function () { toast("复制失败，请手动全选复制"); });
      } else toast("复制失败，请手动全选复制");
    };
    var close = document.createElement("button"); close.textContent = "关闭"; close.onclick = closeQuick;
    if (foot) { foot.appendChild(close); foot.appendChild(copy); }
    setTimeout(function () { ta.focus(); ta.select(); }, 80);
  }

  function copyForAi(steps, goal) {
    steps = steps || [];
    var titles = [];
    steps.forEach(function (s) { if (s && s.title && titles.indexOf(s.title) < 0) titles.push(s.title); });
    titles = titles.slice(0, 3);
    var ctx = [];
    var left = titles.length;
    function finish() {
      var payload = [
        "我在用 StartPage 的脚本系统，请把草稿补全/修正成可运行脚本。",
        "只输出 JSON 数组：[{\"name\":\"脚本名\",\"steps\":[...]}]，不要解释。",
        "",
        "步骤类型：",
        "1) open: {type:'open',url}",
        "2) wait: {type:'wait',ms} 或 {type:'wait',selector} 或 {type:'wait',uia:{title,name,typeName,id,cls},timeout}",
        "3) type: {type:'type',selector,text,submit}",
        "4) click: {type:'click',selector} 网页；桌面 {type:'click',title,rx,ry}",
        "5) key: {type:'key',selector,key}",
        "6) js: {type:'js',code}",
        "7) app: {type:'app',path,args,dir,waitFor,timeout}；waitFor 写窗口标题片段，会等窗口出现再继续",
        "8) win: {type:'win',title}",
        "9) keys: {type:'keys',title,text,enter,combo}",
        "10) uia: {type:'uia',action,title,name,typeName,id,cls,value}",
        "11) kill: {type:'kill',name}",
        "12) clipboard: {type:'clipboard',text}",
        "",
        "uia.action 支持：invoke / set / get / toggle / focus / click。",
        "uia 定位规则：提供的字段同时匹配（name 模糊、cls 模糊、typeName 精确、id 精确）；按钮没有名字时用 cls 里的稳定片段（如 play-pause）。",
        "invoke 不支持时会自动回退为点击。",
        "",
        "硬性要求：",
        "- app.path 必须是绝对路径，不要只写应用名；JSON 中的反斜杠必须双写，例如 D:\\\\App\\\\app.exe。",
        "- app 后禁止直接写 win：要么给 app 加 waitFor:'窗口标题片段'，要么先写一个等待（如 wait 5000），再写 win。",
        "- win / uia 之前必须确保窗口已经出现；如果之前没有 waitFor，就先加 wait 或 waitFor。",
        "- 运行结果里出现「找不到窗口」，优先检查是不是 app 后缺少等待，而不是标题写错。",
        "- Electron/Chromium 应用（豆包、SPlayer 等）如果控件树只有标题栏，给 app 加 args:'--force-renderer-accessibility'，并先 kill 再启动。",
        "- contenteditable/Electron 输入框不要用 uia.set，改成先 uia click 聚焦，再 keys 输入，最后 enter。",
        "- 每步之间加合理 wait，等待界面加载。",
        "- 尽量用 uia + cls/id/name 定位，少用坐标；坐标点击仅作兜底。",
        "- 浏览器里的操作（打开网站、点网页按钮、填网页表单）优先用 open / type / click / js，不要用 app + uia 去点浏览器界面。",
        "- app + uia 只用于桌面应用内部（如 SPlayer、CC Switch、豆包）。",
        "- 打开网址不要启动 msedge.exe 再找控件，直接 {type:'open',url:'https://...'}。",
        "- 只使用上面列出的步骤类型和字段，不要编造。",
        "",
        "草稿步骤（含控件 id/class/进程信息）：",
        JSON.stringify(steps, null, 2),
        "",
        "参考控件树：",
        JSON.stringify(ctx, null, 2),
        "",
        "我的目标：" + ((goal || "").trim() || "（未填写）")
      ].join("\n");
      showAiPayload(payload);
    }
    if (!left) { finish(); return; }
    titles.forEach(function (t) {
      bridgeCall("/uia/tree?title=" + encodeURIComponent(t) + "&limit=150", function (j) {
        if (j && j.ok) ctx.push({ window: t, controls: j.controls || [] });
        if (--left === 0) finish();
      });
    });
  }
  function openTeachWizard() {
    var steps = [];
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "示教新脚本";
    body.innerHTML = ""; foot.innerHTML = "";

    var guide = document.createElement("div");
    guide.style.cssText = "font-size:12px;line-height:1.8;background:color-mix(in srgb, var(--monet-primary, #6750a4) 10%, transparent);border:1px solid color-mix(in srgb, var(--monet-primary, #6750a4) 25%, transparent);border-radius:10px;padding:9px 12px;margin-bottom:10px";
    guide.innerHTML = "<b>三步生成脚本：</b><br>① 用下面的按钮加步骤（打开应用 / 点击控件 / 输入文字）<br>② 点「复制给 AI 补全」，把内容发给 AI，并告诉它你要做什么<br>③ 把 AI 返回的 JSON 粘到最下面的输入框，点「导入并保存」";
    body.appendChild(guide);

    var goal = document.createElement("input");
    goal.type = "text";
    goal.placeholder = "你的目标，例如：打开计算器算 1+2（复制给 AI 时会一起带上）";
    goal.style.cssText = "width:100%;margin-bottom:8px;padding:9px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;font-size:12.5px;outline:none";
    body.appendChild(goal);

    function addStep(s) { steps.push(s); renderList(); }
    function renderList() {
      listWrap.innerHTML = "";
      if (!steps.length) {
        listWrap.textContent = "还没有步骤：点上面的按钮开始示教";
        listWrap.style.color = "var(--monet-on-surface-variant, #8d96a5)";
        return;
      }
      listWrap.style.color = "";
      steps.forEach(function (s, idx) {
        var d = document.createElement("div");
        d.style.cssText = "display:flex;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid color-mix(in srgb, var(--monet-outline, #79747e) 24%, transparent)";
        var t = document.createElement("span");
        t.style.flex = "1"; t.style.fontSize = "12px";
        t.textContent = (idx + 1) + ". " + s.type + "  " + (s.name || s.title || s.path || s.value || s.ms || "");
        var x = document.createElement("span"); x.textContent = "×"; x.style.cssText = "cursor:pointer;color:var(--monet-on-surface-variant, #8d96a5);padding:0 4px";
        x.onclick = function () { steps.splice(idx, 1); renderList(); };
        d.appendChild(t); d.appendChild(x); listWrap.appendChild(d);
      });
    }

    var acts = [
      ["打开应用", function () {
        var p = prompt("应用路径或名称", "notepad.exe");
        if (p) addStep({ type: "app", path: p });
      }],
      ["聚焦窗口", function () {
        var t = prompt("窗口标题（可只写一部分）", "");
        if (t) addStep({ type: "win", title: t });
      }],
      ["等待", function () {
        var ms = prompt("等待毫秒数", "1500");
        if (ms) addStep({ type: "wait", ms: parseInt(ms, 10) || 1000 });
      }],
      ["点击控件", function () {
        var sec = 5;
        status.style.color = "#3b82f6";
        status.textContent = sec + " 秒后自动拾取：请把鼠标停在目标控件上，别移开…";
        var iv = setInterval(function () { sec--; if (sec >= 0) status.textContent = sec + " 秒后自动拾取：请把鼠标停在目标控件上，别移开…"; }, 1000);
        bridgeCall("/uia/pick?seconds=5", function (j) {
          clearInterval(iv);
          if (!j || !j.ok) { status.style.color = "#ff8a8a"; status.textContent = "拾取失败：" + (j && j.error ? j.error : "需要 SPBridge 在运行"); return; }
          var el = j.element || {};
          var stp = { type: "uia", action: /Button/i.test(el.type || "") ? "invoke" : "click", title: j.window || "", name: el.name || "", typeName: el.type || "", id: el.id || "" };
          if (el.cls) stp.cls = el.cls;
          if (el.left !== undefined) stp.rect = { left: el.left, top: el.top, width: el.width, height: el.height };
          if (j.windowProcess) stp.process = j.windowProcess;
          if (j.windowPath) stp.path = j.windowPath;
          if (j.windowPid) stp.pid = j.windowPid;
          addStep(stp);
          status.style.color = "#4ade80";
          status.textContent = "已拾取：" + (j.window || "窗口") + " / " + (el.name || el.type || "控件");
        });
      }],
      ["输入文字", function () {
        var sec2 = 5;
        status.style.color = "#3b82f6";
        status.textContent = sec2 + " 秒后自动拾取输入框：请把鼠标停在输入框上…";
        var iv2 = setInterval(function () { sec2--; if (sec2 >= 0) status.textContent = sec2 + " 秒后自动拾取输入框：请把鼠标停在输入框上…"; }, 1000);
        bridgeCall("/uia/pick?seconds=5", function (j) {
          clearInterval(iv2);
          if (!j || !j.ok) { status.style.color = "#ff8a8a"; status.textContent = "拾取失败：" + (j && j.error ? j.error : "需要 SPBridge 在运行"); return; }
          var el = j.element || {};
          var txt = prompt("要输入的文字", "");
          if (txt === null) return;
          var stp = { type: "uia", action: "set", title: j.window || "", name: el.name || "", typeName: el.type || "", id: el.id || "", value: txt };
          if (el.cls) stp.cls = el.cls;
          if (el.left !== undefined) stp.rect = { left: el.left, top: el.top, width: el.width, height: el.height };
          if (j.windowProcess) stp.process = j.windowProcess;
          if (j.windowPath) stp.path = j.windowPath;
          if (j.windowPid) stp.pid = j.windowPid;
          addStep(stp);
          status.style.color = "#4ade80";
          status.textContent = "已拾取输入框：" + (el.name || el.type || "") + "，已填入文字";
        });
      }],
      ["点击坐标", function () {
        var sec3 = 5;
        status.style.color = "#3b82f6";
        status.textContent = sec3 + " 秒后记录鼠标位置：把鼠标停在要点击的位置…";
        var iv3 = setInterval(function () { sec3--; if (sec3 >= 0) status.textContent = sec3 + " 秒后记录鼠标位置：把鼠标停在要点击的位置…"; }, 1000);
        bridgeCall("/cursor?seconds=5", function (j) {
          clearInterval(iv3);
          if (!j || !j.ok) { status.style.color = "#ff8a8a"; status.textContent = "记录失败：" + (j && j.error ? j.error : "需要 SPBridge 在运行"); return; }
          var stp;
          if (j.window && j.window.width >= 200 && j.window.height >= 100) {
            stp = { type: "click", title: j.window.title, rx: j.rx, ry: j.ry };
          } else {
            stp = { type: "click", x: j.x, y: j.y };
          }
          addStep(stp);
          status.style.color = "#4ade80";
          status.textContent = "已记录坐标：" + (stp.title ? stp.title + " 相对 (" + stp.rx + "," + stp.ry + ")" : "屏幕 (" + stp.x + "," + stp.y + ")");
        });
      }]
    ];
    var row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px";
    acts.forEach(function (a) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = a[0];
      b.onclick = a[1]; row.appendChild(b);
    });
    body.appendChild(row);

    var status = document.createElement("div");
    status.style.cssText = "font-size:12px;color:var(--monet-on-surface-variant, #8d96a5);min-height:18px;margin-bottom:6px";
    status.textContent = "选择上面的按钮开始示教";
    body.appendChild(status);

    var listWrap = document.createElement("div");
    listWrap.style.cssText = "max-height:150px;overflow:auto;font-size:12px;line-height:1.6;padding:4px 0";
    body.appendChild(listWrap);
    renderList();

    var impLabel = document.createElement("div");
    impLabel.className = "tip"; impLabel.style.cssText = "font-size:11.5px;margin:10px 0 4px";
    impLabel.textContent = "AI 返回的 JSON 粘贴到这里（可以是整段脚本，也可以只是步骤数组）：";
    body.appendChild(impLabel);

    var impTa = document.createElement("textarea");
    impTa.className = "qm-note"; impTa.style.height = "90px"; impTa.spellcheck = false;
    impTa.placeholder = '[{"type":"app","path":"calc.exe"}, ...]';
    body.appendChild(impTa);

    function saveImported() {
      var data;
      try { data = parseScriptJson(impTa.value); } catch (e) { toast("JSON 格式错误"); return; }
      if (!Array.isArray(data)) data = [data];
      var scriptsToSave = [];
      if (data.length && data[0] && Array.isArray(data[0].steps)) {
        data.forEach(function (x) { if (x && Array.isArray(x.steps) && x.steps.length) scriptsToSave.push({ name: x.name || "AI 脚本", steps: x.steps }); });
      } else if (data.length) {
        var name = prompt("脚本名称", goal.value.trim() || "AI 脚本");
        if (name === null) return;
        scriptsToSave.push({ name: (name || "").trim() || "AI 脚本", steps: data });
      }
      if (!scriptsToSave.length) { toast("没有可导入的步骤"); return; }
      S.scripts = S.scripts || [];
      scriptsToSave.forEach(function (x, idx) {
        S.scripts.push({ id: "sc" + Date.now().toString(36) + idx, name: x.name, steps: x.steps });
      });
      saveScripts(); closeQuick(); toast("已保存 " + scriptsToSave.length + " 个脚本");
    }

    var impBtn = document.createElement("button"); impBtn.textContent = "导入并保存";
    impBtn.onclick = saveImported;
    var saveBtn = document.createElement("button"); saveBtn.textContent = "保存示教脚本";
    saveBtn.onclick = function () {
      if (!steps.length) { toast("还没有步骤"); return; }
      var name = prompt("脚本名称", goal.value.trim() || "示教脚本");
      if (name === null) return;
      S.scripts = S.scripts || [];
      S.scripts.push({ id: "sc" + Date.now().toString(36), name: (name || "").trim() || "示教脚本", steps: steps.slice() });
      saveScripts(); closeQuick(); toast("示教脚本已保存");
    };
    var copyBtn = document.createElement("button"); copyBtn.textContent = "复制给 AI 补全";
    copyBtn.onclick = function () { copyForAi(steps, goal.value); };
    var cancel = document.createElement("button"); cancel.textContent = "取消";
    cancel.onclick = closeQuick;
    foot.appendChild(cancel); foot.appendChild(copyBtn); foot.appendChild(saveBtn);
    body.appendChild(impBtn);
    setTimeout(function () { goal.focus(); }, 60);
  }

  function openScriptManager() {
    var m = document.getElementById("qmodal"), title = document.getElementById("qmTitle"),
        body = document.getElementById("qmBody"), foot = document.getElementById("qmFoot");
    if (!m) return;
    m.classList.add("on");
    title.textContent = "脚本";
    body.innerHTML = ""; if (foot) foot.innerHTML = "";
    var list = S.scripts || [];
    if (!list.length) {
      var e = document.createElement("div"); e.className = "qm-empty"; e.textContent = "还没有脚本";
      body.appendChild(e);
    } else {
      list.forEach(function (sc) {
        var row = document.createElement("div"); row.className = "qm-item";
        var n = document.createElement("span"); n.className = "nm"; n.textContent = sc.name || "未命名";
        var meta = document.createElement("span"); meta.className = "meta"; meta.textContent = (sc.steps || []).length + " 步";
        var rb = document.createElement("button"); rb.textContent = "运行"; rb.style.cssText = "flex:none";
        rb.onclick = function () { runScript(sc); };
        var eb = document.createElement("span"); eb.className = "x"; eb.textContent = "✎"; eb.title = "编辑";
        eb.onclick = function () { openScriptEditor(sc.id); };
        row.appendChild(n); row.appendChild(meta); row.appendChild(rb); row.appendChild(eb);
        body.appendChild(row);
      });
    }
    var nb = document.createElement("button"); nb.textContent = "新建脚本";
    nb.onclick = function () { openScriptEditor(null); };
    var sb = document.createElement("button"); sb.textContent = "同步脚本文件";
    sb.onclick = function () { syncFileScripts(true, function () { openScriptManager(); }); };
    var tb = document.createElement("button"); tb.textContent = "示教新脚本";
    tb.onclick = openTeachWizard;
    var ab = document.createElement("button"); ab.textContent = "AI 导入";
    ab.onclick = openAiImport;
    if (foot) { foot.appendChild(ab); foot.appendChild(tb); foot.appendChild(sb); foot.appendChild(nb); }
  }
      var api = {
        renderScripts: renderScripts,
        syncFileScripts: syncFileScripts,
        exportScripts: exportScripts,
        openScriptEditor: openScriptEditor,
        openTeachWizard: openTeachWizard,
        openScriptManager: openScriptManager,
        showRunResult: showRunResult,
        debug: function () { return { scripts: (S.scripts || []).length }; }
      };
      this.api = api;
      return api;
    },

    debug: function () {
      return this.api && this.api.debug ? this.api.debug() : null;
    }
  });
})();
