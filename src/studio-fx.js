const PALETTES = {
  low: ["#b794ff", "#38bdf8", "#2dd4bf"],
  medium: ["#ff8a1f", "#ff2e63", "#ffd60a"],
  warmup: ["#ff8a1f", "#ff2e63", "#ffd60a"],
  high: ["#caff04", "#ff2e93", "#00e5ff"],
  main: ["#caff04", "#ff2e93", "#00e5ff"],
  prep: ["#ffd60a", "#ff6b00", "#ff2e93"],
  rest: ["#00e5ff", "#3b82f6", "#2dd4bf"],
  cooldown: ["#c084fc", "#2dd4bf", "#6366f1"]
};

const CONFETTI_COLORS = ["#caff04", "#ff2e93", "#00e5ff", "#ffd60a", "#c084fc", "#ff8a1f"];

/**
 * Moteur visuel 60fps unifié : particules d'ambiance, égaliseur radial TV,
 * pulsations GPU sur cibles directes et feux d'artifice de victoire.
 */
export function createStudioFx({
  bgCanvas,
  eqCanvas,
  fxCanvas,
  pulseTargets = {},
  getMood = () => "high",
  sampleBeat = () => ({ beat: 0, bins: [], active: false }),
  isPlayerVisible = () => false
}) {
  const bgCtx = bgCanvas?.getContext("2d") || null;
  const eqCtx = eqCanvas?.getContext("2d") || null;
  const fxCtx = fxCanvas?.getContext("2d") || null;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let mainRafId = null;
  let fxRafId = null;
  let bgW = 0;
  let bgH = 0;
  let eqSize = 0;

  const motes = Array.from({ length: 44 }, () => ({
    x: Math.random() * (window.innerWidth || 1200),
    y: Math.random() * (window.innerHeight || 800),
    r: 1.5 + Math.random() * 2.6,
    vx: (Math.random() - 0.5) * 0.65,
    vy: -0.35 - Math.random() * 0.95,
    c: Math.floor(Math.random() * 3)
  }));

  function fitCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bgW = window.innerWidth;
    bgH = window.innerHeight;

    if (bgCanvas && bgCtx) {
      bgCanvas.width = Math.floor(bgW * dpr);
      bgCanvas.height = Math.floor(bgH * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (eqCanvas && eqCtx) {
      const rectSize = Math.max(300, Math.round(eqCanvas.clientWidth || 520));
      eqSize = rectSize;
      eqCanvas.width = Math.floor(rectSize * dpr);
      eqCanvas.height = Math.floor(rectSize * dpr);
      eqCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function resetPulseTargets() {
    if (pulseTargets.beam1) pulseTargets.beam1.style.transform = "";
    if (pulseTargets.beam2) pulseTargets.beam2.style.transform = "";
    if (pulseTargets.edgeGlow) pulseTargets.edgeGlow.style.opacity = "";
    if (pulseTargets.brandMark) pulseTargets.brandMark.style.transform = "";
    if (pulseTargets.orbCircle) pulseTargets.orbCircle.style.transform = "";
    if (pulseTargets.gifSquircle) pulseTargets.gifSquircle.style.transform = "";
  }

  function clearAmbient() {
    if (bgCtx && bgCanvas) bgCtx.clearRect(0, 0, bgW, bgH);
    if (eqCtx && eqCanvas) eqCtx.clearRect(0, 0, eqSize || eqCanvas.width, eqSize || eqCanvas.height);
    resetPulseTargets();
  }

  function applyPulseTargets(beat) {
    if (pulseTargets.beam1) {
      pulseTargets.beam1.style.transform = `scale(${(1 + beat * 0.14).toFixed(3)})`;
    }
    if (pulseTargets.beam2) {
      pulseTargets.beam2.style.transform = `scale(${(1 + beat * 0.18).toFixed(3)})`;
    }
    if (pulseTargets.edgeGlow) {
      pulseTargets.edgeGlow.style.opacity = (0.14 + beat * 0.52).toFixed(3);
    }
    if (pulseTargets.brandMark) {
      pulseTargets.brandMark.style.transform = `scale(${(1 + beat * 0.12).toFixed(3)})`;
    }
    if (pulseTargets.orbCircle && !isPlayerVisible()) {
      pulseTargets.orbCircle.style.transform = `scale(${(1 + beat * 0.07).toFixed(3)})`;
    }
    if (pulseTargets.gifSquircle && isPlayerVisible()) {
      pulseTargets.gifSquircle.style.transform = `scale(${(1 + beat * 0.032).toFixed(3)})`;
    }
  }

  function shouldRunAmbient() {
    if (reducedMotionQuery.matches || document.hidden) return false;
    const probe = sampleBeat(performance.now(), getMood());
    return Boolean(probe?.active);
  }

  function frame(now) {
    if (reducedMotionQuery.matches || document.hidden) {
      mainRafId = null;
      clearAmbient();
      return;
    }

    const mood = getMood();
    const { beat, bins, active } = sampleBeat(now, mood);
    if (!active) {
      mainRafId = null;
      clearAmbient();
      return;
    }

    const pal = PALETTES[mood] || PALETTES.high;
    applyPulseTargets(beat);

    if (bgCtx) {
      bgCtx.clearRect(0, 0, bgW, bgH);
      const moodSpeed =
        mood === "high" || mood === "main" || mood === "prep"
          ? 1.45
          : mood === "rest" || mood === "low" || mood === "cooldown"
            ? 0.5
            : 0.95;
      const speed = moodSpeed * (1 + beat * 1.4);

      for (const m of motes) {
        m.x += m.vx * speed;
        m.y += m.vy * speed;
        if (m.y < -12) {
          m.y = bgH + 12;
          m.x = Math.random() * bgW;
        }
        if (m.x < -12) m.x = bgW + 12;
        if (m.x > bgW + 12) m.x = -12;

        bgCtx.beginPath();
        bgCtx.arc(m.x, m.y, m.r * (1 + beat * 0.55), 0, Math.PI * 2);
        bgCtx.fillStyle = pal[m.c];
        bgCtx.globalAlpha = 0.2 + beat * 0.45;
        bgCtx.fill();
      }
      bgCtx.globalAlpha = 1;
    }

    if (eqCtx && isPlayerVisible() && eqSize > 0) {
      eqCtx.clearRect(0, 0, eqSize, eqSize);
      const cx = eqSize / 2;
      const cy = eqSize / 2;
      const baseR = eqSize * 0.405;
      const count = bins.length || 48;
      for (let i = 0; i < count; i++) {
        const val = bins[i] || 0;
        const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
        const len = 6 + val * (eqSize * 0.075);
        const x1 = cx + Math.cos(ang) * baseR;
        const y1 = cy + Math.sin(ang) * baseR;
        const x2 = cx + Math.cos(ang) * (baseR + len);
        const y2 = cy + Math.sin(ang) * (baseR + len);
        eqCtx.strokeStyle = pal[i % 3];
        eqCtx.lineWidth = Math.max(3, eqSize * 0.0085);
        eqCtx.lineCap = "round";
        eqCtx.globalAlpha = 0.38 + val * 0.62;
        eqCtx.beginPath();
        eqCtx.moveTo(x1, y1);
        eqCtx.lineTo(x2, y2);
        eqCtx.stroke();
      }
      eqCtx.globalAlpha = 1;
    } else if (eqCtx && eqSize > 0) {
      eqCtx.clearRect(0, 0, eqSize, eqSize);
    }

    mainRafId = requestAnimationFrame(frame);
  }

  function syncState() {
    fitCanvases();
    if (shouldRunAmbient()) {
      if (!mainRafId) {
        mainRafId = requestAnimationFrame(frame);
      }
    } else {
      if (mainRafId) {
        cancelAnimationFrame(mainRafId);
        mainRafId = null;
      }
      clearAmbient();
    }
  }

  function fireFireworks() {
    if (!fxCanvas || !fxCtx || reducedMotionQuery.matches) return;
    cancelAnimationFrame(fxRafId);

    const w = window.innerWidth;
    const h = window.innerHeight;
    fxCanvas.width = w;
    fxCanvas.height = h;

    const parts = [];
    const bursts = [
      [w * 0.28, h * 0.3],
      [w * 0.72, h * 0.26],
      [w * 0.5, h * 0.22]
    ];
    for (const [bx, by] of bursts) {
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2 + Math.random() * 0.2;
        const speed = 3 + Math.random() * 7.5;
        parts.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          s: 4 + Math.random() * 4,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          life: 1,
          shape: "dot"
        });
      }
    }
    for (const side of [0, 1]) {
      for (let i = 0; i < 42; i++) {
        const angle =
          side === 0
            ? -Math.PI / 3 + (Math.random() - 0.5) * 0.65
            : (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.65;
        const speed = 10 + Math.random() * 12;
        parts.push({
          x: side === 0 ? 12 : w - 12,
          y: h * 0.78,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3,
          s: 8 + Math.random() * 6,
          rot: Math.random() * 6,
          vr: (Math.random() - 0.5) * 0.3,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          life: 1,
          shape: "rect"
        });
      }
    }

    let ticks = 0;
    function drawFx() {
      if (reducedMotionQuery.matches || document.hidden) {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        fxRafId = null;
        return;
      }
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.shape === "dot" ? 0.14 : 0.32;
        p.vx *= 0.985;
        p.life -= 0.011;
        fxCtx.save();
        fxCtx.globalAlpha = Math.max(0, p.life);
        fxCtx.fillStyle = p.color;
        if (p.shape === "dot") {
          fxCtx.beginPath();
          fxCtx.arc(p.x, p.y, p.s * 0.65, 0, Math.PI * 2);
          fxCtx.fill();
        } else {
          p.rot += p.vr;
          fxCtx.translate(p.x, p.y);
          fxCtx.rotate(p.rot);
          fxCtx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s * 0.5);
        }
        fxCtx.restore();
      }
      if (++ticks < 115) {
        fxRafId = requestAnimationFrame(drawFx);
      } else {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        fxRafId = null;
      }
    }
    fxRafId = requestAnimationFrame(drawFx);
  }

  function handleVisibility() {
    syncState();
  }

  function handleResize() {
    fitCanvases();
  }

  window.addEventListener("resize", handleResize);
  document.addEventListener("visibilitychange", handleVisibility);
  reducedMotionQuery.addEventListener?.("change", syncState);

  return {
    start: syncState,
    syncState,
    fitCanvases,
    fireFireworks,
    destroy() {
      cancelAnimationFrame(mainRafId);
      cancelAnimationFrame(fxRafId);
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotionQuery.removeEventListener?.("change", syncState);
      clearAmbient();
    }
  };
}
