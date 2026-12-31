/**
 * Neon Flow — Interactive 3D Neon Tubes Mouse Effect (Vanilla JS Port)
 * Ported from 21st.dev @yashvw25/components/neon-flow (threejs-components tubes1.min.js)
 *
 * - Runs on fine-pointer desktop devices only (skipped on touch / reduced motion)
 * - Syncs initial tube & light colors with the active portfolio theme (doom/crimson/cobalt/solar)
 * - Click anywhere on open space to randomize neon tube colors
 * - Gracefully falls back to the built-in hexagram reticle if CDN module fails to load
 */

const CDN_URL =
  'https://cdn.jsdelivr.net/npm/threejs-components@0.0.19/build/cursors/tubes1.min.js';

const THEME_TUBES = {
  doom: {
    tubes: ['#0ea57a', '#0c8fa8', '#158062'],
    lights: ['#19a97c', '#188ea6', '#21b88a', '#166e75'],
  },
  crimson: {
    tubes: ['#c92a54', '#b8503c', '#7e3bb5'],
    lights: ['#cf3b62', '#cc6b3d', '#9c4cc2', '#a82c50'],
  },
  cobalt: {
    tubes: ['#2489bd', '#474cc4', '#0f9e8c'],
    lights: ['#3b9ad0', '#5e6ad2', '#1ea39a', '#7c5fc4'],
  },
  solar: {
    tubes: ['#b88318', '#b85616', '#b3324c'],
    lights: ['#c99624', '#c96824', '#b87616', '#b8424d'],
  },
};

function hslToHex(h, s, l) {
  const sn = s / 100;
  const ln = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n) => ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return (
    '#' +
    [f(0), f(8), f(4)]
      .map((x) => Math.round(x * 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

// Smooth, balanced, low-glare palette instead of harsh random neon spikes
function randomColors(count, sat = 62, lightMin = 34, lightMax = 46) {
  const baseHue = Math.random() * 360;
  return Array.from({ length: count }, (_, i) => {
    const h = (baseHue + i * (360 / count) * 0.45 + (Math.random() - 0.5) * 28 + 360) % 360;
    const s = sat + (Math.random() - 0.5) * 14;
    const l = lightMin + Math.random() * (lightMax - lightMin);
    return hslToHex(h, s, l);
  });
}

function getThemePalette() {
  const theme = document.documentElement.getAttribute('data-theme') || 'doom';
  return THEME_TUBES[theme] || THEME_TUBES.doom;
}

async function initNeonFlow() {
  const canvas = document.getElementById('neon-flow-canvas');
  if (!canvas) return;

  const fxBtn = document.querySelector('[data-fx="neonflow"]');
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  let enabled = true;
  try {
    if (localStorage.getItem('fx_neon_flow') === 'off') enabled = false;
  } catch {
    // Ignore storage errors
  }

  let app = null;
  let hasRandomized = false;
  let loading = false;

  const syncFxButton = () => {
    if (fxBtn) fxBtn.classList.toggle('is-on', enabled && finePointer);
  };

  const applyEnabledState = () => {
    document.body.classList.toggle('neon-flow-active', Boolean(app && enabled && finePointer));
    canvas.classList.toggle('is-hidden', !enabled || !finePointer);
    syncFxButton();
  };

  const applyThemeColors = () => {
    if (!app || !app.tubes) return;
    const pal = getThemePalette();
    try {
      app.tubes.setColors(pal.tubes);
      app.tubes.setLightsColors(pal.lights);
    } catch {
      // Ignore if library API differs
    }
  };

  const randomize = () => {
    if (!app || !app.tubes || !enabled) return;
    hasRandomized = true;
    try {
      app.tubes.setColors(randomColors(3, 62, 34, 46));
      app.tubes.setLightsColors(randomColors(4, 58, 38, 50));
    } catch {
      // Ignore
    }
  };

  const loadTubes = async () => {
    if (app || loading || !finePointer) return;
    loading = true;
    try {
      const mod = await import(CDN_URL);
      const TubesCursor = mod.default || mod;
      if (typeof TubesCursor !== 'function') {
        throw new Error('TubesCursor export not found');
      }

      const initial = getThemePalette();
      app = TubesCursor(canvas, {
        tubes: {
          colors: initial.tubes,
          lights: {
            intensity: 55,
            colors: initial.lights,
          },
        },
      });

      applyEnabledState();

      // Sync neon tube palette whenever the user switches portfolio themes
      const observer = new MutationObserver(() => {
        hasRandomized = false;
        applyThemeColors();
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });

      // Click on non-interactive space randomizes the neon tube colors (just like Neon Flow demo!)
      document.addEventListener('click', (e) => {
        if (!enabled || !app) return;
        if (e.target && e.target.closest('button, a, input, textarea, select, [role="button"], .modal, .cmd, .cert-lightbox, .fx-lab-wrap, #agent-voice-panel, #lanyard-card-wrap')) {
          return;
        }
        randomize();
      });

      // Pause visually when tab is hidden
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) canvas.style.opacity = '0';
        else canvas.style.opacity = '';
      });

      window.__neonFlow = {
        randomize,
        applyThemeColors,
        isRandomized: () => hasRandomized,
        setEnabled(next) {
          enabled = Boolean(next);
          try {
            localStorage.setItem('fx_neon_flow', enabled ? 'on' : 'off');
          } catch {
            // Ignore
          }
          if (enabled && !app) loadTubes();
          applyEnabledState();
        },
      };
    } catch (err) {
      console.warn('Neon Flow cursor unavailable, keeping built-in reticle:', err);
      enabled = false;
      syncFxButton();
      canvas.remove();
    } finally {
      loading = false;
    }
  };

  // Wire FX Lab toggle button on all devices so UI state never gets stuck
  if (fxBtn) {
    syncFxButton();
    fxBtn.addEventListener('click', () => {
      if (!finePointer) return;
      enabled = !enabled;
      try {
        localStorage.setItem('fx_neon_flow', enabled ? 'on' : 'off');
      } catch {
        // Ignore
      }
      if (enabled && !app) loadTubes();
      applyEnabledState();
    });
  }

  if (!finePointer) {
    canvas.classList.add('is-hidden');
    return;
  }

  if (enabled) {
    await loadTubes();
  } else {
    applyEnabledState();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNeonFlow);
} else {
  initNeonFlow();
}
