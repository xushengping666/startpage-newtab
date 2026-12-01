(function () {
  "use strict";

  /* 页面样式注册表：新增样式只改这里 + CSS，不再散落 if/else
     [S1] 样式一 / [S2] 样式二 / [S3] 样式三；CSS 注释使用同一标记 */
  var MODES = [
    // [S1] 样式一
    { id: "style1", label: "样式一", card: "mode1", bodyClass: "mode-simple", bodyOn: false, htmlClass: "ui-test", htmlOn: false, dockSizeKey: "dockSize",  dockVar: "--dock-icon-size" },
    // [S2] 样式二
    { id: "style2", label: "样式二", card: "mode2", bodyClass: "mode-simple", bodyOn: true,  htmlClass: "ui-test", htmlOn: false, dockSizeKey: "dockSize2", dockVar: "--dock-icon-size-2" },
    // [S3] 样式三
    { id: "style3", label: "样式三", card: "mode3", bodyClass: "mode-simple", bodyOn: false, htmlClass: "ui-test", htmlOn: true,  dockSizeKey: "dockSize3", dockVar: "--dock-icon-size-3" }
  ];

  /* 图标/按钮注册表：DOM 选择器与用途集中在这里 */
  var ICONS = {
    top: [
      { id: "scriptBtn", label: "脚本", selector: "#scriptBtn" },
      { id: "themeBtn",  label: "主题", selector: "#themeBtn" },
      { id: "gear",      label: "设置", selector: "#gear" }
    ],
    search: [
      { id: "engBtn", label: "搜索引擎", selector: "#engBtn" },
      { id: "clipBtn", label: "剪贴板", selector: "#clipBtn" }
    ],
    session: [
      { id: "sessBtn", label: "会话快照", selector: "#sessBtn" },
      { id: "sessMore", label: "更多会话", selector: "#sessMore" }
    ],
    dock: {
      tile: ".dock .tile",
      icon: ".dock .tile .icon",
      more: ".dock .morebtn",
      add: ".dock .addbtn",
      sizeVar1: "--dock-icon-size",
      sizeVar3: "--dock-icon-size-3",
      gapVar1: "--dock-gap",
      gapVar3: "--dock-gap-3",
      sizeSetting1: "dockSize",
      sizeSetting3: "dockSize3"
    },
    extension: {
      "16": "icon16.png", "32": "icon32.png", "48": "icon48.png", "128": "icon128.png"
    }
  };

  var THEMES = [
    { id: "light", label: "浅色", bodyClass: "light", bodyOn: true },
    { id: "dark", label: "深色", bodyClass: "light", bodyOn: false }
  ];
  var MONET = [
    { id: "monet-on", label: "取色开启", bodyClass: "monet-off", bodyOn: false },
    { id: "monet-off", label: "取色关闭", bodyClass: "monet-off", bodyOn: true }
  ];
  function matrix() {
    var out = [];
    MODES.forEach(function (m) {
      THEMES.forEach(function (t) {
        MONET.forEach(function (x) {
          out.push({
            key: m.id + "-" + t.id + "-" + x.id,
            style: m.id, theme: t.id, monet: x.id,
            bodyClass: (t.bodyOn ? "light " : "") + (x.bodyOn ? "monet-off" : ""),
            selector: (m.id === "style3" ? "html.ui-test" : "html:not(.ui-test)") +
              " body" + (m.bodyOn ? ".mode-simple" : "") +
              (t.bodyOn ? ".light" : ":not(.light)") +
              (x.bodyOn ? ".monet-off" : ":not(.monet-off)"),
            dockSizeKey: m.dockSizeKey, dockVar: m.dockVar
          });
        });
      });
    });
    return out;
  }
  window.SP_THEMES = THEMES;
  window.SP_MONET = MONET;
  window.SP_MATRIX = matrix();
  window.SP_MODES = MODES;
  window.SP_ICONS = ICONS;
  window.__spStyles = MODES;
  window.__spIcons = ICONS;
})();
