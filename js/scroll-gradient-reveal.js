/**
 * Scroll Gradient Reveal — Vanilla WebGL Engine
 * Faithful port of `scroll-gradient-reveal.tsx` (Cycloto) tailored to Akhilesh's portfolio:
 *  - Pinned (sticky) rising-hill WebGL gradient driven smoothly by scroll position
 *  - Film grain dithering against colour banding
 *  - Blur + slide crossfade between before & after headlines
 *  - Automatic WebGL-unavailable / context-lost CSS fade fallback
 *  - Live theme sync across all 4 portfolio palettes (doom, crimson, cobalt, solar)
 *  - Pauses off-screen via IntersectionObserver; respects prefers-reduced-motion
 */

(function () {
  'use strict';

  const MAX_COLORS = 8; // before + up to 6 gradient stops + after

  const THEME_PALETTES = {
    doom: {
      beforeColor: '#030605',
      gradient: ['#052418', '#008f5b', '#00ff9d', '#00e0ff', '#073129'],
      afterColor: '#040908',
      beforeTextColor: '#e9fff5',
      beforeTextColor2: 'rgba(0, 255, 157, 0.72)',
      afterTextColor: '#f2fff9',
      afterTextColor2: 'rgba(0, 224, 255, 0.78)',
    },
    crimson: {
      beforeColor: '#070304',
      gradient: ['#2a070d', '#9e1128', '#ff2e51', '#ff8c00', '#381207'],
      afterColor: '#080405',
      beforeTextColor: '#fff1f3',
      beforeTextColor2: 'rgba(255, 46, 81, 0.76)',
      afterTextColor: '#fff7f0',
      afterTextColor2: 'rgba(255, 140, 0, 0.8)',
    },
    cobalt: {
      beforeColor: '#03060d',
      gradient: ['#081a36', '#1652c7', '#00e5ff', '#5e7cff', '#0b1836'],
      afterColor: '#040812',
      beforeTextColor: '#eef8ff',
      beforeTextColor2: 'rgba(0, 229, 255, 0.75)',
      afterTextColor: '#f2f6ff',
      afterTextColor2: 'rgba(94, 124, 255, 0.82)',
    },
    solar: {
      beforeColor: '#090603',
      gradient: ['#2e1b03', '#a65d00', '#ffb703', '#ff5400', '#331504'],
      afterColor: '#090603',
      beforeTextColor: '#fff8e8',
      beforeTextColor2: 'rgba(255, 183, 3, 0.76)',
      afterTextColor: '#fff3e8',
      afterTextColor2: 'rgba(255, 84, 0, 0.82)',
    },
  };

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  function smooth(a, b, v) {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  // First 85% drives the rising hill; final 15% holds calm so the after text reads cleanly.
  const revealOf = (raw) => clamp01(raw / 0.85);

  let colorCtx = null;
  function toRGB(input) {
    let str = String(input || '#000').trim();
    if (!colorCtx) {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      colorCtx = c.getContext('2d');
    }
    if (colorCtx) {
      colorCtx.fillStyle = '#000';
      colorCtx.fillStyle = str;
      str = String(colorCtx.fillStyle);
    }
    if (str[0] === '#') {
      const n = parseInt(str.slice(1, 7), 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    const nums = str.match(/[\d.]+/g);
    if (nums && nums.length >= 3) return [+nums[0] / 255, +nums[1] / 255, +nums[2] / 255];
    return [0, 0, 0];
  }

  const VERT = 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uP;
uniform vec3 uCol[${MAX_COLORS}];
uniform float uCount;
uniform float uAmp;
uniform float uWidth;
uniform float uCenter;
uniform float uBand;
uniform float uGrain;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 ramp(float t) {
  float seg = t * (uCount - 1.0);
  vec3 c = uCol[0];
  for (int i = 1; i < ${MAX_COLORS}; i++) {
    if (float(i) < uCount) {
      float k = clamp(seg - float(i - 1), 0.0, 1.0);
      c = mix(c, uCol[i], k);
    }
  }
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float p = clamp(uP, 0.0, 1.0);
  // Hill grows quickly at first so one scroll-wheel click reveals a glow
  float g = clamp(p / 0.5, 0.0, 1.0);
  float grow = 1.0 - (1.0 - g) * (1.0 - g);
  // Whole horizon rises smoothly to fill the viewport
  float rise = p * p * (3.0 - 2.0 * p);
  rise = pow(rise, 1.35);
  // Widen on portrait screens so it never reads as a sharp spike
  float aspect = uRes.x / max(uRes.y, 1.0);
  float w = uWidth * clamp(1.6 / aspect, 1.0, 1.9);
  float a = (uv.x - uCenter) / max(w, 0.01);
  float bell = exp(-a * a);
  float edge = rise * (1.0 + uBand + 0.02) + uAmp * grow * bell;
  float t = clamp((edge - uv.y) / max(uBand, 0.001), 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);
  vec3 col = ramp(t);
  col += (hash(gl_FragCoord.xy + fract(uP * 97.0)) - 0.5) * (uGrain / 255.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function freeGL(gl, p) {
    if (!gl || gl.isContextLost()) return;
    gl.useProgram(null);
    if (p.prog) {
      if (p.vs) gl.detachShader(p.prog, p.vs);
      if (p.fs) gl.detachShader(p.prog, p.fs);
      gl.deleteProgram(p.prog);
    }
    if (p.vs) gl.deleteShader(p.vs);
    if (p.fs) gl.deleteShader(p.fs);
    if (p.buf) gl.deleteBuffer(p.buf);
  }

  function initGL(canvas) {
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
    } catch {
      return null;
    }
    if (!gl) return null;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = vs && fs ? gl.createProgram() : null;
    if (!vs || !fs || !prog) {
      freeGL(gl, { vs, fs, prog });
      return null;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      freeGL(gl, { vs, fs, prog });
      return null;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    if (!buf) {
      freeGL(gl, { vs, fs, prog });
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['uRes', 'uP', 'uCol', 'uCount', 'uAmp', 'uWidth', 'uCenter', 'uBand', 'uGrain'].forEach((n) => {
      u[n] = gl.getUniformLocation(prog, n);
    });
    return { gl, prog, vs, fs, buf, u };
  }

  function initScrollGradientReveal() {
    const track = document.getElementById('sgr-track');
    const stage = document.getElementById('sgr-stage');
    const canvas = document.getElementById('sgr-canvas');
    const fade = document.getElementById('sgr-fade');
    const beforeEl = document.getElementById('sgr-before');
    const afterEl = document.getElementById('sgr-after');
    const beforeLine1 = document.getElementById('sgr-before-1');
    const beforeLine2 = document.getElementById('sgr-before-2');
    const afterLine1 = document.getElementById('sgr-after-1');
    const afterLine2 = document.getElementById('sgr-after-2');
    const pctEl = document.getElementById('sgr-pct');
    const barFill = document.getElementById('sgr-bar-fill');
    if (!track || !stage || !canvas) return;

    const settings = {
      scrollLength: 2.35,
      waveHeight: 0.65,
      waveWidth: 0.34,
      wavePosition: 0.5,
      softness: 0.42,
      grain: 5,
      smoothness: 0.14,
    };

    track.style.height = `${Math.max(1.5, settings.scrollLength) * 100}vh`;

    let paletteKey = '';
    let colorList = [];
    let colorBuf = new Float32Array(MAX_COLORS * 3);

    function applyPalette(themeName) {
      const pal = THEME_PALETTES[themeName] || THEME_PALETTES.doom;
      colorList = [pal.beforeColor, ...pal.gradient.filter(Boolean).slice(0, MAX_COLORS - 2), pal.afterColor];
      colorBuf = new Float32Array(MAX_COLORS * 3);
      colorList.forEach((c, i) => colorBuf.set(toRGB(c), i * 3));
      paletteKey = themeName;
      stage.style.background = pal.beforeColor;
      if (fade) fade.style.background = pal.afterColor;
      if (beforeLine1) beforeLine1.style.color = pal.beforeTextColor;
      if (beforeLine2) beforeLine2.style.color = pal.beforeTextColor2;
      if (afterLine1) afterLine1.style.color = pal.afterTextColor;
      if (afterLine2) afterLine2.style.color = pal.afterTextColor2;
    }

    const activeTheme = () => document.documentElement.getAttribute('data-theme') || 'doom';
    applyPalette(activeTheme());

    let glState = initGL(canvas);
    function showFallback() {
      canvas.style.display = 'none';
      if (fade) fade.style.display = 'block';
    }
    if (!glState) showFallback();

    let shown = 0;
    let target = 0;
    let raf = 0;
    let lastTickMs = 0;
    let visible = true;
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    function draw() {
      const reveal = revealOf(shown);
      if (pctEl) pctEl.textContent = `${String(Math.round(reveal * 100)).padStart(2, '0')}%`;
      if (barFill) barFill.style.transform = `scaleX(${reveal.toFixed(4)})`;

      if (!glState || (glState.gl && glState.gl.isContextLost())) {
        if (fade) fade.style.opacity = String(reveal);
        return;
      }

      try {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        const { gl, u } = glState;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(u.uRes, w, h);
        gl.uniform1f(u.uP, reveal);
        gl.uniform3fv(u.uCol, colorBuf);
        gl.uniform1f(u.uCount, colorList.length);
        gl.uniform1f(u.uAmp, settings.waveHeight);
        gl.uniform1f(u.uWidth, settings.waveWidth);
        gl.uniform1f(u.uCenter, settings.wavePosition);
        gl.uniform1f(u.uBand, Math.max(0.02, settings.softness));
        gl.uniform1f(u.uGrain, settings.grain);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } catch {
        glState = null;
        showFallback();
        if (fade) fade.style.opacity = String(reveal);
      }
    }

    function placeBlock(el, opacity, shift, blur) {
      if (!el) return;
      el.style.opacity = String(opacity);
      el.style.transform = `translate(-50%, -50%) translateY(${shift.toFixed(2)}px)`;
      el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
    }

    function moveText() {
      const reveal = revealOf(shown);
      const out = smooth(0.16, 0.56, reveal);
      const inn = smooth(0.46, 0.86, reveal);
      placeBlock(beforeEl, 1 - out, -out * 28, out * 6);
      placeBlock(afterEl, inn, (1 - inn) * 28, (1 - inn) * 6);
    }

    function readScroll() {
      const rect = track.getBoundingClientRect();
      const total = rect.height - stage.offsetHeight;
      target = total > 0 ? clamp01(-rect.top / total) : 0;
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      visible = rect.bottom >= -250 && rect.top <= vh + 250;
    }

    function tick(now) {
      raf = 0;
      const dt = lastTickMs ? Math.min(0.05, Math.max(0.001, (now - lastTickMs) / 1000)) : 1 / 60;
      lastTickMs = now;
      const rate = 12 * (1 - clamp01(settings.smoothness) * 0.55);
      const k = mq && mq.matches ? 1 : 1 - Math.exp(-rate * dt);
      const diff = target - shown;
      shown = Math.abs(diff) < 0.0005 ? target : shown + diff * k;
      draw();
      moveText();
      if (shown !== target && (visible || Math.abs(diff) >= 0.0005)) {
        raf = requestAnimationFrame(tick);
      } else {
        lastTickMs = 0;
      }
    }

    function kick() {
      readScroll();
      if (!visible && Math.abs(target - shown) < 0.001) return;
      if (!raf) {
        lastTickMs = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('portfolio:theme', (e) => {
      const next = e.detail || activeTheme();
      if (next !== paletteKey) {
        applyPalette(next);
        draw();
      }
    });

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) kick();
        },
        { rootMargin: '250px 0px' }
      ).observe(track);
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        draw();
        kick();
      }).observe(stage);
    }

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      glState = null;
      showFallback();
      draw();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      glState = initGL(canvas);
      if (glState) {
        canvas.style.display = 'block';
        if (fade) fade.style.display = 'none';
      }
      draw();
      kick();
    });

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });

    readScroll();
    shown = target;
    tick();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScrollGradientReveal);
  } else {
    initScrollGradientReveal();
  }
})();
