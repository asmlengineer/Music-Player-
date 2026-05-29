/**
 * Music player — audio controlled via YouTube IFrame API.
 * Source: https://www.youtube.com/watch?v=nU1bY3lLnXE&list=RDnU1bY3lLnXE
 */

const VIDEO_ID = "nU1bY3lLnXE";
const PLAYLIST_ID = "RDnU1bY3lLnXE";

const YT_STATE = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
};

let ytPlayer = null;
let progressTimer = null;
let isSeeking = false;
let repeatPlaylist = true;

const els = {
  card: document.querySelector(".player-card"),
  artwork: document.getElementById("artwork"),
  statusBadge: document.getElementById("statusBadge"),
  trackTitle: document.getElementById("trackTitle"),
  trackArtist: document.getElementById("trackArtist"),
  progress: document.getElementById("progress"),
  currentTime: document.getElementById("currentTime"),
  duration: document.getElementById("duration"),
  btnPlay: document.getElementById("btnPlay"),
  iconPlay: document.querySelector(".icon-play"),
  iconPause: document.querySelector(".icon-pause"),
  btnPrev: document.getElementById("btnPrev"),
  btnNext: document.getElementById("btnNext"),
  btnMute: document.getElementById("btnMute"),
  iconVol: document.querySelector(".icon-vol"),
  iconMuted: document.querySelector(".icon-muted"),
  volume: document.getElementById("volume"),
  btnRepeat: document.getElementById("btnRepeat"),
  btnShuffle: document.getElementById("btnShuffle"),
};

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function setPlayingUI(playing) {
  els.card.classList.toggle("is-playing", playing);
  els.statusBadge.textContent = playing ? "Playing" : "Paused";
  els.statusBadge.classList.toggle("live", playing);
  els.iconPlay.hidden = playing;
  els.iconPause.hidden = !playing;
  els.btnPlay.setAttribute("aria-label", playing ? "Pause" : "Play");
  els.btnPlay.title = playing ? "Pause" : "Play";
}

function updateArtwork(videoId) {
  els.artwork.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

function updateTrackMeta() {
  if (!ytPlayer || typeof ytPlayer.getVideoData !== "function") return;
  const data = ytPlayer.getVideoData();
  if (data.title) els.trackTitle.textContent = data.title;
  const author = data.author || "YouTube";
  els.trackArtist.textContent = `${author} · YouTube Mix`;
  if (data.video_id) updateArtwork(data.video_id);
}

function refreshProgress() {
  if (!ytPlayer || isSeeking) return;
  const current = ytPlayer.getCurrentTime() || 0;
  const total = ytPlayer.getDuration() || 0;
  els.currentTime.textContent = formatTime(current);
  els.duration.textContent = formatTime(total);
  if (total > 0) {
    els.progress.value = (current / total) * 100;
  }
}

function startProgressLoop() {
  stopProgressLoop();
  progressTimer = setInterval(refreshProgress, 250);
}

function stopProgressLoop() {
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }
}

function onPlayerReady() {
  ytPlayer.setVolume(Number(els.volume.value));
  updateTrackMeta();
  refreshProgress();
  els.btnRepeat.classList.add("active");
}

function onPlayerStateChange(event) {
  const state = event.data;
  if (state === YT_STATE.PLAYING) {
    setPlayingUI(true);
    startProgressLoop();
    updateTrackMeta();
  } else if (state === YT_STATE.PAUSED) {
    setPlayingUI(false);
    stopProgressLoop();
    refreshProgress();
  } else if (state === YT_STATE.ENDED) {
    setPlayingUI(false);
    stopProgressLoop();
    if (repeatPlaylist) {
      ytPlayer.nextVideo();
    }
  } else if (state === YT_STATE.BUFFERING) {
    els.statusBadge.textContent = "Loading…";
  }
}

function togglePlay() {
  if (!ytPlayer) return;
  const state = ytPlayer.getPlayerState();
  if (state === YT_STATE.PLAYING) {
    ytPlayer.pauseVideo();
  } else {
    ytPlayer.playVideo();
  }
}

function seekToPercent(percent) {
  if (!ytPlayer) return;
  const total = ytPlayer.getDuration();
  if (!total) return;
  ytPlayer.seekTo((percent / 100) * total, true);
  refreshProgress();
}

function initYouTubePlayer() {
  ytPlayer = new YT.Player("yt-player", {
    height: "0",
    width: "0",
    videoId: VIDEO_ID,
    playerVars: {
      listType: "playlist",
      list: PLAYLIST_ID,
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      modestbranding: 1,
      rel: 0,
      playsinline: 1,
    },
    events: {
      onReady: onPlayerReady,
      onStateChange: onPlayerStateChange,
    },
  });
}

window.onYouTubeIframeAPIReady = initYouTubePlayer;

els.btnPlay.addEventListener("click", togglePlay);

els.btnPrev.addEventListener("click", () => {
  if (ytPlayer) ytPlayer.previousVideo();
});

els.btnNext.addEventListener("click", () => {
  if (ytPlayer) ytPlayer.nextVideo();
});

els.progress.addEventListener("input", () => {
  isSeeking = true;
  const total = ytPlayer?.getDuration() || 0;
  const current = (els.progress.value / 100) * total;
  els.currentTime.textContent = formatTime(current);
});

els.progress.addEventListener("change", () => {
  seekToPercent(Number(els.progress.value));
  isSeeking = false;
});

els.volume.addEventListener("input", () => {
  const vol = Number(els.volume.value);
  if (ytPlayer) ytPlayer.setVolume(vol);
  if (vol === 0) {
    els.iconVol.hidden = true;
    els.iconMuted.hidden = false;
  } else {
    els.iconVol.hidden = false;
    els.iconMuted.hidden = true;
  }
});

els.btnMute.addEventListener("click", () => {
  if (!ytPlayer) return;
  if (ytPlayer.isMuted()) {
    ytPlayer.unMute();
    els.iconVol.hidden = false;
    els.iconMuted.hidden = true;
    if (Number(els.volume.value) === 0) els.volume.value = 80;
    ytPlayer.setVolume(Number(els.volume.value));
  } else {
    ytPlayer.mute();
    els.iconVol.hidden = true;
    els.iconMuted.hidden = false;
  }
});

els.btnRepeat.addEventListener("click", () => {
  repeatPlaylist = !repeatPlaylist;
  els.btnRepeat.classList.toggle("active", repeatPlaylist);
});

els.btnShuffle.addEventListener("click", () => {
  if (!ytPlayer) return;
  const idx = Math.floor(Math.random() * 50);
  ytPlayer.playVideoAt(idx);
  els.btnShuffle.classList.add("active");
  setTimeout(() => els.btnShuffle.classList.remove("active"), 400);
});

document.addEventListener("keydown", (e) => {
  if (e.target.matches("input")) return;
  if (!ytPlayer) return;

  switch (e.code) {
    case "Space":
      e.preventDefault();
      togglePlay();
      break;
    case "ArrowLeft":
      e.preventDefault();
      ytPlayer.seekTo(Math.max(0, (ytPlayer.getCurrentTime() || 0) - 10), true);
      refreshProgress();
      break;
    case "ArrowRight":
      e.preventDefault();
      ytPlayer.seekTo((ytPlayer.getCurrentTime() || 0) + 10, true);
      refreshProgress();
      break;
    case "ArrowUp": {
      e.preventDefault();
      const v = Math.min(100, Number(els.volume.value) + 5);
      els.volume.value = v;
      ytPlayer.setVolume(v);
      ytPlayer.unMute();
      els.iconVol.hidden = false;
      els.iconMuted.hidden = true;
      break;
    }
    case "ArrowDown": {
      e.preventDefault();
      const v = Math.max(0, Number(els.volume.value) - 5);
      els.volume.value = v;
      ytPlayer.setVolume(v);
      break;
    }
    case "KeyM":
      els.btnMute.click();
      break;
    default:
      break;
  }
});
