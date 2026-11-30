import test from "node:test";
import assert from "node:assert/strict";
import { createSpotifyPlayer } from "../src/spotify-player.js";

function createHarness({ apiLoadError = false } = {}) {
  let listener = null;
  const calls = [];
  const timers = new Map();
  let nextTimerId = 1;

  const controller = {
    loadUri(uri) {
      calls.push(["loadUri", uri]);
    },
    play() {
      calls.push(["play"]);
    },
    pause() {
      calls.push(["pause"]);
    },
    addListener(event, cb) {
      if (event === "playback_update") listener = cb;
    },
    destroy() {
      calls.push(["destroy"]);
    }
  };

  const fakeApi = {
    createController(el, options, cb) {
      calls.push(["createController", el, options]);
      cb(controller);
    }
  };

  let fallbackReveals = 0;
  let autoCollapses = 0;
  const playbackStates = [];

  const player = createSpotifyPlayer({
    containerEl: { id: "fake-host" },
    fallbackTimeoutMs: 1500,
    setTimer(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimer(id) {
      timers.delete(id);
    },
    loadApiScript() {
      return apiLoadError ? Promise.reject(new Error("offline")) : Promise.resolve(fakeApi);
    },
    onFallbackReveal() {
      fallbackReveals += 1;
    },
    onAutoCollapse() {
      autoCollapses += 1;
    },
    onPlaybackChange(playing) {
      playbackStates.push(playing);
    }
  });

  return {
    player,
    calls,
    emitPlayback(isPaused) {
      listener?.({ data: { isPaused } });
    },
    flushTimers() {
      const list = [...timers.entries()];
      timers.clear();
      for (const [, entry] of list) {
        entry.fn();
      }
    },
    getCounts() {
      return { fallbackReveals, autoCollapses, playbackStates, pendingTimers: timers.size };
    }
  };
}

test("createSpotifyPlayer preloads URI, calls controller.play() synchronously, and skips fallback when playback starts before timeout", async () => {
  const h = createHarness();
  h.player.setUri("spotify:playlist:2c9ceMk120EbDuvbxVTz0K");
  await Promise.resolve();

  assert.equal(h.player.getState().ready, true);
  const startedSync = h.player.playFromGesture();
  assert.equal(startedSync, true);
  assert.deepEqual(h.calls.at(-1), ["play"]);

  // Playback starts before 1500ms timeout
  h.emitPlayback(false);
  h.flushTimers();

  assert.equal(h.getCounts().fallbackReveals, 0);
  assert.equal(h.player.getState().playing, true);
  assert.equal(h.player.getState().fallbackVisible, false);
});

test("createSpotifyPlayer reveals fallback after 1500ms if playback stays paused and auto-collapses when playback starts", async () => {
  const h = createHarness();
  h.player.setUri("spotify:playlist:2c9ceMk120EbDuvbxVTz0K");
  await Promise.resolve();

  assert.equal(h.player.playFromGesture(), true);
  h.flushTimers();

  assert.equal(h.getCounts().fallbackReveals, 1);
  assert.equal(h.player.getState().fallbackVisible, true);

  // User taps Play inside fallback banner
  h.emitPlayback(false);
  assert.equal(h.getCounts().autoCollapses, 1);
  assert.equal(h.player.getState().fallbackVisible, false);
});

test("syncWorkoutPause pauses only when playing and resumes only if paused by workout", async () => {
  const h = createHarness();
  h.player.setUri("spotify:playlist:2c9ceMk120EbDuvbxVTz0K");
  await Promise.resolve();

  // Manual pause state: workout pause/resume must NOT start music
  h.emitPlayback(true);
  h.player.syncWorkoutPause(true);
  h.player.syncWorkoutPause(false);
  assert.equal(h.calls.filter((c) => c[0] === "pause").length, 0);
  assert.equal(h.calls.filter((c) => c[0] === "play").length, 0);

  // Active playback: workout pause pauses and workout resume resumes
  h.emitPlayback(false);
  h.player.syncWorkoutPause(true);
  assert.equal(h.calls.filter((c) => c[0] === "pause").length, 1);

  h.emitPlayback(true);
  h.player.syncWorkoutPause(false);
  assert.equal(h.calls.filter((c) => c[0] === "play").length, 1);

  // pauseIfPlaying pauses active playback and ignores paused playback
  h.emitPlayback(false);
  h.player.pauseIfPlaying();
  assert.equal(h.calls.filter((c) => c[0] === "pause").length, 2);

  h.emitPlayback(true);
  h.player.pauseIfPlaying();
  assert.equal(h.calls.filter((c) => c[0] === "pause").length, 2);
});

test("createSpotifyPlayer handles offline / failed API load silently without throwing", async () => {
  const h = createHarness({ apiLoadError: true });
  h.player.setUri("spotify:playlist:2c9ceMk120EbDuvbxVTz0K");
  await Promise.resolve();
  await Promise.resolve();

  assert.equal(h.player.getState().ready, false);
  assert.equal(h.player.playFromGesture(), false);
  assert.doesNotThrow(() => h.player.syncWorkoutPause(true));
  assert.doesNotThrow(() => h.player.pauseIfPlaying());
  assert.doesNotThrow(() => h.player.destroy());
});

test("ensureController does not spawn duplicate createController while async creation is in flight and loads latest URI on ready", async () => {
  const calls = [];
  let pendingCb = null;
  const controller = {
    loadUri(uri) {
      calls.push(["loadUri", uri]);
    },
    play() {},
    pause() {},
    addListener() {},
    destroy() {}
  };
  const asyncApi = {
    createController(el, options, cb) {
      calls.push(["createController", options.uri]);
      pendingCb = cb;
    }
  };

  const player = createSpotifyPlayer({
    containerEl: { id: "host" },
    loadApiScript: () => Promise.resolve(asyncApi)
  });

  player.setUri("spotify:playlist:1111111111");
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();

  // Second setUri arrives after .finally() while createController callback is still pending
  player.setUri("spotify:playlist:2222222222");
  await Promise.resolve();

  assert.equal(calls.filter((c) => c[0] === "createController").length, 1);
  pendingCb(controller);
  assert.deepEqual(calls.filter((c) => c[0] === "loadUri"), [["loadUri", "spotify:playlist:2222222222"]]);
});

test("defaultLoadApiScript removes failed script tag on error so subsequent offline-to-online retry succeeds", async () => {
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;
  const appendedScripts = [];
  let createControllerCount = 0;

  try {
    globalThis.window = {};
    globalThis.document = {
      head: {
        appendChild(el) {
          appendedScripts.push(el);
        }
      },
      querySelector(selector) {
        if (selector.includes("open.spotify.com/embed/iframe-api/v1")) {
          return appendedScripts.find((s) => !s.removed) || null;
        }
        return null;
      },
      createElement() {
        const el = {
          removed: false,
          remove() {
            el.removed = true;
          }
        };
        return el;
      }
    };

    const player = createSpotifyPlayer({ containerEl: { id: "host" } });

    // 1. Offline failure on first load
    player.setUri("spotify:playlist:1111111111");
    assert.equal(appendedScripts.length, 1);
    appendedScripts[0].onerror();
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(appendedScripts[0].removed, true);

    // 2. Back online: next setUri injects a fresh script and succeeds
    player.setUri("spotify:playlist:2222222222");
    assert.equal(appendedScripts.length, 2);
    globalThis.window.onSpotifyIframeApiReady({
      createController(el, opts, cb) {
        createControllerCount += 1;
        cb({ loadUri() {}, play() {}, pause() {}, addListener() {}, destroy() {} });
      }
    });
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(createControllerCount, 1);
    assert.equal(player.getState().ready, true);
  } finally {
    globalThis.window = prevWindow;
    globalThis.document = prevDocument;
  }
});
