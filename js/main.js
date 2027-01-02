/**
 * AKHILESH // DEV — Doomsnight Cinema Interactive Engine
 * Features:
 *  - Live 3D perspective horizon wave canvas (mouse & scroll reactive)
 *  - Dynamic plasma comet cursor trail + click spark bursts
 *  - Custom magnetic reticle cursor + magnetic button pull
 *  - 4 live switchable cinema color themes (doom, crimson, cobalt, solar)
 *  - 3D double-sided flippable & PNG-downloadable Builders ID Pass
 *  - Live client-side PromptWar 2 PII sanitization sandbox (3 modes)
 *  - Opposing scroll-linked kinetic typography bands
 *  - Ctrl+K / ⌘K hacker command palette
 *  - Text scramble reveal, ScrollSpy, side rail, modals, clipboard toast, form
 */

(function () {
  'use strict';

  document.documentElement.classList.remove('no-js');

  const data = window.PORTFOLIO_DATA;
  if (!data) {
    console.error('Portfolio data missing.');
    return;
  }

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  const THEME_COLORS = {
    doom: { bg: '#030605', accent: '#00ff9d', accent2: '#00e0ff', rgb: [0, 255, 157], rgb2: [0, 224, 255] },
    crimson: { bg: '#070304', accent: '#ff2e51', accent2: '#ff8c00', rgb: [255, 46, 81], rgb2: [255, 140, 0] },
    cobalt: { bg: '#03060d', accent: '#00e5ff', accent2: '#5e7cff', rgb: [0, 229, 255], rgb2: [94, 124, 255] },
    solar: { bg: '#090603', accent: '#ffb703', accent2: '#ff5400', rgb: [255, 183, 3], rgb2: [255, 84, 0] },
  };

  let currentTheme = 'doom';

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
  }

  /* -------------------------------------------------------------------------
     Theme Switcher (4 Live Cinema Palettes)
  ------------------------------------------------------------------------- */
  function setTheme(name) {
    if (!THEME_COLORS[name]) return;
    currentTheme = name;
    document.documentElement.setAttribute('data-theme', name);
    const meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', THEME_COLORS[name].bg);

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-set-theme') === name);
    });

    window.dispatchEvent(new CustomEvent('portfolio:theme', { detail: name }));

    try {
      localStorage.setItem('akhilesh-theme', name);
    } catch {
      // Ignore storage errors
    }
    showToast(`Theme → ${name.toUpperCase()}`);
  }

  function initThemes() {
    try {
      const saved = localStorage.getItem('akhilesh-theme');
      if (saved && THEME_COLORS[saved]) {
        currentTheme = saved;
        document.documentElement.setAttribute('data-theme', saved);
        document.querySelectorAll('[data-set-theme]').forEach((btn) => {
          btn.classList.toggle('is-active', btn.getAttribute('data-set-theme') === saved);
        });
      }
    } catch {
      // Ignore
    }

    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-set-theme]');
      if (btn) setTheme(btn.getAttribute('data-set-theme'));
    });
  }

  /* -------------------------------------------------------------------------
     Toast Notification
  ------------------------------------------------------------------------- */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    const msg = document.getElementById('toast-message');
    if (!toast || !msg) return;
    msg.textContent = message;
    toast.hidden = false;
    void toast.offsetWidth;
    toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => {
        if (!toast.classList.contains('is-visible')) toast.hidden = true;
      }, 220);
    }, 2200);
  }

  /* -------------------------------------------------------------------------
     Clipboard Copy
  ------------------------------------------------------------------------- */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.left = '-9999px';
    document.body.appendChild(helper);
    helper.select();
    document.execCommand('copy');
    document.body.removeChild(helper);
  }

  function initCopyButtons() {
    document.addEventListener('click', async (event) => {
      const emailBtn = event.target.closest('.copy-email-btn');
      if (emailBtn) {
        const email = emailBtn.getAttribute('data-copy-email') || data.profile.email;
        try {
          await copyText(email);
          showToast('Email copied to clipboard!');
        } catch {
          showToast(email);
        }
        return;
      }

      const textBtn = event.target.closest('.copy-text-btn');
      if (textBtn) {
        event.preventDefault();
        event.stopPropagation();
        const val = textBtn.getAttribute('data-copy-text') || '';
        const label = textBtn.getAttribute('data-copy-label') || 'Copied to clipboard!';
        try {
          await copyText(val);
          showToast(label);
        } catch {
          showToast(val);
        }
      }
    });
  }

  /* -------------------------------------------------------------------------
     Render Dynamic Sections (With Bespoke Artwork Images)
  ------------------------------------------------------------------------- */
  function renderProjects(activeFilter = 'All', fromFilter = false) {
    const container = document.getElementById('projects-grid');
    if (!container) return;

    const filtered =
      activeFilter === 'All'
        ? data.projects
        : data.projects.filter((p) => p.categories.includes(activeFilter));

    container.innerHTML = filtered
      .map((project, idx) => {
        const featured = activeFilter === 'All' && idx === 0;
        const extUrl = project.repoUrl || project.profileUrl;
        const extLabel = project.repoUrl ? 'GitHub Repo ↗' : 'GitHub Profile ↗';
        const stackPreview = project.stack.slice(0, 4);

        const isAutomation = project.id === 'n8n-automation-suite';
        const autoOverlay = isAutomation
          ? `<svg class="auto-fx" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
               <defs>
                 <filter id="pGlow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
               </defs>
               <path id="n8n-path-top" class="auto-pulse" d="M86 356 C 210 356, 220 225, 340 225 C 460 225, 490 356, 640 356 C 790 356, 820 225, 940 225 C 1060 225, 1080 356, 1196 356" fill="none" stroke="#00ff9d" stroke-width="5" stroke-linecap="round" stroke-dasharray="110 210" filter="url(#pGlow)"/>
               <path id="n8n-path-bot" class="auto-pulse auto-pulse--delay" d="M86 356 C 210 356, 220 495, 340 495 C 460 495, 490 356, 640 356 C 790 356, 820 495, 940 495 C 1060 495, 1080 356, 1196 356" fill="none" stroke="#00e0ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="110 210" filter="url(#pGlow)"/>
               <circle r="9" fill="#ffffff" filter="url(#pGlow)">
                 <animateMotion dur="2.6s" repeatCount="indefinite" rotate="auto">
                   <mpath href="#n8n-path-top" />
                 </animateMotion>
               </circle>
               <circle r="9" fill="#9ff6ff" filter="url(#pGlow)">
                 <animateMotion dur="2.6s" begin="-1.3s" repeatCount="indefinite" rotate="auto">
                   <mpath href="#n8n-path-bot" />
                 </animateMotion>
               </circle>
               <circle class="auto-node" cx="340" cy="225" r="9" fill="#00ff9d" filter="url(#pGlow)"/>
               <circle class="auto-node auto-node--d" cx="340" cy="495" r="9" fill="#00e0ff" filter="url(#pGlow)"/>
               <circle class="auto-node" cx="640" cy="356" r="12" fill="#ffffff" filter="url(#pGlow)"/>
               <circle class="auto-node auto-node--d" cx="940" cy="225" r="9" fill="#00ff9d" filter="url(#pGlow)"/>
               <circle class="auto-node" cx="940" cy="495" r="9" fill="#00e0ff" filter="url(#pGlow)"/>
             </svg>`
          : '';

        return `
        <article class="proj-card ${featured ? 'proj-card--featured' : ''}${fromFilter ? ' is-filter-enter' : ''}" style="${fromFilter ? `--enter-delay: ${idx * 60}ms` : ''}">
          <div class="proj-card__media ${isAutomation ? 'proj-card__media--auto' : ''}">
            <img
              src="${escapeHtml(project.image)}"
              alt="${escapeHtml(project.title)}"
              class="proj-card__img"
              loading="lazy"
            />
            ${autoOverlay}
            <div class="proj-card__media-overlay"></div>
            <span class="proj-card__badge mono">${escapeHtml(project.badge)}</span>
            <span class="proj-idx-chip mono">${String(idx + 1).padStart(2, '0')}</span>
          </div>

          <div class="proj-card__body">
            <span class="proj-card__cats mono">${escapeHtml(project.categories.join(' / '))}</span>
            <h3 class="proj-card__title">${escapeHtml(project.title)}</h3>
            <p class="proj-card__summary">${escapeHtml(project.summary)}</p>

            <div class="tag-row">
              ${stackPreview.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
            </div>

            <div class="proj-card__foot">
              <button
                type="button"
                class="btn-primary btn-sm open-modal-btn"
                data-project-id="${escapeHtml(project.id)}"
              >
                View Details →
              </button>
              <a
                href="${escapeHtml(extUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="ext-link mono"
              >
                ${escapeHtml(extLabel)}
              </a>
            </div>
          </div>
        </article>
      `;
      })
      .join('');

    if (typeof window.__refreshProjImgs === 'function') window.__refreshProjImgs();
  }

  function renderOpenSource() {
    const container = document.getElementById('oss-grid');
    if (!container) return;
    const icons = [
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>',
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 10h8M8 14h5"/></svg>',
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>',
    ];
    container.innerHTML = data.openSource
      .map(
        (item, idx) => `
        <article class="oss-card reveal" style="--stagger: ${idx * 95}ms">
          <div class="oss-visual">
            <span class="oss-icon">${icons[idx % icons.length]}</span>
            <span class="oss-status mono"><i aria-hidden="true"></i> ACTIVE CONTRIBUTOR</span>
          </div>
          <div class="oss-top mono">
            <span class="oss-repo">${escapeHtml(item.repo)}</span>
            <span class="oss-org">${escapeHtml(item.org)}</span>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <span class="oss-role mono">${escapeHtml(item.role)}</span>
          <p>${escapeHtml(item.summary)}</p>
          <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="oss-link mono">
            VIEW REPOSITORY ↗
          </a>
        </article>
      `
      )
      .join('');
  }

  function renderSkills() {
    const container = document.getElementById('skills-grid');
    if (!container) return;
    container.innerHTML = data.skills
      .map(
        (group, idx) => `
        <article class="skill-card reveal" style="--stagger: ${idx * 80}ms">
          <span class="skill-code mono">${escapeHtml(group.code)}</span>
          <h3>${escapeHtml(group.category)}</h3>
          <div class="tag-row">
            ${group.items.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join('')}
          </div>
        </article>
      `
      )
      .join('');
  }

  function renderRoadmap() {
    const container = document.getElementById('roadmap-grid');
    if (!container || !Array.isArray(data.roadmap)) return;
    container.innerHTML = data.roadmap
      .map(
        (m, idx) => `
        <article class="road-card reveal" data-glow style="--stagger: ${idx * 100}ms">
          <span class="glow-outer" data-glow-outer aria-hidden="true"></span>
          <div class="road-top mono">
            <span class="road-phase">${escapeHtml(m.phase)}</span>
            <span class="road-status ${m.status === 'ACTIVE' ? 'road-status--active' : ''}">${escapeHtml(m.status)}</span>
          </div>
          <h4>${escapeHtml(m.title)}</h4>
          <p>${escapeHtml(m.desc)}</p>
        </article>
      `
      )
      .join('');
  }

  function renderCredentials(activeGroup = 'All', fromFilter = false) {
    const container = document.getElementById('credentials-grid');
    const totalEl = document.getElementById('cred-total');
    if (!container) return;

    const filtered =
      activeGroup === 'All'
        ? data.credentials
        : data.credentials.filter((c) => c.group === activeGroup);

    if (totalEl) totalEl.textContent = String(filtered.length).padStart(2, '0');

    container.innerHTML = filtered
      .map((cred, idx) => {
        const hasImg = Boolean(cred.image);
        const hasPdf = Boolean(cred.pdf);
        const isGold = Boolean(cred.gold);
        const isFeatured = Boolean(cred.featured);
        const cardCls = `cred-item reveal${isGold ? ' cred-item--gold' : ''}${isFeatured ? ' cred-item--winner' : ''}${hasImg || hasPdf ? ' cred-item--has-media' : ''}`;
        const thumb = hasImg
          ? `<button type="button" class="cred-thumb" data-cert-img="${escapeHtml(cred.image)}" data-cert-pdf="${escapeHtml(cred.pdf || '')}" data-cert-title="${escapeHtml(cred.title)}" data-cert-kicker="${escapeHtml(cred.issuer)} · ${escapeHtml(cred.date)}" aria-label="View certificate: ${escapeHtml(cred.title)}">
              <img src="${escapeHtml(cred.image)}" alt="${escapeHtml(cred.title)} certificate" loading="lazy" />
              <span class="cred-thumb__hint mono">VIEW ↗</span>
            </button>`
          : hasPdf
          ? `<button type="button" class="cred-gold-seal" data-cert-img="" data-cert-pdf="${escapeHtml(cred.pdf)}" data-cert-title="${escapeHtml(cred.title)}" data-cert-kicker="${escapeHtml(cred.issuer)} · ${escapeHtml(cred.date)}" aria-label="Open PDF certificate: ${escapeHtml(cred.title)}">
              <span class="cred-gold-seal__medal mono">GOLD</span>
              <span class="cred-gold-seal__score mono">${escapeHtml(cred.score || 'PDF')}</span>
              <span class="cred-gold-seal__cta mono">VIEW PDF ↗</span>
            </button>`
          : '';
        const actions =
          hasImg || hasPdf
            ? `<div class="cred-actions mono">
                <button type="button" class="cred-act-btn" data-cert-img="${escapeHtml(cred.image || '')}" data-cert-pdf="${escapeHtml(cred.pdf || '')}" data-cert-title="${escapeHtml(cred.title)}" data-cert-kicker="${escapeHtml(cred.issuer)} · ${escapeHtml(cred.date)}">${hasImg ? 'View Certificate ↗' : 'Open Official PDF ↗'}</button>
                ${hasPdf ? `<a href="${escapeHtml(cred.pdf)}" download class="cred-act-link">PDF ↓</a>` : ''}
              </div>`
            : '';
        return `
        <article class="${cardCls}" data-glow style="--stagger: ${Math.min(idx, 10) * 45}ms">
          <span class="glow-outer" data-glow-outer aria-hidden="true"></span>
          <div class="cred-badge-col">
            <span class="cred-num mono">${String(idx + 1).padStart(2, '0')}</span>
            <span class="cred-date mono">${escapeHtml(cred.date)}</span>
          </div>
          <div class="cred-main">
            <h3>${escapeHtml(cred.title)}</h3>
            <p class="cred-meta">${escapeHtml(cred.detail)} · ${escapeHtml(cred.issuer)}</p>
            <div class="cred-bottom-row">
              <span class="cred-type mono${isGold ? ' cred-type--gold' : ''}${isFeatured ? ' cred-type--winner' : ''}">${escapeHtml(cred.type)}</span>
              ${actions}
            </div>
          </div>
          ${thumb}
        </article>
      `;
      })
      .join('');

    if (fromFilter) {
      requestAnimationFrame(() => {
        container.querySelectorAll('.cred-item').forEach((el, i) => {
          el.classList.add('is-visible', 'is-filter-enter');
          el.style.setProperty('--enter-delay', `${Math.min(i, 10) * 38}ms`);
        });
      });
    }
  }

  function initCredentialFilters() {
    const bar = document.getElementById('cred-filters');
    if (!bar) return;
    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('.cred-filter');
      if (!btn) return;
      const group = btn.getAttribute('data-cred-filter') || 'All';
      bar.querySelectorAll('.cred-filter').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderCredentials(group, true);
    });
  }

  /* -------------------------------------------------------------------------
     LIVE PromptWar 2 Client-Side PII Sanitization Sandbox
  ------------------------------------------------------------------------- */
  function initPiiSandbox() {
    const input = document.getElementById('pii-input');
    const output = document.getElementById('pii-output');
    const countEl = document.getElementById('pii-count');
    const modeBtn = document.getElementById('pii-mode-btn');
    if (!input || !output || !countEl || !modeBtn) return;

    const modes = ['FULL MASK', 'PARTIAL MASK', 'PSEUDONYMIZE'];
    let modeIdx = 0;

    function runSanitizer() {
      const mode = modes[modeIdx];
      let text = escapeHtml(input.value);
      let count = 0;
      const seen = new Map();
      let seq = 1;

      function replaceEntity(match, label, partialFn) {
        count += 1;
        if (mode === 'FULL MASK') {
          return `<mark>[${label}_REDACTED]</mark>`;
        }
        if (mode === 'PARTIAL MASK') {
          return `<mark>${partialFn(match)}</mark>`;
        }
        const key = `${label}:${match.toLowerCase()}`;
        if (!seen.has(key)) seen.set(key, `${label}_${String(seq++).padStart(2, '0')}`);
        return `<mark>${seen.get(key)}</mark>`;
      }

      // Emails
      text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, (m) =>
        replaceEntity(m, 'EMAIL', (s) => `${s[0]}***@${s.split('@')[1]}`)
      );
      // Indian PAN
      text = text.replace(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g, (m) =>
        replaceEntity(m, 'PAN', (s) => `${s.slice(0, 2)}*****${s.slice(-2)}`)
      );
      // IPv4
      text = text.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (m) =>
        replaceEntity(m, 'IP', (s) => `${s.split('.')[0]}.***.***.${s.split('.')[3]}`)
      );
      // Phone numbers
      text = text.replace(/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, (m) =>
        replaceEntity(m, 'PHONE', (s) => `***-***-${s.replace(/\D/g, '').slice(-4)}`)
      );
      // Aadhaar-like 12-digit
      text = text.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, (m) =>
        replaceEntity(m, 'AADHAAR', (s) => `XXXX-XXXX-${s.replace(/\D/g, '').slice(-4)}`)
      );

      output.innerHTML = text || '<span style="opacity:0.45">Output will appear here...</span>';
      countEl.textContent = `${count} ${count === 1 ? 'ENTITY' : 'ENTITIES'} REDACTED`;
    }

    input.addEventListener('input', runSanitizer);
    modeBtn.addEventListener('click', () => {
      modeIdx = (modeIdx + 1) % modes.length;
      modeBtn.textContent = `MODE: ${modes[modeIdx]}`;
      runSanitizer();
    });
    runSanitizer();
  }

  /* -------------------------------------------------------------------------
     3D Flippable & PNG-Downloadable Builders ID Pass (with Real QR & Photo)
  ------------------------------------------------------------------------- */
  function initIdCard() {
    const card = document.getElementById('developer-id-card');
    const flipBtn = document.getElementById('flip-pass-btn');
    const downloadBtn = document.getElementById('download-pass-btn');
    const photoLink = document.getElementById('pass-photo-link');
    const qrLink = document.getElementById('pass-qr-link');
    if (!card) return;

    // Clicking the profile photo or QR code opens GitHub directly without dragging/flipping the card
    if (photoLink) {
      photoLink.addEventListener('pointerdown', (e) => e.stopPropagation());
      photoLink.addEventListener('click', (e) => e.stopPropagation());
    }
    if (qrLink) {
      qrLink.addEventListener('pointerdown', (e) => e.stopPropagation());
      qrLink.addEventListener('click', (e) => e.stopPropagation());
    }

    // Flip/drag physics are owned by js/lanyard-badge.js when #lanyard-stage is mounted
    if (!document.getElementById('lanyard-stage')) {
      let flipped = false;
      let isFlipping = false;
      let flipTimer = 0;

      function toggleFlip() {
        if (isFlipping) return;
        flipped = !flipped;
        isFlipping = true;
        clearTimeout(flipTimer);
        card.classList.remove('is-tilting', 'is-flipping-to-back', 'is-flipping-to-front');
        card.style.transform = '';
        void card.offsetWidth;
        card.classList.toggle('is-flipped', flipped);
        card.classList.add(flipped ? 'is-flipping-to-back' : 'is-flipping-to-front');
        flipTimer = window.setTimeout(() => {
          card.classList.remove('is-flipping-to-back', 'is-flipping-to-front');
          isFlipping = false;
        }, 740);
      }

      card.addEventListener('click', (e) => {
        if (e.target.closest('a[href]')) return;
        toggleFlip();
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleFlip();
        }
      });
      if (flipBtn) flipBtn.addEventListener('click', toggleFlip);
    }

    // Export high-resolution PNG ID card right in browser
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const theme = THEME_COLORS[currentTheme] || THEME_COLORS.doom;
        const c = document.createElement('canvas');
        c.width = 760;
        c.height = 920;
        const ctx = c.getContext('2d');

        // Background gradient
        const bg = ctx.createLinearGradient(0, 0, c.width, c.height);
        bg.addColorStop(0, '#0c1614');
        bg.addColorStop(0.55, theme.bg);
        bg.addColorStop(1, '#091214');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, c.width, c.height);

        // Glow accent
        const rad = ctx.createRadialGradient(580, 140, 20, 580, 140, 420);
        rad.addColorStop(0, `rgba(${theme.rgb.join(',')}, 0.28)`);
        rad.addColorStop(1, 'transparent');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, c.width, c.height);

        // Frame
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 4;
        ctx.strokeRect(24, 24, c.width - 48, c.height - 48);

        // Header
        ctx.fillStyle = '#9db5ab';
        ctx.font = '600 22px monospace';
        ctx.fillText('ACCESS PASS // 2026', 64, 118);
        ctx.fillStyle = theme.accent;
        ctx.textAlign = 'right';
        ctx.fillText('ATN-2030', c.width - 64, 118);
        ctx.textAlign = 'left';

        ctx.strokeStyle = `rgba(${theme.rgb.join(',')}, 0.35)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(64, 148);
        ctx.lineTo(c.width - 64, 148);
        ctx.stroke();

        // Portrait photo inside rounded glass slot (cropped cleanly to hide print border)
        const avatarImg = new Image();
        avatarImg.crossOrigin = 'anonymous';
        const qrImg = new Image();
        qrImg.crossOrigin = 'anonymous';

        function finishExport() {
          // Draw cropped portrait
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(64, 198, 150, 165, 22);
          ctx.clip();
          if (avatarImg.complete && avatarImg.naturalWidth > 0) {
            const iw = avatarImg.naturalWidth;
            const ih = avatarImg.naturalHeight;
            ctx.drawImage(avatarImg, iw * 0.08, ih * 0.07, iw * 0.84, ih * 0.86, 64, 198, 150, 165);
          } else {
            ctx.fillStyle = '#020404';
            ctx.fillRect(64, 198, 150, 165);
            ctx.fillStyle = theme.accent;
            ctx.font = '800 66px sans-serif';
            ctx.fillText('AN', 92, 304);
          }
          ctx.restore();
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(64, 198, 150, 165, 22);
          ctx.stroke();

          // Real scannable QR code in bottom right
          if (qrImg.complete && qrImg.naturalWidth > 0) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(c.width - 178, 764, 114, 114);
            ctx.drawImage(qrImg, c.width - 174, 768, 106, 106);
          }

          const link = document.createElement('a');
          link.download = 'akhilesh-developer-pass-2030.png';
          link.href = c.toDataURL('image/png');
          link.click();
          showToast('Pass downloaded w/ Photo & QR!');
        }

        // Badge + Name
        ctx.fillStyle = theme.accent;
        ctx.fillRect(248, 206, 224, 34);
        ctx.fillStyle = '#030605';
        ctx.font = '700 18px monospace';
        ctx.fillText('BUILDER · LEVEL 01', 262, 229);

        ctx.fillStyle = '#f0f5f2';
        ctx.font = '700 44px sans-serif';
        ctx.fillText('Akhilesh Tribhavan', 248, 294);
        ctx.fillText('Nishad', 248, 346);

        // Rows
        const rows = [
          ['TRACK', 'CSE · DS & AI/ML'],
          ['CAMPUS', 'ADYPU × NIAT, PUNE'],
          ['MISSION', 'GSoC 2027'],
          ['PHONE', data.profile.phone],
          ['EMAIL', data.profile.email],
        ];
        let y = 450;
        rows.forEach(([k, v]) => {
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.beginPath();
          ctx.moveTo(64, y - 34);
          ctx.lineTo(c.width - 64, y - 34);
          ctx.stroke();
          ctx.fillStyle = '#627b71';
          ctx.font = '600 18px monospace';
          ctx.fillText(k, 64, y + 6);
          ctx.fillStyle = k === 'MISSION' ? theme.accent : '#f0f5f2';
          ctx.font = '700 22px monospace';
          ctx.textAlign = 'right';
          ctx.fillText(v, c.width - 64, y + 6);
          ctx.textAlign = 'left';
          y += 72;
        });

        // Barcode
        let bx = 64;
        const widths = [8, 3, 6, 12, 3, 6, 3, 9, 6, 12, 3, 8, 6, 4, 10, 6, 4, 8, 4, 6];
        ctx.fillStyle = '#f0f5f2';
        widths.forEach((w) => {
          ctx.fillRect(bx, 800, w, 58);
          bx += w + 6;
        });

        let loaded = 0;
        const onLoad = () => {
          loaded += 1;
          if (loaded === 2) finishExport();
        };
        avatarImg.onload = onLoad;
        avatarImg.onerror = onLoad;
        qrImg.onload = onLoad;
        qrImg.onerror = onLoad;
        avatarImg.src = 'assets/profile.jpg';
        qrImg.src = 'assets/github-qr.svg';
      });
    }
  }

  /* -------------------------------------------------------------------------
     Project Filters & Case-Study Modal
  ------------------------------------------------------------------------- */
  function initFiltersAndModal() {
    const filterBar = document.getElementById('project-filters');
    if (filterBar) {
      filterBar.addEventListener('click', (event) => {
        const btn = event.target.closest('.filter-btn');
        if (!btn) return;
        const filter = btn.getAttribute('data-filter') || 'All';
        filterBar.querySelectorAll('.filter-btn').forEach((tab) => {
          const active = tab === btn;
          tab.classList.toggle('is-active', active);
          tab.setAttribute('aria-selected', String(active));
        });
        renderProjects(filter, true);
      });
    }

    const modal = document.getElementById('project-modal');
    const closeBtn = document.getElementById('modal-close');
    if (!modal || !closeBtn) return;

    let lastFocused = null;

    function openModal(id) {
      const project = data.projects.find((p) => p.id === id);
      if (!project) return;
      lastFocused = document.activeElement;

      document.getElementById('modal-badge').textContent = `${project.badge} · ${project.categories.join(' / ')}`;
      document.getElementById('modal-title').textContent = project.title;
      document.getElementById('modal-subtitle').textContent = project.subtitle;
      document.getElementById('modal-problem').textContent = project.problem;
      document.getElementById('modal-architecture').textContent = project.architecture;
      document.getElementById('modal-status').textContent = project.statusNote;

      const img = document.getElementById('modal-image');
      if (img) {
        img.src = project.image;
        img.alt = project.title;
      }

      document.getElementById('modal-metrics').innerHTML = project.metrics
        .map(
          (m) => `
          <div class="metric-box">
            <span class="metric-box__label mono">${escapeHtml(m.label)}</span>
            <span class="metric-box__value">${escapeHtml(m.value)}</span>
          </div>
        `
        )
        .join('');

      document.getElementById('modal-features').innerHTML = project.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('');
      document.getElementById('modal-stack').innerHTML = project.stack.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join('');

      const url = project.repoUrl || project.profileUrl;
      const lbl = project.repoUrl ? project.repoLabel : project.profileLabel;
      document.getElementById('modal-actions').innerHTML = `
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm">${escapeHtml(lbl)} ↗</a>
        <button type="button" class="btn-line btn-sm" data-close-modal>CLOSE</button>
      `;

      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-locked');
      closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-locked');
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }

    window.__openProjectModal = openModal;

    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('.open-modal-btn');
      if (trigger) {
        openModal(trigger.getAttribute('data-project-id'));
        return;
      }
      if (event.target.closest('[data-close-modal]') || event.target.closest('#modal-close')) {
        closeModal();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeModal();
    });
  }

  /* -------------------------------------------------------------------------
     Scroll Engine: Progress Rail, Kinetic Bands, Parallax, Chapter HUD, BTT
  ------------------------------------------------------------------------- */
  function initScrollAndNav() {
    const header = document.getElementById('site-header');
    const progress = document.getElementById('scroll-progress');
    const rowA = document.getElementById('kinetic-row-a');
    const rowB = document.getElementById('kinetic-row-b');
    const heroMedia = document.getElementById('hero-media');
    const hudSection = document.getElementById('hud-section');
    const bttBtn = document.getElementById('btt-btn');
    const bttRing = document.getElementById('btt-ring');
    const navLinks = Array.from(document.querySelectorAll('.nav-link, .drawer-link, .rail-dot'));
    const sections = Array.from(document.querySelectorAll('main section[id]'));

    const RING_CIRC = 119.38;
    const sectionNames = {
      top: 'HOME',
      gravity: 'ORBIT',
      'scroll-reveal': 'HORIZON',
      about: 'ABOUT',
      'id-pass': 'ID PASS',
      'ai-agent': 'AI AGENT',
      projects: 'PROJECTS',
      achievements: 'ACHIEVEMENTS',
      'open-source': 'OPEN SOURCE',
      skills: 'SKILLS',
      credentials: 'CREDENTIALS',
      contact: 'CONTACT',
      signature: 'SIGNATURE',
    };

    const heroLeft = document.querySelector('.hero__left');
    const hero3d = document.querySelector('.hero__3d-stage');
    const passWrap = document.getElementById('lanyard-stage') ? null : document.querySelector('.hero__pass-col');
    const glowA = document.querySelector('.scene__glow--a');
    const glowB = document.querySelector('.scene__glow--b');
    let projImgs = Array.from(document.querySelectorAll('.proj-card__img'));
    window.__refreshProjImgs = () => {
      projImgs = Array.from(document.querySelectorAll('.proj-card__img'));
    };

    let lastY = window.scrollY;
    let ticking = false;
    let skewSettleTimer = 0;
    function onScroll() {
      try {
        const y = window.scrollY;
        const vel = Math.max(-22, Math.min(22, (y - lastY) * 0.16));
        lastY = y;

        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const pct = maxScroll > 0 ? Math.min(Math.max(y / maxScroll, 0), 1) : 0;

        if (progress) progress.style.width = `${(pct * 100).toFixed(2)}%`;
        if (header) header.classList.toggle('is-scrolled', y > 16);

        if (bttBtn) bttBtn.classList.toggle('is-shown', y > 320);
        if (bttRing) bttRing.style.strokeDashoffset = String((RING_CIRC * (1 - pct)).toFixed(2));

        // Opposing kinetic bands always track scroll position cleanly
        if (rowA) rowA.style.transform = `translate3d(${(-y * 0.24).toFixed(1)}px, 0, 0) skewX(${(-vel * 0.5).toFixed(2)}deg)`;
        if (rowB) rowB.style.transform = `translate3d(${(-240 + y * 0.2).toFixed(1)}px, 0, 0) skewX(${(vel * 0.5).toFixed(2)}deg)`;
        if (skewSettleTimer) clearTimeout(skewSettleTimer);
        skewSettleTimer = setTimeout(() => {
          const sy = window.scrollY;
          if (rowA) rowA.style.transform = `translate3d(${(-sy * 0.24).toFixed(1)}px, 0, 0) skewX(0deg)`;
          if (rowB) rowB.style.transform = `translate3d(${(-240 + sy * 0.2).toFixed(1)}px, 0, 0) skewX(0deg)`;
        }, 110);

        // Dramatic Hero split & depth parallax
        if (y < window.innerHeight * 1.15) {
          const hp = Math.min(y / Math.max(window.innerHeight, 1), 1);
          if (heroLeft) {
            heroLeft.style.transform = `translate3d(0, ${(hp * -56).toFixed(1)}px, 0) scale(${(1 - hp * 0.05).toFixed(3)})`;
            heroLeft.style.opacity = String(Math.max(0.2, 1 - hp * 0.85));
          }
          if (hero3d) {
            hero3d.style.transform = `translate3d(0, ${(hp * 72).toFixed(1)}px, 0) scale(${(1 + hp * 0.12).toFixed(3)})`;
          }
        } else {
          if (heroLeft) {
            heroLeft.style.transform = 'translate3d(0, -56.0px, 0) scale(0.950)';
            heroLeft.style.opacity = '0.2';
          }
          if (hero3d) {
            hero3d.style.transform = 'translate3d(0, 72.0px, 0) scale(1.120)';
          }
        }

        // Background ambient glow drift across entire page
        if (glowA) glowA.style.transform = `translate3d(${(-pct * 320).toFixed(1)}px, ${(pct * 260).toFixed(1)}px, 0)`;
        if (glowB) glowB.style.transform = `translate3d(${(pct * 300).toFixed(1)}px, ${(-pct * 220).toFixed(1)}px, 0)`;

        // Subtle float on Builders Pass as it scrolls across viewport
        if (passWrap) {
          const pr = passWrap.getBoundingClientRect();
          const pNorm = (pr.top + pr.height * 0.5 - window.innerHeight * 0.5) / Math.max(window.innerHeight, 1);
          passWrap.style.transform = `translate3d(0, ${(pNorm * 26).toFixed(1)}px, 0)`;
        }

        // Inner vertical parallax drift on project cover images
        projImgs.forEach((img) => {
          const card = img.parentElement;
          if (!card) return;
          const r = card.getBoundingClientRect();
          if (r.bottom < -60 || r.top > window.innerHeight + 60) return;
          const norm = (r.top + r.height * 0.5 - window.innerHeight * 0.5) / Math.max(window.innerHeight, 1);
          img.style.transform = `scale(1.1) translate3d(0, ${(norm * -18).toFixed(1)}px, 0)`;
        });

        if (heroMedia) {
          heroMedia.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`;
          heroMedia.style.opacity = String(Math.max(0.14, 0.48 - pct * 0.55));
        }

        const spy = y + 180;
        let activeId = 'top';
        let activeIdx = 0;
        for (let i = 0; i < sections.length; i += 1) {
          const sec = sections[i];
          if (sec.offsetTop <= spy && sec.offsetTop + sec.offsetHeight > spy) {
            activeId = sec.id;
            activeIdx = i;
            break;
          }
        }
        if (hudSection) {
          hudSection.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(sections.length).padStart(2, '0')} · ${sectionNames[activeId] || activeId.toUpperCase()}`;
        }
        navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${activeId}`));
      } finally {
        ticking = false;
      }
    }

    if (bttBtn) {
      bttBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          requestAnimationFrame(onScroll);
          ticking = true;
        }
      },
      { passive: true }
    );
    onScroll();

    const toggle = document.getElementById('nav-toggle');
    const drawer = document.getElementById('mobile-drawer');
    const closeBtn = document.getElementById('drawer-close');
    const backdrop = document.getElementById('drawer-backdrop');

    function setDrawer(open) {
      if (!drawer || !backdrop || !toggle) return;
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      backdrop.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('is-locked', open);
    }

    if (toggle) toggle.addEventListener('click', () => setDrawer(true));
    if (closeBtn) closeBtn.addEventListener('click', () => setDrawer(false));
    if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
    document.querySelectorAll('.drawer-link').forEach((l) => l.addEventListener('click', () => setDrawer(false)));
  }

  /* -------------------------------------------------------------------------
     DYNAMIC MOUSE PLASMA TRAIL + CLICK SPARK BURSTS + MAGNETIC BUTTONS
  ------------------------------------------------------------------------- */
  function initDynamicMouse() {
    if (!finePointer || prefersReducedMotion) return;

    const trailCanvas = document.getElementById('cursor-trail-canvas');
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    const spotlight = document.getElementById('mouse-spotlight');

    const ctx = trailCanvas ? trailCanvas.getContext('2d') : null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      if (trailCanvas) {
        trailCanvas.width = width;
        trailCanvas.height = height;
      }
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let mx = width * 0.5;
    let my = height * 0.35;
    let rx = mx;
    let ry = my;
    let started = false;

    const trail = [];
    const sparks = [];
    const ripples = [];
    const embers = [];
    const cursorLabel = document.getElementById('cursor-label');
    let boltTick = 0;
    let lastMx = mx;
    let lastMy = my;
    let tiltDeg = 0;
    let ringScale = 1;

    function getCursorState(target) {
      if (!target || typeof target.closest !== 'function') return { cls: '', label: '' };
      if (target.closest('input, textarea')) return { cls: 'is-text', label: '' };
      if (target.closest('#hero-3d-canvas, #about-3d-canvas')) return { cls: 'is-3d', label: 'ORBIT' };
      if (target.closest('#asteroid-planet-root') && !target.closest('button, a')) return { cls: 'is-3d', label: 'GRAB' };
      if (target.closest('#particle-agent-stage') && !target.closest('button')) return { cls: 'is-3d', label: 'PULSE' };
      if (target.closest('#pass-photo-link, #pass-qr-link')) return { cls: 'is-hover has-label', label: 'GITHUB' };
      if (target.closest('#download-pass-btn')) return { cls: 'is-hover has-label', label: 'SAVE' };
      if (target.closest('#flip-pass-btn, #developer-id-card')) return { cls: 'is-hover has-label', label: 'FLIP' };
      if (target.closest('.copy-email-btn, .copy-text-btn')) return { cls: 'is-hover has-label', label: 'COPY' };
      if (target.closest('.open-modal-btn')) return { cls: 'is-hover has-label', label: 'VIEW' };
      if (target.closest('.term-chip')) return { cls: 'is-hover has-label', label: 'RUN' };
      if (target.closest('.soc-card--phone a[href^="tel:"]')) return { cls: 'is-hover has-label', label: 'CALL' };
      if (target.closest('.proj-card')) return { cls: 'is-hover has-label', label: 'VIEW' };
      if (target.closest('a, button')) return { cls: 'is-hover has-label', label: 'OPEN' };
      return { cls: '', label: '' };
    }

    let lastCls = '';
    let lastLabel = '';
    let canvasDirty = false;
    let rafActive = false;
    let lastTickMs = 0;

    const ensureLoop = () => {
      if (!rafActive) {
        rafActive = true;
        lastTickMs = performance.now();
        requestAnimationFrame(tick);
      }
    };

    document.addEventListener(
      'pointermove',
      (e) => {
        mx = e.clientX;
        my = e.clientY;
        if (!started) {
          document.body.classList.add('has-cursor');
          rx = mx;
          ry = my;
          started = true;
        }
        // Instant hardware-locked GPU positioning for the hexagram glyph (zero 1-frame delay!)
        if (dot) dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;

        trail.push({ x: mx, y: my, life: 1 });
        if (trail.length > 16) trail.shift();

        const moveSpeed = Math.hypot(mx - lastMx, my - lastMy);
        if (moveSpeed > 9 && embers.length < 28) {
          embers.push({
            x: mx + (Math.random() - 0.5) * 10,
            y: my + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 1.1 - (mx - lastMx) * 0.03,
            vy: (Math.random() - 0.5) * 1.1 - (my - lastMy) * 0.03,
            life: 0.75 + Math.random() * 0.2,
            r: 0.9 + Math.random() * 1.4,
            star: Math.random() < 0.35,
          });
        }

        if (spotlight) {
          spotlight.style.setProperty('--mx', `${mx}px`);
          spotlight.style.setProperty('--my', `${my}px`);
        }

        const st = getCursorState(e.target);
        if (st.cls !== lastCls) {
          lastCls = st.cls;
          if (ring) {
            ring.classList.toggle('is-hover', st.cls.includes('is-hover'));
            ring.classList.toggle('has-label', st.cls.includes('has-label'));
            ring.classList.toggle('is-3d', st.cls.includes('is-3d'));
            ring.classList.toggle('is-text', st.cls.includes('is-text'));
          }
          if (dot) {
            dot.classList.toggle('is-hover', st.cls.includes('is-hover'));
            dot.classList.toggle('is-3d', st.cls.includes('is-3d'));
            dot.classList.toggle('is-text', st.cls.includes('is-text'));
          }
        }
        if (cursorLabel && st.label !== lastLabel) {
          lastLabel = st.label;
          cursorLabel.textContent = st.label;
        }
        ensureLoop();
      },
      { passive: true }
    );

    // Press-and-hold energy charge + explosive release discharge
    let charging = false;
    let chargeAmt = 0;

    function emitBurst(x, y, power) {
      const count = Math.round(16 + power * 14);
      ripples.push({ x, y, r: 8, life: 1, triple: power > 0.35 });
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const spd = (2.6 + Math.random() * 5.4) * (1 + power * 0.65);
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 1,
          size: (1.8 + Math.random() * 2.4) * (1 + power * 0.3),
        });
      }
    }

    document.addEventListener('pointerdown', (e) => {
      if (ring) ring.classList.add('is-down');
      charging = true;
      chargeAmt = 0;
      emitBurst(e.clientX, e.clientY, 0);
      ensureLoop();
    });
    document.addEventListener('pointerup', (e) => {
      if (ring) ring.classList.remove('is-down');
      if (charging && chargeAmt > 0.28) {
        emitBurst(e.clientX, e.clientY, chargeAmt);
      }
      charging = false;
      chargeAmt = 0;
      ensureLoop();
    });

    // Magnetic buttons
    document.querySelectorAll('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    });

    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - (lastTickMs || now)) / 1000));
      lastTickMs = now;
      const f = dt * 60;

      lastMx = mx;
      lastMy = my;

      const ringLerp = 1 - Math.exp(-18 * dt);
      rx += (mx - rx) * ringLerp;
      ry += (my - ry) * ringLerp;
      boltTick += f;

      if (ring) ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%)`;

      const hasFx = trail.length > 0 || embers.length > 0 || ripples.length > 0 || sparks.length > 0 || charging;
      if (ctx && (hasFx || canvasDirty)) {
        ctx.clearRect(0, 0, width, height);
        canvasDirty = hasFx;
        const palette = THEME_COLORS[currentTheme] || THEME_COLORS.doom;

        // Live press-and-hold energy charge ring
        if (charging) {
          chargeAmt = Math.min(1, chargeAmt + 0.025 * f);
          const cr = 52 - chargeAmt * 24;
          ctx.beginPath();
          ctx.arc(mx, my, cr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeAmt);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.5 + chargeAmt * 0.45).toFixed(3)})`;
          ctx.lineWidth = 1.6 + chargeAmt * 1.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Ultra-premium forked Doomsnight lightning bolt (3-layer etched optical core + micro-branches)
        if (trail.length > 1) {
          const pts = [];
          for (let i = 0; i < trail.length; i += 1) {
            const p = trail[i];
            const isHead = i === trail.length - 1;
            const jitter = isHead ? 0 : (1 - i / trail.length) * 5.8;
            const seed = Math.sin((i * 23.1 + boltTick * 0.9) * 1.4);
            const seed2 = Math.cos((i * 13.7 + boltTick * 1.1) * 1.6);
            pts.push({ x: p.x + seed * jitter, y: p.y + seed2 * jitter, life: p.life });
          }

          const headLife = pts[pts.length - 1].life;
          const traceBolt = () => {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
          };

          // Soft ambient ice-blue bloom
          traceBolt();
          ctx.strokeStyle = `rgba(130, 184, 246, ${(headLife * 0.28).toFixed(3)})`;
          ctx.lineWidth = 8.5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          // Crisp outer steel-blue stroke halo
          traceBolt();
          ctx.strokeStyle = `rgba(110, 162, 224, ${(headLife * 0.7).toFixed(3)})`;
          ctx.lineWidth = 4.4;
          ctx.stroke();

          // Thin dark slate inner casing (precision etched bolt look)
          traceBolt();
          ctx.strokeStyle = `rgba(14, 28, 48, ${(headLife * 0.92).toFixed(3)})`;
          ctx.lineWidth = 3.0;
          ctx.stroke();

          // Razor-sharp pure white lightning core
          traceBolt();
          ctx.strokeStyle = `rgba(255, 255, 255, ${(headLife * 0.98).toFixed(3)})`;
          ctx.lineWidth = 1.45;
          ctx.stroke();

          // Delicate forked micro-arcs branching off the main bolt
          if (pts.length > 6 && headLife > 0.35) {
            ctx.lineWidth = 0.85;
            for (let b = 3; b < pts.length - 3; b += 5) {
              const p = pts[b];
              const ang = Math.sin(boltTick * 0.7 + b * 4.3) * 1.1;
              const len = 7 + Math.abs(Math.cos(boltTick + b)) * 12;
              const mx1 = p.x + Math.cos(ang) * len * 0.5 + Math.sin(boltTick * 1.9 + b) * 3;
              const my1 = p.y + Math.sin(ang) * len * 0.5 + Math.cos(boltTick * 1.7 + b) * 3;
              const ex = p.x + Math.cos(ang) * len;
              const ey = p.y + Math.sin(ang) * len;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(mx1, my1);
              ctx.lineTo(ex, ey);
              ctx.strokeStyle = `rgba(214, 236, 255, ${(headLife * 0.52).toFixed(3)})`;
              ctx.stroke();
            }
          }
        }

        for (let i = trail.length - 1; i >= 0; i -= 1) {
          trail[i].life -= 0.048 * f;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }

        // Delicate ice-white plasma dust embers & twinkling 4-point star sparkles
        const emberDrag = Math.pow(0.96, f);
        for (let i = embers.length - 1; i >= 0; i -= 1) {
          const e = embers[i];
          e.x += e.vx * f;
          e.y += e.vy * f;
          e.vx *= emberDrag;
          e.vy *= emberDrag;
          e.life -= 0.025 * f;
          if (e.life <= 0) {
            embers.splice(i, 1);
            continue;
          }
          if (e.star) {
            const sr = e.r * 3.1 * e.life;
            ctx.strokeStyle = `rgba(255, 255, 255, ${(e.life * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(e.x - sr, e.y);
            ctx.lineTo(e.x + sr, e.y);
            ctx.moveTo(e.x, e.y - sr);
            ctx.lineTo(e.x, e.y + sr);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.r * e.life, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(226, 242, 255, ${(e.life * 0.68).toFixed(3)})`;
            ctx.fill();
          }
        }

        // Harmonic click shockwave ripples (triple ring on charged release!)
        for (let i = ripples.length - 1; i >= 0; i -= 1) {
          const rp = ripples[i];
          rp.r += (rp.triple ? 5.2 : 3.9) * f;
          rp.life -= 0.032 * f;
          if (rp.life <= 0) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(rp.life * 0.88).toFixed(3)})`;
          ctx.lineWidth = 1.6 * rp.life;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 1.38, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${palette.rgb2.join(',')}, ${(rp.life * 0.48).toFixed(3)})`;
          ctx.lineWidth = 1.15 * rp.life;
          ctx.stroke();

          if (rp.triple) {
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r * 1.82, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${palette.rgb.join(',')}, ${(rp.life * 0.36).toFixed(3)})`;
            ctx.lineWidth = 1.0 * rp.life;
            ctx.stroke();
          }
        }

        // Velocity-stretched directional electric needle sparks
        const sparkDrag = Math.pow(0.935, f);
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          const tx = s.x - s.vx * 2.1;
          const ty = s.y - s.vy * 2.1;
          s.x += s.vx * f;
          s.y += s.vy * f;
          s.vx *= sparkDrag;
          s.vy *= sparkDrag;
          s.life -= 0.03 * f;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(s.x, s.y);
          ctx.strokeStyle = `rgba(${palette.rgb2.join(',')}, ${(s.life * 0.85).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, s.size * 0.72 * s.life);
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.52 * s.life, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${s.life.toFixed(2)})`;
          ctx.fill();
        }
      }

      const ringMoving = Math.abs(mx - rx) > 0.25 || Math.abs(my - ry) > 0.25;
      if (hasFx || canvasDirty || ringMoving) {
        requestAnimationFrame(tick);
      } else {
        rafActive = false;
      }
    }
  }

  /* -------------------------------------------------------------------------
     Live 3D Perspective Reactor Horizon Wave Canvas
  ------------------------------------------------------------------------- */
  function initReactorCanvas() {
    const canvas = document.getElementById('reactor-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let mouseNormX = 0;
    let mouseNormY = 0;
    let t = 0;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener(
      'pointermove',
      (e) => {
        mouseNormX = (e.clientX / w - 0.5) * 2;
        mouseNormY = (e.clientY / h - 0.5) * 2;
      },
      { passive: true }
    );

    let rRaf = 0;
    let lastDraw = 0;
    function draw(now) {
      if (document.hidden || window.scrollY > window.innerHeight * 1.25) {
        rRaf = 0;
        lastDraw = 0;
        return;
      }
      rRaf = requestAnimationFrame(draw);
      if (lastDraw && now - lastDraw < 32) return; // smooth ~30fps ambient perspective grid
      const dt = lastDraw ? Math.min(0.08, Math.max(0.01, (now - lastDraw) / 1000)) : 0.033;
      lastDraw = now;
      t += dt * 0.7;
      ctx.clearRect(0, 0, w, h);

      const palette = THEME_COLORS[currentTheme] || THEME_COLORS.doom;
      const horizonY = h * 0.58 + mouseNormY * 18;
      const centerX = w * 0.5 + mouseNormX * 42;

      // Perspective radiating lines
      ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i += 1) {
        ctx.beginPath();
        ctx.moveTo(centerX + i * 38, horizonY);
        ctx.lineTo(centerX + i * 240, h + 40);
        ctx.strokeStyle = `rgba(${palette.rgb.join(',')}, 0.12)`;
        ctx.stroke();
      }

      // Scrolling horizontal depth wave lines
      const rows = 14;
      for (let r = 0; r < rows; r += 1) {
        const phase = ((r + (t * 1.4)) % rows) / rows;
        const y = horizonY + Math.pow(phase, 2.2) * (h - horizonY + 30);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.strokeStyle = `rgba(${palette.rgb2.join(',')}, ${(phase * 0.22).toFixed(3)})`;
        ctx.stroke();
      }
    }

    const wakeReactor = () => {
      if (!rRaf && !document.hidden && window.scrollY <= window.innerHeight * 1.25) {
        rRaf = requestAnimationFrame(draw);
      }
    };
    window.addEventListener('scroll', wakeReactor, { passive: true });
    document.addEventListener('visibilitychange', wakeReactor);
    wakeReactor();
  }

  /* -------------------------------------------------------------------------
     Headline Scramble Reveal + Typing Roles + Counters + Contact Form
  ------------------------------------------------------------------------- */
  function initScramble() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*';
    document.querySelectorAll('.scramble-text').forEach((el) => {
      const target = el.getAttribute('data-final') || el.textContent;
      let id = 0;
      function run() {
        if (id) clearInterval(id);
        let step = 0;
        id = setInterval(() => {
          el.textContent = target
            .split('')
            .map((ch, i) => (i < step ? ch : chars[Math.floor(Math.random() * chars.length)]))
            .join('');
          step += 0.45;
          if (step >= target.length) {
            el.textContent = target;
            clearInterval(id);
            id = 0;
          }
        }, 28);
      }
      run();
      el.addEventListener('pointerenter', run);
    });
  }

  function initTypingRoles() {
    const el = document.getElementById('typed-role');
    if (!el) return;
    const roles = data.profile.roles;
    let r = 0;
    let c = roles[0].length;
    let del = true;
    function tick() {
      const word = roles[r];
      if (del) {
        c -= 1;
        el.textContent = word.slice(0, c);
        if (c <= 0) {
          del = false;
          r = (r + 1) % roles.length;
          setTimeout(tick, 220);
          return;
        }
        setTimeout(tick, 30);
      } else {
        c += 1;
        el.textContent = word.slice(0, c);
        if (c >= word.length) {
          del = true;
          setTimeout(tick, 2000);
          return;
        }
        setTimeout(tick, 55);
      }
    }
    setTimeout(tick, 1800);
  }

  function initRevealAndCounters() {
    const reveals = Array.from(document.querySelectorAll('.reveal'));
    const counters = Array.from(document.querySelectorAll('[data-counter]'));

    function markVisible(el) {
      if (!el || el.classList.contains('is-visible')) return;
      el.classList.add('is-visible');
      // Clear stagger delay after entrance so hover transitions stay instant
      setTimeout(() => {
        el.style.setProperty('--stagger', '0ms');
      }, 950);
    }

    function animateCounter(el) {
      if (!el || el.dataset.counterDone) return;
      el.dataset.counterDone = '1';
      const target = Number(el.getAttribute('data-counter'));
      const suffix = el.getAttribute('data-suffix') || '';
      const start = target > 100 ? target - 25 : 0;
      const t0 = performance.now();
      function step(now) {
        const p = Math.min((now - t0) / 800, 1);
        el.textContent = `${Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)))}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = `${target}${suffix}`;
      }
      requestAnimationFrame(step);
    }

    if (!('IntersectionObserver' in window)) {
      reveals.forEach(markVisible);
      counters.forEach(animateCounter);
      return;
    }

    const rObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            markVisible(e.target);
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '80px 0px -10px 0px' }
    );
    reveals.forEach((el) => rObs.observe(el));

    const cObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          animateCounter(e.target);
          obs.unobserve(e.target);
        });
      },
      { threshold: 0.05, rootMargin: '60px 0px' }
    );
    counters.forEach((el) => cObs.observe(el));

    // Scroll & viewport fallback so elements scrolled into or past view never stay stuck at opacity: 0
    let sweepRaf = 0;
    function revealInOrAboveViewport() {
      sweepRaf = 0;
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      for (let i = 0; i < reveals.length; i += 1) {
        const el = reveals[i];
        if (el.classList.contains('is-visible')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 80) {
          markVisible(el);
          rObs.unobserve(el);
        }
      }
      for (let i = 0; i < counters.length; i += 1) {
        const el = counters[i];
        if (el.dataset.counterDone) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh + 60) {
          animateCounter(el);
          cObs.unobserve(el);
        }
      }
    }

    function scheduleSweep() {
      if (!sweepRaf) sweepRaf = requestAnimationFrame(revealInOrAboveViewport);
    }

    window.addEventListener('scroll', scheduleSweep, { passive: true });
    window.addEventListener('resize', scheduleSweep, { passive: true });
    window.addEventListener('hashchange', scheduleSweep, { passive: true });
    window.addEventListener('load', scheduleSweep, { passive: true });
    revealInOrAboveViewport();
    setTimeout(revealInOrAboveViewport, 1200);
    setTimeout(revealInOrAboveViewport, 2800);
  }

  function initContactForm() {
    const form = document.getElementById('contact-form');
    const statusBox = document.getElementById('form-status');
    const mailtoLink = document.getElementById('mailto-fallback');
    if (!form) return;

    const fields = {
      name: document.getElementById('contact-name'),
      email: document.getElementById('contact-email'),
      subject: document.getElementById('contact-subject'),
      message: document.getElementById('contact-message'),
    };

    function updateMailto() {
      if (!mailtoLink) return;
      const subject = encodeURIComponent(fields.subject.value.trim() || 'Portfolio Inquiry');
      const body = encodeURIComponent(
        `Hi Akhilesh,\n\n${fields.message.value.trim() || 'I would love to connect.'}\n\n— ${fields.name.value.trim() || 'Visitor'} (${fields.email.value.trim() || 'no email'})`
      );
      mailtoLink.setAttribute('href', `mailto:${data.profile.email}?subject=${subject}&body=${body}`);
    }

    Object.values(fields).forEach((f) => {
      f.addEventListener('input', () => {
        f.classList.remove('is-invalid');
        const err = document.getElementById(`error-${f.name}`);
        if (err) err.textContent = '';
        updateMailto();
      });
    });

    // Live Production n8n Webhook URL (also supported via N8N_WEBHOOK_URL in .env.local / Vercel Env)
    const N8N_DIRECT_WEBHOOK_URL = 'https://workflow.ccbp.in/webhook/akhilesh-nishad-contact';
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitDefaultText = submitBtn ? submitBtn.textContent : 'Send Message →';

    function getDirectWebhookUrl() {
      try {
        return (N8N_DIRECT_WEBHOOK_URL || localStorage.getItem('n8n_webhook_url') || '').trim();
      } catch {
        return N8N_DIRECT_WEBHOOK_URL.trim();
      }
    }

    async function sendToN8n(payload) {
      const isHttp = /^https?:$/i.test(window.location.protocol);
      const directUrl = getDirectWebhookUrl();

      // 1) Preferred: secure server-side proxy (/api/contact reads N8N_WEBHOOK_URL from .env.local / Vercel)
      if (isHttp) {
        try {
          const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (res.ok) return { mode: 'proxy' };
          const dataErr = await res.json().catch(() => ({}));
          const canFallback = res.status === 404 || res.status === 405 || dataErr.code === 'WEBHOOK_NOT_CONFIGURED';
          if (!canFallback || !directUrl) {
            throw Object.assign(new Error(dataErr.error || `HTTP ${res.status}`), { code: dataErr.code });
          }
        } catch (err) {
          if (!directUrl || err.code === 'BAD_INPUT') throw err;
        }
      }

      // 2) Fallback: direct webhook POST using form-urlencoded (CORS simple request — zero preflight block even from file://, still parsed into $json.body.* in n8n!)
      if (!directUrl) {
        throw Object.assign(new Error('N8N_WEBHOOK_URL is not configured yet.'), { code: 'WEBHOOK_NOT_CONFIGURED' });
      }
      const res = await fetch(directUrl, {
        method: 'POST',
        body: new URLSearchParams(payload),
      });
      if (!res.ok) throw new Error(`n8n returned HTTP ${res.status}`);
      return { mode: 'direct' };
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let ok = true;
      if (fields.name.value.trim().length < 2) {
        fields.name.classList.add('is-invalid');
        document.getElementById('error-name').textContent = 'Enter your name.';
        ok = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())) {
        fields.email.classList.add('is-invalid');
        document.getElementById('error-email').textContent = 'Enter a valid email.';
        ok = false;
      }
      if (fields.subject.value.trim().length < 3) {
        fields.subject.classList.add('is-invalid');
        document.getElementById('error-subject').textContent = 'Add a subject.';
        ok = false;
      }
      if (fields.message.value.trim().length < 10) {
        fields.message.classList.add('is-invalid');
        document.getElementById('error-message').textContent = 'Write at least 10 characters.';
        ok = false;
      }
      if (!ok) return;

      const senderName = fields.name.value.trim();
      const payload = {
        name: senderName,
        email: fields.email.value.trim(),
        subject: fields.subject.value.trim(),
        message: fields.message.value.trim(),
        source: 'akhilesh-portfolio',
        timestamp: new Date().toISOString(),
        pageUrl: window.location.href,
      };

      updateMailto();
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      statusBox.hidden = false;
      statusBox.innerHTML = `Sending your message to Akhilesh...`;

      try {
        await sendToN8n(payload);
        statusBox.innerHTML = `✓ Thanks for your message, <strong>${escapeHtml(senderName)}</strong>! I’ve received it and will get back to you soon.`;
        showToast("Thanks for your message! I'll reply soon.");
        form.reset();
      } catch (err) {
        statusBox.innerHTML = `Sorry, your message could not be sent right now (${escapeHtml(err && err.message ? err.message : 'network error')}). Please try again or email <code>${escapeHtml(data.profile.email)}</code>.`;
        showToast('Could not send — please try again');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitDefaultText;
        }
      }
    });
  }

  /* -------------------------------------------------------------------------
     \$9,999 Studio Polish: Preloader, Opt-In Web Audio Foley & Card Spotlights
  ------------------------------------------------------------------------- */
  function initPreloader() {
    const loader = document.getElementById('preloader');
    const pctEl = document.getElementById('preloader-pct');
    const fillEl = document.getElementById('preloader-fill');
    const arcEl = document.getElementById('preloader-arc');
    const beadEl = document.getElementById('preloader-bead');
    const subEl = document.getElementById('preloader-sub');
    const step1 = document.getElementById('pl-step-1');
    const step2 = document.getElementById('pl-step-2');
    const step3 = document.getElementById('pl-step-3');
    const ARC_LEN = 339.29;

    const forceTop = () => {
      try {
        if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }
    };
    forceTop();

    if (!loader) {
      document.body.classList.add('is-entered');
      return;
    }

    let finished = false;
    const syncSteps = (pct) => {
      if (step1) step1.classList.toggle('is-on', pct >= 30);
      if (step2) step2.classList.toggle('is-on', pct >= 62);
      if (step3) step3.classList.toggle('is-on', pct >= 90);
    };

    const finishLoader = () => {
      if (finished) return;
      finished = true;
      forceTop();
      if (pctEl) pctEl.textContent = '100%';
      if (fillEl) fillEl.style.transform = 'scaleX(1)';
      if (arcEl) arcEl.style.strokeDashoffset = '0';
      if (beadEl) beadEl.setAttribute('transform', 'rotate(360 70 70)');
      if (subEl) subEl.textContent = 'SYSTEM READY';
      syncSteps(100);
      loader.classList.add('is-ready');
      setTimeout(() => {
        document.body.classList.remove('is-preloading');
        document.body.classList.add('is-entered');
        loader.classList.add('is-done');
        forceTop();
        setTimeout(() => loader.remove(), 820);
      }, 170);
    };

    document.body.classList.add('is-preloading');
    // Allow instant skip on click/tap
    loader.addEventListener('click', finishLoader, { once: true });

    const phases = [
      { at: 0, text: 'LOADING PORTFOLIO' },
      { at: 30, text: 'INITIALIZING 3D ENGINE' },
      { at: 62, text: 'SYNCING AI & NEON FLOW' },
      { at: 90, text: 'SYSTEM READY' },
    ];
    let lastPhase = '';

    // Silky-smooth cubic ease-out (~1.1s total — crisp, calm, luxury feel)
    const t0 = performance.now();
    const duration = 1100;
    function step(now) {
      if (finished) return;
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const pct = Math.round(eased * 100);

      if (pctEl) pctEl.textContent = `${String(pct).padStart(2, '0')}%`;
      if (fillEl) fillEl.style.transform = `scaleX(${eased.toFixed(4)})`;
      if (arcEl) arcEl.style.strokeDashoffset = (ARC_LEN * (1 - eased)).toFixed(2);
      if (beadEl) beadEl.setAttribute('transform', `rotate(${(eased * 360).toFixed(2)} 70 70)`);
      syncSteps(pct);

      if (subEl) {
        let label = phases[0].text;
        for (let i = phases.length - 1; i >= 0; i -= 1) {
          if (pct >= phases[i].at) {
            label = phases[i].text;
            break;
          }
        }
        if (label !== lastPhase) {
          lastPhase = label;
          subEl.textContent = label;
        }
      }

      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        finishLoader();
      }
    }
    requestAnimationFrame(step);

    // Ensure top position sticks even after late layout/images settle
    window.addEventListener('load', () => {
      if (!finished || window.scrollY > 0) forceTop();
    }, { once: true });

    // Safety fallback so preloader can never hang
    setTimeout(finishLoader, 2100);
  }

  /* -------------------------------------------------------------------------
     Spotlight GlowCard Engine (Vanilla Port of spotlight-card.tsx)
     Syncs pointer coordinates once on :root so all [data-glow] cards track at 60fps
  ------------------------------------------------------------------------- */
  function initSpotlightGlowCards() {
    const GLOW_THEMES = {
      doom: { base: 145, spread: 75 },
      crimson: { base: 345, spread: 55 },
      cobalt: { base: 195, spread: 75 },
      solar: { base: 32, spread: 45 },
    };

    const applyGlowTheme = (name) => {
      const cfg = GLOW_THEMES[name] || GLOW_THEMES.doom;
      document.documentElement.style.setProperty('--glow-base', String(cfg.base));
      document.documentElement.style.setProperty('--glow-spread', String(cfg.spread));
    };

    applyGlowTheme(document.documentElement.getAttribute('data-theme') || 'doom');
    window.addEventListener('portfolio:theme', (e) => applyGlowTheme(e.detail || 'doom'));

    if (!finePointer) return;
    let glowRaf = 0;
    let gx = 0;
    let gy = 0;
    const flushPointer = () => {
      glowRaf = 0;
      const root = document.documentElement.style;
      root.setProperty('--glow-x', gx.toFixed(1));
      root.setProperty('--glow-xp', (gx / Math.max(window.innerWidth, 1)).toFixed(3));
      root.setProperty('--glow-y', gy.toFixed(1));
      root.setProperty('--glow-yp', (gy / Math.max(window.innerHeight, 1)).toFixed(3));
    };
    const syncPointer = (e) => {
      gx = e.clientX;
      gy = e.clientY;
      if (!glowRaf) glowRaf = requestAnimationFrame(flushPointer);
    };
    document.addEventListener('pointermove', syncPointer, { passive: true });
  }

  function initCardSpotlights() {
    if (!finePointer || prefersReducedMotion) return;

    document.addEventListener(
      'pointermove',
      (e) => {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const card = e.target.closest('.proj-card, .oss-card, .skill-card, .soc-card, .ach-card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const px = x / r.width - 0.5;
        const py = y / r.height - 0.5;
        const maxTilt = card.classList.contains('proj-card--featured') ? 5.5 : 8.5;

        card.classList.add('is-tilting');
        card.style.setProperty('--card-x', `${x.toFixed(1)}px`);
        card.style.setProperty('--card-y', `${y.toFixed(1)}px`);
        card.style.setProperty('--rx', `${(-py * maxTilt).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(px * maxTilt).toFixed(2)}deg`);
      },
      { passive: true }
    );

    document.addEventListener(
      'pointerout',
      (e) => {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const card = e.target.closest('.proj-card, .oss-card, .skill-card, .soc-card, .ach-card');
        if (!card) return;
        if (card.contains(e.relatedTarget)) return;
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      },
      { passive: true }
    );

    // Subtle 3D parallax tilt on the modal banner image
    const modalImg = document.getElementById('modal-image');
    const modalPanel = document.querySelector('.modal__panel');
    if (modalImg && modalPanel) {
      modalPanel.addEventListener('pointermove', (e) => {
        const r = modalPanel.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        modalImg.style.transform = `scale(1.06) translate3d(${(-px * 12).toFixed(1)}px, ${(-py * 8).toFixed(1)}px, 0)`;
      });
      modalPanel.addEventListener('pointerleave', () => {
        modalImg.style.transform = '';
      });
    }
  }

  /* -------------------------------------------------------------------------
     Interactive Developer Terminal Console + Live Pune IST Clock
  ------------------------------------------------------------------------- */
  function initTerminal() {
    const form = document.getElementById('term-form');
    const input = document.getElementById('term-input');
    const output = document.getElementById('term-output');
    if (!form || !input || !output) return;

    const history = [];
    let hIdx = -1;

    function print(text, cls = '') {
      const p = document.createElement('p');
      if (cls) p.className = cls;
      p.textContent = text;
      output.appendChild(p);
      output.scrollTop = output.scrollHeight;
    }

    function runCmd(raw) {
      const line = raw.trim();
      if (!line) return;
      history.push(line);
      hIdx = history.length;

      print(line, 'term-cmd-echo');
      const [cmd, arg] = line.toLowerCase().split(/\s+/);

      switch (cmd) {
        case 'help':
          print('Commands: whoami | achievements | winner | niat | opensource | projects | oss | skills | contact | theme <doom|crimson|cobalt|solar> | pass | matrix | clear', 'term-hi');
          break;
        case 'achievements':
        case 'opensource':
          print('★ WINNER — Hacktoberfest 26: Best Open-Source AI Project with ClaimSense (Hack Day Pune × NIAT-ADYPU, Oct 26, 2026)', 'term-hi');
          print('★ TOP RANK — Top College Rank at ADYPU / NIAT · Partners: MLH × DEV × DigitalOcean', 'term-hi');
          print('★ GSoC 2027 TRACK — Active contributor to Oppia, FOSSASIA & Mesa (3 merged PRs in mesa/mesa!)', 'term-hi');
          print('Scrolling to Featured Achievements & Open Source...', 'term-muted');
          document.getElementById('achievements')?.scrollIntoView({ behavior: 'smooth' });
          break;
        case 'whoami':
          print(`${data.profile.fullName} — B.Tech CSE (DS & AI/ML), ADYPU × NIAT Pune (Class of 2030). Mission: GSoC 2027 & global SWE/AI roles at Google, Amazon, Netflix.`);
          break;
        case 'projects':
          data.projects.forEach((p, i) => print(`0${i + 1}. ${p.title} [${p.categories.join(' / ')}]`));
          break;
        case 'oss':
          data.openSource.forEach((o) => print(`• ${o.repo} (${o.org}) — ${o.url}`));
          break;
        case 'skills':
          data.skills.forEach((s) => print(`${s.code} ${s.category}: ${s.items.slice(0, 4).join(', ')}...`));
          break;
        case 'contact':
          print(`Email:     ${data.profile.email}\nPhone/WA:  ${data.profile.phone} (${data.profile.whatsapp})\nLinkedIn:  ${data.profile.linkedin}\nInstagram: ${data.profile.instagram}\nGitHub:    ${data.profile.github}`, 'term-hi');
          break;
        case 'theme':
          if (arg && THEME_COLORS[arg]) {
            setTheme(arg);
            print(`Switched all 3 WebGL scenes + UI palette → ${arg.toUpperCase()}`, 'term-hi');
          } else {
            print('Usage: theme doom | theme crimson | theme cobalt | theme solar', 'term-err');
          }
          break;
        case 'pass':
          document.getElementById('id-pass')?.scrollIntoView({ behavior: 'smooth' });
          setTimeout(() => document.getElementById('flip-pass-btn')?.click(), 650);
          print('Navigating to Builders Access Pass & flipping 3D badge...', 'term-hi');
          break;
        case 'matrix':
          print('01000001 01001011 01001000 01001001 01001100 01000101 01010011 01001000', 'term-hi');
          print('SYSTEM ACCESS GRANTED // TOGGLING MATRIX DATA STREAM', 'term-hi');
          window.ULTRA_FX?.toggleMatrix();
          break;
        case 'winner':
        case 'burst':
          print('★ HACKTOBERFEST 26 WINNER — Best Open-Source AI Project (ClaimSense)', 'term-hi');
          print('★ 4× MeitY / NASSCOM FutureSkills Prime GOLD · 100/100 in Gen AI!', 'term-hi');
          window.ULTRA_FX?.burst();
          break;
        case 'niat':
          print('Akhilesh Tribhavan Nishad — B.Tech CSE (Data Science & AI/ML)', 'term-hi');
          print('Ajeenkya DY Patil University × NIAT, Pune · Class of 2030', 'term-hi');
          window.ULTRA_FX?.burst();
          break;
        case 'clear':
          output.innerHTML = '';
          break;
        default:
          print(`Command not found: "${cmd}". Type "help" for available commands.`, 'term-err');
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runCmd(input.value);
      input.value = '';
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && history.length) {
        hIdx = Math.max(0, hIdx - 1);
        input.value = history[hIdx];
      } else if (e.key === 'ArrowDown' && history.length) {
        hIdx = Math.min(history.length, hIdx + 1);
        input.value = history[hIdx] || '';
      }
    });

    document.querySelectorAll('.term-chip').forEach((chip) => {
      chip.addEventListener('click', () => runCmd(chip.getAttribute('data-cmd') || 'help'));
    });
  }

  function initClock() {
    const el = document.getElementById('hud-clock');
    if (!el) return;
    function update() {
      try {
        const now = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        el.textContent = `${now} IST`;
      } catch {
        el.textContent = 'PUNE, IN';
      }
    }
    update();
    setInterval(update, 1000);
  }

  function initCertLightbox() {
    const box = document.getElementById('cert-lightbox');
    const closeBtn = document.getElementById('cert-lightbox-close');
    const imgEl = document.getElementById('cert-lightbox-img');
    const pdfEl = document.getElementById('cert-lightbox-pdf');
    const titleEl = document.getElementById('cert-lightbox-title');
    const kickerEl = document.getElementById('cert-lightbox-kicker');
    const dlEl = document.getElementById('cert-lightbox-dl');
    if (!box) return;

    const open = ({ img = '', pdf = '', title = 'Official Certificate', kicker = 'VERIFIED CREDENTIAL' }) => {
      if (titleEl) titleEl.textContent = title;
      if (kickerEl) kickerEl.textContent = kicker.toUpperCase();

      if (dlEl) {
        if (pdf) {
          dlEl.hidden = false;
          dlEl.setAttribute('href', pdf);
          dlEl.textContent = 'DOWNLOAD PDF ↓';
        } else if (img) {
          dlEl.hidden = false;
          dlEl.setAttribute('href', img);
          dlEl.textContent = 'OPEN FULL IMAGE ↗';
        } else {
          dlEl.hidden = true;
        }
      }

      const pdfFallback = document.getElementById('cert-pdf-fallback');
      const pdfOpenLink = document.getElementById('cert-pdf-open');
      const isMobileTouch = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth <= 768;

      if (img) {
        if (imgEl) {
          imgEl.src = img;
          imgEl.alt = title;
          imgEl.hidden = false;
        }
        if (pdfEl) {
          pdfEl.hidden = true;
          pdfEl.src = '';
        }
        if (pdfFallback) pdfFallback.hidden = true;
      } else if (pdf) {
        if (imgEl) imgEl.hidden = true;
        if (pdfOpenLink) pdfOpenLink.setAttribute('href', pdf);
        if (isMobileTouch) {
          if (pdfEl) {
            pdfEl.hidden = true;
            pdfEl.src = '';
          }
          if (pdfFallback) pdfFallback.hidden = false;
        } else {
          if (pdfEl) {
            pdfEl.src = pdf;
            pdfEl.hidden = false;
          }
          if (pdfFallback) pdfFallback.hidden = true;
        }
      }

      box.hidden = false;
      box.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      box.hidden = true;
      box.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (pdfEl) pdfEl.src = '';
      const pf = document.getElementById('cert-pdf-fallback');
      if (pf) pf.hidden = true;
    };

    document.getElementById('open-hacktoberfest-cert')?.addEventListener('click', () =>
      open({
        img: 'assets/hacktoberfest-certificate.png',
        pdf: 'assets/hacktoberfest-certificate.pdf',
        title: 'Best Open-Source AI Project — ClaimSense',
        kicker: 'Official Certificate · Hacktoberfest 26 · Oct 26, 2026',
      })
    );
    document.querySelectorAll('[data-open-cert]').forEach((el) =>
      el.addEventListener('click', () =>
        open({
          img: 'assets/hacktoberfest-certificate.png',
          pdf: 'assets/hacktoberfest-certificate.pdf',
          title: 'Best Open-Source AI Project — ClaimSense',
          kicker: 'Official Certificate · Hacktoberfest 26 · Oct 26, 2026',
        })
      )
    );

    // Delegated handler for all 16+ verified certificate cards in Credentials
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cert-img], [data-cert-pdf]');
      if (!btn) return;
      open({
        img: btn.getAttribute('data-cert-img') || '',
        pdf: btn.getAttribute('data-cert-pdf') || '',
        title: btn.getAttribute('data-cert-title') || 'Official Certificate',
        kicker: btn.getAttribute('data-cert-kicker') || 'Verified Credential',
      });
    });

    closeBtn?.addEventListener('click', close);
    box.querySelectorAll('[data-close-cert]').forEach((el) => el.addEventListener('click', close));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !box.hidden) close();
    });
  }

  /* -------------------------------------------------------------------------
     Init All
  ------------------------------------------------------------------------- */
  function init() {
    const yearEl = document.getElementById('current-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    initPreloader();
    initCertLightbox();
    renderRoadmap();
    renderProjects('All');
    renderOpenSource();
    renderSkills();
    renderCredentials('All');

    initThemes();
    initCopyButtons();
    initPiiSandbox();
    initIdCard();
    initCredentialFilters();
    initTerminal();
    initClock();
    initFiltersAndModal();
    initScrollAndNav();
    initDynamicMouse();
    initCardSpotlights();
    initSpotlightGlowCards();
    initReactorCanvas();
    initScramble();
    initTypingRoles();
    initRevealAndCounters();
    initContactForm();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
