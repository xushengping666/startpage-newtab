/*
 * 书签导入模块。
 *
 * 职责：
 * - 读取浏览器书签栏前 12 个链接；
 * - 跳过 Dock 里已存在的 URL；
 * - 追加到 S.shortcuts，持久化并重绘 Dock、打开设置面板。
 *
 * 依赖 ctx：S、SP（toast/paintDock/openPanel）、persist、hasUrl。
 * 对外：init(ctx) -> { importFromBar() }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.bookmarks = {
    init: function (ctx) {
      var S = ctx.S, SP = ctx.SP, persist = ctx.persist, hasUrl = ctx.hasUrl;

      function importFromBar() {
        if (!(window.chrome && chrome.bookmarks)) { SP.toast("只在扩展模式下可用"); return; }
        chrome.bookmarks.getTree(function (tree) {
          var bar = tree[0].children && tree[0].children[0];
          var list = (bar && bar.children || []).filter(function (n) { return n.url; }).slice(0, 12);
          if (!list.length) { SP.toast("书签栏是空的"); return; }
          var added = 0;
          list.forEach(function (n) {
            if (hasUrl && hasUrl(n.url)) return;
            S.shortcuts.push({ name: (n.title || "书签").slice(0, 10), url: n.url });
            added++;
          });
          persist(); SP.paintDock(); SP.openPanel();
          SP.toast(added ? "已导入 " + added + " 个书签" : "这些书签都已存在");
        });
      }

      return { importFromBar: importFromBar };
    }
  };
})();
