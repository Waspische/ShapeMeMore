let sharedApiPromise = null;

function defaultLoadApiScript() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  if (window.__smmSpotifyIframeApi) {
    return Promise.resolve(window.__smmSpotifyIframeApi);
  }
  if (sharedApiPromise) {
    return sharedApiPromise;
  }

  sharedApiPromise = new Promise((resolve) => {
    const prevReady = window.onSpotifyIframeApiReady;
    const onReady = (IFrameAPI) => {
      window.__smmSpotifyIframeApi = IFrameAPI;
      try {
        prevReady?.(IFrameAPI);
      } catch {
        // Ignore external listener errors
      }
      resolve(IFrameAPI);
    };
    window.onSpotifyIframeApiReady = onReady;

    const existing = document.querySelector('script[src^="https://open.spotify.com/embed/iframe-api/v1"]');
    if (existing) {
      return;
    }

    const script = document.createElement("script");
    script.src = "https://open.spotify.com/embed/iframe-api/v1";
    script.async = true;
    script.onerror = () => {
      script.remove?.();
      if (window.onSpotifyIframeApiReady === onReady) {
        window.onSpotifyIframeApiReady = prevReady;
      }
      sharedApiPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return sharedApiPromise;
}

/**
 * Pilote Spotify IFrame API avec lancement synchrone sur geste utilisateur,
 * repli hors-écran 80px et filet automatique si le navigateur bloque l'autoplay.
 */
export function createSpotifyPlayer({
  containerEl,
  onFallbackReveal = null,
  onAutoCollapse = null,
  onPlaybackChange = null,
  loadApiScript = defaultLoadApiScript,
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  fallbackTimeoutMs = 1500
} = {}) {
  let currentUri = null;
  let controller = null;
  let creatingController = false;
  let initPromise = null;
  let playing = false;
  let fallbackVisible = false;
  let pausedByWorkout = false;
  let fallbackTimer = null;
  let destroyed = false;

  function clearFallbackTimer() {
    if (fallbackTimer !== null) {
      clearTimer(fallbackTimer);
      fallbackTimer = null;
    }
  }

  function handlePlaybackUpdate(event) {
    if (destroyed) return;
    const nextPlaying = event?.data?.isPaused === false;
    if (nextPlaying !== playing) {
      playing = nextPlaying;
      onPlaybackChange?.(playing);
    }
    if (playing) {
      clearFallbackTimer();
      pausedByWorkout = false;
      if (fallbackVisible) {
        fallbackVisible = false;
        onAutoCollapse?.();
      }
    }
  }

  function ensureController() {
    if (destroyed || controller || creatingController || initPromise || !containerEl || !currentUri) {
      return;
    }
    try {
      initPromise = Promise.resolve(loadApiScript())
        .then((api) => {
          if (destroyed || !api || !currentUri || !containerEl || controller || creatingController) return;
          const requestedUri = currentUri;
          creatingController = true;
          try {
            api.createController(
              containerEl,
              { uri: requestedUri, width: "100%", height: "80" },
              (ctrl) => {
                creatingController = false;
                if (destroyed || !ctrl) {
                  try {
                    ctrl?.destroy?.();
                  } catch {
                    // Ignore
                  }
                  return;
                }
                controller = ctrl;
                ctrl.addListener?.("playback_update", handlePlaybackUpdate);
                if (currentUri && currentUri !== requestedUri) {
                  try {
                    ctrl.loadUri(currentUri);
                  } catch {
                    // Ignore
                  }
                } else if (!currentUri) {
                  try {
                    ctrl.pause();
                  } catch {
                    // Ignore
                  }
                }
              }
            );
          } catch {
            creatingController = false;
          }
        })
        .catch(() => null)
        .finally(() => {
          initPromise = null;
        });
    } catch {
      initPromise = null;
    }
  }

  return {
    setUri(uri) {
      if (destroyed) return;
      clearFallbackTimer();
      pausedByWorkout = false;

      if (!uri) {
        if (controller && playing) {
          try {
            controller.pause();
          } catch {
            // Ignore
          }
        }
        currentUri = null;
        return;
      }

      if (uri === currentUri && controller) {
        return;
      }

      currentUri = uri;
      if (controller) {
        try {
          controller.loadUri(uri);
        } catch {
          // Ignore
        }
        return;
      }

      ensureController();
    },

    playFromGesture() {
      if (destroyed || !currentUri || !controller) {
        return false;
      }
      try {
        // Appel strictement synchrone dans le stack du clic utilisateur
        controller.play();
      } catch {
        return false;
      }

      if (!playing) {
        clearFallbackTimer();
        fallbackTimer = setTimer(() => {
          fallbackTimer = null;
          if (!destroyed && !playing) {
            fallbackVisible = true;
            onFallbackReveal?.();
          }
        }, fallbackTimeoutMs);
      }
      return true;
    },

    syncWorkoutPause(paused) {
      if (destroyed || !controller || !currentUri) return;
      if (paused) {
        if (playing) {
          pausedByWorkout = true;
          try {
            controller.pause();
          } catch {
            // Ignore
          }
        }
      } else if (pausedByWorkout) {
        pausedByWorkout = false;
        try {
          controller.play();
        } catch {
          // Ignore
        }
      }
    },

    pauseIfPlaying() {
      if (destroyed || !controller) return;
      pausedByWorkout = false;
      clearFallbackTimer();
      if (playing) {
        try {
          controller.pause();
        } catch {
          // Ignore
        }
      }
    },

    getState() {
      return {
        uri: currentUri,
        ready: Boolean(controller),
        playing,
        fallbackVisible
      };
    },

    destroy() {
      destroyed = true;
      creatingController = false;
      clearFallbackTimer();
      try {
        controller?.destroy?.();
      } catch {
        // Ignore
      }
      controller = null;
    }
  };
}
