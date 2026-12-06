/*
 * 组件模板（不加载到 index.html，复制后改名使用）。
 *
 * 用法：
 * 1. 复制为 modules/<name>.js；
 * 2. 改 register 的 name、meta.label、init 内的 DOM / 逻辑；
 * 3. 在 index.html 中于 app.js 之前加载（定义型模块），或按自执行模块放 app.js 之后；
 * 4. 在 app.js / extra.js 的初始化处调用 SPModules.<name>.init(ctx)；
 * 5. 样式：共用样式放 styles/components.css，样式专属覆盖放 styles/style1/2/3。
 *
 * 样式二示例（只对样式二显示）：
 *   body.mode-simple .sp-example { ... }
 * 样式一/二共用：
 *   html:not(.ui-test) .sp-example { ... }
 * 样式三：
 *   html.ui-test .sp-example { ... }
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.register("example", {
    meta: {
      label: "示例组件",
      description: "复制本文件后修改；用于演示 init(ctx) / debug() / 样式挂载"
    },
    init: function (ctx) {
      var S = ctx.S, SP = ctx.SP, $ = ctx.$;

      /* 组件 DOM：优先复用 index.html 的容器；没有就动态创建 */
      var root = document.getElementById("spExample");
      if (!root) {
        root = document.createElement("div");
        root.id = "spExample";
        root.className = "sp-example";
        (document.querySelector(".ui") || document.body).appendChild(root);
      }

      function render() {
        /* 读取 S 或本机数据，渲染组件内容 */
        root.textContent = "";
        var box = document.createElement("div");
        box.className = "sp-example-inner";
        box.textContent = "示例组件";
        root.appendChild(box);
      }

      function bind() {
        /* 组件事件；需要保存时调用 SP.save() */
      }

      var api = {
        render: render,
        debug: function () {
          return {
            visible: !!root && root.offsetParent !== null,
            text: root ? root.textContent.slice(0, 40) : ""
          };
        }
      };

      this.api = api;
      bind();
      render();
      return api;
    },
    debug: function () {
      return this.api && this.api.debug ? this.api.debug() : null;
    }
  });
})();
