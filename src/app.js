import { ENERGY_LABELS, exerciseGifUrl } from "./catalog.js";
import {
  PREP_TRANSITION_SEC,
  composeSession,
  swapExerciseInSession,
  computePhaseSegments,
  buildFinisherStep,
  totalRemainingSec,
  loadRecentIds,
  recordRecentIds,
  loadFavorites,
  saveFavorite,
  deleteFavorite,
  loadMeditations,
  addCustomMeditation,
  loadMorningWall,
  recordMorningEntry,
  getCurrentWeekActivity,
  pickMorningTitle,
  summarizeSessionZones,
  sanitizeNtfyTopic,
  buildNtfyCurl,
  loadSpotifyPlaylists,
  addSpotifyPlaylist,
  deleteSpotifyPlaylist,
  resolveSpotifySelection
} from "./engine.js";
import { createStudioAudio, createBeatEngine, createVoicePlayer } from "./studio-audio.js";
import { createStudioFx } from "./studio-fx.js";
import { createSpotifyPlayer } from "./spotify-player.js";

const PREFS_KEY = "smm_prefs";
const TIMER_RING_CIRC = 295.3;
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function loadPrefs() {
  const defaults = {
    energy: "medium",
    durationMin: 30,
    focus: "all",
    beatMode: "sim",
    audioEnabled: true,
    voiceEnabled: true,
    spotifyMode: "random"
  };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const energy = ["low", "medium", "high"].includes(parsed.energy) ? parsed.energy : defaults.energy;
    const durationMin = [15, 30, 45].includes(Number(parsed.durationMin))
      ? Number(parsed.durationMin)
      : defaults.durationMin;
    const focus = ["all", "back", "cardio"].includes(parsed.focus) ? parsed.focus : defaults.focus;
    // Jamais restaurer "mic" au démarrage (évite prompt permission surprise)
    const beatMode = parsed.beatMode === "off" ? "off" : "sim";
    const spotifyMode =
      typeof parsed.spotifyMode === "string" && parsed.spotifyMode.trim()
        ? parsed.spotifyMode.trim()
        : defaults.spotifyMode;
    return {
      energy,
      durationMin,
      focus: energy === "low" && focus === "cardio" ? "all" : focus,
      beatMode,
      audioEnabled: typeof parsed.audioEnabled === "boolean" ? parsed.audioEnabled : true,
      voiceEnabled: typeof parsed.voiceEnabled === "boolean" ? parsed.voiceEnabled : true,
      spotifyMode
    };
  } catch {
    return defaults;
  }
}

const initialPrefs = loadPrefs();

const state = {
  energy: initialPrefs.energy,
  durationMin: initialPrefs.durationMin,
  focus: initialPrefs.focus,
  audioEnabled: initialPrefs.audioEnabled,
  voiceEnabled: initialPrefs.voiceEnabled,
  spotifyMode: initialPrefs.spotifyMode,
  activeSpotifyPlaylist: null,
  spotifyOpenedByFallback: false,
  portalSession: null,
  currentSession: null,
  completedSession: null,
  activeWallEntryId: null,
  inFinisher: false,
  finisherDone: false,
  stepIndex: 0,
  inPrep: false,
  remainingSec: 0,
  stepTotalSec: 1,
  halfwayFired: false,
  paused: false,
  timerId: null,
  breathTimerId: null,
  cinemaTimerId: null,
  cinemaPinned: false,
  wakeLock: null
};

function savePrefs() {
  try {
    const mode = beatEngine.getMode();
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        energy: state.energy,
        durationMin: state.durationMin,
        focus: state.focus,
        beatMode: mode === "off" ? "off" : "sim",
        audioEnabled: state.audioEnabled,
        voiceEnabled: state.voiceEnabled,
        spotifyMode: state.spotifyMode
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

// --- DOM ---
const viewCheckin = document.getElementById("view-checkin");
const viewPreview = document.getElementById("view-preview");
const viewPlayer = document.getElementById("view-player");
const viewDone = document.getElementById("view-done");

const btnWallOpen = document.getElementById("btn-wall-open");
const btnFavoritesOpen = document.getElementById("btn-favorites-open");
const favCountEl = document.getElementById("fav-count");
const btnBeatMode = document.getElementById("btn-beat-mode");
const btnVoiceToggle = document.getElementById("btn-voice-toggle");
const btnAudioToggle = document.getElementById("btn-audio-toggle");
const btnNtfyOpen = document.getElementById("btn-ntfy-open");
const btnSpotifyToggle = document.getElementById("btn-spotify-toggle");
const spotifyDock = document.getElementById("spotify-dock");
const btnSpotifyClose = document.getElementById("btn-spotify-close");
const spotifyEmbedHost = document.getElementById("spotify-embed-host");
const spotifyChips = document.getElementById("spotify-chips");
const spotifyActiveNote = document.getElementById("spotify-active-note");

const morningGreeting = document.getElementById("morning-greeting");
const weeklyRhythm = document.getElementById("weekly-rhythm");
const durKnob = document.getElementById("dur-knob");
const portalOrbCircle = document.getElementById("portal-orb-circle");
const portalGif = document.getElementById("portal-gif");
const portalMedEmblem = document.getElementById("portal-med-emblem");
const portalMissionEyebrow = document.getElementById("portal-mission-eyebrow");
const portalMissionName = document.getElementById("portal-mission-name");
const portalMissionSpecs = document.getElementById("portal-mission-specs");
const btnQuickLaunch = document.getElementById("btn-quick-launch");
const btnPortalReroll = document.getElementById("btn-portal-reroll");
const btnOpenPreview = document.getElementById("btn-open-preview");

const previewBadge = document.getElementById("preview-badge");
const previewTitle = document.getElementById("preview-title");
const previewSubtitle = document.getElementById("preview-subtitle");
const previewLayout = document.getElementById("preview-layout");
const previewBlocks = document.getElementById("preview-blocks");
const previewInspector = document.getElementById("preview-inspector");
const inspectorImg = document.getElementById("inspector-img");
const inspectorName = document.getElementById("inspector-name");
const inspectorPosture = document.getElementById("inspector-posture");
const btnMedAddOpen = document.getElementById("btn-med-add-open");

const sessionBadge = document.getElementById("session-badge");
const globalTimerEl = document.getElementById("global-timer");
const stepCounter = document.getElementById("step-counter");
const btnCinema = document.getElementById("btn-cinema");
const broadcastTimeline = document.getElementById("broadcast-timeline");
const workoutStage = document.getElementById("workout-stage");
const meditationStage = document.getElementById("meditation-stage");
const bgWatermark = document.getElementById("bg-watermark");
const gifSquircle = document.getElementById("gif-squircle");
const visualStage = document.getElementById("visual-stage");
const tvStagePill = document.getElementById("tv-stage-pill");
const exerciseImg = document.getElementById("exercise-img");
const exerciseImgFallback = document.getElementById("exercise-img-fallback");
const btnLiveSwap = document.getElementById("btn-live-swap");
const restSanctuary = document.getElementById("rest-sanctuary");
const breathPhaseTxt = document.getElementById("breath-phase-txt");
const restUpnext = document.getElementById("rest-upnext");
const restUpnextImg = document.getElementById("rest-upnext-img");
const restUpnextLabel = document.getElementById("rest-upnext-label");
const stepPhase = document.getElementById("step-phase");
const roundDots = document.getElementById("round-dots");
const stepTitle = document.getElementById("step-title");
const timerRing = document.getElementById("timer-ring");
const timerPct = document.getElementById("timer-pct");
const timerStatus = document.getElementById("timer-status");
const timerValue = document.getElementById("timer-value");
const cardPosture = document.getElementById("card-posture");
const cardBreath = document.getElementById("card-breath");
const stepPosture = document.getElementById("step-posture");
const stepBreath = document.getElementById("step-breath");
const nextStepEl = document.getElementById("next-step");
const btnPowerup = document.getElementById("btn-powerup");
const medTitle = document.getElementById("med-title");
const medSource = document.getElementById("med-source");
const medPlayerSlot = document.getElementById("med-player-slot");

const btnPrev = document.getElementById("btn-prev");
const btnPause = document.getElementById("btn-pause");
const btnNext = document.getElementById("btn-next");
const btnQuit = document.getElementById("btn-quit");

const doneBadgeTitle = document.getElementById("done-badge-title");
const doneSummary = document.getElementById("done-summary");
const doneStats = document.getElementById("done-stats");
const statMinEl = document.getElementById("stat-min");
const statExEl = document.getElementById("stat-ex");
const statRndEl = document.getElementById("stat-rnd");
const doneZonesEl = document.getElementById("done-zones");
const finisherCard = document.getElementById("finisher-card");
const btnStartFinisher = document.getElementById("btn-start-finisher");
const finisherDoneBadge = document.getElementById("finisher-done-badge");
const favNameInput = document.getElementById("fav-name-input");
const btnSaveFav = document.getElementById("btn-save-fav");
const favSaveStatus = document.getElementById("fav-save-status");
const doneMosaicGrid = document.getElementById("done-mosaic-grid");

const warpPortal = document.getElementById("warp-portal");
const warpTitle = document.getElementById("warp-title");
const shockRing = document.getElementById("shock-ring");
const shockWord = document.getElementById("shock-word");
const hypeToast = document.getElementById("hype-toast");

// --- Audio, Beat & Visual FX Engines ---
let toastTimerId = null;
function showHypeToast(msg, durationMs = 2400) {
  hypeToast.textContent = msg;
  hypeToast.classList.add("show");
  clearTimeout(toastTimerId);
  toastTimerId = setTimeout(() => hypeToast.classList.remove("show"), durationMs);
}

const studioAudio = createStudioAudio({ isEnabled: () => state.audioEnabled });
const beatEngine = createBeatEngine({
  onStatus: (msg) => {
    showHypeToast(msg, 2600);
    updateBeatButtonUI();
    studioFx.syncState();
  }
});
beatEngine.setMode(initialPrefs.beatMode);

const studioFx = createStudioFx({
  bgCanvas: document.getElementById("stage-canvas"),
  eqCanvas: document.getElementById("radial-eq"),
  fxCanvas: document.getElementById("fx-canvas"),
  pulseTargets: {
    beam1: document.getElementById("beam-1"),
    beam2: document.getElementById("beam-2"),
    edgeGlow: document.getElementById("edge-glow"),
    brandMark: document.getElementById("brand-mark"),
    orbCircle: portalOrbCircle,
    gifSquircle
  },
  getMood: () => document.body.dataset.mood || state.energy || "medium",
  sampleBeat: (now, mood) => beatEngine.sample(now, mood),
  isPlayerVisible: () => !viewPlayer.hidden && state.currentSession?.kind === "workout"
});

// --- Voix Coach Neurale Denise (Web Audio) + fallback speechSynthesis hors-ligne ---
function fallbackSpeechSpeak(text) {
  if (!state.voiceEnabled || !text || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "fr-FR";
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  } catch {
    // Fallback silencieux
  }
}

const voicePlayer = createVoicePlayer({
  isEnabled: () => state.voiceEnabled,
  fallbackSpeak: fallbackSpeechSpeak
});

function restClipId(step) {
  return step?.blockTitle === "Transition" ? "sys-rest-block" : "sys-rest-round";
}

function stopVoice() {
  voicePlayer.stop();
}

function speakClip(clipId, fallbackText) {
  voicePlayer.play(clipId, fallbackText);
}

// --- Wake Lock ---
async function requestWakeLock() {
  if (!("wakeLock" in navigator)) return;
  try {
    state.wakeLock = await navigator.wakeLock.request("screen");
  } catch {
    state.wakeLock = null;
  }
}

function releaseWakeLock() {
  if (state.wakeLock) {
    state.wakeLock.release().catch(() => {});
    state.wakeLock = null;
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && !viewPlayer.hidden) {
    requestWakeLock();
  }
});

// --- Helpers UI ---
function formatTime(sec) {
  const safe = Math.max(0, sec);
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function setMood(mood) {
  document.body.dataset.mood = mood || "medium";
}

function flashShock(word) {
  if (reducedMotionQuery.matches) return;
  shockWord.textContent = word;
  shockRing.classList.remove("go");
  shockWord.classList.remove("go");
  void shockWord.offsetWidth;
  shockRing.classList.add("go");
  shockWord.classList.add("go");
}

function clearCinemaTimer() {
  clearTimeout(state.cinemaTimerId);
  state.cinemaTimerId = null;
}

function resetCinemaInactivity() {
  clearCinemaTimer();
  if (!state.cinemaPinned) {
    document.body.classList.remove("cinema-dim");
  }
  if (
    !viewPlayer.hidden &&
    !state.paused &&
    state.currentSession?.kind === "workout" &&
    !document.querySelector("dialog[open]") &&
    !state.cinemaPinned
  ) {
    state.cinemaTimerId = setTimeout(() => {
      if (!viewPlayer.hidden && !state.paused && !document.querySelector("dialog[open]")) {
        document.body.classList.add("cinema-dim");
      }
    }, 6000);
  }
}

function exitCinemaMode() {
  clearCinemaTimer();
  state.cinemaPinned = false;
  document.body.classList.remove("cinema-dim");
  btnCinema.setAttribute("aria-pressed", "false");
  btnCinema.classList.remove("is-on");
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
}

function showView(target) {
  viewCheckin.hidden = target !== viewCheckin;
  viewPreview.hidden = target !== viewPreview;
  viewPlayer.hidden = target !== viewPlayer;
  viewDone.hidden = target !== viewDone;

  if (target !== viewPlayer) {
    document.body.classList.remove("sprint-pulse");
    exitCinemaMode();
  }
  if (target === viewCheckin || target === viewPreview) {
    setMood(state.energy);
  }
  studioFx.syncState();
}

function refreshFavCount() {
  favCountEl.textContent = String(loadFavorites(localStorage).length);
}

function updateTopbarTogglesUI() {
  btnVoiceToggle.setAttribute("aria-pressed", String(state.voiceEnabled));
  btnVoiceToggle.textContent = `🗣️ Coach : ${state.voiceEnabled ? "ON" : "OFF"}`;
  btnVoiceToggle.classList.toggle("is-on", state.voiceEnabled);

  btnAudioToggle.setAttribute("aria-pressed", String(state.audioEnabled));
  btnAudioToggle.textContent = `🔊 Sons : ${state.audioEnabled ? "ON" : "OFF"}`;
  btnAudioToggle.classList.toggle("is-on", state.audioEnabled);
}

function updateBeatButtonUI() {
  const mode = beatEngine.getMode();
  if (mode === "mic") {
    btnBeatMode.textContent = "🎙️ Micro Live";
    btnBeatMode.classList.add("is-on");
  } else if (mode === "sim") {
    btnBeatMode.textContent = "🎧 Beat";
    btnBeatMode.classList.add("is-on");
  } else {
    btnBeatMode.textContent = "⏸️ Anim OFF";
    btnBeatMode.classList.remove("is-on");
  }
}

function stopBreathCycle() {
  clearInterval(state.breathTimerId);
  state.breathTimerId = null;
}

function startBreathCycle() {
  stopBreathCycle();
  const labels = ["INSPIRE · 4s", "INSPIRE · 4s", "TIENS · 1s", "EXPIRE · 4s", "EXPIRE · 4s"];
  let tick = 0;
  breathPhaseTxt.textContent = labels[0];
  state.breathTimerId = setInterval(() => {
    tick += 1;
    breathPhaseTxt.textContent = labels[tick % labels.length];
  }, 1800);
}

function stopAllTimers() {
  clearInterval(state.timerId);
  state.timerId = null;
  stopBreathCycle();
  clearCinemaTimer();
  stopVoice();
  const activeAudio = medPlayerSlot.querySelector("audio");
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  }
  medPlayerSlot.innerHTML = "";
}

// --- Portail du Matin (Vue 1) ---
function updateMorningGreeting() {
  const now = new Date();
  const h = now.getHours();
  const day = now.getDay();
  const isWeekday = day >= 1 && day <= 5;
  let text = "☀️ Le salon est à toi • Ta playlist en fond";
  if (isWeekday && h >= 7 && h < 12) {
    text = "☀️ Le salon est à toi • Ta playlist en fond";
  } else if (h >= 12 && h < 18) {
    text = "⚡ Pause mouvement • Tapis + Spotify";
  } else if (h >= 18) {
    text = "🌙 Sas de décompression • Zéro pression";
  } else {
    text = "☀️ Bon matin • Tapis + Spotify prêts";
  }
  morningGreeting.textContent = text;
}

function renderWeeklyRhythm() {
  const wall = loadMorningWall(localStorage);
  const { days, weekCount } = getCurrentWeekActivity(wall);
  weeklyRhythm.innerHTML = "";

  const dots = document.createElement("div");
  dots.className = "rhythm-dots";
  for (const d of days) {
    const span = document.createElement("span");
    span.className = "rhythm-day";
    if (d.done) span.classList.add("done");
    if (d.isToday) span.classList.add("today");
    span.textContent = d.label;
    span.title = d.localDate;
    dots.appendChild(span);
  }

  const meta = document.createElement("span");
  meta.className = "rhythm-meta";
  const countLabel = weekCount === 0 ? "Prêt pour ta 1re séance" : `${weekCount} séance${weekCount > 1 ? "s" : ""} cette semaine`;
  meta.innerHTML = `<strong>${countLabel}</strong> • À ton rythme`;
  weeklyRhythm.append(dots, meta);
}

function syncPortalPickersUI() {
  document.querySelectorAll("[data-energy]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.energy === state.energy));
  });

  document.querySelectorAll("[data-duration]").forEach((btn) => {
    const active = Number(btn.dataset.duration) === state.durationMin;
    btn.setAttribute("aria-pressed", String(active));
    if (active) {
      durKnob.style.transform = `translateX(${Number(btn.dataset.idx) * 100}%)`;
    }
  });

  const cardioChip = document.querySelector('[data-focus="cardio"]');
  if (cardioChip) {
    cardioChip.disabled = state.energy === "low";
  }
  if (state.energy === "low" && state.focus === "cardio") {
    state.focus = "all";
  }
  document.querySelectorAll("[data-focus]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.focus === state.focus));
  });
}

function renderPortalMission(session) {
  if (!session) return;
  const isMed = session.kind === "meditation";

  portalOrbCircle.classList.toggle("is-meditation", isMed);
  if (isMed) {
    portalGif.hidden = true;
    portalGif.removeAttribute("src");
    portalMedEmblem.hidden = false;
    portalMissionEyebrow.textContent = "PAUSE MÉDITATION";
    portalMissionName.textContent = session.meditation?.title || session.title;
    portalMissionSpecs.innerHTML = `
      <span class="spec-pill">⏱️ ${session.durationMin} min</span>
      <span class="spec-pill">🧘 ${session.meditation?.source || "Guidée"}</span>
    `;
  } else {
    const firstMain = session.steps.find((s) => !s.isRest && s.phase === "main") || session.steps[0];
    portalMedEmblem.hidden = true;
    portalGif.hidden = false;
    portalGif.src = exerciseGifUrl(firstMain.gifFile);
    portalGif.alt = firstMain.nameFr;
    portalMissionEyebrow.textContent = "MISSION DU MATIN";
    portalMissionName.textContent = session.missionName || session.themeName;
    const distinctExos = new Set(session.steps.filter((s) => !s.isRest).map((s) => s.id)).size;
    const rounds = session.blocks?.find((b) => b.phase === "main")?.rounds || 2;
    portalMissionSpecs.innerHTML = `
      <span class="spec-pill">⏱️ ${session.durationMin} min</span>
      <span class="spec-pill">🔥 ${rounds} tours</span>
      <span class="spec-pill">✨ ${distinctExos} mouvements</span>
    `;
  }
}

function refreshPortalProposal(excludeKey = null) {
  const recentIds = loadRecentIds(localStorage);
  const meditations = loadMeditations(localStorage);
  state.portalSession = composeSession({
    energy: state.energy,
    durationMin: state.durationMin,
    recentIds,
    excludeKey,
    meditations,
    focus: state.focus
  });
  setMood(state.energy);
  syncPortalPickersUI();
  renderPortalMission(state.portalSession);
}

document.querySelectorAll("[data-energy]").forEach((btn) => {
  btn.addEventListener("click", () => {
    studioAudio.unlock();
    studioAudio.roll();
    state.energy = btn.dataset.energy;
    refreshPortalProposal(null);
    savePrefs();
  });
});

document.querySelectorAll("[data-duration]").forEach((btn) => {
  btn.addEventListener("click", () => {
    studioAudio.unlock();
    studioAudio.roll();
    state.durationMin = Number(btn.dataset.duration);
    refreshPortalProposal(null);
    savePrefs();
  });
});

document.querySelectorAll("[data-focus]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.disabled) return;
    studioAudio.unlock();
    studioAudio.roll();
    state.focus = btn.dataset.focus;
    refreshPortalProposal(null);
    savePrefs();
  });
});

btnPortalReroll.addEventListener("click", () => {
  studioAudio.unlock();
  const prevKey = state.portalSession?.key || null;
  if (reducedMotionQuery.matches) {
    studioAudio.roll();
    refreshPortalProposal(prevKey);
    return;
  }
  portalMissionName.classList.add("rolling");
  let ticks = 0;
  const iv = setInterval(() => {
    studioAudio.roll();
    ticks += 1;
    if (ticks >= 4) {
      clearInterval(iv);
      portalMissionName.classList.remove("rolling");
      refreshPortalProposal(prevKey);
      studioAudio.halfway();
    }
  }, 95);
});

function launchWithWarp(session) {
  studioAudio.unlock();
  voicePlayer.unlock();
  studioAudio.go();
  if (spotifyDock.classList.contains("is-open")) {
    setSpotifyDockOpen(false);
  }
  if (session?.kind === "meditation") {
    spotifyPlayer.pauseIfPlaying();
  } else if (state.activeSpotifyPlaylist) {
    spotifyPlayer.playFromGesture();
  }
  if (reducedMotionQuery.matches) {
    startSession(session);
    return;
  }
  warpTitle.textContent = (session.missionName || session.themeName || "C'EST PARTI !").toUpperCase();
  warpPortal.classList.remove("on");
  void warpPortal.offsetWidth;
  warpPortal.classList.add("on");
  setTimeout(() => {
    startSession(session);
  }, 420);
  setTimeout(() => {
    warpPortal.classList.remove("on");
  }, 850);
}

btnQuickLaunch.addEventListener("click", () => {
  if (!state.portalSession) refreshPortalProposal(null);
  launchWithWarp(state.portalSession);
});

btnOpenPreview.addEventListener("click", () => {
  if (!state.portalSession) refreshPortalProposal(null);
  openPreview(state.portalSession);
});

// --- Aperçu & Swap (Vue 2) ---
function setPreviewInspector(ex) {
  if (!ex) return;
  inspectorImg.src = exerciseGifUrl(ex.gifFile);
  inspectorImg.alt = `Animation pour ${ex.nameFr}`;
  inspectorName.textContent = ex.nameFr;
  inspectorPosture.textContent = ex.postureFr || "";
}

function renderPreviewBlocks(session) {
  previewBlocks.innerHTML = "";
  const isMed = session.kind === "meditation";
  previewInspector.hidden = isMed;
  previewLayout.classList.toggle("no-inspector", isMed);

  if (isMed) {
    previewSubtitle.textContent = `${session.meditation.title} (${session.meditation.source})`;
    const card = document.createElement("div");
    card.className = "preview-block";
    card.dataset.phase = "cooldown";
    card.innerHTML = "<p>Séance guidée audio/vidéo — installe-toi confortablement sur ton tapis.</p>";
    previewBlocks.appendChild(card);
    return;
  }

  const blocks = session.blocks || [];
  const distinctCount = new Set(session.steps.filter((s) => !s.isRest).map((s) => s.id)).size;
  previewSubtitle.textContent = `${distinctCount} mouvements en blocs — sas auto 5s avant chaque exercice.`;

  let firstExercise = null;
  for (const block of blocks) {
    const card = document.createElement("div");
    card.className = "preview-block";
    card.dataset.phase = block.phase || "main";

    const header = document.createElement("div");
    header.className = "preview-block-header";

    const h2 = document.createElement("h2");
    h2.className = "preview-block-title";
    h2.textContent = block.title;

    const meta = document.createElement("span");
    meta.className = "preview-block-meta";
    meta.textContent =
      block.rounds > 1
        ? `${block.rounds} tours • récup ${block.restSec}s`
        : `${block.exercises.length} exos`;

    header.append(h2, meta);

    const ul = document.createElement("ul");
    ul.className = "preview-exo-list";

    for (const ex of block.exercises) {
      if (!firstExercise) firstExercise = ex;
      const li = document.createElement("li");
      li.className = "exo-row";
      li.tabIndex = 0;

      const nameSpan = document.createElement("span");
      nameSpan.className = "exo-row-name";
      nameSpan.textContent = ex.nameFr;

      const right = document.createElement("span");
      right.className = "exo-row-right";

      const secSpan = document.createElement("span");
      secSpan.className = "exo-row-sec";
      secSpan.textContent = `${ex.defaultSec}s`;

      const swapBtn = document.createElement("button");
      swapBtn.type = "button";
      swapBtn.className = "mini-swap";
      swapBtn.title = `Remplacer ${ex.nameFr}`;
      swapBtn.setAttribute("aria-label", `Remplacer ${ex.nameFr}`);
      swapBtn.textContent = "↻";

      const inspect = () => {
        previewBlocks.querySelectorAll(".exo-row").forEach((r) => r.classList.remove("inspecting"));
        li.classList.add("inspecting");
        setPreviewInspector(ex);
      };

      li.addEventListener("mouseenter", inspect);
      li.addEventListener("focus", inspect);
      li.addEventListener("click", inspect);

      swapBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        studioAudio.unlock();
        const stepIdx = session.steps.findIndex(
          (st) => !st.isRest && st.id === ex.id && st.blockTitle === block.title
        );
        if (stepIdx < 0) return;
        const nextSession = swapExerciseInSession(session, stepIdx, loadRecentIds(localStorage));
        if (nextSession === session) {
          showHypeToast("Tous les mouvements compatibles sont déjà dans ta séance.");
          return;
        }
        studioAudio.roll();
        state.currentSession = nextSession;
        if (state.portalSession?.key === nextSession.key) {
          state.portalSession = nextSession;
          renderPortalMission(nextSession);
        }
        renderPreviewBlocks(nextSession);
        const updatedBlock = nextSession.blocks.find((b) => b.title === block.title);
        const newEx = updatedBlock?.exercises.find((item) => !block.exercises.some((old) => old.id === item.id));
        if (newEx) {
          setPreviewInspector(newEx);
        }
      });

      right.append(secSpan, swapBtn);
      li.append(nameSpan, right);
      ul.appendChild(li);
    }

    card.append(header, ul);
    previewBlocks.appendChild(card);
  }

  if (firstExercise) {
    setPreviewInspector(firstExercise);
    previewBlocks.querySelector(".exo-row")?.classList.add("inspecting");
  }
}

function openPreview(session) {
  state.currentSession = session;
  state.energy = session.energy || state.energy;
  state.durationMin = session.durationMin || state.durationMin;
  previewBadge.textContent = `${ENERGY_LABELS[state.energy] || "Séance"} • ${state.durationMin} min`;
  previewTitle.textContent =
    session.kind === "meditation"
      ? "Méditation guidée"
      : session.missionName || session.themeName || "Séance tapis";
  btnMedAddOpen.hidden = session.kind !== "meditation";
  renderPreviewBlocks(session);
  showView(viewPreview);
}

document.getElementById("btn-reroll").addEventListener("click", () => {
  studioAudio.unlock();
  studioAudio.roll();
  const recentIds = loadRecentIds(localStorage);
  const meditations = loadMeditations(localStorage);
  const next = composeSession({
    energy: state.energy,
    durationMin: state.durationMin,
    recentIds,
    excludeKey: state.currentSession?.key || null,
    meditations,
    focus: state.focus
  });
  state.portalSession = next;
  openPreview(next);
});

document.getElementById("btn-preview-back").addEventListener("click", () => {
  renderPortalMission(state.portalSession);
  showView(viewCheckin);
});

document.getElementById("btn-start-session").addEventListener("click", () => {
  launchWithWarp(state.currentSession);
});

// --- Lecteur Show TV (Vue 3) ---
function updateGlobalTimer() {
  if (!state.currentSession || state.currentSession.kind !== "workout") {
    globalTimerEl.hidden = true;
    return;
  }
  globalTimerEl.hidden = false;
  const sec = totalRemainingSec(
    state.currentSession.steps,
    state.stepIndex,
    state.remainingSec,
    state.inPrep
  );
  globalTimerEl.textContent = `Restant ${formatTime(sec)}`;
}

function renderBroadcastTimeline(steps, activeIndex) {
  const segments = computePhaseSegments(steps);
  broadcastTimeline.innerHTML = "";
  const totalDur = Math.max(
    1,
    segments.reduce((sum, seg) => sum + Math.max(15, seg.durationSec), 0)
  );

  for (const seg of segments) {
    const wrap = document.createElement("div");
    wrap.className = "bseg";
    wrap.dataset.phase = seg.phase;
    wrap.style.flexGrow = String(Math.max(15, seg.durationSec) / totalDur);

    const fill = document.createElement("i");
    let pct = 0;
    if (activeIndex > seg.endIndex) {
      pct = 100;
    } else if (activeIndex >= seg.startIndex) {
      const doneInSeg = activeIndex - seg.startIndex + 0.5;
      pct = Math.min(100, Math.round((doneInSeg / seg.count) * 100));
    }
    fill.style.width = `${pct}%`;
    wrap.appendChild(fill);
    broadcastTimeline.appendChild(wrap);
  }
}

function renderRoundDots(step) {
  roundDots.innerHTML = "";
  if (step.isRest || !step.stepsPerRound) return;
  for (let i = 1; i <= step.stepsPerRound; i++) {
    const dot = document.createElement("span");
    dot.className = "round-dot";
    if (i < step.stepInRound) dot.classList.add("done");
    if (i === step.stepInRound) dot.classList.add("active");
    roundDots.appendChild(dot);
  }
}

function updateTimerRingUI() {
  const ratio = state.stepTotalSec > 0 ? Math.max(0, Math.min(1, state.remainingSec / state.stepTotalSec)) : 0;
  timerRing.style.strokeDashoffset = (TIMER_RING_CIRC * (1 - ratio)).toFixed(1);
  timerPct.textContent = `${Math.round(ratio * 100)}%`;
  timerValue.textContent = formatTime(state.remainingSec);
}

function updateCoachSpotlight() {
  const prepActive = state.inPrep;
  cardPosture.classList.toggle("spotlight", prepActive);
  cardBreath.classList.toggle("spotlight", !prepActive);
}

function loadStepVisual(step, nextStep) {
  if (step.isRest) {
    stopBreathCycle();
    startBreathCycle();
    visualStage.classList.add("is-fallback");
    exerciseImg.hidden = true;
    exerciseImgFallback.hidden = true;
    restSanctuary.hidden = false;
    btnLiveSwap.hidden = true;
    tvStagePill.textContent = "RÉCUPÉRATION";

    if (nextStep && nextStep.gifFile) {
      restUpnext.hidden = false;
      restUpnextImg.src = exerciseGifUrl(nextStep.gifFile);
      restUpnextImg.alt = nextStep.nameFr;
      restUpnextLabel.textContent = `Ensuite : ${nextStep.nameFr}`;
    } else {
      restUpnext.hidden = true;
    }
    return;
  }

  stopBreathCycle();
  restSanctuary.hidden = true;
  btnLiveSwap.hidden = Boolean(step.isFinisher);
  tvStagePill.textContent = step.isFinisher
    ? "BONUS 60s"
    : step.totalRounds > 1
      ? `TOUR ${step.round}/${step.totalRounds}`
      : step.phase === "warmup"
        ? "ÉCHAUFFEMENT"
        : "RETOUR CALME";

  if (!step.gifFile) {
    visualStage.classList.add("is-fallback");
    exerciseImg.hidden = true;
    exerciseImgFallback.hidden = false;
    exerciseImgFallback.textContent = `${step.nameFr} — suis les repères Posture & Respiration.`;
    return;
  }

  visualStage.classList.remove("is-fallback");
  exerciseImg.hidden = false;
  exerciseImgFallback.hidden = true;
  exerciseImg.alt = `Animation pour ${step.nameFr}`;
  exerciseImg.src = exerciseGifUrl(step.gifFile);
  exerciseImg.onerror = () => {
    exerciseImg.hidden = true;
    exerciseImgFallback.hidden = false;
    visualStage.classList.add("is-fallback");
    exerciseImgFallback.textContent = `${step.nameFr} — suis les repères Posture & Respiration.`;
  };
}

function enterStep(index, { silent = false } = {}) {
  stopVoice();
  document.body.classList.remove("sprint-pulse");
  const steps = state.currentSession.steps;
  if (index < 0) index = 0;
  if (index >= steps.length) {
    finishSession();
    return;
  }

  state.stepIndex = index;
  const step = steps[index];
  const next = steps[index + 1];

  state.inPrep = !step.isRest;
  state.remainingSec = state.inPrep ? PREP_TRANSITION_SEC : step.duration;
  state.stepTotalSec = Math.max(1, state.remainingSec);
  state.halfwayFired = false;

  const targetMood = step.isRest ? "rest" : state.inPrep ? "prep" : step.phase || "main";
  setMood(targetMood);

  sessionBadge.textContent = state.inFinisher
    ? "🔥 Défi Bonus Finisher"
    : `${state.currentSession.missionName || state.currentSession.themeName || ENERGY_LABELS[state.currentSession.energy]} • ${state.currentSession.durationMin} min`;
  stepCounter.textContent = `Étape ${index + 1} / ${steps.length}`;
  renderBroadcastTimeline(steps, index);

  const roundPart = step.totalRounds > 1 ? ` • Tour ${step.round}/${step.totalRounds}` : "";
  const exoPart = step.stepsPerRound > 1 ? ` • Exo ${step.stepInRound}/${step.stepsPerRound}` : "";
  stepPhase.textContent = step.isRest
    ? "Récupération"
    : `${step.blockTitle || ""}${roundPart}${exoPart}`;
  renderRoundDots(step);

  bgWatermark.textContent = state.inFinisher
    ? "FINISHER"
    : step.isRest
      ? "RESPIRE"
      : step.totalRounds > 1
        ? `TOUR ${step.round}/${step.totalRounds}`
        : step.phase === "warmup"
          ? "ÉCHAUFFE"
          : "CALME";

  stepTitle.textContent = step.nameFr;
  stepPosture.textContent = step.postureFr || "";
  stepBreath.textContent = step.breathFr || "";
  nextStepEl.textContent = next ? `À suivre → ${next.nameFr}` : "Dernière étape";

  timerStatus.hidden = !state.inPrep;
  btnPowerup.hidden = state.inPrep;
  btnPowerup.textContent = step.isRest ? "💨 +15s Récup" : "🔥 +10s Bonus";

  btnPrev.hidden = index === 0 || state.inFinisher;
  btnNext.textContent = next ? "Suivant →" : "Terminer 🏆";

  updateCoachSpotlight();
  updateTimerRingUI();
  loadStepVisual(step, next);
  updateGlobalTimer();
  studioFx.syncState();

  const preloadIds = [];
  if (step.isRest) {
    preloadIds.push(restClipId(step));
  } else {
    preloadIds.push(`cue-${step.id}`, `breath-${step.id}`);
  }
  if (next) {
    preloadIds.push(next.isRest ? restClipId(next) : `cue-${next.id}`);
  }
  voicePlayer.preload(preloadIds);

  if (!silent) {
    if (step.isRest) {
      studioAudio.spaRest();
    }
    if (!state.paused) {
      speakClip(
        step.isRest ? restClipId(step) : `cue-${step.id}`,
        step.voiceCueFr || step.nameFr
      );
    }
  }
}

function tickWorkout() {
  if (state.paused) return;
  const step = state.currentSession.steps[state.stepIndex];
  state.remainingSec -= 1;

  if (state.inPrep && state.remainingSec > 0 && state.remainingSec <= 3) {
    studioAudio.tick(state.remainingSec);
    flashShock(String(state.remainingSec));
    timerValue.classList.add("beat");
    setTimeout(() => timerValue.classList.remove("beat"), 220);
  } else if (!state.inPrep && !step.isRest && state.remainingSec > 0 && state.remainingSec <= 3) {
    studioAudio.tick(state.remainingSec);
    document.body.classList.add("sprint-pulse");
    timerValue.classList.add("beat");
    setTimeout(() => timerValue.classList.remove("beat"), 220);
  }

  if (
    !state.inPrep &&
    !step.isRest &&
    !state.halfwayFired &&
    step.duration >= 20 &&
    state.remainingSec === Math.floor(step.duration / 2)
  ) {
    state.halfwayFired = true;
    studioAudio.halfway();
    const isUnilateral = /mi-temps|côté/i.test(`${step.breathFr || ""} ${step.postureFr || ""}`);
    showHypeToast(isUnilateral ? "⚡ MI-TEMPS — CHANGE DE CÔTÉ !" : "⚡ MI-TEMPS — GARDE LE RYTHME !");
    if (isUnilateral) {
      speakClip("sys-halfway", "Mi-temps, change de côté.");
    }
  }

  if (state.remainingSec <= 0) {
    if (state.inPrep) {
      state.inPrep = false;
      state.remainingSec = step.duration;
      state.stepTotalSec = Math.max(1, step.duration);
      state.halfwayFired = false;
      setMood(step.phase || "main");
      timerStatus.hidden = true;
      btnPowerup.hidden = false;
      updateCoachSpotlight();
      updateTimerRingUI();
      studioAudio.go();
      flashShock("GO!");
      if (step.breathFr) {
        setTimeout(() => {
          if (
            !state.paused &&
            !viewPlayer.hidden &&
            !state.inPrep &&
            state.currentSession?.steps?.[state.stepIndex] === step
          ) {
            speakClip(`breath-${step.id}`, step.breathFr);
          }
        }, 450);
      }
      updateGlobalTimer();
      return;
    }

    document.body.classList.remove("sprint-pulse");
    studioAudio.finish();
    enterStep(state.stepIndex + 1);
    return;
  }

  updateTimerRingUI();
  updateGlobalTimer();
}

function renderMeditationPlayer() {
  const med = state.currentSession.meditation;
  setMood("cooldown");
  sessionBadge.textContent = `Méditation guidée • ${state.currentSession.durationMin} min`;
  globalTimerEl.hidden = true;
  stepCounter.textContent = "";
  broadcastTimeline.innerHTML = "";
  medTitle.textContent = med.title;
  medSource.textContent = med.source;
  medPlayerSlot.innerHTML = "";

  if (med.kind === "audio") {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "metadata";
    audio.src = med.url;
    audio.addEventListener("error", () => {
      if (medPlayerSlot.querySelector(".med-audio-fallback")) return;
      const fallback = document.createElement("a");
      fallback.href = med.url;
      fallback.target = "_blank";
      fallback.rel = "noopener noreferrer";
      fallback.className = "med-link-btn med-audio-fallback";
      fallback.textContent = "Audio indisponible ici — ouvrir le MP3";
      medPlayerSlot.appendChild(fallback);
    });
    medPlayerSlot.appendChild(audio);
    audio.play().catch(() => {});
  } else {
    const link = document.createElement("a");
    link.href = med.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "med-link-btn";
    link.textContent = "Ouvrir la séance guidée";
    medPlayerSlot.appendChild(link);
  }

  btnPrev.hidden = true;
  btnPause.hidden = true;
  btnCinema.hidden = true;
  btnNext.textContent = "Terminer la séance 🏆";
}

function startSession(session = state.currentSession, { isFinisher = false } = {}) {
  studioAudio.unlock();
  voicePlayer.unlock();
  state.inFinisher = isFinisher;
  state.currentSession = session;
  if (!isFinisher) {
    state.finisherDone = false;
    state.completedSession = null;
    state.activeWallEntryId = null;
  }

  stopAllTimers();
  state.paused = false;
  btnPause.textContent = "⏸ Pause";
  btnCinema.hidden = session.kind === "meditation";

  showView(viewPlayer);
  requestWakeLock();

  if (session.kind === "meditation") {
    workoutStage.hidden = true;
    meditationStage.hidden = false;
    renderMeditationPlayer();
  } else {
    workoutStage.hidden = false;
    meditationStage.hidden = true;
    btnPrev.hidden = isFinisher;
    btnPause.hidden = false;
    enterStep(0);
    state.timerId = setInterval(tickWorkout, 1000);
    resetCinemaInactivity();
  }
}

function handleLiveSwap() {
  if (
    viewPlayer.hidden ||
    state.inFinisher ||
    state.currentSession?.kind !== "workout"
  ) {
    return;
  }
  const currentStep = state.currentSession.steps[state.stepIndex];
  if (!currentStep || currentStep.isRest || currentStep.isFinisher) return;

  studioAudio.unlock();
  voicePlayer.unlock();
  const nextSession = swapExerciseInSession(
    state.currentSession,
    state.stepIndex,
    loadRecentIds(localStorage)
  );
  if (nextSession === state.currentSession) {
    showHypeToast("Aucun autre mouvement compatible disponible.");
    return;
  }

  studioAudio.roll();
  if (!reducedMotionQuery.matches) {
    gifSquircle.classList.remove("flipping");
    void gifSquircle.offsetWidth;
    gifSquircle.classList.add("flipping");
  }
  state.currentSession = nextSession;
  enterStep(state.stepIndex, { silent: state.paused });
}

function handlePowerup() {
  if (viewPlayer.hidden || state.currentSession?.kind !== "workout" || state.inPrep) return;
  const step = state.currentSession.steps[state.stepIndex];
  if (!step) return;

  studioAudio.unlock();
  const bonus = step.isRest ? 15 : 10;
  state.remainingSec += bonus;
  state.stepTotalSec = Math.max(state.stepTotalSec, state.remainingSec);
  updateTimerRingUI();
  updateGlobalTimer();
  studioAudio.halfway();
  showHypeToast(step.isRest ? "💨 +15s RÉCUP AJOUTÉES" : "🔥 +10s MODE BEAST !");
}

btnLiveSwap.addEventListener("click", handleLiveSwap);
btnPowerup.addEventListener("click", handlePowerup);

btnCinema.addEventListener("click", () => {
  if (viewPlayer.hidden || state.currentSession?.kind !== "workout") return;
  state.cinemaPinned = !state.cinemaPinned;
  document.body.classList.toggle("cinema-dim", state.cinemaPinned);
  btnCinema.setAttribute("aria-pressed", String(state.cinemaPinned));
  btnCinema.classList.toggle("is-on", state.cinemaPinned);
  if (state.cinemaPinned) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
});

// --- Victoire & Mur de tes Matins (Vue 4) ---
function animateStatValue(el, target, durationMs = 700) {
  if (reducedMotionQuery.matches) {
    el.textContent = String(target);
    return;
  }
  const t0 = performance.now();
  function frame(now) {
    const p = Math.min(1, (now - t0) / durationMs);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = String(Math.round(eased * target));
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function renderMosaicGrid(container, entries) {
  if (!container) return;
  container.innerHTML = "";
  const formatter = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
  for (const item of entries.slice(0, 16)) {
    const tile = document.createElement("div");
    tile.className = "mtile";
    tile.dataset.energy = item.energy || "medium";
    tile.title = `${item.missionName || "Séance"} • ${item.durationMin} min (${item.feelLabel || ""})`;

    let dateLabel = item.localDate;
    try {
      const [y, m, d] = item.localDate.split("-").map(Number);
      dateLabel = formatter.format(new Date(y, m - 1, d));
    } catch {
      // keep raw localDate
    }

    const top = document.createElement("div");
    top.className = "mtile-top";
    top.innerHTML = `<span>${item.feelEmoji || "⚡"}</span>${item.finisherDone ? '<span class="mtile-fin">60s</span>' : ""}`;

    const bottom = document.createElement("div");
    const dateEl = document.createElement("div");
    dateEl.className = "mtile-date";
    dateEl.textContent = dateLabel;
    const minEl = document.createElement("div");
    minEl.className = "mtile-min";
    minEl.textContent = `${item.durationMin}m`;
    bottom.append(dateEl, minEl);

    tile.append(top, bottom);
    container.appendChild(tile);
  }
}

function refreshMorningWalls() {
  const entries = loadMorningWall(localStorage);
  renderMosaicGrid(doneMosaicGrid, entries);
  renderMosaicGrid(document.getElementById("dialog-mosaic-grid"), entries);
  const wallEmpty = document.getElementById("wall-empty");
  if (wallEmpty) wallEmpty.hidden = entries.length > 0;
  renderWeeklyRhythm();
}

function renderVictoryView(session) {
  setMood(session.energy === "low" ? "low" : "high");
  const isWorkout = session.kind === "workout";

  doneSummary.textContent = `${session.missionName || session.title} — la journée t'appartient.`;
  favNameInput.value = session.title;
  favSaveStatus.textContent = "";
  btnSaveFav.disabled = false;

  doneStats.hidden = !isWorkout;
  if (isWorkout) {
    const distinctExos = new Set(session.steps.filter((s) => !s.isRest).map((s) => s.id)).size;
    const rounds = session.blocks?.filter((b) => b.phase === "main").reduce((max, b) => Math.max(max, b.rounds || 1), 1) || 1;
    animateStatValue(statMinEl, session.durationMin || 15);
    animateStatValue(statExEl, distinctExos);
    animateStatValue(statRndEl, rounds);

    const zones = summarizeSessionZones(session.steps);
    doneZonesEl.innerHTML = "";
    for (const z of zones) {
      const span = document.createElement("span");
      span.className = "zone-chip";
      span.textContent = z;
      doneZonesEl.appendChild(span);
    }
  } else {
    doneZonesEl.innerHTML = '<span class="zone-chip">🧘 Calme & Ancrage</span>';
  }

  const showFinisher =
    isWorkout &&
    !state.finisherDone &&
    (session.energy === "medium" || session.energy === "high");
  finisherCard.hidden = !showFinisher;
  finisherDoneBadge.hidden = !state.finisherDone;

  refreshMorningWalls();
  showView(viewDone);
  studioFx.fireFireworks();
}

function finishSession() {
  stopAllTimers();
  releaseWakeLock();

  if (state.inFinisher) {
    state.inFinisher = false;
    state.finisherDone = true;
    const baseSession = state.completedSession || state.currentSession;
    state.currentSession = baseSession;
    if (state.activeWallEntryId) {
      recordMorningEntry(localStorage, { id: state.activeWallEntryId, finisherDone: true });
    }
    studioAudio.fanfare();
    renderVictoryView(baseSession);
    setTimeout(() => speakClip("sys-finisher-done", "Défi bonus validé ! Tu es au top."), 500);
    return;
  }

  const session = state.currentSession;
  state.completedSession = session;

  if (session.kind === "workout") {
    recordRecentIds(
      localStorage,
      session.steps.filter((s) => !s.isRest).map((s) => s.id)
    );
  }

  const badge = pickMorningTitle({ energy: session.energy, durationMin: session.durationMin });
  doneBadgeTitle.textContent = `${badge.emoji} Titre du jour : ${badge.title}`;

  const savedEntry = recordMorningEntry(localStorage, {
    energy: session.energy,
    durationMin: session.durationMin,
    kind: session.kind,
    missionName: session.missionName || session.title,
    badgeTitle: `${badge.emoji} ${badge.title}`
  });
  state.activeWallEntryId = savedEntry.id;

  document.querySelectorAll("[data-feel-emoji]").forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
  });

  studioAudio.fanfare();
  renderVictoryView(session);
  setTimeout(() => speakClip("sys-done", "Bravo ! Séance terminée, passe une superbe journée !"), 650);
}

btnStartFinisher.addEventListener("click", () => {
  const baseSession = state.completedSession || state.currentSession;
  const usedIds = (baseSession?.steps || []).filter((s) => !s.isRest).map((s) => s.id);
  const finisherStep = buildFinisherStep(baseSession?.energy || "medium", usedIds);
  const finisherSession = {
    key: `finisher:${finisherStep.id}`,
    kind: "workout",
    energy: baseSession?.energy || "high",
    durationMin: 1,
    missionName: "Défi Bonus 60s",
    title: "Défi Bonus 60s",
    blocks: [],
    steps: [finisherStep]
  };
  startSession(finisherSession, { isFinisher: true });
});

document.querySelectorAll("[data-feel-emoji]").forEach((btn) => {
  btn.addEventListener("click", () => {
    studioAudio.unlock();
    document.querySelectorAll("[data-feel-emoji]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b === btn));
    });
    if (state.activeWallEntryId) {
      recordMorningEntry(localStorage, {
        id: state.activeWallEntryId,
        feelEmoji: btn.dataset.feelEmoji,
        feelLabel: btn.dataset.feelLabel
      });
      refreshMorningWalls();
    }
    studioAudio.fanfare();
    studioFx.fireFireworks();
  });
});

document.getElementById("btn-replay-fx").addEventListener("click", () => {
  studioAudio.unlock();
  studioAudio.fanfare();
  studioFx.fireFireworks();
});

// --- Contrôles Player ---
btnPrev.addEventListener("click", () => {
  studioAudio.unlock();
  voicePlayer.unlock();
  if (state.currentSession?.kind === "workout" && state.stepIndex > 0 && !state.inFinisher) {
    enterStep(state.stepIndex - 1);
  }
});

btnNext.addEventListener("click", () => {
  studioAudio.unlock();
  voicePlayer.unlock();
  if (state.currentSession?.kind === "meditation") {
    finishSession();
    return;
  }
  enterStep(state.stepIndex + 1);
});

function togglePause() {
  if (viewPlayer.hidden || state.currentSession?.kind !== "workout") return;
  state.paused = !state.paused;
  btnPause.textContent = state.paused ? "▶ Reprendre" : "⏸ Pause";
  spotifyPlayer.syncWorkoutPause(state.paused);
  if (state.paused) {
    clearCinemaTimer();
    document.body.classList.remove("cinema-dim");
    voicePlayer.pause();
  } else {
    resetCinemaInactivity();
    voicePlayer.resume();
  }
}

btnPause.addEventListener("click", togglePause);

btnQuit.addEventListener("click", () => {
  stopAllTimers();
  releaseWakeLock();
  if (state.inFinisher && state.completedSession) {
    state.inFinisher = false;
    state.currentSession = state.completedSession;
    renderVictoryView(state.completedSession);
    return;
  }
  showView(viewCheckin);
});

document.getElementById("btn-restart").addEventListener("click", () => {
  refreshPortalProposal(null);
  showView(viewCheckin);
});

// --- Raccourcis Clavier / TV & Activité Cinéma ---
["pointermove", "touchstart", "keydown"].forEach((evt) => {
  document.addEventListener(evt, () => {
    if (!viewPlayer.hidden && !state.paused) {
      resetCinemaInactivity();
    }
  }, { passive: true });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && spotifyDock.classList.contains("is-open") && !document.querySelector("dialog[open]")) {
    e.preventDefault();
    setSpotifyDockOpen(false);
    btnSpotifyToggle.focus();
    return;
  }
  if (viewPlayer.hidden) return;
  if (document.querySelector("dialog[open]")) return;
  const tag = e.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) {
    return;
  }

  const isWorkout = state.currentSession?.kind === "workout";
  if (e.code === "Space" && isWorkout) {
    e.preventDefault();
    togglePause();
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    btnNext.click();
  } else if (e.key === "ArrowLeft" && isWorkout && state.stepIndex > 0 && !state.inFinisher) {
    e.preventDefault();
    btnPrev.click();
  } else if ((e.key === "s" || e.key === "S") && isWorkout) {
    e.preventDefault();
    handleLiveSwap();
  } else if ((e.key === "+" || e.key === "=") && isWorkout && !state.inPrep) {
    e.preventDefault();
    handlePowerup();
  } else if ((e.key === "f" || e.key === "F") && isWorkout) {
    e.preventDefault();
    btnCinema.click();
  } else if (e.key === "m" || e.key === "M") {
    e.preventDefault();
    btnAudioToggle.click();
  }
});

// --- Topbar Toggles ---
btnVoiceToggle.addEventListener("click", () => {
  state.voiceEnabled = !state.voiceEnabled;
  if (!state.voiceEnabled) {
    stopVoice();
  } else {
    voicePlayer.unlock();
    speakClip("sys-ready", "Bonjour, je suis prête pour ta séance !");
  }
  updateTopbarTogglesUI();
  savePrefs();
});

btnAudioToggle.addEventListener("click", () => {
  state.audioEnabled = !state.audioEnabled;
  if (state.audioEnabled) {
    studioAudio.unlock();
    studioAudio.beep();
  }
  updateTopbarTogglesUI();
  savePrefs();
});

btnBeatMode.addEventListener("click", async () => {
  const cur = beatEngine.getMode();
  if (cur === "sim") {
    await beatEngine.enableMic();
  } else if (cur === "mic") {
    beatEngine.setMode("off");
    showHypeToast("Animations continues en pause");
  } else {
    beatEngine.setMode("sim");
    showHypeToast("Mode Beat Studio activé");
  }
  updateBeatButtonUI();
  studioFx.syncState();
  savePrefs();
});

// --- Favoris ---
btnSaveFav.addEventListener("click", () => {
  const targetSession = state.completedSession || state.currentSession;
  if (!targetSession) return;
  const saved = saveFavorite(localStorage, targetSession, favNameInput.value);
  favSaveStatus.textContent = `Séance « ${saved.name} » enregistrée dans tes favoris.`;
  btnSaveFav.disabled = true;
  refreshFavCount();
});

const optionsDialog = document.getElementById("options-dialog");
document.getElementById("btn-options-open").addEventListener("click", () => {
  optionsDialog.showModal();
});
document.getElementById("btn-options-close").addEventListener("click", () => optionsDialog.close());

const wallDialog = document.getElementById("wall-dialog");
btnWallOpen.addEventListener("click", () => {
  if (optionsDialog.open) optionsDialog.close();
  refreshMorningWalls();
  wallDialog.showModal();
});
document.getElementById("btn-wall-close").addEventListener("click", () => wallDialog.close());

const favDialog = document.getElementById("favorites-dialog");
const favList = document.getElementById("favorites-list");
const favEmpty = document.getElementById("favorites-empty");

function renderFavoritesDialog() {
  const items = loadFavorites(localStorage);
  favList.innerHTML = "";
  favEmpty.hidden = items.length > 0;

  for (const fav of items) {
    const li = document.createElement("li");
    li.className = "favorite-item";

    const span = document.createElement("span");
    span.textContent = fav.name;

    const actions = document.createElement("div");
    actions.className = "favorite-item-actions";

    const runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "cbtn";
    runBtn.style.minBlockSize = "40px";
    runBtn.style.padding = "0.4rem 0.9rem";
    runBtn.textContent = "Lancer";
    runBtn.addEventListener("click", () => {
      favDialog.close();
      openPreview(fav.session);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "cbtn";
    delBtn.style.minBlockSize = "40px";
    delBtn.style.padding = "0.4rem 0.8rem";
    delBtn.textContent = "Suppr.";
    delBtn.addEventListener("click", () => {
      deleteFavorite(localStorage, fav.id);
      refreshFavCount();
      renderFavoritesDialog();
    });

    actions.append(runBtn, delBtn);
    li.append(span, actions);
    favList.appendChild(li);
  }
}

btnFavoritesOpen.addEventListener("click", () => {
  if (optionsDialog.open) optionsDialog.close();
  renderFavoritesDialog();
  favDialog.showModal();
});
document.getElementById("btn-fav-close").addEventListener("click", () => favDialog.close());

// --- Ajout méditation perso ---
const medDialog = document.getElementById("meditation-add-dialog");
const medForm = document.getElementById("med-add-form");
const medError = document.getElementById("med-add-error");

btnMedAddOpen.addEventListener("click", () => {
  medError.textContent = "";
  medForm.reset();
  medDialog.showModal();
});
document.getElementById("btn-med-add-cancel").addEventListener("click", () => medDialog.close());

medForm.addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    const added = addCustomMeditation(localStorage, {
      title: document.getElementById("med-input-title").value,
      url: document.getElementById("med-input-url").value,
      durationMin: document.getElementById("med-input-duration").value,
      kind: document.getElementById("med-input-kind").value
    });
    medDialog.close();
    openPreview({
      key: `meditation:${added.id}`,
      kind: "meditation",
      energy: state.energy || "low",
      durationMin: added.durationMin,
      missionName: added.title,
      title: added.title,
      meditation: added
    });
  } catch (err) {
    medError.textContent = err.message;
  }
});

// --- Dialog ntfy.sh ---
const ntfyDialog = document.getElementById("ntfy-dialog");
const ntfyTopicInput = document.getElementById("ntfy-topic");
const ntfyCmd = document.getElementById("ntfy-cmd");
const ntfyStatus = document.getElementById("ntfy-status");

function updateNtfyPreview() {
  const topic = (ntfyTopicInput.value || "shapememore-perso").trim();
  localStorage.setItem("smm_ntfy_topic", topic);
  const appUrl = window.location.href.split("#")[0];
  ntfyCmd.textContent = buildNtfyCurl(topic, appUrl);
}

btnNtfyOpen.addEventListener("click", () => {
  if (optionsDialog.open) optionsDialog.close();
  ntfyTopicInput.value = localStorage.getItem("smm_ntfy_topic") || "shapememore-perso";
  ntfyStatus.textContent = "";
  updateNtfyPreview();
  ntfyDialog.showModal();
});
ntfyTopicInput.addEventListener("input", updateNtfyPreview);
document.getElementById("btn-ntfy-close").addEventListener("click", () => ntfyDialog.close());

document.getElementById("btn-ntfy-test").addEventListener("click", async () => {
  const topic = sanitizeNtfyTopic(ntfyTopicInput.value);
  ntfyStatus.textContent = "Envoi en cours...";
  try {
    const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      body: "Test ShapeMeMore : prêt pour demain matin !",
      headers: { Title: "ShapeMeMore", Click: window.location.href }
    });
    ntfyStatus.textContent = res.ok
      ? `Notif envoyée sur ntfy.sh/${topic}`
      : `Erreur HTTP ${res.status}`;
  } catch {
    ntfyStatus.textContent = "Impossible de joindre ntfy.sh depuis ce navigateur.";
  }
});

// --- Fallback Safari light-dismiss pour <dialog closedby="any"> ---
if (!("closedBy" in HTMLDialogElement.prototype)) {
  const isOutsideDialog = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressedOutside = isOutsideDialog(e, dialog);
    });
    dialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && isOutsideDialog(e, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    });
  }
}

// --- Spotify Playlists & Lecteur persistant 80px ---
function updateSpotifyPillUI(isPlaying = spotifyPlayer?.getState().playing) {
  const isOpen = spotifyDock.classList.contains("is-open");
  btnSpotifyToggle.setAttribute("aria-expanded", String(isOpen));
  btnSpotifyToggle.classList.toggle("is-on", isOpen);
  btnSpotifyToggle.classList.toggle("is-playing", Boolean(isPlaying));
}

function setSpotifyDockOpen(open, { reason = "manual" } = {}) {
  spotifyDock.classList.toggle("is-open", open);
  spotifyDock.inert = !open;
  state.spotifyOpenedByFallback = open && reason === "fallback";
  updateSpotifyPillUI();
}

const spotifyPlayer = createSpotifyPlayer({
  containerEl: spotifyEmbedHost,
  onFallbackReveal: () => {
    setSpotifyDockOpen(true, { reason: "fallback" });
    showHypeToast("Appuie sur ▶ dans Spotify pour lancer la musique", 3000);
  },
  onAutoCollapse: () => {
    if (state.spotifyOpenedByFallback) {
      setSpotifyDockOpen(false);
    }
  },
  onPlaybackChange: (playing) => updateSpotifyPillUI(playing)
});

const spotifyDialog = document.getElementById("spotify-dialog");
const spotifyAddForm = document.getElementById("spotify-add-form");
const spotifyNameInput = document.getElementById("spotify-name-input");
const spotifyUrlInput = document.getElementById("spotify-url-input");
const spotifyAddError = document.getElementById("spotify-add-error");
const spotifyPlaylistsList = document.getElementById("spotify-playlists-list");
const spotifyPlaylistsEmpty = document.getElementById("spotify-playlists-empty");

function makeSpotifyChip(label, pressed, onClick, extraClass = "") {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = extraClass ? `spotify-chip ${extraClass}` : "spotify-chip";
  btn.setAttribute("aria-pressed", String(Boolean(pressed)));
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

function refreshSpotifyState({ rerollRandom = false } = {}) {
  const playlists = loadSpotifyPlaylists(localStorage);
  if (
    state.spotifyMode !== "random" &&
    state.spotifyMode !== "off" &&
    !playlists.some((p) => p.id === state.spotifyMode)
  ) {
    state.spotifyMode = "random";
    savePrefs();
  }

  let resolved = null;
  if (state.spotifyMode === "off" || playlists.length === 0) {
    resolved = null;
  } else if (state.spotifyMode === "random") {
    const keepCurrent =
      !rerollRandom &&
      state.activeSpotifyPlaylist &&
      playlists.find((p) => p.id === state.activeSpotifyPlaylist.id);
    if (keepCurrent) {
      resolved = keepCurrent;
    } else if (rerollRandom && playlists.length > 1 && state.activeSpotifyPlaylist) {
      const others = playlists.filter((p) => p.id !== state.activeSpotifyPlaylist.id);
      resolved = resolveSpotifySelection({ playlists: others, selectedId: "random" });
    } else {
      resolved = resolveSpotifySelection({ playlists, selectedId: "random" });
    }
  } else {
    resolved = resolveSpotifySelection({ playlists, selectedId: state.spotifyMode });
  }

  state.activeSpotifyPlaylist = resolved;
  spotifyPlayer.setUri(resolved?.uri || null);

  spotifyChips.innerHTML = "";
  spotifyChips.appendChild(
    makeSpotifyChip("🎲 Aléatoire", state.spotifyMode === "random", () => {
      studioAudio.unlock();
      studioAudio.roll();
      state.spotifyMode = "random";
      savePrefs();
      refreshSpotifyState({ rerollRandom: true });
    })
  );

  for (const pl of playlists) {
    spotifyChips.appendChild(
      makeSpotifyChip(pl.name, state.spotifyMode === pl.id, () => {
        studioAudio.unlock();
        studioAudio.roll();
        state.spotifyMode = pl.id;
        savePrefs();
        refreshSpotifyState();
      })
    );
  }

  spotifyChips.appendChild(
    makeSpotifyChip("🔇 Sans", state.spotifyMode === "off", () => {
      studioAudio.unlock();
      studioAudio.roll();
      state.spotifyMode = "off";
      savePrefs();
      refreshSpotifyState();
    })
  );

  const manageBtn = document.createElement("button");
  manageBtn.type = "button";
  manageBtn.id = "btn-spotify-manage";
  manageBtn.className = "spotify-chip manage";
  manageBtn.textContent = "+ Gérer";
  manageBtn.addEventListener("click", openSpotifyDialog);
  spotifyChips.appendChild(manageBtn);

  if (state.spotifyMode === "off") {
    spotifyActiveNote.textContent = "Lecture Spotify désactivée pour cette séance.";
  } else if (playlists.length === 0) {
    spotifyActiveNote.textContent = "Aucune playlist enregistrée — ajoute-en une via + Gérer.";
  } else if (state.spotifyMode === "random") {
    spotifyActiveNote.textContent = `Tirage auto : ${resolved?.name || ""}`;
  } else {
    spotifyActiveNote.textContent = `Playlist sélectionnée : ${resolved?.name || ""}`;
  }
}

function renderSpotifyDialog() {
  const playlists = loadSpotifyPlaylists(localStorage);
  spotifyPlaylistsList.innerHTML = "";
  spotifyPlaylistsEmpty.hidden = playlists.length > 0;

  for (const pl of playlists) {
    const li = document.createElement("li");
    li.className = "favorite-item";

    const span = document.createElement("span");
    span.textContent = pl.name;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "cbtn";
    delBtn.style.minBlockSize = "40px";
    delBtn.style.padding = "0.4rem 0.8rem";
    delBtn.textContent = "Suppr.";
    delBtn.addEventListener("click", () => {
      deleteSpotifyPlaylist(localStorage, pl.id);
      refreshSpotifyState();
      renderSpotifyDialog();
    });

    li.append(span, delBtn);
    spotifyPlaylistsList.appendChild(li);
  }
}

function openSpotifyDialog() {
  if (optionsDialog.open) optionsDialog.close();
  spotifyAddError.textContent = "";
  spotifyAddForm.reset();
  renderSpotifyDialog();
  spotifyDialog.showModal();
}

btnSpotifyToggle.addEventListener("click", () => {
  setSpotifyDockOpen(!spotifyDock.classList.contains("is-open"));
});

btnSpotifyClose.addEventListener("click", () => {
  setSpotifyDockOpen(false);
});

document.getElementById("btn-options-spotify").addEventListener("click", openSpotifyDialog);
document.getElementById("btn-spotify-dialog-close").addEventListener("click", () => spotifyDialog.close());

spotifyAddForm.addEventListener("submit", (e) => {
  e.preventDefault();
  spotifyAddError.textContent = "";
  try {
    addSpotifyPlaylist(localStorage, {
      name: spotifyNameInput.value,
      input: spotifyUrlInput.value
    });
    spotifyAddForm.reset();
    refreshSpotifyState();
    renderSpotifyDialog();
  } catch (err) {
    spotifyAddError.textContent = err.message;
  }
});

// --- Init ---
updateMorningGreeting();
refreshFavCount();
renderWeeklyRhythm();
updateTopbarTogglesUI();
updateBeatButtonUI();
refreshSpotifyState();
refreshPortalProposal(null);
studioFx.start();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => reg.update())
    .catch(() => {});
}
