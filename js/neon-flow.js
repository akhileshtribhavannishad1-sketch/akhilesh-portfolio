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
    tubes: ['#00ff9d', '#00e0ff', '#10b981'],
    lights: ['#34d399', '#22d3ee', '#00ff9d', '#6ee7b7'],
  },
  crimson: {
    tubes: ['#ff2e63', '#ff7b54', '#a855f7'],
    lights: ['#ff4d79', '#ff9f1c', '#ec4899', '#f43f5e'],
  },
  cobalt: {
    tubes: ['#38bdf8', '#6366f1', '#00f5d4'],
    lights: ['#60aed5', '#818cf8', '#22d3ee', '#c084fc'],
  },
  solar: {
    tubes: ['#fbbf24', '#f97316', '#f43f5e'],
    lights: ['#fde047', '#fb923c', '#f59e0b', '#fef08a'],
  },
};

function randomColors(count) {
  return Array.from({ length: count }, () =>
    '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')
  );
}

function getThemePalette() {
  const theme = document.documentElement.getAttribute('data-theme') || 'doom';
  return THEME_TUBES[theme] || THEME_TUBES.doom;
}

async function initNeonFlow() {
  const canvas = document.getElementById('neon-flow-canvas');
  if (!canvas) return;

  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || reducedMotion) return;

  let enabled = true;
  try {
    if (localStorage.getItem('fx_neon_flow') === 'off') enabled = false;
  } catch {
    // Ignore storage errors
  }

  let app = null;
  let hasRandomized = false;

  const syncFxButton = () => {
    const btn = document.querySelector('[data-fx="neonflow"]');
    if (btn) btn.classList.toggle('is-on', enabled);
  };

  const applyEnabledState = () => {
    document.body.classList.toggle('neon-flow-active', Boolean(app && enabled));
    canvas.classList.toggle('is-hidden', !enabled);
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
      app.tubes.setColors(randomColors(3));
      app.tubes.setLightsColors(randomColors(4));
    } catch {
      // Ignore
    }
  };

  // Wire FX Lab toggle button if present
  const fxBtn = document.querySelector('[data-fx="neonflow"]');
  if (fxBtn) {
    fxBtn.addEventListener('click', () => {
      enabled = !enabled;
      try {
        localStorage.setItem('fx_neon_flow', enabled ? 'on' : 'off');
      } catch {
        // Ignore
      }
      applyEnabledState();
    });
  }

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
          intensity: 200,
          colors: initial.lights,
        },
      },
    });

    // Forward pointermove events to canvas only if tubes1 listens on document/window already
    // (tubes1 attaches pointer tracking to window/body automatically; pointer-events stays none)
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
        applyEnabledState();
      },
    };
  } catch (err) {
    console.warn('Neon Flow cursor unavailable, keeping built-in reticle:', err);
    canvas.remove();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initNeonFlow);
} else {
  initNeonFlow();
}
