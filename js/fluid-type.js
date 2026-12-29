/**
 * Fluid Type — Vanilla WebGL2 Liquid Glass Typography Engine
 * Faithful port of `fluid-type.tsx` configured for: AKHILESH NISHAD
 *  - Ping-pong half-float velocity/weight paint buffer steered by blurred self-flow
 *  - 9-tap motion-smeared chromatic aberration glass lens + edge-traced outlines
 *  - Sweeping rest-state light band across the letter outlines
 *  - Auto opening sweep so visitors immediately see the liquid glass effect
 *  - Live sync with all 4 portfolio themes (doom, crimson, cobalt, solar)
 *  - Graceful outlined CSS fallback if WebGL2 is unavailable
 */

(function () {
  'use strict';

  const THEMES = {
    doom: {
      colors: ['#044d33', '#00ff9d', '#065768', '#00e0ff'],
      outline: 'rgba(205, 255, 236, 0.44)',
      bg: '#030605',
    },
    crimson: {
      colors: ['#5e0b1a', '#ff2e51', '#782606', '#ff8c00'],
      outline: 'rgba(255, 222, 228, 0.44)',
      bg: '#070304',
    },
    cobalt: {
      colors: ['#0a45ff', '#22d3ee', '#221f75', '#7d92ff'],
      outline: 'rgba(218, 240, 255, 0.44)',
      bg: '#03060d',
    },
    solar: {
      colors: ['#6b3e00', '#ffb703', '#7a2004', '#ff5400'],
      outline: 'rgba(255, 236, 198, 0.44)',
      bg: '#090603',
    },
  };

  const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

  const HEAD = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
`;

  const COPY = `${HEAD}
uniform sampler2D uTexture;
void main() { o = texture(uTexture, vUv); }`;

  const BLUR = `${HEAD}
uniform sampler2D uTexture;
uniform vec2 uDelta;
void main() {
  vec4 c = texture(uTexture, vUv) * 0.1633;
  vec2 d = uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.1531; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.12245; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.0918; d += uDelta;
  c += (texture(uTexture, vUv - d) + texture(uTexture, vUv + d)) * 0.051;
  o = c;
}`;

  const PAINT = `${HEAD}
uniform sampler2D uLow, uPrev;
uniform vec2 uTexel;
uniform vec4 uFrom, uTo;
uniform float uPush;
uniform vec3 uFade;
uniform vec2 uVel;
vec2 segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return vec2(length(pa - ba * h), h);
}
void main() {
  vec2 s = segment(gl_FragCoord.xy, uFrom.xy, uTo.xy);
  vec2 rw = mix(uFrom.zw, uTo.zw, s.y);
  float d = (1.0 - smoothstep(-0.01, max(rw.x, 1e-4), s.x)) * step(1e-4, rw.x);
  vec2 push = (0.5 - texture(uLow, vUv).xy) * uPush;
  vec4 data = texture(uPrev, vUv + push * uTexel);
  data.xy -= 0.5;
  vec4 delta = (uFade.xxyz - 1.0) * data;
  delta += vec4(uVel * d, rw.yy * d);
  delta.zw = sign(delta.zw) * max(vec2(0.004), abs(delta.zw));
  data += delta;
  data.xy += 0.5;
  o = clamp(data, 0.0, 1.0);
}`;

  const DISPLAY = `${HEAD}
uniform sampler2D uPaint, uMask, uLow;
uniform vec2 uPaintTexel, uMaskTexel;
uniform float uDisp, uSeed, uTime, spill, still;
uniform vec3 outline, c0, c1, c2, c3;

vec3 ramp(vec3 deep, vec3 light, float x) {
  vec3 c = mix(vec3(0.0), deep, smoothstep(0.08, 0.42, x));
  c = mix(c, light, smoothstep(0.42, 0.78, x));
  return mix(c, vec3(1.0), smoothstep(0.93, 1.0, x));
}

vec4 paintAt(vec2 uv) {
  if (still > 0.5) return vec4(0.5, 0.5, 0.0, 0.0);
  return texture(uPaint, uv);
}

float weightAt(vec2 p) {
  vec4 d = paintAt(p);
  return (d.z + d.w) * 0.5;
}

vec3 scene(vec2 p) {
  vec2 q = p * vec2(4.2, 2.6);
  q += 0.5 * sin(q.yx * 1.1 + vec2(uTime * 0.16, -uTime * 0.12));
  q += 0.22 * sin(q.yx * 2.7 - uTime * 0.1);
  float phase = q.x * 2.6 + 1.7 * sin(q.y * 1.3 + q.x * 0.4);
  float v = 0.5 + 0.5 * sin(phase);
  float k = floor((phase - 1.5708) / 6.2832 + 0.5);
  float warm = mod(k, 2.0);
  float light = pow(v, 2.4);
  return mix(ramp(c0, c1, light), ramp(c2, c3, light), warm);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

float edgeAt(vec2 p) {
  vec2 t = uMaskTexel * 1.5;
  float ex = texture(uMask, p + vec2(t.x, 0.0)).r - texture(uMask, p - vec2(t.x, 0.0)).r;
  float ey = texture(uMask, p + vec2(0.0, t.y)).r - texture(uMask, p - vec2(0.0, t.y)).r;
  return smoothstep(0.15, 0.8, length(vec2(ex, ey)));
}

void main() {
  float inside = texture(uMask, vUv).r;
  float ex = texture(uMask, vUv + vec2(uMaskTexel.x, 0.0)).r - texture(uMask, vUv - vec2(uMaskTexel.x, 0.0)).r;
  float ey = texture(uMask, vUv + vec2(0.0, uMaskTexel.y)).r - texture(uMask, vUv - vec2(0.0, uMaskTexel.y)).r;
  float edge = smoothstep(0.2, 0.8, length(vec2(ex, ey)));
  vec4 data = paintAt(vUv);
  float weight = (data.z + data.w) * 0.5;
  vec3 rgb = vec3(0.0);
  vec3 rim = vec3(0.0);
  float a = 0.0;
  float cover = smoothstep(0.004, 0.12, weight);

  if (weight > 0.004) {
    vec2 vel = (0.5 - data.xy - 0.001) * 2.0 * weight;
    float bn = hash(gl_FragCoord.xy + uSeed);
    vec2 e = uPaintTexel * 2.5;
    vec2 g = vec2(
      weightAt(vUv + vec2(e.x, 0.0)) - weightAt(vUv - vec2(e.x, 0.0)),
      weightAt(vUv + vec2(0.0, e.y)) - weightAt(vUv - vec2(0.0, e.y))
    );
    vec3 n = normalize(vec3(-g * 10.0, 1.0));
    float body = smoothstep(0.0, 0.5, weight);
    vec2 refr = n.xy * 0.09 * body;
    vec4 soft = still > 0.5 ? vec4(0.5, 0.5, 0.0, 0.0) : texture(uLow, vUv);
    float softWeight = (soft.z + soft.w) * 0.5;
    float age = clamp(soft.z - soft.w, 0.0, 1.0);
    vec2 look = vUv * 0.3 + n.xy * 0.6 * body + (0.5 - soft.xy) * 2.2 + vec2(0.9, -0.5) * softWeight + vec2(age * 1.8, age * 0.45);
    vec2 velocity = vel * 6.0 * uPaintTexel;
    vec2 p = look + bn * velocity;
    vec2 disp = (refr * uDisp * 4.0 + velocity * uDisp * 2.0 + n.xy * uDisp * 0.04) * mix(0.2, 1.0, body);
    vec3 col = vec3(0.0);
    for (int i = 0; i < 9; i++) {
      vec2 q = p + velocity * 2.0 * float(i);
      col.r += scene(q + disp).r;
      col.g += scene(q).g;
      col.b += scene(q - disp).b;
    }
    col /= 9.0;
    float fres = pow(1.0 - n.z, 1.2);
    col *= 0.42 + fres * 2.2;
    col += vec3(0.13, 0.15, 0.18) * body * (0.7 + fres) * (1.0 - min(1.0, max(col.r, max(col.g, col.b))));
    col += sin(vec3(vel.x + vel.y) * 40.0 + vec3(0.0, 2.0, 4.0) * 0.5 + bn * 0.6) * (1.0 - smoothstep(-0.9, 0.4, weight)) * max(abs(vel.x), abs(vel.y)) * 0.6;
    float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.9))), 0.0), 28.0);
    col += vec3(1.0, 0.98, 0.95) * spec * body;
    col = max(col, 0.0);
    vec2 rq = vUv - n.xy * uMaskTexel * 3.0;
    vec2 rd = (n.xy * 2.0 + normalize(vel + 1e-5) * 1.5) * uMaskTexel * (0.5 + uDisp * 10.0) * mix(0.3, 1.0, body);
    vec3 rgbRim = vec3(edgeAt(rq + rd), edgeAt(rq), edgeAt(rq - rd));
    rim = mix(vec3(dot(rgbRim, vec3(0.333))), rgbRim, 0.6) * smoothstep(0.03, 0.3, weight) * (0.5 + fres);
    float show = mix(spill * smoothstep(0.02, 0.45, weight), 1.0, inside);
    col = mix(mix(vec3(dot(col, vec3(0.3, 0.59, 0.11))), col, 0.45) * 0.7, col, inside);
    rgb = col * cover * show;
    a = clamp(max(max(rgb.r, rgb.g), rgb.b) + cover * 0.3 * show, 0.0, 1.0);
  }

  float w = fract((vUv.x + uTime * 0.25) / 1.5);
  float sweep = smoothstep(0.0, 0.14, w) * (1.0 - smoothstep(0.44, 0.6, w));
  vec3 tint = mix(vec3(1.0, 0.85, 0.78), vec3(1.0), sweep);
  float lineK = mix(0.42, 1.0, sweep);
  vec3 line = outline * tint * lineK;
  // Ambient living glass body inside letters so text stays filled & shimmering even when pointer is idle
  vec2 ambUv = vUv * vec2(1.05, 0.9) + vec2(sin(vUv.y * 5.0 + uTime * 0.75) * 0.06, cos(vUv.x * 4.0 - uTime * 0.55) * 0.06);
  vec3 ambCol = scene(ambUv);
  float ambWave = 0.62 + 0.38 * sin(vUv.x * 7.5 - uTime * 1.15 + sin(vUv.y * 5.5 + uTime * 0.8));
  vec3 ambBody = ambCol * (0.48 + 0.42 * ambWave) * inside * (1.0 - cover);
  rgb += ambBody;
  rgb += line * edge * (1.0 - cover * 0.6);
  rgb += rim * 0.85;
  float ambAlpha = (0.58 + 0.28 * ambWave) * inside * (1.0 - cover);
  a = max(a, ambAlpha);
  a = max(a, max(max(line.r, line.g), line.b) * edge);
  a = max(a, max(rim.r, max(rim.g, rim.b)) * 0.85);
  o = vec4(rgb, clamp(a, 0.0, 1.0));
}`;

  function hexToRgb(h) {
    const v = parseInt(String(h).replace('#', ''), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }

  function initFluidType() {
    const host = document.getElementById('fluid-type-root');
    const canvas = document.getElementById('fluid-type-canvas');
    const fallback = document.getElementById('fluid-type-fallback');
    if (!host || !canvas) return;

    const words = ['AKHILESH', 'NISHAD'];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const settings = {
      spill: 0.18,
      linger: 1.15,
      swirl: 1.05,
      aberration: 54,
    };

    const activeTheme = () => document.documentElement.getAttribute('data-theme') || 'doom';
    let current = THEMES[activeTheme()] || THEMES.doom;

    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      host.classList.add('is-fallback');
      if (fallback) fallback.hidden = false;
      return;
    }

    const extFloat = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    let still = !extFloat;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn('FluidType shader:', gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT);
    if (!vs) {
      host.classList.add('is-fallback');
      if (fallback) fallback.hidden = false;
      return;
    }

    const makeProg = (src) => {
      const fs = compile(gl.FRAGMENT_SHADER, src);
      if (!fs) return null;
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.bindAttribLocation(p, 0, 'aPos');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn('FluidType link:', gl.getProgramInfoLog(p));
        return null;
      }
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i += 1) {
        const name = gl.getActiveUniform(p, i).name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };

    const P = {
      copy: makeProg(COPY),
      blur: makeProg(BLUR),
      paint: makeProg(PAINT),
      display: makeProg(DISPLAY),
    };
    if (!P.copy || !P.blur || !P.paint || !P.display) {
      host.classList.add('is-fallback');
      if (fallback) fallback.hidden = false;
      return;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const made = [];
    const makeTarget = (w, h) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteTexture(tex);
        gl.deleteFramebuffer(fbo);
        return null;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0.5, 0.5, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const t = { tex, fbo, w, h };
      made.push(t);
      return t;
    };
    const freeTargets = () => {
      made.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      });
      made.length = 0;
    };

    let W = 0;
    let H = 0;
    let dpr = 1;
    let curr = null;
    let prevT = null;
    let low = null;
    let lowTmp = null;
    const mask = gl.createTexture();

    const draw = (dest) => {
      if (dest) {
        gl.viewport(0, 0, dest.w, dest.h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, dest.fbo);
      } else {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const bind = (unit, t) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      return unit;
    };

    const paintMask = () => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, canvas.width);
      c.height = Math.max(1, canvas.height);
      const g = c.getContext('2d');
      if (!g) return;
      const cs = getComputedStyle(host);
      const family = cs.fontFamily || "'Space Grotesk', sans-serif";
      const weight = cs.fontWeight || '700';
      const track = (parseFloat(cs.letterSpacing) / Math.max(1, parseFloat(cs.fontSize))) || -0.04;
      const setFont = (px) => {
        g.font = `${weight} ${px}px ${family}`;
        if ('letterSpacing' in g) g.letterSpacing = `${track * px}px`;
      };
      const widest = Math.max(...words.map((w) => {
        setFont(100);
        return g.measureText(w).width;
      }));
      const size = Math.min((c.width * 0.94 * 100) / Math.max(1, widest), (c.height * 0.78) / (words.length * 0.88));
      setFont(size);
      const cap = g.measureText('H').actualBoundingBoxAscent || size * 0.72;
      const lead = size * 0.92;
      const top = c.height / 2 - (lead * (words.length - 1)) / 2;
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgb(255,0,0)';
      words.forEach((w, i) => {
        const mid = top + i * lead;
        g.fillText(w, c.width / 2, mid + cap / 2);
      });
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    const probe = document.createElement('canvas').getContext('2d');
    const parsed = new Map();
    const parseColor = (c) => {
      if (parsed.has(c)) return parsed.get(c);
      if (!probe) return [1, 1, 1, 0.25];
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = c;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      const v = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
      parsed.set(c, v);
      return v;
    };

    const mouse = { x: 0, y: 0 };
    const prevMouse = { x: 0, y: 0 };
    let seen = false;
    let fresh = true;
    let idle = 0;
    const from = [0, 0, 0, 0];
    const to = [0, 0, 0, 0];
    const vel = [0, 0];

    let raf = 0;
    let then = performance.now();
    let running = false;
    let visible = false;
    let busyUntil = 0;
    let intro = -1;
    let pointing = false;
    const born = performance.now();

    const step = (dt) => {
      if (!curr || !prevT || !low || !lowTmp) return;
      const f = dt * 60;
      const moved = Math.hypot(mouse.x - prevMouse.x, mouse.y - prevMouse.y);
      idle = moved > 0.5 ? 0 : idle + dt;
      let radius = 74 * Math.min(moved / 86, 1);
      if (!seen) radius = 0;
      radius = (radius / Math.max(1, H)) * curr.h;
      const fade = Math.min(Math.max((idle - 0.25) * 2, 0), 1);
      const keep = 1 / Math.max(0.2, settings.linger);
      from[0] = to[0]; from[1] = to[1]; from[2] = to[2]; from[3] = to[3];
      to[0] = (mouse.x / Math.max(1, W)) * curr.w;
      to[1] = (1 - mouse.y / Math.max(1, H)) * curr.h;
      to[2] = radius;
      to[3] = 1;
      if (fresh && seen) {
        from[0] = to[0]; from[1] = to[1]; from[2] = to[2]; from[3] = to[3];
        fresh = false;
      }
      const damp = Math.pow(0.8, f);
      vel[0] = vel[0] * damp + (to[0] - from[0]) * dt * 0.8;
      vel[1] = vel[1] * damp + (to[1] - from[1]) * dt * 0.8;
      prevMouse.x = mouse.x;
      prevMouse.y = mouse.y;

      [curr, prevT] = [prevT, curr];
      gl.useProgram(P.paint.p);
      const u = P.paint.u;
      gl.uniform1i(u.uPrev, bind(0, prevT));
      gl.uniform1i(u.uLow, bind(1, low));
      gl.uniform2f(u.uTexel, 1 / curr.w, 1 / curr.h);
      gl.uniform4f(u.uFrom, from[0], from[1], from[2], from[3]);
      gl.uniform4f(u.uTo, to[0], to[1], to[2], to[3]);
      gl.uniform1f(u.uPush, 22 * settings.swirl);
      gl.uniform3f(
        u.uFade,
        Math.pow(0.96 - fade * 0.06, f),
        Math.pow(0.92 - fade * 0.1, f * keep),
        Math.pow(0.75 - fade * 0.1, f * keep)
      );
      gl.uniform2f(u.uVel, vel[0], vel[1]);
      draw(curr);

      gl.useProgram(P.copy.p);
      gl.uniform1i(P.copy.u.uTexture, bind(0, curr));
      draw(low);

      gl.useProgram(P.blur.p);
      for (let i = 0; i < 2; i += 1) {
        gl.uniform1i(P.blur.u.uTexture, bind(0, low));
        gl.uniform2f(P.blur.u.uDelta, 1 / low.w, 0);
        draw(lowTmp);
        gl.uniform1i(P.blur.u.uTexture, bind(0, lowTmp));
        gl.uniform2f(P.blur.u.uDelta, 0, 1 / low.h);
        draw(low);
      }
    };

    const show = () => {
      if (gl.isContextLost()) return;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const u = P.display.u;
      gl.useProgram(P.display.p);
      if (curr) {
        gl.uniform1i(u.uPaint, bind(0, curr));
        gl.uniform2f(u.uPaintTexel, 1 / curr.w, 1 / curr.h);
        if (low) gl.uniform1i(u.uLow, bind(3, low));
      } else {
        gl.uniform2f(u.uPaintTexel, 4 / Math.max(1, W), 4 / Math.max(1, H));
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mask);
      gl.uniform1i(u.uMask, 1);
      gl.uniform2f(u.uMaskTexel, 1 / Math.max(1, canvas.width), 1 / Math.max(1, canvas.height));
      gl.uniform1f(u.spill, settings.spill);
      gl.uniform1f(u.uDisp, (settings.aberration / 100) * 0.2);
      gl.uniform1f(u.uSeed, still ? 0 : Math.random() * 100);
      gl.uniform1f(u.still, still ? 1 : 0);
      gl.uniform1f(u.uTime, (performance.now() - born) / 1000);

      const o = parseColor(current.outline);
      gl.uniform3f(u.outline, o[0] * o[3], o[1] * o[3], o[2] * o[3]);
      const cs = current.colors.map(hexToRgb);
      gl.uniform3fv(u.c0, cs[0]);
      gl.uniform3fv(u.c1, cs[1 % cs.length]);
      gl.uniform3fv(u.c2, cs[2 % cs.length]);
      gl.uniform3fv(u.c3, cs[3 % cs.length]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);
    };

    const frame = (now) => {
      const dt = Math.min(1 / 20, Math.max(1 / 240, (now - then) / 1000));
      then = now;
      if (!still) {
        if (intro >= 0 && !pointing) {
          const t = (now - intro) / 2600;
          if (t <= 1) {
            mouse.x = W * (0.14 + 0.72 * t);
            mouse.y = H * (0.48 + Math.sin(t * Math.PI * 2.5) * 0.16);
            if (!seen) {
              prevMouse.x = mouse.x;
              prevMouse.y = mouse.y;
              seen = true;
              fresh = true;
            }
            busyUntil = now + 3000;
          } else {
            intro = -2;
            seen = false;
          }
        } else if (!pointing && visible) {
          // Gentle continuous fluid orbit wave so mobile & idle desktop stay fluid
          const phase = (now - born) / 1000;
          mouse.x = W * (0.5 + 0.32 * Math.sin(phase * 0.85) * Math.cos(phase * 0.35));
          mouse.y = H * (0.5 + 0.24 * Math.sin(phase * 1.15 + 0.7));
          if (!seen) {
            prevMouse.x = mouse.x;
            prevMouse.y = mouse.y;
            seen = true;
            fresh = true;
          }
          busyUntil = now + 1000;
        }
        if (now < busyUntil) step(dt);
      }
      show();
      if (visible && !document.hidden) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    };

    const wake = (redraw = false) => {
      if (running) return;
      if (!visible && !redraw) return;
      running = true;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const layout = () => {
      W = Math.max(1, host.clientWidth);
      H = Math.max(1, host.clientHeight);
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      if (!still) {
        freeTargets();
        const pw = Math.max(16, Math.round(W / 4));
        const ph = Math.max(16, Math.round(H / 4));
        const lw = Math.max(8, Math.round(W / 8));
        const lh = Math.max(8, Math.round(H / 8));
        curr = makeTarget(pw, ph);
        prevT = curr ? makeTarget(pw, ph) : null;
        low = prevT ? makeTarget(lw, lh) : null;
        lowTmp = low ? makeTarget(lw, lh) : null;
        if (!curr || !prevT || !low || !lowTmp) {
          freeTargets();
          curr = prevT = low = lowTmp = null;
          still = true;
        }
        vel[0] = 0; vel[1] = 0;
        fresh = true;
      }
      paintMask();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          paintMask();
          wake(true);
        });
      }
    };

    window.addEventListener('portfolio:theme', (e) => {
      current = THEMES[e.detail] || THEMES.doom;
      wake(true);
    });

    const onMove = (e) => {
      const b = host.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
      if (!seen || !pointing) {
        prevMouse.x = mouse.x;
        prevMouse.y = mouse.y;
        seen = true;
        fresh = true;
      }
      pointing = true;
      busyUntil = performance.now() + 3000;
      wake();
    };
    const onLeave = () => {
      pointing = false;
      seen = false;
    };
    host.addEventListener('pointerdown', onMove, { passive: true });
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);

    const checkVisible = () => {
      const r = host.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const inView = r.bottom >= -200 && r.top <= vh + 200;
      visible = inView;
      if (r.top < vh * 0.92 && r.bottom > vh * 0.08 && intro === -1 && !still) intro = performance.now();
      if (visible) wake();
    };

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          const r = host.getBoundingClientRect();
          const vh = window.innerHeight || 900;
          if (visible && r.top < vh * 0.92 && r.bottom > vh * 0.08 && intro === -1 && !still) intro = performance.now();
          wake();
        },
        { threshold: 0.01, rootMargin: '200px 0px' }
      ).observe(host);
    }
    window.addEventListener('scroll', checkVisible, { passive: true });

    let timer = 0;
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          layout();
          wake(true);
        }, 100);
      }).observe(host);
    }

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      running = false;
      host.classList.add('is-fallback');
      if (fallback) fallback.hidden = false;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      host.classList.remove('is-fallback');
      if (fallback) fallback.hidden = true;
      layout();
      wake(true);
    });

    layout();
    show();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFluidType);
  } else {
    initFluidType();
  }
})();
