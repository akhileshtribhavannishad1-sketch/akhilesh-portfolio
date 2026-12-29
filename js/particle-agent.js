/**
 * Particle Agent — Clean Original Faceless WebGL Bust + Voice-to-Voice & Text-to-Text AI Assistant
 * Plain WebGL, zero external 3D libraries.
 * Restores the ultra-clean original faceless glossy bust (~50k grains desktop / ~22k mobile)
 * with all 12 cross-fading states, cursor following, spring scatter pulse, live theme tint,
 * AND full talking AI assistant (Say Welcome, Voice-to-Voice mic, Text-to-Text chat).
 */

(function () {
  'use strict';

  const THEME_TINTS = {
    doom: [0.88, 1.0, 0.94],
    crimson: [1.0, 0.86, 0.89],
    cobalt: [0.86, 0.95, 1.0],
    solar: [1.0, 0.94, 0.8],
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
  const SHOULDER = 1.08;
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
      n: 2 + 0.85 * smooth(COLLAR - 0.04, COLLAR - 0.5, y),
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

  // Sleek Daft-Punk / Vision-Pro curved cyber visor band (ZERO creepy dots/horror!)
  const EYE = { x: 0.0, y: BUST_LIFT + 0.47, halfWidth: 0.285, halfHeight: 0.048 };

  function buildMouth(count) {
    // Sleek continuous luminous voice horizon ribbon (zero jagged dots or creepy lips!)
    const rand = mulberry(137);
    const BAR_Y = BUST_LIFT + 0.21;
    const HW = 0.145;
    return collect(count, () => {
      const u = rand() * 2 - 1;
      const x = u * HW;
      const env = Math.max(0.15, 1 - u * u);
      const y = BAR_Y + (rand() - 0.5) * 0.011 * env;
      const { rx, rz, cz, n } = section(y - BUST_LIFT);
      const fx = Math.min(0.999, Math.abs(x) / Math.max(rx, 0.01));
      const depth = (1 - fx ** n) ** (1 / n);
      const z = cz + rz * depth + 0.012;
      return [[x, y, z], [u, (rand() < 0.5 ? 1 : -1), 0]];
    });
  }

  // GOD-TIER Savile Row Tailored Suit Coat / Blazer (Filled satin lapels, shirt V, tie + bar, pocket square, structured shoulders & seams)
  function buildSuit(count) {
    const rand = mulberry(271);
    const onTorso = (x, y, pushZ = 0.015) => {
      const { rx, rz, cz, n } = section(y - BUST_LIFT);
      const fx = Math.min(0.992, Math.abs(x) / Math.max(rx, 0.01));
      const depth = (1 - fx ** n) ** (1 / n);
      return [x, y, cz + rz * depth + pushZ];
    };
    const vAt = (y) => 0.016 + Math.max(0, (y + 0.68) / 0.64) * 0.2;
    return collect(count, (i) => {
      const p = i / count;
      const side = rand() < 0.5 ? -1 : 1;
      let x = 0;
      let y = -0.3;
      let sheen = 0.9; // encoded in normal.x for crisp satin vs trim contrast
      let white = 0.65; // encoded in normal.y

      if (p < 0.18) {
        // Bold inner satin V-lapel roll edges
        const t = rand();
        y = -0.68 + t * 0.64;
        x = side * (vAt(y) + (rand() - 0.5) * 0.008);
        sheen = 1.0;
        white = 0.82;
      } else if (p < 0.34) {
        // Crisp outer peaked lapel edge curving sharply up to notch
        const t = rand();
        y = -0.64 + t * 0.58;
        const flare = 0.115 + 0.048 * Math.sin(t * Math.PI * 0.85);
        const peak = y > -0.24 ? -0.052 : 0;
        x = side * (vAt(y) + flare + peak + (rand() - 0.5) * 0.008);
        sheen = 0.96;
        white = 0.72;
      } else if (p < 0.48) {
        // Silky filled satin sheen inside both peaked lapels (makes coat read SOLID 3D!)
        const t = rand();
        y = -0.63 + t * 0.56;
        const inner = vAt(y);
        const flare = 0.115 + 0.048 * Math.sin(t * Math.PI * 0.85);
        const peak = y > -0.24 ? -0.052 : 0;
        x = side * (inner + rand() * Math.max(0.02, flare + peak));
        sheen = 0.36;
        white = 0.38;
      } else if (p < 0.54) {
        // Sharp peaked lapel notch diagonal step
        const t = rand();
        const ny = -0.24;
        const inner = vAt(ny);
        x = side * (inner + 0.062 + t * 0.072);
        y = ny + t * 0.032 + (rand() - 0.5) * 0.006;
        sheen = 1.0;
        white = 0.88;
      } else if (p < 0.62) {
        // Structured crisp dress-shirt collar wings hugging neck
        const t = rand();
        x = side * (0.032 + t * 0.165);
        y = -0.065 + t * 0.058 + (rand() - 0.5) * 0.007;
        sheen = 0.98;
        white = 0.94;
      } else if (p < 0.72) {
        // Windsor necktie knot + sculpted blade + gleaming silver tie bar clip
        const t = rand();
        if (t < 0.22) {
          y = -0.14 + (rand() - 0.5) * 0.065;
          x = (rand() - 0.5) * (0.065 - (y + 0.14) * 0.22);
          sheen = 0.95;
          white = 0.72;
        } else if (t < 0.30) {
          // Crisp gleaming horizontal tie bar clip
          y = -0.4 + (rand() - 0.5) * 0.009;
          x = (rand() - 0.5) * 0.088;
          sheen = 1.2;
          white = 1.0;
        } else {
          const bt = rand();
          y = -0.66 + bt * 0.48;
          const bw = 0.054 * (1 - bt * 0.45);
          x = (rand() - 0.5) * 2 * bw;
          sheen = 0.62;
          white = 0.48;
        }
      } else if (p < 0.80) {
        // Structured padded blazer shoulder seams curving crisply outward
        const t = rand();
        x = side * (0.21 + t * 0.76);
        y = -0.05 - Math.pow(t, 1.15) * 0.42 + (rand() - 0.5) * 0.01;
        sheen = 0.72;
        white = 0.55;
      } else if (p < 0.86) {
        // Armhole / sleeve crease lines framing athletic chest
        const t = rand();
        x = side * (0.58 + Math.sin(t * Math.PI) * 0.06 + t * 0.06);
        y = -0.26 - t * 0.62 + (rand() - 0.5) * 0.008;
        sheen = 0.58;
        white = 0.4;
      } else if (p < 0.91) {
        // Tailored vertical front jacket princess/dart seams + center closure seam
        if (rand() < 0.32) {
          const t = rand();
          x = (rand() - 0.5) * 0.008;
          y = -0.68 - t * 0.3;
        } else {
          const t = rand();
          x = side * (0.24 + (1 - t) * 0.05);
          y = -0.52 - t * 0.44;
        }
        sheen = 0.52;
        white = 0.36;
      } else if (p < 0.965) {
        // Left-chest welt pocket + crisp folded white pocket square peeking above!
        if (rand() < 0.48) {
          x = 0.28 + rand() * 0.21;
          y = -0.49 + (rand() - 0.5) * 0.009;
          sheen = 0.92;
          white = 0.78;
        } else {
          // Sharp white pocket square triangle peak
          const u = rand();
          const v = rand() * (1 - Math.abs(u - 0.5) * 1.9);
          x = 0.31 + u * 0.14;
          y = -0.482 + v * 0.065;
          sheen = 1.05;
          white = 0.98;
        }
      } else {
        // 2 gleaming center suit buttons + tiny glowing lapel pin crest
        if (rand() < 0.72) {
          const by = rand() < 0.5 ? -0.71 : -0.85;
          const a = rand() * Math.PI * 2;
          const r = rand() * 0.025;
          x = Math.cos(a) * r;
          y = by + Math.sin(a) * r;
          sheen = 1.15;
          white = 0.95;
        } else {
          const a = rand() * Math.PI * 2;
          const r = rand() * 0.017;
          x = 0.2 + Math.cos(a) * r;
          y = -0.3 + Math.sin(a) * r;
          sheen = 1.25;
          white = 1.0;
        }
      }
      return [onTorso(x, y), [sheen, white, 1]];
    });
  }

  function buildHalo(count) {
    // Combines 3 crossed 3D gyroscopic orbital rings + REAL 4D Tesseract (16 vertices, 32 edges)!
    const pos = new Float32Array(count * 3);
    const nor = new Float32Array(count * 3);
    const ringCount = Math.floor(count * 0.46);

    // 3D Gyroscopic Rings (aNor.y = 0, aNor.x = ring id 0..2, aNor.z = base angle)
    for (let i = 0; i < ringCount; i += 1) {
      const ringId = i % 3;
      const a = Math.random() * Math.PI * 2;
      const r = (ringId === 0 ? 0.78 : ringId === 1 ? 0.94 : 1.06) + (Math.random() - 0.5) * 0.016;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.008;
      pos[i * 3 + 2] = Math.sin(a) * r;
      nor[i * 3] = ringId;
      nor[i * 3 + 1] = 0; // 0 = 3D ring
      nor[i * 3 + 2] = a;
    }

    // REAL 4D Tesseract edges (aNor.y = 1, aNor.x = 4D w coordinate)
    const verts4 = [];
    for (let i = 0; i < 16; i += 1) {
      verts4.push([
        i & 1 ? 1 : -1,
        i & 2 ? 1 : -1,
        i & 4 ? 1 : -1,
        i & 8 ? 1 : -1,
      ]);
    }
    const edges4 = [];
    for (let i = 0; i < 16; i += 1) {
      for (let j = i + 1; j < 16; j += 1) {
        const diff = (i ^ j);
        if (diff === 1 || diff === 2 || diff === 4 || diff === 8) {
          edges4.push([verts4[i], verts4[j]]);
        }
      }
    }
    const tessCount = count - ringCount;
    for (let k = 0; k < tessCount; k += 1) {
      const i = ringCount + k;
      const [a, b] = edges4[k % edges4.length];
      const t = Math.random();
      pos[i * 3] = a[0] + (b[0] - a[0]) * t;
      pos[i * 3 + 1] = a[1] + (b[1] - a[1]) * t;
      pos[i * 3 + 2] = a[2] + (b[2] - a[2]) * t;
      nor[i * 3] = a[3] + (b[3] - a[3]) * t; // 4D w coord!
      nor[i * 3 + 1] = 1; // 1 = 4D Tesseract
      nor[i * 3 + 2] = t;
    }
    return { pos, nor };
  }

  function buildEyes(count) {
    const rand = mulberry(83);
    return collect(count, () => {
      // Smooth curved cyber visor wrapping across upper head
      const u = rand() * 2 - 1; // -1..1 across visor width
      const v = rand() * 2 - 1;
      const archY = -0.018 * u * u;
      const taper = Math.sqrt(Math.max(0.18, 1 - Math.pow(Math.abs(u), 3.2)));
      const x = u * EYE.halfWidth;
      const y = EYE.y + archY + v * EYE.halfHeight * taper;
      const { rx, rz, cz, n } = section(y - BUST_LIFT);
      const fx = Math.min(0.996, Math.abs(x) / Math.max(rx, 0.01));
      const depth = (1 - fx ** n) ** (1 / n);
      const z = cz + rz * depth + 0.014;
      // Encode u in normal.x and v in normal.y for live visor scanner beam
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
uniform float uSpeak;
uniform float uGlitch;
uniform float uSleep;
uniform float uShed;
uniform float uLevel;
uniform float uDensity;

varying float vAlpha;
varying vec3 vColor;

const float CAMERA = 5.0;
const float CHIN = ${BUST_LIFT.toFixed(3)};
const vec2 EYE = vec2(${EYE.x.toFixed(3)}, ${EYE.y.toFixed(3)});
const vec2 EYE_HALF = vec2(${EYE.halfWidth.toFixed(3)}, ${EYE.halfHeight.toFixed(3)});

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
  float isHalo = step(1.5, aKind) * (1.0 - step(2.5, aKind));
  float isMouth = step(2.5, aKind) * (1.0 - step(3.5, aKind));
  float isSuit = step(3.5, aKind);

  float hy = aPos.y - CHIN;
  float head = smoothstep(0.08, 0.26, hy);
  float front = smoothstep(0.0, 0.6, n0.z);
  float around = atan(aPos.x, aPos.z);

  float glow = 0.0;
  float lift = 0.0;

  glow += uListen * head * front * 0.2;

  float reach = distance(aPos, vec3(0.0, CHIN + 0.5, 0.35));
  float ring = exp(-pow((reach - uRipple.x * 1.7) * 8.0, 2.0)) * exp(-uRipple.x * 2.2) * uRipple.y;
  glow += ring * 0.9;
  lift += ring * 0.06;

  float band = floor(hy * 10.0);
  float speed = (hash(band) - 0.5) * 5.0;
  float streak = pow(0.5 + 0.5 * sin(around * 2.0 + uTime * speed + hash(band + 7.0) * 6.283), 5.0);
  float climb = pow(0.5 + 0.5 * sin(aPos.y * 7.0 - uTime * 4.5), 10.0);
  glow += uThink * mix(climb * 0.58, streak * 1.15, head);
  lift += uThink * head * streak * 0.038 * (0.5 + aSeed.z);

  float lat = smoothstep(0.9, 1.0, abs(sin(hy * 22.0)));
  float lon = smoothstep(0.9, 1.0, abs(sin(around * 4.0 + uTime * 0.5)));
  glow += uGrid * max(lat, lon) * mix(0.35, 1.0, head) * 0.95;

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
  glow += uRows * page * (text * smoothstep(beamY, beamY + 0.05, aPos.y) * mix(0.62, 0.34, head) + beam * 0.55);

  float cell = aPos.x * 8.0 + 0.5;
  float level = -1.0 + (0.45 + 0.55 * (0.5 + 0.5 * sin(uTime * 1.6 + hash(floor(cell)) * 6.283))) * 2.0;
  float inColumn = step(0.18, fract(cell));
  float cap = exp(-pow((aPos.y - level) * 18.0, 2.0));
  glow += uBars * front * inColumn * (step(aPos.y, level) * 0.4 + cap * 0.95);

  float heard = distance(vec3(abs(aPos.x), aPos.yz), vec3(0.34, CHIN + 0.5, 0.0));
  float spread = pow(0.5 + 0.5 * sin(heard * 26.0 - uTime * 6.0), 4.0) * exp(-heard * 0.9);
  float entry = exp(-heard * heard * 40.0);
  glow += uVoice * (spread * (1.1 + uLevel * 1.5) + entry * (0.4 + uLevel * 0.9));
  lift += uVoice * spread * uLevel * 0.08;

  float blinkAt = fract(uTime * 0.22);
  float shut = smoothstep(0.0, 0.025, blinkAt) * (1.0 - smoothstep(0.025, 0.07, blinkAt));
  float open = uEyes * (1.0 - 0.72 * shut);
  float stop = floor(fract(uTime * 0.42) * 5.0) / 4.0;
  float readScan = (stop - 0.5) * 1.4;
  float idleScan = sin(uTime * 1.45) * 0.72 + clamp(uPointer.x * 0.22, -0.5, 0.5) * uPointer.z;
  float scanPos = mix(idleScan, readScan, uEyeScan);
  vec3 home = aPos;
  // Curved Daft-Punk / Vision-Pro visor band with live sweeping optical scanner beam
  float vu = aNor.x;
  float vv = aNor.y;
  float visorBorder = smoothstep(0.76, 0.98, abs(vv)) + smoothstep(0.84, 1.0, abs(vu));
  float visorScan = exp(-pow((vu - scanPos) / 0.22, 2.0));
  float visorGrid = 0.5 + 0.5 * sin(vu * 42.0 - uTime * 3.2);
  float eyeLum = (0.18 + visorBorder * 0.48 + visorScan * 1.05 + visorGrid * 0.08) * open;
  if (isEye > 0.5) {
    home.y = EYE.y - 0.018 * vu * vu + (home.y - (EYE.y - 0.018 * vu * vu)) * mix(0.28, 1.0, open);
  }

  // Soft ambient visor glow projected softly across upper face surface
  float visorGlowY = exp(-pow((aPos.y - EYE.y) / 0.085, 2.0)) * smoothstep(0.36, 0.14, abs(aPos.x));
  glow += open * visorGlowY * 0.18 * front * head * surface;

  // Sleek continuous glowing voice horizon ribbon (zero dots, zero creepy lips!)
  float speakAmp = max(uLevel, abs(sin(uTime * 6.5) * sin(uTime * 2.2 + 0.8)) * (0.55 + 0.45 * sin(uTime * 11.0)));
  if (isMouth > 0.5) {
    float mu = aNor.x;
    float env = max(0.1, 1.0 - mu * mu);
    float wave = sin(mu * 12.0 - uTime * 11.5) * 0.032 * speakAmp * env;
    float wave2 = cos(mu * 7.0 + uTime * 7.2) * 0.016 * speakAmp * env;
    home.y = (CHIN + 0.21) + (home.y - (CHIN + 0.21)) * (0.7 + uSpeak * 1.4) + uSpeak * (wave + wave2 * aNor.y);
  }

  // Subtle torso shirt sheen supporting the crisp dedicated suit particles
  float absX = abs(aPos.x);
  float torsoMask = front * surface * smoothstep(CHIN + 0.04, CHIN - 0.08, aPos.y) * step(-0.98, aPos.y);
  float vOpen = max(0.0, 0.018 + clamp((aPos.y + 0.68) / 0.64, 0.0, 1.0) * 0.19);
  float inShirt = (1.0 - smoothstep(vOpen - 0.015, vOpen + 0.015, absX)) * smoothstep(-0.7, -0.58, aPos.y);
  glow += torsoMask * inShirt * 0.18 * (1.0 - uSleep * 0.5);

  // Serene living vertical breath pulse sweeping gently up shoulders to crown
  float breathY = mod(uTime * 0.38 - 0.6, 2.2) - 1.05;
  float breathWave = exp(-pow((aPos.y - breathY) * 2.4, 2.0)) * 0.26 * surface * (1.0 - uSleep);
  glow += breathWave;

  // REAL 4D TESSERACT (Stereographic 4D -> 3D projection) + 3 CROSSED 3D GYRO RINGS!
  float isTess = aNor.y;
  float haloSpark = 0.0;
  float haloDepth = 1.0;
  if (isHalo > 0.5) {
    if (isTess > 0.5) {
      // True 4D coordinates (x, y, z, w) rotating in XW, ZW, and YW planes!
      vec4 v4 = vec4(aPos, aNor.x);
      float aXW = uTime * 0.42;
      float c1 = cos(aXW), s1 = sin(aXW);
      v4.xw = vec2(v4.x * c1 - v4.w * s1, v4.x * s1 + v4.w * c1);
      float aZW = uTime * 0.29;
      float c2 = cos(aZW), s2 = sin(aZW);
      v4.zw = vec2(v4.z * c2 - v4.w * s2, v4.z * s2 + v4.w * c2);
      float aXZ = uTime * 0.19;
      float c3 = cos(aXZ), s3 = sin(aXZ);
      v4.xz = vec2(v4.x * c3 - v4.z * s3, v4.x * s3 + v4.z * c3);
      float p4 = 1.9 / (2.8 - v4.w);
      home = v4.xyz * p4 * 0.62;
      home.y += CHIN + 0.44 + sin(uTime * 0.85) * 0.025;
      haloSpark = pow(0.5 + 0.5 * sin(aNor.z * 6.283 - uTime * 2.6 + v4.w), 4.0);
      haloDepth = clamp(0.42 + (v4.w + 1.0) * 0.34, 0.25, 1.0);
    } else {
      float rid = aNor.x;
      float ang = aNor.z + uTime * (rid < 0.5 ? 0.34 : (rid < 1.5 ? -0.26 : 0.18));
      float r = rid < 0.5 ? 0.78 : (rid < 1.5 ? 0.94 : 1.06);
      float rxA = rid < 0.5 ? 0.32 : (rid < 1.5 ? -0.44 : 1.18);
      float rzA = rid < 0.5 ? 0.14 : (rid < 1.5 ? 0.48 : -0.34);
      vec3 hp = vec3(cos(ang) * r, 0.0, sin(ang) * r);
      hp = vec3(hp.x, hp.y * cos(rxA) - hp.z * sin(rxA), hp.y * sin(rxA) + hp.z * cos(rxA));
      hp = vec3(hp.x * cos(rzA) - hp.y * sin(rzA), hp.x * sin(rzA) + hp.y * cos(rzA), hp.z);
      hp.y += CHIN + 0.44;
      home = hp;
      haloSpark = pow(0.5 + 0.5 * sin(ang * 2.0 - uTime * 2.8), 6.0);
      haloDepth = 0.82;
    }
  }

  float slice = floor(aPos.y * 16.0);
  float beat = floor(uTime * 7.0);
  float slip = (hash(slice + beat * 1.7) - 0.5) * step(0.72, hash(slice * 3.1 + beat));
  home.x += uGlitch * slip * 0.22 * surface;
  glow += uGlitch * abs(slip) * 0.95;

  home *= 1.0 + uSleep * 0.012 * sin(uTime * 1.2);

  float leaving = uShed * step(aSeed.x, 0.32) * head * surface * smoothstep(0.1, 0.3, abs(aPos.x));
  float trip = fract(uTime * 0.25 + aSeed.y);
  home += leaving * 0.9 * vec3(
    sign(aPos.x) * trip * (0.5 + aSeed.z),
    trip * trip * 0.35 + (aSeed.z - 0.5) * trip * 0.3,
    (aSeed.x - 0.16) * trip
  );
  glow += leaving * (1.0 - trip) * 0.65;
  float fade = 1.0 - leaving * trip;

  vec3 drift = vec3(
    sin(uTime * (0.5 + aSeed.x) + aSeed.y * 6.283),
    cos(uTime * (0.4 + aSeed.y) + aSeed.z * 6.283),
    sin(uTime * (0.45 + aSeed.z) + aSeed.x * 6.283)
  );
  vec3 p = home + (drift * 0.007 + n0 * lift) * surface;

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

  vec2 away = screen - uPointer.xy;
  float near = exp(-dot(away, away) * 14.0) * uPointer.z;
  screen += normalize(away + 0.0001) * near * 0.09;

  gl_Position = vec4(uCenter + screen * uScale, 0.0, 1.0);

  vec3 toCamera = normalize(vec3(-p.xy, CAMERA - p.z));
  float facing = dot(n, toCamera);
  float rim = pow(1.0 - clamp(abs(facing), 0.0, 1.0), 2.4);
  float key = max(dot(n, normalize(vec3(-0.5, 0.8, 0.55))), 0.0);
  float bounce = max(dot(n, normalize(vec3(0.0, -0.85, 0.5))), 0.0);
  float light = 0.06 + 0.44 * key * key + 1.18 * rim + 0.68 * pow(bounce, 3.0);
  light *= 1.0 - 0.3 * max(max(uGrid, uRows), max(uBars, max(uThink, max(uVoice, uEyeScan))));
  light += glow + near * 0.45;
  light = mix(light, eyeLum, isEye);
  light = mix(light, (0.34 + haloSpark * 0.85) * haloDepth, isHalo);
  light = mix(light, clamp(0.48 + uSpeak * (0.48 + speakAmp * 0.45), 0.0, 1.25) * (1.0 - uSleep * 0.4), isMouth);
  light = mix(light, aNor.x * 0.88 * (1.0 - uSleep * 0.45), isSuit);
  light *= mix(1.0, 0.3 + 0.14 * sin(uTime * 1.2), uSleep);
  light *= fade;
  light *= mix(mix(0.1, 1.0, smoothstep(-0.2, 0.15, facing)), 1.0, max(max(isHalo, isMouth), isSuit));
  float hem = mix(mix(smoothstep(-1.0, -0.3, aPos.y), smoothstep(-0.92, -0.62, aPos.y), uRows), 1.0, max(isHalo, isMouth));
  hem = max(hem, isSuit * smoothstep(-1.02, -0.76, aPos.y) * 0.78);
  light *= hem * (0.86 + 0.14 * sin(uTime * 1.3 + aSeed.x * 40.0)) * uDensity;

  vec3 eyeCol = mix(uTint, vec3(1.0), clamp(visorScan * 0.9 + 0.15, 0.0, 1.0));
  vec3 haloCol = mix(uTint, vec3(1.0), clamp(haloSpark * 0.85 + 0.25 * isTess, 0.0, 1.0));
  vec3 mouthCol = mix(uTint, vec3(1.0), clamp(0.45 + uSpeak * 0.5, 0.0, 1.0));
  vec3 suitCol = mix(uTint, vec3(1.0), clamp(aNor.y, 0.25, 1.0));
  vColor = mix(uTint, vec3(1.0), clamp(rim * 0.56 + glow * 0.52, 0.0, 1.0));
  vColor = mix(vColor, eyeCol, isEye);
  vColor = mix(vColor, haloCol, isHalo);
  vColor = mix(vColor, mouthCol, isMouth);
  vColor = mix(vColor, suitCol, isSuit);
  gl_PointSize = max(1.0, uSize * (0.76 + 0.62 * light) * persp * (0.72 + 0.48 * aSeed.y) * mix(1.0, 0.82, isHalo));
  vAlpha = clamp(light, 0.0, 1.0);
}
`;

  const FRAG = `
precision mediump float;
varying float vAlpha;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.08, d) * vAlpha;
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
    idle: 'At rest with live eyes — follows your cursor and particles part around it.',
    listening: 'Listening to your voice... speak clearly into your microphone.',
    thinking: 'Bands of light circle the head; waves climb the body.',
    voice: 'Rings spread from both ears, pulsing with voice.',
    research: 'A slowly turning grid of latitude and longitude.',
    review: 'A beam sweeps down the front, leaving lines of text behind.',
    analyse: 'Columns rise and fall through the chest.',
    reading: 'Eyes open, blink, and flick along lines of text.',
    speaking: 'Speaking aloud with a live mouth waveform.',
    streaming: 'Particles drift off both sides of the head and fade out.',
    error: 'Slices slip sideways and flare.',
    asleep: 'Head lowered, dimmed, breathing slowly.',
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

    // Open source & credentials
    if (/open source|oss|oppia|eventyay|fossasia|quizmaster|gsoc|pull request|\bpr\b/.test(q)) {
      scrollTo('open-source');
      return remember('oss', `Akhilesh actively contributes pull requests to Oppia, FOSSASIA Eventyay, and NIAT Web QuizMaster as he prepares for Google Summer of Code 2027.`);
    }
    if (/cert|badge|hackathon|doomsnight|aws|arcade|hacktoberfest|acmegrade|iit delhi|credential|award/.test(q)) {
      scrollTo('credentials');
      return remember('creds', `He holds 9 verified credentials including Google Student Ambassador Program 2026, Build and Deploy RAG with AWS, ML Sprint Doomsnight, Google Cloud Arcade and Hacktoberfest 2026, IIT Delhi Rendezvous Data Science training, and LLM Security Fundamentals.`);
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
    if (/pass|id|qr|badge|scan|flip/.test(q)) {
      scrollTo('id-pass');
      setTimeout(() => document.getElementById('flip-pass-btn')?.click(), 650);
      return remember('pass', `Opening Akhilesh's 3D Builders Access Pass and flipping to his new blue-to-violet scannable GitHub QR code!`);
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

  function getCartesiaApiKey() {
    try {
      return (localStorage.getItem('cartesia_api_key') || '').trim();
    } catch {
      return '';
    }
  }

  function formatForSpeech(text) {
    return String(text || '')
      .replace(/\bADYPU\b/g, 'A D Y P U')
      .replace(/\bNIAT\b/g, 'N I A T')
      .replace(/\bAI\/ML\b/g, 'A I and M L')
      .replace(/\bB\.Tech\b/g, 'B Tech')
      .replace(/\bGSoC\b/g, 'Google Summer of Code')
      .replace(/\bPII\b/g, 'P I I')
      .replace(/\bn8n\b/gi, 'n 8 n')
      .replace(/\bESP32\b/g, 'E S P 32')
      .replace(/\bIoT\b/g, 'I O T')
      .replace(/C\+\+/g, 'C plus plus')
      .replace(/\bHTML5\b/g, 'H T M L 5')
      .replace(/\bCSS3\b/g, 'C S S 3')
      .replace(/\bCSS\b/g, 'C S S')
      .replace(/\bLLM\b/g, 'L L M')
      .replace(/\bRAG\b/g, 'R A G')
      .replace(/\s—\s/g, ', ');
  }

  async function speakWithCartesia(text, controller) {
    const apiKey = getCartesiaApiKey();
    if (!CARTESIA_CONFIG.proxyUrl && !apiKey) return false;

    const url = CARTESIA_CONFIG.proxyUrl || CARTESIA_CONFIG.endpoint;
    const headers = { 'Content-Type': 'application/json' };
    if (!CARTESIA_CONFIG.proxyUrl) {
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
    if (!res.ok) throw new Error(`Cartesia HTTP ${res.status}`);

    const blob = await res.blob();
    const audioUrl = URL.createObjectURL(blob);
    const audio = new Audio(audioUrl);
    let pulseTimer = null;

    await new Promise((resolve, reject) => {
      audio.onplay = () => {
        controller.setState('speaking');
        pulseTimer = setInterval(() => controller.setTalkingLevel(0.4 + Math.random() * 0.6), 95);
      };
      const done = () => {
        if (pulseTimer) clearInterval(pulseTimer);
        URL.revokeObjectURL(audioUrl);
        controller.setTalkingLevel(0);
        controller.setState('idle');
        resolve();
      };
      audio.onended = done;
      audio.onerror = (err) => {
        if (pulseTimer) clearInterval(pulseTimer);
        URL.revokeObjectURL(audioUrl);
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
    const chatForm = document.getElementById('agent-chat-form');
    const chatInput = document.getElementById('agent-chat-input');
    const replyBox = document.getElementById('agent-reply');

    // Voice Settings popover controls
    const menuBtn = document.getElementById('agent-voice-menu-btn');
    const voicePanel = document.getElementById('agent-voice-panel');
    const avpActive = document.getElementById('avp-active');
    const avpSelect = document.getElementById('avp-select');
    const avpTest = document.getElementById('avp-test-btn');
    const avpKey = document.getElementById('avp-cartesia-key');
    const avpSaveKey = document.getElementById('avp-save-key');
    const avpStatus = document.getElementById('avp-status');

    let voiceEnabled = true;
    let greeted = false;
    let recognition = null;
    let isListening = false;
    let selectedVoiceName = '';
    try {
      selectedVoiceName = localStorage.getItem('preferred_browser_voice') || '';
    } catch {
      selectedVoiceName = '';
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
        avpActive.textContent = 'Cartesia: Daniel (Key set)';
        return;
      }
      if (CARTESIA_CONFIG.proxyUrl) {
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

      // Sort Indian English & male/natural English voices to the very top
      const sorted = [...voices].sort((a, b) => {
        const score = (v) => {
          let s = 0;
          if (/en[-_]IN/i.test(v.lang)) s += 100;
          else if (/^en/i.test(v.lang)) s += 40;
          if (/Prabhat|Ravi|Rishi/i.test(v.name)) s += 60;
          if (/Natural/i.test(v.name)) s += 30;
          if (/Male|Guy|Ryan|Daniel|Davis|George/i.test(v.name)) s += 20;
          return s;
        };
        return score(b) - score(a);
      });

      const current = selectedVoiceName || (pickBestVoice() ? pickBestVoice().name : '');
      avpSelect.innerHTML = sorted
        .map((v) => {
          const sel = v.name === current ? 'selected' : '';
          const tag = v.lang ? ` (${v.lang})` : '';
          return `<option value="${v.name.replace(/"/g, '&quot;')}" ${sel}>${v.name}${tag}</option>`;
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

    if (avpSelect) {
      avpSelect.addEventListener('change', () => {
        selectedVoiceName = avpSelect.value;
        try {
          localStorage.setItem('preferred_browser_voice', selectedVoiceName);
        } catch {
          // Ignore
        }
        updateActiveLabel();
      });
    }

    if (avpTest) {
      avpTest.addEventListener('click', () => {
        voiceEnabled = true;
        if (voiceToggle) {
          voiceToggle.classList.add('is-active');
          voiceToggle.textContent = '🔊 VOICE ON';
        }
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
        updateActiveLabel();
        if (avpStatus) {
          avpStatus.textContent = k
            ? '✓ Key saved locally! Testing Cartesia Daniel now...'
            : 'Key cleared — using selected browser voice.';
        }
        if (k) {
          voiceEnabled = true;
          speakText('Welcome! I am Daniel, speaking live through Cartesia for Akhilesh.');
        }
      });
    }

    refreshVoices();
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

      // Strictly prefer English (India) MALE neural voices first
      const preferred = [
        (v) => /Prabhat/i.test(v.name) && /Natural/i.test(v.name),
        (v) => /Prabhat/i.test(v.name),
        (v) => /en[-_]IN/i.test(v.lang) && /(male|ravi|rishi|prabhat|arjun|hemant|kiran|kabir)/i.test(v.name),
        (v) => /Rishi/i.test(v.name),
        (v) => /Ravi/i.test(v.name),
        (v) => /en[-_]IN/i.test(v.lang) && !/(neerja|heera|kalpana|swara|female|aria|jenny)/i.test(v.name),
        (v) => /en[-_]IN/i.test(v.lang),
        (v) => /Microsoft\s+(Guy|Ryan|Davis|Andrew|Brian|Eric|Steffan|Christopher|George).*Natural/i.test(v.name),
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
      if (replyBox) {
        replyBox.hidden = false;
        replyBox.textContent = text;
      }

      if (!voiceEnabled) {
        controller.setState('speaking');
        controller.setTalkingLevel(0.7);
        setTimeout(() => {
          controller.setTalkingLevel(0);
          controller.setState('idle');
        }, Math.min(4800, 1400 + text.length * 26));
        return;
      }

      const spokenText = formatForSpeech(text);

      // 1) Try Cartesia Sonic ("Daniel" voice ID a825d201-a75b-4b03-8edb-3bf4471008cf)
      //    when a server proxy URL or local browser API key is configured.
      if (CARTESIA_CONFIG.proxyUrl || getCartesiaApiKey()) {
        try {
          if ('speechSynthesis' in window) window.speechSynthesis.cancel();
          const ok = await speakWithCartesia(spokenText, controller);
          if (ok) return;
        } catch (err) {
          console.warn('Cartesia TTS unavailable, falling back to browser voice:', err);
        }
      }

      // 2) Graceful fallback: best local browser Indian English / male neural voice
      if (!('speechSynthesis' in window)) {
        controller.setState('speaking');
        controller.setTalkingLevel(0.7);
        setTimeout(() => {
          controller.setTalkingLevel(0);
          controller.setState('idle');
        }, Math.min(4800, 1400 + text.length * 26));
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
        utter.rate = 0.96;
        utter.pitch = 0.9;
        utter.volume = 1.0;

        let pulseTimer = null;
        utter.onstart = () => {
          controller.setState('speaking');
          pulseTimer = setInterval(() => {
            controller.setTalkingLevel(0.35 + Math.random() * 0.65);
          }, 110);
        };
        const finish = () => {
          if (pulseTimer) clearInterval(pulseTimer);
          controller.setTalkingLevel(0);
          controller.setState('idle');
        };
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);
      } catch {
        controller.setState('idle');
      }
    }

    function triggerWelcome() {
      greeted = true;
      speakText(answerQuery('welcome'));
    }

    function handleQuery(raw) {
      const q = (raw || '').trim();
      if (!q) return;
      if (chatInput) chatInput.value = '';
      controller.setState('thinking');
      if (replyBox) {
        replyBox.hidden = false;
        replyBox.textContent = 'Thinking...';
      }
      setTimeout(() => speakText(answerQuery(q)), 420);
    }

    if (welcomeBtn) welcomeBtn.addEventListener('click', triggerWelcome);
    if (voiceToggle) {
      voiceToggle.addEventListener('click', () => {
        voiceEnabled = !voiceEnabled;
        voiceToggle.classList.toggle('is-active', voiceEnabled);
        voiceToggle.textContent = voiceEnabled ? '🔊 VOICE ON' : '🔇 MUTED';
        if (!voiceEnabled && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          controller.setTalkingLevel(0);
          controller.setState('idle');
        }
      });
    }

    if (chatForm && chatInput) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        handleQuery(chatInput.value);
      });
    }

    document.querySelectorAll('[data-agent-ask]').forEach((btn) => {
      btn.addEventListener('click', () => handleQuery(btn.getAttribute('data-agent-ask') || ''));
    });

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (micBtn) {
      micBtn.addEventListener('click', () => {
        if (!SpeechRec) {
          speakText('Voice microphone input works best in Google Chrome or Microsoft Edge. You can type your question in the box below!');
          return;
        }
        if (isListening && recognition) {
          recognition.stop();
          return;
        }
        recognition = new SpeechRec();
        recognition.lang = 'en-IN';
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        isListening = true;
        micBtn.classList.add('is-listening');
        micBtn.textContent = '● LISTENING...';
        controller.setState('listening');
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();

        let finalTranscript = '';
        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const tr = event.results[i][0].transcript;
            if (event.results[i].isFinal) finalTranscript += tr;
            else interim += tr;
          }
          if (chatInput) chatInput.value = finalTranscript || interim;
        };
        recognition.onerror = () => {
          isListening = false;
          micBtn.classList.remove('is-listening');
          micBtn.textContent = '🎙 SPEAK';
          controller.setState('idle');
          if (replyBox) {
            replyBox.hidden = false;
            replyBox.textContent = 'Microphone access unavailable — try typing your message below!';
          }
        };
        recognition.onend = () => {
          isListening = false;
          micBtn.classList.remove('is-listening');
          micBtn.textContent = '🎙 SPEAK';
          const spoken = (finalTranscript || (chatInput ? chatInput.value : '')).trim();
          if (spoken) handleQuery(spoken);
          else controller.setState('idle');
        };
        recognition.start();
      });
    }

    const sectionEl = document.getElementById('ai-agent');
    if (sectionEl) {
      sectionEl.addEventListener(
        'pointerdown',
        (e) => {
          if (!greeted && !e.target.closest('button, input')) triggerWelcome();
        },
        { once: true }
      );
    }

    if (replyBox) {
      replyBox.hidden = false;
      replyBox.textContent = 'Welcome! Click "Say Welcome" or tap the Mic to talk with Akhilesh’s AI Assistant — or type any question below.';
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
    const surface = isMobile ? 16000 : 38000;
    const eyes = isMobile ? 2200 : 2600;
    const halo = isMobile ? 2400 : 4800;
    const mouth = isMobile ? 550 : 1000;
    const suit = isMobile ? 2800 : 6200;
    const count = surface + eyes + halo + mouth + suit;

    const bust = buildBust(surface);
    const eyeShape = buildEyes(eyes);
    const haloShape = buildHalo(halo);
    const mouthShape = buildMouth(mouth);
    const suitShape = buildSuit(suit);
    const targetPos = new Float32Array(count * 3);
    const targetNor = new Float32Array(count * 3);
    targetPos.set(bust.pos);
    targetPos.set(eyeShape.pos, surface * 3);
    targetPos.set(haloShape.pos, (surface + eyes) * 3);
    targetPos.set(mouthShape.pos, (surface + eyes + halo) * 3);
    targetPos.set(suitShape.pos, (surface + eyes + halo + mouth) * 3);
    targetNor.set(bust.nor);
    targetNor.set(eyeShape.nor, surface * 3);
    targetNor.set(haloShape.nor, (surface + eyes) * 3);
    targetNor.set(mouthShape.nor, (surface + eyes + halo) * 3);
    targetNor.set(suitShape.nor, (surface + eyes + halo + mouth) * 3);

    const kind = new Float32Array(count);
    kind.fill(1, surface, surface + eyes);
    kind.fill(2, surface + eyes, surface + eyes + halo);
    kind.fill(3, surface + eyes + halo, surface + eyes + halo + mouth);
    kind.fill(4, surface + eyes + halo + mouth, count);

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
    const pNames = Object.keys(PATTERNS);
    const pLocs = pNames.map((k) => u(PATTERNS[k]));
    const eyesIdx = pNames.indexOf('reading');
    const weights = pNames.map((k) => (k === 'reading' ? 1 : 0));
    let eyeScan = 0;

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
      // Lift bust cleanly above the assistant dock so head & shoulders are framed heroically
      gl.uniform2f(uCenter, 0, 0.24);
      gl.uniform2f(uScale, (frame.unit * 2) / frame.w, (frame.unit * 2) / frame.h);
      gl.uniform1f(uSize, Math.max(1, frame.unit * 0.0045) * dpr);
      gl.uniform1f(uDensity, clamp((frame.unit / 145) ** 0.9, 0.2, 1.05));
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
        const goal = i === eyesIdx ? (state === 'asleep' ? 0 : 1) : (state === name ? 1 : 0);
        weights[i] += (goal - weights[i]) * ease;
      });
      eyeScan += ((state === 'reading' ? 1 : 0) - eyeScan) * ease;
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
        if (!raf && !reduced) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        } else if (reduced) {
          draw();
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
      if (r.bottom >= -240 && r.top <= vh + 240 && !raf && !reduced) {
        syncVisibility(true);
      }
    };
    window.addEventListener('scroll', checkScrollVisible, { passive: true });
    checkScrollVisible();

    syncStateButtons('idle');
    return {
      setState,
      setTalkingLevel(v) { extLevel = clamp01(v); },
    };
  }

  function boot() {
    let ctrl = null;
    try {
      ctrl = createAgentEngine();
    } catch (err) {
      console.warn('Particle agent WebGL fallback:', err);
    }
    initAssistantUI(ctrl || { setState() {}, setTalkingLevel() {} });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
