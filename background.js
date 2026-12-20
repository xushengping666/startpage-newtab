/* 随浏览器启动：通过原生消息（Native Messaging）拉起 SPBridge，浏览器关闭时由 Chrome 结束它 */
var nativePort = null;
var nativeErr = "";
function pushThreads() {
  try {
    chrome.storage.local.get("spDownloader", function (r) {
      var th = (r && r.spDownloader && r.spDownloader.threads) || 8;
      if (nativePort) { try { nativePort.postMessage({ threads: th }); } catch (e) {} }
      /* HTTP 兜底：普通实例占用 6806 时 native 推送无效 */
      try { fetch("http://127.0.0.1:6806/config?threads=" + encodeURIComponent(th), { cache: "no-store" }).catch(function () {}); } catch (e) {}
    });
  } catch (e) {}
}

function pushDir() {
  if (!nativePort) return;
  try {
    chrome.storage.local.get("spDownloader", function (r) {
      var d = (r && r.spDownloader && r.spDownloader.dir) || "";
      try { nativePort.postMessage({ dir: d }); } catch (e) {}
    });
  } catch (e) {}
}

function openDownloadFolder() {
  ensureNativeHost();
  setTimeout(function () {
    if (nativePort) {
      try { nativePort.postMessage({ openFolder: true }); return; } catch (e) {}
    }
    try { chrome.downloads.showDefaultFolder(); } catch (e) {}
  }, 500);
}

chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
  if (!msg || !msg.type) return;
  if (msg.type === "sp-open-dl-folder") {
    openDownloadFolder();
    return;
  }
  // 强制启动
  if (msg.type === "sp-force-start") {
    nativePort = null;
    nativeErr = "";
    var okStart = ensureNativeHost();
    setTimeout(function () {
      fetch("http://127.0.0.1:6806/ping", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) { sendResponse({ ok: true, info: j.threads + " 线程 · " + j.dir }); })
        .catch(function () { sendResponse({ ok: false, err: nativeErr || (okStart ? "宿主已连接但无响应" : "connectNative 失败") }); });
    }, 1500);
    return true;
  }
  // 页面加载时确保宿主在线
  if (msg.type === "sp-ensure-host") {
    var ok0 = ensureNativeHost();
    pushThreads();   // 立即走 HTTP 兜底，不依赖 nativePort
    setTimeout(function () { sendResponse({ ok: !!nativePort, err: nativeErr, started: ok0 }); }, 900);
    return true;
  }
  // 自检
  if (msg.type === "sp-self-check") {
    ensureNativeHost();
    setTimeout(function () { sendResponse({ ok: !!nativePort, err: nativeErr || "无错误信息" }); }, 900);
    return true;
  }
});

/* 清理浏览器里残留的“已取消/中断”下载记录：否则浏览器重启或扩展重载时，
   Chrome 可能重试这些条目，扩展又会把它们转发给下载器，表现为“疯狂下载” */
function purgeInterruptedDownloads() {
  try {
    chrome.downloads.search({ state: "interrupted" }, function (items) {
      (items || []).forEach(function (it) {
        try { chrome.downloads.erase({ id: it.id }); } catch (e) {}
      });
      if (items && items.length) console.log("[下载接管] 清理中断记录:", items.length);
    });
  } catch (e) {}
}
purgeInterruptedDownloads();

function ensureNativeHost() {
  if (nativePort) return true;
  var ids = ["com.spbridge.bridge", "com.pclbridge.bridge"];
  for (var i = 0; i < ids.length; i++) {
    var p = null;
    try {
      p = chrome.runtime.connectNative(ids[i]);
      if (chrome.runtime.lastError) {
        nativeErr = chrome.runtime.lastError.message || "";
        try { p.disconnect(); } catch (e0) {}
        continue;
      }
      nativePort = p;
      p.onDisconnect.addListener(function () {
        nativeErr = (chrome.runtime.lastError && chrome.runtime.lastError.message) || "连接已断开";
        if (nativePort === p) nativePort = null;
        setTimeout(function () { try { ensureNativeHost(); } catch (e) {} }, 1500);
      });
      setTimeout(function () { pushThreads(); pushDir(); }, 300);
      return true;
    } catch (e) { nativeErr = e.message || String(e); }
  }
  return false;
}
chrome.storage.onChanged.addListener(function (ch, area) {
  if (area === "local" && ch.spDownloader) pushThreads();
});
function cleanOldNotifications() {
  try {
    chrome.notifications.getAll(function (all) {
      Object.keys(all || {}).forEach(function (id) {
        if (id.indexOf("pcl") === 0) { try { chrome.notifications.clear(id); } catch (e) {} }
      });
    });
  } catch (e) {}
}
function onLifecycleBoot() {
  purgeInterruptedDownloads();
  cleanOldNotifications();
  ensureNativeHost();
}
chrome.runtime.onStartup.addListener(onLifecycleBoot);
chrome.runtime.onInstalled.addListener(onLifecycleBoot);
try {
  chrome.tabs.onCreated.addListener(function () { ensureNativeHost(); });
  chrome.tabs.onActivated.addListener(function () { ensureNativeHost(); });
  chrome.windows.onFocusChanged.addListener(function () { ensureNativeHost(); });
} catch (e) {}

/* 下载进度通知 */
function fmtSize(n) {
  n = Number(n) || 0;
  if (n <= 0) return "未知大小";
  if (n >= 1073741824) return (n / 1073741824).toFixed(2) + " GB";
  if (n >= 1048576) return (n / 1048576).toFixed(1) + " MB";
  if (n >= 1024) return (n / 1024).toFixed(0) + " KB";
  return n + " B";
}

var __doneQ = [], __doneTimer = null;
function notifyDone(name, sizeText) {
  __doneQ.push({ name: name, size: sizeText });
  if (__doneTimer) return;
  __doneTimer = setTimeout(function () {
    var items = __doneQ; __doneQ = []; __doneTimer = null;
    if (!items.length) return;
    try { chrome.notifications.clear("pcl-done"); } catch (e) {}
    /* 每次完成用唯一 ID：固定 ID 在 Windows 通知中心已存在时不会再次弹横幅 */
    var nid = "pcl-done-" + Date.now();
    try {
      if (items.length === 1) {
        chrome.notifications.create(nid, {
          type: "basic", iconUrl: "icon128.png",
          title: "下载完成",
          message: items[0].name + "  ·  " + items[0].size,
          priority: 1, requireInteraction: true
        });
      } else {
        chrome.notifications.create(nid, {
          type: "basic", iconUrl: "icon128.png",
          title: "下载完成 · " + items.length + " 个文件",
          message: items[0].name + " 等",
          priority: 1, requireInteraction: true
        });
      }
    } catch (e) {}
  }, 1500);
}

/* 解析 GitHub Release 下载 URL（支持 /releases/download/<tag>/<asset> 与 /releases/latest/download/<asset>） */
function parseGithubReleaseUrl(u) {
  if (!u) return null;
  var s = String(u).split("#")[0];
  var m = /^https?:\/\/(?:www\.)?github\.com\/([^\/]+)\/([^\/]+)\/releases\/download\/([^\/]+)\/(.+)$/i.exec(s);
  if (m) {
    var tagAndAsset = { owner: m[1], repo: m[2], tag: safeDecode(m[3]), asset: safeDecode(m[4].split("?")[0]) };
    return tagAndAsset;
  }
  m = /^https?:\/\/(?:www\.)?github\.com\/([^\/]+)\/([^\/]+)\/releases\/latest\/download\/(.+)$/i.exec(s);
  if (m) return { owner: m[1], repo: m[2], tag: null, asset: safeDecode(m[3].split("?")[0]) };
  return null;
}
function safeDecode(s) {
  try { return decodeURIComponent(s); } catch (e) { return String(s); }
}
function isSha256Digest(d) {
  return typeof d === "string" && /^sha256:[0-9a-f]{64}$/i.test(d);
}
/* 查询 GitHub 官方 digest 并回调；official 为 null 表示无法比对（非 GitHub/无 digest/API 失败/超时）。
   回调保证恰好执行一次。 */
function verifyGithubDigest(ghUrl, actualSha, cb) {
  var info = parseGithubReleaseUrl(ghUrl);
  if (!info || !actualSha) { cb(null); return; }
  var api = info.tag === null
    ? "https://api.github.com/repos/" + info.owner + "/" + info.repo + "/releases/latest"
    : "https://api.github.com/repos/" + info.owner + "/" + info.repo + "/releases/tags/" + encodeURIComponent(info.tag);
  var done = false;
  function finish(v) { if (done) return; done = true; cb(v); }
  var ctrl = new AbortController();
  var to = setTimeout(function () { try { ctrl.abort(); } catch (e) {} finish(null); }, 5000);
  fetch(api, { cache: "no-store", signal: ctrl.signal, headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) {
      if (!r.ok) { console.warn("[下载接管] GitHub API 不可用:", r.status); finish(null); return null; }
      return r.json();
    })
    .then(function (j) {
      if (!j || !Array.isArray(j.assets)) { finish(null); return; }
      var a = null;
      for (var i = 0; i < j.assets.length; i++) {
        if (j.assets[i] && j.assets[i].name === info.asset) { a = j.assets[i]; break; }
      }
      if (!a || !isSha256Digest(a.digest)) { if (!a) console.warn("[下载接管] 未找到 GitHub 资产:", info.asset); finish(null); return; }
      finish(a.digest.slice(7).toLowerCase());
    })
    .catch(function () { finish(null); })
    .finally(function () { clearTimeout(to); });
}

/* 解析 sha256sum / SHA256SUMS / BSD 格式；返回 { named, bare, lineCount }。
   named 只在与目标文件名精确匹配时返回；裸哈希由调用方决定是否接受（仅 sidecar 单行）。 */
function parseChecksumText(text, names) {
  var raw = String(text || "").replace(/^﻿/, "");
  var lines = raw.split(/\r?\n/);
  var want = {};
  (names || []).forEach(function (n) {
    if (!n) return;
    var b = String(n).replace(/\\/g, "/").split("/").pop();
    if (b) want[b.toLowerCase()] = 1;
  });
  var named = null, bare = [], lineCount = 0;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line || line.charAt(0) === "#") continue;
    lineCount++;
    var m = /^([0-9a-f]{64})\s+\*?(.+)$/i.exec(line);
    if (m) {
      var file = m[2].trim().replace(/\\/g, "/").split("/").pop();
      if (!named && file && want[file.toLowerCase()] === 1) named = m[1].toLowerCase();
      continue;
    }
    var b = /^SHA256\s*\((.+?)\)\s*=\s*([0-9a-f]{64})$/i.exec(line);
    if (b) {
      var file2 = b[1].trim().replace(/\\/g, "/").split("/").pop();
      if (!named && file2 && want[file2.toLowerCase()] === 1) named = b[2].toLowerCase();
      continue;
    }
    if (/^[0-9a-f]{64}$/i.test(line)) bare.push(line.toLowerCase());
  }
  return { named: named, bare: bare, lineCount: lineCount };
}

/* 探测同目录哈希文件：候选并行请求，总超时 5 秒，回调保证一次。
   候选顺序：每个基址先 <file>.sha256（sidecar），再目录 SHA256SUMS / SHASUMS256.txt。 */
function probeChecksum(baseUrls, names, cb) {
  var candidates = [], seen = {};
  function add(url, kind) { if (!seen[url]) { seen[url] = 1; candidates.push({ url: url, kind: kind }); } }
  (baseUrls || []).forEach(function (base) {
    if (!base) return;
    var u;
    try { u = new URL(base); } catch (e) { return; }
    if (!/^https?:$/.test(u.protocol)) return;
    u.search = ""; u.hash = "";
    var path = u.pathname || "";
    var baseName = path.split("/").pop();
    if (!baseName) return;
    var side = new URL(u.toString());
    side.pathname = path + ".sha256";
    add(side.toString(), "sidecar");
    var dir = path.slice(0, path.length - baseName.length);
    var sums = new URL(u.toString());
    sums.pathname = dir + "SHA256SUMS";
    add(sums.toString(), "sums");
    var sums2 = new URL(u.toString());
    sums2.pathname = dir + "SHASUMS256.txt";
    add(sums2.toString(), "sums");
  });
  if (!candidates.length) { cb(null, null); return; }
  var done = false;
  function finish(expected, label) { if (done) return; done = true; cb(expected, label); }
  var ctrl = new AbortController();
  var to = setTimeout(function () { try { ctrl.abort(); } catch (e) {} finish(null, null); }, 5000);
  var results = new Array(candidates.length).fill(null);
  Promise.all(candidates.map(function (c, idx) {
    return fetch(c.url, { cache: "no-store", signal: ctrl.signal })
      .then(function (r) {
        if (!r.ok) return null;
        var len = Number(r.headers.get("content-length"));
        if (len > 1024 * 1024) return null;
        return r.text().then(function (t) {
          if (t.length > 1024 * 1024) return null;
          var parsed = parseChecksumText(t, names);
          if (parsed.named) { results[idx] = { hash: parsed.named, label: c.url }; return; }
          if (c.kind === "sidecar" && parsed.bare.length === 1 && parsed.lineCount === 1) {
            results[idx] = { hash: parsed.bare[0], label: c.url };
          }
        });
      })
      .catch(function () {});
  })).then(function () {
    clearTimeout(to);
    for (var i = 0; i < results.length; i++) {
      if (results[i]) { finish(results[i].hash, results[i].label); return; }
    }
    finish(null, null);
  });
}

/* 从 URL 与文件名收集候选匹配名 */
function checksumNames(urls, file) {
  var names = [];
  function add(n) { if (n && names.indexOf(n) < 0) names.push(n); }
  (urls || []).forEach(function (u) {
    if (!u) return;
    try {
      var p = new URL(u).pathname || "";
      var raw = p.split("/").pop();
      if (!raw) return;
      add(raw);
      add(safeDecode(raw));
    } catch (e) {}
  });
  if (file) add(String(file).split(/[\\/]/).pop());
  return names;
}

/* 扩展回退下载的 URL：Edge 在 downloads.onCreated 时 byExtensionId 可能为空，
   仅靠它无法识别自己发起的下载，会被再次接管形成循环 */
function normUrl(u) {
  try { return new URL(u).href; } catch (e) { return String(u || ""); }
}
var fallbackAt = Object.create(null);
/* SPBridge 失败后把原 URL 重新交给浏览器下载；回退下载不再接管 */
function fallbackToBrowser(sourceUrl) {
  if (!sourceUrl) return;
  var now = Date.now();
  var key = normUrl(sourceUrl);
  fallbackAt[key] = now;
  for (var k in fallbackAt) if (now - fallbackAt[k] > 60000) delete fallbackAt[k];
  try {
    chrome.downloads.download({ url: sourceUrl, conflictAction: "uniquify" }, function (dlId) {
      if (chrome.runtime.lastError) console.warn("[下载接管] 回退浏览器下载失败:", chrome.runtime.lastError.message);
      else console.log("[下载接管] 已回退浏览器下载:", dlId);
    });
  } catch (e) {}
}

/* 接管成功后清理浏览器下载：若已意外完成，先删磁盘文件再删记录；否则 cancel 后立即 erase。
   注意：cancel 与 erase 必须连续发出，否则 Edge 会先显示“无法下载 - 网络问题”再移除条目。 */
function cancelBrowserDownload(id) {
  try {
    chrome.downloads.search({ id: id }, function (items) {
      var it = items && items[0];
      if (it && it.state === "complete") {
        try {
          chrome.downloads.removeFile(id, function () {
            void chrome.runtime.lastError;
            try { chrome.downloads.erase({ id: id }, function () { void chrome.runtime.lastError; }); } catch (e) {}
          });
          return;
        } catch (e) {}
      }
      try { chrome.downloads.cancel(id, function () { void chrome.runtime.lastError; }); } catch (e) {}
      try { chrome.downloads.erase({ id: id }, function () { void chrome.runtime.lastError; }); } catch (e) {}
    });
  } catch (e) {}
}

function trackDownload(id, fallbackName, mode, sourceUrl, ghUrl) {
  mode = mode || "done";   // done=仅完成 / steps=每25% / steps10=每10%
  if (!id) return;
  var tries = 0, fails = 0, seenTask = true, lastPct = -1, lastBucket = -1, lastDone = -1, lastTs = Date.now(), speed = 0, settled = false;
  function stopTracking() { settled = true; clearInterval(timer); }
  var timer = setInterval(function () {
    if (settled) return;
    tries++;
    if (tries > 3600) { stopTracking(); return; }
    fetch("http://127.0.0.1:6806/status", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (settled) return;
        fails = 0;
        var t = (j.tasks || []).filter(function (x) { return x.id === id; })[0];
        if (!t) {
          /* 任务从列表消失且从未完成：兜底交回浏览器下载 */
          if (tries > 4) { stopTracking(); if (seenTask) fallbackToBrowser(sourceUrl); }
          return;
        }
        seenTask = true;

        var name = String(t.file || fallbackName || "下载").split(/[\\/]/).pop();
        if (name.length > 46) name = name.slice(0, 43) + "…";
        var pct = Math.max(0, Math.min(100, Math.round(t.percent || 0)));
        var done = Number(t.done) || 0, total = Number(t.total) || 0;
        var now = Date.now();
        if (lastDone >= 0 && now > lastTs) {
          var inst = (done - lastDone) / ((now - lastTs) / 1000);
          speed = speed ? (speed * 0.6 + inst * 0.4) : inst;
        }
        lastDone = done; lastTs = now;

        var isErr = t.state && /失败|错误|fail|error/i.test(String(t.state));
        /* 只信 SPBridge 的 state，pct 四舍五入会把 99.5% 误判为完成 */
        var isDone = !isErr && t.state && String(t.state).indexOf("done") === 0;

        /* 失败状态必须先于完成判断：部分下载后失败时 done/total 可能异常 */
        if (isErr) {
          stopTracking();
          /* 下载器中途失败时浏览器下载已被取消，这里把原 URL 重新交给浏览器，
             避免用户无文件；回退下载由 fallbackAt 标记，不再被接管。 */
          fallbackToBrowser(sourceUrl);
          try {
            chrome.notifications.clear("pcl-" + id);
            chrome.notifications.create("pcl-err-" + id, {
              type: "basic", iconUrl: "icon128.png",
              title: "下载失败",
              message: name + "  ·  " + t.state,
              priority: 2
            }, function () {
              setTimeout(function () { try { chrome.notifications.clear("pcl-err-" + id); } catch (e) {} }, 6000);
            });
          } catch (e) {}
          return;
        }

        if (isDone) {
          stopTracking();
          try { chrome.notifications.clear("pcl-" + id); } catch (e) {}
          var sha = t.sha256 ? String(t.sha256) : "";
          var sizeText = fmtSize(total || done);
          if (!sha) { notifyDone(name, sizeText); return; }
          var shaLower = sha.toLowerCase();
          function hashMismatch(expected, source) {
            var label = source === "official" ? "官方" : "同目录校验文件";
            try {
              chrome.notifications.create("pcl-hash-" + id, {
                type: "basic", iconUrl: "icon128.png",
                title: "哈希不匹配（" + label + "）",
                message: name + " · 期望 " + expected.slice(0, 12) + "… / 实际 " + sha.slice(0, 12) + "…（建议删除并核对来源）",
                priority: 2, requireInteraction: true
              });
            } catch (e) {}
            console.warn("[下载接管] 哈希不匹配（" + label + "）", { expected: expected, actual: sha, file: t.file, url: ghUrl || sourceUrl });
          }
          function localProbe() {
            var names = checksumNames([ghUrl, sourceUrl], t.file);
            probeChecksum([ghUrl, sourceUrl], names, function (expected, label) {
              if (expected && expected !== shaLower) { hashMismatch(expected, "local"); return; }
              if (expected) {
                notifyDone(name, sizeText + " · 与同目录 " + String(label).split("/").pop() + " 一致");
                return;
              }
              notifyDone(name, sizeText + " · SHA256 " + sha.slice(0, 12));
            });
          }
          if (ghUrl && parseGithubReleaseUrl(ghUrl)) {
            verifyGithubDigest(ghUrl, sha, function (official) {
              if (official && official !== shaLower) { hashMismatch(official, "official"); return; }
              if (official) { notifyDone(name, sizeText + " · 官方 SHA256 匹配"); return; }
              /* GitHub API 无法比对（旧资产/限流/超时）：再尝试同目录校验文件 */
              localProbe();
            });
            return;
          }
          console.log("[下载接管] SHA-256 " + sha + "  " + name);
          localProbe();
          return;
        }

        var active = (j.tasks || []).filter(function (x) { return x.state === "downloading"; }).length;
        var step = mode === "steps10" ? 10 : 25;
        var bucket = Math.floor(pct / step);
        if (active > 2) return;   // 多个任务并行时只保留完成通知
        if (mode !== "done" && bucket !== lastBucket) {
          lastBucket = bucket;
          lastPct = pct;
          var line = fmtSize(done) + " / " + fmtSize(total) + (speed > 0 ? ("  ·  " + fmtSize(speed) + "/s") : "") + "  ·  " + (t.threads || "?") + " 线程";
          try {
            chrome.notifications.create("pcl-" + id, {
              type: "basic",
              iconUrl: "icon128.png",
              title: "下载中  " + pct + "%",
              message: name,
              contextMessage: line,
              priority: 0,
              requireInteraction: false
            });
          } catch (e) {}
        }
      })
      .catch(function () {
        /* 桥长时间不可达：已取消的浏览器下载无法自动恢复，用回退兜底。
           只认连续失败，避免慢下载中途一次状态抖动就误回退。 */
        if (settled) return;
        fails++;
        if (fails > 6) { stopTracking(); if (seenTask) fallbackToBrowser(sourceUrl); }
      });
  }, 700);
}

/* 下载接管：把浏览器下载转发给本地下载器（aria2 / qBittorrent） */

function getCfg() {
  return new Promise(function (res) {
    try {
      chrome.storage.local.get("spDownloader", function (r) {
        res((r && r.spDownloader) || { enabled: false, type: "aria2", endpoint: "http://127.0.0.1:6800/jsonrpc", token: "" });
      });
    } catch (e) { res({ enabled: false }); }
  });
}

function sendToAria2(cfg, url) {
  var body = { jsonrpc: "2.0", id: "sp", method: "aria2.addUri", params: [cfg.token ? ["token:" + cfg.token] : [], [url]] };
  return fetch(cfg.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(function (r) {
    if (!r.ok) throw new Error("aria2 HTTP " + r.status);
    return r.json();
  }).then(function (j) {
    /* 成功必须返回 GID；error 或空 result 都视为未接受任务 */
    if (!j || j.error || typeof j.result !== "string" || !j.result)
      throw new Error((j && j.error && j.error.message) || "aria2 未返回任务 ID");
    return j;
  });
}

function sendToPcl(cfg, url) {
  var base = "http://127.0.0.1:6806";   // 内置下载器固定端口
  var th = Math.max(1, Math.min(64, cfg.threads || 8));
  var dirPart = cfg.dir ? ("&dir=" + encodeURIComponent(cfg.dir)) : "";
  return fetch(base + "/add?url=" + encodeURIComponent(url) + "&threads=" + th + dirPart)
    .then(function (r) { return r.json(); });
}

/* qBittorrent 两代 API：≤5.1 成功为 "Ok."、失败为 200 + "Fails."；≥5.2 成功为 204/JSON、失败为非 2xx。
   只拒绝明确的 "Fails."，其余 2xx 视为成功。 */
function qbRejected(text) {
  return String(text || "").trim().toLowerCase() === "fails.";
}
function sendToQB(cfg, url) {
  return fetch(cfg.endpoint + "/api/v2/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "username=admin&password=" + encodeURIComponent(cfg.token || ""),
  }).then(function (r) {
    if (!r.ok) throw new Error("qBittorrent 登录 HTTP " + r.status);
    return r.text();
  }).then(function (t) {
    if (qbRejected(t)) throw new Error("qBittorrent 登录失败");
    var fd = new FormData();
    fd.append("urls", url);
    return fetch(cfg.endpoint + "/api/v2/torrents/add", { method: "POST", body: fd });
  }).then(function (r2) {
    if (!r2.ok) throw new Error("qBittorrent 添加 HTTP " + r2.status);
    return r2.text();
  }).then(function (t2) {
    if (qbRejected(t2)) throw new Error("qBittorrent 拒绝任务");
  });
}

async function handleDownload(item, cfg) {
  var url = item.finalUrl || item.url || "";
  if (cfg.type === "pcl") { ensureNativeHost(); pushThreads(); pushDir(); }
  if (!url || url.indexOf("data:") === 0 || url.indexOf("blob:") === 0) return false;
  try {
    if (cfg.type === "pcl") {
      var j = await sendToPcl(cfg, url);
      if (!j || j.ok === false || !j.id) {
        console.warn("[下载接管] 下载器未接受任务，保留浏览器下载:", url);
        return false;
      }
      /* 立即取消浏览器下载（不等 SPBridge 传输确认）：等待期间 Edge 下载项已显示，
         取消时会闪一下“无法下载”提示。SPBridge 后续失败由 trackDownload 回退重发。 */
      cancelBrowserDownload(item.id);
      console.log("[下载接管] 已转发:", url);
      var guessed = String(url).split("?")[0].split("/").pop();
      trackDownload(j.id, guessed, cfg.notify, url, item.url || "");
      return true;
    }
    if (cfg.type === "qb") {
      /* qB 对普通 http(s) 链接会“同步接受、异步失败”，无法跟踪；只接管种子链接 */
      var isTorrent = /\.torrent(?:[?#]|$)/i.test(url) || /\.torrent(?:[?#]|$)/i.test(item.url || "");
      if (!isTorrent) {
        console.log("[下载接管] qBittorrent 仅接管 .torrent 链接，保留浏览器下载:", url);
        return false;
      }
      await sendToQB(cfg, url);
    } else await sendToAria2(cfg, url);
    try { chrome.downloads.cancel(item.id); } catch (e) {}
    try { chrome.downloads.erase({ id: item.id }); } catch (e) {}
    console.log("[下载接管] 已转发:", url);
    return true;
  } catch (e) {
    console.warn("[下载接管] 转发失败，保留浏览器下载:", e && e.message);
    return false;
  }
}

var recentUrls = Object.create(null);
var recentStamps = [];
function urlThrottled(url) {
  var now = Date.now();
  var last = recentUrls[url];
  if (last && now - last < 8000) return true;         // 同一 URL 8 秒内只转发一次
  recentUrls[url] = now;
  recentStamps.push(now);
  while (recentStamps.length && now - recentStamps[0] > 5000) recentStamps.shift();
  if (recentStamps.length > 6) return true;            // 5 秒内超过 6 个，直接放行给浏览器
  return false;
}

chrome.downloads.onCreated.addListener(function (item) {
  try {
    if (!item || !item.id) return;
    if (item.state && item.state !== "in_progress") return;
    if (item.byExtensionId) return;                    // 扩展自己产生的下载不接管
  } catch (e) {}
  var u = item.finalUrl || item.url || "";
  var ku = normUrl(u), ki = item.url ? normUrl(item.url) : "";
  var fbAt = (ku && fallbackAt[ku]) || (ki && fallbackAt[ki]) || 0;
  if (fbAt && Date.now() - fbAt < 20000) {
    // Edge 的 onCreated 可能不带 byExtensionId；本扩展近期回退的下载直接放行给浏览器
    if (ku) delete fallbackAt[ku];
    if (ki) delete fallbackAt[ki];
    console.log("[下载接管] 跳过自身回退下载:", u.slice(0, 80));
    return;
  }
  getCfg().then(function (cfg) {
    if (!cfg || !cfg.enabled) return;
    if (u && urlThrottled(u)) { console.log("[下载接管] 限流跳过:", u.slice(0, 80)); return; }
    handleDownload(item, cfg);
  });
});

chrome.commands.onCommand.addListener(function (cmd) {
  if (cmd === "save-session") {
    spSnapshot(function (snap) {
      spGetSessions(function (list) {
        var name = new Date().toLocaleString("zh-CN", { hour12: false });
        list.unshift({ id: "s" + Date.now().toString(36), name: name, at: Date.now(), total: snap.total, windows: snap.windows });
        list = list.slice(0, 10);
        spSaveSessions(list, function () {
          try {
            chrome.notifications.create("sp-save-" + Date.now(), {
              type: "basic",
              iconUrl: chrome.runtime.getURL("icon128.png"),
              title: "会话已保存",
              message: snap.total + " 个标签已存入快照（新标签页左上角可恢复）"
            });
          } catch (e) {}
        });
      });
    });
    return;
  }

  function openFallbackTab() {
    try { chrome.tabs.create({ url: chrome.runtime.getURL("index.html") + "#menu" }); } catch (e) {}
  }
  if (cmd === "open-menu") {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var t = tabs && tabs[0];
      if (!t) return;
      var extBase = chrome.runtime.getURL("");
      function isOwnPage(u) {
        u = u || "";
        return u.indexOf(extBase) === 0 || /^(chrome|edge):\/\/newtab/i.test(u) || /^(chrome|edge):\/\/start/i.test(u);
      }
      function retryOwn(times) {
        chrome.tabs.sendMessage(t.id, { type: "sp-open-menu" }, function () {
          if (!chrome.runtime.lastError) return;
          if (times > 0) setTimeout(function () { retryOwn(times - 1); }, 600);
        });
      }
      // 1) 页面里已有菜单 → 直接显示
      chrome.tabs.sendMessage(t.id, { type: "sp-open-menu" }, function () {
        if (!chrome.runtime.lastError) return;
        // 2) 新标签页 / 自己页面：等加载完再试，绝不跳转
        if (isOwnPage(t.url) || isOwnPage(t.pendingUrl)) { retryOwn(1); return; }
        // 3) 普通网页：注入 menu.js，它注入后会自己弹出，不需要再发消息
        chrome.scripting.executeScript({ target: { tabId: t.id }, files: ["menu.js"] }, function () {
          // 注入失败（edge:// 等）就什么也不做，不新开标签
          void chrome.runtime.lastError;
        });
      });
    });
    return;
  }
  if (cmd !== "toggle-dock") return;
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (!tabs || !tabs[0]) return;
    chrome.tabs.sendMessage(tabs[0].id, { type: "sp-toggle-dock" }, function () { void chrome.runtime.lastError; });
  });
});
// 供内容脚本（全局 Dock / 菜单）读取收藏夹
try {
  chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
    if (!m || m.type !== "sp-get-bookmarks") return;
    try {
      chrome.bookmarks.getTree(function (tree) {
        var out = [];
        function walk(n, path) {
          if (!n) return;
          if (n.url && /^https?:/i.test(n.url)) { out.push({ name: (n.title || "").trim().slice(0, 60), url: n.url, dir: path.length ? path.join(" / ") : "收藏夹栏" }); return; }
          var p = path;
          if (n.id === "1") p = ["收藏夹栏"];
          else if (n.id === "2") p = ["其他收藏夹"];
          else if (n.title) p = path.concat(n.title);
          (n.children || []).forEach(function (c) { walk(c, p); });
        }
        ((tree && tree[0] && tree[0].children) || []).forEach(function (c) { walk(c, []); });
        sendResponse({ ok: true, items: out.slice(0, 500) });
      });
    } catch (e) { sendResponse({ ok: false, error: String(e), items: [] }); }
    return true;
  });
} catch (e) {}

// 供内容脚本批量取收藏图标（走浏览器图标缓存，转成 dataURL）
try {
  chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
    if (!m || m.type !== "sp-icons" || !m.urls) return;
    var urls = m.urls.slice(0, 80);
    var out = {}, left = urls.length;
    if (!left) { sendResponse({ icons: out }); return true; }
    urls.forEach(function (u) {
      var fu = chrome.runtime.getURL("/_favicon/?pageUrl=" + encodeURIComponent(u) + "&size=32");
      fetch(fu).then(function (r) { return r.ok ? r.blob() : Promise.reject(); }).then(function (b) {
        return b.arrayBuffer().then(function (buf) {
          var bytes = new Uint8Array(buf), bin = "";
          for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
          out[u] = "data:" + (b.type || "image/png") + ";base64," + btoa(bin);
        });
      }).catch(function () {}).then(function () {
        if (--left === 0) sendResponse({ icons: out });
      });
    });
    return true;
  });
} catch (e) {}

/* ---------------- 剪贴板历史（窗口聚焦时捕获，存入 storage） ---------------- */
function pushClipItem(text) {
  text = String(text || "").slice(0, 2000);
  if (!text.trim()) return;
  try {
    chrome.storage.local.get("spClipHist", function (r) {
      var list = (r && r.spClipHist) || [];
      if (list[0] && list[0].t === text) return;
      list = [{ t: text, at: Date.now() }].concat(list.filter(function (x) { return x.t !== text; })).slice(0, 20);
      chrome.storage.local.set({ spClipHist: list });
    });
  } catch (e) {}
}
try {
  chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
    if (!m) return;
    if (m.type === "sp-clip-item") { pushClipItem(m.text); return; }
    if (m.type === "sp-clip-clear") {
      try { chrome.storage.local.set({ spClipHist: [] }); } catch (e) {}
      sendResponse && sendResponse({ ok: true });
      return true;
    }
  });
} catch (e) {}

/* ---------------- 会话快照 ---------------- */
function spGetSessions(cb) {
  try { chrome.storage.local.get("spSessions", function (r) { cb((r && r.spSessions) || []); }); }
  catch (e) { cb([]); }
}
function spSaveSessions(list, cb) {
  try { chrome.storage.local.set({ spSessions: list }, function () { cb && cb(); }); }
  catch (e) { cb && cb(); }
}
function spSnapshot(cb) {
  try {
    chrome.windows.getAll({ populate: true }, function (wins) {
      var windows = [];
      (wins || []).forEach(function (w) {
        var tabs = (w.tabs || []).filter(function (t) {
          return t && t.url && /^(https?|file):/i.test(t.url) && !/^https?:\/\/(localhost|127\.0\.0\.1):\d+\/index\.html/i.test(t.url);
        }).map(function (t) {
          return { url: t.url, title: (t.title || "").slice(0, 120), pinned: !!t.pinned, active: !!t.active };
        });
        if (tabs.length) windows.push({ tabs: tabs });
      });
      var total = windows.reduce(function (n, w) { return n + w.tabs.length; }, 0);
      cb({ windows: windows, total: total });
    });
  } catch (e) { cb({ windows: [], total: 0 }); }
}
try {
  chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
    if (!m) return;
    if (m.type === "sp-session-list") {
      spGetSessions(function (list) { sendResponse({ ok: true, sessions: list }); });
      return true;
    }
    if (m.type === "sp-session-save") {
      spSnapshot(function (snap) {
        spGetSessions(function (list) {
          var name = m.name || new Date().toLocaleString("zh-CN", { hour12: false });
          var item = { id: "s" + Date.now().toString(36), name: name, at: Date.now(), total: snap.total, windows: snap.windows };
          list.unshift(item);
          list = list.slice(0, 10);
          spSaveSessions(list, function () { sendResponse({ ok: true, item: item, sessions: list }); });
        });
      });
      return true;
    }
    if (m.type === "sp-session-delete") {
      spGetSessions(function (list) {
        list = list.filter(function (s) { return s.id !== m.id; });
        spSaveSessions(list, function () { sendResponse({ ok: true, sessions: list }); });
      });
      return true;
    }
    if (m.type === "sp-session-rename") {
      spGetSessions(function (list) {
        list = list.map(function (s) { if (s.id === m.id && m.name) s.name = String(m.name).slice(0, 80); return s; });
        spSaveSessions(list, function () { sendResponse({ ok: true, sessions: list }); });
      });
      return true;
    }
    if (m.type === "sp-session-restore") {
      spGetSessions(function (list) {
        var s = m.id ? list.filter(function (x) { return x.id === m.id; })[0] : list[0];
        if (!s) { sendResponse({ ok: false, error: "没有可恢复的会话" }); return; }
        var urls = [];
        (s.windows || []).forEach(function (w) {
          (w.tabs || []).forEach(function (t) { if (t && t.url) urls.push(t.url); });
        });
        if (!urls.length) { sendResponse({ ok: false, error: "快照是空的" }); return; }
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
          var cur = tabs && tabs[0];
          if (!cur) { sendResponse({ ok: false, error: "没有当前标签页" }); return; }
          // 在当前标签页打开第一个网址，其余依次作为新标签（不新建窗口）
          chrome.tabs.update(cur.id, { url: urls[0], active: true }, function () {
            if (chrome.runtime.lastError) { sendResponse({ ok: false, error: chrome.runtime.lastError.message }); return; }
            var left = urls.length - 1, failed = 0;
            if (!left) { sendResponse({ ok: true, restored: 1, failed: 0 }); return; }
            urls.slice(1).forEach(function (u) {
              chrome.tabs.create({ url: u, active: false }, function () {
                if (chrome.runtime.lastError) failed++;
                if (--left === 0) sendResponse({ ok: failed === 0, restored: urls.length - failed, failed: failed });
              });
            });
          });
        });
      });
      return true;
    }
  });
} catch (e) {}

/* ---------------- 稍后阅读 ---------------- */
function spGetRL(cb) {
  try { chrome.storage.local.get("spReadLater", function (r) { cb((r && r.spReadLater) || []); }); }
  catch (e) { cb([]); }
}
function spSaveRL(list, cb) {
  try { chrome.storage.local.set({ spReadLater: list }, function () { cb && cb(); }); }
  catch (e) { cb && cb(); }
}
function spAddRL(url, title, cb) {
  if (!url || !/^https?:/i.test(url)) { cb && cb(false); return; }
  spGetRL(function (list) {
    list = list.filter(function (x) { return x.url !== url; });
    list.unshift({ id: "r" + Date.now().toString(36), url: url, title: (title || url).slice(0, 140), at: Date.now() });
    list = list.slice(0, 200);
    spSaveRL(list, function () { cb && cb(true); });
  });
}
try {
  chrome.runtime.onMessage.addListener(function (m, sender, sendResponse) {
    if (!m) return;
    if (m.type === "sp-readlater-list") { spGetRL(function (l) { sendResponse({ ok: true, items: l }); }); return true; }
    if (m.type === "sp-readlater-add") { spAddRL(m.url, m.title, function (ok) { sendResponse({ ok: ok }); }); return true; }
    if (m.type === "sp-readlater-remove") {
      spGetRL(function (l) { spSaveRL(l.filter(function (x) { return x.id !== m.id; }), function () { sendResponse({ ok: true }); }); });
      return true;
    }
    if (m.type === "sp-readlater-clear") { spSaveRL([], function () { sendResponse({ ok: true }); }); return true; }
  });
} catch (e) {}

try {
  chrome.commands.onCommand.addListener(function (cmd) {
    if (cmd !== "read-later") return;
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      var t = tabs && tabs[0];
      if (!t) return;
      spAddRL(t.url, t.title, function (ok) {
        try {
          chrome.notifications.create("sp-read-" + Date.now(), {
            type: "basic",
            iconUrl: chrome.runtime.getURL("icon128.png"),
            title: ok ? "已记录到便签" : "无法加入稍后阅读",
            message: ok ? (t.title || t.url).slice(0, 80) : "当前页面不是普通网页"
          });
        } catch (e) {}
      });
    });
  });
} catch (e) {}
