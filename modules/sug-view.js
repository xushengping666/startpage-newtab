// 搜索联想视图：只负责 .sug 的渲染、开合、键盘选中与删除折叠动画。
// 不读写 S / 历史数据；选择、删除、清空通过 handlers 回调交回 search 业务。
// 组合根注入：ctx.host（#sug）、ctx.handlers（onPick/onRemove/onClear）。
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.sugView = {
    init: function (ctx) {
      var host = ctx && ctx.host;
      var handlers = (ctx && ctx.handlers) || {};
      var items = [];
      var selIdx = -1;

      if (!host) {
        return {
          render: function () {}, close: function () {}, isOpen: function () { return false; },
          items: function () { return []; }, move: function () {}, selected: function () { return null; },
          debug: function () { return { missingHost: true }; }
        };
      }

      /* 点删除/清空时保持输入框焦点，避免 blur 定时器把联想框收起 */
      host.addEventListener("mousedown", function (ev) {
        if (ev.target.closest(".rm, .clr")) ev.preventDefault();
      });

      function esc(s) {
        return String(s == null ? "" : s).replace(/[<>&"]/g, function (c) {
          return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c];
        });
      }

      function open() { host.classList.add("on"); }
      function close() {
        host.classList.remove("on");
        items = [];
        selIdx = -1;
      }
      function isOpen() { return host.classList.contains("on"); }

      function mark() {
        Array.prototype.forEach.call(host.querySelectorAll(".it"), function (el, i) {
          el.classList.toggle("sel", i === selIdx);
        });
      }

      function reindex() {
        Array.prototype.forEach.call(host.querySelectorAll(".it"), function (row, idx) {
          row.dataset.i = idx;
          var rm = row.querySelector(".rm");
          if (rm) rm.dataset.rm = idx;
        });
      }

      /* 删除单行：先播折叠动画，再按 value 回调业务；DOM 已过期则不回调 */
      function removeRow(el, value) {
        if (el.dataset.removing) return;
        el.dataset.removing = "1";
        var cs = getComputedStyle(el);
        var h = el.getBoundingClientRect().height;
        var pt = parseFloat(cs.paddingTop) || 0;
        var pb = parseFloat(cs.paddingBottom) || 0;
        el.style.overflow = "hidden";
        el.style.pointerEvents = "none";
        el.animate([
          { height: h + "px", paddingTop: pt + "px", paddingBottom: pb + "px", opacity: 1, transform: "translateX(0)" },
          { height: "0px", paddingTop: "0px", paddingBottom: "0px", opacity: 0, transform: "translateX(-10px)" }
        ], { duration: 200, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
        setTimeout(function () {
          if (!el.isConnected) return;               // 列表已被重新渲染，旧行不再落地
          if (handlers.onRemove) handlers.onRemove(value);
          items = items.filter(function (x) { return x !== value; });
          selIdx = -1;
          mark();                                     // 删除后清掉残留的选中高亮
          if (!items.length) { close(); return; }    // 最后一行：先回调业务，再关闭
          el.remove();
          reindex();
        }, 200);
      }

      function render(kind, list, label) {
        items = (list || []).slice();
        selIdx = -1;
        if (!items.length) { close(); return; }
        var html = "";
        if (kind === "history") {
          html += '<div class="hd"><b>搜索历史</b><span class="clr" id="clrHis">清空</span></div>';
        } else {
          html += '<div class="hd"><b>搜索建议</b><span style="opacity:.6">' + esc(label) + '</span></div>';
        }
        items.forEach(function (s, i) {
          html += '<div class="it" data-i="' + i + '"><span class="tx">' + esc(s) + '</span>' +
                  (kind === "history" ? '<span class="rm" data-rm="' + i + '">&#10005;</span>' : '') + '</div>';
        });
        host.innerHTML = html;
        open();
        var clr = host.querySelector("#clrHis");
        if (clr) clr.onclick = function (ev) {
          ev.stopPropagation();
          if (handlers.onClear) handlers.onClear();
        };
        Array.prototype.forEach.call(host.querySelectorAll(".it"), function (el) {
          el.onclick = function (ev) {
            if (ev.target.dataset && ev.target.dataset.rm !== undefined) {
              ev.stopPropagation();
              var idx = parseInt(el.dataset.i, 10);
              removeRow(el, items[idx]);
              return;
            }
            var v = items[parseInt(el.dataset.i, 10)];
            if (handlers.onPick) handlers.onPick(v);
          };
        });
      }

      function move(delta) {
        if (!items.length) return;
        selIdx = Math.max(-1, Math.min(items.length - 1, selIdx + delta));
        mark();
      }

      function selected() {
        return selIdx >= 0 ? items[selIdx] : null;
      }

      return {
        render: render,
        close: close,
        isOpen: isOpen,
        items: function () { return items.slice(); },
        move: move,
        selected: selected,
        debug: function () {
          return { open: isOpen(), items: items.length, selected: selected() };
        }
      };
    }
  };
})();
