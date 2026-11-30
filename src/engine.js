import { EXERCISES, WORKOUT_THEMES, DEFAULT_MEDITATIONS, ENERGY_LABELS } from "./catalog.js";

const KEYS = {
  recent: "smm_recent",
  favorites: "smm_favorites",
  meditations: "smm_meditations",
  ntfyTopic: "smm_ntfy_topic",
  wall: "smm_wall",
  spotifyPlaylists: "smm_spotify_playlists"
};

export const DEFAULT_SPOTIFY_PLAYLIST = {
  id: "2c9ceMk120EbDuvbxVTz0K",
  name: "Ma playlist matin",
  uri: "spotify:playlist:2c9ceMk120EbDuvbxVTz0K"
};

const TWO_DAYS_MS = 2 * 86400000;
const WALL_MAX_ENTRIES = 60;
export const PREP_TRANSITION_SEC = 5;

const VALID_FOCUSES = new Set(["all", "back", "cardio"]);
const FOCUS_ZONES = {
  back: ["mobility", "core", "upper"],
  cardio: ["cardio", "legs", "core"]
};
const FOCUS_THEME_IDS = {
  back: ["med-posture", "low-mobility", "high-strength"],
  cardio: ["high-cardio-core", "high-fullbody", "med-fullbody"]
};

const MISSION_NAMES = {
  low: [
    "Réveil Cocon & Souplesse",
    "Opération Dos Libre",
    "Flow Douceur du Salon",
    "Réveil Zen au Sol",
    "Bulle Mobilité"
  ],
  medium: [
    "Réveil Solaire",
    "Équilibre & Tonus",
    "Cadence Matinale",
    "Élan du Matin",
    "Cap Énergie"
  ],
  high: [
    "Le Réveil du Tigre",
    "Turbo Cardio Salon",
    "Mode Légende Matinale",
    "Feu Matinal",
    "Ninja du Tapis"
  ]
};

const MORNING_TITLES = {
  low: [
    { emoji: "🧘", title: "Zen Master du Salon" },
    { emoji: "🌿", title: "Réveil en Douceur" },
    { emoji: "☀️", title: "Zéro Pression, 100 % Mouvement" },
    { emoji: "🪶", title: "Dos Déverrouillé" }
  ],
  medium: [
    { emoji: "☕", title: "Avant le 2e café" },
    { emoji: "☀️", title: "Solaire & Solide" },
    { emoji: "🦁", title: "Dompteur du Matin" },
    { emoji: "⚡", title: "Batterie à 100 %" }
  ],
  high: [
    { emoji: "🔥", title: "Mode Légende Activé" },
    { emoji: "⚡", title: "Boss du Salon" },
    { emoji: "☕", title: "Avant le 2e café" },
    { emoji: "🚀", title: "Décollage Immédiat" }
  ]
};

const ZONE_LABELS = {
  cardio: "🔥 Cardio",
  legs: "🦵 Jambes",
  upper: "💪 Haut du corps",
  core: "⚡ Gainage",
  mobility: "🧘 Mobilité"
};

function safeParseArray(storage, key) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toLocalDateKey(dateOrMs = Date.now()) {
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shuffleWithRng(items, rng) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function orderByRecency(candidates, recentSet, usedAcrossSession, rng) {
  return [
    ...shuffleWithRng(candidates.filter((e) => !recentSet.has(e.id) && !usedAcrossSession.has(e.id)), rng),
    ...shuffleWithRng(candidates.filter((e) => recentSet.has(e.id) && !usedAcrossSession.has(e.id)), rng),
    ...shuffleWithRng(candidates.filter((e) => usedAcrossSession.has(e.id)), rng)
  ];
}

function pickDistinct(candidates, count, recentSet, usedAcrossSession, rng, preferredZones = null, focusZones = null) {
  const hasFocus = Array.isArray(focusZones) && focusZones.length > 0;
  const ordered = hasFocus
    ? [
        ...orderByRecency(candidates.filter((e) => focusZones.includes(e.zone)), recentSet, usedAcrossSession, rng),
        ...orderByRecency(candidates.filter((e) => !focusZones.includes(e.zone)), recentSet, usedAcrossSession, rng)
      ]
    : orderByRecency(candidates, recentSet, usedAcrossSession, rng);

  const picked = [];
  const pickedIds = new Set();

  if (!hasFocus && Array.isArray(preferredZones) && preferredZones.length > 0) {
    for (const zone of preferredZones) {
      if (picked.length >= count) break;
      const match = ordered.find((e) => e.zone === zone && !pickedIds.has(e.id));
      if (match) {
        picked.push(match);
        pickedIds.add(match.id);
      }
    }
  }

  for (const ex of ordered) {
    if (picked.length >= count) break;
    if (!pickedIds.has(ex.id)) {
      picked.push(ex);
      pickedIds.add(ex.id);
    }
  }

  for (const ex of picked) {
    usedAcrossSession.add(ex.id);
  }
  return picked;
}

function toStep(ex, blockTitle, round, totalRounds, stepInRound, stepsPerRound) {
  return {
    id: ex.id,
    gifFile: ex.gifFile,
    nameFr: ex.nameFr,
    postureFr: ex.postureFr,
    breathFr: ex.breathFr,
    voiceCueFr: ex.voiceCueFr,
    phase: ex.phase,
    zone: ex.zone,
    posture: ex.posture,
    duration: ex.defaultSec,
    blockTitle,
    round,
    totalRounds,
    stepInRound,
    stepsPerRound,
    isRest: false
  };
}

function makeRestStep(durationSec, blockTitle, label, postureFr) {
  return {
    id: `rest-${blockTitle}-${label}`,
    gifFile: null,
    nameFr: label,
    postureFr,
    breathFr: "Inspire par le nez, expire longuement par la bouche pour faire redescendre le rythme.",
    voiceCueFr: `${label}. Bois une gorgée d'eau et respire calmement.`,
    phase: "main",
    zone: "rest",
    posture: "floor",
    duration: durationSec,
    blockTitle,
    round: null,
    totalRounds: null,
    stepInRound: null,
    stepsPerRound: null,
    isRest: true
  };
}

function pickMeditation(durationMin, meditations, excludeKey, rng) {
  const exact = meditations.filter((m) => m.durationMin === durationMin);
  const pool = exact.length > 0 ? exact : meditations;
  const filtered = pool.filter((m) => `meditation:${m.id}` !== excludeKey);
  const candidates = filtered.length > 0 ? filtered : pool;
  return candidates[Math.floor(rng() * candidates.length)];
}

function normalizeFocus(energy, focus) {
  if (!VALID_FOCUSES.has(focus)) return "all";
  if (energy === "low" && focus === "cardio") return "all";
  return focus;
}

function pickTheme(energy, excludeKey, rng, focus = "all") {
  const themes = WORKOUT_THEMES[energy] || WORKOUT_THEMES.medium;
  const prevThemeId = excludeKey?.startsWith("workout:") ? excludeKey.split(":")[2] : null;
  const withoutPrev = themes.filter((t) => t.id !== prevThemeId);
  const base = withoutPrev.length > 0 ? withoutPrev : themes;
  const preferredIds = focus !== "all" ? FOCUS_THEME_IDS[focus] : null;
  const focused = preferredIds ? base.filter((t) => preferredIds.includes(t.id)) : [];
  const candidates = focused.length > 0 ? focused : base;
  return candidates[Math.floor(rng() * candidates.length)];
}

function pickMissionName(energy, rng) {
  const pool = MISSION_NAMES[energy] || MISSION_NAMES.medium;
  return pool[Math.floor(rng() * pool.length)];
}

export function composeSession({
  energy,
  durationMin,
  recentIds = [],
  excludeKey = null,
  meditations = DEFAULT_MEDITATIONS,
  focus = "all",
  rng = Math.random
}) {
  const recentSet = new Set(recentIds);
  const normalizedFocus = normalizeFocus(energy, focus);

  let kind = "workout";
  if (energy === "low" && normalizedFocus === "all") {
    if (excludeKey?.startsWith("meditation:")) {
      kind = "workout";
    } else if (excludeKey?.startsWith("workout:")) {
      kind = "meditation";
    } else {
      kind = rng() < 0.5 ? "meditation" : "workout";
    }
  }

  if (kind === "meditation") {
    const med = pickMeditation(durationMin, meditations, excludeKey, rng);
    return {
      key: `meditation:${med.id}`,
      kind: "meditation",
      energy,
      durationMin,
      focus: "all",
      missionName: med.title,
      title: med.title,
      meditation: med
    };
  }

  const theme = pickTheme(energy, excludeKey, rng, normalizedFocus);
  const focusZones = normalizedFocus !== "all" ? FOCUS_ZONES[normalizedFocus] : null;
  const usedAcrossSession = new Set();

  const config =
    durationMin <= 15
      ? { warmupCount: 3, blockCount: 1, exPerBlock: 4, rounds: 2, restSec: 45, cooldownCount: 2 }
      : durationMin <= 30
        ? { warmupCount: 4, blockCount: 2, exPerBlock: 4, rounds: 2, restSec: 60, cooldownCount: 3 }
        : { warmupCount: 4, blockCount: 2, exPerBlock: 4, rounds: 3, restSec: 60, cooldownCount: 4 };

  const blocks = [];
  const steps = [];

  // 1. Échauffement
  const warmupPool = EXERCISES.filter((e) => e.phase === "warmup" && e.levels.includes(energy));
  const warmupExs = pickDistinct(warmupPool, config.warmupCount, recentSet, usedAcrossSession, rng, null, focusZones);
  blocks.push({
    title: "Échauffement & mobilité",
    phase: "warmup",
    rounds: 1,
    restSec: 0,
    posture: null,
    exercises: warmupExs
  });
  warmupExs.forEach((ex, idx) => {
    steps.push(toStep(ex, "Échauffement & mobilité", 1, 1, idx + 1, warmupExs.length));
  });

  // 2. Blocs de circuit (répétés en tours avec récup)
  const selectedTemplates = theme.blocks.slice(0, config.blockCount);
  selectedTemplates.forEach((tpl, blockIdx) => {
    const eligible = EXERCISES.filter(
      (e) =>
        e.phase === "main" &&
        e.levels.includes(energy) &&
        (!tpl.posture || e.posture === tpl.posture)
    );
    const chosen = pickDistinct(
      eligible,
      config.exPerBlock,
      recentSet,
      usedAcrossSession,
      rng,
      tpl.zones,
      focusZones
    );

    blocks.push({
      title: tpl.title,
      phase: "main",
      rounds: config.rounds,
      restSec: config.restSec,
      posture: tpl.posture || null,
      exercises: chosen
    });

    for (let r = 1; r <= config.rounds; r++) {
      chosen.forEach((ex, idx) => {
        steps.push(toStep(ex, tpl.title, r, config.rounds, idx + 1, chosen.length));
      });
      if (r < config.rounds) {
        steps.push(
          makeRestStep(
            config.restSec,
            tpl.title,
            `Récupération (fin du tour ${r}/${config.rounds})`,
            "Relâche les épaules, bois une gorgée d'eau et prépare-toi pour le tour suivant."
          )
        );
      }
    }

    if (blockIdx < selectedTemplates.length - 1) {
      steps.push(
        makeRestStep(
          config.restSec,
          "Transition",
          "Pause avant le bloc suivant",
          "Prends 1 minute pour souffler et te placer tranquillement pour le 2e bloc."
        )
      );
    }
  });

  // 3. Retour au calme (100 % au sol)
  const cooldownPool = EXERCISES.filter((e) => e.phase === "cooldown" && e.levels.includes(energy));
  const cooldownExs = pickDistinct(cooldownPool, config.cooldownCount, recentSet, usedAcrossSession, rng, null, focusZones);
  blocks.push({
    title: "Retour au calme & étirements",
    phase: "cooldown",
    rounds: 1,
    restSec: 0,
    posture: "floor",
    exercises: cooldownExs
  });
  cooldownExs.forEach((ex, idx) => {
    steps.push(toStep(ex, "Retour au calme & étirements", 1, 1, idx + 1, cooldownExs.length));
  });

  return {
    key: `workout:${energy}:${theme.id}:${durationMin}`,
    kind: "workout",
    energy,
    durationMin,
    focus: normalizedFocus,
    themeId: theme.id,
    themeName: theme.name,
    missionName: pickMissionName(energy, rng),
    title: `${theme.name} • ${durationMin} min`,
    blocks,
    steps
  };
}

/**
 * Remplace un exercice dans son bloc (tous les tours restent cohérents) sans muter l'objet d'entrée.
 */
export function swapExerciseInSession(session, stepIndex, recentIds = [], rng = Math.random) {
  if (!session || session.kind !== "workout" || !Array.isArray(session.steps)) {
    return session;
  }
  const targetStep = session.steps[stepIndex];
  if (!targetStep || targetStep.isRest || targetStep.isFinisher) {
    return session;
  }

  const owningBlock = (session.blocks || []).find(
    (b) => b.title === targetStep.blockTitle && b.phase === targetStep.phase
  );
  const blockPosture = owningBlock?.posture || null;

  const baseCandidates = EXERCISES.filter(
    (e) =>
      e.phase === targetStep.phase &&
      e.levels.includes(session.energy) &&
      (!blockPosture || e.posture === blockPosture) &&
      e.id !== targetStep.id
  );
  if (baseCandidates.length === 0) return session;

  const sessionUsedIds = new Set(session.steps.filter((s) => !s.isRest).map((s) => s.id));
  const blockUsedIds = new Set((owningBlock?.exercises || []).map((e) => e.id));
  const recentSet = new Set(recentIds);

  const outsideSession = baseCandidates.filter((e) => !sessionUsedIds.has(e.id));
  const outsideBlock = baseCandidates.filter((e) => !blockUsedIds.has(e.id));
  const pool = outsideSession.length > 0 ? outsideSession : outsideBlock;
  if (pool.length === 0) return session;

  const fresh = pool.filter((e) => !recentSet.has(e.id));
  const pickPool = fresh.length > 0 ? fresh : pool;
  const replacement = pickPool[Math.floor(rng() * pickPool.length)];
  if (!replacement) return session;

  const newBlocks = (session.blocks || []).map((b) => {
    if (b !== owningBlock) return { ...b, exercises: [...b.exercises] };
    return {
      ...b,
      exercises: b.exercises.map((ex) => (ex.id === targetStep.id ? replacement : ex))
    };
  });

  const newSteps = session.steps.map((st) => {
    if (
      !st.isRest &&
      st.blockTitle === targetStep.blockTitle &&
      st.phase === targetStep.phase &&
      st.id === targetStep.id
    ) {
      return toStep(
        replacement,
        st.blockTitle,
        st.round,
        st.totalRounds,
        st.stepInRound,
        st.stepsPerRound
      );
    }
    return { ...st };
  });

  return {
    ...session,
    blocks: newBlocks,
    steps: newSteps
  };
}

/**
 * Regroupe les étapes contiguës par phase visuelle (endIndex inclusif, durationSec brut).
 */
export function computePhaseSegments(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  const segments = [];
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    const phase = st.isRest ? "rest" : (st.phase || "main");
    const dur = Number(st.duration) || 0;
    const last = segments[segments.length - 1];
    if (last && last.phase === phase) {
      last.endIndex = i;
      last.count += 1;
      last.durationSec += dur;
    } else {
      segments.push({
        phase,
        startIndex: i,
        endIndex: i,
        count: 1,
        durationSec: dur
      });
    }
  }
  return segments;
}

/**
 * Construit un défi bonus unique de 60 secondes (Finisher).
 */
export function buildFinisherStep(energy = "medium", usedIds = [], rng = Math.random) {
  const usedSet = new Set(usedIds);
  let pool = EXERCISES.filter((e) => e.phase === "main" && e.levels.includes(energy));
  if (pool.length === 0) {
    pool = EXERCISES.filter((e) => e.phase === "main" && e.levels.includes("medium"));
  }
  const highImpact = pool.filter((e) => (e.zone === "cardio" || e.zone === "core") && !usedSet.has(e.id));
  const unused = pool.filter((e) => !usedSet.has(e.id));
  const candidates = highImpact.length > 0 ? highImpact : unused.length > 0 ? unused : pool;
  const ex = candidates[Math.floor(rng() * candidates.length)] || EXERCISES[0];

  return {
    ...toStep(ex, "Défi Bonus Finisher", 1, 1, 1, 1),
    duration: 60,
    phase: "main",
    isFinisher: true
  };
}

/**
 * Calcule le temps total restant (en secondes) incluant le sas de 5s
 * avant chaque exercice à venir.
 */
export function totalRemainingSec(steps, stepIndex, currentRemainingSec, inPrep = false) {
  if (!Array.isArray(steps) || stepIndex >= steps.length) return 0;
  let total = Math.max(0, currentRemainingSec);
  const current = steps[stepIndex];
  if (inPrep && current) {
    total += current.duration;
  }
  for (let i = stepIndex + 1; i < steps.length; i++) {
    const st = steps[i];
    total += st.duration + (st.isRest ? 0 : PREP_TRANSITION_SEC);
  }
  return total;
}

export function loadRecentIds(storage, nowMs = Date.now()) {
  const entries = safeParseArray(storage, KEYS.recent);
  return entries
    .filter((item) => item && typeof item.id === "string" && nowMs - Number(item.at) <= TWO_DAYS_MS)
    .map((item) => item.id);
}

export function recordRecentIds(storage, ids, nowMs = Date.now()) {
  if (!storage || !Array.isArray(ids)) return;
  const existing = safeParseArray(storage, KEYS.recent).filter(
    (item) => item && typeof item.id === "string" && nowMs - Number(item.at) <= TWO_DAYS_MS
  );
  const byId = new Map(existing.map((e) => [e.id, e.at]));
  for (const id of ids) {
    if (id && !id.startsWith("rest-")) {
      byId.set(id, nowMs);
    }
  }
  const next = Array.from(byId.entries()).map(([id, at]) => ({ id, at }));
  storage.setItem(KEYS.recent, JSON.stringify(next));
}

export function loadFavorites(storage) {
  return safeParseArray(storage, KEYS.favorites).filter(
    (f) => f && typeof f.id === "string" && f.session && typeof f.session === "object"
  );
}

export function saveFavorite(storage, session, rawName) {
  const fallbackName = `${ENERGY_LABELS[session.energy] || "Séance"} • ${session.durationMin} min`;
  const name = typeof rawName === "string" && rawName.trim() ? rawName.trim() : fallbackName;
  const fav = {
    id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    savedAt: new Date().toISOString(),
    session
  };
  const current = loadFavorites(storage);
  current.unshift(fav);
  storage.setItem(KEYS.favorites, JSON.stringify(current));
  return fav;
}

export function deleteFavorite(storage, id) {
  const current = loadFavorites(storage).filter((f) => f.id !== id);
  storage.setItem(KEYS.favorites, JSON.stringify(current));
}

export function loadMeditations(storage) {
  const custom = safeParseArray(storage, KEYS.meditations).filter(
    (m) => m && typeof m.url === "string" && typeof m.title === "string"
  );
  return [...custom, ...DEFAULT_MEDITATIONS];
}

export function addCustomMeditation(storage, { title, durationMin, kind, url }) {
  const parsedUrl = new URL(String(url || "").trim());
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error("URL must use http:// or https://");
  }
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) {
    throw new Error("Title is required");
  }
  const item = {
    id: `custom-${Date.now()}`,
    title: cleanTitle,
    durationMin: Number(durationMin) || 15,
    kind: kind === "audio" ? "audio" : "youtube",
    url: parsedUrl.toString(),
    source: "Ajout perso"
  };
  const existingCustom = safeParseArray(storage, KEYS.meditations);
  existingCustom.unshift(item);
  storage.setItem(KEYS.meditations, JSON.stringify(existingCustom));
  return item;
}

export function loadMorningWall(storage) {
  return safeParseArray(storage, KEYS.wall).filter(
    (e) =>
      e &&
      typeof e.id === "string" &&
      typeof e.localDate === "string" &&
      typeof e.energy === "string" &&
      Number.isFinite(Number(e.durationMin))
  );
}

export function recordMorningEntry(storage, entry = {}, nowMs = Date.now()) {
  const list = storage ? loadMorningWall(storage) : [];
  const existingIdx =
    typeof entry.id === "string" && entry.id
      ? list.findIndex((item) => item.id === entry.id)
      : -1;

  if (existingIdx >= 0) {
    const prev = list[existingIdx];
    const updated = {
      ...prev,
      ...(entry.energy !== undefined ? { energy: entry.energy } : {}),
      ...(entry.durationMin !== undefined ? { durationMin: Number(entry.durationMin) || prev.durationMin } : {}),
      ...(entry.kind !== undefined ? { kind: entry.kind === "meditation" ? "meditation" : "workout" } : {}),
      ...(entry.missionName !== undefined ? { missionName: String(entry.missionName) } : {}),
      ...(entry.feelEmoji !== undefined ? { feelEmoji: entry.feelEmoji } : {}),
      ...(entry.feelLabel !== undefined ? { feelLabel: entry.feelLabel } : {}),
      ...(entry.badgeTitle !== undefined ? { badgeTitle: String(entry.badgeTitle) } : {}),
      ...(entry.finisherDone !== undefined ? { finisherDone: Boolean(entry.finisherDone) } : {})
    };
    list[existingIdx] = updated;
    const capped = list.slice(0, WALL_MAX_ENTRIES);
    storage.setItem(KEYS.wall, JSON.stringify(capped));
    return capped[existingIdx];
  }

  const kind = entry.kind === "meditation" ? "meditation" : "workout";
  const nextEntry = {
    id: typeof entry.id === "string" && entry.id ? entry.id : `wall-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    localDate: typeof entry.localDate === "string" && entry.localDate ? entry.localDate : toLocalDateKey(nowMs),
    at: Number(entry.at) || nowMs,
    energy: entry.energy || "medium",
    durationMin: Number(entry.durationMin) || 15,
    kind,
    missionName: String(entry.missionName || "Séance tapis"),
    feelEmoji: entry.feelEmoji || (kind === "meditation" ? "🧘" : "⚡"),
    feelLabel: entry.feelLabel || (kind === "meditation" ? "Apaisé" : "Reboosté"),
    badgeTitle: String(entry.badgeTitle || ""),
    finisherDone: Boolean(entry.finisherDone)
  };

  if (!storage) return nextEntry;

  list.unshift(nextEntry);
  const capped = list.slice(0, WALL_MAX_ENTRIES);
  storage.setItem(KEYS.wall, JSON.stringify(capped));
  return capped[0];
}

export function getCurrentWeekActivity(wallEntries = [], nowMs = Date.now()) {
  const labels = ["L", "M", "M", "J", "V", "S", "D"];
  const now = new Date(nowMs);
  const todayKey = toLocalDateKey(now);
  const dayIndex = (now.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayIndex);

  const doneDates = new Set(
    (Array.isArray(wallEntries) ? wallEntries : [])
      .map((e) => e?.localDate)
      .filter(Boolean)
  );

  const weekDates = new Set();
  const days = labels.map((label, offset) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset);
    const localDate = toLocalDateKey(d);
    weekDates.add(localDate);
    return {
      label,
      localDate,
      done: doneDates.has(localDate),
      isToday: localDate === todayKey
    };
  });

  const weekCount = (Array.isArray(wallEntries) ? wallEntries : []).filter((e) =>
    weekDates.has(e?.localDate)
  ).length;

  return { days, weekCount };
}

export function pickMorningTitle({ energy = "medium", durationMin = 30, now = new Date(), rng = Math.random } = {}) {
  const pool = MORNING_TITLES[energy] || MORNING_TITLES.medium;
  const pick = pool[Math.floor(rng() * pool.length)];
  if (durationMin >= 45 && rng() < 0.35) {
    return { emoji: "🏆", title: "Grand Format du Salon" };
  }
  if (now instanceof Date && now.getHours() < 10 && rng() < 0.35) {
    return { emoji: "☕", title: "Avant le 2e café" };
  }
  return pick;
}

export function summarizeSessionZones(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  const seen = new Set();
  const labels = [];
  for (const st of steps) {
    if (!st || st.isRest || !st.zone) continue;
    const label = ZONE_LABELS[st.zone];
    if (label && !seen.has(st.zone)) {
      seen.add(st.zone);
      labels.push(label);
    }
  }
  return labels;
}

export function sanitizeNtfyTopic(topic) {
  const cleanTopic = String(topic || "shapememore-perso").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  return cleanTopic || "shapememore-perso";
}

export function buildNtfyCurl(topic, appUrl) {
  const safeTopic = sanitizeNtfyTopic(topic);
  return `curl -d "C'est l'heure de ton rituel matinal !" -H "Title: ShapeMeMore" -H "Click: ${appUrl}" https://ntfy.sh/${safeTopic}`;
}

const SPOTIFY_ID_RE = /^[a-zA-Z0-9]{10,40}$/;

export function parseSpotifyPlaylistId(rawInput) {
  const raw = String(rawInput ?? "").trim();
  if (!raw) return null;

  let candidate = raw;
  const iframeSrcMatch = raw.match(/<iframe\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
  if (iframeSrcMatch) {
    candidate = (iframeSrcMatch[1] || iframeSrcMatch[2] || "").trim();
  }

  if (SPOTIFY_ID_RE.test(candidate)) {
    return candidate;
  }

  if (/^spotify:playlist:/i.test(candidate)) {
    const uriId = candidate.slice("spotify:playlist:".length).split(/[?:]/)[0];
    return SPOTIFY_ID_RE.test(uriId) ? uriId : null;
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" || url.hostname !== "open.spotify.com") {
      return null;
    }
    const match = url.pathname.match(/^\/(?:embed\/)?(?:intl-[a-z0-9-]+\/)?playlist\/([a-zA-Z0-9]{10,40})\/?$/i);
    return match && SPOTIFY_ID_RE.test(match[1]) ? match[1] : null;
  } catch {
    return null;
  }
}

function normalizeSpotifyPlaylist(entry) {
  if (!entry || typeof entry !== "object") return null;
  const id = parseSpotifyPlaylistId(entry.id || entry.uri);
  if (!id) return null;
  const name = String(entry.name || "").trim() || "Ma playlist Spotify";
  return { id, name, uri: `spotify:playlist:${id}` };
}

export function loadSpotifyPlaylists(storage) {
  if (!storage) return [{ ...DEFAULT_SPOTIFY_PLAYLIST }];
  try {
    const raw = storage.getItem(KEYS.spotifyPlaylists);
    if (raw == null) return [{ ...DEFAULT_SPOTIFY_PLAYLIST }];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [{ ...DEFAULT_SPOTIFY_PLAYLIST }];
    if (parsed.length === 0) return [];
    const valid = parsed.map(normalizeSpotifyPlaylist).filter(Boolean);
    return valid.length > 0 ? valid : [{ ...DEFAULT_SPOTIFY_PLAYLIST }];
  } catch {
    return [{ ...DEFAULT_SPOTIFY_PLAYLIST }];
  }
}

export function addSpotifyPlaylist(storage, { name, input } = {}) {
  const id = parseSpotifyPlaylistId(input);
  if (!id) {
    throw new Error("Lien ou code Spotify invalide (colle un lien de playlist Spotify, un URI ou son code iframe).");
  }
  const cleanName = String(name || "").trim() || "Ma playlist Spotify";
  const item = { id, name: cleanName, uri: `spotify:playlist:${id}` };
  const list = loadSpotifyPlaylists(storage);
  const idx = list.findIndex((p) => p.id === id);
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.push(item);
  }
  storage?.setItem(KEYS.spotifyPlaylists, JSON.stringify(list));
  return item;
}

export function deleteSpotifyPlaylist(storage, id) {
  const list = loadSpotifyPlaylists(storage).filter((p) => p.id !== id);
  storage?.setItem(KEYS.spotifyPlaylists, JSON.stringify(list));
  return list;
}

export function resolveSpotifySelection({ playlists = [], selectedId = "random", rng = Math.random } = {}) {
  if (!Array.isArray(playlists) || playlists.length === 0 || selectedId === "off") {
    return null;
  }
  if (selectedId && selectedId !== "random") {
    const exact = playlists.find((p) => p.id === selectedId);
    if (exact) return exact;
  }
  const idx = Math.min(playlists.length - 1, Math.max(0, Math.floor(rng() * playlists.length)));
  return playlists[idx];
}
