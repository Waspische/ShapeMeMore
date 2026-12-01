const MOOD_BPM = {
  high: 124,
  main: 124,
  prep: 128,
  medium: 104,
  warmup: 104,
  low: 60,
  rest: 58,
  cooldown: 56
};

/**
 * Synthétiseur Web Audio sans fichier externe, compatible Spotify en fond.
 */
export function createStudioAudio({ isEnabled = () => true } = {}) {
  let ctx = null;

  function getCtx() {
    if (!isEnabled()) return null;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = ctx || new AudioCtor();
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, durationSec = 0.18, type = "triangle", volume = 0.24, delaySec = 0) {
    const c = getCtx();
    if (!c) return;
    try {
      const t = c.currentTime + delaySec;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + durationSec + 0.02);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  return {
    unlock() {
      getCtx();
    },
    beep() {
      tone(880, 0.14, "triangle", 0.24, 0);
    },
    tick(n) {
      tone(n === 1 ? 740 : 587.33, 0.14, "sine", 0.26, 0);
    },
    go() {
      tone(523.25, 0.26, "triangle", 0.22, 0);
      tone(659.25, 0.28, "triangle", 0.22, 0.04);
      tone(783.99, 0.32, "triangle", 0.24, 0.08);
      tone(1046.5, 0.42, "sine", 0.28, 0.12);
    },
    halfway() {
      tone(880, 0.14, "sine", 0.2, 0);
      tone(1174.66, 0.26, "sine", 0.24, 0.12);
    },
    finish() {
      tone(1046.5, 0.16, "triangle", 0.24, 0);
      tone(1318.5, 0.34, "triangle", 0.26, 0.16);
    },
    spaRest() {
      tone(396, 0.65, "sine", 0.15, 0);
      tone(528, 0.85, "sine", 0.14, 0.12);
    },
    roll() {
      tone(420 + Math.random() * 380, 0.055, "triangle", 0.11, 0);
    },
    fanfare() {
      const notes = [
        [523.25, 0],
        [659.25, 0.11],
        [783.99, 0.22],
        [1046.5, 0.34],
        [1318.5, 0.48]
      ];
      for (const [f, d] of notes) {
        tone(f, 0.42, "triangle", 0.22, d);
      }
    }
  };
}

/**
 * Moteur de rythme 100 % local : Beat virtuel (sim), Micro FFT (mic) ou Off.
 * Indépendant du mute SFX pour laisser Spotify vibrer même si les bips sont coupés.
 */
export function createBeatEngine({ onStatus } = {}) {
  let mode = "sim";
  let micCtx = null;
  let micStream = null;
  let analyser = null;
  let freqData = null;
  const bins = new Float32Array(48);

  function cleanupMic() {
    if (micStream) {
      for (const track of micStream.getTracks()) {
        track.stop();
      }
      micStream = null;
    }
    analyser = null;
    freqData = null;
    if (micCtx) {
      micCtx.close().catch(() => {});
      micCtx = null;
    }
  }

  return {
    getMode() {
      return mode;
    },
    setMode(nextMode) {
      if (nextMode !== "mic") {
        cleanupMic();
      }
      mode = nextMode === "off" ? "off" : nextMode === "mic" ? "mic" : "sim";
    },
    async enableMic() {
      if (!navigator.mediaDevices?.getUserMedia) {
        cleanupMic();
        mode = "sim";
        onStatus?.("Micro indisponible sur ce navigateur — mode Beat virtuel actif.");
        return false;
      }
      try {
        cleanupMic();
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        });
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) {
          stream.getTracks().forEach((t) => t.stop());
          mode = "sim";
          return false;
        }
        const ctx = new AudioCtor();
        if (ctx.state === "suspended") {
          await ctx.resume().catch(() => {});
        }
        const source = ctx.createMediaStreamSource(stream);
        const node = ctx.createAnalyser();
        node.fftSize = 128;
        node.smoothingTimeConstant = 0.78;
        // Jamais connecté à destination pour éviter tout larsen ou écho
        source.connect(node);

        micStream = stream;
        micCtx = ctx;
        analyser = node;
        freqData = new Uint8Array(node.frequencyBinCount);
        mode = "mic";
        onStatus?.("Sync Spotify Micro actif (analyse 100 % locale).");
        return true;
      } catch {
        cleanupMic();
        mode = "sim";
        onStatus?.("Micro refusé — retour sur le Beat virtuel.");
        return false;
      }
    },
    disableMic() {
      cleanupMic();
      if (mode === "mic") {
        mode = "sim";
      }
    },
    sample(nowMs, mood = "high") {
      if (mode === "off") {
        bins.fill(0);
        return { beat: 0, bins, active: false };
      }

      if (mode === "mic" && analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let bass = 0;
        for (let i = 0; i < 8; i++) {
          bass += freqData[i];
        }
        const beat = Math.min(1, (bass / (8 * 210)) ** 1.25);
        for (let i = 0; i < 48; i++) {
          bins[i] = freqData[i % freqData.length] / 255;
        }
        return { beat, bins, active: true };
      }

      const bpm = MOOD_BPM[mood] || 110;
      const phase = ((nowMs / 1000) * (bpm / 60)) % 1;
      const beat = Math.pow(Math.max(0, 1 - phase * 2.5), 2.1);
      for (let i = 0; i < 48; i++) {
        const wave = Math.sin(nowMs * 0.004 + i * 0.45) * 0.5 + 0.5;
        bins[i] = Math.min(1, 0.14 + beat * 0.65 * (0.45 + 0.55 * wave));
      }
      return { beat, bins, active: true };
    }
  };
}

/**
 * Lecteur vocal neural pré-généré via Web Audio API (mixé par-dessus Spotify sans coupure).
 */
export function createVoicePlayer({
  baseUrl = "./assets/voice/denise",
  isEnabled = () => true,
  fallbackSpeak = null
} = {}) {
  let ctx = null;
  let gainNode = null;
  let activeSource = null;
  let playToken = 0;
  const bufferCache = new Map();
  const inflight = new Map();

  function getCtx() {
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      if (!ctx) {
        ctx = new AudioCtor();
        gainNode = ctx.createGain();
        gainNode.gain.value = 1.85;
        if (typeof ctx.createDynamicsCompressor === "function") {
          const compressor = ctx.createDynamicsCompressor();
          compressor.threshold.value = -14;
          compressor.knee.value = 12;
          compressor.ratio.value = 8;
          compressor.attack.value = 0.003;
          compressor.release.value = 0.15;
          gainNode.connect(compressor);
          compressor.connect(ctx.destination);
        } else {
          gainNode.connect(ctx.destination);
        }
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function stopCurrentSource() {
    if (activeSource) {
      try {
        activeSource.stop();
      } catch {
        // Ignore already stopped
      }
      try {
        activeSource.disconnect();
      } catch {
        // Ignore
      }
      activeSource = null;
    }
  }

  async function loadBuffer(clipId) {
    if (!clipId) return null;
    if (bufferCache.has(clipId)) return bufferCache.get(clipId);
    if (inflight.has(clipId)) return inflight.get(clipId);

    const task = (async () => {
      try {
        const res = await fetch(`${baseUrl}/${encodeURIComponent(clipId)}.mp3`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const c = getCtx();
        if (!c) return null;
        const decoded = await c.decodeAudioData(arr);
        bufferCache.set(clipId, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        inflight.delete(clipId);
      }
    })();

    inflight.set(clipId, task);
    return task;
  }

  return {
    unlock() {
      getCtx();
    },
    preload(clipIds = []) {
      if (!isEnabled() || !Array.isArray(clipIds)) return;
      for (const id of clipIds) {
        if (id && !bufferCache.has(id)) {
          loadBuffer(id);
        }
      }
    },
    async play(clipId, fallbackText = "") {
      if (!isEnabled()) return;
      const token = ++playToken;
      stopCurrentSource();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      const c = getCtx();
      const buffer = c ? await loadBuffer(clipId) : null;
      if (token !== playToken || !isEnabled()) return;

      if (!buffer) {
        if (fallbackText && fallbackSpeak) {
          fallbackSpeak(fallbackText);
        }
        return;
      }

      try {
        if (c.state === "suspended") {
          await c.resume().catch(() => {});
        }
        if (token !== playToken || !isEnabled()) return;
        const source = c.createBufferSource();
        source.buffer = buffer;
        source.connect(gainNode);
        source.onended = () => {
          if (activeSource === source) activeSource = null;
        };
        activeSource = source;
        source.start(0);
      } catch {
        if (fallbackText && fallbackSpeak) {
          fallbackSpeak(fallbackText);
        }
      }
    },
    stop() {
      playToken += 1;
      stopCurrentSource();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },
    pause() {
      if (ctx && ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
    },
    resume() {
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.resume();
      }
    }
  };
}
