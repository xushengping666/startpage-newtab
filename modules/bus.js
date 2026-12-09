// 轻量事件总线：模块间通过事件通信，不直接调用对方的全局函数。
// 由组合根 init 后注入需要通信的模块，避免新增 window 全局。
(function () {
  var M = window.SPModules = window.SPModules || {};

  M.bus = {
    init: function () {
      var map = Object.create(null);

      function on(type, fn) {
        if (!type || typeof fn !== "function") return function () {};
        (map[type] || (map[type] = [])).push(fn);
        return function () { off(type, fn); };
      }

      function off(type, fn) {
        var a = map[type];
        if (!a) return;
        var i = a.indexOf(fn);
        if (i >= 0) a.splice(i, 1);
      }

      function emit(type, payload) {
        var a = map[type];
        if (!a || !a.length) return;
        a.slice().forEach(function (fn) {
          try { fn(payload); } catch (e) {
            try { console.error("[bus] " + type, e); } catch (_) {}
          }
        });
      }

      return {
        on: on,
        off: off,
        emit: emit,
        debug: function () {
          var out = {};
          for (var k in map) out[k] = map[k].length;
          return out;
        }
      };
    }
  };
})();
