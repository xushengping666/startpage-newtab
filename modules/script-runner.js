/*
 * 脚本执行器模块。
 *
 * 职责：
 * - runScript(sc)：校验脚本结构并启动；
 * - runStepsLocal(sc)：逐步执行 open/wait/type/click/app/uia/keys/code 等步骤，
 *   通过 chrome.scripting / SPBridge 操作页面与本机应用。
 *
 * 依赖 ctx：toast。
 * 对外：init(ctx) -> { run(sc), runSteps(sc) }。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  M.scriptRunner = {
    init: function (ctx) {
      var toast = ctx.toast;
      var showRunResult = ctx.showRunResult || function () {};
  function runStepsLocal(sc) {
    var steps = sc.steps || [], log = [], tabId = null, i = 0;
    function done() {
      var fails = log.filter(function (x) { return x.err; });
      toast(fails.length ? "脚本完成，" + fails.length + " 处失败，点提示看详情" : "脚本完成");
      if (fails.length) { console.warn("脚本错误", fails); showRunResult(sc, log); }
    }
    function waitSel(sel, timeout, cb) {
      var start = Date.now();
      (function poll() {
        if (!tabId) { cb(); return; }
        chrome.scripting.executeScript({ target: { tabId: tabId }, func: function (s) { return !!document.querySelector(s); }, args: [sel] }, function (res) {
          void chrome.runtime.lastError;
          var ok = res && res[0] && res[0].result;
          if (ok || Date.now() - start > timeout) cb();
          else setTimeout(poll, 300);
        });
      })();
    }
    function after(res) {
      void chrome.runtime.lastError;
      var r = res && res[0] && res[0].result;
      if (!r || !r.ok) log.push({ step: i, err: (r && r.err) || "执行失败" });
      next();
    }
    function next() {
      if (i >= steps.length) { done(); return; }
      var st = steps[i++];
      if (!st || !st.type) { log.push({ step: i, err: "缺少 type" }); next(); return; }
      if (st.type === "clipboard") {
        bridgeCall("/clipboard?text=" + encodeURIComponent(st.text || ""), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "写剪贴板失败" });
          next();
        });
        return;
      }
      if (st.type === "kill") {
        bridgeCall("/kill?name=" + encodeURIComponent(st.name || st.process || ""), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "关闭失败" });
          next();
        });
        return;
      }
      if (st.type === "app") {
        var qs = "path=" + encodeURIComponent(st.path || st.app || "") +
                 "&args=" + encodeURIComponent(st.args || "") +
                 "&dir=" + encodeURIComponent(st.dir || "");
        fetch("http://127.0.0.1:6806/launch?" + qs, { cache: "no-store", headers: BRIDGE_HEADERS })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j || !j.ok) { log.push({ step: i, err: (j && j.error) || "启动失败" }); next(); return; }
            var wf = st.waitFor;
            if (wf) {
              var want = typeof wf === "string" ? wf : (wf.title || "");
              var deadline = Date.now() + (st.timeout || 15000);
              (function poll() {
                if (Date.now() > deadline) { log.push({ step: i, err: "等待窗口超时：" + want }); next(); return; }
                fetch("http://127.0.0.1:6806/win/list", { cache: "no-store", headers: BRIDGE_HEADERS })
                  .then(function (r) { return r.json(); })
                  .then(function (l) {
                    var wantN = want.replace(/\s+/g, "").toLowerCase();
                    var found = (l.windows || []).some(function (w) {
                      var t = w.title || "";
                      return t.indexOf(want) >= 0 || t.replace(/\s+/g, "").toLowerCase().indexOf(wantN) >= 0;
                    });
                    if (found) next(); else setTimeout(poll, 500);
                  })
                  .catch(function () { setTimeout(poll, 800); });
              })();
              return;
            }
            setTimeout(next, st.wait || 0);
          })
          .catch(function () { log.push({ step: i, err: "本机桥接未运行（SPBridge）" }); next(); });
        return;
      }
      if (st.type === "uia") {
        var uq = "/uia/act?action=" + encodeURIComponent(st.action || "invoke") +
                 "&title=" + encodeURIComponent(st.title || "") +
                 "&name=" + encodeURIComponent(st.name || "") +
                 "&type=" + encodeURIComponent(st.typeName || st.controlType || "") +
                 "&id=" + encodeURIComponent(st.id || "") +
                 "&cls=" + encodeURIComponent(st.cls || st.className || "") +
                 "&value=" + encodeURIComponent(st.value || "");
        bridgeCall(uq, function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && (j.error || j.message)) || ("UIA 操作失败" + (j ? "：" + JSON.stringify(j).slice(0, 160) : "（桥接无响应）")) });
          next();
        });
        return;
      }
      if (st.type === "win") {
        bridgeCall("/win/focus?title=" + encodeURIComponent(st.title || "") + "&hwnd=" + encodeURIComponent(st.hwnd || ""), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "找不到窗口" });
          next();
        });
        return;
      }
      if (st.type === "keys") {
        bridgeCall("/keys?title=" + encodeURIComponent(st.title || "") + "&hwnd=" + encodeURIComponent(st.hwnd || "") +
          "&text=" + encodeURIComponent(st.text || "") + "&enter=" + (st.enter ? "1" : "0"), function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "发送失败" });
          next();
        });
        return;
      }
      if (st.type === "click") {
        var cq = "/click?title=" + encodeURIComponent(st.title || "") + "&hwnd=" + encodeURIComponent(st.hwnd || "");
        if (st.rx !== undefined || st.ry !== undefined) cq += "&rx=" + (st.rx || 0) + "&ry=" + (st.ry || 0);
        else cq += "&x=" + (st.x || 0) + "&y=" + (st.y || 0);
        bridgeCall(cq, function (j) {
          if (!j || !j.ok) log.push({ step: i, err: (j && j.error) || "点击失败" });
          next();
        });
        return;
      }
      if (st.type === "open") {
        chrome.tabs.create({ url: String(st.url || ""), active: st.active !== false }, function (tab) {
          if (chrome.runtime.lastError || !tab) { log.push({ step: i, err: "打开失败" }); next(); return; }
          tabId = tab.id;
          var waited = 0;
          (function poll() {
            chrome.tabs.get(tab.id, function (t) {
              if (chrome.runtime.lastError) { next(); return; }
              if (t.status === "complete" || waited > (st.timeout || 10000)) { next(); return; }
              waited += 300; setTimeout(poll, 300);
            });
          })();
        });
        return;
      }
      if (st.type === "wait") {
        if (st.selector) { waitSel(st.selector, st.timeout || 15000, next); return; }
        if (st.uia) {
          var deadline = Date.now() + (st.timeout || 15000);
          var probe = function () {
            if (Date.now() > deadline) { log.push({ step: i, err: "等待控件超时" }); next(); return; }
            bridgeCall("/uia/act?action=get&title=" + encodeURIComponent(st.uia.title || st.title || "") +
              "&name=" + encodeURIComponent(st.uia.name || "") +
              "&type=" + encodeURIComponent(st.uia.typeName || "") +
              "&id=" + encodeURIComponent(st.uia.id || "") +
              "&cls=" + encodeURIComponent(st.uia.cls || ""), function (j) {
              if (j && j.ok) next(); else setTimeout(probe, 400);
            });
          };
          probe();
          return;
        }
        setTimeout(next, st.ms || 800);
        return;
      }
      if (!tabId) { log.push({ step: i, err: "没有目标标签页，先写一步 open" }); next(); return; }
      var target = { tabId: tabId };
      if (st.type === "type") {
        chrome.scripting.executeScript({ target: target, func: function (sel, text, submit) {
          var el = document.querySelector(sel);
          if (!el) return { ok: false, err: "找不到 " + sel };
          el.focus();
          if (el.isContentEditable) {
            el.textContent = text;
            el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
          } else {
            var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(proto, "value").set.call(el, text);
            el.dispatchEvent(new Event("input", { bubbles: true }));
          }
          if (submit) el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true }));
          return { ok: true };
        }, args: [st.selector || "textarea", st.text || "", !!st.submit] }, after);
        return;
      }
      if (st.type === "click") {
        chrome.scripting.executeScript({ target: target, func: function (sel) { var el = document.querySelector(sel); if (!el) return { ok: false, err: "找不到 " + sel }; el.click(); return { ok: true }; }, args: [st.selector || ""] }, after);
        return;
      }
      if (st.type === "key") {
        chrome.scripting.executeScript({ target: target, func: function (sel, key) { var el = sel ? document.querySelector(sel) : document.activeElement; if (!el) return { ok: false, err: "找不到 " + sel }; el.dispatchEvent(new KeyboardEvent("keydown", { key: key, code: key, keyCode: 13, which: 13, bubbles: true })); el.dispatchEvent(new KeyboardEvent("keyup", { key: key, code: key, keyCode: 13, which: 13, bubbles: true })); return { ok: true }; }, args: [st.selector || "", st.key || "Enter"] }, after);
        return;
      }
      if (st.type === "js") {
        chrome.scripting.executeScript({ target: target, world: "MAIN", func: function (code) { try { var r = (0, eval)(code); return { ok: true, value: String(r === undefined ? "" : r) }; } catch (e) { return { ok: false, err: String(e && e.message || e) }; } }, args: [String(st.code || "")] }, after);
        return;
      }
      log.push({ step: i, err: "未知步骤类型：" + st.type }); next();
    }
    next();
  }
  function runScript(sc) {
    if (!sc || !sc.steps || !sc.steps.length) { toast("脚本没有步骤"); return; }
    if (sc.steps[0] && Array.isArray(sc.steps[0].steps) && !sc.steps[0].type) {
      toast("这个脚本存的是脚本列表，不是步骤。请删除后重新用「AI 导入」或「同步脚本文件」");
      return;
    }
    toast("脚本开始运行…");
    runStepsLocal(sc);
  }
      return { run: runScript, runSteps: runStepsLocal };
    }
  };
})();
