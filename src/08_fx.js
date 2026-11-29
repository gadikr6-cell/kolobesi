/* ================= FX: post-processing, environment light, particles, weather ================= */
const FX = { composer: null, bloom: null, grade: null, ok: false, on: false, envRT: null, pmrem: null, envScene: null, envT: 0, envHour: -99 };
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1.7 }, time: { value: 0 }, drunk: { value: 0 }, sat: { value: 1.1 }, contrast: { value: 1.05 }, vignette: { value: .5 }, grain: { value: .018 }, warm: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float exposure, time, drunk, sat, contrast, vignette, grain, warm; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv;
      if (drunk > 0.0) uv += vec2(sin(uv.y*9.0 + time*1.9), cos(uv.x*7.0 + time*1.4)) * 0.0045 * drunk;
      vec2 d = uv - 0.5; float ca = 0.0009 + drunk * 0.006;
      vec3 c = vec3(texture2D(tDiffuse, uv + d*ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d*ca).b);
      if (drunk > 0.3) { vec3 g = texture2D(tDiffuse, uv + vec2(sin(time*.7), cos(time*.9)) * 0.013 * drunk).rgb; c = mix(c, g, 0.38 * min(drunk, 2.0) / 2.0); }
      c *= exposure; c = aces(c); c = pow(c, vec3(1.0/2.2));
      c *= mix(vec3(1.0), vec3(1.06, 1.0, 0.9), warm);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat); c = (c - 0.5) * contrast + 0.5;
      c *= mix(1.0, smoothstep(0.92, 0.3, length(d)), vignette);
      c += (h(uv * 731.0 + time) - 0.5) * grain;
      gl_FragColor = vec4(c, 1.0);
    }`,
};
function initFX() {
  try {
    if (!THREE.EffectComposer || !THREE.RenderPass || !THREE.ShaderPass || !THREE.UnrealBloomPass || !THREE.CopyShader) return;
    const size = RENDERER.getDrawingBufferSize(new THREE.Vector2());
    const opts = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    let rt;
    if (RENDERER.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget) { rt = new THREE.WebGLMultisampleRenderTarget(size.x, size.y, opts); rt.samples = 4; }
    else rt = new THREE.WebGLRenderTarget(size.x, size.y, opts);
    FX.composer = new THREE.EffectComposer(RENDERER, rt);
    FX.composer.addPass(new THREE.RenderPass(SCENE_REF, CAMERA));
    FX.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .5, .55, .82);
    FX.composer.addPass(FX.bloom);
    FX.grade = new THREE.ShaderPass(GradeShader); FX.composer.addPass(FX.grade);
    FX.ok = true;
  } catch (e) { console.warn('Post-processing vypnut', e); FX.ok = false; }
}
function fxActive() { return FX.ok && SETTINGS.quality === 'high' && !IS_TOUCH; }
/* self-check: if lit geometry renders pure black (broken GPU feature on some phones), switch effects off step by step */
const SAFE = { level: 0, strikes: 0, checks: 0, t: 2, buf: new Uint8Array(4 * 9) };
function safetyCheck(dt) {
  if (SAFE.level >= 4 || UI.mode !== 'play' || SAFE.checks > 50) return;
  SAFE.t -= dt; if (SAFE.t > 0) return; SAFE.t = .7; SAFE.checks++;
  try {
    const gl = RENDERER.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    let sum = 0, n = 0;
    for (const fx of [.3, .5, .7]) { gl.readPixels(Math.floor(w * fx), Math.floor(h * .18), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, SAFE.buf); sum += SAFE.buf[0] + SAFE.buf[1] + SAFE.buf[2]; n++; }
    if (sum / n < 9) SAFE.strikes++; else SAFE.strikes = Math.max(0, SAFE.strikes - 1);
    if (SAFE.strikes >= 3) {
      SAFE.strikes = 0; SAFE.level++;
      if (SAFE.level >= 1) { SCENE_REF.environment = null; }
      if (SAFE.level >= 2) { setPipeline(); }
      if (SAFE.level >= 3) { SUN.castShadow = false; RENDERER.shadowMap.enabled = false; }
      if (SAFE.level >= 4) { // last resort: simple Lambert shading everywhere
        const conv = m => { if (!m || !m.isMeshStandardMaterial) return m; const l = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors }); l.userData = m.userData; const wi = W.windowMats.indexOf(m); if (wi >= 0) W.windowMats[wi] = l; return l; };
        SCENE_REF.traverse(o => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
      }
      applyMaterialsDirty();
      console.warn('Bezpečná grafika, úroveň', SAFE.level);
    }
  } catch (e) { SAFE.checks = 99; }
}
function setPipeline() {
  FX.on = fxActive();
  RENDERER.outputEncoding = FX.on ? THREE.LinearEncoding : THREE.sRGBEncoding;
  RENDERER.toneMapping = FX.on ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  if (SKYDOME) SKYDOME.material.uniforms.gammaOut.value = FX.on ? 0 : 1;
  if (FX.bloom) FX.bloom.enabled = false;
}
function fxResize(w, h) {
  if (!FX.ok) return;
  FX.composer.setPixelRatio(RENDERER.getPixelRatio()); FX.composer.setSize(w, h);
  if (FX.bloom) FX.bloom.resolution.set(w, h);
}
function renderFrame(t) {
  if (FX.on) {
    try {
      const u = FX.grade.uniforms;
      u.time.value = t % 1000; u.drunk.value = Math.min(P.drunk, 3) * .55;
      u.exposure.value = (lerp(1.0, 1.4, SKY.night) + (WEATHER.kind === 'rain' ? .1 : 0)) / 0.6;
      u.warm.value = Math.max(WEATHER.kind === 'clear' ? .35 : .1, clamp(1 - Math.abs(SKY.hour - 18) / 2.5, 0, 1) * .8);
      u.sat.value = WEATHER.kind === 'rain' ? .95 : 1.18; u.contrast.value = 1.08; u.vignette.value = .38;
      if (FX.bloom) FX.bloom.strength = lerp(.38, 1.0, SKY.night) + (WEATHER.kind === 'rain' ? .15 : 0);
      FX.composer.render();
      return;
    } catch (e) { console.warn('FX selhal, vypínám', e); FX.ok = false; setPipeline(); applyMaterialsDirty(); }
  }
  RENDERER.render(SCENE_REF, CAMERA);
}
function applyMaterialsDirty() { SCENE_REF.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }

/* environment map from the sky: reflections on cars, glass, wet roads */
function updateEnv(force) {
  if (SCENE_REF.environment) { SCENE_REF.environment = null; applyMaterialsDirty(); }
  return; // sky reflections disabled: they produced black surfaces on several GPUs
  if (SETTINGS.quality === 'low' || IS_TOUCH || SAFE.level >= 1) { if (SCENE_REF.environment) { SCENE_REF.environment = null; applyMaterialsDirty(); } return; }
  if (!force && Math.abs(SKY.hour - FX.envHour) < .25 && FX.envWeather === WEATHER.kind) return;
  try {
    if (!FX.pmrem) {
      FX.pmrem = new THREE.PMREMGenerator(RENDERER);
      FX.envScene = new THREE.Scene();
      FX.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), SKYDOME.material));
      const g = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: '#202226' }));
      g.rotation.x = -Math.PI / 2; g.position.y = -3; FX.envScene.add(g); FX.envGround = g;
      // city silhouette ring so reflections are not pure sky
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(46, 46, 10, 48, 1, true), new THREE.MeshBasicMaterial({ color: '#15171c', side: THREE.BackSide }));
      ring.position.y = 2; FX.envScene.add(ring); FX.envRing = ring;
    }
    const u = SKYDOME.material.uniforms, g = u.gammaOut.value; u.gammaOut.value = 0;
    FX.envGround.material.color.set(SKY.night > .5 ? '#0b0c0f' : '#2a2b2f');
    FX.envRing.material.color.set(SKY.night > .5 ? '#1c1a18' : '#24262c');
    const rt = FX.pmrem.fromScene(FX.envScene, .02, .1, 100);
    u.gammaOut.value = g;
    if (FX.envRT) FX.envRT.dispose();
    FX.envRT = rt; SCENE_REF.environment = rt.texture;
    FX.envHour = SKY.hour; FX.envWeather = WEATHER.kind;
  } catch (e) { console.warn('env map', e); }
}

/* ---------- particles ---------- */
function makePartSystem(max, additive) {
  const geo = new THREE.BufferGeometry();
  const S = { max, n: 0, pos: new Float32Array(max * 3), col: new Float32Array(max * 3), size: new Float32Array(max), alpha: new Float32Array(max), vel: new Float32Array(max * 3), life: new Float32Array(max), ml: new Float32Array(max), grav: new Float32Array(max), grow: new Float32Array(max), geo };
  geo.setAttribute('position', new THREE.BufferAttribute(S.pos, 3));
  geo.setAttribute('pcolor', new THREE.BufferAttribute(S.col, 3));
  geo.setAttribute('psize', new THREE.BufferAttribute(S.size, 1));
  geo.setAttribute('palpha', new THREE.BufferAttribute(S.alpha, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: glowTex() }, pr: { value: 1 } }, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: 'attribute vec3 pcolor; attribute float psize; attribute float palpha; uniform float pr; varying vec3 vC; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = psize * pr * 300.0 / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; vC = pcolor; vA = palpha; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a * vA); if (gl_FragColor.a < 0.01) discard; }',
  });
  S.points = new THREE.Points(geo, m); S.points.frustumCulled = false; S.points.renderOrder = 5;
  SCENE_REF.add(S.points);
  return S;
}
const PFX = { add: null, norm: null };
function initParticles() { PFX.add = makePartSystem(IS_TOUCH ? 1200 : 2400, true); PFX.norm = makePartSystem(IS_TOUCH ? 700 : 1400, false); }
function emit(S, x, y, z, vx, vy, vz, life, size, col, grav = 0, grow = 0) {
  if (!S) return;
  let i = S.n < S.max ? S.n++ : Math.floor(Math.random() * S.max);
  S.pos[i * 3] = x; S.pos[i * 3 + 1] = y; S.pos[i * 3 + 2] = z;
  S.vel[i * 3] = vx; S.vel[i * 3 + 1] = vy; S.vel[i * 3 + 2] = vz;
  const c = typeof col === 'string' ? new THREE.Color(col) : col;
  S.col[i * 3] = c.r; S.col[i * 3 + 1] = c.g; S.col[i * 3 + 2] = c.b;
  S.size[i] = size; S.life[i] = life; S.ml[i] = life; S.grav[i] = grav; S.grow[i] = grow; S.alpha[i] = 1;
}
function updatePartSystem(S, dt) {
  if (!S) return;
  for (let i = 0; i < S.n; i++) {
    S.life[i] -= dt;
    if (S.life[i] <= 0) { // swap remove
      const j = --S.n;
      if (i !== j) {
        for (let k = 0; k < 3; k++) { S.pos[i * 3 + k] = S.pos[j * 3 + k]; S.vel[i * 3 + k] = S.vel[j * 3 + k]; S.col[i * 3 + k] = S.col[j * 3 + k]; }
        S.size[i] = S.size[j]; S.life[i] = S.life[j]; S.ml[i] = S.ml[j]; S.grav[i] = S.grav[j]; S.grow[i] = S.grow[j];
        i--;
      }
      continue;
    }
    S.vel[i * 3 + 1] -= S.grav[i] * dt;
    S.vel[i * 3] *= 1 - dt * .8; S.vel[i * 3 + 2] *= 1 - dt * .8;
    S.pos[i * 3] += S.vel[i * 3] * dt; S.pos[i * 3 + 1] += S.vel[i * 3 + 1] * dt; S.pos[i * 3 + 2] += S.vel[i * 3 + 2] * dt;
    S.size[i] += S.grow[i] * dt;
    S.alpha[i] = Math.min(1, S.life[i] / S.ml[i] * 1.6);
  }
  S.geo.setDrawRange(0, S.n);
  for (const k of ['position', 'pcolor', 'psize', 'palpha']) S.geo.attributes[k].needsUpdate = true;
  S.points.material.uniforms.pr.value = RENDERER.getPixelRatio();
}
const SPARK_C = [new THREE.Color('#ffd27a'), new THREE.Color('#ff9a3a'), new THREE.Color('#fff3d0')];
function sparks(x, y, z, dx, dz, n = 3) {
  for (let i = 0; i < n; i++) emit(PFX.add, x, y, z, -dx * (2 + Math.random() * 3) + (Math.random() - .5) * 2.5, 1 + Math.random() * 2.5, -dz * (2 + Math.random() * 3) + (Math.random() - .5) * 2.5, .25 + Math.random() * .35, .035 + Math.random() * .03, pick(SPARK_C), 9);
}
function dustPuff(x, y, z, n = 14, strength = 1) {
  const c = WEATHER.kind === 'rain' ? new THREE.Color('#9fb2c4') : new THREE.Color('#b9ab98');
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = (.6 + Math.random() * 1.6) * strength; emit(PFX.norm, x + Math.cos(a) * .2, y + .08, z + Math.sin(a) * .2, Math.cos(a) * s, .3 + Math.random() * .6, Math.sin(a) * s, .7 + Math.random() * .6, .25 + Math.random() * .2, c, -.3, .9); }
}
function splashFx(x, y, z, n = 30) { for (let i = 0; i < n; i++) emit(PFX.norm, x, y + .1, z, (Math.random() - .5) * 4, 2 + Math.random() * 4, (Math.random() - .5) * 4, .7 + Math.random() * .5, .09, '#cfe8ff', 12); }
function paintBurst(x, y, z, col) { for (let i = 0; i < 12; i++) emit(PFX.norm, x, y, z, (Math.random() - .5) * 3, Math.random() * 2, (Math.random() - .5) * 3, .5, .07, col, 9); }

/* ---------- weather ---------- */
const WEATHER = { kind: 'clear', wet: 0, rain: null, mats: [] };
function initRain() {
  const N = 2600, pos = new Float32Array(N * 6);
  for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 70, y = Math.random() * 30, z = (Math.random() - .5) * 70; pos.set([x, y, z, x, y - .55, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: '#b8c8d8', transparent: true, opacity: .45, depthWrite: false });
  WEATHER.rain = new THREE.LineSegments(g, m); WEATHER.rain.frustumCulled = false; WEATHER.rain.visible = false; SCENE_REF.add(WEATHER.rain);
}
function setWeather(kind) { WEATHER.kind = kind; WEATHER.rain.visible = kind === 'rain'; SKY.set(SKY.hour); updateEnv(true); }
function updateWeather(dt) {
  const target = WEATHER.kind === 'rain' ? 1 : 0;
  if (Math.abs(WEATHER.wet - target) > .001) {
    WEATHER.wet += clamp(target - WEATHER.wet, -dt * .15, dt * .3);
    for (const w of WEATHER.mats) { w.m.roughness = lerp(w.dry, w.wetR, WEATHER.wet); w.m.color.copy(w.c0).multiplyScalar(lerp(1, .72, WEATHER.wet)); }
  }
  if (WEATHER.kind === 'rain') {
    const p = WEATHER.rain.geometry.attributes.position, a = p.array, cx = CAMERA.position.x, cy = CAMERA.position.y, cz = CAMERA.position.z;
    for (let i = 0; i < a.length; i += 6) {
      a[i + 1] -= 26 * dt; a[i + 4] -= 26 * dt;
      if (a[i + 1] < cy - 12 || Math.abs(a[i] - cx) > 35 || Math.abs(a[i + 2] - cz) > 35) {
        const x = cx + (Math.random() - .5) * 70, z = cz + (Math.random() - .5) * 70, y = cy + 8 + Math.random() * 18;
        a[i] = a[i + 3] = x; a[i + 2] = a[i + 5] = z; a[i + 1] = y; a[i + 4] = y - .55;
      }
    }
    p.needsUpdate = true;
    if (Math.random() < dt * 30) { const x = P.x + (Math.random() - .5) * 16, z = P.z + (Math.random() - .5) * 16; emit(PFX.norm, x, groundAt(x, z) + .02, z, 0, 1.2, 0, .25, .05, '#d8e6f2', 8); }
  }
}
function registerWet(m, wetR) { WEATHER.mats.push({ m, dry: m.roughness, wetR, c0: m.color.clone() }); }
