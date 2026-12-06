/*
 * 模块注册表。
 * 约定：每个模块文件只定义 SPModules.<name> = { init(ctx) }，
 * 不直接执行逻辑；由 extra.js 在初始化时调用 init(ctx)。
 * ctx 由 extra.js 提供：S、$、SP、persist、applyVars、toast 等。
 */
(function () {
  window.SPModules = window.SPModules || {};
})();
