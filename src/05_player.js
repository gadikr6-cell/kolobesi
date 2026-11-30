/* ================= PLAYER ================= */
const GRAV = 16;
const P = {
  x: 0, y: CURB, z: 0, yaw: 0, V: 0, vx: 0, vy: 0, vz: 0, vyG: 0, state: 'ground',
  crouch: 0, charge: 0, steerS: 0, lean: 0, kick: 0, kicking: false, visYaw: 0, pitchS: 0, rollS: 0,
  air: null, grind: null, manual: null, bail: null, trick: null, hold: null,
  combo: [], comboRepeat: {}, score: 0, best: 0,
  drunk: 0, lastSafe: { x: 0, z: 0, yaw: 0 }, safeT: 0, attackT: 0, attackAnim: 0,
  stats: null, sc: null, setup: null, rig: null, ch: null, scooter: null,
  throttle: 0, flipArmed: { f: false, b: false }, ignoreJump: false,
};
const KEYS = {}; const KEYS_PREV = {};
const INQ = [];
function rawInput() {
  const g = GAMEPAD.state;
  return {
    f: !!(KEYS.KeyW || KEYS.ArrowUp || g.f), b: !!(KEYS.KeyS || KEYS.ArrowDown || g.b),
    l: !!(KEYS.KeyA || KEYS.ArrowLeft || g.l), r: !!(KEYS.KeyD || KEYS.ArrowRight || g.r),
    jump: !!(KEYS.Space || g.jump), boost: !!(KEYS.ShiftLeft || KEYS.ShiftRight || g.boost),
    J: !!(KEYS.KeyJ || g.J), K: !!(KEYS.KeyK || g.K), L: !!(KEYS.KeyL || g.L), I: !!(KEYS.KeyI || g.I),
    Q: !!(KEYS.KeyQ || g.Q), ax: g.ax || 0, flip: !!g.flip, up: !!g.up,
  };
}
let INP = rawInput(), INP_PREV = INP;
function sampleInput(now) {
  INQ.push({ t: now, s: rawInput() });
  const delay = P.drunk * 0.09;
  while (INQ.length > 2 && INQ[1].t <= now - delay) INQ.shift();
  INP_PREV = INP; INP = INQ[0].s;
}
const pressed = k => INP[k] && !INP_PREV[k];
const released = k => !INP[k] && INP_PREV[k];

/* ---------- stats ---------- */
function computeStats(sc, setup) {
  const s = { top: sc.top, acc: sc.acc, turn: sc.turn, pop: sc.pop, trick: sc.trick, spin: 6.2, land: 15, brake: 8, stab: 0 };
  const elec = sc.type !== 'stunt';
  for (const [slot, id] of Object.entries(setup.parts || {})) {
    const def = PARTS[slot]; if (!def) continue;
    if (def.only === 'stunt' && elec) continue; if (def.only === 'electric' && !elec) continue;
    const part = def.list.find(p => p.id === id); if (!part) continue;
    for (const [k, v] of Object.entries(part.fx)) s[k] = (s[k] || 0) + v;
  }
  if (!elec) s.top *= 1.15;
  s.spin *= (elec ? 0.85 : 1) * (0.85 + s.trick * 0.15);
  if (elec) s.land += 2;
  return s;
}

/* ---------- rig (scooter + rider) ---------- */
function buildPlayerRig() {
  const prof = PROFILE;
  const sc = SCOOTERS.find(s => s.id === prof.scooter) || SCOOTERS[0];
  if (!prof.setups[sc.id]) prof.setups[sc.id] = defaultSetup(sc);
  const setup = prof.setups[sc.id];
  if (P.rig) { SCENE.remove(P.rig.root); }
  const root = new THREE.Group();
  const tilt = new THREE.Group(); root.add(tilt);
  const flipG = new THREE.Group(); flipG.position.y = 0.9; tilt.add(flipG);
  const flipIn = new THREE.Group(); flipIn.position.y = -0.9; flipG.add(flipIn);
  const scooter = buildScooter(sc, setup);
  flipIn.add(scooter.root);
  const ch = buildCharacter(prof.look);
  const riderRoot = new THREE.Group(); riderRoot.position.set(0, scooter.deckTop, scooter.deckZ); flipIn.add(riderRoot);
  riderRoot.add(ch.root);
  // weapon prop in right hand
  const wpn = new THREE.Group(); ch.arms[1].el.add(wpn); wpn.position.y = -ch.D.loA - 0.05;
  const cape = mesh(new THREE.PlaneGeometry(.5, .95), new THREE.MeshStandardMaterial({ color: '#c8102e', side: THREE.DoubleSide, roughness: .7 }), false); cape.position.set(0, .12, -.17); cape.rotation.x = .35; ch.spine.add(cape); cape.visible = false;
  SCENE.add(root);
  P.rig = { root, tilt, flipG, riderRoot, wpn, cape };
  P.ch = ch; P.scooter = scooter; P.sc = sc; P.setup = setup;
  P.stats = computeStats(sc, setup);
  setWeaponProp();
  if (P.onFoot) { P.scooter.root.visible = false; if (PARK.mesh) refreshParked(PARK.x, PARK.z, PARK.yaw); }
  $('#rideName').textContent = sc.brand + ' ' + sc.name;
  const cc = typeof currentChar === 'function' ? currentChar() : null; const pn = document.getElementById('pname'); if (pn) pn.textContent = cc ? cc.nick + ' · ' + cc.name : '';
}
function setWeaponProp() {
  const w = P.rig.wpn; while (w.children.length) w.remove(w.children[0]);
  const id = PROFILE.weapon;
  if (id === 'knife') { const h = mesh(new THREE.CylinderGeometry(.016, .016, .1, 6), mat('#111', .5)); h.position.y = -.02; w.add(h); const b = mesh(new THREE.BoxGeometry(.012, .2, .035), mat('#d8dde3', .15, 1)); b.position.y = -.17; w.add(b); }
  if (id === 'pistol') { const b = mesh(new THREE.BoxGeometry(.035, .06, .2), mat('#1e2024', .35, .6)); b.position.set(0, .01, .07); w.add(b); const g2 = mesh(new THREE.BoxGeometry(.032, .1, .045), mat('#111', .5)); g2.position.set(0, -.04, -.01); g2.rotation.x = .25; w.add(g2); }
  if (id === 'bat') { const b = mesh(new THREE.CylinderGeometry(.035, .018, .8, 10), mat('#c9a06a', .6)); b.position.y = -.3; w.add(b); }
  if (id === 'hockey') { const b = mesh(new THREE.CylinderGeometry(.016, .016, 1.1, 8), mat('#111', .4)); b.position.y = -.45; w.add(b); const bl = mesh(new THREE.BoxGeometry(.04, .07, .28), mat('#111', .4)); bl.position.set(0, -1.0, .12); w.add(bl); }
  if (id === 'paint') { const b = mesh(new THREE.BoxGeometry(.06, .1, .45), mat('#2b4a2b', .5, .3)); b.position.set(0, -.02, .15); w.add(b); const h = mesh(new THREE.SphereGeometry(.07, 10, 8), mat('#ff2bd6', .3)); h.position.set(0, .07, .05); w.add(h); }
  if (id === 'water') { const b = mesh(new THREE.BoxGeometry(.06, .09, .3), mat('#ff8a1f', .4)); b.position.set(0, -.02, .1); w.add(b); const t = mesh(new THREE.CylinderGeometry(.05, .05, .15, 10), mat('#3ee6ff', .3)); t.position.set(0, .07, .05); w.add(t); }
  if (id === 'taser') { const b = mesh(new THREE.BoxGeometry(.05, .1, .16), mat('#f6c600', .5)); b.position.set(0, -.03, .06); w.add(b); }
  if (id === 'pillow') { const b = mesh(new THREE.BoxGeometry(.4, .12, .28), mat('#f2efe8', .9)); b.position.set(0, -.2, .05); w.add(b); }
  w.traverse(o => { if (o.isMesh) o.castShadow = true; });
}

/* ---------- helpers ---------- */
function slope1(f0, fp, fm, e) { const sa = Math.abs(fp - f0) > .1, sb = Math.abs(f0 - fm) > .1; if (sa && sb) return 0; if (sa) return (f0 - fm) / e; if (sb) return (fp - f0) / e; return (fp - fm) / (2 * e); }
function gradAt(x, z) {
  const e = 0.025, h0 = groundAt(x, z);
  const gx = slope1(h0, groundAt(x + e, z), groundAt(x - e, z), e);
  const gz = slope1(h0, groundAt(x, z + e), groundAt(x, z - e), e);
  return [clamp(gx, -3.2, 3.2), clamp(gz, -3.2, 3.2)];
}
function dirOf(yaw) { return [Math.sin(yaw), Math.cos(yaw)]; }
function toast(text, cls = '') {
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.textContent = text;
  const box = $('#toasts'); box.appendChild(el); while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => el.remove(), 1700);
}

/* ---------- combo ---------- */
function addTrick(name, pts) {
  questEvent('trick', 1, name);
  const n = P.comboRepeat[name] = (P.comboRepeat[name] || 0) + 1;
  const val = Math.round(pts * Math.pow(0.75, n - 1));
  P.combo.push({ name, pts: val });
  if (P.combo.length > 1) AUDIO.blip(500 + P.combo.length * 60, .06, 'triangle', .06);
}
function comboValue() { const s = P.combo.reduce((a, t) => a + t.pts, 0); return [s, Math.max(1, P.combo.length)]; }
function bankCombo() {
  if (!P.combo.length) return;
  const [s, m] = comboValue(), tot = s * m;
  P.score += tot; PROFILE.total = P.score; questEvent('combo', tot);
  if (tot > P.best) { P.best = tot; PROFILE.best = tot; if (tot > 2000) toast('NOVÝ REKORD!', 'good'); }
  toast('+' + fmt(tot), 'good'); AUDIO.ding(Math.min(4, m));
  P.happyT = 1.8;
  if (tot > 2500 && Math.random() < .7) { const fem = PROFILE.look.body === 'f' || PROFILE.look.body === 'of'; if (speak(pick(['Jóó!', 'To bylo čistý!', 'Takhle se to dělá!', 'Ano! Ano!', 'Dneska mi to jede!']), fem ? 'f' : 'm', { rate: 1.15 })) P.ch.face.talk = .9; }
  if (tot > 800) { let best = null, bd = 16; for (const p of W.peds) { if (p.state !== 'walk') continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd) { bd = d; best = p; } } if (best) say(best, pick(PED_SAY_TRICK)); }
  P.combo = []; P.comboRepeat = {}; saveProfile();
}
function loseCombo() { P.combo = []; P.comboRepeat = {}; }

/* ---------- state transitions ---------- */
function toAir(vx, vy, vz, vert) {
  P.state = 'air'; P.vx = vx; P.vy = vy; P.vz = vz;
  P.air = { t: 0, spin: 0, flip: 0, vert: !!vert, auto: 0, launchY: P.y, maxY: P.y, startX: P.x, startZ: P.z, regrabT: 0 };
  P.flipArmed = { f: false, b: false };
  P.trick = null; P.hold = null;
  if (P.manual) endManual(false);
}
function doBail(reason) {
  if (P.state === 'bail') return;
  if (SETTINGS.immortal && /Náraz|Srazil|Srážka|Tvrdý|zdi/.test(reason || '')) {
    if (!P.immT || performance.now() - P.immT > 2500) { toast('Nesmrtelný!', 'good'); P.immT = performance.now(); }
    P.V *= -.25; AUDIO.thud(.5); CAMSHAKE.t = .25; if (P.state === 'grind') exitGrind(0, 2, 0); return;
  }
  const hadCombo = P.combo.length > 0;
  const wasAir = P.state === 'air' || P.state === 'grind';
  loseCombo();
  const d = dirOf(P.yaw);
  const gsp = P.grind ? P.grind.speed * P.grind.dir : 0;
  P.bail = { t: 0, vx: wasAir ? (P.grind ? d[0] * Math.abs(gsp) : P.vx) : d[0] * P.V, vz: wasAir ? (P.grind ? d[1] * Math.abs(gsp) : P.vz) : d[1] * P.V, vy: wasAir ? Math.max(P.vy, 0) : 1.5, fall: Math.random() < .5 ? 1 : -1, spin: (Math.random() - .5) * 6 };
  P.state = 'bail'; P.trick = null; P.hold = null; P.grind = null; P.manual = null; P.air = null;
  toast(hadCombo ? 'BAIL! Kombo ztraceno' : 'BAIL!', 'bail');
  dustPuff(P.x, P.y, P.z, 24, 1.6); P.painT = 2.2;
  if (reason) setTimeout(() => toast(reason, 'info'), 250);
  AUDIO.thud(.8); AUDIO.blip(220, .3, 'sawtooth', .05, -150);
  P.V = 0; P.vy = 0;
  CAMSHAKE.t = .35;
}
function resetAfterBail() {
  P.state = 'ground'; P.bail = null; P.V = 0; P.vx = P.vy = P.vz = 0;
  if (inWater(P.x, P.z)) { P.x = P.lastSafe.x; P.z = P.lastSafe.z; P.yaw = P.lastSafe.yaw; }
  // unstick from solids
  let c = collide(P.x, P.z, .4, P.y + .3), n = 0;
  while (c && n++ < 20) { P.x += c.nx * (c.depth + .05); P.z += c.nz * (c.depth + .05); c = collide(P.x, P.z, .4, P.y + .3); }
  P.y = groundAt(P.x, P.z);
  P.visYaw = P.yaw;
}
function respawn(to) {
  const s = to || P.lastSafe;
  P.x = s.x; P.z = s.z; P.yaw = s.yaw || 0; P.y = to && to.y !== undefined ? to.y : groundAt(P.x, P.z);
  P.state = 'ground'; P.V = 0; P.vx = P.vy = P.vz = 0; P.grind = P.manual = P.bail = P.trick = P.hold = null; P.visYaw = P.yaw;
  loseCombo();
}

/* ---------- MAIN UPDATE ---------- */
function updatePlayer(dt, now) {
  if (P.state === 'frozen') { animateRider(dt); return; }
  sampleInput(now);
  const steps = 3, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    if (P.state === 'ground') groundStep(h, i === 0);
    else if (P.state === 'air') airStep(h, i === 0);
    else if (P.state === 'grind') grindStep(h, i === 0);
    else if (P.state === 'bail') bailStep(h);
    else if (P.state === 'fly') flyStep(h);
  }
  // peds & cars collisions
  if (P.state === 'ground' || P.state === 'air' || P.state === 'grind' || P.state === 'fly') checkActors();
  // attack
  P.attackT -= dt; P.attackAnim = Math.max(0, P.attackAnim - dt);
  if (KEYS.KeyF && P.attackT <= 0 && P.state !== 'bail') attack();
  // safe point
  P.safeT -= dt;
  if (P.state === 'ground' && P.safeT <= 0 && !inWater(P.x, P.z) && Math.abs(P.y - baseAt(P.x, P.z)) < .05) { P.lastSafe = { x: P.x, z: P.z, yaw: P.yaw }; P.safeT = .5; }
  animateRider(dt);
}

/* ---------- GROUND ---------- */
function groundStep(dt, first) {
  const st = P.stats, elec = P.scooter.elec;
  const t = performance.now() / 1000;
  let steer = (INP.r ? 1 : 0) - (INP.l ? 1 : 0) + (INP.ax || 0);
  if (P.drunk > 0.05) steer += (Math.sin(t * 1.3) * .45 + Math.sin(t * 2.9 + 1) * .3 + Math.sin(t * .7 + 2) * .4) * Math.min(P.drunk, 3) * .28;
  P.steerS = lerp(P.steerS, clamp(steer, -1.6, 1.6), 1 - Math.exp(-(IS_TOUCH ? 9 : 12) * dt));
  const sp = Math.abs(P.V);
  const rate = sp < 1 ? 2.2 : st.turn * 1.15 * clamp(1.2 - sp / 32, .42, 1.1);
  const inManual = !!P.manual;
  P.yaw -= P.steerS * rate * dt * (P.V >= -0.2 ? 1 : -1) * (inManual ? .6 : 1);
  const [hx, hz] = dirOf(P.yaw);
  const [gx, gz] = gradAt(P.x, P.z);
  const sl = gx * hx + gz * hz, ci = 1 / Math.sqrt(1 + sl * sl), si = sl * ci;
  // crouch / jump charge
  if (INP.jump && !P.ignoreJump) { P.crouch = Math.min(1, P.crouch + dt * 4); P.charge = Math.min(1, P.charge + dt * 2.2); }
  else P.crouch = Math.max(0, P.crouch - dt * 6);
  // thrust
  const boost = INP.boost;
  const top = st.top * (elec ? (boost ? 1 : .5) : 1) * (P.drunk > 1.5 ? .92 : 1);
  P.turbo = boost && elec && INP.f;
  if (P.turbo && Math.random() < dt * 40) { const [bx, bz] = dirOf(P.yaw); emit(PFX.add, P.x - bx * .9, P.y + .3, P.z - bz * .9, -bx * 3 + (Math.random() - .5), .3, -bz * 3 + (Math.random() - .5), .3, .3, Math.random() < .5 ? '#3ee6ff' : '#9ef', 0, -.4); }
  P.throttle = 0; P.kicking = false;
  if (INP.f && !inManual) {
    if (elec) { const k = P.V < top ? st.acc * (boost ? 1.3 : .6) * (1 - Math.pow(Math.max(0, P.V) / top, 2)) : 0; P.V += k * dt; P.throttle = 1; }
    else {
      P.kicking = true; const per = boost ? .4 : .5;
      P.kick = (P.kick + dt / per) % 1;
      if (P.kick < .42 && P.V < top) P.V += st.acc * (boost ? 1.25 : 1) * 2.9 * (1 - Math.max(0, P.V) / top) * dt;
    }
  } else P.kick = Math.min(1, P.kick + dt * 2) % 1.0001;
  if (INP.b) { if (P.V > .3) P.V -= st.brake * dt; else P.V = Math.max(P.V - 2.5 * dt, -2.5); }
  // slope gravity + friction
  P.V += -GRAV * si * dt;
  P.V -= Math.sign(P.V) * (.14 + .0032 * P.V * P.V) * dt;
  if (Math.abs(P.V) < .03 && !INP.f && !INP.b && Math.abs(sl) < .05) P.V = 0;
  // manual
  if (INP.Q && !P.manual && Math.abs(P.V) > 1.5) startManual();
  if (P.manual) { manualStep(dt); if (P.state !== 'ground') return; }
  // auto revert when rolling backwards on flat
  if (P.V < -1.2 && Math.abs(sl) < .1 && !INP.b) { P.yaw += Math.PI; P.V = -P.V; if (P.combo.length) addTrick('Revert', 150); }
  // move
  const d = P.V * ci * dt;
  let nx = P.x + hx * d, nz = P.z + hz * d;
  let nh = groundAt(nx, nz);
  if (nh - P.y > 0.36) { // wall (side of ramp, ledge)
    if (Math.abs(P.V) > 6) { doBail('Náraz do překážky'); return; }
    P.V = -P.V * .25; return;
  }
  const c = collide(nx, nz, .34, P.y + .2);
  if (c) {
    const vn = -(hx * c.nx + hz * c.nz) * P.V;
    if (vn > 6.5) { P.x = nx + c.nx * c.depth; P.z = nz + c.nz * c.depth; doBail('Náraz!'); return; }
    nx += c.nx * c.depth; nz += c.nz * c.depth; P.V *= .55; if (vn > 1.5) AUDIO.thud(.3);
    nh = groundAt(nx, nz);
  }
  // launch?
  const yb = P.y + P.vyG * dt;
  if ((P.vyG > .9 && (nh - P.y) < P.vyG * dt * .5) || nh < P.y - .32) {
    const vert = sl > 1.35 && P.V > 0;
    P.x = nx; P.z = nz;
    if (vert) toAir(-hx * .35, P.V * si, -hz * .35, true);
    else toAir(hx * P.V * ci, Math.max(0, P.vyG), hz * P.V * ci, false);
    P.y = Math.max(yb, nh);
    return;
  }
  P.x = nx; P.z = nz; P.y = nh;
  const [gx2, gz2] = gradAt(nx, nz); const sl2 = gx2 * hx + gz2 * hz;
  P.vyG = P.V * sl2 / Math.sqrt(1 + sl2 * sl2);
  P.slope = sl2; P.lat = gx2 * hz - gz2 * hx;
  if (inWater(P.x, P.z)) { splash(); return; }
  // jump (ollie / bunny hop)
  if (released('jump') && !P.ignoreJump) {
    const pop = st.pop * (P.charge > .85 ? 2.05 : .75 + .6 * P.charge) * (P.drunk > 2 ? .85 : 1);
    if (P.charge > .85) { toast('SUPER HOP!', 'good'); dustPuff(P.x, P.y, P.z, 16, 1.4); }
    const vertJ = sl2 > 1.35 && P.V > 0;
    if (vertJ) toAir(-hx * .35, P.V * Math.abs(P.vyG) / Math.max(.01, Math.abs(P.V)) + pop * .4, -hz * .35, true);
    else toAir(hx * P.V * ci, pop + Math.max(0, P.vyG) * .85, hz * P.V * ci, false);
    P.charge = 0; AUDIO.whoosh(); AUDIO.blip(160, .06, 'square', .05);
    if (P.manual) endManual(false);
  }
  if (!INP.jump) { P.charge = 0; P.ignoreJump = false; }
  // grind from ground (hop onto rail) handled in air; allow pressing I near low rails while rolling
  if (pressed('I')) { const g = findRail(true); if (g) startGrind(g); }
}
function startManual() {
  P.manual = { bal: (Math.random() - .5) * .1, v: 0, t: 0, nose: INP.f };
  if (!P.combo.length) P.comboRepeat = {};
}
function manualStep(dt) {
  const m = P.manual, st = P.stats;
  m.t += dt;
  const noise = (Math.sin(m.t * 3.1) * .5 + Math.sin(m.t * 7.3) * .3) * (.45 + P.drunk * .9);
  m.v += (m.bal * 2.0 + noise * .6) * dt * (1 - st.stab * .5);
  m.v += ((INP.f ? 1 : 0) - (INP.b ? 1 : 0)) * -3.6 * dt;
  m.v *= .985; m.bal += m.v * dt;
  if (Math.abs(m.bal) > 1) { doBail('Manual přetočen'); return; }
  if (!INP.Q) endManual(true);
}
function endManual(bank) {
  const m = P.manual; if (!m) return; P.manual = null;
  if (m.t > .25) addTrick(m.nose ? 'Nose Manual' : 'Manual', Math.round(100 + m.t * 140));
  if (bank) bankCombo();
}
function splash() {
  splashFx(P.x, P.y, P.z, 50);
  toast('ŠPLOUCH!', 'bail'); loseCombo(); AUDIO.thud(.5); AUDIO.blip(300, .4, 'sine', .1, -250);
  P.state = 'bail'; P.bail = { t: 0, vx: 0, vz: 0, vy: 0, fall: 1, spin: 0, water: true }; P.V = 0;
}

/* ---------- AIR ---------- */
function airStep(dt, first) {
  const st = P.stats, A = P.air;
  A.t += dt; A.regrabT -= dt;
  P.vy -= GRAV * dt;
  const ox = P.x, oz = P.z;
  P.x += P.vx * dt; P.y += P.vy * dt; P.z += P.vz * dt;
  A.maxY = Math.max(A.maxY, P.y);
  // spin
  let steer = (INP.r ? 1 : 0) - (INP.l ? 1 : 0) + (INP.ax || 0);
  const trickDir = INP.J || INP.K || INP.L;
  if (!trickDir || !P.trick) { const dy = -steer * st.spin * 1.3 * dt; P.yaw += dy; A.spin += dy; }
  if (!A.vert && steer) { const a = -steer * .7 * dt, c = Math.cos(a), s2 = Math.sin(a), vx = P.vx; P.vx = vx * c + P.vz * s2; P.vz = -vx * s2 + P.vz * c; }
  if (A.vert) { const need = Math.PI - A.auto; if (need > 0) { const step = Math.min(need, dt * Math.PI / Math.max(.35, P.vy > 0 ? (P.vy / GRAV) * 2 : .35)); P.yaw += step; A.auto += step; } }
  // flips (only keys pressed after takeoff)
  const FK = IS_TOUCH ? 'up' : 'f';
  if (pressed(FK)) P.flipArmed.f = true; if (pressed('b')) P.flipArmed.b = true;
  if (!INP[FK]) P.flipArmed.f = false; if (!INP.b) P.flipArmed.b = false;
  if (!trickDir) { const fl = (P.flipArmed.f ? 1 : 0) - (P.flipArmed.b || INP.flip ? 1 : 0); A.flip += fl * 11 * dt * (0.8 + st.trick * .2); }
  if (!P.flipArmed.f && !P.flipArmed.b && !INP.flip) { // auto-finish the flip to the nearest full rotation
    const target = Math.abs(A.flip) < 1.2 ? 0 : Math.round(A.flip / TAU + (A.flipDir || 0) * .35) * TAU;
    const d = target - A.flip, stp = 11 * dt;
    A.flip += Math.abs(d) < stp ? d : Math.sign(d) * stp;
  } else A.flipDir = (P.flipArmed.f ? 1 : 0) - (P.flipArmed.b || INP.flip ? 1 : 0);
  // tricks
  if (first) handleTrickInput(dt);
  if (P.trick) { P.trick.t += dt * st.trick; if (P.trick.t >= P.trick.dur) { addTrick(P.trick.name, P.trick.pts); P.trick = null; AUDIO.blip(700, .05, 'triangle', .05); } }
  if (P.hold) { if (INP.L) { P.hold.t += dt; P.hold.amt = Math.min(1, P.hold.amt + dt * 6); } else { P.hold.amt -= dt * 7; if (P.hold.amt <= 0) { addTrick(P.hold.name, Math.round(P.hold.pts + P.hold.rate * P.hold.t)); P.hold = null; } } }
  // walls
  const c = collide(P.x, P.z, .34, P.y + .2);
  if (c) {
    const vn = -(P.vx * c.nx + P.vz * c.nz);
    P.x += c.nx * c.depth; P.z += c.nz * c.depth;
    if (vn > 0) { P.vx += c.nx * vn * 1.3; P.vz += c.nz * vn * 1.3; }
    if (vn > 9) { doBail('Náraz ve vzduchu'); return; }
  }
  // grind
  if ((INP.I || IS_TOUCH) && A.regrabT <= 0) { const g = findRail(false); if (g) { startGrind(g); return; } }
  // landing
  const gh = groundAt(P.x, P.z);
  if (P.y <= gh) {
    if (gh - P.y > .55 && P.vy > -8 && A.t > .05) { // hit a ramp side
      P.x = ox; P.z = oz; P.vx *= -.3; P.vz *= -.3;
      if (gh - groundAt(ox, oz) > .5) { P.y = Math.max(P.y, groundAt(ox, oz)); }
      return;
    }
    P.y = gh; land(); return;
  }
  if (P.y < -5) respawn();
}
function handleTrickInput() {
  const st = P.stats;
  const dirW = IS_TOUCH ? INP.up : INP.f, dirS = INP.b, dirAD = INP.l || INP.r;
  if (!P.trick) {
    let id = null;
    if (pressed('J')) id = dirW ? 'doublewhip' : dirS ? 'heelwhip' : dirAD ? 'fingerwhip' : 'tailwhip';
    else if (pressed('K')) id = dirW ? 'doublebar' : dirS ? 'briflip' : dirAD ? 'scootflip' : 'barspin';
    if (id) { const T = TRICKS[id]; P.trick = { id, name: T.name, pts: T.pts, dur: T.dur, t: 0 }; AUDIO.whoosh(); }
  }
  if (pressed('L') && !P.hold) {
    const id = dirW ? 'superman' : dirS ? 'cancan' : dirAD ? 'nothing' : 'nohander';
    const T = TRICKS[id]; P.hold = { id, name: T.name, pts: T.pts, rate: T.rate, t: 0, amt: 0 };
  }
}
function land() {
  if (P.onFoot) { P.state = 'ground'; P.air = null; P.vyF = 0; P.fAir = false; return; }
  const A = P.air, st = P.stats;
  const [gx, gz] = gradAt(P.x, P.z);
  const vh = Math.hypot(P.vx, P.vz);
  let d = 0, target = P.yaw;
  const gm = Math.hypot(gx, gz);
  if (vh > 2.2) { target = Math.atan2(P.vx, P.vz); d = angDiff(target, P.yaw); }
  else if (gm > .25) { target = Math.atan2(-gx, -gz); d = angDiff(target, P.yaw); }
  let fakie = false;
  const ad = Math.abs(d);
  let bail = null;
  if (ad > 1.3 && ad < Math.PI - 1.3) bail = 'Špatná rotace';
  const fm = ((A.flip % TAU) + TAU) % TAU; if (fm > .85 && fm < TAU - .85) bail = 'Nedotočený flip';
  if (P.trick && P.trick.t / P.trick.dur < .82) bail = 'Nedokončený ' + P.trick.name;
  if (P.hold && P.hold.amt > .45) bail = 'Ruce/nohy mimo koloběžku';
  // impact
  if (!bail && ad >= Math.PI - 1.3) { fakie = true; P.yaw += Math.PI; d = angDiff(target, P.yaw); }
  if (!bail) { P.yaw = P.yaw + d * (vh > 2.2 ? 1 : .6); }
  const [hx, hz] = dirOf(P.yaw);
  const sl = gx * hx + gz * hz, nrm = Math.sqrt(1 + sl * sl);
  const along = P.vx * hx + P.vz * hz;
  const V = (along + P.vy * sl) / nrm, vn = (P.vy - along * sl) / nrm;
  if (!bail && vn < -st.land && !SETTINGS.immortal) bail = 'Tvrdý dopad (' + Math.round(-vn * 3.6) + ' km/h)';
  if (bail) { P.vx = P.vx; doBail(bail); return; }
  P.state = 'ground'; P.V = Math.max(V, .5) * .97; P.vyG = 0; P.air = null;
  AUDIO.thud(Math.min(.8, .2 - vn * .03)); if (IS_TOUCH && navigator.vibrate) try { navigator.vibrate(Math.min(40, 8 - vn * 2)); } catch (e) { }
  dustPuff(P.x, P.y, P.z, 10 + Math.min(20, Math.round(-vn * 1.5)), clamp(-vn / 7, .6, 2.2));
  // score air
  const n180 = Math.round(Math.abs(A.spin) / Math.PI);
  if (n180 >= 1) { const deg = n180 * 180; addTrick(deg + '°', [0, 200, 500, 900, 1400, 2000, 2800, 3600][Math.min(n180, 7)]); }
  const nf = Math.round(Math.abs(A.flip) / TAU);
  if (nf >= 1) addTrick((nf > 1 ? (nf === 2 ? 'Double ' : 'Triple ') : '') + (A.flip > 0 ? 'Frontflip' : 'Backflip'), nf * (A.flip > 0 ? 1800 : 1500) * (nf > 1 ? 1.4 : 1));
  if (P.trick) { addTrick(P.trick.name, P.trick.pts); P.trick = null; }
  const height = A.maxY - Math.max(A.launchY, P.y);
  if (A.t > 1.1 || height > 3) addTrick(height > 6 ? 'MEGA AIR' : 'Big Air', Math.round(150 + height * 120 + A.t * 200));
  if (fakie) addTrick('Fakie', 150);
  if (A.vert && P.combo.length && !P.combo.some(t => t.name === 'Vert Air')) addTrick('Vert Air', Math.round(200 + height * 100));
  if (W.megaGap && Math.abs(A.startX - W.megaGap.kick[0]) < 4 && Math.abs(A.startZ - W.megaGap.kick[1]) < 3 && P.z > W.megaGap.land[1] && P.z < W.megaGap.land[2]) addTrick('MEGA GAP', 5000);
  if (INP.Q && P.combo.length) { startManual(); }
  else bankCombo();
}

/* ---------- GRIND ---------- */
function findRail(fromGround) {
  const cell = gridGet(W.railGrid, P.x, P.z, RCS); if (!cell) return null;
  let best = null, bd = 1e9;
  const vh = P.state === 'ground' ? [Math.sin(P.yaw) * P.V, Math.cos(P.yaw) * P.V] : [P.vx, P.vz];
  const vl = Math.hypot(vh[0], vh[1]);
  for (const r of cell) {
    const dx = r.bx - r.ax, dz = r.bz - r.az, hl2 = r.hl * r.hl; if (hl2 < .01) continue;
    let t = ((P.x - r.ax) * dx + (P.z - r.az) * dz) / hl2; if (t < .01 || t > .99) continue;
    const px = r.ax + dx * t, pz = r.az + dz * t, ry = r.ay + (r.by - r.ay) * t;
    const dist = Math.hypot(P.x - px, P.z - pz);
    if (dist > .8) continue;
    if (P.y < ry - .45 || P.y > ry + (fromGround ? .7 : 1.1)) continue;
    if (fromGround && ry - P.y > .7) continue;
    if (P.grindLast === r && P.air && P.air.t < .35) continue;
    const ux = dx / r.hl, uz = dz / r.hl;
    let cosA = vl > .8 ? (vh[0] * ux + vh[1] * uz) / vl : (Math.sin(P.yaw) * ux + Math.cos(P.yaw) * uz);
    if (Math.abs(cosA) < .3) continue;
    const score = dist + Math.abs(P.y - ry) * .3;
    if (score < bd) { bd = score; best = { r, t, px, pz, ry, dir: cosA >= 0 ? 1 : -1, along: Math.abs(vl * cosA) }; }
  }
  return best;
}
function startGrind(g) {
  const r = g.r;
  const prefix = { coping: 'Coping ', handrail: 'Handrail ', bench: 'Bench ', ledge: 'Ledge ', rail: '' }[r.kind] || '';
  const style = INP.f ? 'Feeble' : INP.b ? 'Smith' : (INP.l || INP.r) ? 'Crooked' : '50-50';
  if (P.manual) endManual(false);
  if (P.air) { const A = P.air; const n180 = Math.round(Math.abs(A.spin) / Math.PI); if (n180 >= 1) addTrick(n180 * 180 + '°', [0, 200, 500, 900, 1400, 2000][Math.min(n180, 5)]); if (P.trick) { if (P.trick.t / P.trick.dur > .8) addTrick(P.trick.name, P.trick.pts); else { doBail('Trik nedokončen před grindem'); return; } } }
  P.trick = null; P.hold = null;
  P.state = 'grind';
  P.grind = { r, t: g.t, dir: g.dir, speed: Math.max(3.2, g.along), bal: (Math.random() - .5) * .12, v: 0, time: 0, name: prefix + style, style };
  P.x = g.px; P.z = g.pz; P.y = g.ry;
  P.yaw = Math.atan2((r.bx - r.ax) * g.dir, (r.bz - r.az) * g.dir) + (style === 'Crooked' ? .25 : 0);
  P.grindLast = r;
  AUDIO.blip(1200, .05, 'square', .06);
}
function grindStep(dt) {
  const G = P.grind, r = G.r, st = P.stats;
  G.time += dt;
  const sy = (r.by - r.ay) / r.len * G.dir;
  G.speed -= (.5 + GRAV * sy * .9) * dt;
  G.t += G.dir * G.speed / r.len * dt;
  const noise = (Math.sin(G.time * 2.7) * .6 + Math.sin(G.time * 6.1) * .3) * (.5 + P.drunk * 1.1);
  G.v += (G.bal * 2.4 + noise * .7) * dt * (1 - st.stab * .5);
  let steer = (INP.r ? 1 : 0) - (INP.l ? 1 : 0) + (INP.ax || 0);
  G.v += steer * 4 * dt; G.v *= .985; G.bal += G.v * dt;
  if (Math.abs(G.bal) > 1) { doBail('Spadl z grindu'); return; }
  const dx = r.bx - r.ax, dz = r.bz - r.az, dyy = r.by - r.ay;
  const ux = dx / r.len, uz = dz / r.len, uy = dyy / r.len;
  if (G.t <= 0 || G.t >= 1 || G.speed < .4) {
    exitGrind(ux * G.dir * G.speed, uy * G.dir * G.speed + 1.2, uz * G.dir * G.speed); return;
  }
  P.x = r.ax + dx * G.t; P.z = r.az + dz * G.t; P.y = r.ay + dyy * G.t;
  if (Math.random() < .7) sparks(P.x, P.y + .02, P.z, ux * G.dir, uz * G.dir, 1);
  const c = collide(P.x, P.z, .3, P.y + .2); if (c) { doBail('Grind do zdi'); return; }
  if (pressed('jump')) { exitGrind(ux * G.dir * G.speed, uy * G.dir * G.speed + st.pop * .85, uz * G.dir * G.speed); AUDIO.whoosh(); P.ignoreJump = true; return; }
}
function exitGrind(vx, vy, vz) {
  const G = P.grind; P.grind = null;
  addTrick(G.name, Math.round(100 + G.time * 160 + (G.r.kind === 'handrail' ? 200 : 0)));
  toAir(vx, vy, vz, false); P.air.regrabT = .2;
  P.y += .02;
}

/* ---------- BAIL ---------- */
function bailStep(dt) {
  const B = P.bail; B.t += dt;
  if (!B.water) {
    B.vx *= Math.pow(.25, dt); B.vz *= Math.pow(.25, dt);
    const nx = P.x + B.vx * dt, nz = P.z + B.vz * dt;
    if (!collide(nx, nz, .3, P.y + .2) && groundAt(nx, nz) - P.y < .4) { P.x = nx; P.z = nz; }
    const gh = groundAt(P.x, P.z); B.vy -= GRAV * dt; P.y = Math.max(gh, P.y + B.vy * dt); if (P.y <= gh) B.vy = 0;
  } else { P.y = lerp(P.y, groundAt(P.x, P.z) - .3, dt * 3); }
  if (B.t > 1.2) resetAfterBail();
}

/* ---------- ACTORS ---------- */
function checkActors() {
  const sp = P.state === 'ground' ? Math.abs(P.V) : Math.hypot(P.vx, P.vz);
  for (const p of W.peds) {
    if (p.state === 'down' || p.state === 'corpse') continue;
    const dx = p.x - P.x, dz = p.z - P.z;
    if (dx * dx + dz * dz < .5 && Math.abs(P.y - groundAt(p.x, p.z)) < 1.4) {
      if (sp > 3) { knockPed(p, Math.atan2(dx, dz), Math.min(2, sp / 6)); if (sp > 7.5) { doBail('Srážka s chodcem'); return; } else P.V *= .6; }
      else { p.x += dx * .3; p.z += dz * .3; }
    }
  }
  for (const c of W.cars) {
    const cx = c.g.position.x, cz = c.g.position.z;
    const dx = P.x - cx, dz = P.z - cz;
    const along = c.horiz ? dx * c.dir : dz * c.dir, lat = c.horiz ? dz : dx;
    if (Math.abs(along) < 2.4 && Math.abs(lat) < 1.15 && P.y < 1.7) {
      if (P.y > 1.25 && P.state === 'air') { P.vy = Math.max(P.vy, 4); continue; } // bounce off roof
      CAMSHAKE.t = .6; AUDIO.hit(); doBail('Srazilo tě auto!');
      if (P.state !== 'bail') { const k = Math.sign(lat || 1) * .9; if (c.horiz) P.z += k; else P.x += k; return; }
      P.bail.vx = (c.horiz ? c.dir * c.cur : 0) * 1.2 + Math.sign(lat || 1) * (c.horiz ? 0 : 3);
      P.bail.vz = (c.horiz ? 0 : c.dir * c.cur) * 1.2 + Math.sign(lat || 1) * (c.horiz ? 3 : 0);
      P.bail.vy = 6; return;
    }
  }
}

/* ---------- ATTACK ---------- */
const PROJ = [], SPLATS = [];
function attack() {
  const w = WEAPONS.find(x => x.id === PROFILE.weapon) || WEAPONS[0];
  P.attackAnim = .35; P.attackT = w.kind === 'flame' ? .05 : w.kind === 'gun' ? (w.id === 'smg' ? .075 : w.id === 'star' ? .3 : w.id === 'water' || w.id === 'confetti' ? .08 : w.id === 'fireball' ? .35 : .22) : w.kind === 'bolt' ? .5 : .45;
  const fwd = new THREE.Vector3(); CAMERA.getWorldDirection(fwd);
  if (P.onFoot) fwd.set(Math.sin(P.yaw), .03, Math.cos(P.yaw));
  if (w.kind === 'flame') {
    AUDIO.blip(110 + Math.random() * 40, .06, 'sawtooth', .05, -20);
    const ox = P.x + fwd.x * .9, oy = P.y + 1.2, oz = P.z + fwd.z * .9;
    for (let k = 0; k < 5; k++) { const sp = 7 + Math.random() * 5; emit(PFX.add, ox, oy, oz, fwd.x * sp + (Math.random() - .5) * 2, (Math.random() - .4) * 1.5, fwd.z * sp + (Math.random() - .5) * 2, .45 + Math.random() * .3, .5, Math.random() < .5 ? '#ff7a1a' : '#ffd23f', -.5, 1.2); }
    const hl0 = Math.hypot(fwd.x, fwd.z) || 1;
    for (const p of W.peds) { if (p.state === 'corpse') continue; const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); if (d > w.range || d < .1) continue; if ((dx * fwd.x + dz * fwd.z) / (d * hl0) < .8) continue; p.burnT = 5; if (p.state !== 'down' && !(p.flameU > performance.now())) { p.flameU = performance.now() + 1200; knockPed(p, Math.atan2(dx, dz), 1.4); } }
    return;
  }
  if (w.kind === 'gun') {
    const col = w.id === 'pistol' || w.id === 'smg' ? '#ffd27a' : w.id === 'star' ? '#dfe6ee' : w.id === 'water' ? '#7fd8ff' : w.id === 'fireball' ? '#ff7a1a' : pick(['#ff2bd6', '#f6c600', '#59e38f', '#19c3ff', '#ff6a00']);
    const m = new THREE.Mesh(geo('proj', () => new THREE.SphereGeometry(.05, 8, 6)), mat(col, .3, 0, { emissive: col, emissiveIntensity: .4 }));
    if (w.id === 'fireball') m.scale.setScalar(4);
    const o = new THREE.Vector3(P.x, P.y + 1.4, P.z).addScaledVector(fwd, .6);
    m.position.copy(o); SCENE.add(m);
    PROJ.push({ m, v: fwd.clone().multiplyScalar(w.id === 'water' ? 16 : w.id === 'fireball' ? 32 : w.id === 'pistol' || w.id === 'smg' ? 85 : w.id === 'star' ? 38 : 45).add(new THREE.Vector3(P.vx || Math.sin(P.yaw) * P.V, 0, P.vz || Math.cos(P.yaw) * P.V)), life: 2, col, water: w.id === 'water', fire: w.id === 'fireball', confetti: w.id === 'confetti', pistol: w.id === 'pistol' || w.id === 'smg', star: w.id === 'star' });
    if (w.id === 'star') m.scale.set(5, .4, 5);
    w.id === 'pistol' || w.id === 'smg' ? (AUDIO.thud(.35), AUDIO.blip(160, .08, 'square', .12, -100)) : w.id === 'star' ? AUDIO.whoosh() : w.id === 'water' ? AUDIO.blip(900, .04, 'sine', .03) : AUDIO.pew();
    return;
  }
  // melee / taser: pick ped in front
  const [hx, hz] = [fwd.x, fwd.z]; const hl = Math.hypot(hx, hz) || 1;
  let hit = null, bd = 1e9;
  for (const p of W.peds) {
    if (p.state === 'down' || p.state === 'corpse') continue;
    const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz);
    if (d > w.range || d < .01) continue;
    const cos = (dx * hx + dz * hz) / (d * hl);
    if (cos < (w.kind === 'taser' || w.kind === 'bolt' ? .8 : .35) && d > .9) continue;
    if (d < bd) { bd = d; hit = p; }
  }
  if (w.kind === 'bolt') {
    AUDIO.zap(); AUDIO.thud(.4); CAMSHAKE.t = .2;
    const tx = hit ? hit.x : P.x + hx / hl * 30, tz = hit ? hit.z : P.z + hz / hl * 30, ty = hit ? 1.1 : P.y + 1.3;
    const pts = []; for (let k = 0; k <= 10; k++) { const f = k / 10; pts.push(new THREE.Vector3(lerp(P.x, tx, f) + (k % 10 ? (Math.random() - .5) * .9 : 0), lerp(P.y + 1.4, ty, f) + (k % 10 ? (Math.random() - .5) * .9 : 0), lerp(P.z, tz, f) + (k % 10 ? (Math.random() - .5) * .9 : 0))); }
    const g = new THREE.BufferGeometry().setFromPoints(pts), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#cfe8ff' })); SCENE.add(l); setTimeout(() => { SCENE.remove(l); g.dispose(); }, 180);
    for (let k = 0; k < 14; k++) emit(PFX.add, tx, ty, tz, (Math.random() - .5) * 6, Math.random() * 5, (Math.random() - .5) * 6, .4, .12, '#bfe0ff', 8);
    if (hit) knockPed(hit, Math.atan2(hit.x - P.x, hit.z - P.z), w.force);
    return;
  }
  if (w.kind === 'taser') {
    AUDIO.zap();
    if (hit) { hit.state = 'shock'; hit.t = 0; say(hit, 'Ááááá!'); zapLine(hit); }
    return;
  }
  AUDIO.whoosh();
  if (hit) setTimeout(() => { if (hit.state !== 'down') { knockPed(hit, Math.atan2(hit.x - P.x, hit.z - P.z), w.force); AUDIO.hit(); } }, 120);
}
function zapLine(p) {
  const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(P.x, P.y + 1.3, P.z), new THREE.Vector3(p.x, 1.1, p.z)]);
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#9ef' })); SCENE.add(l); setTimeout(() => { SCENE.remove(l); g.dispose(); }, 250);
}
function knockPed(p, ang, force) {
  if (p.state === 'corpse') return;
  p.state = 'down'; p.t = 0; p.fallDir = ang; p.kv = 3 + force * 3; p.vy = force > 1.8 ? force * 2.4 : 0; p.hy = p.hy || 0;
  if (p.type === 'rich') for (let k = 0; k < 24; k++) emit(PFX.norm, p.x, 1.2, p.z, (Math.random() - .5) * 4, 2 + Math.random() * 3, (Math.random() - .5) * 4, 2.5, .14, '#3fae4a', 3);
  say(p, p.type === 'zombie' ? pick(SAY.zombie) : p.type === 'animal' ? ANIMALS[p.ch.animal].say : p.type === 'rich' ? 'Moje peníze!' : pick(PED_SAY_HIT));
}
const PED_SAY_TRICK = ['Ty vole, hustý!', 'To bylo dobrý!', 'Natočil jsem to!', 'Jak jsi to udělal?', 'Ještě jednou!', 'Bravo, mladej!', 'Nádhera!', 'To je borec!'];
function say(p, text) {
  if (p.bubble) p.bubble.remove();
  const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text; $('#bubbles').appendChild(b);
  p.bubble = b; p.sayT = 2.2;
  if (!p.mute && Math.hypot(p.x - P.x, p.z - P.z) < 26 && speak(text, p.female ? 'f' : 'm', { pitch: p.old ? .8 : p.female ? 1.15 : .95 })) { if (p.ch.face) p.ch.face.talk = 1.4; }
}
function updateProjectiles(dt) {
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const pr = PROJ[i]; pr.life -= dt; pr.v.y -= (pr.water ? 9 : pr.fire ? 0 : 3) * dt; pr.m.position.addScaledVector(pr.v, dt);
    if (pr.star) pr.m.rotation.y += dt * 30;
    if (pr.fire) for (let k = 0; k < 2; k++) emit(PFX.add, pr.m.position.x, pr.m.position.y, pr.m.position.z, (Math.random() - .5), (Math.random() - .5) + .5, (Math.random() - .5), .35, .35, Math.random() < .5 ? '#ff7a1a' : '#ffd23f', 0, -.5);
    if (pr.confetti && Math.random() < .5) emit(PFX.norm, pr.m.position.x, pr.m.position.y, pr.m.position.z, 0, 0, 0, .6, .06, pick(['#ff2bd6', '#ffd23f', '#3ee6ff']), 3);
    const p3 = pr.m.position; let done = pr.life <= 0;
    for (const p of W.peds) {
      if (p.state !== 'corpse' && Math.abs(p.x - p3.x) < (pr.fire ? .7 : .4) && Math.abs(p.z - p3.z) < (pr.fire ? .7 : .4) && p3.y < 1.9 && p3.y > .1) {
        if (pr.confetti) { p.party = 5; say(p, pick(['Párty!', 'Jůůů!', 'Tancujem!'])); for (let k = 0; k < 10; k++) emit(PFX.norm, p3.x, p3.y, p3.z, (Math.random() - .5) * 3, Math.random() * 3, (Math.random() - .5) * 3, 1.2, .07, pick(['#ff2bd6', '#ffd23f', '#3ee6ff', '#59e38f']), 4); }
        else if (pr.star) { knockPed(p, Math.atan2(pr.v.x, pr.v.z), 2); sparks(p3.x, p3.y, p3.z, 0, 0, 4); }
        else if (pr.pistol) { knockPed(p, Math.atan2(pr.v.x, pr.v.z), 1.6); sparks(p3.x, p3.y, p3.z, 0, 0, 6); }
        else if (pr.fire) { p.burnT = 5; knockPed(p, Math.atan2(pr.v.x, pr.v.z), 3); for (let k = 0; k < 20; k++) emit(PFX.add, p3.x, p3.y, p3.z, (Math.random() - .5) * 4, Math.random() * 4, (Math.random() - .5) * 4, .5, .4, '#ff8a2a', 2); }
        else if (pr.water) { p.state = 'flee'; p.t = 0; say(p, pick(['Hej!', 'Fuj, mokrý!', 'Nech toho!'])); }
        else { paintPed(p, pr.col); paintBurst(p3.x, p3.y, p3.z, pr.col); if (p.state !== 'down') knockPed(p, Math.atan2(pr.v.x, pr.v.z), .6); }
        done = true; break;
      }
    }
    if (!done && (p3.y < groundAt(p3.x, p3.z) || solidAt(p3.x, p3.z, p3.y))) {
      done = true;
      if (pr.pistol || pr.star) sparks(p3.x, p3.y, p3.z, 0, 0, 5);
      else if (!pr.water) { const s = new THREE.Mesh(geo('splat', () => new THREE.CircleGeometry(.25, 10)), mat(pr.col, .6)); s.rotation.x = -Math.PI / 2; s.position.set(p3.x, groundAt(p3.x, p3.z) + .01, p3.z); s.scale.setScalar(.6 + Math.random()); SCENE.add(s); SPLATS.push(s); if (SPLATS.length > 150) SCENE.remove(SPLATS.shift()); }
    }
    if (done) { SCENE.remove(pr.m); PROJ.splice(i, 1); }
  }
}
function paintPed(p, col) {
  const torso = p.ch.spine.children[0]; if (torso && torso.isMesh) { torso.material = torso.material.clone(); torso.material.color.lerp(new THREE.Color(col), .65); }
}

/* ---------- RIDER ANIMATION ---------- */
const CAMSHAKE = { t: 0 };
function animateRider(dt) {
  const R = P.rig, ch = P.ch, sc = P.scooter, G = sc.G, D = ch.D;
  const t = performance.now() / 1000;
  R.root.position.set(P.x, P.y, P.z);
  // yaw smoothing
  if (P.state === 'ground') P.visYaw += angDiff(P.visYaw, P.yaw) * Math.min(1, dt * 14); else P.visYaw = P.yaw;
  R.root.rotation.y = P.visYaw;
  // tilt from slope & lean
  let tp = 0, tr = 0;
  if (P.state === 'ground') { tp = -Math.atan(P.slope || 0); tr = Math.atan(P.lat || 0) * .7 + P.steerS * Math.min(1, Math.abs(P.V) / 7) * .22; }
  if (P.state === 'grind') { tr = P.grind.bal * .45; tp = -Math.atan2(P.grind.r.by - P.grind.r.ay, P.grind.r.hl) * P.grind.dir; }
  if (P.state === 'air') { tp = clamp(-P.vy * .025, -.25, .25); }
  let mp = 0;
  if (P.manual) { mp = .38 + P.manual.bal * .25; }
  P.pitchS = lerp(P.pitchS, tp - mp, 1 - Math.exp(-12 * dt));
  P.rollS = lerp(P.rollS, tr, 1 - Math.exp(-10 * dt));
  R.tilt.rotation.set(P.pitchS, 0, P.rollS);
  R.tilt.position.y = P.manual ? Math.abs(G.rz) * Math.sin(mp) : 0;
  // flips
  R.flipG.rotation.set(P.air ? P.air.flip : 0, 0, 0);
  // reset scooter pivots
  sc.whip.rotation.set(0, 0, 0); sc.frontP.rotation.set(0, 0, 0); sc.spin.rotation.set(0, 0, 0); sc.flip.rotation.set(0, 0, 0);
  // wheels
  const sp = P.state === 'ground' ? P.V : P.state === 'grind' ? 0 : 0;
  for (const w of sc.wheels) w.rotation.x += sp * dt / G.wr;
  // ---- pose ----
  const deckTop = sc.deckTop, barH = G.barY - deckTop, gripZ = (G.stemTopZ || G.stemZ) - sc.deckZ;
  const legLen = D.thigh + D.shin + D.ankle;
  let crouch = P.crouch * .7;
  if (P.state === 'air') crouch = .45; if (P.state === 'grind') crouch = .35; if (P.manual) crouch = .2;
  const elecK = sc.elec ? 1 : 0;
  const pose = {
    hipY: legLen * (.88 - crouch * .26), hipZ: -.08 - crouch * .06 - (P.manual ? .16 : 0), pitch: (.38 + crouch * .4) * (1 - elecK * .3) - (P.manual ? .25 : 0), roll: 0,
    hands: [[-(G.barW / 2 - .06), barH, gripZ], [(G.barW / 2 - .06), barH, gripZ]],
    feet: [[-.04, 0, .1], [.06, 0, -.18, 0]], head: .15, twist: 0,
  };
  if (sc.elec) { pose.feet = [[-.05, 0, .12], [.06, 0, -.16]]; }
  // kick animation (rear leg pushes on ground)
  if (P.state === 'ground' && P.kicking && !P.manual) {
    const k = P.kick;
    if (k < .5) { const u = k / .5; pose.feet[1] = [.16, -deckTop + .01, .1 - u * .55]; }
    else { const u = (k - .5) / .5; pose.feet[1] = [.14, -deckTop + .06 + Math.sin(u * Math.PI) * .18, -.45 + u * .4]; }
    pose.hipX = .03; pose.pitch += .08; pose.hipY -= .07;
  }
  // grind lean
  if (P.state === 'grind') { pose.hipX = P.grind.bal * .12; pose.roll = -P.grind.bal * .2; }
  // tricks
  if (P.trick && P.state === 'air') {
    const tr = P.trick, u = clamp(tr.t / tr.dur, 0, 1), e = u * u * (3 - 2 * u);
    const lift = Math.sin(u * Math.PI);
    const up = (k) => { pose.feet[0][1] += lift * k; pose.feet[1][1] += lift * k; pose.hipY = Math.max(pose.hipY - lift * k * .3, .3); };
    switch (tr.id) {
      case 'tailwhip': sc.whip.rotation.y = e * TAU; up(.3); break;
      case 'doublewhip': sc.whip.rotation.y = e * TAU * 2; up(.34); break;
      case 'heelwhip': sc.whip.rotation.y = -e * TAU; up(.3); pose.feet[1][2] -= lift * .3; break;
      case 'fingerwhip': sc.whip.rotation.y = e * TAU; up(.3); if (lift > .3) pose.hands[1] = null; pose.armFree = [null, [-1.2, .3, -.4]]; break;
      case 'barspin': sc.frontP.rotation.y = e * TAU; if (lift > .25) { pose.hands = [null, null]; pose.armFree = [[-.6, -.5, -.6], [-.6, .5, -.6]]; } break;
      case 'doublebar': sc.frontP.rotation.y = e * TAU * 2; if (lift > .15) { pose.hands = [null, null]; pose.armFree = [[-.7, -.6, -.5], [-.7, .6, -.5]]; } break;
      case 'briflip': sc.flip.rotation.x = e * TAU; up(.45); break;
      case 'scootflip': sc.spin.rotation.y = e * TAU; sc.flip.rotation.z = Math.sin(e * Math.PI) * .6; up(.5); if (lift > .2) { pose.hands = [null, null]; pose.armFree = [[-.9, -.8, -.3], [-.9, .8, -.3]]; } break;
    }
  }
  if (P.hold && P.state === 'air') {
    const a = clamp(P.hold.amt, 0, 1);
    if (P.hold.id === 'nohander' || P.hold.id === 'nothing') {
      if (a > .3) { pose.hands = [null, null]; pose.armFree = [[-.5 - a, -1.2 * a, -.3], [-.5 - a, 1.2 * a, -.3]]; }
    }
    if (P.hold.id === 'superman' || P.hold.id === 'nothing') {
      pose.feet[0] = [lerp(pose.feet[0][0], -.12, a), lerp(0, .55, a), lerp(pose.feet[0][2], -.9, a), -a * .8];
      pose.feet[1] = [lerp(pose.feet[1][0], .12, a), lerp(0, .6, a), lerp(pose.feet[1][2], -1.0, a), -a * .8];
      pose.hipZ = lerp(pose.hipZ, -.45, a); pose.hipY = lerp(pose.hipY, legLen * .55, a); pose.pitch = lerp(pose.pitch, 1.15, a);
    }
    if (P.hold.id === 'cancan') { pose.feet[0] = [lerp(-.04, -.55, a), lerp(0, .35, a), lerp(.1, .25, a)]; }
  }
  // attack swing
  if (P.attackAnim > 0) { const u = 1 - P.attackAnim / .35; pose.hands[1] = null; pose.armFree = pose.armFree || [null, null]; pose.armFree[1] = [-1.6 + Math.sin(u * Math.PI) * 1.6, .3, -.3]; pose.twist = -Math.sin(u * Math.PI) * .5; }
  else if (PROFILE.weapon !== 'fists' && P.state !== 'air' && (WEAPONS.find(w => w.id === PROFILE.weapon) || {}).kind === 'gun' && KEYS.KeyF) { pose.hands[1] = null; pose.armFree = [null, [-1.5, .15, -.1]]; }
  if (pose.armFree && pose.armFree[0] === null && pose.hands[0] === null) pose.armFree[0] = [.1, -.15, -.2];
  // drunk sway
  if (P.drunk > .2) { pose.roll += Math.sin(t * 1.7) * .05 * P.drunk; pose.head += Math.sin(t * 2.3) * .06 * P.drunk; }
  // idle look
  pose.headYaw = P.state === 'ground' ? P.steerS * .25 : 0;
  // bail
  R.riderRoot.rotation.set(0, 0, 0); R.riderRoot.position.set(0, deckTop, sc.deckZ); sc.root.rotation.set(0, 0, 0); sc.root.position.set(0, 0, 0);
  if (P.state === 'bail' && P.bail) {
    const u = clamp(P.bail.t / .45, 0, 1), f = P.bail.fall;
    R.riderRoot.rotation.set(-1.45 * u * (f > 0 ? 1 : -1), 0, .3 * u);
    R.riderRoot.position.set(.25 * u, deckTop * (1 - u) + .12 * u, sc.deckZ - .5 * u * f);
    sc.root.rotation.set(0, P.bail.spin * u * .3, 1.45 * u); sc.root.position.set(-.5 * u, 0, .3 * u);
    R.tilt.rotation.set(0, 0, 0); R.flipG.rotation.set(0, 0, 0);
    pose.hands = [null, null]; pose.armFree = [[-2.4 * u, -.6, -.2], [-2.2 * u, .7, -.4]];
    pose.feet = [[-.1, -.05, .2 + u * .2], [.12, .1 * u, -.1]]; pose.hipY = legLen * .8; pose.pitch = .3;
  }
  applyPose(ch, pose);
  // facial expression
  P.happyT = Math.max(0, (P.happyT || 0) - dt); P.painT = Math.max(0, (P.painT || 0) - dt);
  let ex = { smile: .18 };
  if (P.state === 'air') ex = { smile: 0, brow: -.3, browIn: .45, squint: .3, open: P.air && P.air.t > .8 ? .25 : 0 };
  if (P.state === 'grind' || P.manual) ex = { smile: -.15, brow: -.25, browIn: .6, squint: .45 };
  if (Math.abs(P.V) > 13 && P.state === 'ground') ex = { smile: .35, squint: .45, brow: -.1 };
  if (P.happyT > 0) ex = { smile: 1, open: .4, brow: .55 };
  if (P.state === 'bail' || P.painT > 0) ex = { smile: -.7, open: .75, brow: .7, browIn: .9, closed: .65 };
  if (P.drunk > 1.2) { ex.squint = Math.max(ex.squint || 0, .6); ex.smile = Math.max(ex.smile || 0, .45); }
  updateFace(ch, ex, dt, [-P.steerS * .35 + Math.sin(t * .4) * .08, P.state === 'air' ? -.15 : .05]);
  // glow & beam
  if (sc.beam) sc.beam.intensity = SKY.night * 2.2;
  if (sc.glow) sc.glow.material.opacity = .55 + SKY.night * .45;
}
