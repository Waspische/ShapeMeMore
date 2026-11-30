import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "../src/catalog.js";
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
  toLocalDateKey,
  sanitizeNtfyTopic,
  buildNtfyCurl,
  DEFAULT_SPOTIFY_PLAYLIST,
  parseSpotifyPlaylistId,
  loadSpotifyPlaylists,
  addSpotifyPlaylist,
  deleteSpotifyPlaylist,
  resolveSpotifySelection
} from "../src/engine.js";

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test("composeSession builds coach-structured circuit blocks with rounds, stepInRound, and rest steps", () => {
  for (const energy of ["low", "medium", "high"]) {
    for (const durationMin of [15, 30, 45]) {
      const s = composeSession({ energy, durationMin, excludeKey: "meditation:any", rng: () => 0.1 });
      assert.equal(s.kind, "workout");
      assert.ok(s.themeName && s.themeName.length > 0);
      assert.ok(s.missionName && s.missionName.length > 0);
      assert.ok(Array.isArray(s.blocks) && s.blocks.length >= 3);

      const mainBlocks = s.blocks.filter((b) => b.phase === "main");
      assert.equal(mainBlocks.length, durationMin === 15 ? 1 : 2);
      const expectedRounds = durationMin === 45 ? 3 : 2;
      for (const b of mainBlocks) {
        assert.equal(b.rounds, expectedRounds);
        assert.ok(b.exercises.length >= 3 && b.exercises.length <= 5);
        if (b.posture) {
          for (const ex of b.exercises) {
            assert.equal(ex.posture, b.posture);
          }
        }
      }

      const workSteps = s.steps.filter((st) => !st.isRest);
      for (const st of workSteps) {
        assert.ok(st.stepInRound >= 1 && st.stepInRound <= st.stepsPerRound);
        assert.ok(st.postureFr && st.breathFr && st.voiceCueFr);
      }

      const uniqueMainIds = new Set(s.steps.filter((st) => st.phase === "main" && !st.isRest).map((st) => st.id));
      assert.ok(uniqueMainIds.size <= 9);
      assert.ok(s.steps.some((st) => st.isRest));
    }
  }
});

test("totalRemainingSec computes global countdown including 5s prep transitions", () => {
  const steps = [
    { duration: 40, isRest: false },
    { duration: 45, isRest: true },
    { duration: 50, isRest: false }
  ];
  assert.equal(PREP_TRANSITION_SEC, 5);
  assert.equal(totalRemainingSec(steps, 0, 5, true), 145);
  assert.equal(totalRemainingSec(steps, 0, 30, false), 130);
});

test("reroll switches theme on medium and high energy", () => {
  for (const energy of ["medium", "high"]) {
    const first = composeSession({ energy, durationMin: 30, rng: () => 0.1 });
    const second = composeSession({ energy, durationMin: 30, excludeKey: first.key, rng: () => 0.1 });
    assert.notEqual(second.themeId, first.themeId);
  }
});

test("Review Focus #1: corrupted localStorage JSON falls back safely", () => {
  const storage = makeMemoryStorage({
    smm_recent: "{bad json",
    smm_favorites: "not-array",
    smm_meditations: "123",
    smm_wall: "{corrupt"
  });
  assert.deepEqual(loadRecentIds(storage), []);
  assert.deepEqual(loadFavorites(storage), []);
  assert.ok(loadMeditations(storage).length >= 3);
  assert.deepEqual(loadMorningWall(storage), []);
});

test("Review Focus #2: exhausted 2-day recentIds still produces full workout", () => {
  const allIds = EXERCISES.map((e) => e.id);
  const s = composeSession({ energy: "medium", durationMin: 15, recentIds: allIds, rng: () => 0.2 });
  assert.equal(s.kind, "workout");
  assert.ok(s.steps.length >= 10);
});

test("Review Focus #3: reroll on low energy switches between workout and meditation", () => {
  const first = composeSession({ energy: "low", durationMin: 15, rng: () => 0.1 });
  const second = composeSession({ energy: "low", durationMin: 15, excludeKey: first.key, rng: () => 0.1 });
  assert.notEqual(second.kind, first.kind);
});

test("Review Focus #4: saveFavorite with blank name uses default name and persists", () => {
  const storage = makeMemoryStorage();
  const session = composeSession({ energy: "medium", durationMin: 15, rng: () => 0.1 });
  const saved = saveFavorite(storage, session, "   ");
  assert.equal(saved.name, "Moyen • 15 min");
  assert.equal(loadFavorites(storage).length, 1);
  deleteFavorite(storage, saved.id);
  assert.equal(loadFavorites(storage).length, 0);
});

test("Review Focus #5: addCustomMeditation rejects non-http(s) URLs", () => {
  const storage = makeMemoryStorage();
  assert.throws(() =>
    addCustomMeditation(storage, { title: "Bad", durationMin: 15, kind: "audio", url: "javascript:alert(1)" })
  );
  const added = addCustomMeditation(storage, {
    title: "Calme",
    durationMin: 15,
    kind: "youtube",
    url: "https://youtu.be/example"
  });
  assert.equal(added.title, "Calme");
});

test("recordRecentIds prunes entries older than 2 days and buildNtfyCurl formats VPS cron command", () => {
  const storage = makeMemoryStorage();
  const dayMs = 86400000;
  recordRecentIds(storage, ["old-ex"], 1000);
  recordRecentIds(storage, ["new-ex"], 1000 + 3 * dayMs);
  assert.deepEqual(loadRecentIds(storage, 1000 + 3 * dayMs), ["new-ex"]);
  assert.match(buildNtfyCurl("my-topic", "https://example.com/"), /https:\/\/ntfy\.sh\/my-topic/);
});

test("Review fix: sanitizeNtfyTopic falls back on blank input and strips invalid chars", () => {
  assert.equal(sanitizeNtfyTopic("   "), "shapememore-perso");
  assert.equal(sanitizeNtfyTopic("my topic/123"), "mytopic123");
});

test("Review fix: loadFavorites filters out malformed entries missing session", () => {
  const storage = makeMemoryStorage({
    smm_favorites: JSON.stringify([{ id: "bad-1", name: "Broken" }])
  });
  assert.deepEqual(loadFavorites(storage), []);
});

test("composeSession focus biases exercises and handles low + cardio fallback cleanly", () => {
  const lowBack = composeSession({ energy: "low", durationMin: 15, focus: "back", rng: () => 0.1 });
  assert.equal(lowBack.kind, "workout");
  assert.equal(lowBack.focus, "back");

  const lowCardio = composeSession({ energy: "low", durationMin: 15, focus: "cardio", rng: () => 0.1 });
  assert.equal(lowCardio.focus, "all");

  const highCardio = composeSession({ energy: "high", durationMin: 30, focus: "cardio", rng: () => 0.1 });
  const highCardioReroll = composeSession({
    energy: "high",
    durationMin: 30,
    focus: "cardio",
    excludeKey: highCardio.key,
    rng: () => 0.1
  });
  assert.notEqual(highCardioReroll.themeId, highCardio.themeId);
});

test("swapExerciseInSession replaces all round occurrences coherently and preserves immutability", () => {
  const session = composeSession({ energy: "medium", durationMin: 30, rng: () => 0.1 });
  const mainStepIdx = session.steps.findIndex((st) => st.phase === "main" && !st.isRest);
  const oldId = session.steps[mainStepIdx].id;
  const oldBlockTitle = session.steps[mainStepIdx].blockTitle;

  const updated = swapExerciseInSession(session, mainStepIdx, [], () => 0.2);
  assert.notEqual(updated, session);
  // Original untouched
  assert.equal(session.steps[mainStepIdx].id, oldId);
  // Updated across every round of that block
  const newId = updated.steps[mainStepIdx].id;
  assert.notEqual(newId, oldId);
  const sameBlockSteps = updated.steps.filter((s) => !s.isRest && s.blockTitle === oldBlockTitle);
  assert.ok(sameBlockSteps.every((s) => s.id !== oldId));
  assert.ok(sameBlockSteps.filter((s) => s.id === newId).length >= 2);

  // Rest steps remain untouched
  const restIdx = session.steps.findIndex((st) => st.isRest);
  assert.equal(swapExerciseInSession(session, restIdx), session);

  // Warmup/low swap works even when block.posture is null (uses block posture, not step posture)
  const lowWorkout = composeSession({ energy: "low", durationMin: 15, excludeKey: "meditation:any", rng: () => 0.1 });
  const swappedWarmup = swapExerciseInSession(lowWorkout, 0, [], () => 0.3);
  assert.notEqual(swappedWarmup.steps[0].id, lowWorkout.steps[0].id);
});

test("computePhaseSegments groups contiguous steps with inclusive endIndex and raw durationSec", () => {
  const segments = computePhaseSegments([
    { phase: "warmup", duration: 40, isRest: false },
    { phase: "warmup", duration: 45, isRest: false },
    { phase: "main", duration: 40, isRest: false },
    { phase: "main", duration: 60, isRest: true },
    { phase: "cooldown", duration: 50, isRest: false }
  ]);
  assert.deepEqual(segments, [
    { phase: "warmup", startIndex: 0, endIndex: 1, count: 2, durationSec: 85 },
    { phase: "main", startIndex: 2, endIndex: 2, count: 1, durationSec: 40 },
    { phase: "rest", startIndex: 3, endIndex: 3, count: 1, durationSec: 60 },
    { phase: "cooldown", startIndex: 4, endIndex: 4, count: 1, durationSec: 50 }
  ]);
  assert.deepEqual(computePhaseSegments([]), []);
});

test("buildFinisherStep returns a 60s finisher step avoiding usedIds", () => {
  const step = buildFinisherStep("high", ["star-jump"], () => 0.1);
  assert.equal(step.duration, 60);
  assert.equal(step.isFinisher, true);
  assert.equal(step.isRest, false);
  assert.notEqual(step.id, "star-jump");
});

test("Morning Wall upserts by id, caps at 60 entries, and computes local week activity", () => {
  const storage = makeMemoryStorage();
  const created = recordMorningEntry(
    storage,
    { id: "wall-1", energy: "high", durationMin: 30, missionName: "Le Réveil du Tigre", feelEmoji: "⚡", feelLabel: "Reboosté" },
    new Date(2026, 10, 30, 9, 15).getTime()
  );
  assert.equal(created.localDate, "2026-11-30");

  // Upsert same id updates feeling & finisherDone without duplicating or clobbering duration/energy
  recordMorningEntry(storage, { id: "wall-1", feelEmoji: "🔥", feelLabel: "Invincible" });
  const updated = recordMorningEntry(storage, { id: "wall-1", finisherDone: true });
  const wall = loadMorningWall(storage);
  assert.equal(wall.length, 1);
  assert.equal(updated.energy, "high");
  assert.equal(updated.durationMin, 30);
  assert.equal(wall[0].feelEmoji, "🔥");
  assert.equal(wall[0].durationMin, 30);
  assert.equal(wall[0].energy, "high");
  assert.equal(wall[0].finisherDone, true);

  // Local week activity (Mon 2026-11-30 .. Sun 2026-12-06)
  const activity = getCurrentWeekActivity(wall, new Date(2026, 10, 30, 9, 30).getTime());
  assert.equal(activity.days.length, 7);
  assert.equal(activity.days[0].label, "L");
  assert.equal(activity.days[0].done, true);
  assert.equal(activity.days[0].isToday, true);
  assert.equal(activity.weekCount, 1);

  // Cap at 60 entries
  for (let i = 0; i < 65; i++) {
    recordMorningEntry(storage, { energy: "medium", durationMin: 15 }, 1700000000000 + i * 1000);
  }
  assert.equal(loadMorningWall(storage).length, 60);
});

test("summarizeSessionZones, pickMorningTitle, and toLocalDateKey work cleanly", () => {
  assert.equal(toLocalDateKey(new Date(2026, 0, 5, 23, 55)), "2026-01-05");
  const title = pickMorningTitle({ energy: "high", durationMin: 30, rng: () => 0.5 });
  assert.ok(title.emoji && title.title);
  assert.deepEqual(summarizeSessionZones([]), []);
  assert.deepEqual(
    summarizeSessionZones([
      { zone: "cardio", isRest: false },
      { zone: "rest", isRest: true },
      { zone: "cardio", isRest: false },
      { zone: "core", isRest: false }
    ]),
    ["🔥 Cardio", "⚡ Gainage"]
  );
});

test("parseSpotifyPlaylistId accepts URLs, locale URLs, embed iframes, URIs, and bare IDs, and rejects untrusted input", () => {
  assert.equal(
    parseSpotifyPlaylistId("https://open.spotify.com/playlist/2c9ceMk120EbDuvbxVTz0K?si=abc"),
    "2c9ceMk120EbDuvbxVTz0K"
  );
  assert.equal(
    parseSpotifyPlaylistId("https://open.spotify.com/intl-fr/playlist/37i9dQZF1DXcBWIGoYBM5M"),
    "37i9dQZF1DXcBWIGoYBM5M"
  );
  assert.equal(
    parseSpotifyPlaylistId(
      '<iframe data-testid="embed-iframe" style="border-radius:12px" src="https://open.spotify.com/embed/playlist/2c9ceMk120EbDuvbxVTz0K?utm_source=generator&theme=0&si=e68f8b0b33754ca2" width="100%" height="152" frameBorder="0"></iframe>'
    ),
    "2c9ceMk120EbDuvbxVTz0K"
  );
  assert.equal(
    parseSpotifyPlaylistId("https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M"),
    "37i9dQZF1DXcBWIGoYBM5M"
  );
  assert.equal(
    parseSpotifyPlaylistId("spotify:playlist:37i9dQZF1DXcBWIGoYBM5M"),
    "37i9dQZF1DXcBWIGoYBM5M"
  );
  assert.equal(
    parseSpotifyPlaylistId("37i9dQZF1DXcBWIGoYBM5M"),
    "37i9dQZF1DXcBWIGoYBM5M"
  );

  assert.equal(parseSpotifyPlaylistId(""), null);
  assert.equal(parseSpotifyPlaylistId("javascript:alert(1)"), null);
  assert.equal(parseSpotifyPlaylistId("https://evil.com/playlist/2c9ceMk120EbDuvbxVTz0K"), null);
  assert.equal(parseSpotifyPlaylistId("https://open.spotify.com/track/2c9ceMk120EbDuvbxVTz0K"), null);
  assert.equal(parseSpotifyPlaylistId("short"), null);
});

test("Spotify playlists storage CRUD, corrupted JSON recovery, empty list, and random/manual/off resolution", () => {
  // Missing key seeds DEFAULT_SPOTIFY_PLAYLIST
  const emptyStorage = makeMemoryStorage();
  assert.deepEqual(loadSpotifyPlaylists(emptyStorage), [DEFAULT_SPOTIFY_PLAYLIST]);

  // Corrupted JSON falls back to DEFAULT_SPOTIFY_PLAYLIST
  const brokenStorage = makeMemoryStorage({ smm_spotify_playlists: "{bad" });
  assert.deepEqual(loadSpotifyPlaylists(brokenStorage), [DEFAULT_SPOTIFY_PLAYLIST]);

  // Valid add trims name and returns normalized entry
  const added = addSpotifyPlaylist(emptyStorage, {
    name: "  Rock Matin  ",
    input: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
  });
  assert.deepEqual(added, {
    id: "37i9dQZF1DXcBWIGoYBM5M",
    name: "Rock Matin",
    uri: "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M"
  });

  // Invalid input throws Error
  assert.throws(
    () => addSpotifyPlaylist(emptyStorage, { name: "Bad", input: "https://evil.com/playlist/1234567890" }),
    Error
  );

  // Upsert avoids duplicate IDs and updates name
  addSpotifyPlaylist(emptyStorage, {
    name: "Rock Réveil",
    input: "37i9dQZF1DXcBWIGoYBM5M"
  });
  const list = loadSpotifyPlaylists(emptyStorage);
  assert.equal(list.length, 2);
  assert.equal(list.find((p) => p.id === "37i9dQZF1DXcBWIGoYBM5M")?.name, "Rock Réveil");

  // Selection resolver
  assert.equal(resolveSpotifySelection({ playlists: list, selectedId: "off" }), null);
  assert.equal(
    resolveSpotifySelection({ playlists: list, selectedId: "37i9dQZF1DXcBWIGoYBM5M" })?.name,
    "Rock Réveil"
  );
  assert.equal(
    resolveSpotifySelection({ playlists: list, selectedId: "random", rng: () => 0.9 })?.id,
    list[list.length - 1].id
  );
  assert.equal(resolveSpotifySelection({ playlists: [], selectedId: "random" }), null);

  // Deleting all playlists persists intentional empty [] without re-seeding default
  deleteSpotifyPlaylist(emptyStorage, DEFAULT_SPOTIFY_PLAYLIST.id);
  const afterAllDeleted = deleteSpotifyPlaylist(emptyStorage, "37i9dQZF1DXcBWIGoYBM5M");
  assert.deepEqual(afterAllDeleted, []);
  assert.deepEqual(loadSpotifyPlaylists(emptyStorage), []);
});
