/**
 * AKHILESH // DEV — Modular Ultra-Futuristic FX Engine
 *  1. Interactive HTML5 Canvas Particle Network + Scroll-Depth Cyber Grid (toggleable)
 *  2. Zero-Gravity Ambient Float toggle + Magnetic Button Physics polish
 *  3. Sleek Terminal-Style Command Palette (Ctrl+K / Cmd+K or header button)
 *  4. Cyber-Decode / Glitch Hover Reveal on Section & Hero Headings
 *
 * Designed for rock-solid 60fps: pauses off-tab, uses transform/opacity only,
 * respects prefers-reduced-motion, and syncs live across all 4 portfolio themes.
 */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 760;

  const THEME_RGB = {
    doom: [0, 255, 157],
    crimson: [255, 46, 81],
    cobalt: [0, 229, 255],
    solar: [255, 183, 3],
  };

  const state = {
    netEnabled: !reducedMotion,
    floatEnabled: !reducedMotion,
    beamsEnabled: !reducedMotion,
    cursorEnabled: true,
    theme: document.documentElement.getAttribute('data-theme') || 'doom',
  };

  function getAccentRgb() {
    return THEME_RGB[state.theme] || THEME_RGB.doom;
  }

  function showMiniToast(msg) {
    const toast = document.getElementById('toast');
    const msgEl = document.getElementById('toast-message');
    if (!toast || !msgEl) return;
    msgEl.textContent = msg;
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('is-visible');
    clearTimeout(showMiniToast._t);
    showMiniToast._t = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => {
        if (!toast.classList.contains('is-visible')) toast.hidden = true;
      }, 220);
    }, 2000);
  }

  async function copyClipboard(text, label) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      showMiniToast(label);
    } catch {
      showMiniToast(text);
    }
  }

  /* -------------------------------------------------------------------------
     1) Interactive Particle Network + Scroll-Depth Cyber Grid Canvas
  ------------------------------------------------------------------------- */
  function initParticleNetwork() {
    const canvas = document.getElementById('cyber-net-canvas');
    if (!canvas) return { setEnabled() {} };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { setEnabled() {} };

    let w = 0;
    let h = 0;
    let dpr = 1;
    let mx = -9999;
    let my = -9999;
    let scrollY = window.scrollY || 0;
    let raf = 0;
    let lastFrameMs = 0;

    const NODE_COUNT = isMobile ? 24 : 64;
    const LINK_DIST = isMobile ? 115 : 148;
    const LINK_SQ = LINK_DIST * LINK_DIST;
    const nodes = [];

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seedNodes() {
      nodes.length = 0;
      for (let i = 0; i < NODE_COUNT; i += 1) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          r: 1.1 + Math.random() * 1.4,
          depth: 0.35 + Math.random() * 0.65,
        });
      }
    }

    resize();
    seedNodes();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener(
      'scroll',
      () => {
        scrollY = window.scrollY || 0;
      },
      { passive: true }
    );
    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        mx = e.clientX;
        my = e.clientY;
      },
      { passive: true }
    );
    window.addEventListener('pointerleave', () => {
      mx = -9999;
      my = -9999;
    });

    function frame(now) {
      raf = 0;
      if (!state.netEnabled || document.hidden) {
        lastFrameMs = 0;
        ctx.clearRect(0, 0, w, h);
        return;
      }
      const dt = lastFrameMs ? Math.min(0.05, Math.max(0.001, (now - lastFrameMs) / 1000)) : 1 / 60;
      lastFrameMs = now;
      const f = dt * 60;

      ctx.clearRect(0, 0, w, h);
      const rgb = getAccentRgb();
      const rgbStr = `${rgb[0]},${rgb[1]},${rgb[2]}`;

      // Crisp scroll-depth neon cyber grid lines (clearly visible!)
      const gridSize = isMobile ? 68 : 84;
      const ox = ((mx > -100 ? (mx / Math.max(w, 1) - 0.5) * 28 : 0) % gridSize);
      const oy = (-(scrollY * 0.16) % gridSize);
      ctx.strokeStyle = `rgba(${rgbStr}, 0.105)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = ox - gridSize; x < w + gridSize; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = oy - gridSize; y < h + gridSize; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Move nodes + soft cursor magnetism (frame-rate independent)
      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        n.x += n.vx * n.depth * f;
        n.y += n.vy * n.depth * f;
        if (n.x < -20) n.x = w + 20;
        else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        else if (n.y > h + 20) n.y = -20;

        if (mx > -100) {
          const dx = mx - n.x;
          const dy = my - n.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 900 && d2 < 26000) {
            const pull = (1 - d2 / 26000) * 0.022 * n.depth * f;
            n.x += dx * pull;
            n.y += dy * pull;
          }
        }
      }

      // Draw parallax node positions & synapse links
      const pxShift = (n) => n.x + (mx > -100 ? (mx / Math.max(w, 1) - 0.5) * 20 * n.depth : 0);
      const pyShift = (n) => {
        const raw = n.y - scrollY * 0.08 * n.depth;
        return ((raw % (h + 40)) + (h + 40)) % (h + 40) - 20;
      };

      ctx.lineWidth = 1.1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        const ax = pxShift(a);
        const ay = pyShift(a);

        // Glowing node dot
        ctx.fillStyle = `rgba(${rgbStr}, ${(0.52 + a.depth * 0.44).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ax, ay, a.r * 1.45, 0, Math.PI * 2);
        ctx.fill();

        // Connect nearby nodes
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const bx = pxShift(b);
          const by = pyShift(b);
          const dx = ax - bx;
          const dy = ay - by;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK_SQ) {
            const alpha = (1 - d2 / LINK_SQ) * 0.46;
            ctx.strokeStyle = `rgba(${rgbStr}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        // Vivid synapse tether directly to cursor
        if (mx > -100) {
          const dx = ax - mx;
          const dy = ay - my;
          const d2 = dx * dx + dy * dy;
          if (d2 < 38000) {
            const alpha = (1 - d2 / 38000) * 0.78;
            ctx.strokeStyle = `rgba(${rgbStr}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(mx, my);
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (state.netEnabled && !document.hidden && !raf) {
        lastFrameMs = 0;
        raf = requestAnimationFrame(frame);
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        start();
      }
    });

    start();

    return {
      setEnabled(on) {
        state.netEnabled = Boolean(on);
        if (state.netEnabled) start();
        else {
          cancelAnimationFrame(raf);
          raf = 0;
          ctx.clearRect(0, 0, w, h);
        }
      },
    };
  }

  /* -------------------------------------------------------------------------
     2) Cyber-Decode / Glitch Hover Effect on Headings
  ------------------------------------------------------------------------- */
  function initCyberDecodeHeadings() {
    if (reducedMotion) return;
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*<>';
    const targets = document.querySelectorAll('.section-title, .roadmap-title');

    targets.forEach((el) => {
      if (el.children.length > 0) return; // keep headings with nested markup untouched
      const original = el.textContent;
      let timer = null;

      el.classList.add('cyber-decode');
      el.addEventListener('pointerenter', () => {
        if (timer) clearInterval(timer);
        let step = 0;
        const total = original.length;
        timer = setInterval(() => {
          el.textContent = original
            .split('')
            .map((ch, i) => {
              if (ch === ' ' || ch === '.' || ch === '&' || ch === '’' || i < step) return ch;
              return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
            })
            .join('');
          step += Math.max(0.75, total / 18);
          if (step >= total) {
            el.textContent = original;
            clearInterval(timer);
            timer = null;
          }
        }, 24);
      });
    });
  }

  /* -------------------------------------------------------------------------
     3) Zero-Gravity Floating Toggle
  ------------------------------------------------------------------------- */
  function applyFloatState() {
    document.body.classList.toggle('fx-float-off', !state.floatEnabled);
  }

  /* -------------------------------------------------------------------------
     4) Sleek Terminal-Style Command Palette (Ctrl+K / Cmd+K)
  ------------------------------------------------------------------------- */
  function initCommandPalette(netCtrl) {
    const modal = document.getElementById('cmdk-modal');
    const input = document.getElementById('cmdk-input');
    const list = document.getElementById('cmdk-list');
    const trigger = document.getElementById('cmdk-trigger');
    if (!modal || !input || !list) return;

    const jump = (id) => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    const commands = [
      // Navigation
      { cat: 'NAVIGATE', icon: '⌂', label: 'Home / Quantum Hero Reactor', keys: 'top home hero', run: () => jump('top') },
      { cat: 'NAVIGATE', icon: '◎', label: 'Asteroid Belt Planet (3D Orbit)', keys: 'planet asteroid gravity orbit 3d', run: () => jump('gravity') },
      { cat: 'NAVIGATE', icon: '◫', label: 'Horizon Glow (Scroll Reveal)', keys: 'scroll gradient glow horizon', run: () => jump('scroll-reveal') },
      { cat: 'NAVIGATE', icon: '◈', label: 'About & GSoC 2027 Roadmap', keys: 'about education roadmap gsoc', run: () => jump('about') },
      { cat: 'NAVIGATE', icon: '✦', label: 'Master Agent (4D AI Voice)', keys: 'ai agent master voice particle', run: () => jump('ai-agent') },
      { cat: 'NAVIGATE', icon: '⬡', label: 'Builders Access Pass & QR', keys: 'id pass badge qr card', run: () => jump('id-pass') },
      { cat: 'NAVIGATE', icon: '⌘', label: 'Projects & Live PII Sandbox', keys: 'projects work promptwar ar n8n iot', run: () => jump('projects') },
      { cat: 'NAVIGATE', icon: '⑂', label: 'Open Source Contributions', keys: 'oss oppia eventyay quizmaster', run: () => jump('open-source') },
      { cat: 'NAVIGATE', icon: '⬢', label: 'Technical Skills & Terminal', keys: 'skills python c++ html css stack', run: () => jump('skills') },
      { cat: 'NAVIGATE', icon: '★', label: 'Credentials & Certifications', keys: 'cert badges hackathon aws google', run: () => jump('credentials') },
      { cat: 'NAVIGATE', icon: '✉', label: 'Contact & Social Links', keys: 'contact email phone whatsapp linkedin instagram', run: () => jump('contact') },
      { cat: 'NAVIGATE', icon: '❖', label: 'Liquid Glass Signature', keys: 'signature fluid glass name portrait', run: () => jump('signature') },

      // Visual FX toggles
      {
        cat: 'VISUAL FX',
        icon: '◌',
        label: 'Toggle Particle Network Grid',
        keys: 'toggle grid particle background fx',
        status: () => (state.netEnabled ? 'ON' : 'OFF'),
        run: () => {
          netCtrl.setEnabled(!state.netEnabled);
          showMiniToast(`Particle Grid → ${state.netEnabled ? 'ON' : 'OFF'}`);
        },
      },
      {
        cat: 'VISUAL FX',
        icon: '∿',
        label: 'Toggle Zero-Gravity Float',
        keys: 'toggle float zero gravity drift fx',
        status: () => (state.floatEnabled ? 'ON' : 'OFF'),
        run: () => {
          state.floatEnabled = !state.floatEnabled;
          applyFloatState();
          showMiniToast(`Zero-Gravity Float → ${state.floatEnabled ? 'ON' : 'OFF'}`);
        },
      },
      {
        cat: 'VISUAL FX',
        icon: '☄',
        label: 'Toggle Meteors, Aurora & Border Beams',
        keys: 'toggle meteor aurora beam shimmer 21st fx',
        status: () => (state.beamsEnabled ? 'ON' : 'OFF'),
        run: () => {
          state.beamsEnabled = !state.beamsEnabled;
          document.body.classList.toggle('fx-beams-off', !state.beamsEnabled);
          showMiniToast(`Meteors & Beams → ${state.beamsEnabled ? 'ON' : 'OFF'}`);
        },
      },
      {
        cat: 'VISUAL FX',
        icon: '⌖',
        label: 'Toggle Custom Reticle Cursor',
        keys: 'toggle cursor pointer mouse fx',
        status: () => (state.cursorEnabled ? 'ON' : 'OFF'),
        run: () => {
          state.cursorEnabled = !state.cursorEnabled;
          document.body.classList.toggle('fx-cursor-off', !state.cursorEnabled);
          showMiniToast(`Custom Cursor → ${state.cursorEnabled ? 'ON' : 'OFF'}`);
        },
      },

      // Themes
      { cat: 'THEMES', icon: '●', label: 'Theme → Doom Emerald (Default)', keys: 'theme doom green emerald', run: () => document.querySelector('[data-set-theme="doom"]')?.click() },
      { cat: 'THEMES', icon: '●', label: 'Theme → Crimson Alert', keys: 'theme crimson red', run: () => document.querySelector('[data-set-theme="crimson"]')?.click() },
      { cat: 'THEMES', icon: '●', label: 'Theme → Cobalt Night', keys: 'theme cobalt blue', run: () => document.querySelector('[data-set-theme="cobalt"]')?.click() },
      { cat: 'THEMES', icon: '●', label: 'Theme → Solar Amber', keys: 'theme solar amber gold', run: () => document.querySelector('[data-set-theme="solar"]')?.click() },

      // Quick actions
      { cat: 'ACTIONS', icon: '⧉', label: 'Copy Email Address', keys: 'copy email mail', run: () => copyClipboard('akhileshtribhavannishad1@gmail.com', 'Email copied!') },
      { cat: 'ACTIONS', icon: '⧉', label: 'Copy GitHub Profile Link', keys: 'copy github link repo', run: () => copyClipboard('https://github.com/akhileshtribhavannishad1-sketch', 'GitHub link copied!') },
      { cat: 'ACTIONS', icon: '⧉', label: 'Copy Phone / WhatsApp', keys: 'copy phone number whatsapp', run: () => copyClipboard('+91 8097852320', 'Phone number copied!') },
      {
        cat: 'ACTIONS',
        icon: '↻',
        label: 'Flip 3D Builders Access Pass',
        keys: 'flip pass qr id',
        run: () => {
          jump('id-pass');
          setTimeout(() => document.getElementById('flip-pass-btn')?.click(), 450);
        },
      },
      { cat: 'ACTIONS', icon: '↗', label: 'Open GitHub in New Tab', keys: 'open github profile', run: () => window.open('https://github.com/akhileshtribhavannishad1-sketch', '_blank', 'noopener,noreferrer') },
      { cat: 'ACTIONS', icon: '↗', label: 'Open LinkedIn in New Tab', keys: 'open linkedin', run: () => window.open('https://www.linkedin.com/in/akhilesh-nishad-11a6a93a8/', '_blank', 'noopener,noreferrer') },
    ];

    let filtered = commands.slice();
    let activeIdx = 0;

    function esc(s) {
      const d = document.createElement('div');
      d.textContent = s;
      return d.innerHTML;
    }

    function render() {
      const q = input.value.trim().toLowerCase();
      filtered = q
        ? commands.filter((c) => `${c.label} ${c.cat} ${c.keys}`.toLowerCase().includes(q))
        : commands.slice();
      activeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));

      if (!filtered.length) {
        list.innerHTML = `<li class="cmdk-empty mono">No matching commands for "${esc(input.value.trim())}"</li>`;
        return;
      }

      let lastCat = '';
      list.innerHTML = filtered
        .map((c, i) => {
          const head = c.cat !== lastCat ? `<li class="cmdk-cat mono">${esc(c.cat)}</li>` : '';
          lastCat = c.cat;
          const badge = c.status ? `<span class="cmdk-badge mono ${c.status() === 'ON' ? 'is-on' : ''}">${c.status()}</span>` : '';
          return `${head}<li role="option" aria-selected="${i === activeIdx}" class="cmdk-item ${i === activeIdx ? 'is-active' : ''}" data-cmdk-idx="${i}">
            <span class="cmdk-ico" aria-hidden="true">${c.icon}</span>
            <span class="cmdk-lbl">${esc(c.label)}</span>
            ${badge}
          </li>`;
        })
        .join('');

      const activeEl = list.querySelector('.cmdk-item.is-active');
      if (activeEl) activeEl.scrollIntoView({ block: 'nearest' });
    }

    function open() {
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');
      input.value = '';
      activeIdx = 0;
      render();
      setTimeout(() => input.focus(), 20);
    }

    function close() {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-locked');
    }

    function exec(idx) {
      const cmd = filtered[idx];
      if (!cmd) return;
      cmd.run();
      if (cmd.status) render();
      else close();
    }

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (modal.hidden) open();
        else close();
      } else if (e.key === 'Escape' && !modal.hidden) {
        close();
      }
    });

    if (trigger) trigger.addEventListener('click', open);
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-cmdk-close]')) close();
      const item = e.target.closest('[data-cmdk-idx]');
      if (item) exec(Number(item.getAttribute('data-cmdk-idx')));
    });

    input.addEventListener('input', () => {
      activeIdx = 0;
      render();
    });

    input.addEventListener('keydown', (e) => {
      if (!filtered.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % filtered.length;
        render();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
        render();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        exec(activeIdx);
      }
    });
  }

  function boot() {
    window.addEventListener('portfolio:theme', (e) => {
      state.theme = e.detail || 'doom';
    });
    const netCtrl = initParticleNetwork();
    applyFloatState();
    initCyberDecodeHeadings();
    initCommandPalette(netCtrl);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
