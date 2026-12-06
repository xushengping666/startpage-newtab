/*
 * 模块注册表。
 *
 * 约定：
 * - 每个模块文件在 window.SPModules 上注册；
 * - 推荐使用 SPModules.register(name, def)，def 可带 meta / init(ctx) / debug()；
 * - init(ctx) 的返回值是该模块对外 API，模块可把它存到 def.api，供 debug() 读取；
 * - app.js / extra.js 负责调用 init(ctx) 并注入共享依赖。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.register = function (name, def) {
    M[name] = def || {};
    return M[name];
  };
  M.get = function (name) {
    return M[name] || null;
  };
  M.list = function () {
    return Object.keys(M).filter(function (k) {
      return k !== "register" && k !== "get" && k !== "list";
    });
  };
})();
