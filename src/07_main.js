/* ================= MAIN ================= */
let RENDERER, CAMERA, SUN, HEMI, SKYDOME, STARS, NIGHTLIGHTS = [], WAYBEAM;
const SETTINGS = { immortal: true, quality: 'mid', vol: .6, sens: 1, peds: 60, flow: false, weather: 'clear', radioVol: .5, station: 0, voices: true };
const IS_TOUCH = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
function loadSettings() { let had = false; try { const s = localStorage.getItem('kolobesi.settings'); if (s) { had = true; Object.assign(SETTINGS, JSON.parse(s)); } } catch (e) { } if (!had && IS_TOUCH) { SETTINGS.quality = 'mid'; SETTINGS.peds = 30; } SETTINGS.weather = 'clear'; SETTINGS.flow = false; if (!SETTINGS.v6) { SETTINGS.v6 = true; if (SETTINGS.quality === 'high') SETTINGS.quality = 'mid'; } }
function saveSettings() { try { localStorage.setItem('kolobesi.settings', JSON.stringify(SETTINGS)); } catch (e) { } }
const CAM = { yaw: 0, pitch: .2, mYaw: 0, mPitch: 0, idle: 0, far: false, pos: new THREE.Vector3(), look: new THREE.Vector3() };


/* ---------- sky & time ---------- */
const SKY = {
  hour: 17.5, night: 0,
  keys: [
    [0, '#04060d', '#0f1626', '#5b6cff', .12, .18],
    [5, '#0b1224', '#3a2a40', '#ff8a4a', .2, .22],
    [6.5, '#3a5a90', '#f0a878', '#ffb070', 1.1, .45],
    [8, '#3f78c4', '#cfe0ee', '#ffe6c4', 2.2, .6],
    [12, '#2f6fd0', '#b4d4ee', '#fff6ea', 2.8, .7],
    [16.5, '#3a6bb6', '#e8cfa4', '#ffd8a0', 2.3, .6],
    [18.3, '#2a3c74', '#ff9a5a', '#ff8a45', 1.3, .42],
    [19.6, '#121a3a', '#5a3550', '#ff6a3a', .35, .25],
    [21, '#060912', '#161c30', '#5b6cff', .14, .18],
    [24, '#04060d', '#0f1626', '#5b6cff', .12, .18],
  ],
  set(h) {
    this.hour = ((h % 24) + 24) % 24; h = this.hour;
    let a = this.keys[0], b = this.keys[1];
    for (let i = 0; i < this.keys.length - 1; i++) if (h >= this.keys[i][0] && h <= this.keys[i + 1][0]) { a = this.keys[i]; b = this.keys[i + 1]; break; }
    const t = (h - a[0]) / Math.max(.001, b[0] - a[0]);
    const C = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), t);
    const top = C(a[1], b[1]), hor = C(a[2], b[2]), sunC = C(a[3], b[3]);
    let si = lerp(a[4], b[4], t), hi = lerp(a[5], b[5], t);
    const wk = typeof WEATHER !== 'undefined' ? WEATHER.kind : 'clear';
    if (wk === 'rain') { top.lerp(new THREE.Color('#4e5862'), .75); hor.lerp(new THREE.Color('#7d8790'), .7); si *= .28; hi *= .9; }
    if (wk === 'fog') { top.lerp(new THREE.Color('#9aa3ab'), .6); hor.lerp(new THREE.Color('#b9c0c6'), .8); si *= .55; }
    const nightK = clamp(1 - (lerp(a[4], b[4], t) - .14) / .9, 0, 1);
    top.convertSRGBToLinear(); hor.convertSRGBToLinear();
    const el = Math.sin((h - 6) / 12 * Math.PI) * 1.05, az = (h - 12) / 12 * Math.PI * .9 + .6;
    const day = el > -0.08;
    const e = day ? Math.max(el, .05) : Math.max(-el, .25);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e) * -1);
    if (!day) dir.x *= -1;
    this.dir = dir.normalize();
    SKYDOME.material.uniforms.top.value.copy(top); SKYDOME.material.uniforms.hor.value.copy(hor);
    SKYDOME.material.uniforms.sunDir.value.copy(day ? this.dir : this.dir.clone().negate());
    SKYDOME.material.uniforms.sunC.value.copy(sunC).multiplyScalar(day ? 1 : 0);
    SUN.color.copy(sunC); SUN.intensity = si * .45;
    HEMI.color.copy(top).lerp(new THREE.Color('#ffffff'), .35); HEMI.groundColor.set(day ? '#4a4038' : '#141418'); HEMI.intensity = Math.max(.5, hi * .8);
    SCENE_REF.fog.color.copy(hor);
    SCENE_REF.fog.near = wk === 'fog' ? 10 : wk === 'rain' ? 35 : 60; SCENE_REF.fog.far = wk === 'fog' ? 140 : wk === 'rain' ? 280 : 420;
    this.night = nightK;
    if (typeof CARMAT !== 'undefined' && CARMAT.hl) { CARMAT.hl.emissiveIntensity = .4 + nightK * 2.6; CARMAT.tl.emissiveIntensity = .6 + nightK * 1.4; }
    for (const m of W.windowMats) m.emissiveIntensity = Math.max(m.userData.min || 0, this.night * 1.1);
    for (const m of W.lampMats) m.emissiveIntensity = this.night * 3;
    STARS.material.opacity = this.night * .9;
    for (const l of NIGHTLIGHTS) l.intensity = this.night * 2.2;
    RENDERER.toneMappingExposure = .8;
  },
};
let SCENE_REF;
function makeSky(scene) {
  const g = new THREE.SphereGeometry(1500, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, gammaOut: { value: 1 }, time: { value: 0 }, cloud: { value: .5 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunC; uniform float gammaOut; uniform float time; uniform float cloud; varying vec3 vD;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*ns(p); p*=2.03; a*=.5; } return v; }
      void main(){ vec3 d=normalize(vD); float h=d.y; vec3 c = h>0. ? mix(hor, top, pow(clamp(h,0.,1.),.55)) : mix(hor, hor*.35, pow(clamp(-h,0.,1.),.5));
      float s=max(dot(d,normalize(sunDir)),0.);
      if (h > 0.02) { vec2 uv = d.xz / (h + .12) * 1.6 + vec2(time * .004, time * .0015); float cl = smoothstep(.55 - cloud * .35, .95, fbm(uv)); cl *= smoothstep(.02, .25, h);
        vec3 cc = mix(hor * 1.15 + sunC * .25, top * .6 + vec3(.02), .35) + sunC * pow(s, 6.) * .6; c = mix(c, cc, cl * .85); }
      c += sunC*(pow(s,900.)*8. + pow(s,12.)*.25 + pow(s,3.)*.08);
      if (gammaOut > .5) c = pow(max(c, 0.), vec3(1./2.2));
      gl_FragColor=vec4(c,1.); }`,
  });
  SKYDOME = new THREE.Mesh(g, m); SKYDOME.renderOrder = -1; scene.add(SKYDOME);
  const sp = []; for (let i = 0; i < 1500; i++) { const v = new THREE.Vector3(Math.random() - .5, Math.random() * .9 + .05, Math.random() - .5).normalize().multiplyScalar(1400); sp.push(v.x, v.y, v.z); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  STARS = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(STARS);
}

/* ---------- setup ---------- */
function applyQuality() {
  const q = SETTINGS.quality;
  RENDERER.setPixelRatio(q === 'high' ? Math.min(devicePixelRatio || 1, 2) : q === 'mid' ? Math.min(devicePixelRatio || 1, 1.25) : .8);
  RENDERER.shadowMap.enabled = q !== 'low' && !(IS_TOUCH && q !== 'high');
  const ms = q === 'high' ? 4096 : 2048;
  if (SUN.shadow.mapSize.x !== ms) { SUN.shadow.mapSize.set(ms, ms); if (SUN.shadow.map) { SUN.shadow.map.dispose(); SUN.shadow.map = null; } }
  SUN.castShadow = RENDERER.shadowMap.enabled;
  NIGHTLIGHTS.forEach(l => l.visible = q !== 'low');
  setPipeline(); updateEnv(true);
  SCENE_REF.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true); } });
  onResize();
}
function onResize() {
  const w = innerWidth, h = innerHeight;
  RENDERER.setSize(w, h); CAMERA.aspect = w / h; CAMERA.updateProjectionMatrix(); fxResize(w, h);
}
function init(hotData) {
  loadSettings(); loadProfile();
  const host = $('#game');
  RENDERER = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  RENDERER.outputEncoding = THREE.sRGBEncoding;
  RENDERER.toneMapping = THREE.ACESFilmicToneMapping; RENDERER.toneMappingExposure = 1.05;
  RENDERER.shadowMap.type = THREE.PCFSoftShadowMap;
  RENDERER.physicallyCorrectLights = false;
  host.appendChild(RENDERER.domElement);
  MAXANI = RENDERER.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene(); SCENE_REF = scene;
  scene.fog = new THREE.Fog('#b4d4ee', 90, 520);
  CAMERA = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .08, 2200);
  HEMI = new THREE.HemisphereLight('#bcd6ff', '#4a4038', .6); scene.add(HEMI);
  scene.add(new THREE.AmbientLight("#ffffff", .12));
  SUN = new THREE.DirectionalLight('#fff4e0', 2.5); SUN.castShadow = true;
  const sc = SUN.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 260;
  SUN.shadow.bias = -0.0004; SUN.shadow.normalBias = .03; SUN.shadow.mapSize.set(4096, 4096);
  scene.add(SUN); scene.add(SUN.target);
  for (let i = 0; i < 6; i++) { const l = new THREE.PointLight('#ffb860', 0, 18, 1.6); scene.add(l); NIGHTLIGHTS.push(l); }
  makeSky(scene);
  buildTextures();
  buildWorld(scene);
  buildRGCity();
  loadPark();
  buildDistricts();
  buildInteriors(); buildShopDoors();
  spawnPeds(SETTINGS.peds); spawnCars(22); spawnCopCars(); spawnTrams(); spawnBuses();
  initParticles(); initRain(); initFX(); SPEECH.init(); SPEECH.on = SETTINGS.voices;
  buildMapCanvas();
  WAYBEAM = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 160, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  WAYBEAM.visible = false; scene.add(WAYBEAM);
  buildPlayerRig();
  P.best = PROFILE.best || 0; P.score = PROFILE.total || 0;
  const sp = W.spawn; respawn({ x: sp.x, z: sp.z, yaw: 0 }); P.lastSafe = { x: sp.x, z: sp.z, yaw: 0 };
  if (hotData && hotData.pos) respawn(hotData.pos);
  WEATHER.kind = SETTINGS.weather || 'clear'; WEATHER.rain.visible = WEATHER.kind === 'rain';
  SKY.set(12.5);
  applyQuality(); AUDIO.setVol(SETTINGS.vol);
  addEventListener('resize', onResize);
  bindInput(); initMapInput(); bindMenus(); initTouch(); initOnFoot(); $('#btnPlay').onclick = startGame;
  spawnDogs(); spawnFriends();
  if (!DIAG.mode) DIAG.mode = fxActive() ? 'plná grafika' : 'základní grafika'; showDiag();
  $('#weaponVal').textContent = (WEAPONS.find(w => w.id === PROFILE.weapon) || WEAPONS[0]).name;
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ pos: { x: P.x, z: P.z, yaw: P.yaw }, hour: SKY.hour, mode: UI.mode }));
  if (hotData && hotData.mode && hotData.mode !== 'title') startGame();
  last = performance.now(); requestAnimationFrame(loop);
}

/* ---------- input ---------- */
function bindInput() {
  const cv = RENDERER.domElement;
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) { KEYS[e.code] = true; return; }
    KEYS[e.code] = true; AUDIO.init();
    if (UI.mode === 'play') {
      if (e.code === 'KeyM') openMap();
      else if (e.code === 'KeyE' && UI.nearPoi) usePoi(UI.nearPoi);
      else if (e.code === 'KeyR') { respawn(); toast('Obnoveno', 'info'); }
      else if (e.code === 'KeyC') CAM.far = !CAM.far;
      else if (e.code === 'KeyN') { AUDIO.init(); if (RADIO.ctx) { RADIO.nextStation(); SETTINGS.station = RADIO.idx; saveSettings(); } }
      else if (false && e.code === 'KeyV') { const ks = ['clear', 'rain', 'fog']; SETTINGS.weather = ks[(ks.indexOf(WEATHER.kind) + 1) % 3]; setWeather(SETTINGS.weather); AUDIO.rainOn(WEATHER.kind === 'rain'); saveSettings(); toast({ clear: 'Jasno', rain: 'Déšť', fog: 'Mlha' }[WEATHER.kind], 'info'); }
      else if (e.code === 'KeyH') showOverlay('#helpOv');
      else if (e.code === 'Escape' || e.code === 'KeyP') openPause();
      else if (e.code === 'KeyG') toggleFly();
      else if (e.code === 'KeyX') toggleSlow();
      else if (/^Digit[1-9]$/.test(e.code)) { const w = WEAPONS[+e.code.slice(5) - 1]; if (w) { selectWeapon(w.id); toast(w.name, 'info'); } }
    } else if (UI.mode === 'map') { if (e.code === 'KeyM' || e.code === 'Escape') closeMap(); }
    else if (UI.mode === 'shop') { if (e.code === 'Escape' || e.code === 'KeyE') closeShop(); }
    else if (UI.mode === 'editor') { if (e.code === 'KeyR') { ED.dir = (ED.dir + Math.PI / 4) % TAU; if (ED.ghost) ED.ghost.rotation.y = ED.dir; } if (e.code === 'Escape' || e.code === 'KeyE') closeEditor(); }
    else if (UI.mode === 'pause') { if (e.code === 'Escape') closePause(); }
    else if (UI.mode === 'help') { if (e.code === 'Escape' || e.code === 'KeyH') hideOverlay('#helpOv'); }
  });
  addEventListener('keyup', e => { KEYS[e.code] = false; });
  addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });
  cv.addEventListener('click', () => { AUDIO.init(); if (UI.mode === 'play' && !document.pointerLockElement && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } } });
  let drag = null;
  cv.addEventListener('pointerdown', e => { if (UI.mode === 'editor') { editorClick(e); return; } drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drag = null; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointermove', e => {
    if (UI.mode === 'editor') { editorMove(e); return; }
    let dx = 0, dy = 0;
    if (document.pointerLockElement === cv) { dx = e.movementX; dy = e.movementY; }
    else if (drag && e.pointerId === drag.id) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; }
    else return;
    const k = .0035 * SETTINGS.sens;
    if (UI.mode === 'shop') { UI.orbit.yaw -= dx * k; UI.orbit.pitch = clamp(UI.orbit.pitch + dy * k, -.3, .9); return; }
    if (UI.mode === 'play') { CAM.mYaw -= dx * k; CAM.mPitch = clamp(CAM.mPitch + dy * k, -.35, .9); CAM.idle = 0; }
  });
  cv.addEventListener('wheel', e => {
    if (UI.mode === 'editor') { ED.cam.zoom = clamp(ED.cam.zoom * (e.deltaY > 0 ? 1.12 : .89), .4, 1.8); }
    if (UI.mode === 'shop') { UI.orbit.dist = clamp(UI.orbit.dist * (e.deltaY > 0 ? 1.1 : .9), 1.6, 7); }
  }, { passive: true });
}
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null;
  for (const p of pads) if (p && p.connected) { gp = p; break; }
  GAMEPAD.prev = GAMEPAD.state;
  if (!gp) { GAMEPAD.state = Object.assign({}, TOUCH.state); return; }
  const b = i => gp.buttons[i] && gp.buttons[i].pressed, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  GAMEPAD.state = {
    f: b(7) || ay < -.5 || b(12), b: b(6) || ay > .5 || b(13), l: false, r: false, ax: Math.abs(ax) > .15 ? ax : 0,
    jump: b(0), J: b(2), K: b(3), L: b(1), I: b(5), Q: b(4), boost: b(10),
    cx: gp.axes[2] || 0, cy: gp.axes[3] || 0, start: b(9), back: b(8), e: b(11),
  };
  const s = GAMEPAD.state, pv = GAMEPAD.prev;
  if (s.start && !pv.start) { if (UI.mode === 'play') openPause(); else if (UI.mode === 'pause') closePause(); }
  if (s.back && !pv.back) { if (UI.mode === 'play') openMap(); else if (UI.mode === 'map') closeMap(); }
  if (s.e && !pv.e && UI.mode === 'play' && UI.nearPoi) usePoi(UI.nearPoi);
  if (UI.mode === 'play' && (Math.abs(s.cx) > .15 || Math.abs(s.cy) > .15)) { CAM.mYaw -= s.cx * .05; CAM.mPitch = clamp(CAM.mPitch + s.cy * .03, -.35, .9); CAM.idle = 0; }
}
function usePoi(p) {
  if (p.kind === 'shop') openShop(p.id);
  else if (p.kind === 'lift') { respawn(p.top); toast('Mega Ramp — 8 metrů. Drž W a jeď!', 'info'); }
  else if (p.kind === 'park') openEditor();
}

/* ---------- menus ---------- */
function showOverlay(id) { UI.overlayPrev = UI.mode; UI.mode = id === '#helpOv' ? 'help' : 'pause'; $(id).classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock(); }
function hideOverlay(id) { $(id).classList.add('hidden'); UI.mode = UI.overlayPrev === 'title' ? 'title' : UI.overlayPrev === 'pause' ? 'pause' : 'play'; if (UI.mode === 'pause') $('#pauseOv').classList.remove('hidden'); }
function openPause() {
  showDiag();
  UI.mode = 'pause'; $('#pauseOv').classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock();
  $('#qSel').value = SETTINGS.quality; $('#timeR').value = SKY.hour; $('#timeLbl').textContent = clockStr(SKY.hour);
  $('#volR').value = SETTINGS.vol; $('#sensR').value = SETTINGS.sens; $('#pedR').value = SETTINGS.peds; $('#pedLbl').textContent = SETTINGS.peds; $('#flowChk').checked = SETTINGS.flow; $('#wSel').value = WEATHER.kind; $('#radR').value = SETTINGS.radioVol; $('#voiceChk').checked = SETTINGS.voices; $('#immChk').checked = SETTINGS.immortal;
}
function closePause() { $('#pauseOv').classList.add('hidden'); UI.mode = 'play'; }
/* ---------- touch controls ---------- */
const TOUCH = { state: {} };
function initTouch() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');
  const root = document.getElementById('touch');
  const zone = document.getElementById('stickZone'), stick = document.getElementById('stick'), knob = document.getElementById('knob'), hint = document.getElementById('stickHint');
  let sid = null, ox = 0, oy = 0;
  const R = 62, home = () => { stick.style.left = ''; stick.style.top = ''; stick.style.bottom = ''; };
  const curve = v => Math.sign(v) * Math.pow(Math.abs(v), 1.6);
  const setStick = (dx, dy, active) => {
    const l = Math.hypot(dx, dy), k = l > R ? R / l : 1; dx *= k; dy *= k;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / R, ny = dy / R;
    TOUCH.state.ax = Math.abs(nx) > .08 ? curve(nx) * 1.15 : 0;
    TOUCH.state.f = !!active && ny < .45; TOUCH.state.b = !!active && ny > .55; TOUCH.state.up = !!active && ny < -.55;
  };
  zone.addEventListener('touchstart', e => {
    e.preventDefault(); AUDIO.init(); if (sid !== null) return; const t = e.changedTouches[0]; sid = t.identifier;
    const zr = zone.getBoundingClientRect(); ox = t.clientX; oy = t.clientY;
    stick.style.left = (ox - zr.left - 70) + 'px'; stick.style.top = (oy - zr.top - 70) + 'px'; stick.style.bottom = 'auto';
    stick.classList.add('on'); if (hint) hint.style.display = 'none'; setStick(0, 0, true);
  }, { passive: false });
  zone.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === sid) setStick(t.clientX - ox, t.clientY - oy, true); }, { passive: false });
  const endStick = e => { for (const t of e.changedTouches) if (t.identifier === sid) { sid = null; setStick(0, 0, false); stick.classList.remove('on'); home(); } };
  zone.addEventListener('touchend', endStick); zone.addEventListener('touchcancel', endStick);
  root.querySelectorAll('[data-hold]').forEach(b => {
    const k = b.dataset.hold;
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); AUDIO.init(); TOUCH.state[k] = true; b.classList.add('on'); if (k === 'fire') KEYS.KeyF = true; }, { passive: false });
    const up = e => { e.preventDefault(); TOUCH.state[k] = false; b.classList.remove('on'); if (k === 'fire') KEYS.KeyF = false; };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  });
  root.querySelectorAll('[data-tap]').forEach(b => b.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); AUDIO.init(); const k = b.dataset.tap;
    if (UI.mode !== 'play') return;
    if (k === 'map') openMap(); else if (k === 'radio') { if (RADIO.ctx) { RADIO.nextStation(); SETTINGS.station = RADIO.idx; saveSettings(); } }
    else if (k === 'menu') openPause(); else if (k === 'fly') toggleFly(); else if (k === 'slow') toggleSlow();
    else if (k === 'weapon') { const i = (WEAPONS.findIndex(w => w.id === PROFILE.weapon) + 1) % WEAPONS.length; selectWeapon(WEAPONS[i].id); toast(WEAPONS[i].name, 'info'); } else if (k === 'reset') { respawn(); toast('Obnoveno', 'info'); } else if (k === 'cam') CAM.far = !CAM.far;
  }, { passive: false }));
  const pr = document.getElementById('prompt');
  pr.addEventListener('touchstart', e => { e.preventDefault(); if (UI.mode === 'play' && UI.nearPoi) usePoi(UI.nearPoi); }, { passive: false });
}
function toggleSlow() { if (UI.mode !== 'play') return; POWER.slow = POWER.slow > 0 ? 0 : 7; toast(POWER.slow ? 'ZPOMALENÝ ČAS' : 'Čas běží normálně', 'info'); AUDIO.blip(POWER.slow ? 300 : 600, .4, 'sine', .08, POWER.slow ? -200 : 300); }
function startGame() {
  AUDIO.init();
  $('#title').classList.add('hidden'); UI.mode = 'play'; setHud(true);
  if (P.state === 'frozen') P.state = 'ground';
  toast(IS_TOUCH ? 'Polož palec vlevo a jeď · SKOK vpravo · TURBO pro plný výkon' : 'Jeď! W = jízda · Shift = turbo · mezerník = skok · H = ovládání', 'info');
  if (IS_TOUCH && innerHeight > innerWidth) setTimeout(() => toast('Tip: otoč telefon na šířku, uvidíš víc', 'info'), 2500);
}
function bindMenus() {
  $('#btnPlay').onclick = startGame;
  $('#btnChar').onclick = () => { startGame(); openShop('fashion', true); };
  $('#btnGarage').onclick = () => { startGame(); openShop('garage', true); };
  $('#btnHelp').onclick = () => showOverlay('#helpOv');
  $('#helpClose').onclick = () => hideOverlay('#helpOv');
  $('#shopClose').onclick = closeShop;
  $('#resume').onclick = closePause;
  $('#pChar').onclick = () => { closePause(); openShop('fashion', true); };
  $('#pGarage').onclick = () => { closePause(); openShop('garage', true); };
  $('#pHelp').onclick = () => { $('#pauseOv').classList.add('hidden'); UI.mode = 'pause'; showOverlay('#helpOv'); };
  $('#pSober').onclick = () => { P.drunk = 0; toast('Střízlivý jako sklo', 'info'); };
  $('#qSel').onchange = e => { SETTINGS.quality = e.target.value; applyQuality(); saveSettings(); };
  $('#timeR').oninput = e => { SKY.set(+e.target.value); $('#timeLbl').textContent = clockStr(SKY.hour); };
  $('#flowChk').onchange = e => { SETTINGS.flow = e.target.checked; saveSettings(); };
  $('#volR').oninput = e => { SETTINGS.vol = +e.target.value; AUDIO.setVol(SETTINGS.vol); saveSettings(); };
  $('#sensR').oninput = e => { SETTINGS.sens = +e.target.value; saveSettings(); };
  $('#pedR').onchange = e => { SETTINGS.peds = +e.target.value; $('#pedLbl').textContent = SETTINGS.peds; spawnPeds(SETTINGS.peds); saveSettings(); };
  $('#edDone').onclick = closeEditor;
  $('#wSel').onchange = e => { SETTINGS.weather = e.target.value; setWeather(SETTINGS.weather); AUDIO.rainOn(WEATHER.kind === 'rain'); saveSettings(); };
  $('#radR').oninput = e => { SETTINGS.radioVol = +e.target.value; RADIO.setVol(SETTINGS.radioVol); saveSettings(); };
  $('#radNext').onclick = () => { AUDIO.init(); if (RADIO.ctx) { RADIO.nextStation(); SETTINGS.station = RADIO.idx; saveSettings(); } };
  $('#immChk').onchange = e => { SETTINGS.immortal = e.target.checked; saveSettings(); };
  $('#voiceChk').onchange = e => { SETTINGS.voices = e.target.checked; SPEECH.on = SETTINGS.voices; if (!SPEECH.on && window.speechSynthesis) speechSynthesis.cancel(); saveSettings(); };
  $('#edClear').onclick = () => { for (const r of W.ramps.filter(r => r.user)) removeRamp(r); syncPark(); };
}

/* ---------- actors update ---------- */
function updatePeds(dt) {
  const t = performance.now() / 1000;
  for (const p of W.peds) {
    const R = p.ch.root;
    const dpl = Math.hypot(p.x - P.x, p.z - P.z);
    R.visible = dpl < 150;
    if (p.type && p.type !== 'women' && p.type !== 'rich') { p.t += dt; updateSpecialPed(p, dt, dpl, t); continue; }
    if (p.ch.face) { const fv = dpl < 24; if (fv !== p.ch.face.vis) { p.ch.face.vis = fv; p.ch.face.parts.forEach(m => m.visible = fv); } }
    p.t += dt;
    if (p.party > 0 && p.state !== 'down') { p.party -= dt; dance(p, t); R.rotation.set(0, p.yaw, 0); R.position.set(p.x, baseAt(p.x, p.z) + Math.abs(Math.sin(t * 6)) * .15, p.z); continue; }
    if (p.burnT > 0) { p.burnT -= dt; if (Math.random() < dt * 25) emit(PFX.add, p.x, 1 + Math.random(), p.z, 0, 2, 0, .4, .35, '#ff8a2a', -1, -.3); }
    if (p.state === 'walk' || p.state === 'flee') {
      let sp = p.sp;
      if (p.state === 'flee') {
        sp = 4.2; if (p.t > 6) p.state = 'walk';
        // choose dir along path that increases distance
        const ox = p.x, oz = p.z; p.s += .5; pedPathPos(p); const d1 = Math.hypot(p.x - P.x, p.z - P.z); p.s -= .5; pedPathPos(p);
        p.dir = d1 > Math.hypot(ox - P.x, oz - P.z) ? 1 : -1;
      }
      p.s += p.dir * sp * dt; pedPathPos(p);
      p.yaw += angDiff(p.yaw, p.tyaw) * Math.min(1, dt * 6);
      p.phase += dt * sp * 3.6;
      if (R.visible) {
        const sw = Math.sin(p.phase) * (p.state === 'flee' ? .9 : .5);
        p.ch.legs[0].hp.rotation.set(sw, 0, 0); p.ch.legs[1].hp.rotation.set(-sw, 0, 0);
        p.ch.legs[0].kn.rotation.set(Math.max(0, -sw) * .8, 0, 0); p.ch.legs[1].kn.rotation.set(Math.max(0, sw) * .8, 0, 0);
        p.ch.arms[0].up.rotation.set(-sw * .8, 0, -.08); p.ch.arms[1].up.rotation.set(sw * .8, 0, .08);
        p.ch.arms[0].el.rotation.set(-.3, 0, 0); p.ch.arms[1].el.rotation.set(-.3, 0, 0);
        p.ch.spine.rotation.set((p.ch.spine.userData.hunch || 0) + (p.state === 'flee' ? .25 : .04), 0, 0);
      }
      R.rotation.set(0, p.yaw, 0);
      R.position.set(p.x, baseAt(p.x, p.z) + Math.abs(Math.sin(p.phase)) * .03, p.z);
      if (p.ch.face && dpl < 22) updateFace(p.ch, p.state === 'flee' ? { open: .6, brow: .9, browIn: .5 } : { smile: .1 }, dt);
      // react to fast rider
      if (p.state === 'walk' && dpl < 4 && Math.abs(P.V) > 7 && !p.bubble && Math.random() < dt * 2) say(p, pick(PED_SAY_NEAR));
    } else if (p.state === 'down') {
      pedDown(p, dt);
      if (p.t > 4.5) { p.state = 'flee'; p.t = 0; p.hy = 0; R.rotation.set(0, p.yaw, 0); R.rotation.order = 'XYZ'; const dx = p.x - p.cx, dz = p.z - p.cz; p.s = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? p.ring * 2 + (dz + p.ring) : p.ring * 6 + (p.ring - dz)) : (dz > 0 ? p.ring * 4 + (p.ring - dx) : (dx + p.ring)); say(p, pick(['Ty jeden…', 'Zavolám policajty!', 'Utíkám!'])); }
    } else if (p.state === 'shock') {
      R.rotation.set(Math.sin(t * 60) * .08, p.yaw, Math.sin(t * 47) * .08);
      if (p.t > 1.2) { p.state = 'down'; p.t = 0; p.fallDir = Math.atan2(p.x - P.x, p.z - P.z); p.kv = .5; }
    }
  }
}
function updateCars(dt) {
  for (const c of W.cars) {
    const cx = c.horiz ? c.t : c.line, cz = c.horiz ? c.line : c.t;
    const dx = P.x - cx, dz = P.z - cz;
    const along = c.horiz ? dx * c.dir : dz * c.dir, lat = c.horiz ? dz - 0 : dx;
    let target = c.sp;
    if (along > 0 && along < 11 && Math.abs(lat) < 2.2 && P.state !== 'frozen') { target = along < 5 ? 0 : c.sp * (along - 5) / 6; if (c.honk <= 0 && along < 8) { c.honk = 4; if (Math.hypot(dx, dz) < 30) AUDIO.horn(); } }
    for (const p of W.peds) { const pa = c.horiz ? (p.x - cx) * c.dir : (p.z - cz) * c.dir, pl = c.horiz ? p.z - cz : p.x - cx; if (pa > 0 && pa < 7 && Math.abs(pl) < 1.6) { target = 0; break; } }
    { // traffic light ahead
      const k = c.dir > 0 ? Math.ceil((c.t + HALF + 10.5) / CELL) : Math.floor((c.t + HALF - 10.5) / CELL);
      if (k >= 1 && k <= NB - 1) { const stop = -HALF + k * CELL - c.dir * (ROAD / 2 + 2.6), d = (stop - c.t) * c.dir; const ls = lightState(c.horiz ? 'EW' : 'NS', performance.now() / 1000);
        if (d > -.5 && d < 16 && (ls === 'r' || (ls === 'y' && d > 5))) target = Math.min(target, d < .8 ? 0 : c.sp * d / 16); }
    }
    for (const o of W.cars) { if (o === c || o.horiz !== c.horiz || o.line !== c.line) continue; const gap = (o.t - c.t) * c.dir; if (gap > 0 && gap < 10) target = Math.min(target, Math.max(0, (gap - 5.5) * 1.5)); }
    c.honk -= dt;
    c.cur += clamp(target - c.cur, -14 * dt, 5 * dt);
    c.t += c.dir * c.cur * dt;
    if (c.t > HALF + 10) c.t = -HALF - 10; if (c.t < -HALF - 10) c.t = HALF + 10;
    const nx = c.horiz ? c.t : c.line, nz = c.horiz ? c.line : c.t;
    c.g.position.set(nx, 0, nz);
    c.g.rotation.y = c.horiz ? (c.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (c.dir > 0 ? 0 : Math.PI);
    c.g.visible = Math.hypot(nx - P.x, nz - P.z) < 260;
    if (c.g.visible && c.g.userData.wheels) for (const w of c.g.userData.wheels) w.rotation.x += c.cur * dt / .33;
  }
}

/* ---------- camera ---------- */
function updateCamera(dt) {
  const t = performance.now() / 1000;
  if (UI.mode === 'editor') { editorUpdate(dt); return; }
  if (UI.mode === 'title') {
    const hp = new THREE.Vector3(); P.ch.head.getWorldPosition(hp); hp.y += .1;
    const a = P.yaw + Math.sin(t * .25) * .55 + (innerWidth > innerHeight ? -.35 : 0), d = innerWidth > innerHeight ? 1.35 : 1.6;
    CAMERA.position.set(hp.x + Math.sin(a) * d, hp.y + .05 + Math.sin(t * .3) * .05, hp.z + Math.cos(a) * d);
    CAMERA.lookAt(hp.x + (innerWidth > innerHeight ? Math.cos(a) * .25 : 0), hp.y - .06, hp.z - (innerWidth > innerHeight ? Math.sin(a) * .25 : 0)); CAMERA.fov = 40; CAMERA.updateProjectionMatrix(); return;
  }
  if (UI.mode === 'shop') {
    const o = UI.orbit, cy = P.y + 1.05;
    CAMERA.position.set(P.x + Math.sin(o.yaw) * o.dist * Math.cos(o.pitch), cy + Math.sin(o.pitch) * o.dist + .2, P.z + Math.cos(o.yaw) * o.dist * Math.cos(o.pitch));
    CAMERA.lookAt(P.x - Math.sin(o.yaw + 1.57) * .45, cy, P.z - Math.cos(o.yaw + 1.57) * .45);
    CAMERA.fov = 45; CAMERA.updateProjectionMatrix(); return;
  }
  // target yaw
  let ty = P.visYaw;
  if (P.state === 'air') { const vh = Math.hypot(P.vx, P.vz); ty = vh > 2 ? Math.atan2(P.vx, P.vz) : CAM.yaw; if (P.air && P.air.vert) ty = CAM.yaw; }
  if (P.state === 'grind' || P.state === 'fly') ty = P.yaw;
  if (P.state === 'bail') ty = CAM.yaw;
  if (P.state === 'ground' && P.V < -0.5) ty = CAM.yaw;
  CAM.idle += dt;
  const moving = Math.abs(P.V) > 1 || P.state !== 'ground';
  if (CAM.idle > 1.6 && moving) { CAM.mYaw *= Math.pow(.15, dt); CAM.mPitch *= Math.pow(.2, dt); }
  CAM.yaw += angDiff(CAM.yaw, ty) * (1 - Math.exp(-(P.state === 'air' ? 2.5 : 4.5) * dt));
  const yaw = CAM.yaw + CAM.mYaw + Math.PI;
  const sp = P.state === 'ground' ? Math.abs(P.V) : Math.hypot(P.vx, P.vz);
  const dist = (P.onFoot ? (CAM.far ? 5.2 : 3.4) : (CAM.far ? 6.6 : 4.4)) + Math.min(sp, 25) * .05;
  const pitch = .2 + CAM.mPitch + (P.state === 'air' ? .05 : 0);
  const target = new THREE.Vector3(P.x, P.y + 1.35, P.z);
  let want = new THREE.Vector3(target.x + Math.sin(yaw) * dist * Math.cos(pitch), target.y + Math.sin(pitch) * dist + .35, target.z + Math.cos(yaw) * dist * Math.cos(pitch));
  // collision with buildings
  const steps = 10; let ok = 1;
  for (let i = 1; i <= steps; i++) { const f = i / steps; const x = lerp(target.x, want.x, f), y = lerp(target.y, want.y, f), z = lerp(target.z, want.z, f); if (solidAt(x, z, y) || y < groundAt(x, z) + .2) { ok = Math.max(.15, (i - 1.3) / steps); break; } }
  want.lerpVectors(target, want, ok);
  want.y = Math.max(want.y, groundAt(want.x, want.z) + .35);
  const k = 1 - Math.exp(-(P.state === 'bail' ? 3 : 10) * dt);
  CAM.pos.lerp(want, CAM.pos.distanceTo(want) > 25 ? 1 : k);
  CAM.look.lerp(target, 1 - Math.exp(-14 * dt));
  if (CAM.look.distanceTo(target) > 20) CAM.look.copy(target);
  CAMERA.position.copy(CAM.pos);
  // shake + drunk
  if (CAMSHAKE.t > 0) { CAMSHAKE.t -= dt; const a = CAMSHAKE.t * .5; CAMERA.position.x += (Math.random() - .5) * a; CAMERA.position.y += (Math.random() - .5) * a; }
  const dr = P.drunk;
  if (dr > .05) { CAMERA.position.x += Math.sin(t * .9) * .25 * dr; CAMERA.position.y += Math.sin(t * 1.3) * .12 * dr; }
  CAMERA.lookAt(CAM.look.x, CAM.look.y, CAM.look.z);
  if (dr > .05) CAMERA.rotateZ(Math.sin(t * .8) * .06 * dr);
  const fov = (CAMERA.aspect < 1 ? 74 : 60) + Math.min(sp, 30) * .55 + (INP.boost && P.scooter.elec && P.state === 'ground' ? 4 : 0);
  CAMERA.fov = lerp(CAMERA.fov, fov, 1 - Math.exp(-3 * dt)); CAMERA.updateProjectionMatrix();
}

/* ---------- loop ---------- */
let last = 0, nlT = 0, envT = 0;
function onAudioReady() {
  if (RADIO.ctx) return;
  RADIO.init(AUDIO.ctx, AUDIO.ctx.destination); RADIO.setVol(SETTINGS.radioVol);
  RADIO.tune(SETTINGS.station === undefined ? 0 : SETTINGS.station, UI.mode === 'title');
  AUDIO.rainOn(WEATHER.kind === 'rain');
}
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  pollGamepad();
  const sdt = dt * (POWER.slow > 0 ? .35 : 1); if (POWER.slow > 0) { POWER.slow -= dt; if (POWER.slow <= 0) toast('Čas běží normálně', 'info'); }
  if (UI.mode === 'play' || UI.mode === 'shop') updatePlayer(sdt, now / 1000);
  else if (UI.mode !== 'editor') { INQ.length = 0; animateRider(dt); }
  if (UI.mode !== 'pause') { updatePeds(sdt); updateCars(sdt); updateProjectiles(sdt); updateTrams(sdt); updatePartSystem(PFX.add, sdt); updatePartSystem(PFX.norm, sdt); updateWeather(sdt); updateFires(sdt); updateNightlife(sdt, now / 1000); updateBuses(sdt, now / 1000); updateStreetDance(sdt, now / 1000); }
  updateTrafficLights(now / 1000);
  SKYDOME.material.uniforms.time.value = now / 1000; SKYDOME.material.uniforms.cloud.value = WEATHER.kind === 'rain' ? 1 : WEATHER.kind === 'fog' ? .8 : .45;
  envT -= dt; if (envT <= 0) { envT = 2; updateEnv(false); }
  if (SETTINGS.flow && UI.mode === 'play') SKY.set(SKY.hour + dt / 30);
  // drunk decay
  if (P.drunk > 0) P.drunk = Math.max(0, P.drunk - dt * .006);
  $('#drunkFx').style.opacity = clamp(P.drunk / 2.5, 0, .9);
  RENDERER.domElement.style.filter = (!FX.on && P.drunk > .3) ? `blur(${Math.min(2.2, (P.drunk - .3) * .8).toFixed(2)}px) saturate(${1 + P.drunk * .25})` : '';
  updateCamera(dt);
  updateRG(sdt, now / 1000); updateOnFoot(sdt, now / 1000);
  // sun follows player
  const fx = UI.mode === 'editor' ? ED.cam.x : P.x, fz = UI.mode === 'editor' ? ED.cam.z : P.z;
  SUN.position.set(fx + SKY.dir.x * 120, SKY.dir.y * 120, fz + SKY.dir.z * 120); SUN.target.position.set(fx, 0, fz); SUN.target.updateMatrixWorld();
  SKYDOME.position.copy(CAMERA.position); STARS.position.copy(CAMERA.position);
  // night lights at nearest lamps
  nlT -= dt;
  if (nlT <= 0 && SKY.night > .05 && W.lampPositions) {
    nlT = .5;
    const arr = W.lampPositions.map(l => [l, (l[0] - fx) ** 2 + (l[1] - fz) ** 2]).sort((a, b) => a[1] - b[1]);
    NIGHTLIGHTS.forEach((L, i) => { const l = arr[i][0]; L.position.set(l[0], 5.4, l[1]); });
  }
  for (const m of MARKERS) m.children[1].material.opacity = .1 + Math.sin(now / 300) * .05;
  if (UI.waypoint) { WAYBEAM.visible = true; WAYBEAM.position.set(UI.waypoint.x, 80, UI.waypoint.z); } else WAYBEAM.visible = false;
  if (UI.mode === 'play' || UI.mode === 'shop') {
    updateHud(dt); updateBubbles(dt);
    drawMinimap();
    AUDIO.update({ speed: P.state === 'ground' ? P.V : P.state === 'grind' ? P.grind.speed : 0, ground: P.state === 'ground' && UI.mode === 'play', grind: P.state === 'grind', electric: P.scooter.elec, throttle: P.throttle, air: P.state === 'air' });
  } else AUDIO.update({ speed: 0, ground: false, grind: false, electric: false, throttle: 0, air: false });
  if (UI.mode === 'map') drawBigMap();
  renderFrame(now / 1000);
}

/* simple, compatible rendering for phones: Lambert shading instead of PBR */
const DIAG = { errors: [], mode: '' };
addEventListener('error', e => { DIAG.errors.push(String(e.message || e).slice(0, 120)); showDiag(); });
function showDiag() {
  const d = document.getElementById('diag'); if (!d || !RENDERER) return;
  let gpu = ''; try { const gl = RENDERER.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { }
  d.textContent = `${RENDERER.capabilities.isWebGL2 ? 'WebGL2' : 'WebGL1'} · ${gpu} · ${DIAG.mode}${DIAG.errors.length ? ' · CHYBA: ' + DIAG.errors.slice(-2).join(' | ') : ''}`;
}
function installSimpleMaterials() {
  const Lam = THREE.MeshLambertMaterial;
  const Std = function (p) {
    const q = Object.assign({}, p || {});
    for (const k of ['roughness', 'metalness', 'normalMap', 'normalScale', 'envMapIntensity', 'roughnessMap', 'metalnessMap', 'flatShading']) delete q[k];
    for (const k in q) if (q[k] === undefined || q[k] === null) delete q[k];
    const m = new Lam(q); m.roughness = (p && p.roughness) || .8; return m;
  };
  THREE.MeshStandardMaterial = Std;
  DIAG.mode = 'mobilní grafika';
}
function boot() {
  if (window.THREE && IS_TOUCH) { try { installSimpleMaterials(); } catch (e) { DIAG.errors.push('simple: ' + e.message); } }
  if (!window.THREE) { document.body.insertAdjacentHTML('beforeend', '<div class="overlay"><div class="sheet"><h2>3D knihovna se nenačetla</h2><p class="note">Hra potřebuje Three.js z cdnjs.cloudflare.com. Zkontroluj připojení a obnov stránku.</p></div></div>'); return; }
  const hot = window.claude && window.claude.hot;
  loadLogo(() => { if (hot && hot.ready) hot.ready(d => init(d || {})); else init((hot && hot.data) || {}); });
}
boot();
