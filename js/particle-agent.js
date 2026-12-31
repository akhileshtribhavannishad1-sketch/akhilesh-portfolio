/**
 * Particle Agent — Movin Faceless WebGL Bust + Working Eyes & Lip-Synced Mouth
 * Faithful port of @movin/particle-agent (21st.dev) in Plain WebGL, zero 3D libraries:
 *  - Exact glossy silhouette (head, neck, shoulders with ~64k grains desktop / ~28k mobile)
 *  - Working almond eyes sculpted out of the skull: track cursor, blink, dart in Reading, close when Asleep
 *  - Working lip-synced mouth & voice waveform synced to live TTS/audio & Speaking state
 *  - All 12 cross-fading @movin states, keystroke ripples, click spring pulse & live theme sync
 */

(function () {
  'use strict';

  const THEME_TINTS = {
    doom: [0.94, 1.0, 0.97],
    crimson: [1.0, 0.93, 0.95],
    cobalt: [0.93, 0.97, 1.0],
    solar: [1.0, 0.97, 0.9],
  };

  function mulberry(seed) {
    let a = seed;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  function smooth(a, b, x) {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  function smoothMax(a, b, k) {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  }

  function normalize(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function collect(count, each) {
    const pos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const [p, n] = each(i);
      pos.set(p, i * 3);
      nor.set(n, i * 3);
    }
    return { pos, nor };
  }

  const BUST_TOP = 1;
  const BUST_BOTTOM = -1.1;
  const BUST_LIFT = 0.05;
  const NECK = 0.16;
  const SHOULDER = 1.0;
  const COLLAR = -0.1;

  function section(y) {
    const t = (y - 0.5) / 0.5;
    let hx = 0;
    let hz = 0;
    if (Math.abs(t) < 1) {
      const c = Math.sqrt(1 - t * t);
      hx = 0.37 * c * (1 + 0.3 * t);
      hz = 0.42 * c * (1 + 0.2 * t);
    }
    let bx = 0;
    let bz = 0;
    if (y < 0.3) {
      const slope = NECK + (COLLAR - y) * 1.9;
      bx = -smoothMax(-smoothMax(NECK, slope, 0.16), -SHOULDER, 0.3);
      bz = NECK + 0.14 * smooth(COLLAR, COLLAR - 0.5, y);
    }
    return {
      rx: smoothMax(hx, bx, 0.03),
      rz: smoothMax(hz, bz, 0.03),
      cz: -0.03 + 0.07 * smooth(-0.1, 0.25, y),
      n: 2 + 0.6 * smooth(COLLAR - 0.05, COLLAR - 0.55, y),
    };
  }

  function bustPoint(y, theta) {
    const { rx, rz, cz, n } = section(y);
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const e = 2 / n;
    return [
      rx * Math.sign(c) * Math.abs(c) ** e,
      y,
      cz + rz * Math.sign(s) * Math.abs(s) ** e,
    ];
  }

  function buildBust(count) {
    const rand = mulberry(7);
    const STEPS = 600;
    const dy = (BUST_TOP - BUST_BOTTOM) / STEPS;
    const cdf = new Float32Array(STEPS);
    let total = 0;
    for (let i = 0; i < STEPS; i += 1) {
      const a = section(BUST_TOP - i * dy);
      const b = section(BUST_TOP - (i + 1) * dy);
      const girth = a.rx + a.rz + b.rx + b.rz;
      const slope = Math.hypot(dy, (b.rx + b.rz - a.rx - a.rz) / 2);
      total += girth * slope;
      cdf[i] = total;
    }
    const EPS = 0.004;
    return collect(count, () => {
      const pick = rand() * total;
      let lo = 0;
      let hi = STEPS - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cdf[mid] < pick) lo = mid + 1;
        else hi = mid;
      }
      const y = BUST_TOP - (lo + rand()) * dy;
      const { rx, rz } = section(y);
      const big = Math.max(rx, rz) || 1;
      let theta = 0;
      for (let tries = 0; tries < 12; tries += 1) {
        theta = rand() * Math.PI * 2;
        const speed = Math.hypot(rx * Math.sin(theta), rz * Math.cos(theta));
        if (rand() * big <= speed) break;
      }
      const p = bustPoint(y, theta);
      const a = bustPoint(y, theta + EPS);
      const b = bustPoint(y, theta - EPS);
      const c = bustPoint(y + EPS, theta);
      const d = bustPoint(y - EPS, theta);
      const tu = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const tv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      let n = normalize([
        tu[1] * tv[2] - tu[2] * tv[1],
        tu[2] * tv[0] - tu[0] * tv[2],
        tu[0] * tv[1] - tu[1] * tv[0],
      ]);
      const out = p[0] * n[0] + (Math.max(0, y - 0.5) + 0.05) * n[1] + (p[2] - section(y).cz) * n[2];
      if (out < 0) n = [-n[0], -n[1], -n[2]];
      p[1] += BUST_LIFT;
      return [p, n];
    });
  }

  // Exact @movin almond eyes sculpted onto the upper face
  const EYE = {
    x: 0.15,
    y: BUST_LIFT + 0.47,
    halfWidth: 0.066,
    halfHeight: 0.021,
  };

  function buildEyes(count) {
    const rand = mulberry(83);
    return collect(count, (i) => {
      const side = i % 2 === 0 ? 1 : -1;
      let u = 0;
      let v = 0;
      do {
        u = rand() * 2 - 1;
        v = rand() * 2 - 1;
      } while (Math.abs(v) > (1 - u * u) ** 0.7);
      const x = side * (EYE.x + u * EYE.halfWidth);
      const y = EYE.y + v * EYE.halfHeight + 0.012 * u;
      const { rx, rz, cz, n } = section(y - BUST_LIFT);
      const fx = Math.min(0.999, Math.abs(x) / Math.max(rx, 0.01));
      const depth = (1 - fx ** n) ** (1 / n);
      const z = cz + rz * depth + 0.006;
      return [[x, y, z], normalize([x / (rx * rx), 0, (rz * depth) / (rz * rz)])];
    });
  }

  // Dedicated expressive lip-synced mouth particles sculpted below the nose line
  const MOUTH = {
    y: BUST_LIFT + 0.24,
    halfWidth: 0.105,
    halfHeight: 0.017,
  };

  function buildMouth(count) {
    const rand = mulberry(137);
    return collect(count, () => {
      let u = 0;
      let v = 0;
      do {
        u = rand() * 2 - 1;
        v = rand() * 2 - 1;
      } while (Math.abs(v) > (1 - u * u) ** 0.72);
      const x = u * MOUTH.halfWidth;
      const y = MOUTH.y + v * MOUTH.halfHeight + 0.008 * u * u;
      const { rx, rz, cz, n } = section(y - BUST_LIFT);
      const fx = Math.min(0.999, Math.abs(x) / Math.max(rx, 0.01));
      const depth = (1 - fx ** n) ** (1 / n);
      const z = cz + rz * depth + 0.008;
      // Encode normalized mouth coords (u, v) in aNor for clean dynamic speaking articulation
      return [[x, y, z], [u, v, 0]];
    });
  }

  const VERT = `
attribute vec3 aPos;
attribute vec3 aNor;
attribute vec3 aSeed;
attribute float aKind;

uniform vec2 uCenter;
uniform vec2 uScale;
uniform float uSize;
uniform float uTime;
uniform vec2 uBody;
uniform vec2 uHead;
uniform float uRoll;
uniform vec3 uPointer;
uniform vec2 uRipple;
uniform vec3 uTint;

uniform float uListen;
uniform float uThink;
uniform float uGrid;
uniform float uRows;
uniform float uBars;
uniform float uVoice;
uniform float uEyes;
uniform float uEyeScan;
uniform vec2 uEyeLook;
uniform float uSpeak;
uniform float uGlitch;
uniform float uSleep;
uniform float uShed;
uniform float uLevel;
uniform vec2 uMouth;
uniform float uDensity;

varying float vAlpha;
varying vec3 vColor;

const float CAMERA = 5.0;
const float CHIN = ${BUST_LIFT.toFixed(3)};
const vec2 EYE = vec2(${EYE.x.toFixed(3)}, ${EYE.y.toFixed(3)});
const vec2 EYE_HALF = vec2(${EYE.halfWidth.toFixed(3)}, ${EYE.halfHeight.toFixed(3)});
const float MOUTH_Y = ${MOUTH.y.toFixed(3)};

float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }

vec3 turn(vec3 v, vec2 by) {
  float cy = cos(by.x); float sy = sin(by.x);
  float cp = cos(by.y); float sp = sin(by.y);
  vec3 a = vec3(cy * v.x + sy * v.z, v.y, -sy * v.x + cy * v.z);
  return vec3(a.x, cp * a.y - sp * a.z, sp * a.y + cp * a.z);
}

void main() {
  vec3 n0 = normalize(aNor + 0.0001);
  float surface = 1.0 - step(0.5, aKind);
  float isEye = step(0.5, aKind) * (1.0 - step(1.5, aKind));
  float isMouth = step(1.5, aKind);

  float hy = aPos.y - CHIN;
  float head = smoothstep(0.08, 0.26, hy);
  float front = smoothstep(0.0, 0.6, n0.z);
  float around = atan(aPos.x, aPos.z);

  float glow = 0.0;
  float lift = 0.0;

  // LISTENING — face warms slightly
  glow += uListen * head * front * 0.16;

  // RIPPLE — ring spreading from the middle of the face
  float reach = distance(aPos, vec3(0.0, CHIN + 0.5, 0.35));
  float ring = exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2) * uRipple.y;
  glow += ring * 0.8;
  lift += ring * 0.05;

  // THINKING — horizontal light bands around skull + climbing waves on torso
  float band = floor(hy * 10.0);
  float speed = (hash(band) - 0.5) * 5.0;
  float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
  float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
  glow += uThink * mix(climb * 0.55, streak * 1.1, head);
  lift += uThink * head * streak * 0.035 * (0.5 + aSeed.z);

  // RESEARCH — slowly turning latitude and longitude grid
  float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
  float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
  glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.9;

  // REVIEW — scanning beam down front revealing 14 wrapped lines of text
  float row = floor(aPos.y * 14.0);
  float inked = step(fract(aPos.y * 14.0), 0.3) * step(0.12, hash(row + 3.0));
  float belowChin = CHIN - aPos.y;
  float pageHalf = max(0.4 * smoothstep(0.1, -0.05, belowChin), clamp(0.16 + (belowChin - 0.1) * 1.9, 0.2, 1.0));
  float across = mix(aPos.x / (pageHalf * 1.8), around / 3.7, head) + 0.5;
  float text = inked * step(0.0, across) * step(across, 0.7 + 0.3 * hash(row));
  float page = mix(front, smoothstep(-0.45, 0.0, n0.z), head);
  float pass = min(fract(uTime * 0.28) / 0.6, 1.0);
  float beamY = 1.15 - pass * 2.4;
  float beam = exp(-pow((aPos.y - beamY) * 14.0, 2.0));
  glow += uRows * page * (text * smoothstep(beamY, beamY + 0.05, aPos.y) * mix(0.62, 0.34, head) + beam * 0.5);

  // ANALYSE — equalizer columns rising and falling through torso
  float cell = aPos.x * 8.0 + 0.5;
  float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
  float inColumn = step(0.18, fract(cell));
  float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
  glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.9);

  // VOICE — sound enters at both ears and ripples across head & shoulders
  float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(0.34, CHIN + 0.5, 0.0));
  float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
  float entry = exp(-heard * heard * 40.0);
  glow += uVoice * (spread * (1.1 + uLevel * 1.5) + entry * (0.4 + uLevel * 0.9));
  lift += uVoice * spread * uLevel * 0.08;

  // EYES — @movin almond eyes sculpted out of the head; blink naturally, track cursor & scan when reading
  float blinkAt = fract(uTime * 0.23);
  float shut = smoothstep(0.0, 0.025, blinkAt) * (1.0 - smoothstep(0.025, 0.075, blinkAt));
  float open = uEyes * (1.0 - 0.93 * shut);
  float stop = floor(fract(uTime * 0.42) * 5.0) / 4.0;
  float readGaze = (stop - 0.5) * 0.05;
  float idleGaze = uEyeLook.x * 0.024;
  float gaze = mix(idleGaze, readGaze, uEyeScan) * uEyes;
  float gazeY = mix(uEyeLook.y * 0.008, 0.0, uEyeScan) * uEyes;
  vec3 home = aPos;
  if (isEye > 0.5) {
    home.y = EYE.y + gazeY + (home.y - EYE.y) * open;
    home.x += gaze;
  }
  float eyeSide = sign(aPos.x - gaze + 0.0001);
  vec2 fromEye = vec2(abs(aPos.x - gaze) - EYE.x, aPos.y - (EYE.y + gazeY));
  vec2 eyeSq = EYE_HALF * EYE_HALF;
  float halo = exp(-(fromEye.x * fromEye.x / (3.2 * eyeSq.x) + fromEye.y * fromEye.y / (10.0 * eyeSq.y)));
  float drawn = open * exp(-(fromEye.x * fromEye.x / (2.0 * eyeSq.x) + fromEye.y * fromEye.y / (4.4 * eyeSq.y))) * front * head * surface;
  float lineX = clamp(fromEye.x, -EYE_HALF.x * 0.8, EYE_HALF.x * 0.8);
  float outer = smoothstep(EYE.x - 1.7 * EYE_HALF.x, EYE.x - 0.9 * EYE_HALF.x, abs(aPos.x - gaze));
  float bridge = exp(-(aPos.x * aPos.x / (0.5 * EYE.x * EYE.x) + fromEye.y * fromEye.y / (14.0 * eyeSq.y)));
  home.x += eyeSide * (lineX - fromEye.x) * drawn * 0.55 * outer;
  home.y -= fromEye.y * drawn * 0.55 * outer;
  glow += drawn * 0.72 + open * (halo * 0.45 + bridge * 0.2) * front * head * surface;
  lift -= open * halo * outer * front * head * 0.03;
  vec2 inEye = vec2(abs(aPos.x) - EYE.x, aPos.y - EYE.y) / EYE_HALF;
  float core = exp(-(inEye.x * inEye.x * 1.1 + inEye.y * inEye.y * 2.6));

  // MOUTH — 1,100 dedicated particles + surface glow; resting slit when awake, parts dynamically when speaking
  float spoken = step(0.0, uMouth.x);
  float babble = abs(sin(uTime * 7.0) * sin(uTime * 2.3 + 1.0)) * (0.6 + 0.4 * sin(uTime * 13.0));
  float speakActive = clamp(uSpeak, 0.0, 1.0);
  float mouthHalf = mix(0.21, 0.095 * mix(1.0, uMouth.y, 0.4), spoken);
  float mouthX = aPos.x / mouthHalf;
  float lips = max(0.0, 1.0 - abs(mouthX));
  float waveform = (0.008 + 0.068 * babble * abs(sin(aPos.x * 46.0 + uTime * 9.0))) * lips;
  float slit = (0.005 + 0.026 * max(uMouth.x, 0.0)) * max(0.0, 1.0 - mouthX * mouthX);
  float wave = mix(waveform, slit, spoken);
  float mouthY = abs(aPos.y - MOUTH_Y);
  glow += speakActive * step(mouthY, wave) * front * surface * mix(1.1, 0.75, spoken);

  float mouthLight = 0.0;
  if (isMouth > 0.5) {
    float mu = aNor.x;
    float mv = aNor.y;
    float voiceVal = mix(babble, clamp(uMouth.x, 0.0, 1.0), spoken);
    float mouthOpen = mix(0.22 + 0.04 * sin(uTime * 1.4), 0.42 + 2.35 * voiceVal, speakActive) * (1.0 - 0.85 * uSleep);
    float mouthWide = mix(0.95, mix(1.14, mix(1.0, uMouth.y, 0.45), spoken), speakActive);
    float speakWave = speakActive * (1.0 - spoken) * sin(mu * 5.0 - uTime * 10.0) * 0.011 * babble;
    home.x *= mouthWide;
    home.y = MOUTH_Y + (home.y - MOUTH_Y) * mouthOpen + speakWave;
    float lipCore = exp(-(mu * mu * 0.85 + mv * mv * 2.1));
    float innerGap = speakActive * (0.35 + 0.5 * voiceVal) * (1.0 - smoothstep(0.0, 0.52, abs(mv)));
    mouthLight = mix(0.56, 0.94, speakActive) * lipCore * (1.0 - 0.72 * innerGap) * (1.0 - 0.9 * uSleep);
    n0 = vec3(0.0, 0.0, 1.0);
  }

  // ERROR — slices slip sideways and flare
  float slice = floor(aPos.y * 16.0);
  float beat = floor(uTime * 7.0);
  float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
  home.x += uGlitch * slip * 0.22 * surface;
  glow += uGlitch * abs(slip) * 0.9;

  // ASLEEP — slow breath swell
  home *= 1.0 + uSleep * 0.012 * sin(uTime * 1.2);

  // STREAMING — grains drift out off both sides of the head
  float leaving = uShed * step(aSeed.x, 0.32) * head * surface * smoothstep(0.1, 0.3, abs(aPos.x));
  float trip = fract(uTime * 0.25 + aSeed.y);
  home += leaving * 0.9 * vec3(
    sign(aPos.x) * trip * (0.5 + aSeed.z),
    trip * trip * 0.35 + (aSeed.z - 0.5) * trip * 0.3,
    (aSeed.x - 0.16) * trip
  );
  glow += leaving * (1.0 - trip) * 0.6;
  float fade = 1.0 - leaving * trip;

  // Subtle idle grain drift
  vec3 drift = vec3(
    sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
    cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
    sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
  );
  vec3 p = home + (drift * 0.007 + n0 * lift) * surface;

  // Head & body pose
  float bend = smoothstep(-0.05, 0.3, hy);
  vec3 pivot = vec3(0.0, CHIN + 0.02, 0.0);
  p = turn(p - pivot, uHead * bend);
  vec3 n = turn(n0, uHead * bend);
  float cr = cos(uRoll * bend);
  float sr = sin(uRoll * bend);
  p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z) + pivot;
  n = vec3(cr * n.x - sr * n.y, sr * n.x + cr * n.y, n.z);
  p = turn(p, uBody);
  n = turn(n, uBody);

  float persp = CAMERA / (CAMERA - p.z);
  vec2 screen = p.xy * persp;

  // Cursor interaction: particles part around pointer and warm near it
  vec2 away = screen - uPointer.xy;
  float near = exp(-dot(away, away) * 14.0) * uPointer.z;
  screen += normalize(away + 0.0001) * near * 0.09;

  gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

  // Shading: @movin dark glossy solid outlined in rim light
  vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
  float facing = dot(n, toCamera);
  float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
  float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
  float light = 0.07 + 0.45 * key * key + 1.1 * rim + 0.7 * pow(bounce, 3.0);
  light *= 1.0 - 0.3 * max(max(uGrid, uRows), max(uBars, max(uThink, max(uVoice, uEyeScan * uEyes))));
  light += glow + near * 0.45;
  light = mix(light, 0.82 * open * core, isEye);
  light = mix(light, mouthLight, isMouth);
  light *= mix(1.0, 0.3 + 0.14 * sin(uTime * 1.2), uSleep);
  light *= fade;
  light *= mix(mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing)), 1.0, isMouth);
  float hem = mix(smoothstep(-1.0, -0.3, aPos.y), smoothstep(-0.92, -0.62, aPos.y), uRows);
  light *= hem * (0.85 + 0.15 * sin(uTime * 1.3 + aSeed.x * 40.0)) * uDensity;

  vColor = mix(uTint, vec3(1.0), clamp(rim * 0.4 + glow * 0.55 + (isEye + isMouth) * 0.65, 0.0, 1.0));
  gl_PointSize = max(1.0, uSize * (0.8 + 0.7 * light) * persp * (0.75 + 0.5 * aSeed.y));
  vAlpha = clamp(light, 0.0, 1.0);
}
`;

  const FRAG = `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.25, d) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

  const PATTERNS = {
    listening: 'uListen',
    thinking: 'uThink',
    research: 'uGrid',
    review: 'uRows',
    analyse: 'uBars',
    voice: 'uVoice',
    reading: 'uEyes',
    speaking: 'uSpeak',
    error: 'uGlitch',
    asleep: 'uSleep',
    streaming: 'uShed',
  };

  const POSE = {
    listening: { yaw: 0, pitch: 0.16, roll: 0, follow: 0.5 },
    thinking: { yaw: 0.34, pitch: -0.16, roll: 0, follow: 0.15 },
    voice: { yaw: 0, pitch: 0.05, roll: 0.12, follow: 0.2 },
    reading: { yaw: 0, pitch: 0.1, roll: 0, follow: 0.45 },
    speaking: { yaw: 0, pitch: -0.02, roll: 0, follow: 0.5 },
    error: { yaw: 0, pitch: 0.04, roll: -0.1, follow: 0.3 },
    asleep: { yaw: 0, pitch: 0.34, roll: 0.1, follow: 0 },
    streaming: { yaw: 0.25, pitch: -0.04, roll: 0, follow: 0.3 },
  };
  const REST = { yaw: 0, pitch: 0, roll: 0, follow: 1 };

  const STATE_NOTES = {
    idle: 'At rest. Eyes blink & follow cursor; particles part around pointer.',
    listening: 'Listening — head dips forward, face warms, keystrokes ripple across face.',
    thinking: 'Thinking — looks up & away; light bands circle head as waves climb body.',
    voice: 'Voice — sound ripples enter both ears and lift off the surface.',
    research: 'Research — slowly turning latitude and longitude grid.',
    review: 'Review — beam sweeps down front revealing 14 wrapped text lines.',
    analyse: 'Analyse — vertical bars rise and fall through torso.',
    reading: 'Reading — eyes open wide, blink, and scan left-to-right across lines.',
    speaking: 'Speaking — mouth opens into a live waveform synced with voice.',
    streaming: 'Streaming — particles shed from both sides of head and fade.',
    error: 'Error — horizontal slices slip sideways and flare.',
    asleep: 'Asleep — head lowered, eyes & mouth closed, breathing slowly.',
  };

  function compile(gl, type, source) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  let agentMemory = { lastTopic: '', turns: 0 };

  function getPuneTime() {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date());
    } catch {
      return '';
    }
  }

  function answerQuery(raw) {
    const q = String(raw || '').toLowerCase().trim();
    const d = window.PORTFOLIO_DATA;
    const prof = d ? d.profile : {
      email: 'akhileshtribhavannishad1@gmail.com',
      phone: '+91 8097852320',
    };
    const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    const remember = (topic, text) => {
      agentMemory.lastTopic = topic;
      agentMemory.turns += 1;
      return text;
    };

    // Multi-turn follow-up ("tell me more", "what else", "continue", "details")
    if (/^(tell me more|more|details|elaborate|what else|go on|continue|why\??|explain)\b/.test(q)) {
      if (agentMemory.lastTopic === 'bio') {
        return remember('goals', `Beyond coursework at ADYPU, NIAT, Pune, Akhilesh focuses on shipping real-world systems — privacy engines, 3D WebGL experiences, n8n AI pipelines, and IoT hardware — while targeting GSoC 2027 and global engineering roles at Google, Amazon, and Netflix.`);
      }
      if (agentMemory.lastTopic === 'projects') {
        scrollTo('projects');
        return remember('promptwar', `His flagship project is PromptWar 2, a 100% client-side PII sanitization engine that detects emails, phone numbers, IP addresses, PAN, Aadhaar, and credit cards locally using Regex and Luhn validation — zero server data leak. Want to hear about the AR Magic Shield or n8n Automation Suite next?`);
      }
      if (agentMemory.lastTopic === 'promptwar') {
        return remember('ar', `PromptWar 2 supports Full Masking, Partial Masking, and Consistent Pseudonymization, plus a side-by-side diff viewer and sanitized file export. On the creative side, his Browser AR Magic Shield tracks hands in real time with MediaPipe Hands and Three.js!`);
      }
      if (agentMemory.lastTopic === 'oss') {
        return remember('oss', `He contributes pull requests and bug fixes to Oppia's interactive learning platform, FOSSASIA Eventyay's event ticketing UI, and NIAT Web QuizMaster — building a strong foundation for Google Summer of Code 2027.`);
      }
      if (agentMemory.lastTopic === 'skills') {
        return remember('skills', `He pairs core programming in Python, C++, HTML5, CSS, and JavaScript with modern APIs like Supabase, OpenRouter, Google Sheets, and LinkedIn — plus n8n workflows, RAG pipelines, LLM security, Linux, Wireshark, Nmap, and ESP32 IoT sensors.`);
      }
      return remember('help', `Sure! Ask me specifically about PromptWar 2, the Browser AR Magic Shield, n8n AI Suite, ESP32 prototypes, Open Source repos, Certifications, GSoC 2027 goals, or how to contact Akhilesh!`);
    }

    // Master Agent self-identity (always checked BEFORE Akhilesh's bio!)
    if (/your name|what'?s your name|what is your name|who are you|what are you|who is this|call you|master agent|ai name|ur name|introduce yourself|who made you|who built you|who created you/.test(q)) {
      return remember('self', `I am Master Agent, the AI assistant of Akhilesh! Built right inside this 4D particle portfolio, I can walk you through his projects, skills, open-source work, certifications, switch themes, flip his ID pass, or copy his contact details.`);
    }

    // Welcome & natural greetings
    if (/welcome|greet|intro|start/.test(q)) {
      return remember('welcome', `Welcome! I am Master Agent, the AI assistant of Akhilesh. Ask me anything about his projects, skills, open-source contributions, certifications, or contact details — by voice or text!`);
    }
    if (/good morning|good afternoon|good evening|good night/.test(q)) {
      const tod = q.match(/good (morning|afternoon|evening|night)/)[1];
      return remember('greet', `Good ${tod}! I am Master Agent, the AI assistant of Akhilesh. What would you like to explore first — his projects, skills, open-source work, or contact details?`);
    }
    if (/how are you|how'?s it going|what'?s up|how do you do/.test(q)) {
      return remember('greet', `Running at 70,000 particles and 60 frames per second — never felt sharper! I am Master Agent, ready to help you explore Akhilesh's portfolio.`);
    }
    if (/^(hi|hello|hey|namaste|sup|yo|hii+)\b/.test(q)) {
      return remember('greet', `Hey there! I am Master Agent, the AI assistant of Akhilesh. Want to hear about his projects, GSoC 2027 goals, skills, or contact details?`);
    }
    if (/thank|thanks|thx|appreciate|awesome|cool|nice|great|amazing|wow/.test(q)) {
      return remember('thanks', `Glad you like it! If you want to collaborate with Akhilesh or explore more, just ask for his contact details, GitHub, or flip his 3D Builders Access Pass.`);
    }
    if (/^(bye|goodbye|see you|exit|quit)\b/.test(q)) {
      return remember('bye', `See you soon! Thanks for visiting Akhilesh's portfolio. Reach out anytime via email, LinkedIn, or WhatsApp.`);
    }

    // Capabilities & live utilities
    if (/what can you do|help|commands|features|capabilities/.test(q)) {
      return remember('help', `You can ask me about Akhilesh's bio, Python and C++ skills, projects, open-source PRs, certifications, GSoC 2027 roadmap, or Pune time. I can also switch themes like crimson or cobalt, copy his email or phone, jump to any section, or flip his 3D QR ID pass!`);
    }
    if (/time|clock|ist|date|day/.test(q)) {
      const t = getPuneTime();
      return remember('time', t ? `It is currently ${t} IST in Pune, India — where Akhilesh is based and building.` : `Akhilesh is based in Pune, India, on Indian Standard Time.`);
    }
    if (/joke|funny|laugh|humor/.test(q)) {
      const jokes = [
        `Why do programmers prefer dark mode? Because light attracts bugs!`,
        `There are only 10 kinds of people in the world: those who understand binary, and those who do not.`,
        `A SQL query walks into a bar, sees two tables, and asks — can I join you?`,
      ];
      return remember('joke', jokes[agentMemory.turns % jokes.length]);
    }
    if (/copy email|save email/.test(q)) {
      document.querySelector('.copy-email-btn')?.click();
      return remember('contact', `Copied Akhilesh's email address to your clipboard: ${prof.email}`);
    }
    if (/copy phone|copy number/.test(q)) {
      document.querySelector('.copy-text-btn')?.click();
      return remember('contact', `Copied Akhilesh's phone number to your clipboard: ${prof.phone}`);
    }

    // Deep-dive specific projects
    if (/promptwar|pii|privacy|luhn|sanitiz|redact|cyber|security/.test(q)) {
      scrollTo('projects');
      return remember('promptwar', `PromptWar 2 is Akhilesh's zero-server browser PII sanitization engine built for the PromptWars hackathon. It detects emails, phone numbers, IP addresses, PAN, Aadhaar, and credit cards 100% locally using Regex and Luhn validation, with Full Mask, Partial Mask, and Pseudonymization modes.`);
    }
    if (/ar magic|magic shield|ar shield|mediapipe|hand tracking|augmented reality/.test(q)) {
      scrollTo('projects');
      return remember('ar', `The Browser AR Magic Shield is a real-time Augmented Reality web app using MediaPipe Hands and Three.js to track palm and finger landmarks via webcam and render a glowing interactive 3D energy shield straight in the browser.`);
    }
    if (/n8n|automation|workflow|openrouter|sheets|pipeline/.test(q)) {
      scrollTo('projects');
      return remember('n8n', `His n8n AI Workflow Automation Suite connects OpenRouter LLM models, Supabase storage, Google Sheets API, LinkedIn API, and automated email alerts into multi-step autonomous pipelines.`);
    }
    if (/esp32|iot|sensor|oled|bme280|dht11|hc-sr04|mpu6050|hardware|microcontroller/.test(q)) {
      scrollTo('projects');
      return remember('iot', `Akhilesh builds ESP32 Wi-Fi and Bluetooth telemetry prototypes combining BME280, DHT11, HC-SR04 ultrasonic, and MPU6050 motion sensors with live I2C OLED readouts written in C++ and Arduino.`);
    }
    if (/calculator|akhilesh app|single-file|note app/.test(q)) {
      scrollTo('projects');
      return remember('apps', `Akhilesh App is a fast browser note workspace with LocalStorage persistence, and the Cyberpunk Calculator is a zero-dependency neon glass arithmetic app — both built in clean HTML5, CSS3, and Vanilla JavaScript.`);
    }
    if (/project|build|work|portfolio|case stud/.test(q)) {
      scrollTo('projects');
      return remember('projects', `Akhilesh has 5 featured builds: PromptWar 2 PII Privacy Engine, Browser AR Magic Shield, n8n AI Automation Suite, Akhilesh App and Cyberpunk Calculator, and ESP32 Multi-Sensor IoT OLED prototypes. Ask me about any one for a deep dive!`);
    }

    // Specific skills check
    if (/\bpython\b|c\+\+|cpp|\bhtml5?\b|\bcss3?\b|\bjavascript\b/.test(q) && !/contact|email/.test(q)) {
      scrollTo('skills');
      return remember('skills', `Yes! Akhilesh's core programming skills are Python, C++, HTML5, CSS, and JavaScript. He also builds with Three.js, MediaPipe Hands, Supabase, n8n, RAG pipelines, Linux, Wireshark, Nmap, and ESP32 hardware.`);
    }
    if (/skill|tech|stack|language|tool|framework/.test(q)) {
      scrollTo('skills');
      return remember('skills', `Akhilesh's core skills include Python, C++, HTML5, CSS, and JavaScript, along with Three.js, MediaPipe Hands, Supabase, OpenRouter, Google Sheets and LinkedIn APIs, n8n, RAG pipelines, LLM security, Linux, Wireshark, Nmap, and ESP32 hardware sensors.`);
    }

    // Career goals, companies, internships & bio
    if (/google|amazon|netflix|faang|dream|goal|career|future|roadmap|2027/.test(q)) {
      scrollTo('about');
      return remember('goals', `Akhilesh is actively preparing for Google Summer of Code 2027 through sustained open-source pull requests, while targeting software engineering, data science, and AI/ML roles at Google, Amazon, and Netflix.`);
    }
    if (/intern|hire|freelance|collab|available|opportunity|open to/.test(q)) {
      scrollTo('contact');
      return remember('contact', `Yes, Akhilesh is open to open-source collaborations, hackathons, and internship opportunities! You can reach him at ${prof.email} or WhatsApp ${prof.phone}.`);
    }
    if (/where.*live|location|city|pune|india|college|university|campus|study|adypu|niat|education|cohort|who|about|akhilesh|bio/.test(q)) {
      scrollTo('about');
      return remember('bio', `Akhilesh is a first-year student pursuing B.Tech in Computer Science, specializing in Data Science and AI/ML at ADYPU, NIAT, Pune — Class of 2030. He builds zero-server privacy tools, AR WebGL apps, n8n AI automations, and ESP32 IoT systems while preparing for GSoC 2027.`);
    }

    // Open source & credentials (live counts from window.PORTFOLIO_DATA!)
    if (/hacktoberfest|claimsense|winner|first place|top rank|award|trophy/.test(q)) {
      scrollTo('achievements');
      return remember('hacktoberfest', `Akhilesh won Best Open-Source AI Project with ClaimSense at Hacktoberfest 26 Hack Day Pune by NIAT and ADYPU — powered by MLH, DEV, and DigitalOcean — earning Top Rank at the college level!`);
    }
    if (/meity|nasscom|futureskills|gold|100\/100|gen ai cert|score/.test(q)) {
      scrollTo('credentials');
      return remember('gold', `Akhilesh holds 4 GOLD Category certifications from MeitY and NASSCOM FutureSkills Prime, Government of India — including a perfect 100 out of 100 in Gen AI, 83% in Full Stack Web Development, 79% in Python for AI, and 78% in Course on Python!`);
    }
    if (/open source|oss|oppia|eventyay|fossasia|mesa|quizmaster|gsoc|pull request|\bpr\b/.test(q)) {
      scrollTo('open-source');
      return remember('oss', `Akhilesh actively contributes to Oppia, FOSSASIA Eventyay, Mesa with 3 merged PRs in mesa/mesa, and NIAT Web QuizMaster PR #121 as he prepares for Google Summer of Code 2027.`);
    }
    if (/cert|badge|hackathon|udtech|promptwars|doomsnight|aws|arcade|acmegrade|iit delhi|credential/.test(q)) {
      scrollTo('credentials');
      const totalCreds = d && Array.isArray(d.credentials) ? d.credentials.length : 28;
      return remember('creds', `He holds ${totalCreds} verified credentials! Highlights include Hacktoberfest 26 Winner for Best Open-Source AI Project, 4 GOLD certifications from MeitY and NASSCOM including 100 out of 100 in Gen AI, PromptWars with UDTech India, Syntax Squad, and NIAT Pune, Google Student Ambassador 2026, Build and Deploy RAG with AWS, and IIT Delhi Rendezvous Data Science training.`);
    }

    // Contact & socials
    if (/linkedin/.test(q)) {
      scrollTo('contact');
      return remember('contact', `You can connect with Akhilesh on LinkedIn under Akhilesh Nishad — scrolling to his Contact section now!`);
    }
    if (/instagram|insta|\big\b/.test(q)) {
      scrollTo('contact');
      return remember('contact', `Follow Akhilesh on Instagram at akhilesh 12 — link is right in the Contact cards below!`);
    }
    if (/whatsapp|phone|number|call|mobile/.test(q)) {
      scrollTo('contact');
      return remember('contact', `You can call or WhatsApp Akhilesh directly at ${prof.phone}. Want me to copy his number? Just say copy phone!`);
    }
    if (/contact|email|mail|reach|github|repo|social/.test(q)) {
      scrollTo('contact');
      return remember('contact', `You can call or WhatsApp Akhilesh at ${prof.phone}, email ${prof.email}, or connect on LinkedIn, Instagram, and GitHub. Say copy email anytime!`);
    }

    // Interactive scene & UI commands
    if (/theme|color|mode/.test(q)) {
      const m = q.match(/\b(doom|green|emerald|crimson|red|cobalt|blue|solar|amber|yellow|orange)\b/);
      const map = { green: 'doom', emerald: 'doom', red: 'crimson', blue: 'cobalt', amber: 'solar', yellow: 'solar', orange: 'solar' };
      const chosen = m ? (map[m[1]] || m[1]) : '';
      if (chosen) {
        document.querySelector(`[data-set-theme="${chosen}"]`)?.click();
        return remember('theme', `Switched the entire portfolio, 3D scenes, and Master Agent to ${chosen.toUpperCase()} theme!`);
      }
      return remember('theme', `Try saying: switch theme to crimson, cobalt, solar, or doom!`);
    }
    if (/planet|asteroid|orbit|gravity/.test(q)) {
      scrollTo('gravity');
      return remember('planet', `Scrolling to the interactive 3D Asteroid Belt Planet! Drag empty space to fling the belt, or grab and throw a rock to shatter the headline.`);
    }
    if (/gradient|glow|horizon|scroll effect/.test(q)) {
      scrollTo('scroll-reveal');
      return remember('scroll', `Scrolling to the pinned WebGL Scroll Gradient Reveal horizon transition!`);
    }
    if (/signature|liquid|glass|big name/.test(q)) {
      scrollTo('signature');
      return remember('signature', `Scrolling to Akhilesh's liquid glass signature section and portrait at the bottom!`);
    }
    if (/pass|id|qr|badge|scan|flip|lanyard/.test(q)) {
      scrollTo('id-pass');
      setTimeout(() => document.getElementById('flip-pass-btn')?.click(), 650);
      return remember('pass', `Opening Akhilesh's interactive physics Lanyard Badge and flipping it to reveal his scannable GitHub QR code! You can also drag it to swing or flick it sideways to spin.`);
    }
    if (/top|home|up/.test(q)) {
      scrollTo('top');
      return remember('top', `Taking you right back to the top hero reactor!`);
    }
    if (/terminal|console|shell/.test(q)) {
      scrollTo('terminal-lab');
      return remember('terminal', `Scrolling to the live interactive terminal console — try typing help, matrix, or theme cobalt!`);
    }

    // Smart natural fallback
    return remember('help', `I didn't quite catch "${raw}". I am Master Agent — ask me about Akhilesh's bio, Python & C++ skills, PromptWar 2, AR Magic Shield, open-source PRs, GSoC 2027 goals, switch themes, tell a joke, or ask for his contact details!`);
  }

  const CARTESIA_CONFIG = {
    voiceId: 'a825d201-a75b-4b03-8edb-3bf4471008cf', // Daniel — Modern Assistant (Cartesia)
    modelId: 'sonic-english',
    endpoint: 'https://api.cartesia.ai/tts/bytes',
    // Automatically uses the secure Vercel /api/tts proxy when hosted over HTTP(S),
    // and skips proxy fetch when double-clicked locally via file://
    proxyUrl: /^https?:$/i.test(window.location.protocol) ? '/api/tts' : '',
    apiVersion: '2024-06-10',
  };

  const VOICE_PRESETS = {
    studio: { rate: 0.98, pitch: 0.94, label: 'Studio Balanced' },
    warm: { rate: 0.9, pitch: 0.86, label: 'Warm Deep' },
    crisp: { rate: 1.08, pitch: 1.0, label: 'Crisp Fast' },
  };

  let cartesiaProxyUnavailable = false;
  let activeAudioEl = null;

  function getCartesiaApiKey() {
    try {
      return (localStorage.getItem('cartesia_api_key') || '').trim();
    } catch {
      return '';
    }
  }

  function escapeOpt(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => (
      ch === '&' ? '&amp;' :
      ch === '<' ? '&lt;' :
      ch === '>' ? '&gt;' :
      ch === '"' ? '&quot;' : '&#39;'
    ));
  }

  function formatForSpeech(text) {
    return String(text || '')
      .replace(/https?:\/\/\S+/g, 'the linked website')
      .replace(/\bmesa\/mesa\b/gi, 'Mesa')
      .replace(/\bADYPU\b/g, 'A D Y P U')
      .replace(/\bNIAT\b/g, 'N I A T')
      .replace(/\bAI\/ML\b/g, 'A I and M L')
      .replace(/\bB\.Tech\b/g, 'B Tech')
      .replace(/\bGSoC\b/g, 'Google Summer of Code')
      .replace(/\bMeitY\b/gi, 'Meity')
      .replace(/\bNASSCOM\b/gi, 'Nascom')
      .replace(/\bUDTech\b/gi, 'U D Tech')
      .replace(/\bMLH\b/g, 'M L H')
      .replace(/\bFSP\b/g, 'F S P')
      .replace(/\bPII\b/g, 'P I I')
      .replace(/\bQR\b/g, 'Q R')
      .replace(/\bPRs?\b/g, (m) => (m.endsWith('s') ? 'pull requests' : 'pull request'))
      .replace(/\bn8n\b/gi, 'n 8 n')
      .replace(/\bESP32\b/g, 'E S P 32')
      .replace(/\bIoT\b/g, 'I O T')
      .replace(/\bSQL\b/g, 'S Q L')
      .replace(/\bDSA\b/g, 'D S A')
      .replace(/\bWebGL\b/gi, 'Web G L')
      .replace(/C\+\+/g, 'C plus plus')
      .replace(/\bHTML5\b/g, 'H T M L 5')
      .replace(/\bCSS3\b/g, 'C S S 3')
      .replace(/\bCSS\b/g, 'C S S')
      .replace(/\bLLM\b/g, 'L L M')
      .replace(/\bRAG\b/g, 'R A G')
      .replace(/(\d+)\/(\d+)/g, '$1 out of $2')
      .replace(/(\d+)%/g, '$1 percent')
      .replace(/[×·]/g, ' ')
      .replace(/\s—\s/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function speakWithCartesia(text, controller, hooks = {}) {
    const apiKey = getCartesiaApiKey();
    const useProxy = Boolean(CARTESIA_CONFIG.proxyUrl && !cartesiaProxyUnavailable && !apiKey);
    if (!useProxy && !apiKey) return false;

    const url = useProxy ? CARTESIA_CONFIG.proxyUrl : CARTESIA_CONFIG.endpoint;
    const headers = { 'Content-Type': 'application/json' };
    if (!useProxy) {
      headers['X-API-Key'] = apiKey;
      headers['Cartesia-Version'] = CARTESIA_CONFIG.apiVersion;
    }

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model_id: CARTESIA_CONFIG.modelId,
        transcript: text,
        voice: { mode: 'id', id: CARTESIA_CONFIG.voiceId },
        output_format: { container: 'mp3', encoding: 'mp3', sample_rate: 44100 },
      }),
    });
    if (!res.ok) {
      if (useProxy && (res.status === 404 || res.status === 405 || res.status === 503)) {
        cartesiaProxyUnavailable = true;
      }
      throw new Error(`Cartesia HTTP ${res.status}`);
    }

    const blob = await res.blob();
    const audioUrl = URL.createObjectURL(blob);
    const audio = new Audio(audioUrl);
    activeAudioEl = audio;
    if (typeof hooks.rate === 'number') audio.playbackRate = hooks.rate;
    let pulseTimer = null;
    let analyserCtx = null;
    let analyserRaf = 0;

    await new Promise((resolve, reject) => {
      audio.onplay = () => {
        controller.setState('speaking');
        hooks.onStart?.();
        let connectedAnalyser = false;
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) {
            analyserCtx = new AC();
            const src = analyserCtx.createMediaElementSource(audio);
            const analyser = analyserCtx.createAnalyser();
            analyser.fftSize = 128;
            src.connect(analyser);
            analyser.connect(analyserCtx.destination);
            const bins = new Uint8Array(analyser.frequencyBinCount);
            connectedAnalyser = true;
            const pump = () => {
              analyser.getByteFrequencyData(bins);
              let low = 0;
              let high = 0;
              for (let i = 1; i < 10; i += 1) low += bins[i];
              for (let i = 10; i < 24; i += 1) high += bins[i];
              const rms = Math.min(1, (low / (9 * 170)) * 1.35);
              const wide = 0.78 + Math.min(0.55, (high / (14 * 140)) * 0.65);
              controller.setTalkingLevel(rms);
              controller.setMouth?.(rms, wide);
              hooks.onLevel?.(rms, bins);
              analyserRaf = requestAnimationFrame(pump);
            };
            analyserRaf = requestAnimationFrame(pump);
          }
        } catch {
          connectedAnalyser = false;
        }
        if (!connectedAnalyser) {
          let ph = 0;
          pulseTimer = setInterval(() => {
            ph += 0.55;
            const open = Math.max(0.1, Math.min(1, 0.45 + 0.5 * Math.sin(ph) * Math.cos(ph * 0.43)));
            const wide = 0.75 + 0.45 * Math.sin(ph * 0.7);
            controller.setTalkingLevel(open);
            controller.setMouth?.(open, wide);
            hooks.onLevel?.(open);
          }, 80);
        }
      };
      const done = () => {
        if (pulseTimer) clearInterval(pulseTimer);
        if (analyserRaf) cancelAnimationFrame(analyserRaf);
        if (analyserCtx && analyserCtx.close) analyserCtx.close().catch(() => {});
        if (activeAudioEl === audio) activeAudioEl = null;
        URL.revokeObjectURL(audioUrl);
        controller.setMouth?.(-1, 1);
        controller.setTalkingLevel(0);
        controller.setState('idle');
        hooks.onEnd?.();
        resolve();
      };
      audio.onended = done;
      audio.onerror = (err) => {
        if (pulseTimer) clearInterval(pulseTimer);
        if (analyserRaf) cancelAnimationFrame(analyserRaf);
        if (analyserCtx && analyserCtx.close) analyserCtx.close().catch(() => {});
        if (activeAudioEl === audio) activeAudioEl = null;
        controller.setMouth?.(-1, 1);
        URL.revokeObjectURL(audioUrl);
        hooks.onEnd?.();
        reject(err);
      };
      audio.play().catch(reject);
    });
    return true;
  }

  function initAssistantUI(controller) {
    const voiceToggle = document.getElementById('agent-voice-toggle');
    const welcomeBtn = document.getElementById('agent-welcome-btn');
    const micBtn = document.getElementById('agent-mic-btn');
    const stopBtn = document.getElementById('agent-stop-btn');
    const autoBtn = document.getElementById('agent-auto-btn');
    const statusChip = document.getElementById('agent-status-chip');
    const statusText = document.getElementById('agent-status-text');
    const eqEl = document.getElementById('agent-voice-eq');
    const eqBars = eqEl ? Array.from(eqEl.querySelectorAll('b')) : [];
    const chatForm = document.getElementById('agent-chat-form');
    const chatInput = document.getElementById('agent-chat-input');
    const replyBox = document.getElementById('agent-reply');

    // Voice Studio popover controls
    const menuBtn = document.getElementById('agent-voice-menu-btn');
    const voicePanel = document.getElementById('agent-voice-panel');
    const avpActive = document.getElementById('avp-active');
    const avpSelect = document.getElementById('avp-select');
    const avpTest = document.getElementById('avp-test-btn');
    const avpKey = document.getElementById('avp-cartesia-key');
    const avpSaveKey = document.getElementById('avp-save-key');
    const avpStatus = document.getElementById('avp-status');
    const presetsWrap = document.getElementById('avp-presets');
    const rateSlider = document.getElementById('avp-rate');
    const rateVal = document.getElementById('avp-rate-val');
    const pitchSlider = document.getElementById('avp-pitch');
    const pitchVal = document.getElementById('avp-pitch-val');

    const safeGet = (k, fallback) => {
      try {
        const v = localStorage.getItem(k);
        return v === null ? fallback : v;
      } catch {
        return fallback;
      }
    };
    const safeSet = (k, v) => {
      try { localStorage.setItem(k, String(v)); } catch { /* ignore */ }
    };

    let voiceEnabled = true;
    let greeted = false;
    let recognition = null;
    let isListening = false;
    let isSpeaking = false;
    let lastInputWasVoice = false;
    let manualStopRequested = false;
    let speechToken = 0;
    let typeTimer = 0;
    let fallbackSpeakTimer = 0;
    let autoListenTimer = 0;
    let thinkTimer = 0;
    let eqFallbackTimer = 0;

    let selectedVoiceName = safeGet('preferred_browser_voice', '');
    let voicePreset = safeGet('agent_voice_preset', 'studio');
    if (!VOICE_PRESETS[voicePreset]) voicePreset = 'studio';
    let voiceRate = Number(safeGet('agent_voice_rate', VOICE_PRESETS[voicePreset].rate));
    if (!Number.isFinite(voiceRate) || voiceRate < 0.8 || voiceRate > 1.25) voiceRate = VOICE_PRESETS.studio.rate;
    let voicePitch = Number(safeGet('agent_voice_pitch', VOICE_PRESETS[voicePreset].pitch));
    if (!Number.isFinite(voicePitch) || voicePitch < 0.75 || voicePitch > 1.2) voicePitch = VOICE_PRESETS.studio.pitch;
    let autoChat = safeGet('agent_auto_chat', 'false') === 'true';

    function setEqLevel(level = 0, bins = null) {
      if (!eqBars.length) return;
      const n = eqBars.length;
      for (let i = 0; i < n; i += 1) {
        let h;
        if (bins && bins.length > 20) {
          const binVal = bins[2 + i * 3] / 255;
          h = Math.max(0.22, Math.min(1, 0.22 + binVal * 0.92));
        } else {
          const bell = 1 - Math.abs(i - (n - 1) / 2) / ((n + 1) / 2);
          const wave = 0.72 + 0.28 * Math.sin(performance.now() * 0.015 + i * 1.15);
          h = Math.max(0.2, Math.min(1, 0.2 + level * bell * wave * 1.05));
        }
        eqBars[i].style.setProperty('--eq-scale', h.toFixed(2));
      }
    }

    function resetEq() {
      eqBars.forEach((b) => b.style.setProperty('--eq-scale', '0.22'));
    }

    function setHudStatus(mode, label) {
      if (statusText && label) statusText.textContent = label;
      if (statusChip) {
        statusChip.classList.toggle('is-speaking', mode === 'speaking');
        statusChip.classList.toggle('is-listening', mode === 'listening');
        statusChip.classList.toggle('is-thinking', mode === 'thinking');
      }
      if (eqEl) {
        eqEl.classList.toggle('is-speaking', mode === 'speaking');
        eqEl.classList.toggle('is-listening', mode === 'listening');
      }
      if (replyBox) {
        replyBox.classList.toggle('is-speaking', mode === 'speaking');
      }
      if (stopBtn) {
        stopBtn.hidden = mode !== 'speaking';
      }
    }

    function syncVoiceControls() {
      if (rateSlider) rateSlider.value = String(voiceRate);
      if (rateVal) rateVal.textContent = `${voiceRate.toFixed(2)}×`;
      if (pitchSlider) pitchSlider.value = String(voicePitch);
      if (pitchVal) pitchVal.textContent = voicePitch.toFixed(2);
      if (presetsWrap) {
        presetsWrap.querySelectorAll('[data-preset]').forEach((btn) => {
          btn.classList.toggle('is-active', btn.getAttribute('data-preset') === voicePreset);
        });
      }
      if (autoBtn) {
        autoBtn.classList.toggle('is-active', autoChat);
        autoBtn.setAttribute('aria-pressed', String(autoChat));
        autoBtn.textContent = autoChat ? '↻ AUTO-ON' : '↻ AUTO-CHAT';
      }
      if (voiceToggle) {
        voiceToggle.classList.toggle('is-active', voiceEnabled);
        voiceToggle.textContent = voiceEnabled ? '🔊 VOICE ON' : '🔇 MUTED';
      }
    }

    function clearTypewriter() {
      if (typeTimer) {
        clearInterval(typeTimer);
        typeTimer = 0;
      }
    }

    function typeReply(text, token) {
      if (!replyBox) return;
      clearTypewriter();
      replyBox.hidden = false;
      const full = String(text || '');
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        replyBox.textContent = full;
        return;
      }
      replyBox.textContent = '';
      let idx = 0;
      const step = Math.max(1, Math.ceil(full.length / 85));
      typeTimer = window.setInterval(() => {
        if (token !== speechToken) {
          clearTypewriter();
          return;
        }
        idx = Math.min(full.length, idx + step);
        replyBox.textContent = full.slice(0, idx);
        if (idx >= full.length) clearTypewriter();
      }, 22);
    }

    function stopSpeaking({ silent = false } = {}) {
      speechToken += 1;
      isSpeaking = false;
      if (!silent) manualStopRequested = true;
      clearTimeout(thinkTimer);
      clearTimeout(fallbackSpeakTimer);
      clearTimeout(autoListenTimer);
      if (eqFallbackTimer) {
        clearInterval(eqFallbackTimer);
        eqFallbackTimer = 0;
      }
      clearTypewriter();
      if (activeAudioEl) {
        try {
          activeAudioEl.pause();
          activeAudioEl.currentTime = 0;
        } catch { /* ignore */ }
        activeAudioEl = null;
      }
      if ('speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
      }
      controller.setMouth?.(-1, 1);
      controller.setTalkingLevel(0);
      resetEq();
      if (!isListening) {
        controller.setState('idle');
        setHudStatus('idle', 'MASTER AGENT · ONLINE');
      }
    }

    function maybeAutoListen(token) {
      if (!autoChat || !lastInputWasVoice || manualStopRequested || !voiceEnabled) return;
      if (token !== speechToken || isListening) return;
      clearTimeout(autoListenTimer);
      autoListenTimer = window.setTimeout(() => {
        if (autoChat && !isSpeaking && !isListening && !manualStopRequested && token === speechToken) {
          startListening();
        }
      }, 380);
    }

    // Preload neural voices asynchronously (Edge/Chrome populate voices after load)
    let cachedVoices = [];
    function refreshVoices() {
      if ('speechSynthesis' in window) {
        cachedVoices = window.speechSynthesis.getVoices() || [];
      }
      populateVoiceSelect();
      updateActiveLabel();
    }

    function updateActiveLabel() {
      if (!avpActive) return;
      if (getCartesiaApiKey()) {
        avpActive.textContent = `Cartesia: Daniel · ${VOICE_PRESETS[voicePreset]?.label || 'Custom'}`;
        return;
      }
      if (CARTESIA_CONFIG.proxyUrl && !cartesiaProxyUnavailable) {
        avpActive.textContent = 'Cartesia: Daniel (/api/tts)';
        return;
      }
      const v = pickBestVoice();
      avpActive.textContent = v ? v.name : 'No browser voice found';
    }

    function populateVoiceSelect() {
      if (!avpSelect) return;
      const voices = cachedVoices.length
        ? cachedVoices
        : (window.speechSynthesis ? window.speechSynthesis.getVoices() : []);
      if (!voices.length) {
        avpSelect.innerHTML = '<option value="">Loading voices...</option>';
        return;
      }

      const sorted = [...voices].sort((a, b) => {
        const score = (v) => {
          let s = 0;
          if (/en[-_]IN/i.test(v.lang)) s += 110;
          else if (/^en/i.test(v.lang)) s += 45;
          if (/Prabhat|Rishi|Ravi|Daniel/i.test(v.name)) s += 65;
          if (/Natural|Neural|Online/i.test(v.name)) s += 42;
          if (/Google UK English Male/i.test(v.name)) s += 38;
          if (/Male|Guy|Ryan|Davis|George|Andrew|Brian/i.test(v.name)) s += 18;
          return s;
        };
        return score(b) - score(a);
      });

      const current = selectedVoiceName || (pickBestVoice() ? pickBestVoice().name : '');
      avpSelect.innerHTML = sorted
        .map((v) => {
          const sel = v.name === current ? 'selected' : '';
          const tag = v.lang ? ` (${v.lang})` : '';
          return `<option value="${escapeOpt(v.name)}" ${sel}>${escapeOpt(v.name + tag)}</option>`;
        })
        .join('');
    }

    if (menuBtn && voicePanel) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = voicePanel.hidden;
        voicePanel.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        if (open) {
          refreshVoices();
          syncVoiceControls();
          if (avpKey) avpKey.value = getCartesiaApiKey();
        }
      });
      voicePanel.addEventListener('click', (e) => e.stopPropagation());
      document.addEventListener('click', () => {
        if (!voicePanel.hidden) {
          voicePanel.hidden = true;
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    if (presetsWrap) {
      presetsWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-preset]');
        if (!btn) return;
        const key = btn.getAttribute('data-preset');
        const p = VOICE_PRESETS[key];
        if (!p) return;
        voicePreset = key;
        voiceRate = p.rate;
        voicePitch = p.pitch;
        safeSet('agent_voice_preset', voicePreset);
        safeSet('agent_voice_rate', voiceRate);
        safeSet('agent_voice_pitch', voicePitch);
        syncVoiceControls();
        updateActiveLabel();
      });
    }

    if (rateSlider) {
      rateSlider.addEventListener('input', () => {
        voiceRate = Number(rateSlider.value);
        safeSet('agent_voice_rate', voiceRate);
        if (rateVal) rateVal.textContent = `${voiceRate.toFixed(2)}×`;
      });
    }

    if (pitchSlider) {
      pitchSlider.addEventListener('input', () => {
        voicePitch = Number(pitchSlider.value);
        safeSet('agent_voice_pitch', voicePitch);
        if (pitchVal) pitchVal.textContent = voicePitch.toFixed(2);
      });
    }

    if (avpSelect) {
      avpSelect.addEventListener('change', () => {
        selectedVoiceName = avpSelect.value;
        safeSet('preferred_browser_voice', selectedVoiceName);
        updateActiveLabel();
      });
    }

    if (avpTest) {
      avpTest.addEventListener('click', () => {
        voiceEnabled = true;
        manualStopRequested = false;
        syncVoiceControls();
        speakText('Hi, I am Master Agent, the AI assistant of Akhilesh. Welcome to the portfolio!');
      });
    }

    if (avpSaveKey && avpKey) {
      avpSaveKey.addEventListener('click', () => {
        const k = avpKey.value.trim();
        try {
          if (k) localStorage.setItem('cartesia_api_key', k);
          else localStorage.removeItem('cartesia_api_key');
        } catch {
          // Ignore
        }
        cartesiaProxyUnavailable = false;
        updateActiveLabel();
        if (avpStatus) {
          avpStatus.textContent = k
            ? '✓ Key saved locally! Testing Cartesia Daniel now...'
            : 'Key cleared — using selected neural browser voice.';
        }
        if (k) {
          voiceEnabled = true;
          manualStopRequested = false;
          syncVoiceControls();
          speakText('Welcome! I am Daniel, speaking live through Cartesia for Akhilesh.');
        }
      });
    }

    if (stopBtn) {
      stopBtn.addEventListener('click', () => stopSpeaking({ silent: false }));
    }

    if (autoBtn) {
      autoBtn.addEventListener('click', () => {
        autoChat = !autoChat;
        safeSet('agent_auto_chat', autoChat);
        syncVoiceControls();
        if (autoChat) {
          manualStopRequested = false;
          if (replyBox) {
            replyBox.hidden = false;
            replyBox.textContent = 'Auto-Chat enabled — tap Speak once and I will keep listening after each reply.';
          }
        }
      });
    }

    refreshVoices();
    syncVoiceControls();
    if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }

    function pickBestVoice() {
      const voices = cachedVoices.length
        ? cachedVoices
        : (window.speechSynthesis ? window.speechSynthesis.getVoices() : []);
      if (!voices.length) return null;

      if (selectedVoiceName) {
        const chosen = voices.find((v) => v.name === selectedVoiceName);
        if (chosen) return chosen;
      }

      const preferred = [
        (v) => /Prabhat/i.test(v.name) && /Natural|Neural|Online/i.test(v.name),
        (v) => /Prabhat/i.test(v.name),
        (v) => /en[-_]IN/i.test(v.lang) && /(male|ravi|rishi|prabhat|arjun|hemant|kiran|kabir)/i.test(v.name),
        (v) => /Rishi/i.test(v.name),
        (v) => /Ravi/i.test(v.name),
        (v) => /en[-_]IN/i.test(v.lang) && !/(neerja|heera|kalpana|swara|female|aria|jenny)/i.test(v.name),
        (v) => /en[-_]IN/i.test(v.lang),
        (v) => /Microsoft\s+(Guy|Ryan|Davis|Andrew|Brian|Eric|Steffan|Christopher|George).*(Natural|Neural|Online)/i.test(v.name),
        (v) => /Google\s+UK\s+English\s+Male/i.test(v.name),
        (v) => /(Daniel|Oliver|Arthur|Aaron|Alex|Fred|Tom|Male)/i.test(v.name) && /^en/i.test(v.lang),
        (v) => /^en/i.test(v.lang),
      ];
      for (const test of preferred) {
        const match = voices.find(test);
        if (match) return match;
      }
      return voices[0];
    }

    async function speakText(text) {
      stopSpeaking({ silent: true });
      const token = speechToken;
      manualStopRequested = false;
      typeReply(text, token);

      if (!voiceEnabled) {
        isSpeaking = true;
        controller.setState('speaking');
        setHudStatus('speaking', 'RESPONDING · TEXT');
        controller.setMouth?.(-1, 1);
        controller.setTalkingLevel(0.65);
        eqFallbackTimer = window.setInterval(() => {
          if (token !== speechToken) return;
          setEqLevel(0.32 + Math.random() * 0.45);
        }, 90);
        fallbackSpeakTimer = window.setTimeout(() => {
          if (token !== speechToken) return;
          clearInterval(eqFallbackTimer);
          eqFallbackTimer = 0;
          isSpeaking = false;
          controller.setTalkingLevel(0);
          resetEq();
          controller.setState('idle');
          setHudStatus('idle', 'MASTER AGENT · ONLINE');
        }, Math.min(4800, 1400 + text.length * 24));
        return;
      }

      const spokenText = formatForSpeech(text);

      // 1) Try Cartesia Sonic ("Daniel") via /api/tts proxy (cached once unavailable) or local key
      if (getCartesiaApiKey() || (CARTESIA_CONFIG.proxyUrl && !cartesiaProxyUnavailable)) {
        try {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          const ok = await speakWithCartesia(spokenText, controller, {
            rate: voiceRate,
            onStart: () => {
              if (token !== speechToken) return;
              isSpeaking = true;
              setHudStatus('speaking', 'SPEAKING · NEURAL HD');
            },
            onLevel: (rms, bins) => {
              if (token !== speechToken) return;
              setEqLevel(rms, bins);
            },
            onEnd: () => {
              if (token !== speechToken) return;
              isSpeaking = false;
              resetEq();
              setHudStatus('idle', 'MASTER AGENT · ONLINE');
              maybeAutoListen(token);
            },
          });
          if (ok) return;
        } catch (err) {
          console.warn('Cartesia TTS unavailable, falling back to browser voice:', err);
          updateActiveLabel();
        }
      }

      if (token !== speechToken) return;

      // 2) Graceful fallback: best local browser Indian English / male neural voice
      if (!('speechSynthesis' in window)) {
        isSpeaking = true;
        controller.setState('speaking');
        setHudStatus('speaking', 'SPEAKING');
        controller.setMouth?.(-1, 1);
        controller.setTalkingLevel(0.65);
        fallbackSpeakTimer = window.setTimeout(() => {
          if (token !== speechToken) return;
          isSpeaking = false;
          controller.setTalkingLevel(0);
          resetEq();
          controller.setState('idle');
          setHudStatus('idle', 'MASTER AGENT · ONLINE');
        }, Math.min(4800, 1400 + text.length * 24));
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.lang = 'en-IN';
        const v = pickBestVoice();
        if (v) {
          utter.voice = v;
          utter.lang = v.lang || 'en-IN';
        }
        utter.rate = voiceRate;
        utter.pitch = voicePitch;
        utter.volume = 1.0;

        let pulseTimer = null;
        let lastBoundaryMs = 0;
        utter.onboundary = (ev) => {
          if (token !== speechToken) return;
          lastBoundaryMs = performance.now();
          const idx = ev.charIndex || 0;
          const seg = spokenText.slice(idx, idx + (ev.charLength || 6));
          const ch = (seg.match(/[aeioumbp]/i) || seg)[0] || '';
          const c = ch.toLowerCase();
          if (/[a]/i.test(c)) controller.setMouth?.(0.92, 1.04);
          else if (/[ei]/i.test(c)) controller.setMouth?.(0.62, 1.32);
          else if (/[ou]/i.test(c)) controller.setMouth?.(0.82, 0.6);
          else if (/[mbp]/i.test(c)) controller.setMouth?.(0.08, 0.95);
          else controller.setMouth?.(0.55, 1.0);
        };
        utter.onstart = () => {
          if (token !== speechToken) {
            try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
            return;
          }
          isSpeaking = true;
          controller.setState('speaking');
          setHudStatus('speaking', 'SPEAKING · LIVE');
          let ph = 0;
          pulseTimer = setInterval(() => {
            if (token !== speechToken) {
              clearInterval(pulseTimer);
              return;
            }
            const lvl = 0.32 + Math.random() * 0.64;
            controller.setTalkingLevel(lvl);
            setEqLevel(lvl);
            if (performance.now() - lastBoundaryMs > 180) {
              ph += 0.65;
              const open = Math.max(0.08, Math.min(1, 0.42 + 0.52 * Math.sin(ph) * Math.cos(ph * 0.4)));
              const wide = 0.72 + 0.48 * Math.sin(ph * 0.75);
              controller.setMouth?.(open, wide);
            }
          }, 80);
        };
        const finish = () => {
          if (pulseTimer) clearInterval(pulseTimer);
          if (token !== speechToken) return;
          isSpeaking = false;
          controller.setMouth?.(-1, 1);
          controller.setTalkingLevel(0);
          resetEq();
          controller.setState('idle');
          setHudStatus('idle', 'MASTER AGENT · ONLINE');
          maybeAutoListen(token);
        };
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);
      } catch {
        if (token !== speechToken) return;
        isSpeaking = false;
        controller.setMouth?.(-1, 1);
        resetEq();
        controller.setState('idle');
        setHudStatus('idle', 'MASTER AGENT · ONLINE');
      }
    }

    function runVoiceCommand(q) {
      const lower = q.toLowerCase().trim();
      if (/^(stop|be quiet|quiet|silence|hush|shut up)\b/.test(lower)) {
        stopSpeaking({ silent: false });
        if (replyBox) {
          replyBox.hidden = false;
          replyBox.textContent = 'Stopped speaking. Ready whenever you are!';
        }
        return true;
      }
      if (/^(mute|turn off voice|voice off)$/.test(lower)) {
        voiceEnabled = false;
        stopSpeaking({ silent: false });
        syncVoiceControls();
        if (replyBox) {
          replyBox.hidden = false;
          replyBox.textContent = 'Voice muted — replies will continue in text.';
        }
        return true;
      }
      if (/^(unmute|turn on voice|voice on)$/.test(lower)) {
        voiceEnabled = true;
        manualStopRequested = false;
        syncVoiceControls();
        speakText('Voice is back on! What would you like to know next?');
        return true;
      }
      if (/speak faster|talk faster|faster voice|speed up/.test(lower)) {
        voiceRate = Math.min(1.25, Math.round((voiceRate + 0.1) * 100) / 100);
        safeSet('agent_voice_rate', voiceRate);
        syncVoiceControls();
        speakText(`Speed set to ${voiceRate.toFixed(2)} times.`);
        return true;
      }
      if (/speak slower|talk slower|slower voice|slow down/.test(lower)) {
        voiceRate = Math.max(0.8, Math.round((voiceRate - 0.1) * 100) / 100);
        safeSet('agent_voice_rate', voiceRate);
        syncVoiceControls();
        speakText(`Speed set to ${voiceRate.toFixed(2)} times.`);
        return true;
      }
      if (/normal speed|reset voice|default speed/.test(lower)) {
        voicePreset = 'studio';
        voiceRate = VOICE_PRESETS.studio.rate;
        voicePitch = VOICE_PRESETS.studio.pitch;
        safeSet('agent_voice_preset', voicePreset);
        safeSet('agent_voice_rate', voiceRate);
        safeSet('agent_voice_pitch', voicePitch);
        syncVoiceControls();
        speakText('Voice reset to Studio Balanced preset.');
        return true;
      }
      if (/auto ?chat on|enable auto ?chat|hands ?free on/.test(lower)) {
        autoChat = true;
        safeSet('agent_auto_chat', true);
        syncVoiceControls();
        speakText('Hands-free auto chat is now enabled.');
        return true;
      }
      if (/auto ?chat off|disable auto ?chat|hands ?free off/.test(lower)) {
        autoChat = false;
        safeSet('agent_auto_chat', false);
        syncVoiceControls();
        speakText('Auto chat turned off.');
        return true;
      }
      return false;
    }

    function triggerWelcome() {
      greeted = true;
      lastInputWasVoice = false;
      speakText(answerQuery('welcome'));
    }

    function handleQuery(raw, fromVoice = false) {
      const q = (raw || '').trim();
      if (!q) return;
      lastInputWasVoice = fromVoice;
      if (chatInput) chatInput.value = '';
      if (runVoiceCommand(q)) return;
      stopSpeaking({ silent: true });
      const token = speechToken;
      controller.setState('thinking');
      setHudStatus('thinking', 'THINKING...');
      if (replyBox) {
        replyBox.hidden = false;
        replyBox.textContent = 'Thinking...';
      }
      thinkTimer = window.setTimeout(() => {
        if (token !== speechToken) return;
        speakText(answerQuery(q));
      }, 280);
    }

    if (welcomeBtn) welcomeBtn.addEventListener('click', triggerWelcome);
    if (voiceToggle) {
      voiceToggle.addEventListener('click', () => {
        voiceEnabled = !voiceEnabled;
        syncVoiceControls();
        if (!voiceEnabled) stopSpeaking({ silent: false });
      });
    }

    if (chatForm && chatInput) {
      chatInput.addEventListener('input', () => {
        controller.ripple?.(0.95);
        if (chatInput.value.trim()) {
          controller.setState('listening');
          setHudStatus('listening', 'TYPING...');
        }
      });
      chatInput.addEventListener('focus', () => {
        if (chatInput.value.trim()) controller.setState('listening');
      });
      chatInput.addEventListener('blur', () => {
        if (!chatInput.value.trim() && !isSpeaking && !isListening) {
          controller.setState('idle');
          setHudStatus('idle', 'MASTER AGENT · ONLINE');
        }
      });
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleQuery(chatInput.value, false);
      });
    }

    document.querySelectorAll('[data-agent-ask]').forEach((btn) => {
      btn.addEventListener('click', () => handleQuery(btn.getAttribute('data-agent-ask') || '', false));
    });

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    function startListening() {
      if (!micBtn) return;
      if (!SpeechRec) {
        speakText('Voice microphone input works best in Google Chrome or Microsoft Edge. You can type your question in the box below!');
        return;
      }
      if (isListening && recognition) {
        recognition.stop();
        return;
      }
      stopSpeaking({ silent: true });
      manualStopRequested = false;
      recognition = new SpeechRec();
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      isListening = true;
      micBtn.classList.add('is-listening');
      micBtn.textContent = '● LISTENING...';
      controller.setState('listening');
      setHudStatus('listening', 'LISTENING...');
      setEqLevel(0.45);

      let finalTranscript = '';
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const tr = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalTranscript += tr;
          else interim += tr;
        }
        setEqLevel(0.55 + Math.random() * 0.42);
        if (chatInput) chatInput.value = finalTranscript || interim;
      };
      recognition.onerror = () => {
        isListening = false;
        micBtn.classList.remove('is-listening');
        micBtn.textContent = '🎙 SPEAK';
        resetEq();
        controller.setState('idle');
        setHudStatus('idle', 'MASTER AGENT · ONLINE');
        if (replyBox) {
          replyBox.hidden = false;
          replyBox.textContent = 'Microphone access unavailable — try typing your message below!';
        }
      };
      recognition.onend = () => {
        isListening = false;
        micBtn.classList.remove('is-listening');
        micBtn.textContent = '🎙 SPEAK';
        resetEq();
        const spoken = (finalTranscript || (chatInput ? chatInput.value : '')).trim();
        if (spoken) handleQuery(spoken, true);
        else {
          controller.setState('idle');
          setHudStatus('idle', 'MASTER AGENT · ONLINE');
        }
      };
      try {
        recognition.start();
      } catch {
        isListening = false;
        micBtn.classList.remove('is-listening');
        micBtn.textContent = '🎙 SPEAK';
        resetEq();
        controller.setState('idle');
        setHudStatus('idle', 'MASTER AGENT · ONLINE');
      }
    }

    if (micBtn) {
      micBtn.addEventListener('click', startListening);
    }

    const sectionEl = document.getElementById('ai-agent');
    if (sectionEl) {
      sectionEl.addEventListener(
        'pointerdown',
        (e) => {
          if (!greeted && !e.target.closest('button, input, select')) triggerWelcome();
        },
        { once: true }
      );
    }

    if (replyBox) {
      replyBox.hidden = false;
      replyBox.textContent = 'Welcome! Click "Say Welcome", tap the Mic, or enable Auto-Chat for hands-free voice conversation with Akhilesh’s AI Assistant.';
    }
  }

  function createAgentEngine() {
    const canvas = document.getElementById('particle-agent-canvas');
    const stage = document.getElementById('particle-agent-stage');
    const controls = document.getElementById('agent-state-bar');
    const noteEl = document.getElementById('agent-state-note');
    if (!canvas || !stage) return null;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return null;

    const vert = compile(gl, gl.VERTEX_SHADER, VERT);
    const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const program = gl.createProgram();
    if (!vert || !frag || !program) return null;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 640 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const surface = isMobile ? 28000 : 64000;
    const eyes = 2400;
    const mouthCount = 1100;
    const count = surface + eyes + mouthCount;

    const bust = buildBust(surface);
    const eyeShape = buildEyes(eyes);
    const mouthShape = buildMouth(mouthCount);
    const targetPos = new Float32Array(count * 3);
    const targetNor = new Float32Array(count * 3);
    targetPos.set(bust.pos);
    targetPos.set(eyeShape.pos, surface * 3);
    targetPos.set(mouthShape.pos, (surface + eyes) * 3);
    targetNor.set(bust.nor);
    targetNor.set(eyeShape.nor, surface * 3);
    targetNor.set(mouthShape.nor, (surface + eyes) * 3);

    const kind = new Float32Array(count);
    kind.fill(1, surface, surface + eyes);
    kind.fill(2, surface + eyes, count);

    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const stiff = new Float32Array(count);
    const seed = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      stiff[i] = 14 + Math.random() * 26;
      seed[i * 3] = Math.random();
      seed[i * 3 + 1] = Math.random();
      seed[i * 3 + 2] = Math.random();
    }
    if (reduced) pos.set(targetPos);
    else for (let i = 0; i < count * 3; i += 1) pos[i] = (Math.random() - 0.5) * 6;

    function attr(name, arr, usage, size = 3) {
      const buf = gl.createBuffer();
      const loc = gl.getAttribLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, usage);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    }

    const posBuffer = attr('aPos', pos, gl.DYNAMIC_DRAW);
    attr('aNor', targetNor, gl.STATIC_DRAW);
    attr('aSeed', seed, gl.STATIC_DRAW);
    attr('aKind', kind, gl.STATIC_DRAW, 1);

    const u = (n) => gl.getUniformLocation(program, n);
    const uCenter = u('uCenter');
    const uScale = u('uScale');
    const uSize = u('uSize');
    const uTime = u('uTime');
    const uBody = u('uBody');
    const uHead = u('uHead');
    const uRoll = u('uRoll');
    const uPointer = u('uPointer');
    const uRipple = u('uRipple');
    const uLevel = u('uLevel');
    const uDensity = u('uDensity');
    const uTint = u('uTint');
    const uEyeScan = u('uEyeScan');
    const uEyeLook = u('uEyeLook');
    const uMouth = u('uMouth');
    const pNames = Object.keys(PATTERNS);
    const pLocs = pNames.map((k) => u(PATTERNS[k]));
    const eyesIdx = pNames.indexOf('reading');
    const weights = pNames.map((k) => (k === 'reading' ? 0.78 : 0));
    let eyeScan = 0;
    let mouthOpen = -1;
    let mouthWide = 1;
    let mouthTargetOpen = -1;
    let mouthTargetWide = 1;

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let state = 'idle';
    let frame = { w: 0, h: 0, unit: 120 };
    let dpr = 1;
    let time = 0;
    let headYaw = 0;
    let headPitch = 0;
    let headRoll = 0;
    let follow = 1;
    let lookX = 0;
    let lookY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let presence = 0;
    let ptr = { x: 0, y: 0, on: false };
    let rippleAge = 100;
    let rippleStrength = 0;
    let loud = 0;
    let extLevel = 0;
    let theme = document.documentElement.getAttribute('data-theme') || 'doom';

    function measure() {
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75);
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cw = Math.max(1, Math.round(r.width * dpr));
      const ch = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      frame = { w: r.width, h: r.height, unit: (r.height * 0.72) / 2.2 };
    }

    new ResizeObserver(measure).observe(stage);
    measure();

    function syncStateButtons(next) {
      if (controls) {
        controls.querySelectorAll('[data-agent-state]').forEach((b) => {
          const active = b.getAttribute('data-agent-state') === next;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-checked', String(active));
        });
      }
      if (noteEl) noteEl.textContent = STATE_NOTES[next] || '';
    }

    function setState(next) {
      state = next;
      syncStateButtons(next);
      rippleAge = 0;
      rippleStrength = 0.7;
      if (next !== 'idle') ptr.on = false;
    }

    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      ptr = { x: e.clientX, y: e.clientY, on: state === 'idle' };
    });
    stage.addEventListener('pointerleave', () => { ptr.on = false; });
    stage.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, form')) return;
      rippleAge = 0;
      rippleStrength = 1.4;
      for (let i = 0; i < count; i += 1) {
        const kick = 0.4 + Math.random() * 0.9;
        const j = i * 3;
        vel[j] += targetNor[j] * kick;
        vel[j + 1] += targetNor[j + 1] * kick;
        vel[j + 2] += targetNor[j + 2] * kick;
      }
      window.dispatchEvent(new CustomEvent('portfolio:sfx', { detail: 'pulse' }));
    });

    if (controls) {
      controls.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-agent-state]');
        if (btn) setState(btn.getAttribute('data-agent-state') || 'idle');
      });
    }

    window.addEventListener('portfolio:theme', (e) => {
      theme = e.detail || 'doom';
    });

    let raf = 0;
    let last = 0;

    function draw() {
      if (!frame.w || gl.isContextLost()) return;
      gl.clear(gl.COLOR_BUFFER_BIT);
      // Lift bust cleanly above the assistant dock so head & shoulders match @movin framing
      gl.uniform2f(uCenter, 0, 0.2);
      gl.uniform2f(uScale, (frame.unit * 2) / frame.w, (frame.unit * 2) / frame.h);
      gl.uniform1f(uSize, Math.max(1, frame.unit * 0.0052) * dpr);
      gl.uniform1f(uDensity, clamp((frame.unit / 150) ** 0.9, 0.18, 1.0));
      const tint = THEME_TINTS[theme] || THEME_TINTS.doom;
      gl.uniform3f(uTint, tint[0], tint[1], tint[2]);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uHead, headYaw + lookX * 0.5 * follow, headPitch + lookY * 0.24 * follow);
      gl.uniform2f(uBody, lookX * 0.12 * follow + Math.sin(time * 0.4) * 0.05, lookY * 0.05 * follow + Math.sin(time * 0.31) * 0.02);
      gl.uniform1f(uRoll, headRoll);
      gl.uniform1f(uLevel, loud);
      gl.uniform3f(uPointer, pointerX, pointerY, presence);
      gl.uniform2f(uRipple, rippleAge, rippleStrength);
      gl.uniform1f(uEyeScan, eyeScan);
      gl.uniform2f(uEyeLook, clamp(lookX * 1.1 + headYaw * 0.6, -1, 1), clamp(-lookY * 0.8 - headPitch * 0.5, -1, 1));
      gl.uniform2f(uMouth, mouthOpen, mouthWide);
      pLocs.forEach((loc, i) => gl.uniform1f(loc, weights[i]));
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
      gl.drawArrays(gl.POINTS, 0, count);
    }

    function step(dt) {
      const damp = Math.exp(-dt * 7);
      for (let i = 0; i < count; i += 1) {
        const k = stiff[i] * dt;
        const b = i * 3;
        for (let j = b; j < b + 3; j += 1) {
          const v = (vel[j] + (targetPos[j] - pos[j]) * k) * damp;
          vel[j] = v;
          pos[j] += v * dt;
        }
      }
      const ease = Math.min(1, dt * 2.6);
      pNames.forEach((name, i) => {
        let goal = state === name ? 1 : 0;
        if (i === eyesIdx) {
          goal = state === 'asleep' ? 0 : (state === 'reading' ? 1 : (state === 'thinking' ? 0.55 : 0.78));
        }
        weights[i] += (goal - weights[i]) * ease;
      });
      eyeScan += ((state === 'reading' ? 1 : 0) - eyeScan) * ease;
      if (mouthTargetOpen < 0) {
        mouthOpen = -1;
        mouthWide = 1;
      } else {
        const mEase = Math.min(1, dt * 18);
        if (mouthOpen < 0) mouthOpen = mouthTargetOpen;
        else mouthOpen += (mouthTargetOpen - mouthOpen) * mEase;
        mouthWide += (mouthTargetWide - mouthWide) * mEase;
      }
      const pose = POSE[state] || REST;
      headYaw += (pose.yaw - headYaw) * ease;
      headPitch += (pose.pitch - headPitch) * ease;
      headRoll += (pose.roll - headRoll) * ease;
      follow += (pose.follow - follow) * ease;

      const synthetic = state === 'voice'
        ? 0.14 + 0.58 * (Math.max(0, Math.sin(time * 1.3)) ** 0.4) * (0.5 + 0.5 * Math.sin(time * 17 + Math.sin(time * 5.3) * 2))
        : 0;
      const targetLoud = Math.max(extLevel, synthetic);
      loud += (targetLoud - loud) * Math.min(1, dt * 14);

      const rect = canvas.getBoundingClientRect();
      const ux = (ptr.x - rect.left - frame.w / 2) / frame.unit;
      const uy = -(ptr.y - rect.top - frame.h * 0.38) / frame.unit;
      presence += ((ptr.on ? 1 : 0) - presence) * Math.min(1, dt * 5);
      if (ptr.on) {
        const quick = Math.min(1, dt * 12);
        pointerX += (ux - pointerX) * quick;
        pointerY += (uy - pointerY) * quick;
      }
      const lazy = Math.min(1, dt * 3);
      lookX += ((ptr.on ? clamp(ux / 3.5, -1, 1) : 0) - lookX) * lazy;
      lookY += ((ptr.on ? clamp(-uy / 3, -1, 1) : 0) - lookY) * lazy;
      rippleAge += dt;
    }

    let contextLost = false;
    function tick(now) {
      raf = 0;
      if (contextLost || gl.isContextLost()) return;
      const dt = Math.min(0.022, Math.max(0.001, (now - last) / 1000));
      last = now;
      time += dt;
      step(dt);
      draw();
      raf = requestAnimationFrame(tick);
    }

    function syncVisibility(isVisible) {
      if (contextLost) return;
      if (isVisible) {
        measure();
        if (!raf) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(raf);
      raf = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      contextLost = false;
      syncVisibility(true);
    });

    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(([entry]) => {
        syncVisibility(entry.isIntersecting);
      }, { rootMargin: '240px 0px' }).observe(stage);
    }

    const checkScrollVisible = () => {
      const r = stage.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      if (r.bottom >= -240 && r.top <= vh + 240 && !raf) {
        syncVisibility(true);
      }
    };
    window.addEventListener('scroll', checkScrollVisible, { passive: true });
    checkScrollVisible();

    syncStateButtons('idle');
    return {
      setState,
      setTalkingLevel(v) { extLevel = clamp01(v); },
      setMouth(open, wide = 1) {
        mouthTargetOpen = open < 0 ? -1 : clamp01(open);
        mouthTargetWide = clamp(wide, 0.4, 1.6);
      },
      ripple(strength = 1) {
        rippleAge = 0;
        rippleStrength = strength;
      },
    };
  }

  function boot() {
    let ctrl = null;
    try {
      ctrl = createAgentEngine();
    } catch (err) {
      console.warn('Particle agent WebGL fallback:', err);
    }
    initAssistantUI(ctrl || { setState() {}, setTalkingLevel() {}, setMouth() {}, ripple() {} });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
