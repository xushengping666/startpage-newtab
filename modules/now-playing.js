/*
 * 正在播放模块（SPlayer 联动，A 胶囊 / B 卡片两态）。
 *
 * 职责：
 * - 注入 #npwrap 胶囊/卡片样式与 DOM；
 * - 轮询本机 SPBridge / 播放器状态，同步歌名、封面、进度、播放控制；
 * - 拖动位置、尺寸设置、accent 取色；
 * - 在设置面板 #ex-widget 中挂载“正在播放”相关设置项。
 *
 * 依赖 ctx：SP、S。
 * 对外：init(ctx) -> {}（自执行，无外部 API）。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};
  M.nowPlaying = {
    init: function (ctx) {
      var SP = ctx.SP; if (!SP) return;
      var S = ctx.S;
  var HOST = "http://127.0.0.1:6806";
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5h3v14H8zM13 5h3v14h-3z"/></svg>';
  if (S.showNowPlaying === undefined) { S.showNowPlaying = true; try { SP.save(); } catch (e) {} }

  /* ---------- 工具 ---------- */
  function fixMojibake(s) {
    if (!s) return "";
    for (var i = 0; i < s.length; i++) { if (s.charCodeAt(i) > 255) return s; }
    try {
      var bytes = new Uint8Array(s.length);
      for (var j = 0; j < s.length; j++) bytes[j] = s.charCodeAt(j);
      var out = new TextDecoder("gbk").decode(bytes);
      return /[\u4e00-\u9fff\u3040-\u30ff]/.test(out) ? out : s;
    } catch (e) { return s; }
  }
  var accentKey = "";
  function pickAccent(src, key) {
    if (accentKey === key) return;
    accentKey = key;
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function () {
      try {
        var c = document.createElement("canvas");
        c.width = 12; c.height = 12;
        var ctx = c.getContext("2d");
        ctx.drawImage(im, 0, 0, 12, 12);
        var d = ctx.getImageData(0, 0, 12, 12).data;
        var r = 0, g = 0, b = 0, n = 0;
        for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
        r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
        // 提亮一点，避免太暗
        r = Math.min(255, Math.round(r * 1.25)); g = Math.min(255, Math.round(g * 1.25)); b = Math.min(255, Math.round(b * 1.25));
        el.style.setProperty("--np-accent", r + "," + g + "," + b);
      } catch (e) {}
    };
    im.src = src;
  }
  function fmt(t) {
    t = Math.max(0, Math.round(t || 0));
    var m = Math.floor(t / 60), s = t % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  /* ---------- 样式 ---------- */
  var css = document.createElement("style");
  css.textContent = [
    ".npwrap{position:fixed;left:var(--np-l,-42px);bottom:var(--np-b,104px);z-index:60;display:block}.np{position:absolute;left:calc(var(--np-size,120px) + 40px);bottom:0;width:288px;box-sizing:border-box;",
    "padding:var(--sp-space-2) var(--sp-space-2) var(--sp-space-3);border-radius:var(--sp-r-lg);background:rgba(20,20,24,.88);color:#fff;",
    "backdrop-filter:blur(14px) saturate(160%);-webkit-backdrop-filter:blur(14px) saturate(160%);",
    "box-shadow:0 12px 34px rgba(0,0,0,.28);font:12.5px/1.45 'Microsoft YaHei',system-ui;",
    "opacity:0;pointer-events:none;transform:translate(-12px,8px) scale(.88);transform-origin:left bottom;transition:opacity .18s ease,transform .46s cubic-bezier(.3,1.35,.55,1);overflow:hidden}",
    "body.light .np{background:rgba(252,252,253,.95);color:#1d2026;box-shadow:0 12px 34px rgba(0,0,0,.14)}",
    ".np.big{opacity:1;pointer-events:auto;transform:none;transition:opacity .18s ease,transform .46s cubic-bezier(.3,1.35,.55,1)}",
    /* ui-final 的玻璃恢复规则 `html body .np` 特异性更高，会把基础态的 transition 改成只过渡玻璃属性；
       这里用同特异性补回透明度/位移，同时保留玻璃恢复过渡 */
    "html body .np{transition:opacity .18s ease,transform .46s cubic-bezier(.3,1.35,.55,1),backdrop-filter .3s ease,-webkit-backdrop-filter .3s ease,background-color .3s ease}",
    "html body .np:not(.big){transition:opacity .26s ease,transform .46s cubic-bezier(.3,1.35,.55,1),backdrop-filter .3s ease,-webkit-backdrop-filter .3s ease,background-color .3s ease}",
    /* 展开：卡片回弹 + 内容分层错峰进入；收起走同一条弹性曲线收回 */
    ".np.big .row{animation:npRowIn .5s cubic-bezier(.34,1.56,.64,1) both}",
    ".np.big .btns{animation:npBtnsIn .38s cubic-bezier(.22,1.28,.36,1) .04s both}",
    ".np.big .btns button{animation:npBtnIn .4s cubic-bezier(.34,1.56,.64,1) both}",
    ".np.big .btns button:nth-child(1){animation-delay:.06s}",
    ".np.big .btns button:nth-child(2){animation-delay:.1s}",
    ".np.big .btns button:nth-child(3){animation-delay:.14s}",
    ".np.big .pbar,.np.big .times,.np.big .vol{animation:npMeterIn .34s ease .08s both}",
    "@keyframes npRowIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}",
    "@keyframes npBtnsIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
    "@keyframes npBtnIn{from{opacity:0;transform:scale(.82)}to{opacity:1;transform:none}}",
    "@keyframes npMeterIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    "@media (prefers-reduced-motion:reduce){.np,.np .row,.np .btns,.np .btns button,.np .pbar,.np .times,.np .vol{animation:none!important;transition-duration:1ms!important}}",
    ".np .row{display:flex;align-items:center;gap:10px}",
    ".np .cv{width:44px;height:44px;flex:0 0 44px;border-radius:var(--sp-r-md);background:linear-gradient(135deg,rgba(255,255,255,.22),rgba(255,255,255,.06));background-size:cover;background-position:center;",
    "display:flex;align-items:center;justify-content:center;font-size:16px;opacity:.9;transition:width .22s ease,height .22s ease,flex-basis .22s ease,border-radius .22s ease}",
    ".np .meta{min-width:0;flex:1}",
    ".np .tt{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".np .ar{font-size:11.5px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}",
    ".np .al{display:none;font-size:11px;opacity:.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}",
    ".np .btns{display:flex;align-items:center;gap:4px}",
    ".np .btns button{border:0;background:transparent;color:inherit;cursor:pointer;width:26px;height:26px;border-radius:50%;",
    "display:flex;align-items:center;justify-content:center;font-size:13px;opacity:.8;transition:background .15s,opacity .15s}",
    ".np .btns button:hover{background:rgba(255,255,255,.16);opacity:1}",
    "body.light .np .btns button:hover{background:rgba(0,0,0,.07)}",
    ".np .btns button:disabled{opacity:.25;cursor:default}",
    ".np .times{display:none;justify-content:space-between;font-size:10.5px;opacity:.5;margin-top:6px}",
    ".np .hit{cursor:pointer}",
    /* 展开态 */
    ".np.big{width:288px;padding:var(--sp-space-3) var(--sp-space-3) var(--sp-space-3)}",
    ".np.big .row{flex-direction:column;align-items:stretch;gap:0;width:100%}",
    ".np.big .cv{width:100%;height:184px;flex-basis:auto;font-size:34px;margin-bottom:12px;background-size:cover;background-position:center}",
    ".np.big .tt{font-size:15px;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}",
    ".np.big .ar{font-size:12px;margin-top:3px}",
    ".np.big .al{display:block}",
    ".np.big .btns{width:100%;max-width:100%;justify-content:center;gap:16px;margin-top:12px;order:2}",
    ".np.big .btns button{width:36px;height:36px;font-size:15px}",
    ".np.big .btns button[data-a=playpause]{width:44px;height:44px;font-size:17px;background:rgba(255,255,255,.16)}",
    "body.light .np.big .btns button[data-a=playpause]{background:rgba(0,0,0,.08)}",
    ".np.big .times{display:flex}",
    /* 唱片 */
    ".disc{position:relative;width:120px;height:120px;flex:0 0 120px;cursor:grab;user-select:none;touch-action:none;filter:drop-shadow(0 8px 18px rgba(0,0,0,.35))}",
    ".vinyl{width:120px;height:120px;border-radius:50%;position:relative;overflow:hidden;",
"background:",
"repeating-radial-gradient(circle at 50% 50%,rgba(255,255,255,.11) 0 .55px,rgba(255,255,255,.03) .55px 1.1px,rgba(0,0,0,0) 1.1px 2.1px),",
"repeating-radial-gradient(circle at 50% 50%,rgba(255,255,255,.05) 0 1.2px,rgba(0,0,0,.42) 1.2px 2.9px),",
"repeating-radial-gradient(circle at 50% 50%,rgba(255,255,255,.16) 0 .8px,rgba(0,0,0,0) .8px 21px),",
"radial-gradient(circle at 50% 50%,#26272b 0 17%,#18191c 26%,#121316 46%,#0d0e11 70%,#08090b 100%);",
"box-shadow:inset 0 0 0 1px rgba(255,255,255,.06),inset 0 0 24px rgba(0,0,0,.8);",
    "animation:np-spin 6s linear infinite;animation-play-state:paused}",
    ".disc.playing .vinyl{animation-play-state:running}",
    ".disc{transform:rotate(-45deg)}",
    ".label{position:absolute;inset:0;margin:auto;transform:rotate(45deg);width:41px;height:41px;border-radius:50%;",
    "display:flex;align-items:center;justify-content:center;font-size:16px;color:#111;",
    "background:linear-gradient(135deg,#f2c14e,#e0a33a);background-size:cover;background-position:center;",
    "box-shadow:inset 0 0 0 1px rgba(0,0,0,.25);overflow:hidden;text-align:center}",
    ".base{position:absolute;top:10px;right:-26px;width:18px;height:18px;border-radius:50%;",
    "background:radial-gradient(circle at 50% 35%,#fafafc 0 38%,#23242a 39% 100%);",
    "box-shadow:0 3px 8px rgba(0,0,0,.45);pointer-events:none}",
    ".arm{position:absolute;top:18px;right:-26px;width:54px;height:3px;border-radius:2px;background:linear-gradient(90deg,#dfe0e6,#9a9ba4);transform-origin:100% 50%;transform:rotate(36deg);transition:transform .55s cubic-bezier(.34,.9,.26,1);filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))}",
    ".arm::before{content:\"\";position:absolute;right:-9px;top:-7px;width:17px;height:17px;border-radius:50%;",
    "background:transparent;box-shadow:none}",
    ".head{position:absolute;left:-4px;top:-1px;width:18px;height:4px;border-radius:2px;transform-origin:100% 50%;transform:rotate(34deg);",
    "background:linear-gradient(180deg,#eef0f5,#b3b4bd);box-shadow:0 2px 5px rgba(0,0,0,.35)}",
    ".head::after{content:\"\";position:absolute;left:-11px;top:-3px;width:14px;height:10px;border-radius:2px;",
    "background:linear-gradient(180deg,#f0f1f6,#b7b8c2);box-shadow:0 3px 7px rgba(0,0,0,.45);border:1px solid rgba(0,0,0,.12)}",
    ".disc.playing .arm{transform:rotate(-52deg)}",
    ".deck{position:absolute;left:-13px;top:-20px;width:200px;height:186px;pointer-events:none;overflow:visible}",
    ".armg{transform-box:view-box;transform-origin:100px 20px;transition:transform .55s cubic-bezier(.34,.9,.26,1)}",
    ".disc:not(.playing) .armg{transform:rotate(-40deg)}",
        ".np .btns button{border:0;background:transparent;color:inherit;cursor:pointer;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;opacity:.7;transition:background .16s,opacity .16s,transform .16s}",
    ".np .btns button:hover{background:rgba(255,255,255,.14);opacity:1}",
    "body.light .np .btns button:hover{background:rgba(0,0,0,.06)}",
    ".np .btns button:active{transform:scale(.92)}",
    ".np .divider{display:none;height:1px;background:rgba(255,255,255,.1);margin:12px 0 10px}",
    "body.light .np .divider{background:rgba(0,0,0,.07)}",
    ".np.big .divider{display:block}",
    ".np .times{display:none;justify-content:space-between;font-size:10.5px;opacity:.5;margin-top:7px;font-variant-numeric:tabular-nums}",
    ".np .pfill::after{content:'';position:absolute;right:-4px;top:50%;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;opacity:0;transition:opacity .16s}",
    ".np.big .pbar:hover .pfill::after{opacity:1}",
    ".np .tt{letter-spacing:.2px}",
    ".np .ar{letter-spacing:.1px}",
        ".np{border-radius:var(--sp-r-xl);box-shadow:0 22px 54px rgba(0,0,0,.42),inset 0 0 0 1px rgba(255,255,255,.06)}",
    "body.light .np{box-shadow:0 18px 44px rgba(0,0,0,.16),inset 0 0 0 1px rgba(0,0,0,.04)}",
    ".np.big .cv{border-radius:var(--sp-r-lg);box-shadow:0 10px 26px rgba(0,0,0,.35)}",
    "body.light .np.big .cv{box-shadow:0 10px 26px rgba(0,0,0,.14)}",
    ".np .btns button{opacity:.75}",
    ".np.big .btns button[data-a=playpause]{width:46px;height:46px;background:#fff;color:#12141a;box-shadow:0 8px 20px rgba(0,0,0,.32);opacity:1}",
    ".np.big .btns button[data-a=playpause]:hover{background:#fff;transform:scale(1.04)}",
    "body.light .np.big .btns button[data-a=playpause]{background:#1c1f26;color:#fff;box-shadow:0 8px 20px rgba(0,0,0,.22)}",
    ".np .pfill::after{width:10px;height:10px;margin-top:-5px;right:-5px;box-shadow:0 1px 4px rgba(0,0,0,.35)}",
    ".np.big .times{margin-top:8px;letter-spacing:.2px}",
        ".np{--np-accent:255,255,255}",
    ".np.big{background:linear-gradient(165deg,rgba(var(--np-accent),.18) 0%,rgba(20,20,24,.92) 42%,rgba(18,18,22,.94) 100%)}",
    "body.light .np.big{background:linear-gradient(165deg,rgba(var(--np-accent),.14) 0%,rgba(252,252,253,.97) 45%,rgba(250,250,252,.98) 100%)}",
    ".np.big.playing .cv{animation:np-breathe 7s ease-in-out infinite}",
    "@keyframes np-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.018)}}",
    ".np.big .btns button[data-a=playpause]{background:rgb(var(--np-accent));color:#101216;box-shadow:0 8px 22px rgba(var(--np-accent),.35)}",
    "body.light .np.big .btns button[data-a=playpause]{color:#fff}",
        ".np .vol{display:none;align-items:center;gap:9px;margin-top:9px;opacity:.85}",
    ".np.big .vol{display:flex}",
    ".np .vol svg{opacity:.6;flex:0 0 14px}",
    ".np .pfill::after{display:none!important}",
    ".np .pbar::before{content:'';position:absolute;left:0;right:0;top:-8px;bottom:-8px}",
    ".np .vol .vlab{font-size:10.5px;opacity:.55;min-width:20px;text-align:right;font-variant-numeric:tabular-nums}",
        ".np .btns button{width:34px;height:34px}",
    ".np .btns svg{width:19px;height:19px}",
    ".np.big .btns button{width:38px;height:38px}",
    ".np.big .btns button[data-a=playpause]{width:52px;height:52px}",
    ".np.big .btns button[data-a=playpause] svg{width:22px;height:22px}",
    ".np .vol svg{width:16px;height:16px;flex:0 0 16px}",
    ".np.big .cv{font-size:44px}",
        ".np .btns button{width:38px;height:38px;outline:none;-webkit-tap-highlight-color:transparent}",
    ".np .btns button:focus,.np .btns button:focus-visible{outline:none;box-shadow:none}",
    ".np .btns svg{width:22px;height:22px}",
    ".np.big .btns button{width:44px;height:44px}",
    ".np.big .btns button[data-a=playpause]{width:56px;height:56px}",
    ".np.big .btns button[data-a=playpause] svg{width:24px;height:24px}",
        ".np.flip{left:auto;right:calc(var(--np-size,120px) + 40px);transform-origin:right bottom;transform:translate(12px,8px) scale(.88)}",
    ".np.big.flip{transform:none}",
        ".disc::after{content:'';position:absolute;inset:0;border-radius:50%;pointer-events:none;mix-blend-mode:screen;opacity:.95;background:linear-gradient(122deg,rgba(255,255,255,0) 34%,rgba(255,255,255,.20) 45%,rgba(255,255,255,.06) 51%,rgba(255,255,255,0) 60%),linear-gradient(302deg,rgba(255,255,255,0) 66%,rgba(255,255,255,.10) 75%,rgba(255,255,255,0) 84%),conic-gradient(from 205deg at 50% 50%,rgba(255,255,255,0) 0deg,rgba(255,255,255,.08) 42deg,rgba(255,255,255,0) 92deg,rgba(255,255,255,0) 245deg,rgba(255,255,255,.06) 300deg,rgba(255,255,255,0) 360deg),radial-gradient(120% 95% at 24% 10%,rgba(255,255,255,.16) 0%,rgba(255,255,255,0) 46%)}",
    ".disc::before{content:'';position:absolute;inset:-1px;border-radius:50%;pointer-events:none;box-shadow:0 0 0 1px rgba(255,255,255,.05),inset 0 0 20px rgba(0,0,0,.6)}",
    "@keyframes np-spin{to{transform:rotate(360deg)}}",
    ".npdim{position:fixed;inset:0;z-index:59;background:rgba(6,8,12,.45);backdrop-filter:blur(10px) saturate(120%);-webkit-backdrop-filter:blur(10px) saturate(120%);opacity:0;pointer-events:none;transition:opacity .26s ease}",
    ".npdim.on{opacity:1;pointer-events:auto}",
    ".npwrap.snap{transition:left .18s cubic-bezier(.2,.8,.2,1),bottom .18s cubic-bezier(.2,.8,.2,1)}"
  ].join("");
  document.head.appendChild(css);

  /* ---------- DOM ---------- */
  var el = document.createElement("div");
  el.className = "np";
  el.innerHTML =
    '<div class="row">' +
      '<div class="cv">♪</div>' +
      '<div class="meta">' +
        '<div class="tt">未在播放</div>' +
        '<div class="ar"></div>' +
        '<div class="al"></div>' +
      '</div>' +
      '<div class="btns">' +
        '<button data-a="prev" title="上一首"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M7 5h2v14H7zM20 5v14l-10-7z"/></svg></button>' +
        '<button data-a="playpause" title="播放/暂停"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button>' +
        '<button data-a="next" title="下一首"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M15 5h2v14h-2zM4 5v14l10-7z"/></svg></button>' +
      '</div>' +
    '</div>' +
    '<div class="divider"></div>' +
    '<div class="progline">' +
      '<span class="tcur">0:00</span>' +
      '<div class="pbar hit"><div class="pfill"></div><div class="pthumb"></div></div>' +
      '<span class="tdur">0:00</span>' +
    '</div>' +
    '<div class="foot">' +
      '<button class="modesw" data-a="mode" title="顺序播放"></button>' +
      '<div class="vol">' +
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>' +
        '<input type="range" min="0" max="100" value="30" aria-label="音量">' +
        '<span class="vlab">30</span>' +
      '</div>' +
    '</div>';
  var wrap = document.createElement("div");
  wrap.className = "npwrap";
  try { if (S.showNowPlaying === false) wrap.style.display = "none"; } catch (e) {}
  var disc = document.createElement("div");
  disc.className = "disc";
  disc.title = "展开 / 收起";
  disc.innerHTML = '<div class="vinyl"><div class="label">♪</div></div>' +
    '<svg class="deck" viewBox="-10 -20 140 130">' +
      '<defs>' +
        '<linearGradient id="ag" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#f2f3f7"/><stop offset="55%" stop-color="#cfd1da"/><stop offset="100%" stop-color="#9a9ca6"/>' +
        '</linearGradient>' +
        '<linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#fbfbfd"/><stop offset="100%" stop-color="#c2c4ce"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<g class="armg">' +
        '<path d="M95 24 C 97 40, 90 52, 78 55 C 73 56.5, 69 57, 66 57" fill="none" stroke="url(#ag)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="57" y="52" width="18" height="9.5" rx="2.5" transform="rotate(-20 66 56.7)" fill="url(#hg)" stroke="rgba(0,0,0,.18)" stroke-width=".6"/>' +
      '</g>' +
      '<circle cx="95" cy="20" r="8" fill="#f3eee3" stroke="rgba(0,0,0,.22)" stroke-width=".8"/>' +
      '<circle cx="95" cy="20" r="4.8" fill="#1e1f24"/>' +
      '<rect x="92.2" y="7" width="5.6" height="8" rx="2.8" fill="#c9a86a" stroke="rgba(0,0,0,.15)" stroke-width=".5"/>' +
    '</svg>';
  wrap.appendChild(disc);
  wrap.appendChild(el);
  (document.querySelector(".ui") || document.body).appendChild(wrap);

  var dim = document.createElement("div");
  dim.className = "npdim";
  (wrap.parentNode || document.body).appendChild(dim);
  function applyBig(v) {
    big = !!v;
    if (big) {
      setTimeout(loadVolume, 60);
      retryCoverNow(true);
      var r = disc.getBoundingClientRect();
      var cardW = el.offsetWidth || 288;
      var spaceRight = window.innerWidth - r.right;
      el.classList.toggle("flip", spaceRight < cardW + 56);
    }
    el.classList.toggle("big", big);
    dim.classList.toggle("on", big);
    clearTimeout(collapseTimer);
  }
  dim.addEventListener("click", function () { applyBig(false); });
  var label = disc.querySelector(".label");
  var svgDeck = disc.querySelector(".deck");
  var vin = disc.querySelector(".vinyl");

  /* ---- 可调尺寸 ---- */
  var SIZE = Math.max(80, Math.min(220, parseInt(S.npSize, 10) || 120));
  function applySize(px, persistIt) {
    px = Math.max(80, Math.min(220, Math.round(px)));
    SIZE = px;
    var labelPx = Math.round(px * 0.34);
    var deckW = Math.round(px * 140 / 84);
    var deckH = Math.round(px * 130 / 84);
    wrap.style.setProperty("--np-size", px + "px");
    disc.style.width = px + "px";
    disc.style.height = px + "px";
    disc.style.flexBasis = px + "px";
    vin.style.width = px + "px";
    vin.style.height = px + "px";
    label.style.width = labelPx + "px";
    label.style.height = labelPx + "px";
    label.style.fontSize = Math.round(px * 0.133) + "px";
    if (svgDeck) {
      svgDeck.style.width = deckW + "px";
      svgDeck.style.height = deckH + "px";
      svgDeck.style.left = Math.round(-px * 0.108) + "px";
      svgDeck.style.top = Math.round(-px * 0.17) + "px";
    }
    if (persistIt) { S.npSize = px; try { SP.save(); } catch (e) {} }
  }
  applySize(SIZE, false);

  var cv = el.querySelector(".cv"), tt = el.querySelector(".tt"), ar = el.querySelector(".ar"), al = el.querySelector(".al");
  var pfill = el.querySelector(".pfill"), pbar = el.querySelector(".pbar"), pthumb = el.querySelector(".pthumb");
  var tcur = el.querySelector(".tcur"), tdur = el.querySelector(".tdur");
  var btns = el.querySelectorAll(".btns button");
  var modeBtn = el.querySelector(".modesw");
  var playMode = S.playMode || "list";
  var playModeSvgs = {
    list: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/><path d="M18 15l3 3-3 3"/></svg>',
    one: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 014-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 01-4 4H3"/><path d="M11 19v-5l-2 1"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>'
  };
  function paintPlayMode() {
    if (!modeBtn) return;
    modeBtn.innerHTML = playModeSvgs[playMode] || playModeSvgs.list;
    modeBtn.title = playMode === "one" ? "单曲循环" : playMode === "shuffle" ? "随机播放" : "顺序播放";
    modeBtn.classList.toggle("on", playMode !== "list");
  }
  function cyclePlayMode() {
    playMode = playMode === "list" ? "one" : playMode === "one" ? "shuffle" : "list";
    S.playMode = playMode; try { SP.save(); } catch (e) {}
    paintPlayMode();
    if (modeBtn) { modeBtn.classList.remove("spin"); void modeBtn.offsetWidth; modeBtn.classList.add("spin"); }
    notifySubs("mode");
    return playMode;
  }
  paintPlayMode();
  if (modeBtn) {
    modeBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      cyclePlayMode();
    });
  }

  /* ---------- 状态 ---------- */
  var data = null, hostDown = false, big = false, coverBg = "", collapseTimer = 0, coverKey = "", coverShown = null;
  var coverTrackKey = "", coverBlobUrl = "", coverLoadingKey = "", coverFailKey = "", coverRetries = 0, coverRetryTimer = 0, coverLastHadFlag = false, coverReqSeq = 0;
  var coverLastErr = "", coverLastStatus = 0, coverAbort = null;
  var COVER_RETRY_DELAYS = [800, 1800, 3500, 6000];
  function coverGlyph(album, title) {
    var raw = String(title || album || "").replace(/^[\s「『【《（(\["'·\-—]+/, "");
    return (raw || "♪").slice(0, 1);
  }
  function revokeCoverBlob() {
    if (coverBlobUrl) {
      try { URL.revokeObjectURL(coverBlobUrl); } catch (e) {}
      coverBlobUrl = "";
    }
  }
  function abortCoverFetch() {
    if (coverAbort) {
      try { coverAbort.abort(); } catch (e) {}
      coverAbort = null;
    }
  }
  function clearCoverRetry() {
    if (coverRetryTimer) { clearTimeout(coverRetryTimer); coverRetryTimer = 0; }
  }
  function retryCoverNow(withFresh) {
    if (!data || !(data.running || data.title)) return;
    if (sameCoverTrack(data.title, data.artist)) return;
    var key = trackKey(data.title, data.artist);
    clearCoverRetry();
    if (coverLoadingKey === key) return;
    if (withFresh) {
      fetch(HOST + "/nowplaying?fresh=1", { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && data && String(d.title || "").trim() === String(data.title || "").trim()) {
            data.cover = !!d.cover;
          }
        })
        .catch(function () {})
        .then(function () {
          if (data && trackKey(data.title, data.artist) === key && !sameCoverTrack(data.title, data.artist)) {
            if (data.cover) {
              coverFailKey = "";
              loadCover(key, data.title, data.artist, data.album, true);
            }
          }
        });
    } else if (data.cover) {
      coverFailKey = "";
      loadCover(key, data.title, data.artist, data.album, true);
    }
  }
  function loadCover(key, title, artist, album, serverHasCover) {
    if (!key || coverLoadingKey === key) return;
    clearCoverRetry();
    abortCoverFetch();
    coverLoadingKey = key;
    var myReq = ++coverReqSeq;
    var url = HOST + "/cover?k=" + encodeURIComponent(key.length + String(key.charCodeAt(0) || 0) + String(key.charCodeAt(1) || 0)) + "&t=" + Date.now();
    var ac = typeof AbortController === "function" ? new AbortController() : null;
    coverAbort = ac;
    var abortTimer = setTimeout(function () {
      if (ac) { try { ac.abort(); } catch (e) {} }
    }, 4000);
    fetch(url, ac ? { cache: "no-store", signal: ac.signal } : { cache: "no-store" })
      .then(function (r) {
        clearTimeout(abortTimer);
        if (coverAbort === ac) coverAbort = null;
        coverLastStatus = r.status || 0;
        if (!r.ok) throw new Error("cover-" + r.status);
        return r.blob();
      })
      .then(function (blob) {
        if (!blob || blob.size < 16) throw new Error("cover-empty");
        var bUrl = URL.createObjectURL(blob);
        return new Promise(function (resolve, reject) {
          var probe = new Image();
          probe.onload = function () { resolve(bUrl); };
          probe.onerror = function () {
            try { URL.revokeObjectURL(bUrl); } catch (e) {}
            reject(new Error("cover-decode"));
          };
          probe.src = bUrl;
        });
      })
      .then(function (bUrl) {
        var curTitle = data ? String(data.title || "").trim() : "";
        if (myReq !== coverReqSeq || !data || curTitle !== String(title || "").trim()) {
          try { URL.revokeObjectURL(bUrl); } catch (e) {}
          if (coverLoadingKey === key) coverLoadingKey = "";
          return;
        }
        coverLoadingKey = "";
        coverLastErr = "";
        coverRetries = 0;
        coverKey = key;
        revokeCoverBlob();
        coverBlobUrl = bUrl;
        coverShown = { title: String(title || "").trim(), artist: String(artist || "").trim() };
        coverBg = 'url("' + bUrl + '")';
        cv.style.backgroundImage = coverBg;
        cv.textContent = "";
        label.style.backgroundImage = coverBg;
        label.textContent = "";
        pickAccent(bUrl, key);
        notifySubs("cover");
      })
      .catch(function (err) {
        clearTimeout(abortTimer);
        if (coverAbort === ac) coverAbort = null;
        if (myReq !== coverReqSeq) return;
        if (coverLoadingKey === key) coverLoadingKey = "";
        coverLastErr = err && err.message ? String(err.message) : String(err || "cover-err");
        var curTitle = data ? String(data.title || "").trim() : "";
        if (!data || curTitle !== String(title || "").trim()) return;
        /* 仅当后端声称有封面时退避重试；后端明确无封面(cover=0)时停止循环请求避免控制台 404 刷屏，待 cover 变 1 立即自动拉取 */
        if (!sameCoverTrack(data.title, data.artist)) {
          coverShown = null;
          coverBg = "";
          cv.style.backgroundImage = "";
          cv.textContent = coverGlyph(album, title);
          label.style.backgroundImage = "";
          label.textContent = coverGlyph(album, title);
          notifySubs("cover");
          if (serverHasCover && coverRetries < COVER_RETRY_DELAYS.length) {
            var delay = COVER_RETRY_DELAYS[coverRetries++];
            coverFailKey = "";
            clearCoverRetry();
            coverRetryTimer = setTimeout(function () {
              coverRetryTimer = 0;
              if (!document.hidden && data && data.cover && !sameCoverTrack(data.title, data.artist)) {
                loadCover(key, data.title, data.artist, data.album, true);
              }
            }, delay);
          } else {
            coverFailKey = key;
          }
        }
      });
  }
  var subs = [];
  function getState() {
    var d = data;
    var has = !!(d && (d.running || d.title));
    return {
      show: S.showNowPlaying !== false,
      hostDown: !!hostDown,
      has: has,
      playing: !!(d && d.playing && has),
      title: has ? (d.title || "未知曲目") : "",
      artist: has ? (d.artist || "") : "",
      album: has ? (d.album || "") : "",
      coverBg: coverBg || "",
      pos: has ? (d.pos || 0) : 0,
      dur: has ? (d.dur || 0) : 0,
      playMode: playMode,
      volume: volInp ? Math.max(0, Math.min(100, Number(volInp.value) || 0)) : 30
    };
  }
  function notifySubs(kind) {
    if (!subs.length) return;
    var st = getState();
    for (var i = 0; i < subs.length; i++) {
      try { subs[i](st, kind || "state"); } catch (e) {}
    }
  }
  function trackKey(title, artist) { return String(title || "").trim() + "\u0001" + String(artist || "").trim(); }
  function sameCoverTrack(title, artist) {
    return !!coverShown && coverShown.title === String(title || "").trim() &&
      (!coverShown.artist || !String(artist || "").trim() || coverShown.artist === String(artist || "").trim());
  }

  function ensureHost() {
    try { chrome.runtime.sendMessage({ type: "sp-ensure-host" }, function () { void chrome.runtime.lastError; }); } catch (e) {}
  }

  function render() {
    if (!S.showNowPlaying) { wrap.style.display = "none"; notifySubs("state"); return; }
    wrap.style.display = "flex";
    el.classList.add("show");
    var d = data;
    var has = !!(d && (d.running || d.title));
    var title = has ? (d.title || "未知曲目") : "";
    var artist = has ? (d.artist || "") : "";
    var album = has ? (d.album || "") : "";

    if (hostDown) {
      if (tt.textContent !== "桥接未连接") tt.textContent = "桥接未连接";
      if (ar.textContent !== "正在尝试启动…") ar.textContent = "正在尝试启动…";
      el.classList.add("show");
    } else if (!has) {
      if (tt.textContent !== "未在播放") tt.textContent = "未在播放";
      if (ar.textContent !== "") ar.textContent = "";
    } else {
      if (tt.textContent !== title) tt.textContent = title;
      if (ar.textContent !== artist) ar.textContent = artist;
      if (al.textContent !== album) al.textContent = album;
    }

    btns.forEach(function (b) { if (b.disabled !== !has) b.disabled = !has; });

    el.classList.toggle("playing", !!(d && d.playing));
    var hasCover = sameCoverTrack(title, artist);
    if (has) {
      var key = trackKey(title, artist);
      var serverCoverNow = !!d.cover;
      if (coverTrackKey !== key && !hasCover) {
        /* 切歌或首曲接入：重置本曲封面状态、重试计数与上一首的封面画面（同曲暂停保留已有封面） */
        coverTrackKey = key;
        clearCoverRetry();
        abortCoverFetch();
        coverReqSeq++;
        coverKey = "";
        coverLoadingKey = "";
        coverFailKey = "";
        coverRetries = 0;
        coverLastHadFlag = false;
        coverLastErr = "";
        coverShown = null;
        coverBg = "";
        revokeCoverBlob();
        cv.style.backgroundImage = "";
        label.style.backgroundImage = "";
        hasCover = false;
      }
      /* 后端封面标志从无变有（例如刚开启时封面延迟就绪），立刻重置锁与计数并拉取 */
      if (serverCoverNow && !coverLastHadFlag && !hasCover) {
        coverFailKey = "";
        coverRetries = 0;
        clearCoverRetry();
      }
      coverLastHadFlag = serverCoverNow;
      if (!hasCover && coverLoadingKey !== key && coverFailKey !== key && !coverRetryTimer) {
        cv.textContent = coverGlyph(album, title);
        loadCover(key, title, artist, album, serverCoverNow);
      }
    } else if (!has || !hasCover) {
      /* 停止播放时彻底清空封面与 Blob 引用 */
      coverTrackKey = "";
      clearCoverRetry();
      abortCoverFetch();
      coverReqSeq++;
      coverKey = "";
      coverLoadingKey = "";
      coverFailKey = "";
      coverRetries = 0;
      coverLastHadFlag = false;
      coverLastErr = "";
      coverShown = null;
      coverBg = "";
      revokeCoverBlob();
      cv.style.backgroundImage = "";
      if (cv.textContent !== "♪") cv.textContent = "♪";
    }

    disc.classList.toggle("playing", !!(d && d.playing && has));
    var ppBtn = el.querySelector('.btns button[data-a=playpause]');
    if (ppBtn) {
      var iconState = (d && d.playing) ? "pause" : "play";
      if (ppBtn.dataset.icon !== iconState) {
        ppBtn.dataset.icon = iconState;
        ppBtn.innerHTML = iconState === "pause" ? ICON_PAUSE : ICON_PLAY;
      }
    }
    if (coverBg) {
      label.style.backgroundImage = coverBg;
      label.textContent = "";
    } else {
      label.style.backgroundImage = "";
      var glyph = has ? coverGlyph(album, title) : "♪";
      if (label.textContent !== glyph) label.textContent = glyph;
    }

    var pos = has ? (d.pos || 0) : 0, dur = has ? (d.dur || 0) : 0;
    var pct = dur > 0 ? Math.min(100, pos / dur * 100) : 0;
    var wStr = pct.toFixed(2) + "%";
    if (pfill.style.width !== wStr) pfill.style.width = wStr;
    var curTxt = fmt(pos), durTxt = fmt(dur);
    if (tcur.textContent !== curTxt) tcur.textContent = curTxt;
    if (tdur.textContent !== durTxt) tdur.textContent = durTxt;
    startProgress();
    notifySubs("state");
  }

  var seeking = false;
  var lastRefreshAt = 0;
  var refreshSeq = 0;

  function refresh(force) {
    var mySeq = ++refreshSeq;
    fetch(HOST + "/nowplaying" + (force ? "?fresh=1" : ""), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (mySeq !== refreshSeq) return;
        hostDown = false;
        var prev = data;
        var known = !!(d.state && String(d.state).trim()) || Number(d.dur) > 0 || Number(d.pos) > 0;
        var nextPos = known ? (Number(d.pos) || 0) : (prev ? prev.pos : 0);
        var sameTrack = !!(prev && prev.dur && Number(d.dur || 0) === prev.dur && fixMojibake(d.title || "") === prev.title);
        if (seeking && prev) nextPos = prev.pos;
        else if (prev && prev.playing && d.playing && lastRefreshAt && prev.dur) {
          if (sameTrack) {
            /* 同一首歌后端 pos 回退到 0/旧值是 SPlayer 的已知抖动，保留本地进度；
               但“原来接近结尾、现在回到开头”是单曲循环重播，必须接受归零，否则进度条卡在满格 */
            var looped = prev.pos >= prev.dur - 3 && nextPos <= 2;
            if (!looped) {
              if (nextPos < prev.pos - 1.5) nextPos = prev.pos;
              else if (nextPos <= prev.pos + 0.35) nextPos = prev.pos;
            }
          }
        }
        lastRefreshAt = Date.now();
        data = {
          title: fixMojibake(d.title || ""),
          artist: fixMojibake(d.artist || ""),
          album: fixMojibake(d.album || ""),
          state: d.state || "",
          playing: known ? !!d.playing : (prev ? !!prev.playing : false),
          running: !!d.running,
          pos: nextPos,
          dur: known ? (Number(d.dur) || 0) : (prev ? prev.dur : 0),
          cover: !!d.cover
        };
        render();
      })
      .catch(function () {
        if (mySeq !== refreshSeq) return;
        data = null;
        var was = hostDown;
        hostDown = true;
        if (!was) ensureHost();
        render();
      });
  }

  /* 本地推进进度：用 rAF 按需启停；无播放/暂停时不占用每帧 */
  var progressLast = 0;
  var progressUiAt = 0;
  var progressRaf = 0;
  function startProgress() {
    if (progressRaf) return;
    if (!(data && data.playing && data.dur)) return;
    progressLast = 0;
    progressRaf = requestAnimationFrame(progressTick);
  }
  function progressTick(ts) {
    progressRaf = 0;
    if (!(data && data.playing && data.dur)) { progressLast = 0; return; }
    if (progressLast) {
      var dt = Math.min(0.12, Math.max(0, (ts - progressLast) / 1000));
      data.pos = Math.min(data.dur, data.pos + dt);
      /* DOM 写入降到约 6fps，位置计算仍逐帧；避免每帧改 textContent 引发重排 */
      if (ts - progressUiAt > 160) {
        progressUiAt = ts;
        var pct = data.dur > 0 ? (data.pos / data.dur * 100) : 0;
        pfill.style.width = Math.min(100, pct) + "%";
        if (pthumb) pthumb.style.left = Math.min(100, pct) + "%";
        var current = fmt(data.pos);
        if (tcur.textContent !== current) tcur.textContent = current;
        notifySubs("progress");
      }
    }
    progressLast = ts;
    progressRaf = requestAnimationFrame(progressTick);
  }
  startProgress();

  var loopAt = 0;
  function checkLoop() {
    /* 应用层不再自动 seek；循环交给 SPlayer 自身模式，避免扩展重复触发重播 */
    return;
    if (playMode !== "one" || !data || !data.playing || !data.dur) return;
    if (Date.now() - loopAt < 3000) return;
    if (data.pos >= data.dur - 1.2) {
      loopAt = Date.now();
      fetch(HOST + "/media?action=seek&pos=0", { cache: "no-store" }).catch(function () {});
      setTimeout(function () { fetch(HOST + "/media?action=play", { cache: "no-store" }).catch(function () {}); }, 180);
    }
  }
  var npLoopTimer = 0;
  function loop() {
    if (!document.hidden && S.showNowPlaying !== false) {
      refresh();
      checkLoop();
    }
    /* 隐藏、关闭组件或宿主离线时退避到 5s，避免后台空转 */
    var delay = (document.hidden || S.showNowPlaying === false || hostDown) ? 5000 : 1200;
    npLoopTimer = setTimeout(loop, delay);
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && S.showNowPlaying !== false) {
      clearTimeout(npLoopTimer);
      loop();
      retryCoverNow(false);
    }
  });
  npLoopTimer = setTimeout(loop, 600);
  ensureHost();

  /* ---------- 交互 ---------- */
  function sendMediaAction(act) {
    if (!act) return;
    // 播放态由宿主回报驱动，避免点击后的旧状态让唱臂中途折返。
    fetch(HOST + "/media?action=" + act, { cache: "no-store" }).catch(function () {});
    setTimeout(function () { refresh(true); }, 110);
    setTimeout(function () { refresh(true); }, 380);
    setTimeout(function () { refresh(true); }, 850);
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function (ev) {
      ev.stopPropagation();
      sendMediaAction(b.dataset.a);
    });
  });

  var volInp = el.querySelector(".vol input");
  var volLab = el.querySelector(".vol .vlab");
  var volTimer = 0;
  function loadVolume() {
    if (!volInp) return;
    fetch(HOST + "/volume", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && typeof j.level === "number" && j.level >= 0) {
          volInp.value = j.level;
          if (volLab) volLab.textContent = j.level;
          paintVolume();
          notifySubs("volume");
        }
      }).catch(function () {});
  }
  function paintVolume() {
    if (!volInp) return;
    var v = Math.max(0, Math.min(100, Number(volInp.value) || 0));
    volInp.style.setProperty("--vol", v + "%");
  }
  function setVolumeLevel(v, commitNow) {
    var nv = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    if (volInp) volInp.value = nv;
    if (volLab) volLab.textContent = nv;
    paintVolume();
    clearTimeout(volTimer);
    if (commitNow) {
      fetch(HOST + "/volume?set=" + nv, { cache: "no-store" }).catch(function () {});
    } else {
      volTimer = setTimeout(function () {
        fetch(HOST + "/volume?set=" + nv, { cache: "no-store" }).catch(function () {});
      }, 60);
    }
    notifySubs("volume");
  }
  function seekToRatio(ratio, commit) {
    if (!data || !data.dur) return;
    ratio = Math.max(0, Math.min(1, Number(ratio) || 0));
    data.pos = data.dur * ratio;
    pfill.style.width = (ratio * 100).toFixed(1) + "%";
    if (pthumb) pthumb.style.left = (ratio * 100).toFixed(1) + "%";
    tcur.textContent = fmt(data.pos);
    notifySubs("progress");
    if (commit) {
      fetch(HOST + "/media?action=seek&pos=" + Math.round(data.dur * ratio), { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok === false) SP.toast("Windows 媒体服务未响应，重启系统后再试");
        })
        .catch(function () {});
      setTimeout(function () { refresh(true); }, 700);
    }
  }
  if (volInp) {
    volInp.addEventListener("input", function () { setVolumeLevel(volInp.value, false); });
    volInp.addEventListener("change", function () { setVolumeLevel(volInp.value, true); });
    paintVolume();
  }
  function seekRatio(ev) {
    if (!data || !data.dur) return 0;
    var r = pbar.getBoundingClientRect();
    var ratio = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    data.pos = data.dur * ratio;
    pfill.style.width = (ratio * 100).toFixed(1) + "%";
    if (pthumb) pthumb.style.left = (ratio * 100).toFixed(1) + "%";
    tcur.textContent = fmt(data.pos);
    return ratio;
  }
  pbar.addEventListener("pointerdown", function (ev) {
    if (!data || !data.dur) return;
    ev.preventDefault();
    seeking = true;
    try { pbar.setPointerCapture(ev.pointerId); } catch (e) {}
    seekRatio(ev);
  });
  pbar.addEventListener("pointermove", function (ev) {
    if (seeking) seekRatio(ev);
  });
  pbar.addEventListener("pointerup", function (ev) {
    if (!seeking) return;
    seeking = false;
    try { pbar.releasePointerCapture(ev.pointerId); } catch (e) {}
    var r = pbar.getBoundingClientRect();
    var ratio = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    if (data && data.dur) {
      fetch(HOST + "/media?action=seek&pos=" + Math.round(data.dur * ratio), { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok === false) SP.toast("Windows 媒体服务未响应，重启系统后再试");
        })
        .catch(function () {});
      setTimeout(function () { refresh(true); }, 700);
    }
  });

  /* --- 拖动调整位置 --- */
  // 旧默认值迁移：左下 → 左侧垂直居中
  if (S.npPos && S.npPos.l === -42 && S.npPos.b === 104) S.npPos = { l: -60, centerY: true };
  if (S.npPos && S.npPos.l === -60 && S.npPos.b === 104) S.npPos = { l: -60, centerY: true };
  var pos = S.npPos && typeof S.npPos.l === "number" ? S.npPos : { l: -60, centerY: true };
  function applyNpPos() {
    wrap.style.setProperty("--np-l", pos.l + "px");
    if (pos.centerY) {
      wrap.style.setProperty("--np-b", "calc(50vh - " + (SIZE / 2) + "px)");
    } else {
      wrap.style.setProperty("--np-b", pos.b + "px");
    }
  }
  applyNpPos();

  var drag = null;
  disc.addEventListener("pointerdown", function (ev) {
    if (ev.button !== 0) return;
    if (pos.centerY) {
      var wr = wrap.getBoundingClientRect();
      pos.b = Math.round(window.innerHeight - wr.bottom);
      pos.centerY = false;
      applyNpPos();
    }
    drag = { x: ev.clientX, y: ev.clientY, l: pos.l, b: pos.b, moved: 0 };
    disc.classList.add("dragging");
    try { disc.setPointerCapture(ev.pointerId); } catch (e) {}
    ev.preventDefault();
  });
  disc.addEventListener("pointermove", function (ev) {
    if (!drag) return;
    var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    var nl = drag.l + dx;
    var nb = drag.b - dy;
    var maxL = window.innerWidth - SIZE * 0.6;
    var maxB = window.innerHeight - 120;
    pos.l = Math.max(-70, Math.min(maxL, nl));
    pos.b = Math.max(40, Math.min(maxB, nb));
    pos.centerY = false;
    applyNpPos();
  });
  function endDrag(ev) {
    if (!drag) return;
    var wasDrag = drag.moved > 5;
    drag = null;
    disc.classList.remove("dragging");
    try { disc.releasePointerCapture(ev.pointerId); } catch (e) {}
    if (wasDrag) {
      var W = window.innerWidth, H = window.innerHeight, SZ = SIZE, half = SZ / 2, T = Math.max(48, SZ * 0.56);
      var snapped = false;
      if (pos.l < T) { pos.l = -half; snapped = true; }                        // 贴左
      else if (pos.l + SZ > W - T) { pos.l = W - SZ + half; snapped = true; }  // 贴右
      if (pos.b < T) { pos.b = 40; snapped = true; }                           // 贴底
      else if (pos.b + SZ > H - T) { pos.b = H - SZ; snapped = true; }         // 贴顶
      applyNpPos();
      if (snapped) {
        wrap.classList.add("snap");
        setTimeout(function () { wrap.classList.remove("snap"); }, 240);
      }
      S.npPos = { l: Math.round(pos.l), b: Math.round(pos.b), centerY: false };
      try { SP.save(); } catch (e) {}
    } else {
      applyBig(!big);
    }
  }
  disc.addEventListener("pointerup", endDrag);
  disc.addEventListener("pointercancel", function (ev) { drag = null; disc.classList.remove("dragging"); });

  el.addEventListener("click", function (ev) {
    if (ev.target.closest("button,.vol,.pbar,.progline,.foot,input")) return;
    if (document.documentElement.classList.contains("ui-test")) return;
    applyBig(!big);
  });
  el.addEventListener("mouseenter", function () { clearTimeout(collapseTimer); });
  el.addEventListener("mouseleave", function () {
    clearTimeout(collapseTimer);
    if (!big || S.mode === "style3") return;
    collapseTimer = setTimeout(function () { applyBig(false); }, 2500);
  });

  /* ---------- 设置项 ---------- */
  function mkShowRow() {
    var r = document.createElement("div"); r.className = "row";
    var lab = document.createElement("span"); lab.className = "lab"; lab.textContent = "正在播放";
    var b = document.createElement("button"); b.textContent = "显示音乐播放器";
    var sync = function () { b.classList.toggle("on", !!S.showNowPlaying); };
    b.onclick = function () { S.showNowPlaying = !S.showNowPlaying; try { SP.save(); } catch (e) {} sync(); render(); };
    sync(); r.appendChild(lab); r.appendChild(b);
    return r;
  }
  function mkSizeRow() {
    var r = document.createElement("div"); r.className = "row";
    var lab = document.createElement("span"); lab.className = "lab"; lab.textContent = "唱片尺寸";
    var inp = document.createElement("input");
    inp.type = "range"; inp.min = 80; inp.max = 220; inp.step = 4; inp.value = SIZE;
    inp.style.width = "150px";
    var out = document.createElement("span");
    out.style.cssText = "font-size:12px;opacity:.7;min-width:44px";
    out.textContent = SIZE + "px";
    inp.addEventListener("input", function () { out.textContent = inp.value + "px"; applySize(parseInt(inp.value, 10), false); });
    inp.addEventListener("change", function () {
      applySize(parseInt(inp.value, 10), true);
      var half = SIZE / 2;
      if (pos.l > -half && pos.l < 0) { pos.l = -half; wrap.style.setProperty("--np-l", pos.l + "px"); S.npPos = { l: Math.round(pos.l), b: Math.round(pos.b) }; try { SP.save(); } catch (e) {} }
    });
    var reset = document.createElement("button");
    reset.textContent = "重置位置";
    reset.style.marginLeft = "6px";
    reset.onclick = function () {
      S.npPos = { l: -60, b: 104 };
      S.npSize = 120;
      applySize(120, false);
      pos.l = -60; pos.b = 104;
      wrap.style.setProperty("--np-l", "-60px");
      wrap.style.setProperty("--np-b", "104px");
      inp.value = 120; out.textContent = "120px";
      try { SP.save(); } catch (e) {}
      SP.toast && SP.toast("唱片位置与尺寸已重置");
    };
    r.appendChild(lab); r.appendChild(inp); r.appendChild(out); r.appendChild(reset);
    return r;
  }
  function mount() {
    var box = document.getElementById("ex-widget");
    if (!box) return false;
    box.appendChild(mkShowRow());
    box.appendChild(mkSizeRow());
    return true;
  }
  if (!mount()) setTimeout(mount, 700);

  var api = {
    setOpen: function (v) {
      if (document.body.classList.contains("mode-simple") && M.s2Island && M.s2Island.api) {
        M.s2Island.api.setOpen(!!v);
        return;
      }
      applyBig(!!v);
    },
    isOpen: function () {
      if (document.body.classList.contains("mode-simple") && M.s2Island && M.s2Island.api) {
        return M.s2Island.api.isOpen();
      }
      return !!big;
    },
    refresh: function () { refresh(true); retryCoverNow(true); },
    retryCover: function () { retryCoverNow(true); },
    getState: getState,
    subscribe: function (fn) {
      if (typeof fn !== "function") return function () {};
      subs.push(fn);
      return function () {
        var idx = subs.indexOf(fn);
        if (idx >= 0) subs.splice(idx, 1);
      };
    },
    action: sendMediaAction,
    seek: seekToRatio,
    setSeeking: function (v) { seeking = !!v; },
    setVolume: setVolumeLevel,
    loadVolume: loadVolume,
    cyclePlayMode: cyclePlayMode,
    playModeSvgs: playModeSvgs,
    fmt: fmt,
    debug: function () {
      return {
        open: !!big,
        hostDown: !!hostDown,
        playing: !!(data && data.playing),
        title: data ? data.title : "",
        artist: data ? data.artist : "",
        serverCover: !!(data && data.cover),
        coverShown: !!coverShown,
        hasCoverBg: !!coverBg,
        coverLoading: !!coverLoadingKey,
        coverRetries: coverRetries,
        coverLastStatus: coverLastStatus,
        coverLastErr: coverLastErr,
        progressRaf: !!progressRaf,
        subscribers: subs.length
      };
    }
  };
  M.nowPlaying.api = api;
  M.nowPlaying.debug = api.debug;
  return api;
    }
  };
})();
