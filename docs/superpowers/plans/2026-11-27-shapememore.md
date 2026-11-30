# ShapeMeMore Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ShapeMeMore V1, a zero-dependency vanilla HTML/CSS/JS PWA for daily 15/30/45-minute mat-only morning routines cast from phone to TV, with varied 3-phase workouts, guided FR meditations, manual step progression, favorite saving, and `ntfy.sh` morning reminder helper.

**Architecture:** Pure client-side ES modules (`src/catalog.js`, `src/engine.js`, `src/app.js`) served statically on GitHub Pages with zero build step and zero runtime dependencies. All session composition and `localStorage` persistence live in `src/engine.js` so they are unit-tested directly with `node --test`, while `index.html` + `style.css` + `src/app.js` handle the 4-view Cast-TV UI, alternating `free-exercise-db` `0.jpg`/`1.jpg` visuals, Web Audio short beeps (Spotify-friendly), and `Screen Wake Lock`.

**Tech Stack:** Vanilla HTML5, CSS3 (`color-scheme`, `light-dark()`, `clamp()`, `100dvh`, native `<dialog>`), ES Modules JS, `node --test` (built-in Node test runner), PWA (`manifest.json` + minimal `sw.js`), `ntfy.sh` cron on server.

**Spec:** `docs/superpowers/specs/2026-11-27-shapememore-design.md`

## Global Constraints

- 0 €, 0 npm runtime dependencies, 0 build step, deployable directly from repo root on GitHub Pages.
- Mat-only / bodyweight exercises only; visuals from `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<slug>/0.jpg` and `1.jpg` (public domain, The Unlicense).
- Target device: phone cast to TV (high contrast, large typography, `Screen Wake Lock` progressive enhancement).
- No streak counter, no tempo control, no spoken coaching on sport/stretching sessions (must not interrupt Spotify background playback).
- Manual progression: timer reaches `00:00`, emits a short soft beep (if audio ON), and waits for the user to click **"Suivant"**.
- `localStorage` keys: `smm_recent`, `smm_favorites`, `smm_meditations`, `smm_ntfy_topic`.

## Review Focus

1. **Corrupted `localStorage` JSON** (`smm_recent`, `smm_favorites`, `smm_meditations`) — must fall back silently to empty arrays without throwing or blocking startup.
2. **Exhausted 2-day anti-repetition pool** — when all eligible exercises were done in the last 48h, `composeSession` must still generate a complete, valid session instead of returning empty steps or looping infinitely.
3. **Reroll ("Autre proposition") on `low` energy** — passing `excludeKey` must switch session kind (e.g. stretching/mobility ↔ guided meditation) so `low` never traps the user in meditation every morning.
4. **Empty/whitespace favorite name** — `saveFavorite` must fall back to a readable default (`"<Label> • <duration> min"`) instead of saving a blank title.
5. **Unsafe custom meditation URL** — `addCustomMeditation` must reject non-`http:`/`https:` URLs (e.g. `javascript:`) so user-added links cannot inject executable URLs.

---

## File Structure

- `src/catalog.js` — Mat-only exercise dataset (`EXERCISES`, ~36 verified `free-exercise-db` slugs with FR titles, 1-line cues, `phase`, `zone`, `levels`) + default FR guided meditation catalog (`DEFAULT_MEDITATIONS`).
- `src/engine.js` — Pure session composer (`composeSession`), 2-day silent anti-repetition (`loadRecentIds`, `recordRecentIds`), favorites CRUD (`loadFavorites`, `saveFavorite`, `deleteFavorite`), custom meditation storage (`loadMeditations`, `addCustomMeditation`), and `ntfy.sh` cron helper (`buildNtfyCurl`).
- `tests/engine.test.mjs` — `node --test` suite validating session duration calibration, 3-phase structure, zone alternation, and all 5 Review Focus cases.
- `index.html` — 4-view semantic markup (`view-checkin`, `view-preview`, `view-player`, `view-done`) + native `<dialog>` modals (`ntfy-dialog`, `favorites-dialog`, `meditation-add-dialog`).
- `style.css` — Light/dark color scheme tokens (`prefers-color-scheme` + `light-dark()`), Cast-TV fluid layout (`100dvh`, `clamp()`, `aspect-ratio`), accessible `:focus-visible` outlines.
- `src/app.js` — UI controller wiring check-in, preview/reroll, alternating `0.jpg`/`1.jpg` exercise stage with broken-image text fallback, manual `"Suivant"` timer, Spotify-safe short Web Audio beeps, guided meditation player (`<audio>` or YouTube link/embed), favorites save/replay, `Screen Wake Lock`, and `ntfy.sh` test button.
- `manifest.json`, `sw.js`, `README.md` — PWA installability + GitHub Pages & server `ntfy.sh` cron instructions.

---

### Task 1: Exercise & Guided Meditation Catalog (`src/catalog.js`)

**Files:**
- Create: `src/catalog.js`
- Test: `tests/catalog.test.mjs`

**Interfaces:**
- Consumes: none
- Produces:
  - `FREE_EXERCISE_BASE_URL: string` (`"https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises"`)
  - `ENERGY_LABELS: Record<'low' | 'medium' | 'high', string>`
  - `EXERCISES: Array<{ id: string, slug: string, nameFr: string, cueFr: string, phase: 'warmup' | 'main' | 'cooldown', zone: 'legs' | 'upper' | 'core' | 'cardio' | 'mobility', levels: Array<'low' | 'medium' | 'high'>, defaultSec: number }>`
  - `DEFAULT_MEDITATIONS: Array<{ id: string, title: string, durationMin: 15 | 30 | 45, kind: 'audio' | 'youtube', url: string, source: string }>`
  - `exerciseImageUrls(slug: string): [string, string]`

- [ ] **Step 1: Write the failing catalog test (`tests/catalog.test.mjs`)**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, DEFAULT_MEDITATIONS, exerciseImageUrls } from "../src/catalog.js";

test("catalog has exercises for every phase and energy level", () => {
  for (const phase of ["warmup", "main", "cooldown"]) {
    for (const level of ["low", "medium", "high"]) {
      const matches = EXERCISES.filter((e) => e.phase === phase && e.levels.includes(level));
      assert.ok(matches.length >= 3, `Need >=3 exercises for ${phase}/${level}`);
    }
  }
});

test("exerciseImageUrls returns 0.jpg and 1.jpg from free-exercise-db", () => {
  const [a, b] = exerciseImageUrls("Air_Bike");
  assert.match(a, /^https:\/\/raw\.githubusercontent\.com\/yuhonas\/free-exercise-db\/main\/exercises\/Air_Bike\/0\.jpg$/);
  assert.match(b, /\/Air_Bike\/1\.jpg$/);
});

test("DEFAULT_MEDITATIONS covers 15, 30, and 45 min with https URLs", () => {
  for (const dur of [15, 30, 45]) {
    const found = DEFAULT_MEDITATIONS.find((m) => m.durationMin === dur);
    assert.ok(found, `Missing meditation for ${dur} min`);
    assert.match(found.url, /^https:\/\//);
  }
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/catalog.test.mjs`
Expected: FAIL with module not found (`../src/catalog.js`).

- [ ] **Step 3: Implement `src/catalog.js`**

Create `src/catalog.js` with ~36 mat-only/bodyweight exercises using verified `yuhonas/free-exercise-db` slugs (covering `warmup`, `main` across `legs`/`upper`/`core`/`cardio`/`mobility`, and `cooldown` across `low`/`medium`/`high`), FR titles + 1-line cues, `exerciseImageUrls(slug)`, and `DEFAULT_MEDITATIONS` (FR guided meditations for 15/30/45 min from MBSR/Radio France/YouTube FR).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/catalog.test.mjs`
Expected: PASS (3 tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/catalog.js tests/catalog.test.mjs
git commit -m "feat: add mat-only exercise and FR meditation catalog"
```

---

### Task 2: Session Composer & Local Persistence Engine (`src/engine.js`)

**Files:**
- Create: `src/engine.js`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Consumes: `EXERCISES`, `DEFAULT_MEDITATIONS`, `ENERGY_LABELS` from `./catalog.js`
- Produces:
  - `composeSession({ energy, durationMin, recentIds = [], excludeKey = null, meditations = DEFAULT_MEDITATIONS, rng = Math.random }): { key: string, kind: 'workout' | 'meditation', energy: string, durationMin: number, title: string, steps?: Array<ExerciseStep>, meditation?: MeditationItem }`
  - `loadRecentIds(storage, nowMs = Date.now()): string[]`
  - `recordRecentIds(storage, ids, nowMs = Date.now()): void`
  - `loadFavorites(storage): FavoriteSession[]`
  - `saveFavorite(storage, session, rawName): FavoriteSession`
  - `deleteFavorite(storage, id): void`
  - `loadMeditations(storage): MeditationItem[]`
  - `addCustomMeditation(storage, { title, durationMin, kind, url }): MeditationItem`
  - `buildNtfyCurl(topic, appUrl): string`

- [ ] **Step 1: Write the failing engine test (`tests/engine.test.mjs`)**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "../src/catalog.js";
import {
  composeSession,
  loadRecentIds,
  recordRecentIds,
  loadFavorites,
  saveFavorite,
  deleteFavorite,
  loadMeditations,
  addCustomMeditation,
  buildNtfyCurl
} from "../src/engine.js";

function makeMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test("composeSession builds 3-phase workout matching target duration for medium/high", () => {
  for (const energy of ["medium", "high"]) {
    for (const durationMin of [15, 30, 45]) {
      const s = composeSession({ energy, durationMin, rng: () => 0.1 });
      assert.equal(s.kind, "workout");
      assert.equal(s.steps[0].phase, "warmup");
      assert.equal(s.steps.at(-1).phase, "cooldown");
      const totalWithTransitions = s.steps.reduce((acc, st) => acc + st.duration + 15, 0);
      assert.ok(Math.abs(totalWithTransitions - durationMin * 60) <= 90);
    }
  }
});

test("Review Focus #1: corrupted localStorage JSON falls back safely", () => {
  const storage = makeMemoryStorage({
    smm_recent: "{bad json",
    smm_favorites: "not-array",
    smm_meditations: "123"
  });
  assert.deepEqual(loadRecentIds(storage), []);
  assert.deepEqual(loadFavorites(storage), []);
  assert.ok(loadMeditations(storage).length >= 3);
});

test("Review Focus #2: exhausted 2-day recentIds still produces full workout", () => {
  const allIds = EXERCISES.map((e) => e.id);
  const s = composeSession({ energy: "medium", durationMin: 15, recentIds: allIds, rng: () => 0.2 });
  assert.equal(s.kind, "workout");
  assert.ok(s.steps.length >= 6);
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
  assert.throws(() => addCustomMeditation(storage, { title: "Bad", durationMin: 15, kind: "audio", url: "javascript:alert(1)" }));
  const added = addCustomMeditation(storage, { title: "Calme", durationMin: 15, kind: "youtube", url: "https://youtu.be/example" });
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/engine.test.mjs`
Expected: FAIL with module not found (`../src/engine.js`).

- [ ] **Step 3: Implement `src/engine.js`**

Implement all exported functions in `src/engine.js`:
- `composeSession`: allocates 20% warmup, 60% main (alternating `zone` so consecutive steps avoid same muscle group), 20% cooldown, counting 15s transition buffer per step. Prioritizes exercises not in `recentIds`, falls back to full eligible pool if exhausted. On `energy === "low"`, chooses between a soft mat mobility/stretch workout (`kind: "workout"`) and a guided meditation (`kind: "meditation"`), flipping `kind` when `excludeKey` matches the current kind.
- `safeParse(storage, key, fallback)` helper for resilient JSON parsing.
- `loadRecentIds` / `recordRecentIds` with 48h TTL (`2 * 86400000`).
- `loadFavorites` / `saveFavorite` / `deleteFavorite` using `smm_favorites`.
- `loadMeditations` / `addCustomMeditation` validating `new URL(url)` protocol is `http:` or `https:`.
- `buildNtfyCurl(topic, appUrl)` returning a copy-ready `curl` command with `Click` header.

- [ ] **Step 4: Run all tests to verify they pass**

Run: `node --test tests/catalog.test.mjs tests/engine.test.mjs`
Expected: PASS (all tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/engine.js tests/engine.test.mjs
git commit -m "feat: add 3-phase session composer, anti-repetition, and favorites engine"
```

---

### Task 3: Cast-TV 4-View UI, Exercise Visual Loop & Guided Meditation Player (`index.html`, `style.css`, `src/app.js`)

**Files:**
- Create: `index.html`
- Create: `style.css`
- Create: `src/app.js`

**Interfaces:**
- Consumes: `ENERGY_LABELS`, `exerciseImageUrls` from `./catalog.js`; all persistence & composer exports from `./engine.js`
- Produces: Complete interactive 4-view Cast-TV web app (`view-checkin`, `view-preview`, `view-player`, `view-done`) + native `<dialog>` modals (`favorites-dialog`, `ntfy-dialog`, `meditation-add-dialog`).

- [ ] **Step 1: Create `index.html`**

Create semantic HTML5 (`<html lang="fr">`, `<meta name="color-scheme" content="light dark">`, `<link rel="manifest" href="manifest.json">`) with:
- Topbar: brand + `Mes favoris` button + `Audio bips : ON/OFF` toggle + `Rappel ntfy.sh` button.
- `view-checkin`: `État du matin` (3 cards) + `Temps disponible` (`15`, `30`, `45` min) + `Proposer une séance` button.
- `view-preview`: session title/badge, short list of steps (or meditation title + source), `Démarrer` + `Autre proposition` + `Retour` buttons.
- `view-player`: progress bar, `visual-stage` (`<img>` for alternating `0.jpg`/`1.jpg` with graceful text fallback on `onerror`, or guided meditation audio/YouTube panel), step title + FR cue, large tabular timer, `Suivant` button (highlighted when timer hits `00:00`), `Pause`, `Quitter`.
- `view-done`: completion message (no streak), favorite name `<input>` + `Enregistrer en favori` button + `Retour à l'accueil`.
- Native `<dialog>` elements for `favorites-dialog` (launch/delete saved sessions), `ntfy-dialog` (topic input, server cron `curl` snippet, live test button), and `meditation-add-dialog` (add custom FR meditation URL).

- [ ] **Step 2: Create `style.css`**

Follow `modern-web-guidance` (`dark-mode`, `accessibility`, `responsive-design`):
- `color-scheme: light dark` on `:root` with `@media (prefers-color-scheme: dark)` fallback + `@supports (color: light-dark(white, black))` enhancement.
- `min-height: 100dvh`, fluid `clamp()` typography (max ≤ 2.5× min), `aspect-ratio: 4 / 3` on `.visual-stage` to prevent CLS.
- High-contrast Cast-TV layout, `min-block-size: 52px` buttons, `outline: 4px solid var(--focus); outline-offset: 4px` on `:focus-visible`.
- Visual highlight pulse on `#btn-next` when `.step-ready` is active (timer reached `00:00`).

- [ ] **Step 3: Implement `src/app.js`**

Wire ES module controller:
- Check-in → `composeSession` → Preview (with `Autre proposition` passing `excludeKey`).
- Player (workout mode): alternates `0.jpg` and `1.jpg` every 1400ms (paused when session paused or `prefers-reduced-motion: reduce`), ticks down to `00:00`, plays a single short soft Web Audio beep (520Hz, 0.18s — never hijacks Spotify audio session), adds `.step-ready` to `#btn-next`, and **waits for user click on `Suivant`** to advance. Records completed exercise IDs via `recordRecentIds` on finish.
- Player (meditation mode): renders `<audio controls>` for `kind === 'audio'` or YouTube embed/direct button for `kind === 'youtube'`, plus `Terminer la séance`.
- `Screen Wake Lock` requested on player start, released on quit/finish.
- Done screen: `Enregistrer en favori` calls `saveFavorite`, updates badge count on `Mes favoris`.
- Dialogs: `favorites-dialog` (replay or delete), `ntfy-dialog` (persists `smm_ntfy_topic`, live POST test to `ntfy.sh`), `meditation-add-dialog` (calls `addCustomMeditation` with error feedback).

- [ ] **Step 4: Verify syntax and run all unit tests**

Run: `node --check src/app.js && node --test tests/catalog.test.mjs tests/engine.test.mjs`
Expected: exit code 0, all tests passing.

- [ ] **Step 5: Commit**

```bash
git add index.html style.css src/app.js
git commit -m "feat: add 4-view Cast-TV UI, visual loop, manual next, and dialogs"
```

---

### Task 4: PWA Manifest, Minimal Service Worker & Deployment Docs (`manifest.json`, `sw.js`, `README.md`)

**Files:**
- Create: `manifest.json`
- Create: `sw.js`
- Create: `README.md`

**Interfaces:**
- Consumes: `index.html`, `style.css`, `src/app.js`, `src/catalog.js`, `src/engine.js`
- Produces: Installable PWA configuration + GitHub Pages & server `ntfy.sh` cron documentation.

- [ ] **Step 1: Create `manifest.json` and `sw.js`**

- `manifest.json`: `name: "ShapeMeMore"`, `short_name: "ShapeMeMore"`, `display: "standalone"`, `start_url: "./"`, `background_color: "#0e1116"`, `theme_color: "#0f766e"`, inline SVG data-URI icon or small `icon.svg`.
- `sw.js`: minimal cache-first for static app shell (`index.html`, `style.css`, `src/app.js`, `src/catalog.js`, `src/engine.js`), network-first for external `free-exercise-db` images. Register `sw.js` in `src/app.js` when `'serviceWorker' in navigator`.

- [ ] **Step 2: Create `README.md`**

Document:
1. Local run (`python3 -m http.server 8080` + `node --test`).
2. GitHub Pages 1-click deploy (`Settings → Pages → main / root`).
3. Server `crontab -e` example (e.g. `0 7 * * * curl -d "Ton rituel matinal est prêt" -H "Click: https://waspische.github.io/ShapeMeMore/" https://ntfy.sh/<ton-topic>`).

- [ ] **Step 3: Validate JSON, JS syntax, and full test suite**

Run: `node -e 'JSON.parse(require("fs").readFileSync("manifest.json","utf8"))' && node --check sw.js src/app.js && node --test tests/catalog.test.mjs tests/engine.test.mjs`
Expected: exit code 0, all tests passing.

- [ ] **Step 4: Commit**

```bash
git add manifest.json sw.js README.md src/app.js
git commit -m "feat: add PWA manifest, service worker, and VPS cron docs"
```
