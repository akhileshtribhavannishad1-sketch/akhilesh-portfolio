/**
 * AKHILESH // DEV — Studio-Grade Interactive Three.js 3D Sculptures
 * Built with:
 *  - Procedural Equirectangular Studio Reflection EnvMap (real titanium/chrome speculars)
 *  - Custom GLSL Fresnel + Animated 3D Simplex-Wave Plasma Shader Core
 *  - Multi-part Machined Armillary Turbine Rings (stator arcs, ticks, coil conduits, beacon nodes)
 *  - Volumetric Additive Corona Glow Sprite
 *  - 480-particle spiral accretion disc with orbiting shards
 *  - About 3D: Holographic Neural Singularity with LIVE traveling signal pulses shooting along edges
 *  - Full theme sync (doom / crimson / cobalt / solar), drag-to-orbit, click overdrive + optional sound hook
 */

(function () {
  'use strict';

  const THEMES = {
    doom: { primary: 0x00ff9d, secondary: 0x00d9ff, rim: 0x55ffcc, dark: 0x05140f, metal: 0x1a2824, accentHex: '#00ff9d', accent2Hex: '#00d9ff' },
    crimson: { primary: 0xff2e51, secondary: 0xff8c1a, rim: 0xff708a, dark: 0x1d060a, metal: 0x2c171b, accentHex: '#ff2e51', accent2Hex: '#ff8c1a' },
    cobalt: { primary: 0x00e5ff, secondary: 0x6b7cff, rim: 0x7beeff, dark: 0x061028, metal: 0x172238, accentHex: '#00e5ff', accent2Hex: '#6b7cff' },
    solar: { primary: 0xffb703, secondary: 0xff5400, rim: 0xffe07d, dark: 0x1f1204, metal: 0x2e2112, accentHex: '#ffb703', accent2Hex: '#ff5400' },
  };

  let activeTheme = document.documentElement.getAttribute('data-theme') || 'doom';
  const controllers = [];

  /* -------------------------------------------------------------------------
     Procedural Studio Environment Map (Makes Chrome & Obsidian Look Like CGI)
  ------------------------------------------------------------------------- */
  function createStudioEnvMap(THREE, renderer) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#102420');
    grad.addColorStop(0.32, '#060a09');
    grad.addColorStop(0.5, '#2b4740');
    grad.addColorStop(0.68, '#050808');
    grad.addColorStop(1, '#0f1e24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Bright studio softbox strips for crisp metallic reflections
    const strips = [
      { x: 40, y: 26, w: 140, h: 18, color: 'rgba(255,255,255,0.92)' },
      { x: 300, y: 40, w: 160, h: 24, color: 'rgba(180,255,230,0.85)' },
      { x: 140, y: 120, w: 210, h: 8, color: 'rgba(0,255,175,0.75)' },
      { x: 30, y: 190, w: 190, h: 16, color: 'rgba(0,210,255,0.65)' },
      { x: 340, y: 185, w: 120, h: 14, color: 'rgba(255,255,255,0.5)' },
    ];
    strips.forEach((s) => {
      ctx.fillStyle = s.color;
      ctx.filter = 'blur(4px)';
      ctx.fillRect(s.x, s.y, s.w, s.h);
    });
    ctx.filter = 'none';

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.PMREMGenerator) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromEquirectangular(tex);
      tex.dispose();
      pmrem.dispose();
      return envRT.texture;
    }
    return tex;
  }

  /* -------------------------------------------------------------------------
     Procedural Volumetric Glow Sprite (Cheap Real-Time Cinema Bloom Halo)
  ------------------------------------------------------------------------- */
  function createGlowTexture(THREE, hexA, hexB) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.16, hexA);
    g.addColorStop(0.42, hexB + '44');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  /* -------------------------------------------------------------------------
     Custom GLSL Animated Plasma / Fresnel Energy Shader
  ------------------------------------------------------------------------- */
  const PLASMA_VERT = /* glsl */ `
    uniform float uTime;
    uniform float uPulse;
    varying vec3 vNormal;
    varying vec3 vViewPos;
    varying vec3 vPos;
    varying float vNoise;

    float waveNoise(vec3 p) {
      return sin(p.x * 3.1 + uTime * 1.9) * cos(p.y * 3.4 - uTime * 1.5) * sin(p.z * 3.0 + uTime * 1.2)
           + 0.45 * sin(p.x * 6.2 - uTime * 2.4 + p.y * 4.5);
    }

    void main() {
      float n = waveNoise(position);
      vNoise = n;
      float disp = n * (0.085 + uPulse * 0.14);
      vec3 displaced = position + normal * disp;
      vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vViewPos = -mvPos.xyz;
      vPos = displaced;
      gl_Position = projectionMatrix * mvPos;
    }
  `;

  const PLASMA_FRAG = /* glsl */ `
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uDark;
    uniform float uTime;
    varying vec3 vNormal;
    varying vec3 vViewPos;
    varying vec3 vPos;
    varying float vNoise;

    void main() {
      vec3 viewDir = normalize(vViewPos);
      float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.35);
      float band = smoothstep(-0.6, 0.9, vNoise + 0.35 * sin(vPos.y * 7.0 - uTime * 3.2));
      vec3 coreCol = mix(uDark, uColorA, band * 0.85);
      vec3 finalCol = mix(coreCol, uColorB, fresnel * 0.95);
      finalCol += uColorA * pow(fresnel, 4.0) * 1.65;
      gl_FragColor = vec4(finalCol, 0.94);
    }
  `;

  function init3D() {
    if (typeof window.THREE === 'undefined') return;
    const THREE = window.THREE;

    const mountSafe = (fn, canvas) => {
      if (!canvas) return;
      try {
        const ctrl = fn(THREE, canvas);
        if (ctrl) controllers.push(ctrl);
      } catch (err) {
        console.warn('3D scene init skipped:', canvas.id || '', err);
      }
    };

    mountSafe(mountHeroReactor, document.getElementById('hero-3d-canvas'));
    mountSafe(mountNeuralSingularity, document.getElementById('about-3d-canvas'));
    mountSafe(mountAmbientDepthField, document.getElementById('ambient-3d-canvas'));

    window.addEventListener('portfolio:theme', (e) => {
      activeTheme = e.detail || 'doom';
      const pal = THEMES[activeTheme] || THEMES.doom;
      controllers.forEach((ctrl) => ctrl && ctrl.setTheme(pal));
    });
  }

  /* =========================================================================
     1) HERO 3D: \$9,999 Machined Quantum Armillary Reactor
  ========================================================================= */
  function mountHeroReactor(THREE, canvas) {
    const parent = canvas.parentElement;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.25, 8.6);

    const envMap = createStudioEnvMap(THREE, renderer);
    scene.environment = envMap;

    const pal = THEMES[activeTheme] || THEMES.doom;

    // Dramatic Cinema Three-Point Lighting
    scene.add(new THREE.AmbientLight(0xd9f7ee, 0.35));

    const keyLight = new THREE.PointLight(pal.primary, 52, 32);
    keyLight.position.set(5, 4.2, 5.5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(pal.secondary, 40, 30);
    fillLight.position.set(-5.5, -3.5, 4.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(pal.rim, 2.8);
    rimLight.position.set(0, 6.5, -5.5);
    scene.add(rimLight);

    const root = new THREE.Group();
    scene.add(root);

    // Volumetric Corona Halo Sprite Behind Core
    const haloMat = new THREE.SpriteMaterial({
      map: createGlowTexture(THREE, pal.accentHex, pal.accent2Hex),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(6.4, 6.4, 1);
    root.add(halo);

    // Custom GLSL Liquid Plasma Core
    const plasmaUniforms = {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uColorA: { value: new THREE.Color(pal.primary) },
      uColorB: { value: new THREE.Color(pal.secondary) },
      uDark: { value: new THREE.Color(pal.dark) },
    };
    const plasmaCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.06, 5),
      new THREE.ShaderMaterial({
        uniforms: plasmaUniforms,
        vertexShader: PLASMA_VERT,
        fragmentShader: PLASMA_FRAG,
        transparent: true,
      })
    );
    root.add(plasmaCore);

    // Machined Obsidian Chrome Shell Materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: pal.metal,
      metalness: 0.96,
      roughness: 0.16,
      envMapIntensity: 1.8,
    });
    const edgeLightMat = new THREE.MeshStandardMaterial({
      color: pal.primary,
      emissive: pal.primary,
      emissiveIntensity: 1.35,
      metalness: 0.3,
      roughness: 0.12,
    });
    const secLightMat = new THREE.MeshStandardMaterial({
      color: pal.secondary,
      emissive: pal.secondary,
      emissiveIntensity: 1.15,
      metalness: 0.3,
      roughness: 0.14,
    });

    // Precision Inner Energy Cage (Twisted Torus-Knot Optical Conduit)
    const conduit = new THREE.Mesh(new THREE.TorusKnotGeometry(1.42, 0.028, 160, 18, 2, 5), secLightMat);
    root.add(conduit);

    // Helper: Build Complex Machined Armillary Turbine Ring
    function buildTurbineRing(radius, tube, segCount, hasTicks) {
      const grp = new THREE.Group();

      // Main beveled titanium torus
      grp.add(new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 24, 140), titaniumMat));

      // Twin luminous fiber-optic rails flanking the ring
      const rail1 = new THREE.Mesh(new THREE.TorusGeometry(radius + tube * 0.82, tube * 0.16, 12, 140), edgeLightMat);
      const rail2 = new THREE.Mesh(new THREE.TorusGeometry(radius - tube * 0.82, tube * 0.14, 12, 140), secLightMat);
      grp.add(rail1, rail2);

      // Segmented Outer Stator Brackets (gives machined mechanical realism)
      const bracketGeo = new THREE.BoxGeometry(tube * 2.4, tube * 3.1, tube * 2.2);
      for (let i = 0; i < segCount; i += 1) {
        const a = (Math.PI * 2 * i) / segCount;
        const b = new THREE.Mesh(bracketGeo, titaniumMat);
        b.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
        b.rotation.z = a;
        grp.add(b);

        // Glowing beacon diode mounted on each bracket
        const diode = new THREE.Mesh(new THREE.OctahedronGeometry(tube * 0.9, 0), i % 2 === 0 ? edgeLightMat : secLightMat);
        diode.position.set(Math.cos(a) * (radius + tube * 1.4), Math.sin(a) * (radius + tube * 1.4), 0);
        diode.rotation.z = a;
        grp.add(diode);
      }

      // Precision Engraved Radial Tick Marks
      if (hasTicks) {
        const tickGeo = new THREE.BoxGeometry(tube * 0.25, tube * 1.9, tube * 0.35);
        for (let i = 0; i < 48; i += 1) {
          const a = (Math.PI * 2 * i) / 48;
          const tk = new THREE.Mesh(tickGeo, i % 4 === 0 ? edgeLightMat : titaniumMat);
          tk.position.set(Math.cos(a) * (radius - tube * 1.65), Math.sin(a) * (radius - tube * 1.65), 0);
          tk.rotation.z = a + Math.PI / 2;
          grp.add(tk);
        }
      }

      return grp;
    }

    const ringInner = buildTurbineRing(1.94, 0.088, 6, true);
    ringInner.rotation.set(0.88, 0.34, 0);
    root.add(ringInner);

    const ringMid = buildTurbineRing(2.48, 0.072, 8, false);
    ringMid.rotation.set(-0.52, 1.12, 0.15);
    root.add(ringMid);

    // Outer Broken Arc Stator Shrouds (4 sweeping sci-fi arcs)
    const outerShrouds = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(3.04, 0.055, 16, 48, Math.PI * 0.36), titaniumMat);
      arc.rotation.z = i * (Math.PI / 2) + 0.15;
      outerShrouds.add(arc);

      const arcGlow = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.015, 10, 48, Math.PI * 0.34), edgeLightMat);
      arcGlow.rotation.z = i * (Math.PI / 2) + 0.16;
      outerShrouds.add(arcGlow);
    }
    outerShrouds.rotation.set(1.22, -0.58, 0.3);
    root.add(outerShrouds);

    // Click Shockwave Energy Ring
    const shockMat = new THREE.MeshBasicMaterial({
      color: pal.primary,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.32, 80), shockMat);
    root.add(shockRing);

    // Dual-Arm Spiral Accretion Disc (480 luminous sparks)
    const pCount = 480;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i += 1) {
      const arm = i % 3;
      const r = 1.65 + Math.pow(Math.random(), 0.72) * 2.85;
      const theta = r * 1.55 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.5;
      const spreadY = (Math.random() - 0.5) * Math.max(0.12, 0.58 - r * 0.08);
      pPos[i * 3] = Math.cos(theta) * r;
      pPos[i * 3 + 1] = spreadY;
      pPos[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: pal.primary,
      size: 0.046,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const disc = new THREE.Points(pGeo, pMat);
    disc.rotation.x = 0.42;
    disc.rotation.z = -0.24;
    root.add(disc);

    // Orbiting Micro Crystal Debris
    const debris = new THREE.Group();
    const debrisGeo = new THREE.OctahedronGeometry(0.085, 0);
    for (let i = 0; i < 24; i += 1) {
      const m = new THREE.Mesh(debrisGeo, i % 3 === 0 ? edgeLightMat : titaniumMat);
      const r = 3.25 + Math.random() * 0.85;
      const a = (Math.PI * 2 * i) / 24;
      const y = (Math.random() - 0.5) * 2.2;
      m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      debris.add(m);
    }
    root.add(debris);

    // Interactive Controls: Smooth Mouse Parallax + Drag-to-Orbit + Click Overdrive
    let mouseX = 0;
    let mouseY = 0;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let overdrive = 0;
    let shock = 0;

    window.addEventListener(
      'pointermove',
      (e) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
        if (isDragging) {
          dragRotY += (e.clientX - prevX) * 0.009;
          dragRotX += (e.clientY - prevY) * 0.006;
          prevX = e.clientX;
          prevY = e.clientY;
        }
      },
      { passive: true }
    );

    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      overdrive = 1;
      shock = 1;
      canvas.style.cursor = 'grabbing';
      window.dispatchEvent(new CustomEvent('portfolio:sfx', { detail: 'pulse' }));
    });
    window.addEventListener('pointerup', () => {
      isDragging = false;
      canvas.style.cursor = 'grab';
    });

    function resize() {
      const w = Math.max(1, parent.clientWidth || 560);
      const h = Math.max(1, parent.clientHeight || 560);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(parent);
    }

    let heroVisible = true;
    let heroRaf = 0;
    let heroLost = false;
    let lastHeroMs = 0;
    let elapsed = 0;
    function animate(now) {
      if (!heroVisible || document.hidden || heroLost) { heroRaf = 0; lastHeroMs = 0; return; }
      const dt = lastHeroMs ? Math.min(0.05, Math.max(0.001, (now - lastHeroMs) / 1000)) : 1 / 60;
      lastHeroMs = now;
      elapsed += dt;
      const t = elapsed;
      const scrollRatio = Math.min(window.scrollY / 900, 1);

      overdrive *= Math.exp(-3.7 * dt);
      const speedMult = 1 + overdrive * 3.8;

      plasmaUniforms.uTime.value = t;
      plasmaUniforms.uPulse.value = overdrive;

      plasmaCore.rotation.y += dt * 0.35 * speedMult;
      plasmaCore.rotation.x += dt * 0.18 * speedMult;
      conduit.rotation.y -= dt * 0.42 * speedMult;
      conduit.rotation.z += dt * 0.28 * speedMult;

      ringInner.rotation.z += dt * 0.48 * speedMult;
      ringInner.rotation.y = 0.34 + Math.sin(t * 0.42) * 0.26;

      ringMid.rotation.z -= dt * 0.34 * speedMult;
      ringMid.rotation.x = -0.52 + Math.cos(t * 0.35) * 0.24;

      outerShrouds.rotation.z += dt * 0.18 * speedMult;
      outerShrouds.rotation.y = -0.58 + Math.sin(t * 0.24) * 0.2;

      disc.rotation.y -= dt * 0.2 * speedMult;
      debris.rotation.y += dt * 0.12 * speedMult;

      // Halo breathing
      const haloScale = 6.2 + Math.sin(t * 2.2) * 0.32 + overdrive * 1.4;
      halo.scale.set(haloScale, haloScale, 1);
      haloMat.opacity = 0.48 + overdrive * 0.35;

      // Click shockwave ring
      if (shock > 0.01) {
        shock *= Math.exp(-5.0 * dt);
        shockRing.scale.setScalar(1 + (1 - shock) * 3.6);
        shockMat.opacity = shock * 0.85;
        shockRing.lookAt(camera.position);
      } else {
        shockMat.opacity = 0;
      }

      // Smooth Camera & Root Parallax (frame-rate independent)
      const targetY = mouseX * 0.45 + dragRotY;
      const targetX = mouseY * 0.3 + dragRotX + scrollRatio * 0.5;
      const heroLerp = 1 - Math.exp(-3.4 * dt);
      root.rotation.y += (targetY - root.rotation.y) * heroLerp;
      root.rotation.x += (targetX - root.rotation.x) * heroLerp;
      root.position.y = Math.sin(t * 0.95) * 0.15;

      // Subtle overdrive camera recoil
      camera.position.z = 8.6 + scrollRatio * 0.8 - overdrive * 0.42;

      renderer.render(scene, camera);
      heroRaf = requestAnimationFrame(animate);
    }
    const startHero = () => {
      if (heroVisible && !document.hidden && !heroLost && !heroRaf) {
        lastHeroMs = 0;
        heroRaf = requestAnimationFrame(animate);
      }
    };
    const checkHeroScroll = () => {
      const r = canvas.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      heroVisible = r.bottom >= -160 && r.top <= vh + 160;
      if (heroVisible) startHero();
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      heroLost = true;
      cancelAnimationFrame(heroRaf);
      heroRaf = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      heroLost = false;
      startHero();
    });
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(([e]) => {
        heroVisible = e.isIntersecting;
        if (heroVisible) startHero();
      }, { rootMargin: '160px' }).observe(canvas);
    }
    window.addEventListener('scroll', checkHeroScroll, { passive: true });
    document.addEventListener('visibilitychange', startHero);
    startHero();

    return {
      setTheme(p) {
        keyLight.color.setHex(p.primary);
        fillLight.color.setHex(p.secondary);
        rimLight.color.setHex(p.rim);
        plasmaUniforms.uColorA.value.setHex(p.primary);
        plasmaUniforms.uColorB.value.setHex(p.secondary);
        plasmaUniforms.uDark.value.setHex(p.dark);
        titaniumMat.color.setHex(p.metal);
        edgeLightMat.color.setHex(p.primary);
        edgeLightMat.emissive.setHex(p.primary);
        secLightMat.color.setHex(p.secondary);
        secLightMat.emissive.setHex(p.secondary);
        shockMat.color.setHex(p.primary);
        pMat.color.setHex(p.primary);
        haloMat.map.dispose();
        haloMat.map = createGlowTexture(THREE, p.accentHex, p.accent2Hex);
      },
    };
  }

  /* =========================================================================
     2) ABOUT 3D: Luxury Quantum Neural Singularity (Glow Sprites, Triple Gyro Rings & Pulse)
  ========================================================================= */
  function createGlowSpriteTexture(THREE) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,255,255,0.88)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function mountNeuralSingularity(THREE, canvas) {
    const parent = canvas.parentElement;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.1, 7.6);
    scene.environment = createStudioEnvMap(THREE, renderer);

    const pal = THEMES[activeTheme] || THEMES.doom;
    const glowTex = createGlowSpriteTexture(THREE);

    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const l1 = new THREE.PointLight(pal.primary, 48, 28);
    l1.position.set(4, 3.5, 4.5);
    scene.add(l1);
    const l2 = new THREE.PointLight(pal.secondary, 34, 28);
    l2.position.set(-4, -3, 3.5);
    scene.add(l2);
    const l3 = new THREE.PointLight(0xffffff, 18, 20);
    l3.position.set(0, 4.5, -2.5);
    scene.add(l3);

    const group = new THREE.Group();
    group.position.y = 0.14;
    scene.add(group);

    // 1) Inner Volumetric GLSL Plasma Heart Core
    const innerUniforms = {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uColorA: { value: new THREE.Color(pal.primary) },
      uColorB: { value: new THREE.Color(pal.secondary) },
      uDark: { value: new THREE.Color(pal.dark) },
    };
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.64, 5),
      new THREE.ShaderMaterial({
        uniforms: innerUniforms,
        vertexShader: PLASMA_VERT,
        fragmentShader: PLASMA_FRAG,
        transparent: true,
      })
    );
    group.add(core);

    // 2) Outer Fresnel Energy Aura Shell
    const shellMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(pal.secondary) },
        uColor2: { value: new THREE.Color(pal.primary) },
        uPulse: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNorm = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uColor2;
        uniform float uPulse;
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          float rim = pow(1.0 - max(dot(vNorm, vView), 0.0), 2.8);
          vec3 col = mix(uColor2, uColor, rim) * (1.2 + uPulse * 1.4);
          gl_FragColor = vec4(col, rim * (0.62 + uPulse * 0.35));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.88, 48, 48), shellMat);
    group.add(shell);

    // 3) Inner Chrome Wireframe Cage + Translucent Outer Geodesic Lattice
    const innerCageMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
    });
    const innerCage = new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 1), innerCageMat);
    group.add(innerCage);

    const domeMat = new THREE.MeshBasicMaterial({
      color: pal.primary,
      wireframe: true,
      transparent: true,
      opacity: 0.09,
    });
    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.68, 2), domeMat);
    group.add(dome);

    // 4) 110 Golden-Ratio Synaptic Nodes with Soft Round Glow Sprites (Zero Square Pixels!)
    const nodeCount = 110;
    const pts = [];
    const nodePos = new Float32Array(nodeCount * 3);
    for (let i = 0; i < nodeCount; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.18 + (i % 4) * 0.14;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);
      pts.push(new THREE.Vector3(x, y, z));
      nodePos[i * 3] = x;
      nodePos[i * 3 + 1] = y;
      nodePos[i * 3 + 2] = z;
    }

    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    const ptMat = new THREE.PointsMaterial({
      color: pal.primary,
      map: glowTex,
      size: 0.145,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.Points(ptGeo, ptMat));

    // Proximity neural fibers + edge pairs for traveling pulses
    const edgePairs = [];
    const linePos = [];
    for (let i = 0; i < nodeCount; i += 1) {
      for (let j = i + 1; j < nodeCount; j += 1) {
        if (pts[i].distanceTo(pts[j]) < 0.66) {
          edgePairs.push([pts[i], pts[j]]);
          linePos.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: pal.secondary,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    // Soft Glowing Traveling Light Packets Firing Along Neural Edges
    const pulseCount = Math.min(34, edgePairs.length);
    const pulsePos = new Float32Array(pulseCount * 3);
    const pulseGeo = new THREE.BufferGeometry();
    const pulseAttr = new THREE.BufferAttribute(pulsePos, 3).setUsage(THREE.DynamicDrawUsage);
    pulseGeo.setAttribute('position', pulseAttr);
    const pulseMat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: glowTex,
      size: 0.19,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.Points(pulseGeo, pulseMat));
    const pulseStates = Array.from({ length: pulseCount }, (_, i) => ({
      edgeIdx: Math.floor((i * edgePairs.length) / pulseCount),
      t: Math.random(),
      speed: 0.45 + Math.random() * 0.95,
    }));
    const tmpLerp = new THREE.Vector3();

    // 5) Triple Precision Machined Gyroscopic Rings (Cleanly Framed Inside Canvas!)
    const ringMatA = new THREE.MeshStandardMaterial({
      color: 0xd9e3ec,
      emissive: pal.primary,
      emissiveIntensity: 0.32,
      metalness: 0.94,
      roughness: 0.14,
    });
    const ringMatB = new THREE.MeshStandardMaterial({
      color: pal.metal,
      emissive: pal.secondary,
      emissiveIntensity: 0.48,
      metalness: 0.92,
      roughness: 0.18,
    });

    const ringGroupA = new THREE.Group();
    const orbitA = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.022, 20, 160), ringMatA);
    ringGroupA.add(orbitA);
    // 4 precision collar nodes around Ring A
    const collarGeo = new THREE.SphereGeometry(0.052, 16, 16);
    const collarMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2;
      const node = new THREE.Mesh(collarGeo, collarMat);
      node.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, 0);
      ringGroupA.add(node);
    }
    ringGroupA.rotation.x = 1.15;
    group.add(ringGroupA);

    const ringGroupB = new THREE.Group();
    const orbitB = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.015, 16, 160), ringMatB);
    ringGroupB.add(orbitB);
    // 2 glowing photon satellites riding Ring B
    const satA = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending }));
    satA.scale.set(0.28, 0.28, 1);
    const satB = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: pal.primary, transparent: true, blending: THREE.AdditiveBlending }));
    satB.scale.set(0.32, 0.32, 1);
    ringGroupB.add(satA, satB);
    ringGroupB.rotation.set(-0.46, 0.98, 0);
    group.add(ringGroupB);

    // Outer ultra-fine dashed telemetry ring
    const dashVerts = [];
    const dashSegs = 64;
    const dashR = 2.34;
    for (let i = 0; i < dashSegs; i += 1) {
      const a0 = (i / dashSegs) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2) / (dashSegs * 2.2);
      dashVerts.push(Math.cos(a0) * dashR, Math.sin(a0) * dashR, 0, Math.cos(a1) * dashR, Math.sin(a1) * dashR, 0);
    }
    const dashGeo = new THREE.BufferGeometry();
    dashGeo.setAttribute('position', new THREE.Float32BufferAttribute(dashVerts, 3));
    const dashMat = new THREE.LineBasicMaterial({
      color: pal.primary,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    });
    const dashRing = new THREE.LineSegments(dashGeo, dashMat);
    dashRing.rotation.set(0.32, -0.58, 0);
    group.add(dashRing);

    // 6) Volumetric Ambient Dust Halo Cloud
    const dustCount = 240;
    const dustArr = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const r = 1.65 + Math.random() * 1.45;
      const u = Math.random() * Math.PI * 2;
      const v = Math.acos(2 * Math.random() - 1);
      dustArr[i * 3] = r * Math.sin(v) * Math.cos(u);
      dustArr[i * 3 + 1] = r * Math.sin(v) * Math.sin(u);
      dustArr[i * 3 + 2] = r * Math.cos(v);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustArr, 3));
    const dustMat = new THREE.PointsMaterial({
      color: pal.secondary,
      map: glowTex,
      size: 0.055,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustCloud = new THREE.Points(dustGeo, dustMat);
    group.add(dustCloud);

    // Interaction: Hover tilt + Drag inertia + Click overdrive pulse
    let hoverX = 0;
    let hoverY = 0;
    let dragX = 0;
    let dragY = 0;
    let velX = 0;
    let velY = 0;
    let dragging = false;
    let lastPx = 0;
    let lastPy = 0;
    let pulseBoost = 0;

    parent.addEventListener('pointermove', (e) => {
      const r = parent.getBoundingClientRect();
      hoverX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      hoverY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (dragging) {
        velX = (e.clientX - lastPx) * 0.008;
        velY = (e.clientY - lastPy) * 0.008;
        dragX += velX;
        dragY += velY;
        lastPx = e.clientX;
        lastPy = e.clientY;
      }
    });
    parent.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastPx = e.clientX;
      lastPy = e.clientY;
      pulseBoost = 1.0;
      window.dispatchEvent(new CustomEvent('portfolio:sfx', { detail: 'pulse' }));
    });
    window.addEventListener('pointerup', () => { dragging = false; });

    function resize() {
      const w = Math.max(1, parent.clientWidth || 400);
      const h = Math.max(1, parent.clientHeight || 400);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      // Pull back gracefully on narrower panels so zero rings clip
      camera.position.z = aspect < 1 ? 7.6 / Math.max(0.72, aspect) : 7.6;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(parent);
    }

    let aboutVisible = true;
    let aboutRaf = 0;
    let aboutLost = false;
    let lastAboutMs = 0;
    let elapsed = 0;
    function animate(now) {
      if (!aboutVisible || document.hidden || aboutLost) { aboutRaf = 0; lastAboutMs = 0; return; }
      const dt = lastAboutMs ? Math.min(0.05, Math.max(0.001, (now - lastAboutMs) / 1000)) : 1 / 60;
      lastAboutMs = now;
      elapsed += dt;
      const t = elapsed;
      pulseBoost *= Math.exp(-dt * 2.4);

      innerUniforms.uTime.value = t * (1 + pulseBoost * 1.4);
      innerUniforms.uPulse.value = pulseBoost;
      shellMat.uniforms.uPulse.value = pulseBoost;

      const s = 1 + Math.sin(t * 2.1) * 0.025 + pulseBoost * 0.1;
      core.scale.setScalar(s);
      shell.scale.setScalar(1 + pulseBoost * 0.12);

      if (!dragging) {
        const dragStep = dt * 60;
        const velDrag = Math.exp(-3.7 * dt);
        dragX += velX * dragStep;
        dragY += velY * dragStep;
        velX *= velDrag;
        velY *= velDrag;
      }
      const aboutLerp = 1 - Math.exp(-3.7 * dt);
      group.position.y = 0.14 + Math.sin(t * 1.1) * 0.08;
      group.rotation.y += (t * 0.18 + hoverX * 0.55 + dragX - group.rotation.y) * aboutLerp;
      group.rotation.x += (Math.sin(t * 0.28) * 0.16 + hoverY * 0.4 + dragY - group.rotation.x) * aboutLerp;

      innerCage.rotation.set(t * 0.15, -t * 0.28, 0);
      dome.rotation.y = -t * 0.11;
      ringGroupA.rotation.z = t * (0.34 + pulseBoost * 0.6);
      ringGroupB.rotation.z = -t * (0.26 + pulseBoost * 0.5);
      dashRing.rotation.z = t * 0.12;
      dustCloud.rotation.y = t * 0.06;

      // Ride glowing satellites around Ring B
      const sa = t * 1.15;
      satA.position.set(Math.cos(sa) * 2.12, Math.sin(sa) * 2.12, 0);
      satB.position.set(Math.cos(sa + Math.PI) * 2.12, Math.sin(sa + Math.PI) * 2.12, 0);

      // Move traveling neural light packets along edges
      for (let i = 0; i < pulseStates.length; i += 1) {
        const pm = pulseStates[i];
        pm.t += dt * pm.speed * (1 + pulseBoost * 1.6);
        if (pm.t > 1) {
          pm.t = 0;
          pm.edgeIdx = Math.floor(Math.random() * edgePairs.length);
        }
        const [a, b] = edgePairs[pm.edgeIdx];
        tmpLerp.lerpVectors(a, b, pm.t);
        pulsePos[i * 3] = tmpLerp.x;
        pulsePos[i * 3 + 1] = tmpLerp.y;
        pulsePos[i * 3 + 2] = tmpLerp.z;
      }
      pulseAttr.needsUpdate = true;

      renderer.render(scene, camera);
      aboutRaf = requestAnimationFrame(animate);
    }
    const startAbout = () => {
      if (aboutVisible && !document.hidden && !aboutLost && !aboutRaf) {
        lastAboutMs = 0;
        aboutRaf = requestAnimationFrame(animate);
      }
    };
    const checkAboutScroll = () => {
      const r = canvas.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      aboutVisible = r.bottom >= -240 && r.top <= vh + 240;
      if (aboutVisible) startAbout();
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      aboutLost = true;
      cancelAnimationFrame(aboutRaf);
      aboutRaf = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      aboutLost = false;
      startAbout();
    });
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(([e]) => {
        aboutVisible = e.isIntersecting;
        if (aboutVisible) startAbout();
      }, { rootMargin: '240px' }).observe(canvas);
    }
    window.addEventListener('scroll', checkAboutScroll, { passive: true });
    document.addEventListener('visibilitychange', startAbout);
    startAbout();

    return {
      setTheme(p) {
        l1.color.setHex(p.primary);
        l2.color.setHex(p.secondary);
        innerUniforms.uColorA.value.setHex(p.primary);
        innerUniforms.uColorB.value.setHex(p.secondary);
        innerUniforms.uDark.value.setHex(p.dark);
        shellMat.uniforms.uColor.value.setHex(p.secondary);
        shellMat.uniforms.uColor2.value.setHex(p.primary);
        domeMat.color.setHex(p.primary);
        ptMat.color.setHex(p.primary);
        lineMat.color.setHex(p.secondary);
        ringMatA.emissive.setHex(p.primary);
        ringMatB.color.setHex(p.metal);
        ringMatB.emissive.setHex(p.secondary);
        dashMat.color.setHex(p.primary);
        dustMat.color.setHex(p.secondary);
        satB.material.color.setHex(p.primary);
      },
    };
  }

  /* =========================================================================
     3) FULL-PAGE AMBIENT 3D: Deep-Space Starfield & Floating Chrome Shards
     Makes the ENTIRE website feel like flying through live 3D WebGL space!
  ========================================================================= */
  function mountAmbientDepthField(THREE, canvas) {
    const isMobile = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !isMobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5));

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030605, 0.042);

    const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 80);
    camera.position.set(0, 0, 14);

    const pal = THEMES[activeTheme] || THEMES.doom;

    scene.add(new THREE.AmbientLight(0xffffff, 0.3));
    const l1 = new THREE.PointLight(pal.primary, 40, 45);
    l1.position.set(8, 6, 12);
    scene.add(l1);
    const l2 = new THREE.PointLight(pal.secondary, 30, 45);
    l2.position.set(-10, -8, 10);
    scene.add(l2);

    // Volumetric Deep-Space Stars
    const starCount = isMobile ? 280 : 620;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      starPos[i * 3] = (Math.random() - 0.5) * 44;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 34;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: pal.primary,
      size: 0.065,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // 22 Floating 3D Obsidian/Wireframe Geometric Shards orbiting across sections
    const shardsGroup = new THREE.Group();
    const shardMatSolid = new THREE.MeshStandardMaterial({
      color: pal.metal,
      emissive: pal.primary,
      emissiveIntensity: 0.18,
      metalness: 0.92,
      roughness: 0.22,
      flatShading: true,
    });
    const shardMatWire = new THREE.MeshBasicMaterial({
      color: pal.secondary,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });

    const geometries = [
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.IcosahedronGeometry(0.55, 0),
      new THREE.TetrahedronGeometry(0.7, 0),
      new THREE.TorusGeometry(0.6, 0.1, 8, 24),
    ];

    const shardCount = isMobile ? 12 : 22;
    const shardData = [];
    for (let i = 0; i < shardCount; i += 1) {
      const geo = geometries[i % geometries.length];
      const mesh = new THREE.Mesh(geo, i % 2 === 0 ? shardMatSolid : shardMatWire);
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (6.2 + Math.random() * 11.5);
      const y = (Math.random() - 0.5) * 24;
      const z = -12 + Math.random() * 20;
      const s = 0.55 + Math.random() * 1.15;
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(s);
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      shardsGroup.add(mesh);
      shardData.push({
        mesh,
        baseY: y,
        rotSpeedX: (Math.random() - 0.5) * 0.45,
        rotSpeedY: (Math.random() - 0.5) * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
    scene.add(shardsGroup);

    let mx = 0;
    let my = 0;
    window.addEventListener(
      'pointermove',
      (e) => {
        mx = (e.clientX / window.innerWidth - 0.5) * 2;
        my = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );

    function resize() {
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    let prevScrollY = window.scrollY;
    let warpSpeed = 0;
    let lastFov = 58;
    let ambRaf = 0;
    let ambLost = false;
    let lastAmbMs = 0;
    let elapsed = 0;

    function animate(now) {
      if (document.hidden || ambLost) { ambRaf = 0; lastAmbMs = 0; return; }
      const dt = lastAmbMs ? Math.min(0.05, Math.max(0.001, (now - lastAmbMs) / 1000)) : 1 / 60;
      lastAmbMs = now;
      elapsed += dt;
      const t = elapsed;
      const curScrollY = window.scrollY;
      const deltaScroll = Math.abs(curScrollY - prevScrollY);
      prevScrollY = curScrollY;
      warpSpeed += (Math.min(deltaScroll * 0.08, 1) - warpSpeed) * (1 - Math.exp(-7.5 * dt));

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollNorm = curScrollY / maxScroll;

      // Hyperspace FOV warp when scrolling fast
      const nextFov = 58 + warpSpeed * 12;
      if (Math.abs(nextFov - lastFov) > 0.06) {
        lastFov = nextFov;
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      // Fly through 3D space as user scrolls down the page
      const camLerp = 1 - Math.exp(-2.5 * dt);
      camera.position.z = 14 - scrollNorm * 10.5 - warpSpeed * 1.4;
      camera.position.x += (mx * 1.8 - camera.position.x) * camLerp;
      camera.position.y += (-my * 1.2 - scrollNorm * 4.8 - camera.position.y) * camLerp;
      camera.lookAt(mx * 0.45, -scrollNorm * 4.8 - my * 0.25, -4);

      stars.rotation.y = t * 0.018 + scrollNorm * 0.55;
      stars.rotation.x = scrollNorm * 0.26;
      starMat.size = 0.065 + warpSpeed * 0.055;

      for (let i = 0; i < shardData.length; i += 1) {
        const s = shardData[i];
        s.mesh.rotation.x += dt * s.rotSpeedX * (1 + warpSpeed * 2.5);
        s.mesh.rotation.y += dt * s.rotSpeedY * (1 + warpSpeed * 2.5);
        s.mesh.position.y = s.baseY + Math.sin(t * 0.7 + s.phase) * 0.55;
      }

      renderer.render(scene, camera);
      ambRaf = requestAnimationFrame(animate);
    }
    const startAmb = () => {
      if (!document.hidden && !ambLost && !ambRaf) {
        lastAmbMs = 0;
        ambRaf = requestAnimationFrame(animate);
      }
    };
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      ambLost = true;
      cancelAnimationFrame(ambRaf);
      ambRaf = 0;
    });
    canvas.addEventListener('webglcontextrestored', () => {
      ambLost = false;
      startAmb();
    });
    document.addEventListener('visibilitychange', startAmb);
    startAmb();

    return {
      setTheme(p) {
        l1.color.setHex(p.primary);
        l2.color.setHex(p.secondary);
        starMat.color.setHex(p.primary);
        shardMatSolid.color.setHex(p.metal);
        shardMatSolid.emissive.setHex(p.primary);
        shardMatWire.color.setHex(p.secondary);
      },
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init3D);
  else init3D();
})();
