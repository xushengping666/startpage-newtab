/* [S3] 漂浮布局。通过组合根注入数据与控件，不创建存储、轮询或第二套 Dock。 */
(function (M) {
  "use strict";
  M.floating = { init: function ({ S, bus, player, makeIcon, notes }) {
    const byId = id => document.getElementById(id);
    const widgets = byId("floatingWidgets"), links = byId("floatLinks");
    const track = byId("floatTrack"), play = byId("floatPlay");
    let active = false;
    let releaseMusic, releaseSearch;

    function showPlayer(open) {
      if (!player) return;
      player.setOpen(open);
      track.setAttribute("aria-expanded", String(open));
      track.setAttribute("aria-label", open ? "收起音乐播放器" : "展开音乐播放器");
    }
    let lastMusic;
    function updateMusic(state, kind) {
      if (kind === "progress" || kind === "volume") return;
      // 宿主定期上报相同曲目信息，胶囊只在内容改变时更新。
      if (lastMusic && state.show === lastMusic.show && state.coverBg === lastMusic.coverBg &&
          state.title === lastMusic.title && state.artist === lastMusic.artist && state.album === lastMusic.album &&
          state.playing === lastMusic.playing && state.hostDown === lastMusic.hostDown) return;
      lastMusic = state;
      const musicBox = byId("floatMusic");
      if (musicBox) musicBox.hidden = !state.show;
      if (!state.show && player.isOpen()) showPlayer(false);
      const cover = byId("floatCover");
      cover.style.backgroundImage = state.coverBg || "none";
      cover.textContent = state.coverBg ? "" : "♪";
      byId("floatSong").textContent = state.title || "未在播放";
      byId("floatArtist").textContent = state.artist || state.album || (state.hostDown ? "等待播放器连接" : "音乐");
      play.setAttribute("aria-label", state.playing ? "暂停" : "播放");
      play.querySelector("path").setAttribute("d", state.playing ? "M6 5h4v14H6zm8 0h4v14h-4z" : "M8 5v14l11-7z");
    }

    function dismiss(event) {
      if (player?.isOpen() && !event.target.closest(".npwrap, #floatMusic")) showPlayer(false);
    }
    function escape(event) {
      if (event.key === "Escape" && player?.isOpen()) showPlayer(false);
    }
    function sync(mode) {
      const enabled = mode === "style3";
      if (links) { links.hidden = true; links.replaceChildren(); }
      if (enabled === active) return;
      active = enabled;
      widgets.hidden = !active;
      notes.setActive(active, () => { if (player?.isOpen()) showPlayer(false); });
      if (!active) {
        releaseMusic?.();
        lastMusic = null;
        releaseSearch?.();
        releaseSearch = null;
        showPlayer(false);
        document.removeEventListener("pointerdown", dismiss, true);
        document.removeEventListener("keydown", escape);
        return;
      }
      releaseSearch = bus.on("search:focus", ev => {
        const on = typeof ev === "boolean" ? ev : !!(ev && ev.on);
        if (on && player?.isOpen()) showPlayer(false);
      });
      if (player) {
        if (player.isOpen()) showPlayer(false);
        updateMusic(player.getState());
        releaseMusic = player.subscribe(updateMusic);
      }
      document.addEventListener("pointerdown", dismiss, true);
      document.addEventListener("keydown", escape);
    }
    const musicBox = byId("floatMusic");
    if (musicBox) musicBox.onclick = ev => {
      if (ev.target && ev.target.closest && ev.target.closest("#floatPlay")) return;
      if (!player) return;
      notes.close();
      showPlayer(!player.isOpen());
    };
    if (play) play.onclick = ev => {
      ev.stopPropagation();
      if (player) player.action("playpause");
    };
    bus.on("mode:changing", sync);
    sync(S.mode);
  }};
})(window.SPModules);
