/*
 * 样式二（body.mode-simple）底部居中灵动岛音乐组件。
 *
 * 职责：
 * - 单容器弹性形变（idle 极小音符胶囊 / compact 紧凑播放胶囊 / peek 悬停快捷控制 / pulse 切歌播报 / expanded 完整控制卡片）；
 * - 复用 modules/now-playing.js 的单路轮询与播放控制 API（零额外网络请求与计时器）；
 * - 跟随主题莫奈毛玻璃（深浅模式、实时模糊/省电半透明、莫奈开关）；
 * - 严格仅在 body.mode-simple 激活，不影响样式一与样式三的黑胶唱片。
 *
 * 依赖 ctx：S、nowPlaying、bus。
 * 对外：init(ctx) -> { setOpen, isOpen, sync, debug }。
 */
(function () {
  var M = window.SPModules = window.SPModules || {};

  var ICON_NOTE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
  var ICON_PREV = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M7 5h2v14H7zM20 5v14l-10-7z"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M15 5h2v14h-2zM4 5v14l10-7z"/></svg>';
  var ICON_PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5h3v14H8zM13 5h3v14h-3z"/></svg>';
  var ICON_VOL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>';
  var ICON_DOWN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  var def = {
    meta: { label: "样式二灵动岛", description: "样式二底部居中灵动岛音乐组件（复用全局毛玻璃材质）" },
    init: function (ctx) {
      ctx = ctx || {};
      var np = ctx.nowPlaying || (M.nowPlaying && M.nowPlaying.api) || null;
      var bus = ctx.bus || M.busApi || null;
      if (!np || typeof np.getState !== "function") return null;

      function isSimple() {
        return document.body && document.body.classList.contains("mode-simple");
      }

      /* ---------- DOM 挂载（单容器变形） ---------- */
      var host = document.querySelector(".ui") || document.body;

      var scrim = document.createElement("div");
      scrim.id = "s2IslandScrim";
      scrim.className = "s2-island-scrim";
      host.appendChild(scrim);

      var root = document.createElement("div");
      root.id = "s2Island";
      root.className = "s2-island";
      root.setAttribute("data-state", "idle");
      root.setAttribute("role", "region");
      root.setAttribute("aria-label", "灵动岛音乐播放器");
      root.innerHTML =
        '<div class="s2i-bar">' +
          '<div class="s2i-thumb"><span class="s2i-note">' + ICON_NOTE + '</span></div>' +
          '<span class="s2i-dot" aria-hidden="true"></span>' +
          '<div class="s2i-meta">' +
            '<div class="s2i-t">未在播放</div>' +
            '<div class="s2i-sub"></div>' +
          '</div>' +
          '<div class="s2i-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
          '<div class="s2i-quick">' +
            '<button type="button" data-a="prev" title="上一首" aria-label="上一首">' + ICON_PREV + '</button>' +
            '<button type="button" data-a="playpause" title="播放/暂停" aria-label="播放或暂停">' + ICON_PLAY + '</button>' +
            '<button type="button" data-a="next" title="下一首" aria-label="下一首">' + ICON_NEXT + '</button>' +
          '</div>' +
          '<div class="s2i-mini-prog" aria-hidden="true"><div class="s2i-mini-fill"></div></div>' +
        '</div>' +
        '<div class="s2i-card">' +
          '<div class="s2i-top">' +
            '<div class="s2i-cover"><span class="s2i-cover-note">♪</span></div>' +
            '<div class="s2i-info">' +
              '<div class="s2i-ct">未在播放</div>' +
              '<div class="s2i-ca"></div>' +
              '<div class="s2i-cl"></div>' +
            '</div>' +
            '<div class="s2i-top-r">' +
              '<div class="s2i-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
              '<button type="button" class="s2i-close" title="收起" aria-label="收起播放器">' + ICON_DOWN + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="s2i-prog">' +
            '<span class="s2i-tcur">0:00</span>' +
            '<div class="s2i-pbar"><div class="s2i-pfill"></div><div class="s2i-pthumb"></div></div>' +
            '<span class="s2i-tdur">0:00</span>' +
          '</div>' +
          '<div class="s2i-ctrls">' +
            '<button type="button" class="s2i-mode" title="顺序播放" aria-label="切换播放模式"></button>' +
            '<div class="s2i-btns">' +
              '<button type="button" data-a="prev" title="上一首" aria-label="上一首">' + ICON_PREV + '</button>' +
              '<button type="button" data-a="playpause" title="播放/暂停" aria-label="播放或暂停">' + ICON_PLAY + '</button>' +
              '<button type="button" data-a="next" title="下一首" aria-label="下一首">' + ICON_NEXT + '</button>' +
            '</div>' +
            '<div class="s2i-vol">' +
              ICON_VOL +
              '<input type="range" min="0" max="100" value="30" aria-label="音量">' +
              '<span class="s2i-vlab">30</span>' +
            '</div>' +
          '</div>' +
        '</div>';
      host.appendChild(root);

      /* ---------- DOM 引用 ---------- */
      var thumb = root.querySelector(".s2i-thumb");
      var thumbNote = root.querySelector(".s2i-note");
      var barTitle = root.querySelector(".s2i-t");
      var barSub = root.querySelector(".s2i-sub");
      var miniFill = root.querySelector(".s2i-mini-fill");
      var quickBtns = root.querySelectorAll(".s2i-quick button");
      var quickPP = root.querySelector('.s2i-quick button[data-a="playpause"]');

      var cover = root.querySelector(".s2i-cover");
      var coverNote = root.querySelector(".s2i-cover-note");
      var cardTitle = root.querySelector(".s2i-ct");
      var cardArtist = root.querySelector(".s2i-ca");
      var cardAlbum = root.querySelector(".s2i-cl");
      var closeBtn = root.querySelector(".s2i-close");

      var pbar = root.querySelector(".s2i-pbar");
      var pfill = root.querySelector(".s2i-pfill");
      var pthumb = root.querySelector(".s2i-pthumb");
      var tcur = root.querySelector(".s2i-tcur");
      var tdur = root.querySelector(".s2i-tdur");

      var modeBtn = root.querySelector(".s2i-mode");
      var cardBtns = root.querySelectorAll(".s2i-btns button");
      var cardPP = root.querySelector('.s2i-btns button[data-a="playpause"]');
      var volInp = root.querySelector(".s2i-vol input");
      var volLab = root.querySelector(".s2i-vlab");

      /* ---------- 内部状态 ---------- */
      var expanded = false;
      var peeking = false;
      var pulsing = false;
      var seeking = false;
      var hoverInTimer = 0;
      var hoverOutTimer = 0;
      var pulseTimer = 0;
      var lastTrackKey = "";
      var hasSyncedOnce = false;
      var lastState = null;

      function computeVisualState(st) {
        if (expanded) return "expanded";
        if (!st || !st.has) return peeking ? "idle-peek" : "idle";
        if (peeking) return "peek";
        if (pulsing) return "pulse";
        return "compact";
      }

      function syncDotsOffset() {
        var dots = document.getElementById("saDots");
        var showDots = !!(dots && dots.style.display && dots.style.display !== "none");
        root.classList.toggle("has-dots", showDots);
      }

      function applyVisualState(st) {
        syncDotsOffset();
        var next = computeVisualState(st || lastState);
        if (root.getAttribute("data-state") !== next) {
          root.setAttribute("data-state", next);
        }
        root.classList.toggle("expanded", expanded);
        scrim.classList.toggle("on", expanded && isSimple());
      }

      function triggerPulse() {
        clearTimeout(pulseTimer);
        if (expanded || peeking || !isSimple()) return;
        pulsing = true;
        applyVisualState(lastState);
        pulseTimer = setTimeout(function () {
          pulsing = false;
          applyVisualState(lastState);
        }, 2600);
      }

      function setOpen(v) {
        var next = !!v;
        if (next === expanded) return;
        expanded = next;
        clearTimeout(hoverInTimer);
        clearTimeout(hoverOutTimer);
        clearTimeout(pulseTimer);
        pulsing = false;
        if (expanded) {
          peeking = false;
          try { np.loadVolume(); } catch (e) {}
          try { if (typeof np.retryCover === "function") np.retryCover(); } catch (e) {}
          sync(np.getState(), "state", true);
        }
        applyVisualState(lastState);
      }

      function paintProgress(pos, dur) {
        var pct = dur > 0 ? Math.max(0, Math.min(100, (pos / dur) * 100)) : 0;
        var wStr = pct.toFixed(2) + "%";
        if (pfill.style.width !== wStr) pfill.style.width = wStr;
        if (pthumb.style.left !== wStr) pthumb.style.left = wStr;
        if (miniFill.style.width !== wStr) miniFill.style.width = wStr;
        var cTxt = np.fmt(pos);
        var dTxt = np.fmt(dur);
        if (tcur.textContent !== cTxt) tcur.textContent = cTxt;
        if (tdur.textContent !== dTxt) tdur.textContent = dTxt;
      }

      function paintMode(mode) {
        if (!modeBtn) return;
        var svgs = np.playModeSvgs || {};
        var html = svgs[mode] || svgs.list || "";
        if (modeBtn.dataset.mode !== mode) {
          modeBtn.dataset.mode = mode;
          modeBtn.innerHTML = html;
          modeBtn.title = mode === "one" ? "单曲循环" : mode === "shuffle" ? "随机播放" : "顺序播放";
          modeBtn.classList.toggle("on", mode !== "list");
        }
      }

      function paintVol(v) {
        var nv = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
        if (volInp && String(volInp.value) !== String(nv)) volInp.value = nv;
        if (volInp) volInp.style.setProperty("--vol", nv + "%");
        if (volLab && volLab.textContent !== String(nv)) volLab.textContent = String(nv);
      }

      function sync(st, kind, force) {
        if (!st) st = np.getState();
        lastState = st;
        if (!force && !isSimple()) return;

        root.classList.toggle("hidden-opt", !st.show);
        if (!st.show) {
          if (expanded) setOpen(false);
          return;
        }

        if (kind === "progress") {
          if (!seeking) paintProgress(st.pos, st.dur);
          return;
        }
        if (kind === "volume") {
          paintVol(st.volume);
          return;
        }
        if (kind === "mode") {
          paintMode(st.playMode);
          return;
        }

        root.classList.toggle("playing", !!st.playing);
        root.classList.toggle("offline", !!st.hostDown);
        root.classList.toggle("has-track", !!st.has);

        var titleText = st.hostDown ? "桥接未连接" : (st.has ? st.title : "未在播放");
        var subText = st.hostDown ? "正在尝试启动…" : (st.has ? st.artist : "点击展开");
        var albumText = st.has ? st.album : "";

        if (barTitle.textContent !== titleText) barTitle.textContent = titleText;
        if (barSub.textContent !== subText) barSub.textContent = subText;
        if (cardTitle.textContent !== titleText) cardTitle.textContent = titleText;
        var cardSub = st.hostDown ? "正在尝试启动…" : (st.has ? st.artist : "");
        if (cardArtist.textContent !== cardSub) cardArtist.textContent = cardSub;
        if (cardAlbum.textContent !== albumText) cardAlbum.textContent = albumText;
        root.classList.toggle("has-sub", !!subText && !!st.has);

        /* 封面同步 */
        if (st.coverBg) {
          if (thumb.style.backgroundImage !== st.coverBg) thumb.style.backgroundImage = st.coverBg;
          if (cover.style.backgroundImage !== st.coverBg) cover.style.backgroundImage = st.coverBg;
          thumbNote.style.display = "none";
          coverNote.style.display = "none";
        } else {
          if (thumb.style.backgroundImage) thumb.style.backgroundImage = "";
          if (cover.style.backgroundImage) cover.style.backgroundImage = "";
          thumbNote.style.display = "";
          coverNote.style.display = "";
          var rawGlyph = st.has ? String(st.title || albumText || "").replace(/^[\s「『【《（(\["'·\-—]+/, "") : "";
          var glyph = (rawGlyph || "♪").slice(0, 1);
          if (coverNote.textContent !== glyph) coverNote.textContent = glyph;
        }

        /* 播放/暂停按钮图标与禁用态 */
        var iconState = st.playing ? "pause" : "play";
        if (quickPP && quickPP.dataset.icon !== iconState) {
          quickPP.dataset.icon = iconState;
          quickPP.innerHTML = iconState === "pause" ? ICON_PAUSE : ICON_PLAY;
        }
        if (cardPP && cardPP.dataset.icon !== iconState) {
          cardPP.dataset.icon = iconState;
          cardPP.innerHTML = iconState === "pause" ? ICON_PAUSE : ICON_PLAY;
        }
        for (var i = 0; i < quickBtns.length; i++) quickBtns[i].disabled = !st.has;
        for (var j = 0; j < cardBtns.length; j++) cardBtns[j].disabled = !st.has;

        if (!seeking) paintProgress(st.pos, st.dur);
        paintMode(st.playMode);
        paintVol(st.volume);

        /* 切歌脉冲播报：仅在已经同步过且切到不同曲目时触发 */
        var tKey = st.has ? (st.title + "\u0001" + st.artist) : "";
        if (hasSyncedOnce && tKey && tKey !== lastTrackKey) {
          lastTrackKey = tKey;
          triggerPulse();
        } else {
          lastTrackKey = tKey;
        }
        hasSyncedOnce = true;

        applyVisualState(st);
      }

      /* ---------- 交互绑定 ---------- */
      root.addEventListener("mouseenter", function () {
        clearTimeout(hoverOutTimer);
        if (expanded) return;
        clearTimeout(hoverInTimer);
        hoverInTimer = setTimeout(function () {
          peeking = true;
          clearTimeout(pulseTimer);
          pulsing = false;
          applyVisualState(lastState);
        }, 65);
      });

      root.addEventListener("mouseleave", function () {
        clearTimeout(hoverInTimer);
        if (expanded) return;
        clearTimeout(hoverOutTimer);
        hoverOutTimer = setTimeout(function () {
          peeking = false;
          applyVisualState(lastState);
        }, 160);
      });

      root.addEventListener("click", function (ev) {
        if (ev.target.closest("button, input, .s2i-pbar")) return;
        if (!expanded) {
          setOpen(true);
        }
      });

      if (closeBtn) {
        closeBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          setOpen(false);
        });
      }

      scrim.addEventListener("click", function () {
        setOpen(false);
      });

      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && expanded) {
          setOpen(false);
        }
      });

      function bindMediaBtn(btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          np.action(btn.dataset.a);
        });
      }
      for (var q = 0; q < quickBtns.length; q++) bindMediaBtn(quickBtns[q]);
      for (var c = 0; c < cardBtns.length; c++) bindMediaBtn(cardBtns[c]);

      if (modeBtn) {
        modeBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          np.cyclePlayMode();
          modeBtn.classList.remove("spin");
          void modeBtn.offsetWidth;
          modeBtn.classList.add("spin");
        });
      }

      if (volInp) {
        volInp.addEventListener("input", function () {
          paintVol(volInp.value);
          np.setVolume(volInp.value, false);
        });
        volInp.addEventListener("change", function () {
          paintVol(volInp.value);
          np.setVolume(volInp.value, true);
        });
      }

      function ratioFromEvent(ev) {
        var r = pbar.getBoundingClientRect();
        return r.width > 0 ? Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) : 0;
      }
      pbar.addEventListener("pointerdown", function (ev) {
        var st = lastState;
        if (!st || !st.dur) return;
        ev.preventDefault();
        ev.stopPropagation();
        seeking = true;
        np.setSeeking(true);
        try { pbar.setPointerCapture(ev.pointerId); } catch (e) {}
        var ratio = ratioFromEvent(ev);
        paintProgress(st.dur * ratio, st.dur);
      });
      pbar.addEventListener("pointermove", function (ev) {
        if (!seeking || !lastState || !lastState.dur) return;
        var ratio = ratioFromEvent(ev);
        paintProgress(lastState.dur * ratio, lastState.dur);
      });
      function finishSeek(ev) {
        if (!seeking) return;
        seeking = false;
        np.setSeeking(false);
        try { pbar.releasePointerCapture(ev.pointerId); } catch (e) {}
        var ratio = ratioFromEvent(ev);
        np.seek(ratio, true);
      }
      pbar.addEventListener("pointerup", finishSeek);
      pbar.addEventListener("pointercancel", function () {
        seeking = false;
        np.setSeeking(false);
      });

      /* 订阅播放状态与全局事件 */
      np.subscribe(function (st, kind) {
        sync(st, kind, false);
      });
      if (bus && typeof bus.on === "function") {
        bus.on("search:focus", function (ev) {
          var on = typeof ev === "boolean" ? ev : !!(ev && ev.on);
          if (on && expanded) setOpen(false);
        });
        bus.on("shortcuts:changed", function () {
          if (isSimple()) syncDotsOffset();
        });
      }

      /* 切入/切出样式二时同步展示或收起 */
      var lastModeSimple = isSimple();
      try {
        var mo = new MutationObserver(function () {
          var nowSimple = isSimple();
          if (nowSimple === lastModeSimple) return;
          lastModeSimple = nowSimple;
          if (nowSimple) {
            sync(np.getState(), "state", true);
          } else {
            if (expanded) setOpen(false);
            peeking = false;
            pulsing = false;
            scrim.classList.remove("on");
          }
        });
        mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      } catch (e) {}

      /* 首次同步 */
      sync(np.getState(), "state", true);

      var api = {
        setOpen: setOpen,
        isOpen: function () { return !!expanded; },
        sync: function () { sync(np.getState(), "state", true); },
        pulse: triggerPulse,
        debug: function () {
          return {
            active: isSimple(),
            state: root.getAttribute("data-state"),
            expanded: !!expanded,
            peeking: !!peeking,
            pulsing: !!pulsing,
            playing: !!(lastState && lastState.playing),
            title: lastState ? lastState.title : ""
          };
        }
      };
      M.s2Island.api = api;
      M.s2Island.debug = api.debug;
      return api;
    }
  };

  if (typeof M.register === "function") {
    M.register("s2Island", def);
  } else {
    M.s2Island = def;
  }
})();
