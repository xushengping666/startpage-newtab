/*
 * IndexedDB 资产存储模块（壁纸图片/视频与图标缓存）。
 *
 * 职责：
 * - 统一管理 startpage 数据库的 assets objectStore；
 * - 对外提供 open / reset / put / del / get / debug。
 *
 * 依赖：无（必须在 app.js 之前加载）。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  var __idbP = null;
  function idbOpen() {
    if (__idbP) return __idbP;
    __idbP = new Promise(function (resolve, reject) {
      function openWith(version) {
        var rq = version ? indexedDB.open("startpage", version) : indexedDB.open("startpage");
        rq.onupgradeneeded = function () {
          try { if (!rq.result.objectStoreNames.contains("assets")) rq.result.createObjectStore("assets"); } catch (e) {}
        };
        rq.onsuccess = function () {
          var db = rq.result;
          if (!db.objectStoreNames.contains("assets")) {
            var v = db.version + 1;
            try { db.close(); } catch (e) {}
            __idbP = null;
            openWith(v);
            return;
          }
          db.onversionchange = function () { try { db.close(); } catch (e) {} __idbP = null; };
          resolve(db);
        };
        rq.onerror = function () { __idbP = null; reject(rq.error || new Error("idb")); };
        rq.onblocked = function () { __idbP = null; reject(new Error("idb blocked：请关闭其他新标签页后重试")); };
      }
      try { openWith(0); } catch (e) { __idbP = null; reject(e); }
    });
    return __idbP;
  }
  function idbReset() { __idbP = null; }
  function idbPut(k, val) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("assets", "readwrite");
        tx.objectStore("assets").put(val, k);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { idbReset(); rej(tx.error); };
      });
    });
  }
  // 多个新标签页可能同时追加。读取数量、存入内容、更新数量必须在同一事务内完成。
  function appendIndexed(prefix, countKey, value) {
    return idbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction("assets", "readwrite");
        var store = tx.objectStore("assets");
        var read = store.get(countKey);
        var count;
        read.onsuccess = function () {
          var index = read.result === undefined ? 0 : read.result;
          if (!Number.isSafeInteger(index) || index < 0) { tx.abort(); return; }
          count = index + 1;
          store.put(value, prefix + index);
          store.put(count, countKey);
        };
        tx.oncomplete = function () { resolve(count); };
        tx.onabort = function () { reject(tx.error || new Error("append failed")); };
      });
    });
  }
  function idbDel(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("assets", "readwrite");
        tx.objectStore("assets").delete(k);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
      });
    });
  }

  function idbGet(k) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("assets", "readonly");
        var rq = tx.objectStore("assets").get(k);
        rq.onsuccess = function () { res(rq.result || null); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }
  var api = {
    open: idbOpen,
    reset: idbReset,
    put: idbPut,
    appendIndexed: appendIndexed,
    del: idbDel,
    get: idbGet,
    debug: function () { return { open: !!__idbP }; }
  };
  if (typeof M.register === "function") {
    M.register("idb", {
      meta: { label: "本地资产库", description: "IndexedDB startpage/assets 读写封装" },
      api: api,
      debug: api.debug
    });
  } else {
    M.idb = { api: api, debug: api.debug };
  }
})();
