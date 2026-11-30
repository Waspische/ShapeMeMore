import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EXERCISES, WORKOUT_THEMES, DEFAULT_MEDITATIONS, exerciseGifUrl } from "../src/catalog.js";

test("catalog has exercises for every phase and energy level", () => {
  for (const phase of ["warmup", "main", "cooldown"]) {
    for (const level of ["low", "medium", "high"]) {
      const matches = EXERCISES.filter((e) => e.phase === phase && e.levels.includes(level));
      assert.ok(matches.length >= 3, `Need >=3 exercises for ${phase}/${level}`);
    }
  }
});

test("every exercise has gifFile, posture, postureFr, breathFr, and voiceCueFr", () => {
  for (const ex of EXERCISES) {
    assert.ok(ex.posture === "standing" || ex.posture === "floor", `Invalid posture on ${ex.id}`);
    assert.match(ex.gifFile, /\.gif$/, `Invalid gifFile on ${ex.id}`);
    assert.ok(ex.postureFr?.length > 10, `Missing postureFr on ${ex.id}`);
    assert.ok(ex.breathFr?.length > 10, `Missing breathFr on ${ex.id}`);
    assert.ok(ex.voiceCueFr?.length > 10, `Missing voiceCueFr on ${ex.id}`);
  }
});

test("WORKOUT_THEMES defines at least 2 themes per energy level", () => {
  for (const level of ["low", "medium", "high"]) {
    assert.ok(Array.isArray(WORKOUT_THEMES[level]) && WORKOUT_THEMES[level].length >= 2);
  }
});

test("exerciseGifUrl builds jsDelivr ExerciseGymGifsDB URL", () => {
  const url = exerciseGifUrl("abs/dead-bug.gif");
  assert.equal(url, "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/abs/dead-bug.gif");
});

test("DEFAULT_MEDITATIONS covers 15, 30, and 45 min with direct https MP3 audio", () => {
  for (const dur of [15, 30, 45]) {
    const matches = DEFAULT_MEDITATIONS.filter((m) => m.durationMin === dur);
    assert.ok(matches.length >= 2, `Need >=2 meditations for ${dur} min`);
  }
  for (const med of DEFAULT_MEDITATIONS) {
    assert.equal(med.kind, "audio", `Expected direct audio kind on ${med.id}`);
    assert.match(med.url, /^https:\/\/.+\.mp3$/i, `Expected direct https .mp3 URL on ${med.id}`);
  }
});

test("every exercise and system prompt has a valid Denise neural MP3 clip", () => {
  const voiceDir = path.resolve(import.meta.dirname, "../assets/voice/denise");
  const required = [
    "sys-rest-round",
    "sys-rest-block",
    "sys-halfway",
    "sys-done",
    "sys-finisher-done",
    "sys-ready"
  ];
  for (const ex of EXERCISES) {
    required.push(`cue-${ex.id}`, `breath-${ex.id}`);
  }
  for (const id of required) {
    const filePath = path.join(voiceDir, `${id}.mp3`);
    assert.ok(fs.existsSync(filePath), `Missing MP3 clip ${id}.mp3`);
    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 1000, `MP3 clip ${id}.mp3 is unexpectedly small (${stat.size} bytes)`);
  }
});
