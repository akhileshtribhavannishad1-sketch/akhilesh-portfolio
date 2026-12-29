/**
 * AKHILESH // ULTRA FX ENGINE
 * Modular, 60fps, GPU-accelerated futuristic enhancements:
 *  - Toggleable subtle Matrix Data Rain canvas (Shift+M or FX Lab)
 *  -Victory Confetti / Spark Burst (Shift+C or FX Lab)
 *  - Optional subtle CRT Phosphor Scanlines overlay
 *  - Tactile Click-Ripple Shockwaves on buttons & key cards
 *  - Floating collapsible FX Lab Quick-Dock
 *  - Live FPS readout + scroll percentage in HUD
 *  - Animated hero telemetry counters (once on scroll/load)
 *  - Theme-adaptive across doom, crimson, cobalt, solar
 */

(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  function getAccentHex() {
    const style = getComputedStyle(document.documentElement);
    return (style.getPropertyValue('--accent') || '#00ff9d').trim();
  }

  function getAccent2Hex() {
    const style = getComputedStyle(document.documentElement);
    return (style.getPropertyValue('--accent-2') || '#00e0ff').trim();
  }

  function getAccentRgb() {
    const style = getComputedStyle(document.documentElement);
    return (style.getPropertyValue('--accent-rgb') || '0, 255, 157').trim();
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    const txt = document.getElementById('toast-message');
    if (!el || !txt) return;
    txt.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2600);
  }

  /* -------------------------------------------------------------------------
     1. Subtle Optional Web Audio API Sci-Fi Tick Foley (Muted by default)
  ------------------------------------------------------------------------- */
  let sfxOn = false;
  let audioCtx = null;

  function playUiTick(freq = 820, dur = 0.045) {
    if (!sfxOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + dur);
      gain.gain.setValueAtTime(0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.01);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    } catch {
      /* ignore audio block */
    }
  }

  /* -------------------------------------------------------------------------
     2. Matrix Data Rain Canvas (toggleable, 0% CPU when off!)
  ------------------------------------------------------------------------- */
  let matrixOn = false;
  let matrixCanvas = null;
  let matrixCtx = null;
  let matrixRaf = 0;
  let matrixDrops = [];
  const MATRIX_CHARS = '01AKHILESHNIATGSOC2027<>/{}[]#$%*+=アイウエオカキクケコ';

  function initMatrixCanvas() {
    if (matrixCanvas) return;
    matrixCanvas = document.createElement('canvas');
    matrixCanvas.id = 'ultra-matrix-canvas';
    matrixCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(matrixCanvas);
    matrixCtx = matrixCanvas.getContext('2d');
    resizeMatrix();
    window.addEventListener('resize', resizeMatrix, { passive: true });
  }

  function resizeMatrix() {
    if (!matrixCanvas) return;
    matrixCanvas.width = window.innerWidth;
    matrixCanvas.height = window.innerHeight;
    const cols = Math.floor(matrixCanvas.width / 20);
    matrixDrops = Array.from({ length: cols }, () => Math.random() * -40);
  }

  let matrixLast = 0;
  function drawMatrix(now) {
    if (!matrixOn) return;
    matrixRaf = requestAnimationFrame(drawMatrix);
    if (now - matrixLast < 46) return; // ~22fps classic crisp cinematic drift
    matrixLast = now;
    if (!matrixCtx || !matrixCanvas) return;

    matrixCtx.fillStyle = 'rgba(3, 6, 5, 0.08)';
    matrixCtx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height);

    const accent = getAccentHex();
    matrixCtx.font = '13px "JetBrains Mono", monospace';
    matrixCtx.fillStyle = accent;

    for (let i = 0; i < matrixDrops.length; i++) {
      const ch = MATRIX_CHARS[Math.floor(Math.random() * MATRIX_CHARS.length)];
      const x = i * 20;
      const y = matrixDrops[i] * 20;
      matrixCtx.globalAlpha = Math.random() > 0.92 ? 0.95 : 0.35;
      matrixCtx.fillText(ch, x, y);
      if (y > matrixCanvas.height && Math.random() > 0.975) {
        matrixDrops[i] = 0;
      }
      matrixDrops[i] += 0.9;
    }
    matrixCtx.globalAlpha = 1;
  }

  function setMatrix(enabled) {
    initMatrixCanvas();
    matrixOn = enabled;
    matrixCanvas.classList.toggle('is-active', enabled);
    if (enabled) {
      if (matrixCtx) matrixCtx.clearRect(0, 0, matrixCanvas.width, matrixCanvas.height);
      cancelAnimationFrame(matrixRaf);
      matrixRaf = requestAnimationFrame(drawMatrix);
      toast('MATRIX DATA STREAM: ONLINE');
    } else {
      cancelAnimationFrame(matrixRaf);
      if (matrixCtx) matrixCtx.clearRect(0, 0, matrixCanvas.width, matrixCanvas.height);
      toast('MATRIX DATA STREAM: OFF');
    }
    syncDockButtons();
  }

  /* -------------------------------------------------------------------------
     3. Victory Celebration Burst (Neon Theme-Aware Sparks!)
  ------------------------------------------------------------------------- */
  let burstCanvas = null;
  let burstCtx = null;
  let particles = [];
  let burstRaf = 0;
  let burstLastMs = 0;

  function fireVictoryBurst(originX = window.innerWidth / 2, originY = window.innerHeight * 0.32) {
    if (!burstCanvas) {
      burstCanvas = document.createElement('canvas');
      burstCanvas.id = 'ultra-burst-canvas';
      burstCanvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(burstCanvas);
      burstCtx = burstCanvas.getContext('2d');
      const onR = () => {
        burstCanvas.width = window.innerWidth;
        burstCanvas.height = window.innerHeight;
      };
      onR();
      window.addEventListener('resize', onR, { passive: true });
    }

    const palette = [getAccentHex(), getAccent2Hex(), '#ffd166', '#ffffff'];
    const count = isTouch ? 48 : 88;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 9.5;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        size: 2.5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 75 + Math.random() * 45,
      });
    }

    playUiTick(1080, 0.08);
    if (!burstRaf) {
      burstLastMs = performance.now();
      burstRaf = requestAnimationFrame(stepBurst);
    }
  }

  function stepBurst(now) {
    if (!burstCtx || !burstCanvas) { burstRaf = 0; return; }
    const dt = Math.min(0.05, Math.max(0.001, (now - (burstLastMs || now)) / 1000));
    burstLastMs = now;
    const f = dt * 60;
    const drag = Math.pow(0.985, f);
    burstCtx.clearRect(0, 0, burstCanvas.width, burstCanvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += f;
      p.x += p.vx * f;
      p.y += p.vy * f;
      p.vy += 0.19 * f; // gravity
      p.vx *= drag;
      p.rot += p.vrot * f;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.alpha <= 0.01) {
        particles.splice(i, 1);
        continue;
      }
      burstCtx.save();
      burstCtx.globalAlpha = p.alpha;
      burstCtx.translate(p.x, p.y);
      burstCtx.rotate(p.rot);
      burstCtx.fillStyle = p.color;
      burstCtx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
      burstCtx.restore();
    }

    if (particles.length > 0) {
      burstRaf = requestAnimationFrame(stepBurst);
    } else {
      burstRaf = 0;
      burstCtx.clearRect(0, 0, burstCanvas.width, burstCanvas.height);
    }
  }

  /* -------------------------------------------------------------------------
     4. Tactile Click-Ripple Shockwave
  ------------------------------------------------------------------------- */
  function initClickRipples() {
    if (prefersReduced) return;
    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest('.btn-primary, .btn-line, .btn-pill, .ach-badge, .ach-link, .fx-fab, .fx-item');
      if (!target) return;
      const r = target.getBoundingClientRect();
      const wave = document.createElement('span');
      wave.className = 'ultra-ripple';
      const size = Math.max(r.width, r.height) * 1.4;
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;
      wave.style.left = `${e.clientX - r.left - size / 2}px`;
      wave.style.top = `${e.clientY - r.top - size / 2}px`;
      if (getComputedStyle(target).position === 'static') {
        target.style.position = 'relative';
      }
      target.appendChild(wave);
      setTimeout(() => wave.remove(), 580);
      playUiTick(760, 0.035);
    }, { passive: true });
  }

  /* -------------------------------------------------------------------------
     5. Animated Hero Telemetry Counters
  ------------------------------------------------------------------------- */
  function initHeroCounters() {
    const nums = document.querySelectorAll('[data-ultra-count]');
    if (!nums.length) return;
    nums.forEach((el) => {
      const target = Number(el.getAttribute('data-ultra-count')) || 0;
      const prefix = el.getAttribute('data-prefix') || '';
      const suffix = el.getAttribute('data-suffix') || '';
      const pad = Number(el.getAttribute('data-pad')) || 0;
      if (prefersReduced) {
        el.textContent = `${prefix}${String(target).padStart(pad, '0')}${suffix}`;
        return;
      }
      const start = performance.now();
      const dur = 1100;
      function frame(now) {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(eased * target);
        el.textContent = `${prefix}${String(cur).padStart(pad, '0')}${suffix}`;
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* -------------------------------------------------------------------------
     6. Floating Futuristic FX Lab Quick-Dock
  ------------------------------------------------------------------------- */
  let scanlinesOn = false;
  let gridBoostOn = false;

  function syncDockButtons() {
    document.querySelector('[data-fx="matrix"]')?.classList.toggle('is-on', matrixOn);
    document.querySelector('[data-fx="scanlines"]')?.classList.toggle('is-on', scanlinesOn);
    document.querySelector('[data-fx="grid"]')?.classList.toggle('is-on', gridBoostOn);
    document.querySelector('[data-fx="sfx"]')?.classList.toggle('is-on', sfxOn);
  }

  function initFxDock() {
    const fab = document.getElementById('fx-lab-fab');
    const menu = document.getElementById('fx-lab-menu');
    if (!fab || !menu) return;

    fab.addEventListener('click', () => {
      const open = menu.hidden;
      menu.hidden = !open;
      fab.setAttribute('aria-expanded', String(open));
      fab.classList.toggle('is-open', open);
    });

    menu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-fx]');
      if (!btn) return;
      const action = btn.getAttribute('data-fx');
      if (action === 'matrix') {
        setMatrix(!matrixOn);
      } else if (action === 'scanlines') {
        scanlinesOn = !scanlinesOn;
        document.body.classList.toggle('ultra-scanlines', scanlinesOn);
        toast(scanlinesOn ? 'CINEMA SCANLINES: ON' : 'CINEMA SCANLINES: OFF');
      } else if (action === 'grid') {
        gridBoostOn = !gridBoostOn;
        document.body.classList.toggle('ultra-grid-boost', gridBoostOn);
        toast(gridBoostOn ? 'HYPER GRID BOOST: ON' : 'HYPER GRID BOOST: OFF');
      } else if (action === 'sfx') {
        sfxOn = !sfxOn;
        if (sfxOn) playUiTick(980, 0.05);
        toast(sfxOn ? 'UI SYNTH FOLEY: ON' : 'UI SYNTH FOLEY: MUTED');
      } else if (action === 'burst') {
        const r = fab.getBoundingClientRect();
        fireVictoryBurst(window.innerWidth / 2, window.innerHeight * 0.35);
        toast('★ HACKTOBERFEST 26 WINNER CELEBRATION!');
      } else if (action === 'cycle-theme') {
        const themes = ['doom', 'crimson', 'cobalt', 'solar'];
        const cur = document.documentElement.getAttribute('data-theme') || 'doom';
        const next = themes[(themes.indexOf(cur) + 1) % themes.length];
        document.querySelector(`.theme-swatch[data-set-theme="${next}"]`)?.click();
        toast(`ATMOSPHERE → ${next.toUpperCase()}`);
      }
      syncDockButtons();
    });

    // Close menu on outside click
    document.addEventListener('click', (e) => {
      if (!menu.hidden && !e.target.closest('#fx-lab-wrap')) {
        menu.hidden = true;
        fab.setAttribute('aria-expanded', 'false');
        fab.classList.remove('is-open');
      }
    });
  }

  /* -------------------------------------------------------------------------
     7. Live Scroll % + FPS Telemetry in HUD Chip
  ------------------------------------------------------------------------- */
  function initTelemetry() {
    const hud = document.getElementById('hud-chip');
    if (!hud || isTouch) return;

    const pctEl = document.createElement('span');
    pctEl.className = 'ultra-hud-pct';
    pctEl.id = 'ultra-hud-pct';
    pctEl.textContent = '00%';

    const fpsEl = document.createElement('span');
    fpsEl.className = 'ultra-hud-fps';
    fpsEl.id = 'ultra-hud-fps';
    fpsEl.textContent = '60 FPS';

    const sep1 = document.createElement('span');
    sep1.className = 'hud-sep';
    sep1.textContent = '|';
    const sep2 = document.createElement('span');
    sep2.className = 'hud-sep';
    sep2.textContent = '|';

    hud.appendChild(sep1);
    hud.appendChild(pctEl);
    hud.appendChild(sep2);
    hud.appendChild(fpsEl);

    const updatePct = () => {
      const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const p = Math.round(Math.min(Math.max(window.scrollY / max, 0), 1) * 100);
      pctEl.textContent = `${String(p).padStart(2, '0')}%`;
    };
    window.addEventListener('scroll', updatePct, { passive: true });
    updatePct();

    let frames = 0;
    let lastCheck = performance.now();
    let fpsRaf = 0;
    function fpsLoop(now) {
      if (document.hidden) { fpsRaf = 0; return; }
      frames++;
      if (now - lastCheck >= 1000) {
        fpsEl.textContent = `${Math.min(frames, 144)} FPS`;
        frames = 0;
        lastCheck = now;
      }
      fpsRaf = requestAnimationFrame(fpsLoop);
    }
    const startFps = () => {
      if (!document.hidden && !fpsRaf) {
        frames = 0;
        lastCheck = performance.now();
        fpsRaf = requestAnimationFrame(fpsLoop);
      }
    };
    document.addEventListener('visibilitychange', startFps);
    startFps();
  }

  /* -------------------------------------------------------------------------
     8. Keyboard Shortcuts (Shift+M = Matrix, Shift+C = Victory Burst)
  ------------------------------------------------------------------------- */
  function initShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea, select')) return;
      if (e.shiftKey && e.key.toLowerCase() === 'm') {
        setMatrix(!matrixOn);
      } else if (e.shiftKey && e.key.toLowerCase() === 'c') {
        fireVictoryBurst();
        toast('★ VICTORY SPARK BURST!');
      }
    });
  }

  // Expose tiny API for terminal commands
  window.ULTRA_FX = {
    toggleMatrix: () => setMatrix(!matrixOn),
    burst: () => fireVictoryBurst(),
    accentRgb: getAccentRgb,
  };

  function boot() {
    initClickRipples();
    initHeroCounters();
    initFxDock();
    initTelemetry();
    initShortcuts();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
