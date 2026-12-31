/**
 * Lanyard Badge — Vanilla JS Physics Port of 21st.dev `lanyard-badge.tsx` (@kedhareswer)
 * Tailored for Akhilesh Tribhavan Nishad's portfolio & live-synced to all 4 background themes.
 *
 *  - Two-strand Verlet physics rope descending from top edge into a side-release buckle
 *  - Textured woven strap drawn on 2D canvas (mandala ornament + script + condensed label)
 *  - Brushed metallic split ring + clip holding the real HTML 3D card
 *  - Drag to pull taut & swing, flick sideways to spin on the ring, tap/Enter to flip 180°
 *  - Fixed 1/120s physics timestep (identical speed on 60Hz / 120Hz / 144Hz / 240Hz)
 *  - Live theme sync across doom, crimson, cobalt, and solar backgrounds
 */

(function () {
  'use strict';

  const THEMES = {
    doom: {
      strap: '#06110d',
      ink: '#00ff9d',
      ink2: '#00e0ff',
      metalHi: '#d8fff0',
      metalMid: '#4f7568',
      metalLo: '#243a32',
    },
    crimson: {
      strap: '#140609',
      ink: '#ff2e51',
      ink2: '#ff8c00',
      metalHi: '#ffe3e8',
      metalMid: '#7d4d56',
      metalLo: '#3c1e24',
    },
    cobalt: {
      strap: '#050d1c',
      ink: '#00e5ff',
      ink2: '#5e7cff',
      metalHi: '#def6ff',
      metalMid: '#4d6787',
      metalLo: '#203048',
    },
    solar: {
      strap: '#150c04',
      ink: '#ffb703',
      ink2: '#ff5400',
      metalHi: '#fff0c8',
      metalMid: '#856b3d',
      metalLo: '#3d2f18',
    },
  };

  const DISPLAY = '"Space Grotesk", "Oswald", "Arial Narrow", Impact, sans-serif';
  const SCRIPT = '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive';

  const STEP = 1 / 120;
  const GRAVITY = 2400;
  const ITER = 18;

  function integrate(pts, dt, gravity, damping) {
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i];
      if (!p.w) continue;
      const vx = (p.x - p.px) * damping;
      const vy = (p.y - p.py) * damping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + gravity * dt * dt;
    }
  }

  function solve(pts, links, iterations) {
    for (let k = 0; k < iterations; k += 1) {
      for (let l = 0; l < links.length; l += 1) {
        const [i, j, rest] = links[l];
        const a = pts[i];
        const b = pts[j];
        const ws = a.w + b.w;
        if (!ws) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const f = (d - rest) / (d * ws);
        a.x += dx * f * a.w;
        a.y += dy * f * a.w;
        b.x -= dx * f * b.w;
        b.y -= dy * f * b.w;
      }
    }
  }

  function spinStep(s, target, dt, drive) {
    s.v += (-(s.a - target) * 18 - s.v * 3.2 + drive) * dt;
    s.a += s.v * dt;
  }

  function swingAngle(top, bottom) {
    return Math.atan2(bottom.x - top.x, bottom.y - top.y);
  }

  function drawMandala(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = Math.max(0.8, r * 0.018);
    const rings = [1, 0.9, 0.62, 0.26];
    for (let i = 0; i < rings.length; i += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, r * rings[i], 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 16; i += 1) {
      ctx.save();
      ctx.rotate((i / 16) * Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.76, r * 0.07, r * 0.13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 16);
      ctx.beginPath();
      ctx.arc(0, -r * 0.95, r * 0.018, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 8; i += 1) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.26);
      ctx.bezierCurveTo(r * 0.12, -r * 0.4, r * 0.1, -r * 0.52, 0, -r * 0.6);
      ctx.bezierCurveTo(-r * 0.1, -r * 0.52, -r * 0.12, -r * 0.4, 0, -r * 0.26);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function makeStrap(length, width, dpr, opts) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(width * dpr));
    c.height = Math.max(1, Math.round(length * dpr));
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    ctx.setTransform(0, dpr, -dpr, 0, c.width, 0);
    ctx.fillStyle = opts.color;
    ctx.fillRect(0, 0, length, width);

    // Subtle dark weave cross-hatch to match the portfolio's obsidian surface
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = opts.ink;
    for (let x = 0; x < length; x += 6) {
      ctx.fillRect(x, 0, 1, width);
    }

    ctx.strokeStyle = opts.ink;
    ctx.fillStyle = opts.ink;

    if (!opts.plain) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, length, width);
      ctx.clip();
      ctx.textBaseline = 'middle';
      const scriptFont = `400 ${Math.round(width * 0.52)}px ${SCRIPT}`;
      const labelFont = `700 ${Math.round(width * 0.34)}px ${DISPLAY}`;
      ctx.font = scriptFont;
      const scriptW = ctx.measureText(opts.text).width;
      ctx.font = labelFont;
      const labelW = ctx.measureText(opts.label).width;
      const gap = width * 0.65;
      let x = width * 0.35;
      let flip = 1;
      while (x < length) {
        ctx.globalAlpha = 0.42;
        ctx.strokeStyle = opts.ink2 || opts.ink;
        ctx.fillStyle = opts.ink2 || opts.ink;
        drawMandala(ctx, x + width * 1.3, width * (0.5 + flip * 0.28), width * 1.32);
        x += width * 2.75;

        ctx.globalAlpha = 0.92;
        ctx.fillStyle = opts.ink;
        ctx.font = scriptFont;
        ctx.fillText(opts.text, x, width * 0.52);
        x += scriptW + gap;

        if (opts.label) {
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = opts.ink2 || opts.ink;
          ctx.font = labelFont;
          const labelStr = `·  ${opts.label}  ·`;
          ctx.fillText(labelStr, x, width * 0.53);
          x += labelW + ctx.measureText('·    ·').width + gap;
        }
        flip = -flip;
      }
      ctx.restore();
    }

    // Woven glowing edges
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = opts.ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 1.2);
    ctx.lineTo(length, 1.2);
    ctx.moveTo(0, width - 1.2);
    ctx.lineTo(length, width - 1.2);
    ctx.stroke();

    return c;
  }

  function initLanyardBadge() {
    const root = document.getElementById('lanyard-stage');
    const canvas = document.getElementById('lanyard-canvas');
    const cardWrap = document.getElementById('lanyard-card-wrap');
    const inner = document.getElementById('developer-id-card');
    const flipBtn = document.getElementById('flip-pass-btn');
    if (!root || !canvas || !cardWrap || !inner) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = reducedMq.matches;
    reducedMq.addEventListener?.('change', (e) => {
      reduced = e.matches;
    });

    const getThemeName = () => document.documentElement.getAttribute('data-theme') || 'doom';
    const getPalette = () => THEMES[getThemeName()] || THEMES.doom;

    let showBack = false;
    let cw = 286;
    let ch = Math.round(cw * 1.48);
    let sw = 26;
    let ringR = 10;
    let clipH = 26;
    let lowLen = sw * 2.2;
    let arm = 0;

    let pts = [];
    let links = [];
    let left = [];
    let right = [];
    let low = [];
    let iB = 0;
    let iT = 0;
    let iC = 0;
    let strandRest = 1;
    let dpr = 1;
    let W = 1;
    let H = 1;
    let strapTex = null;
    let plainTex = null;

    const spin = { a: 0, v: 0 };
    let spinTarget = 0;
    let drag = null;
    let raf = 0;
    let acc = 0;
    let last = performance.now();
    let t = 0;
    let visible = true;

    function syncAriaAndButton() {
      cardWrap.setAttribute('aria-pressed', String(showBack));
      inner.setAttribute('aria-pressed', String(showBack));
      inner.classList.toggle('is-flipped', showBack);
      if (flipBtn) {
        flipBtn.setAttribute('aria-pressed', String(showBack));
        flipBtn.textContent = showBack ? '↻ Show Front' : '↻ Show Back';
      }
    }

    function flip() {
      showBack = !showBack;
      spinTarget = showBack ? Math.PI : 0;
      // Crisp immediate spin impulse so flipping feels tactile & unmistakably alive
      spin.v += showBack ? 4.2 : -4.2;
      syncAriaAndButton();
      kickLoop();
    }

    function rebuildTextures() {
      const pal = getPalette();
      const opts = {
        color: pal.strap,
        ink: pal.ink,
        ink2: pal.ink2,
        text: 'akhilesh nishad',
        label: 'ADYPU × NIAT · GSoC 2027',
      };
      const N = 14;
      strapTex = makeStrap(strandRest * N + 8, sw, dpr, opts);
      plainTex = makeStrap(lowLen + 8, sw * 0.82, dpr, { ...opts, plain: true });
    }

    function measureDims() {
      const availW = root.clientWidth || 420;
      cw = availW < 360 ? 250 : Math.min(288, Math.max(256, Math.round(availW * 0.64)));
      ch = Math.round(cw * 1.46);
      sw = Math.max(18, Math.round(cw * 0.092));
      ringR = Math.max(8, Math.round(cw * 0.036));
      clipH = Math.round(cw * 0.092);
      lowLen = sw * 1.95;
      arm = ringR * 2 + clipH + ch * 0.54;

      cardWrap.style.width = `${cw}px`;
      cardWrap.style.height = `${ch + ringR + clipH}px`;
      inner.style.top = `${Math.round(ringR + clipH * 0.55)}px`;
      inner.style.height = `${ch}px`;
      root.style.setProperty('--lyd-cw', `${cw}px`);
      root.style.setProperty('--lyd-clip-h', `${clipH}px`);
      root.style.setProperty('--lyd-ring-r', `${ringR}px`);
    }

    function build(preserveMotion = false) {
      const N = 14;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      measureDims();
      W = Math.max(1, root.clientWidth);
      H = Math.max(1, root.clientHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);

      pts = [];
      links = [];
      const cx = W / 2;
      const spread = Math.min(W * 0.2, cw * 0.56);
      const top = -sw * 2;
      // Hang the buckle so the entire card fits cleanly inside the stage
      const bY = Math.max(H * 0.14, Math.min(H * 0.28, H - (lowLen + ringR * 2 + clipH + ch) - 24));

      const add = (x, y, w) => {
        pts.push({ x, y, px: x, py: y, w });
        return pts.length - 1;
      };
      const strand = (from, to, n, slack) => {
        const a = pts[from];
        const b = pts[to];
        const rest = (Math.hypot(b.x - a.x, b.y - a.y) * slack) / n;
        const ids = [from];
        for (let i = 1; i < n; i += 1) {
          ids.push(add(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, 1));
        }
        ids.push(to);
        for (let i = 0; i < n; i += 1) links.push([ids[i], ids[i + 1], rest]);
        return { ids, rest };
      };

      const aL = add(cx - spread, top, 0);
      iB = add(cx, bY, 1.4);
      const l = strand(aL, iB, N, 1.03);
      const aR = add(cx + spread, top, 0);
      const r = strand(aR, iB, N, 1.03);
      iT = add(cx, bY + lowLen, 0.8);
      const lo = strand(iB, iT, 3, 1);
      iC = add(cx, bY + lowLen + arm, 0.25);
      links.push([iT, iC, arm]);

      left = l.ids;
      right = r.ids;
      low = lo.ids;
      strandRest = l.rest;

      rebuildTextures();

      if (reduced) {
        for (let i = 0; i < 600; i += 1) {
          integrate(pts, STEP, GRAVITY, 0.98);
          solve(pts, links, ITER);
        }
      } else if (!preserveMotion) {
        // Gentle entrance swing like you just released the badge
        pts[iC].x += cw * 0.36;
        pts[iC].px = pts[iC].x - 1.6;
        spin.v = 3.2;
      }
      spinTarget = showBack ? Math.PI : 0;
      spin.a = spinTarget;
    }

    function ribbon(ids, tex, rest, light) {
      const Wt = tex.width;
      for (let i = 0; i < ids.length - 1; i += 1) {
        const a = pts[ids[i]];
        const b = pts[ids[i + 1]];
        const dx = (b.x - a.x) * dpr;
        const dy = (b.y - a.y) * dpr;
        const len = Math.hypot(dx, dy) || 1e-6;
        const tx = dx / len;
        const ty = dy / len;
        const nx = ty;
        const ny = -tx;
        const v0 = i * rest * dpr;
        const dv = rest * dpr;
        const k = len / dv;
        ctx.setTransform(
          nx,
          ny,
          tx * k,
          ty * k,
          a.x * dpr - (nx * Wt) / 2 - tx * k * v0,
          a.y * dpr - (ny * Wt) / 2 - ty * k * v0
        );
        const src = Math.min(dv + 1.5, tex.height - v0);
        if (src > 0) ctx.drawImage(tex, 0, v0, Wt, src, 0, v0, Wt, src);
        const shade = 0.24 * (1 - Math.max(0, nx * light));
        ctx.fillStyle = `rgba(0,0,0,${shade.toFixed(3)})`;
        ctx.fillRect(0, v0, Wt, dv + 1);
      }
    }

    function metalGrad(x0, y0, x1, y1) {
      const pal = getPalette();
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, pal.metalHi);
      g.addColorStop(0.45, pal.metalMid);
      g.addColorStop(0.55, pal.metalLo);
      g.addColorStop(1, pal.metalHi);
      return g;
    }

    function draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!strapTex || !plainTex || !pts.length) return;
      ctx.imageSmoothingEnabled = true;

      ribbon(left, strapTex, strandRest, -1);
      ribbon(right, strapTex, strandRest, 1);
      ribbon(low, plainTex, lowLen / 3, 0);

      // Metallic side-release buckle following the short strap angle
      const B = pts[iB];
      const T = pts[iT];
      const pal = getPalette();
      const ang = Math.atan2(T.x - B.x, T.y - B.y);
      const u = sw / 20;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, B.x * dpr, B.y * dpr);
      ctx.rotate(-ang);
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 8 * dpr;
      ctx.shadowOffsetY = 2 * dpr;
      ctx.fillStyle = metalGrad(-16 * u, 0, 16 * u, 0);
      ctx.beginPath();
      ctx.roundRect(-15 * u, -14 * u, 30 * u, 17 * u, 3 * u);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-11 * u, 1 * u, 22 * u, 15 * u, [2 * u, 2 * u, 6 * u, 6 * u]);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(5,10,8,0.7)';
      ctx.fillRect(-10 * u, -9 * u, 20 * u, 2.2 * u);
      ctx.fillRect(-5 * u, 6 * u, 10 * u, 3 * u);
      ctx.strokeStyle = pal.ink;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 0.9 * u;
      ctx.beginPath();
      ctx.moveTo(-13 * u, -12.5 * u);
      ctx.lineTo(13 * u, -12.5 * u);
      ctx.stroke();
      ctx.restore();

      // Split ring
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, T.x * dpr, (T.y + ringR * 0.8) * dpr);
      ctx.lineWidth = Math.max(2.5, ringR * 0.36);
      ctx.strokeStyle = metalGrad(-ringR, -ringR, ringR, ringR);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function place() {
      if (!pts.length) return;
      const T = pts[iT];
      const C = pts[iC];
      const swing = swingAngle(T, C);
      cardWrap.style.transform = `translate3d(${(T.x - cw / 2).toFixed(2)}px,${(T.y + ringR).toFixed(2)}px,0) rotate(${(-swing).toFixed(4)}rad)`;
      inner.style.transform = `perspective(1200px) rotateY(${spin.a.toFixed(4)}rad)`;
      const edge = 1 - Math.abs(Math.cos(spin.a));
      inner.style.setProperty('--lyd-dim', (edge * 0.48).toFixed(3));
      inner.style.setProperty('--lyd-shine', `${(50 + Math.sin(spin.a) * 70 + swing * 90).toFixed(1)}%`);

      // Swap pointer-events safely between front & back faces at the 90° midpoint
      const facingBack = Math.cos(spin.a) < 0;
      inner.classList.toggle('is-facing-back', facingBack);
    }

    function localPos(e) {
      const r = root.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }

    function onDown(e) {
      if (e.button > 0) return;
      if (e.target.closest('a[href]')) return;
      const [x, y] = localPos(e);
      const T = pts[iT];
      drag = {
        id: e.pointerId,
        ox: T.x - x,
        oy: T.y - y,
        tx: T.x,
        ty: T.y,
        sx: x,
        sy: y,
        moved: false,
      };
      pts[iT].w = 0;
      cardWrap.setPointerCapture?.(e.pointerId);
      cardWrap.classList.add('is-dragging');
      kickLoop();
    }

    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const [x, y] = localPos(e);
      drag.tx = Math.max(-cw * 0.25, Math.min(W + cw * 0.25, x + drag.ox));
      drag.ty = Math.max(24, Math.min(H - 60, y + drag.oy));
      if (Math.hypot(x - drag.sx, y - drag.sy) > 6) drag.moved = true;
    }

    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const wasMoved = drag.moved;
      drag = null;
      pts[iT].w = 0.8;
      cardWrap.classList.remove('is-dragging');
      if (!wasMoved) flip();
    }

    cardWrap.addEventListener('pointerdown', onDown);
    cardWrap.addEventListener('pointermove', onMove);
    cardWrap.addEventListener('pointerup', onUp);
    cardWrap.addEventListener('pointercancel', onUp);
    cardWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flip();
      }
    });

    if (flipBtn) {
      flipBtn.addEventListener('click', (e) => {
        e.preventDefault();
        flip();
      });
    }

    function tick(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      acc += Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      let steps = 0;
      while (acc >= STEP && steps < 8) {
        acc -= STEP;
        steps += 1;
        t += STEP;
        if (drag) {
          const T = pts[iT];
          T.px = T.x;
          T.py = T.y;
          T.x += (drag.tx - T.x) * 0.35;
          T.y += (drag.ty - T.y) * 0.35;
        }
        const C = pts[iC];
        if (!reduced && !drag) {
          C.x += (20 * Math.sin(t * 0.65) + 10 * Math.sin(t * 1.75)) * STEP * STEP;
        }
        integrate(pts, STEP, GRAVITY, 0.992);
        solve(pts, links, ITER);
        const vx = (C.x - C.px) / STEP;
        spinStep(spin, spinTarget, STEP, vx * 0.03 + (reduced ? 0 : 0.45 * Math.sin(t * 0.5)));
      }
      draw();
      place();
      raf = requestAnimationFrame(tick);
    }

    function kickLoop() {
      if (visible && !document.hidden && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('portfolio:theme', () => {
      rebuildTextures();
      draw();
    });

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) kickLoop();
          else if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        },
        { rootMargin: '160px' }
      ).observe(root);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      } else {
        kickLoop();
      }
    });

    let resizeTimer = 0;
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        if (Math.abs(root.clientWidth - W) < 2 && Math.abs(root.clientHeight - H) < 2) return;
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          build(true);
          draw();
          place();
        }, 60);
      }).observe(root);
    }

    build(false);
    syncAriaAndButton();
    draw();
    place();
    kickLoop();

    window.LANYARD_BADGE = {
      flip,
      isFlipped: () => showBack,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLanyardBadge);
  else initLanyardBadge();
})();
