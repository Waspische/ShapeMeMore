# Spotify Playlists Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a user-managed Spotify playlist selector (independent of workout energy, defaulting to random) with synchronous workout start, off-screen `80px` IFrame API playback, and an Android autoplay-block fallback banner.

**Architecture:** Pure playlist parsing, `localStorage` CRUD, and random/manual selection live in `src/engine.js`. Spotify IFrame API lifecycle, synchronous `play()` from user gesture, `1500 ms` fallback reveal/auto-collapse, and workout pause sync are isolated in `src/spotify-player.js`. `index.html`, `style.css`, `src/app.js`, and `sw.js` wire the Portal picker, management dialog, topbar toggle, and persistent off-screen dock.

**Tech Stack:** Vanilla HTML5, CSS3, ES Modules, Spotify IFrame API (`https://open.spotify.com/embed/iframe-api/v1`), Node `node:test`, Service Worker (`sw.js`).

**Spec:** [2026-11-30-spotify-playlists-design.md](file:///Users/20011034/dev/ShapeMeMore/docs/superpowers/specs/2026-11-30-spotify-playlists-design.md)

## Global Constraints

- Vanilla HTML5 / CSS3 / ES Modules (`0` build, `0` npm runtime dependencies).
- `localStorage` only (`smm_spotify_playlists`, `smm_prefs`), no backend, no Spotify OAuth.
- Never hide the Spotify iframe with `0px`, `hidden`, or `display: none`; use fixed `height: 80px` off-screen CSS `transform` + `inert` outside `<main>`.
- Call `EmbedController.play()` synchronously inside the user click handler (never inside `setTimeout` or after `await`).
- Cache-bust query string `?v=14` matched across `index.html` and `sw.js` (`shapememore-v14`).
- All existing tests (`node --test tests/*.test.mjs`) must remain green.

## Review Focus

1. Corrupted `smm_spotify_playlists` JSON or user deleting all playlists falls back safely, and an empty list resolves to `null` so workouts start cleanly without errors or fallback banner (Task 1).
2. Malformed or untrusted inputs (`javascript:`, non-Spotify host, invalid ID length/chars) are rejected while valid Spotify URLs (including `/intl-fr/` and `/embed/`), raw `<iframe>` snippets, `spotify:playlist:<id>` URIs, and bare IDs are normalized (Task 1).
3. Cross-origin autoplay blocked on Chrome Android calls `controller.play()` synchronously on click, reveals the `80px` fallback dock via `onFallbackReveal()` if no active playback (`isPaused === false`) arrives within `1500 ms`, and auto-collapses via `onAutoCollapse()` once playback starts (Task 2).
4. Manual Spotify pause vs workout pause: `syncWorkoutPause(true)` pauses only if playing and sets `pausedByWorkout`; `syncWorkoutPause(false)` resumes only when `pausedByWorkout` is true (never resumes if paused manually or in `🔇 Sans` mode) (Task 2).
5. Offline / failed Spotify IFrame API script degrades silently with zero uncaught errors, and launching a meditation never starts Spotify and pauses it if playing (Tasks 2 & 3).

---

### Task 1: Pure Spotify playlist parser, storage CRUD & selection resolver

**Files:**
- Cleanup before edit: restore premature changes in `index.html`, `src/engine.js`, `style.css`
- Modify: `src/engine.js`
- Test: `tests/engine.test.mjs`

**Interfaces:**
- Consumes: `KEYS`, `safeParseArray` (internal helpers in `src/engine.js`)
- Produces in `src/engine.js`:
  - `DEFAULT_SPOTIFY_PLAYLIST`: `{ id: "2c9ceMk120EbDuvbxVTz0K", name: "Ma playlist matin", uri: "spotify:playlist:2c9ceMk120EbDuvbxVTz0K" }`
  - `parseSpotifyPlaylistId(rawInput: string): string | null`
  - `loadSpotifyPlaylists(storage): Array<{ id: string, name: string, uri: string }>`
  - `addSpotifyPlaylist(storage, { name, input }): { id: string, name: string, uri: string }`
  - `deleteSpotifyPlaylist(storage, id: string): Array<{ id: string, name: string, uri: string }>`
  - `resolveSpotifySelection({ playlists, selectedId, rng }): { id: string, name: string, uri: string } | null`

- [ ] **Step 0: Restore premature working-tree edits so implementation starts from clean `HEAD`**

Run: `git checkout -- index.html src/engine.js style.css`
Expected: `git status -s` shows clean working tree.

- [ ] **Step 1: Write the failing tests in `tests/engine.test.mjs`**

Add imports for `DEFAULT_SPOTIFY_PLAYLIST`, `parseSpotifyPlaylistId`, `loadSpotifyPlaylists`, `addSpotifyPlaylist`, `deleteSpotifyPlaylist`, `resolveSpotifySelection` and two tests covering:
- `test("parseSpotifyPlaylistId accepts URLs, locale URLs, embed iframes, URIs, and bare IDs, and rejects untrusted input", ...)` asserting:
  - standard URL `https://open.spotify.com/playlist/2c9ceMk120EbDuvbxVTz0K?si=abc` -> `"2c9ceMk120EbDuvbxVTz0K"`
  - locale URL `https://open.spotify.com/intl-fr/playlist/37i9dQZF1DXcBWIGoYBM5M` -> `"37i9dQZF1DXcBWIGoYBM5M"`
  - embed URL & full `<iframe ... src="https://open.spotify.com/embed/playlist/2c9ceMk120EbDuvbxVTz0K?utm_source=generator&theme=0&si=e68f8b0b33754ca2" ...></iframe>` -> `"2c9ceMk120EbDuvbxVTz0K"`
  - URI `spotify:playlist:37i9dQZF1DXcBWIGoYBM5M` and bare ID `"37i9dQZF1DXcBWIGoYBM5M"` -> `"37i9dQZF1DXcBWIGoYBM5M"`
  - rejects `""`, `"javascript:alert(1)"`, `"https://evil.com/playlist/2c9ceMk120EbDuvbxVTz0K"`, `"https://open.spotify.com/track/2c9ceMk120EbDuvbxVTz0K"`, and `"short"` -> `null`.
- `test("Spotify playlists storage CRUD, corrupted JSON recovery, empty list, and random/manual/off resolution", ...)` asserting:
  - missing key seeds `[DEFAULT_SPOTIFY_PLAYLIST]`
  - corrupted JSON (`"{bad"`) falls back to `[DEFAULT_SPOTIFY_PLAYLIST]`
  - `addSpotifyPlaylist(storage, { name: "  Rock Matin  ", input: "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M" })` returns `{ id: "37i9dQZF1DXcBWIGoYBM5M", name: "Rock Matin", uri: "spotify:playlist:37i9dQZF1DXcBWIGoYBM5M" }`, rejects invalid input with `Error`, and avoids duplicate IDs (updates name or throws clearly — pick updating in place and moving to front or preserving order)
  - `deleteSpotifyPlaylist(storage, id)` removes entry and persists empty `[]` without re-seeding default when user intentionally deletes all
  - `resolveSpotifySelection({ playlists, selectedId: "off" })` -> `null`; `selectedId: "37i9dQZF1DXcBWIGoYBM5M"` -> matching item; `selectedId: "random"` with `rng: () => 0.9` -> last item; `playlists: []` -> `null`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/engine.test.mjs`
Expected: FAIL with syntax/import error for missing Spotify exports.

- [ ] **Step 3: Implement Spotify playlist helpers in `src/engine.js`**

Add `KEYS.spotifyPlaylists = "smm_spotify_playlists"`, `DEFAULT_SPOTIFY_PLAYLIST`, `parseSpotifyPlaylistId(rawInput)`, `loadSpotifyPlaylists(storage)`, `addSpotifyPlaylist(storage, { name, input })`, `deleteSpotifyPlaylist(storage, id)`, and `resolveSpotifySelection({ playlists, selectedId = "random", rng = Math.random } = {})`:
- `parseSpotifyPlaylistId` strictly validates `^[a-zA-Z0-9]{10,40}$` and `https:` + `open.spotify.com` with `/playlist/<id>` path.
- `loadSpotifyPlaylists` returns `[DEFAULT_SPOTIFY_PLAYLIST]` only when the storage key is missing or contains invalid/corrupted non-array JSON; if storage holds `"[]"`, returns `[]`.
- `addSpotifyPlaylist` trims `name` (defaults to `"Ma playlist Spotify"` if blank), validates `input` via `parseSpotifyPlaylistId` (throws French `Error` if `null`), upserts by `id`, persists, and returns the saved item.

- [ ] **Step 4: Run test suite to verify it passes**

Run: `node --test tests/*.test.mjs`
Expected: PASS (25/25).

- [ ] **Step 5: Commit**

```bash
git add src/engine.js tests/engine.test.mjs
git commit -m "feat(engine): add Spotify playlist parser, storage CRUD, and selection resolver"
```

---

### Task 2: Spotify IFrame API controller module (`src/spotify-player.js`)

**Files:**
- Create: `src/spotify-player.js`
- Test: `tests/spotify-player.test.mjs`

**Interfaces:**
- Consumes: standard `spotify:playlist:<id>` URI strings, DOM container element
- Produces in `src/spotify-player.js`:
  - `createSpotifyPlayer({ containerEl, onFallbackReveal, onAutoCollapse, onPlaybackChange, loadApiScript, setTimer, clearTimer, fallbackTimeoutMs = 1500 })`
  - Returned object methods:
    - `setUri(uri: string | null): void`
    - `playFromGesture(): boolean` (returns `true` if `controller.play()` was invoked synchronously, `false` if unavailable/no URI)
    - `syncWorkoutPause(paused: boolean): void`
    - `pauseIfPlaying(): void`
    - `getState(): { uri: string | null, ready: boolean, playing: boolean, fallbackVisible: boolean }`
    - `destroy(): void`

- [ ] **Step 1: Write the failing tests in `tests/spotify-player.test.mjs`**

Test with fake `IFrameAPI` (`createController`, `loadUri`, `play`, `pause`, `addListener`, `destroy`) and fake timers:
- `test("createSpotifyPlayer preloads URI, calls controller.play() synchronously, and skips fallback when playback starts before timeout", ...)`: verify `play()` is called before returning from `playFromGesture()`, emit `playback_update` `{ data: { isPaused: false } }` before `1500 ms`, assert `onFallbackReveal` is NOT called.
- `test("createSpotifyPlayer reveals fallback after 1500ms if playback stays paused and auto-collapses when playback starts", ...)`: call `playFromGesture()`, advance fake timer `1500 ms`, assert `onFallbackReveal` called once and `getState().fallbackVisible === true`; then emit `playback_update` `{ data: { isPaused: false } }`, assert `onAutoCollapse` called once and `fallbackVisible === false`.
- `test("syncWorkoutPause pauses only when playing and resumes only if paused by workout", ...)`: test manual pause (`isPaused: true`) followed by `syncWorkoutPause(true)` then `syncWorkoutPause(false)` -> does NOT call `play()`; test active playback followed by `syncWorkoutPause(true)` -> calls `pause()`, then `syncWorkoutPause(false)` -> calls `play()`; test `pauseIfPlaying()` pauses active playback and leaves paused playback untouched.
- `test("createSpotifyPlayer handles offline / failed API load silently without throwing", ...)`: reject `loadApiScript()`, call `setUri(...)`, `playFromGesture()`, `syncWorkoutPause(true)`, `pauseIfPlaying()` -> 0 throws, returns `false` on `playFromGesture()`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/spotify-player.test.mjs`
Expected: FAIL because `src/spotify-player.js` does not exist.

- [ ] **Step 3: Implement `createSpotifyPlayer` in `src/spotify-player.js`**

- Default `loadApiScript()` caches a module-level promise that attaches `window.onSpotifyIframeApiReady`, injects `<script src="https://open.spotify.com/embed/iframe-api/v1" async>`, and resolves `window.SpotifyIframeApi` (or `null` on error without rejecting uncaught).
- `setUri(uri)`: clears active fallback timer; if `uri` is falsy, pauses if playing and clears `currentUri`; if controller already exists and `uri` differs, calls `controller.loadUri(uri)`; otherwise creates controller once API resolves with `{ uri, width: "100%", height: "80" }`.
- `playFromGesture()`: if `!currentUri` or `!controller`, returns `false`; otherwise calls `controller.play()` **synchronously** inside the call stack (never after `await`), starts the `fallbackTimeoutMs` (`1500`) timer if not already `playing`, and returns `true`.
- `playback_update` listener: updates `playing = !e?.data?.isPaused`; when `playing` becomes `true`, clears fallback timer and if `fallbackVisible`, sets `fallbackVisible = false` and invokes `onAutoCollapse?.()`.

- [ ] **Step 4: Run test suite to verify it passes**

Run: `node --test tests/*.test.mjs`
Expected: PASS (all existing + Task 1 + Task 2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/spotify-player.js tests/spotify-player.test.mjs
git commit -m "feat(audio): add Spotify IFrame API player controller with Android fallback"
```

---

### Task 3: Portail selector, playlist dialog, persistent `80px` off-screen dock, app wiring & SW v14

**Files:**
- Modify: `index.html`
- Modify: `style.css`
- Modify: `src/app.js`
- Modify: `sw.js`

**Interfaces:**
- Consumes from `src/engine.js`: `loadSpotifyPlaylists`, `addSpotifyPlaylist`, `deleteSpotifyPlaylist`, `resolveSpotifySelection`
- Consumes from `src/spotify-player.js`: `createSpotifyPlayer`

- [ ] **Step 1: Update `index.html`, `style.css`, `src/app.js`, and `sw.js`**

- `index.html`:
  - Bump `style.css?v=14` and `src/app.js?v=14`.
  - In `<nav class="topbar-actions">`, add `<button type="button" id="btn-spotify-toggle" class="hud-pill spotify-pill" aria-expanded="false" aria-controls="spotify-dock" title="Lecteur Spotify">🎵 Spotify</button>` before `#btn-options-open`.
  - In `.portal-controls-col` after the `Focus du jour` group, add `<div class="picker-group" role="group" aria-labelledby="label-spotify">` with `<h2 id="label-spotify" class="section-eyebrow">4. Playlist Spotify</h2>`, `<div id="spotify-chips" class="spotify-chips"></div>`, and `<p id="spotify-active-note" class="hint spotify-active-note"></p>`.
  - Inside `#options-dialog .options-menu-list`, add `<button type="button" id="btn-options-spotify" class="hud-pill options-item">🎵 Mes playlists Spotify</button>`.
  - Add `<dialog id="spotify-dialog" closedby="any" aria-labelledby="spotify-dialog-title">` containing `#spotify-add-form` (`#spotify-name-input`, `#spotify-url-input`, `#spotify-add-error`), `#spotify-playlists-list`, `#spotify-playlists-empty`, login tip (`Connecte-toi à Spotify dans ce navigateur pour écouter les morceaux en entier.`), and `#btn-spotify-dialog-close`.
  - Directly after `</main>` (outside all `.view-section`), add `<aside id="spotify-dock" class="spotify-dock" aria-label="Lecteur Spotify" inert>` with header (`🎵 Spotify` + `#btn-spotify-close`) and `<div id="spotify-embed-host" class="spotify-embed-host"></div>` (`height: 80px`).
- `style.css`:
  - Style `.spotify-chips`, `.spotify-chip` (matching `.focus-chip` pills + `[aria-pressed="true"]`), `.spotify-active-note`, `.spotify-pill.is-on` (green indicator dot `#1db954`).
  - Style `.spotify-dock`: `position: fixed; right: 16px; bottom: 16px; z-index: 60; width: min(420px, calc(100vw - 24px));` with `transform: translateY(calc(100% + 32px)); opacity: 0; pointer-events: none; visibility: visible;` when closed, and `.spotify-dock.is-open { transform: translateY(0); opacity: 1; pointer-events: auto; }`, `body.cinema-dim .spotify-dock.is-open { opacity: 1; }`, `.spotify-embed-host { height: 80px; min-height: 80px; border-radius: 12px; overflow: hidden; }`, `prefers-reduced-motion: reduce`, and mobile full-width bottom bar `@media (max-width: 540px)`. Never apply `display: none` or `0px`.
- `src/app.js`:
  - Persist `spotifyMode` (`"random" | "off" | <playlistId>`, default `"random"`) inside `smm_prefs`.
  - Initialize `spotifyPlayer = createSpotifyPlayer({ containerEl: document.getElementById("spotify-embed-host"), onFallbackReveal: () => setSpotifyDockOpen(true, { reason: "fallback" }), onAutoCollapse: () => { if (state.spotifyOpenedByFallback) setSpotifyDockOpen(false); }, onPlaybackChange: updateSpotifyPillUI })`.
  - Implement `refreshSpotifyState({ rerollRandom = false } = {})`: loads playlists, resolves selection via `resolveSpotifySelection`, renders chips (`🎲 Aléatoire`, each playlist, `🔇 Sans`, `+ Gérer`), updates `#spotify-active-note` (e.g. `Sélection aléatoire : Ma playlist matin` or `Lecture désactivée`), and preloads `spotifyPlayer.setUri(resolved?.uri || null)`.
  - In `launchWithWarp(session)`:
    - If `session.kind === "meditation"`, call `spotifyPlayer.pauseIfPlaying()` synchronously.
    - Else if `state.activeSpotifyPlaylist`, call `spotifyPlayer.playFromGesture()` **synchronously** before `setTimeout(..., 420)`.
  - In `togglePause()`: call `spotifyPlayer.syncWorkoutPause(state.paused)`.
  - Wire `#btn-spotify-toggle`, `#btn-spotify-close`, `Escape` key (closes dock when open and no `<dialog>` open), `#btn-options-spotify`, `#spotify-dialog` form submit + delete buttons.
- `sw.js`:
  - Set `CACHE_NAME = "shapememore-v14"`, add `"./src/spotify-player.js"`, bump `"./style.css?v=14"` and `"./src/app.js?v=14"`.

- [ ] **Step 2: Run full Node test suite**

Run: `node --test tests/*.test.mjs`
Expected: PASS (all tests green).

- [ ] **Step 3: Commit**

```bash
git add index.html style.css src/app.js sw.js
git commit -m "feat(ui): wire Spotify playlist selector, dialog, and off-screen 80px dock"
```

---

### Task 4: End-to-End Browser Verification (Desktop & Mobile/Tablet)

**Files:**
- None (verification only)

- [ ] **Step 1: Start temporary local static server**

Run daemon: `python3 -m http.server 8765`

- [ ] **Step 2: Verify flows in real browser via Chrome DevTools MCP (`1440x900` and `390x844`)**

Check:
1. Portal renders `4. Playlist Spotify` with `🎲 Aléatoire` active by default, `Ma playlist matin`, `🔇 Sans`, and `+ Gérer`, plus `🎵 Spotify` in topbar (`0` overlap).
2. Open `+ Gérer` -> submit invalid URL `"https://evil.com/playlist/1234567890"` -> error message shown, list unchanged; submit valid URL `"https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"` with name `"Test Mix"` -> added to Portal chips and persists after reload; delete `"Test Mix"` cleanly.
3. Click `C'EST PARTI !` on a workout -> `#spotify-dock` remains mounted outside `<main>` with computed `display !== "none"`, `#spotify-embed-host` `offsetHeight === 80` (never `0px`), and fallback reveal/auto-toggle works cleanly via topbar `🎵 Spotify` and `Escape`.
4. Launch a `Nuit courte / HS` meditation -> Spotify does not play and `pauseIfPlaying` path holds.
5. Check console logs: `0` uncaught app errors or 404s on local assets.

- [ ] **Step 3: Stop temporary local server**

Kill the `http.server 8765` background task.
