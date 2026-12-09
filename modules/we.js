/*
 * Wallpaper Engine 模块（WebWallGL + 本机 SPBridge）。
 *
 * 职责：
 * - 读取本机 /we/list、构建壁纸选择器与预览；
 * - 挂载/切换/卸载 WE 场景，处理首帧、缓存帧、抓帧与启动静帧；
 * - WE 属性面板、帧栏、音频频谱、大场景授权；
 * - 向页面暴露 __spMountWe / __spUnmountWe / __spWE / __spWeDebug。
 *
 * 依赖 ctx：SP、S、mkRow（设置面板 WE 属性用）。
 * 对外：init(ctx) -> {}（自执行，全局入口挂到 window）。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  M.we = {
    init: function (ctx) {
  var SP = ctx.SP; if (!SP) return;
  var S = ctx.S;
  var bus = ctx.bus;
  var $ = function (id) { return document.getElementById(id); };
  var mkRow = ctx.mkRow;
  var weItems = [], weInst = null, weLoading = null, weMountToken = 0, weLastCover = "", weCurrentKey = "", weCurrentSize = 0, weCaptureTimer = 0, weLastFrame = "", weMountedId = "", weMountingId = "", weDiag = [], weListRetry = 0, weListTimer = 0, weListBusy = false;
  function weStatus(msg) { var el = $("weStatus"); if (el) el.textContent = msg || ""; }
  function weSnapshot() {
    try {
      if (weLastFrame) return weLastFrame;
      var stage = $("weStage");
      var bg = stage && stage.style.backgroundImage || "";
      var m = /url\(["']?(data:image\/[^"')]+)["']?\)/.exec(bg);
      if (m) return m[1];
    } catch (e) {}
    return "";
  }
  function weStartFade(data) {
    try { if (window.__weFadeEl) window.__weFadeEl.remove(); } catch (e) {}
    if (!data) return null;
    var img = document.createElement("img");
    img.id = "weFade"; img.src = data; img.alt = "";
    var stage = $("stage");
    if (!stage) return null;
    stage.appendChild(img);
    window.__weFadeEl = img;
    return img;
  }
  function weEndFade() {
    var img = window.__weFadeEl;
    if (!img) return;
    img.classList.add("out");
    setTimeout(function () { try { img.remove(); } catch (e) {} if (window.__weFadeEl === img) window.__weFadeEl = null; }, 620);
  }
  function weBlobUrl(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result || "")); };
      fr.onerror = function () { rej(fr.error); };
      fr.readAsDataURL(blob);
    });
  }
  function weCapturedKey(key) {
    if (!key) return true;
    if (!weCaptureDone) weCaptureDone = {};
    if (weCaptureDone[key]) return true;
    weCaptureDone[key] = true;
    return false;
  }
  function weSaveBootFrame(d) {
    /* 首帧占位保存完整画面，而不是缩略图；写入放到空闲时，避免抓帧当下阻塞 */
    if (!d) return;
    var write = function () {
      var id = window.__sp.S.weId || "";
      var im = new Image();
      im.onload = function () {
        /* 抓帧中间态可能是全黑/全透明（WebGL 缓冲尚未就绪）；
           丢弃这类帧，保留上一张有效缓存，避免 Monet 取色被带黑。 */
        try {
          var probe = document.createElement("canvas");
          probe.width = 16; probe.height = 16;
          var pg = probe.getContext("2d", { willReadFrequently: true });
          pg.drawImage(im, 0, 0, 16, 16);
          var pd = pg.getImageData(0, 0, 16, 16).data;
          var sum = 0, n = 0, opaque = 0;
          for (var i = 0; i < pd.length; i += 4) {
            sum += (0.2126 * pd[i] + 0.7152 * pd[i + 1] + 0.0722 * pd[i + 2]) / 255;
            if (pd[i + 3] > 8) opaque++;
            n++;
          }
          var lum = sum / n;
          if (opaque / n < 0.5 || lum < 0.02 || lum > 0.98) return;
        } catch (e) { return; }

        try {
          localStorage.setItem("sp.we.bootFrame", d);
          localStorage.setItem("sp.we.bootFrameId", id);
          localStorage.setItem("sp.we.bootFrameProps", JSON.stringify(wePropsFor(id)));
          /* 抓帧后刷新对比度：优先走事件，兼容旧的全局入口 */
          if (bus) bus.emit("wallpaper:changed", { mode: "we" });
          else if (window.__sp && window.__sp.refreshContrast) window.__sp.refreshContrast();
        } catch (e) {}
        /* 独立生成中图/缩略图：完整帧超配额也不影响首屏 */
        try {
          var mid = document.createElement("canvas");
          mid.width = 1600; mid.height = Math.max(400, Math.round(1600 * window.innerHeight / Math.max(1, window.innerWidth)));
          (function(ctx,src,W,H){var sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height;var s=Math.max(W/sw,H/sh),dw=sw*s,dh=sh*s;ctx.drawImage(src,(W-dw)/2,(H-dh)/2,dw,dh);})(mid.getContext("2d"),im,mid.width,mid.height);
          try {
            localStorage.setItem("sp.we.bootMid", mid.toDataURL("image/jpeg", .78));
            localStorage.setItem("sp.we.bootMidId", id);
          } catch (e) {}
        } catch (e) {}
        try {
          var c = document.createElement("canvas");
          c.width = 192; c.height = 108;
          (function(ctx,src){var sw=src.naturalWidth||src.width,sh=src.naturalHeight||src.height;var s=Math.max(192/sw,108/sh),dw=sw*s,dh=sh*s;ctx.drawImage(src,(192-dw)/2,(108-dh)/2,dw,dh);})(c.getContext("2d"),im);
          localStorage.setItem("sp.we.bootThumb", c.toDataURL("image/jpeg", .72));
          localStorage.setItem("sp.we.bootThumbId", id);
        } catch (e) {}
      };
      im.onerror = function () {};
      im.src = d;
    };
    if (window.requestIdleCallback) requestIdleCallback(write, { timeout: 5000 });
    else write();
  }
  function weCapture(inst, key) {
    if (!inst || !inst.canvas || key !== weCurrentKey || weCapturedKey(key)) return;
    var save = function (d) {
      if (!d || d.length <= 5000) return;
      weLastFrame = d;
      weFrameSet(key, d);
      weSaveBootFrame(d);
      var img = $("wePreview");
      if (img && window.__sp.S.weId === key.split(":")[0]) img.src = d;
    };
    if (typeof inst.capture === "function") {
      inst.capture({ type: "image/jpeg", quality: .82 }).then(weBlobUrl).then(save).catch(function () {});
      return;
    }
    /* 不再用同步 toDataURL；toBlob 编解码在后台线程之外执行 */
    if (inst.canvas.toBlob) {
      inst.canvas.toBlob(function (blob) {
        if (!blob) return;
        weBlobUrl(blob).then(save).catch(function () {});
      }, "image/jpeg", .82);
    }
  }
  var weCaptureDone = null;
  function wePropsFor(id) {
    if (!S.weProps) S.weProps = {};
    if (!S.weProps[id]) S.weProps[id] = {};
    return S.weProps[id];
  }
  function weScheduleFrameRefresh() {
    clearTimeout(weCaptureTimer);
    weCaptureTimer = setTimeout(function () {
      var key = weCurrentKey;
      if (weInst && weInst.canvas && key) {
        /* 等 SceneScript 完成一次可见重绘再抓 */
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            setTimeout(function () {
              if (weInst && weInst.canvas && key === weCurrentKey) {
                if (window.requestIdleCallback) requestIdleCallback(function () { weCapture(weInst, key); }, { timeout: 4000 });
                else weCapture(weInst, key);
              }
            }, Math.max(200, weCaptureDelay(window.__sp.S.weId) - 1500));
          });
        });
      }
    }, 700);
  }
  function weCaptureDelay(id) {
    var st = wePropsFor(id || window.__sp.S.weId);
    if (st && (st.bigb === false || st.promptbox === false || st.prompt === false)) return 1200;
    return 6000;
  }
  function wePerfOpts() {
    var q = window.__sp && window.__sp.S ? window.__sp.S.weQuality : "high";
    var dpr = window.devicePixelRatio || 1;
    if (q === "low") return { renderDpr: 1, sceneFps: 30 };
    if (q === "medium") return { renderDpr: Math.min(dpr, 1.25), sceneFps: 30 };
    return { renderDpr: Math.min(dpr, 1.5), sceneFps: 30 };
  }
  function weQualityOpts() {
    var q = window.__sp && window.__sp.S ? window.__sp.S.weQuality : "high";
    if (q === "low") return { antiAliasing: "off", particles: "low", postProcessing: "off" };
    if (q === "medium") return { antiAliasing: "off", particles: "medium", postProcessing: "medium" };
    return { antiAliasing: "off", particles: "high", postProcessing: "high" };
  }
  var weAudioBarBackup = {};
  function weAppliedProps(id) {
    var st = wePropsFor(id), out = {};
    /* 音频条关闭：_01=0 或音频条开关关闭时，真正把场景音频条样式切到 0 */
    if (st && st.hrbigb2braudiobar2 !== undefined && st._01 !== undefined) {
      var audioOff = Number(st._01) === 0 || st.hrbigb === false;
      if (audioOff) {
        if (weAudioBarBackup[id] === undefined) weAudioBarBackup[id] = st.hrbigb2braudiobar2;
        st.hrbigb2braudiobar2 = "0";
      } else if (weAudioBarBackup[id] !== undefined) {
        st.hrbigb2braudiobar2 = weAudioBarBackup[id];
        delete weAudioBarBackup[id];
      }
    }
    Object.keys(st).forEach(function (k) {
      /* SceneScript 常把空字符串当成“没有值”并回退默认文字；用一个零宽字符占位 */
      out[k] = st[k] === "" ? "\u200b" : st[k];
    });
    return out;
  }
  function weApplyProps(user) {
    if (user) {
      weLastFrame = "";
      try { localStorage.removeItem("sp.we.bootFrame"); } catch (e) {}
      if (weCurrentKey) weFrameDel(weCurrentKey);
    }
    if (window.__sp.S.weId) weCurrentKey = weKey(window.__sp.S.weId, weCurrentSize);
    if (!weInst || !window.__sp.S.weId) return;
    var props = weAppliedProps(window.__sp.S.weId);
    var apply = function () { try { weInst.setProperties(props); } catch (e) {} };
    apply();
    /* 某些 SceneScript 在启动后还会重置一次属性，补几次确保提示框不被重新打开 */
    setTimeout(apply, 250);
    setTimeout(apply, 900);
    setTimeout(apply, 1800);
    weScheduleFrameRefresh();
  }
  function weHex(color) {
    var a = String(color || "").trim().split(/\s+/).map(Number);
    if (a.length < 3 || a.some(function (x) { return !isFinite(x); })) return "#000000";
    var h = function (x) { return ("0" + Math.max(0, Math.min(255, Math.round(x * 255))).toString(16)).slice(-2); };
    return "#" + h(a[0]) + h(a[1]) + h(a[2]);
  }
  function weRgb(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "0 0 0";
    var n = parseInt(m[1], 16);
    return ((n >> 16) / 255).toFixed(3) + " " + (((n >> 8) & 255) / 255).toFixed(3) + " " + ((n & 255) / 255).toFixed(3);
  }
  function wePropLabel(key, text) {
    var map = {
      schemecolor: "主题配色", audio: "音频监听", volume: "音量",
      playbackrate: "播放速度", alignment: "对齐方式", position: "位置",
      flip: "翻转", imagefilter: "图片筛选器", image_filter: "图片筛选器",
      showcolor: "显示颜色选项", show_color: "显示颜色选项", bigb: "提示框 Prompt box"
    };
    if (map[key]) return map[key];
    var plain = String(text || "")
      .replace(/<[^>]*>/g, " ")
      .replace(/&[a-z#0-9]+;/gi, " ")
      .replace(/\s+/g, " ").trim();
    if (/prompt\s*box/i.test(plain) || /提示框/i.test(plain)) return "提示框 Prompt box";
    if (plain) return plain.slice(0, 42);
    if (text && !/^ui_/.test(text)) return String(text).slice(0, 42);
    var tail = key.replace(/^ui_browse_properties_/i, "").replace(/_/g, " ");
    return tail || key;
  }
  function weImportWeProps(item) {
    if (!item || !item.id) return;
    fetch(weBase() + "/we/wprops?id=" + encodeURIComponent(item.id), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.props || window.__sp.S.weId !== item.id) return;
      var state = wePropsFor(item.id);
      var changed = false;
      Object.keys(j.props).forEach(function (k) {
        if (state[k] === undefined) { state[k] = j.props[k]; changed = true; }
      });
      if (!changed) return;
      try { SP.save(); } catch (e) {}
      buildWeProps(item);
      if (weInst) weApplyProps();
    }).catch(function () {});
  }
  function weInfoOnly(key, p) {
    var type = (p && p.type) || "";
    var text = String((p && p.text) || "") + " " + String((p && p.value) || "");
    var label = wePropLabel(key, p && p.text);
    if (/^(imgsrc|brahref|hrbigb|centerbigb|centerbbbr|bnight|pub$|statement$|regardingsponsorship$)/i.test(key)) return true;
    if (/ABOUT\s*ME|My\s*PayPal|赞助|声明|感谢|关注|主页|爱发电|paypal|patreon/i.test(text + " " + label)) return true;
    if (type === "text" || type === "textinput") {
      if (/<img|<a\s|https?:\/\//i.test(text) || String(text).length > 90) return true;
    }
    return false;
  }
  function buildWeProps(item) {
    var box = $("weProps");
    if (!box) return;
    box.innerHTML = "";
    box.className = "we-props";
    if (!item) { box.style.display = "none"; return; }
    fetch(weBase() + item.project + "project.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      if (window.__sp.S.weId !== item.id) return;
      var defs = (j && j.general && j.general.properties) || (j && j.properties) || {};
      var keys = Object.keys(defs).sort(function (a, b) { return (defs[a].order || 0) - (defs[b].order || 0); }).filter(function (k) { return !weInfoOnly(k, defs[k]); });
      if (!keys.length) { box.style.display = "none"; return; }
      var state = wePropsFor(item.id);
      box.innerHTML = "";
      var head = document.createElement("div");
      head.className = "we-props-head";
      var title = document.createElement("span");
      title.className = "we-props-title";
      title.textContent = "壁纸设置 · " + keys.length + " 项";
      var reset = document.createElement("button");
      reset.type = "button"; reset.className = "we-props-reset"; reset.textContent = "重置";
      reset.onclick = function () {
        try { S.weProps[item.id] = {}; SP.save(); } catch (e) {}
        buildWeProps(item);
        if (weInst) weApplyProps(true);
      };
      head.appendChild(title); head.appendChild(reset); box.appendChild(head);
      var search = document.createElement("input");
      search.type = "search"; search.className = "we-prop-search";
      search.placeholder = "搜索壁纸设置…";
      box.appendChild(search);
      search.oninput = function () {
        var q = search.value.trim().toLowerCase();
        box.querySelectorAll(".we-prop-section").forEach(function (sec) {
          var any = false;
          sec.querySelectorAll(".we-prop-row").forEach(function (r) {
            var show = !q || String(r.textContent || "").toLowerCase().indexOf(q) >= 0;
            r.style.display = show ? "" : "none";
            if (show) any = true;
          });
          sec.style.display = any ? "" : "none";
          if (q) sec.open = true;
        });
      };
      var section = box;
      keys.forEach(function (key) {
        var p = defs[key] || {};
        var type = p.type || "textinput";
        var val = state[key] !== undefined ? state[key] : p.value;
        if (type === "group") {
          var det = document.createElement("details");
          det.className = "we-prop-section";
          det.open = true;
          var sum = document.createElement("summary");
          sum.textContent = wePropLabel(key, p.text);
          det.appendChild(sum);
          box.appendChild(det);
          section = det;
          return;
        }
        var row = document.createElement("div");
        row.className = "we-prop-row" + (type === "textinput" || type === "text" ? " text" : "");
        var lab = document.createElement("span");
        lab.className = "we-prop-label";
        lab.textContent = wePropLabel(key, p.text);
        lab.title = lab.textContent;
        row.appendChild(lab);
        var ctl;
        if (type === "bool") {
          var sw = document.createElement("label"); sw.className = "we-switch";
          ctl = document.createElement("input"); ctl.type = "checkbox"; ctl.checked = !!val;
          var knob = document.createElement("span"); knob.className = "we-knob";
          sw.appendChild(ctl); sw.appendChild(knob);
          ctl.onchange = function () { state[key] = ctl.checked; SP.save(); weApplyProps(true); };
          row.appendChild(sw); section.appendChild(row); return;
        } else if (type === "slider") {
          var range = document.createElement("div"); range.className = "we-range";
          ctl = document.createElement("input"); ctl.type = "range";
          ctl.min = p.min != null ? p.min : 0; ctl.max = p.max != null ? p.max : 1;
          ctl.step = p.step != null ? p.step : 0.01; ctl.value = Number(val) || 0;
          var out = document.createElement("output"); out.textContent = ctl.value;
          ctl.oninput = function () { out.textContent = ctl.value; state[key] = Number(ctl.value); SP.save(); weApplyProps(true); };
          range.appendChild(ctl); range.appendChild(out);
          row.appendChild(range); section.appendChild(row); return;
        } else if (type === "color") {
          ctl = document.createElement("input"); ctl.type = "color"; ctl.value = weHex(val); ctl.className = "we-color";
          ctl.oninput = function () { state[key] = weRgb(ctl.value); SP.save(); weApplyProps(true); };
        } else if (type === "combo") {
          ctl = document.createElement("select"); ctl.className = "we-select";
          (p.options || []).forEach(function (o) {
            var op = document.createElement("option");
            if (Array.isArray(o)) { op.value = o[1]; op.textContent = o[0]; }
            else { op.value = o.value != null ? o.value : o; op.textContent = o.label || o.text || o.value || o; }
            ctl.appendChild(op);
          });
          ctl.value = val != null ? String(val) : "";
          ctl.onchange = function () { state[key] = ctl.value; SP.save(); weApplyProps(true); };
        } else {
          var longText = String(val == null ? "" : val).length > 48;
          ctl = document.createElement(longText ? "textarea" : "input");
          if (!longText) ctl.type = "text";
          else ctl.rows = 2;
          ctl.value = val != null && val !== "\u200b" ? val : "";
          var tw = document.createElement("div"); tw.className = "we-text-wrap";
          var hideBtn = document.createElement("button");
          hideBtn.type = "button"; hideBtn.className = "we-text-clear";
          var hidden = val === "\u200b" || String(ctl.value).trim() === "";
          var syncHide = function () {
            hideBtn.textContent = hidden ? "显示" : "隐藏";
            hideBtn.title = hidden ? "恢复自定义文字" : "隐藏这段文字";
            ctl.placeholder = hidden ? "已隐藏" : "";
          };
          syncHide();
          ctl.oninput = function () {
            state[key] = ctl.value;
            hidden = String(ctl.value).trim() === "";
            syncHide();
            SP.save(); weApplyProps(true);
          };
          hideBtn.onclick = function () {
            if (!hidden) {
              if (String(ctl.value).trim() !== "") tw.dataset.prev = ctl.value;
              hidden = true; ctl.value = ""; state[key] = "\u200b";
            } else {
              hidden = false;
              ctl.value = tw.dataset.prev || (p.value != null ? String(p.value) : "");
              state[key] = ctl.value;
            }
            syncHide(); SP.save(); weApplyProps(true);
          };
          tw.appendChild(ctl); tw.appendChild(hideBtn);
          row.appendChild(tw); section.appendChild(row); return;
        }
        row.appendChild(ctl); section.appendChild(row);
      });
      box.style.display = "";
    }).catch(function () { box.style.display = "none"; });
  }

  function wePreview(item) {
    var img = $("wePreview");
    if (!img) return;
    // 设置面板未开时不加载预览图，减少启动期请求与图片解码
    var mk = $("mask");
    if (!mk || !mk.classList.contains("on")) return;
    if (!item || !item.cover) { img.style.display = "none"; img.removeAttribute("src"); return; }
    img.style.display = "block";
    img.onerror = function () { img.style.display = "none"; };
    img.src = weBase() + item.cover;
    var pid = item.id;
    weFrameGet(weKey(pid, item.size)).then(function (frame) {
      if (frame && window.__sp.S.weId === pid) img.src = frame;
    });
  }
  function weBase() { return "http://127.0.0.1:6806"; }
  var weMediaTimer = 0;
  var weMediaSig = "", weMediaAt = 0;
  var weSpectrumTimer = 0;
  var weSpectrumBusy = false;
  var weSpectrumL = null, weSpectrumR = null;
  var weAudioActive = false;
  function weSyntheticAudio() {
    var t0 = performance.now();
    return {
      snapshot: function () {
        var t = (performance.now() - t0) / 1000;
        var L = [], R = [];
        for (var i = 0; i < 64; i++) {
          var f = i / 63;
          var base = Math.pow(1 - f, 2.1) * (0.45 + 0.3 * Math.sin(t * 2.1 + f * 5.2));
          var beat = Math.pow(Math.max(0, Math.sin(t * 4.6)), 10) * 0.32 * Math.exp(-f * 2.5);
          var v = Math.max(0, Math.min(1, base + beat + 0.025 * Math.sin(t * 13 + i)));
          L.push(v);
          R.push(v * (0.88 + 0.12 * Math.sin(t * 1.7 + i * 0.3)));
        }
        return { left: L, right: R };
      }
    };
  }
  function weSilentAudio() {
    var z = [];
    for (var i = 0; i < 64; i++) z.push(0);
    return { left: z.slice(), right: z.slice() };
  }
  function weStopSpectrum() {
    if (weSpectrumTimer) { clearInterval(weSpectrumTimer); weSpectrumTimer = 0; }
  }
  function weFetchSpectrum() {
    if (!weAudioActive || weSpectrumBusy || document.hidden) return;
    weSpectrumBusy = true;
    fetch(weBase() + "/audio/spectrum", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && Array.isArray(j.left)) {
        weSpectrumL = j.left;
        weSpectrumR = Array.isArray(j.right) ? j.right : j.left;
      }
    }).catch(function () {}).then(function () { weSpectrumBusy = false; });
  }
  function weStartSpectrum() {
    if (weSpectrumTimer) return;
    weFetchSpectrum();
    // 12.5Hz 足够；weAudioSource.snapshot 内已做时间常数平滑
    weSpectrumTimer = setInterval(weFetchSpectrum, 80);
  }
  /* 频谱数组更新 30fps，但场景可能每帧取 snapshot：
     这里做时间常数平滑并复用数组，避免阶梯感和每帧 slice 的 GC。 */
  var weAudL = new Float32Array(64), weAudR = new Float32Array(64);
  var weAudAt = 0, weAudInit = false;
  var weSilentSnapshot = { left: new Float32Array(64), right: new Float32Array(64) };
  function weAudioSource() {
    return {
      snapshot: function () {
        if (!weAudioActive || !weSpectrumL) return weSilentSnapshot;
        var now = performance.now();
        var dt = weAudAt ? Math.min(0.05, Math.max(0.001, (now - weAudAt) / 1000)) : 1;
        weAudAt = now;
        var k = weAudInit ? (1 - Math.exp(-dt * 22)) : 1;
        weAudInit = true;
        var srcL = weSpectrumL, srcR = weSpectrumR || weSpectrumL;
        for (var i = 0; i < 64; i++) {
          weAudL[i] += ((Number(srcL[i]) || 0) - weAudL[i]) * k;
          weAudR[i] += ((Number(srcR[i]) || 0) - weAudR[i]) * k;
        }
        return { left: weAudL, right: weAudR };
      }
    };
  }
  function weSyncMedia(inst) {
    if (!inst || !window.WebWallGL || !window.WebWallGL.createMediaSource) return;
    fetch(weBase() + "/nowplaying", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      weAudioActive = !!(j && j.ok && j.running && j.playing);
      if (weAudioActive) weStartSpectrum();
      else { weStopSpectrum(); weSpectrumL = null; weSpectrumR = null; }
      if (!weAudioActive) return;
      /* 只在歌曲/播放态/封面变化或每 8 秒更新进度，避免 2.5 秒重建媒体纹理造成规律卡顿 */
      var mediaSig = [j.title || "", j.artist || "", j.album || "", j.playing ? 1 : 0, j.cover ? 1 : 0, Math.floor((Number(j.pos) || 0) / 10)].join("|");
      var now = Date.now();
      if (mediaSig === weMediaSig && now - weMediaAt < 8000) return;
      weMediaSig = mediaSig;
      weMediaAt = now;
      var src = window.WebWallGL.createMediaSource({
        hasMedia: true,
        state: j.playing ? 1 : 2,
        title: j.title || "", artist: j.artist || "",
        album: j.album || "", albumArtist: j.artist || "",
        position: Number(j.pos) || 0, duration: Number(j.dur) || 0,
        hasThumbnail: !!j.cover
      });
      try { inst.setMedia(src); } catch (e) {}
    }).catch(function () {});
  }
  function weStartMedia(inst) {
    try { if (inst.setAudio) inst.setAudio(weAudioSource()); } catch (e) {}
    weSyncMedia(inst);
    clearInterval(weMediaTimer);
    // 纹理更新在 weSyncMedia 内有 8s 节流；轮询保持 5s，避免音频启停延迟过久
    weMediaTimer = setInterval(function () { if (!document.hidden && weInst === inst) weSyncMedia(inst); }, 5000);
  }
  function weCachedSource(item) {
    var base = weBase() + item.project;
    var pjPromise = null;
    function project() {
      if (!pjPromise) pjPromise = fetch(base + "project.json", { cache: "no-store" }).then(function (r) { return r.json(); });
      return pjPromise;
    }
    return {
      key: "sp-pkg:" + item.id + ":" + (item.size || 0),
      project: project,
      async scenePkg(signal) {
        var pj = await project();
        var file = pj && pj.file || "scene.pkg";
        if (/\.json$/i.test(file)) file = file.replace(/\.json$/i, ".pkg");
        var url = base + encodeURIComponent(file).replace(/%2F/gi, "/") + "?v=" + (item.size || 0);
        try {
          if (typeof caches === "undefined") throw new Error("no caches");
          var cache = await caches.open("sp-we-pkg-v1");
          var hit = await cache.match(url);
          if (hit) return new Uint8Array(await hit.arrayBuffer());
          var resp = await fetch(url, { signal: signal });
          if (!resp.ok) throw new Error("pkg " + resp.status);
          /* 先落 Cache API，再读回来，避免 2 份 ArrayBuffer 同时驻留 */
          var copy = resp.clone();
          try { await cache.put(url, copy); } catch (e) {}
          var saved = await cache.match(url);
          if (saved) return new Uint8Array(await saved.arrayBuffer());
          return new Uint8Array(await resp.arrayBuffer());
        } catch (e) {
          if (signal && signal.aborted) throw e;
          var r = await fetch(url, { signal: signal });
          if (!r.ok) throw new Error("pkg " + r.status);
          return new Uint8Array(await r.arrayBuffer());
        }
      }
    };
  }
  var weDB = null;
  function weDb() {
    if (weDB) return weDB;
    weDB = new Promise(function (res, rej) {
      try {
        var r = indexedDB.open("spWeFrames", 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore("frames"); } catch (e) {} };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      } catch (e) { rej(e); }
    });
    return weDB;
  }
  function weKey(id, size) {
    var st = wePropsFor(id);
    var raw = Object.keys(st).sort().map(function (k) { return k + "=" + JSON.stringify(st[k]); }).join("&");
    var h = 0;
    for (var i = 0; i < raw.length; i++) h = ((h << 5) - h + raw.charCodeAt(i)) | 0;
    return id + ":" + (size || 0) + ":" + (h >>> 0).toString(36);
  }
  function weFrameGet(key) {
    return weDb().then(function (db) {
      return new Promise(function (res) {
        try { var q = db.transaction("frames", "readonly").objectStore("frames").get(key); q.onsuccess = function () { res(q.result || ""); }; q.onerror = function () { res(""); }; } catch (e) { res(""); }
      });
    }).catch(function () { return ""; });
  }
  function weFrameDel(key) {
    weDb().then(function (db) {
      try { db.transaction("frames", "readwrite").objectStore("frames").delete(key); } catch (e) {}
    }).catch(function () {});
  }
  function weFrameSet(key, val) {
    weDb().then(function (db) {
      try { db.transaction("frames", "readwrite").objectStore("frames").put(val, key); } catch (e) {}
    }).catch(function () {});
  }

  function weSize(n) { n = Number(n) || 0; return n > 1024 * 1024 ? (n / 1048576).toFixed(n > 10485760 ? 0 : 1) + "MB" : (n > 1024 ? Math.round(n / 1024) + "KB" : ""); }
  var wePickBtn = null, wePicker = null, weGrid = null, weSearch = null;
  function weEnsurePicker() {
    if (wePicker) return;
    wePickBtn = $("wePickBtn");
    if (!wePickBtn) return;
    wePicker = document.createElement("div");
    wePicker.id = "wePicker";
    weSearch = document.createElement("input");
    weSearch.id = "weSearch"; weSearch.placeholder = "搜索壁纸…"; weSearch.type = "search";
    weGrid = document.createElement("div"); weGrid.id = "weGrid";
    wePicker.appendChild(weSearch); wePicker.appendChild(weGrid);
    document.body.appendChild(wePicker);
    weSearch.addEventListener("input", function () {
      var q = weSearch.value.trim().toLowerCase();
      weGrid.querySelectorAll(".we-card").forEach(function (c) {
        c.style.display = !q || String(c.dataset.search || "").indexOf(q) >= 0 ? "" : "none";
      });
    });
    wePicker.addEventListener("click", function (ev) {
      var card = ev.target.closest(".we-card"); if (!card) return;
      var sel = $("weSel"); if (!sel) return;
      sel.value = card.dataset.id;
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      weSyncPicker();
      card.classList.add("chosen");
      weClosePicker();
    });
    document.addEventListener("pointerdown", function (ev) {
      if (!wePicker || !wePicker.classList.contains("on")) return;
      if (wePicker.contains(ev.target) || wePickBtn.contains(ev.target)) return;
      weClosePicker();
    }, true);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") weClosePicker();
    });
    window.addEventListener("resize", weClosePicker);
    wePickBtn.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (wePicker.classList.contains("on")) { weClosePicker(); return; }
      weBuildGrid(); weOpenPicker();
    };
  }
  function weOpenPicker() {
    if (!wePicker || !wePickBtn) return;
    var r = wePickBtn.getBoundingClientRect();
    var w = Math.min(780, window.innerWidth - 24);
    wePicker.style.width = w + "px";
    wePicker.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
    wePicker.style.maxHeight = Math.min(0.68 * window.innerHeight, window.innerHeight - r.bottom - 16) + "px";
    var top = r.bottom + 8;
    if (top + 120 > window.innerHeight) top = Math.max(12, r.top - 120);
    wePicker.style.top = top + "px";
    wePicker.classList.remove("closing");
    wePicker.classList.add("on");
    if (weSearch) { weSearch.value = ""; weSearch.focus(); }
    weFilterCards();
  }
  function weClosePicker() {
    if (!wePicker || !wePicker.classList.contains("on")) return;
    wePicker.classList.add("closing");
    setTimeout(function () {
      if (!wePicker) return;
      wePicker.classList.remove("on"); wePicker.classList.remove("closing");
    }, 150);
  }
  function weFilterCards() {
    if (!weGrid) return;
    var q = (weSearch && weSearch.value || "").trim().toLowerCase();
    weGrid.querySelectorAll(".we-card").forEach(function (c) {
      c.style.display = !q || String(c.dataset.search || "").indexOf(q) >= 0 ? "" : "none";
    });
  }
  function weSyncPicker() {
    weEnsurePicker();
    if (!wePickBtn) return;
    var cur = weItems.filter(function (x) { return x.id === window.__sp.S.weId; })[0];
    var next = cur ? (cur.title || "未命名") : "选择 WE 壁纸";
    if (wePickBtn.textContent !== next) {
      wePickBtn.textContent = next;
      wePickBtn.classList.remove("changed");
      void wePickBtn.offsetWidth;
      wePickBtn.classList.add("changed");
    }
    if (weGrid) weGrid.querySelectorAll(".we-card").forEach(function (c) { c.classList.toggle("on", c.dataset.id === window.__sp.S.weId); });
  }
  window.__spWePreview = function () {
    if (!weItems.length || window.__sp.S.bgMode !== "we") return;
    var cur = weItems.filter(function (x) { return x.id === window.__sp.S.weId; })[0];
    if (cur) wePreview(cur);
  };

  function weBuildGrid() {
    weEnsurePicker();
    if (!weGrid || !weItems.length) return;
    weGrid.innerHTML = "";
    weItems.forEach(function (it) {
      var card = document.createElement("button");
      card.type = "button"; card.className = "we-card"; card.dataset.id = it.id;
      card.dataset.search = String((it.title || "") + " " + (it.type || "")).toLowerCase();
      var img = document.createElement("img");
      img.loading = "lazy"; img.decoding = "async"; img.alt = "";
      if (it.cover) img.src = weBase() + it.cover;
      img.onerror = function () { img.style.display = "none"; };
      img.onload = function () { img.classList.add("loaded"); };
      var t = document.createElement("span"); t.className = "t"; t.textContent = it.title || "未命名";
      var m = document.createElement("span"); m.className = "m";
      m.textContent = (it.type || "") + (it.size ? " · " + weSize(it.size) : "");
      card.appendChild(img); card.appendChild(t); card.appendChild(m);
      weGrid.appendChild(card);
    });
    weSyncPicker();
  }
  /* 大场景初始化会长时间占用主线程；等入场动画结束再挂载，避免动画掉帧 */
  function whenIntroSettled(fn) {
    var bootTries = 0, animTries = 0, done = false;
    function finish() {
      if (done) return;
      done = true;
      /* 搜索/时钟落位后留一点余量，其余组件的尾部动画不必阻塞引擎初始化 */
      setTimeout(fn, 80);
    }
    function check() {
      if (document.documentElement.classList.contains("sp-booting")) {
        if (bootTries++ > 40) return finish();
        return setTimeout(check, 50);
      }
      if (!document.body.classList.contains("intro")) return finish();
      /* 只等搜索框与时钟的主视觉动画 */
      var running = document.getAnimations().filter(function (a) {
        try {
          return a.playState === "running" && /^spIntro(Search|Clock)$/.test(a.animationName || "");
        } catch (e) { return false; }
      });
      if (!running.length || animTries++ > 60) return finish();
      setTimeout(check, 50);
    }
    if (window.__sp.S.intro === false) { setTimeout(fn, 0); return; }
    check();
  }
  function weLoadList(force) {
    var sel = $("weSel"); if (!sel) return;
    if (weListBusy) return;
    weListBusy = true;
    weStatus("读取中…");
    fetch(weBase() + "/we/list", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      weListBusy = false;
      weListRetry = 0;
      clearTimeout(weListTimer);
      weItems = (j && j.items) || [];
      sel.innerHTML = "";
      weItems.forEach(function (it) {
        var o = document.createElement("option"); o.value = it.id; o.textContent = (it.title || "未命名") + " · " + (it.type || "") + (it.size ? " · " + weSize(it.size) : "");
        sel.appendChild(o);
      });
      var pick = S.weId && weItems.some(function (x) { return x.id === S.weId; }) ? S.weId : null;
      if (!pick) {
        var pool = weItems.filter(function (x) { return x.size > 0; }).sort(function (a, b) { return a.size - b.size; });
        pick = (pool[0] || weItems[0] || {}).id;
      }
      if (pick) { sel.value = pick; window.__sp.S.weId = pick; try { SP.save(); } catch (e) {} }
      var cur = weItems.filter(function (x) { return x.id === pick; })[0];
      wePreview(cur);
      weBuildGrid();
      weSyncPicker();
      weStatus(weItems.length ? (weItems.length + " 张") : "没有找到 WE 壁纸");
      if (window.__sp.S.bgMode === "we" && pick) {
        if (cur && cur.size > 40 * 1024 * 1024) {
          weStatus("大场景 " + weSize(cur.size) + "，自动加载中…");
          whenIntroSettled(function () {
            if (window.__sp.S.bgMode === "we" && window.__sp.S.weId === pick) window.__spMountWe(pick);
          });
        } else {
          window.__spMountWe(pick);
        }
      }
    }).catch(function (err) {
      weListBusy = false;
      sel.innerHTML = "";
      weStatus("等待 SPBridge…（" + String((err && err.message) || err).slice(0, 60) + "）");
      try { console.error("[WE list]", err); } catch (e) {}
      if (weListRetry < 12) {
        weListRetry++;
        clearTimeout(weListTimer);
        weListTimer = setTimeout(function () { if (window.__sp.S.bgMode === "we") weLoadList(true); }, Math.min(5000, 700 * weListRetry));
      }
    });
  }
  function loadWeEngine() {
    if (window.WebWallGL) return Promise.resolve();
    if (weLoading) return weLoading;
    weLoading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "vendor/webwallgl.global.min.js?v=802";
      s.onload = function () { res(); };
      s.onerror = function () { weLoading = null; rej(new Error("WebWallGL 加载失败")); };
      document.head.appendChild(s);
    });
    return weLoading;
  }
  window.__spRevealWe = function (inst, item, cacheKey, stage) {
    if (!inst || !inst.canvas) return;
    var cv = inst.canvas;
    if (cv.__weRevealed) return;
    cv.__weRevealed = true;
    setTimeout(function () {
      try { cv.classList.add("we-reveal"); cv.style.opacity = "1"; } catch (e) {}
      weEndFade();
      setTimeout(function () {
        /* 等画布淡入完成再清缓存帧，避免中间层提前消失造成闪动 */
        try { if (window.__sp.S.weId === item.id) stage.style.backgroundImage = ""; } catch (e) {}
      }, 900);
      // 交叉淡化完成后再移除启动静帧，避免首帧闪黑
      setTimeout(function () { try { document.documentElement.classList.remove("sp-boot-we"); } catch (e) {} }, 1200);
      setTimeout(function () { weCapture({ canvas: cv }, cacheKey); }, weCaptureDelay(item.id));
      weStatus(item.title || "");
      try { window.__applyMonet(true); } catch (e) {}
    }, 180);
  };
  window.__spMountWe = function (id) {
    if (window.__sp.S.bgMode !== "we") return;
    id = id || window.__sp.S.weId || (weItems[0] && weItems[0].id);
    if (!id) { weLoadList(); return; }
    var stage = $("weStage"); if (!stage) return;
    if (!weItems.length) { weLoadList(); return; }
    var item = weItems.filter(function (x) { return x.id === id; })[0];
    if (!item) { weStatus("WE 壁纸不存在"); return; }
    if (id === weMountingId) return;
    if (weInst && id === weMountedId) return;
    var token = ++weMountToken;
    weMountingId = id;
    wePreview(item);
    var panelOn = document.getElementById("mask") && document.getElementById("mask").classList.contains("on");
    if (panelOn) { buildWeProps(item); }
    else { var wp0 = $("weProps"); if (wp0) { wp0.style.display = "none"; wp0.innerHTML = ""; } }
    try { var fb = $("weFrameBar"); if (fb) fb.style.display = "flex"; } catch (e) {}
    var cacheKey = weKey(id, item.size);
    weCurrentKey = cacheKey;
    weCurrentSize = item.size || 0;
    weFrameGet(cacheKey).then(function (frame) {
      if (frame && window.__sp.S.bgMode === "we" && window.__sp.S.weId === id) {
        stage.style.backgroundImage = "url(\"" + frame + "\")";
        stage.style.backgroundSize = "cover";
        stage.style.backgroundPosition = "center";
        stage.style.backgroundRepeat = "no-repeat";
      }
    });
    weStatus("加载 " + (item.title || "") + (item.size ? " · " + weSize(item.size) : "") + "…");
    setTimeout(function () { try { window.__applyMonet(true); } catch (e) {} }, 700);

    var oldFrame = weSnapshot();
    weLastCover = item.cover ? weBase() + item.cover : "";

    var prevInst = weInst;
    clearInterval(weMediaTimer);
    weInst = null;
    loadWeEngine().then(function () {
      var fade = weStartFade(oldFrame);
      stage.innerHTML = "";
      return window.WebWallGL.mount(stage, {
        source: String(item.type || "").toLowerCase() === "scene" ? weCachedSource(item) : window.WebWallGL.httpSource(weBase() + item.project),
        fit: "cover",
        properties: weAppliedProps(item.id),
        renderDpr: wePerfOpts().renderDpr,
        sceneFps: wePerfOpts().sceneFps,
        mountTimeoutMs: item.size > 40 * 1024 * 1024 ? 180000 : 8000,
        onReady: function () {
          if (token !== weMountToken) return;
          setTimeout(function () {
            var cv = stage.querySelector("canvas");
            if (cv && !cv.__weRevealed) window.__spRevealWe({ canvas: cv }, item, cacheKey, stage);
          }, 120);
        },
        onDiagnostic: function (msg, lvl) {
          if (token !== weMountToken) return;
          try { weDiag.push({ t: Date.now(), lvl: lvl, msg: String(msg || "").slice(0, 240) }); if (weDiag.length > 30) weDiag.shift(); } catch (e) {}
          if (lvl === "error") weStatus("WE：" + String(msg || "").slice(0, 120));
        },
        onError: function (err) {
          if (token !== weMountToken) return;
          try { weDiag.push({ t: Date.now(), lvl: "error", msg: "onError: " + String((err && err.message) || err) }); } catch (e) {}
          weStatus("渲染错误：" + String((err && err.message) || err).slice(0, 100));
        }
      });
    }).then(function (inst) {
      if (token !== weMountToken) {
        try { inst.destroy({ releasePkgCache: false }); } catch (e) {}
        if (weMountingId === id) weMountingId = "";
        return;
      }
      if (prevInst && prevInst !== inst) { try { prevInst.destroy({ releasePkgCache: false }); } catch (e) {} }
      weInst = inst;
      weStartMedia(inst);
      weMountedId = id;
      weMountingId = "";
      window.__spRevealWe(inst, item, cacheKey, stage);
      weApplyProps();
      setTimeout(function () { try { window.__applyMonet(true); } catch (e) {} }, 450);
    }).catch(function (err) {
      if (token !== weMountToken) return;
      weMountingId = "";
      if (prevInst) { try { prevInst.destroy({ releasePkgCache: false }); } catch (e) {} }
      if (err && err.instance) { try { err.instance.destroy({ releasePkgCache: false }); } catch (e) {} }
      weStatus("加载超时/失败：" + String((err && err.message) || err).slice(0, 100));
    });
  };
  window.__spUnmountWe = function () {
    clearInterval(weMediaTimer);
    weStopSpectrum();
    weSpectrumL = null; weSpectrumR = null;
    weAudioActive = false;
    weMountToken++;
    weMountingId = "";
    weMountedId = "";
    if (!weInst) return;
    try { weInst.destroy({ releasePkgCache: false }); } catch (e) {}
    weInst = null;
    var stage = $("weStage"); if (stage) stage.innerHTML = "";
    try { if (window.__weFadeEl) { window.__weFadeEl.remove(); window.__weFadeEl = null; } } catch (e) {}
    var pb = $("weProps"); if (pb) { pb.style.display = "none"; pb.innerHTML = ""; }
    var fb = $("weFrameBar"); if (fb) { fb.style.display = "none"; if (window.__spWeFrameSync) window.__spWeFrameSync(); }
  };
  var wePropsClearTimer = null;
  window.addEventListener("sp:panel-open", function () {
    if (wePropsClearTimer) { clearTimeout(wePropsClearTimer); wePropsClearTimer = null; }
    /* 只有当前停在「背景与壁纸」时才重建 WE 属性面板，避免重开设置跳到 WE 页 */
    var activeTab = document.querySelector("#pnlNav a.on");
    if (!activeTab || activeTab.getAttribute("data-t") !== "s-bg") {
      var pbh = $("weProps"), fbh = $("weFrameBar");
      if (pbh) pbh.style.display = "none";
      if (fbh) fbh.style.display = "none";
      return;
    }
    if (!window.__sp || window.__sp.S.bgMode !== "we" || !window.__sp.S.weId) return;
    var item = weItems.filter(function (x) { return x.id === window.__sp.S.weId; })[0];
    if (item) buildWeProps(item);
  });
  window.addEventListener("sp:panel-close", function () {
    if (wePropsClearTimer) clearTimeout(wePropsClearTimer);
    wePropsClearTimer = setTimeout(function () {
      wePropsClearTimer = null;
      var mk = document.getElementById("mask");
      if (mk && mk.classList.contains("on")) return;
      var wp = $("weProps");
      if (wp) { wp.innerHTML = ""; wp.style.display = "none"; }
    }, 6000);
  });
  (function bindWe() {
    var sel = $("weSel"), btn = $("weRefresh");
    if (sel) sel.onchange = function () {
      S.weId = sel.value; try { SP.save(); } catch (e) {}
      weSyncPicker();
      wePreview(weItems.filter(function (x) { return x.id === S.weId; })[0]);
      if (S.bgMode === "we") window.__spMountWe(S.weId);
    };
    if (btn) btn.onclick = function () { weLoadList(true); };
    document.addEventListener("visibilitychange", function () {
      if (!weInst) return;
      try { document.hidden ? weInst.pause() : weInst.resume(); } catch (e) {}
    });
  })();
  window.__spWeDebug = function () {
    try {
      return {
        inst: !!weInst,
        props: weInst ? weInst.getProperties() : null,
        stats: weInst ? weInst.stats : null,
        current: window.__sp.S.weId,
        state: wePropsFor(window.__sp.S.weId),
        key: weCurrentKey,
        diag: weDiag.slice(-10)
      };
    } catch (e) { return { error: String(e) }; }
  };
  (function bindWeFrames() {
    var bar = $("weFrameBar"), load = $("weLoad"), pause = $("wePause"), prev = $("wePrev"), next = $("weNext"), tip = $("weFrameTip");
    if (!bar || !pause || !prev || !next) return;
    function sync() {
      var on = !!(weInst && weInst.paused);
      pause.textContent = on ? "播放" : "暂停";
      tip.textContent = weInst ? (on ? "逐帧模式" : "") : "";
    }
    if (load) load.onclick = function () {
      var id = window.__sp.S.weId;
      if (!id) return;
      if (!S.weAutoBigIds) S.weAutoBigIds = [];
      if (S.weAutoBigIds.indexOf(id) < 0) { S.weAutoBigIds.push(id); try { SP.save(); } catch (e) {} }
      window.__spMountWe(id);
    };
    pause.onclick = function () {
      if (!weInst) return;
      try { weInst.paused ? weInst.resume() : weInst.pause(); } catch (e) {}
      sync();
    };
    prev.onclick = function () {
      if (!weInst) return;
      try { weInst.pause(); weInst.step(-1, 60).then(sync, sync); } catch (e) {}
    };
    next.onclick = function () {
      if (!weInst) return;
      try { weInst.pause(); weInst.step(1, 60).then(sync, sync); } catch (e) {}
    };
    window.__spWeFrameSync = sync;
  })();
  window.__spWE = {
    mount: function (id) { window.__spMountWe(id || window.__sp.S.weId); },
    unmount: function () { window.__spUnmountWe(); },
    reload: function () { weLoadList(true); },
    step: function (n) { if (!weInst) return Promise.reject(new Error("not mounted")); weInst.pause(); return weInst.step(n || 1, 60); },
    props: function () { return weInst ? weInst.getProperties() : null; },
    debug: function () { return window.__spWeDebug ? window.__spWeDebug() : null; }
  };
  window.addEventListener("load", function () {
    var sel = $("weSel"), btn = $("weRefresh");
    if (sel) sel.onchange = function () {
      S.weId = sel.value; try { SP.save(); } catch (e) {}
      wePreview(weItems.filter(function (x) { return x.id === S.weId; })[0]);
      if (S.bgMode === "we") window.__spMountWe(S.weId);
    };
    if (btn) btn.onclick = function () { weLoadList(true); };
    weLoadList(true);
  });
      return {};
    }
  };
})();
