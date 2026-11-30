/* ================= ON FOOT, WEAPONS, GANGS, COPS, INTERIORS, QUESTS, NARRATOR ================= */

/* ---------- weapons ---------- */
WEAPONS.push(
  { id: 'smg', name: 'Samopal', kind: 'gun', range: 55, force: 1.2, desc: 'Rychlá palba. Vždy po ruce.' },
  { id: 'flame', name: 'Plamenomet', kind: 'flame', range: 9, force: 2.5, desc: 'Proud ohně, který zapálí všechny před tebou.' },
  { id: 'star', name: 'Vrhací hvězdice', kind: 'gun', range: 30, force: 2, desc: 'Ninja hvězdice, točí se a letí daleko.' },
);
const WORDER = ['fists', 'knife', 'pistol', 'smg', 'flame', 'star', 'bat', 'hockey', 'taser', 'paint', 'water', 'fireball', 'lightning', 'confetti', 'pillow'];
WEAPONS.sort((a, b) => WORDER.indexOf(a.id) - WORDER.indexOf(b.id));
const WSHORT = { fists: 'Pěsti', knife: 'Nůž', pistol: 'Pistole', smg: 'Samopal', flame: 'Plamenomet', star: 'Hvězdice', bat: 'Pálka', hockey: 'Hokejka', taser: 'Paralyzér', paint: 'Paintball', water: 'Vodovka', fireball: 'Ohnivá koule', lightning: 'Blesk', confetti: 'Konfety', pillow: 'Polštář' };
const _swp = setWeaponProp;
setWeaponProp = function () {
  _swp(); const w = P.rig.wpn, id = PROFILE.weapon;
  if (id === 'smg') { const b = mesh(new THREE.BoxGeometry(.045, .09, .3), mat('#1e2024', .35, .6)); b.position.set(0, .0, .1); w.add(b); const m = mesh(new THREE.BoxGeometry(.03, .12, .05), mat('#111', .5)); m.position.set(0, -.08, .1); w.add(m); const g = mesh(new THREE.BoxGeometry(.035, .09, .045), mat('#111', .5)); g.position.set(0, -.07, -.03); w.add(g); }
  if (id === 'flame') { const t = mesh(new THREE.CylinderGeometry(.06, .06, .3, 10), mat('#c8102e', .4, .3)); t.position.set(0, .0, -.12); t.rotation.x = Math.PI / 2; w.add(t); const n = mesh(new THREE.CylinderGeometry(.018, .025, .35, 8), mat('#2b2e33', .4, .7)); n.position.set(0, .01, .17); n.rotation.x = Math.PI / 2; w.add(n); }
  if (id === 'star') { const s = mesh(geo('starprop', () => new THREE.CylinderGeometry(.06, .06, .012, 4)), mat('#dfe6ee', .2, 1)); s.position.set(0, -.02, .04); w.add(s); const s2 = s.clone(); s2.rotation.y = Math.PI / 4; w.add(s2); }
  w.traverse(o => { if (o.isMesh) o.castShadow = true; });
};

/* ---------- narrator & better voice ---------- */
const _pv = SPEECH.pickVoice.bind(SPEECH);
SPEECH.pickVoice = function (gender, lang) {
  if (!lang || /^cs/.test(lang)) {
    const rank = v => (/natural|neural|online/i.test(v.name) ? 3 : /google|premium|enhanced/i.test(v.name) ? 2 : 0) + (/antonin|antonín|jakub|vlasta|zuzana/i.test(v.name) ? 1 : 0);
    if (this.voices && this.voices.length) {
      const fem = /vlasta|zuzana|iveta|female|žena|eliska|eliška/i, male = /jakub|antonin|antonín|male|muž/i;
      let want = this.voices.filter(v => gender === 'f' ? fem.test(v.name) : male.test(v.name));
      if (!want.length) want = this.voices.slice();
      return want.sort((a, b) => rank(b) - rank(a))[0];
    }
  }
  return _pv(gender, lang);
};
const NARR = { last: 0, zone: null, el: null, timer: null, idle: 40, hint: false };
function narrate(text, opt = {}) {
  const now = performance.now();
  if (!opt.force && now - NARR.last < (opt.gap || 9000)) return false;
  NARR.last = now;
  if (NARR.el) { NARR.el.querySelector('b').textContent = text; NARR.el.classList.remove('hidden'); clearTimeout(NARR.timer); NARR.timer = setTimeout(() => NARR.el.classList.add('hidden'), Math.max(4000, text.length * 75)); }
  SPEECH.say(text, { gender: 'm', rate: .96, pitch: .78, volume: 1, priority: true });
  return true;
}
const ZLINES = {
  'Kokotizmy': ['Vjíždíš do Kokotizmů. Zombíci jsou tu hladoví a ty vypadáš jako oběd.', 'Kokotizmy. Tady se nikdo nikam nechvátá, hlavně zombíci.'],
  'Kokotismus': ['Čtvrť Kokotismus. Pozor, tady se chodí pozpátku a nikdo neví proč.'],
  'Přepleskov': ['Přepleskov. Svaly, protein a nulová ochota ustoupit z chodníku.'],
  'Pičusové': ['Pičusové. Milionáři, kteří by tě rádi koupili, kdybys byl na prodej.'],
  'Kundy': ['Kundy. Tahle čtvrť patří ženám a ony to dobře vědí.'],
  'Hovňousov': ['Hovňousov. Ticho, hroby a mrtvoly s křídovými obrysy. Nevystupuj tu z role.'],
  'Čuránkov': ['Čuránkov, zvířecí čtvrť. Krávy, psi a jeden medvěd, kterého radši nech být.'],
  'Chcanka': ['Chcanka hoří. Naštěstí jsi nesmrtelný, ale boty ti nikdo nezaplatí.'],
  'Neonov': ['Neonov. Světla, hudba a lidé, kteří ti rádi zatančí.'],
  'RG Studio HQ': ['RG Studio. Tady se rozhoduje o všem. Zvonit nemusíš, jsi doma.'],
  'Skatepark Štvanice': ['Skatepark Štvanice. Betonová katedrála všech koloběžkářů.'],
  'Mega Ramp': ['Mega rampa. Osm metrů dolů a pak do nebe.'],
  'Bowl Holešovice': ['Bowl Holešovice. Kdo tu nespadl, nejezdil.'],
  'Rudé kobry (území)': ['Území Rudých kober. Tady se nezdraví, tady se kouše.'],
  'Modří vlci (území)': ['Území Modrých vlků. Vlci nemají rádi cizince.'],
  'Zelení draci (území)': ['Zelení draci. Hlídají si ulici a nemají smysl pro humor.'],
};
const IDLE_LINES = ['RG City nikdy nespí. Ty taky ne.', 'Dobrý jezdec zná město, skvělý jezdec zná každou římsu.', 'Kdybys potřeboval pomoc, RG Studio má pro tebe úkoly.', 'Pamatuj, trojité salto se samo nedotočí. Většinou.', 'Policie je dnes nervózní. Máš něco společného s tím?', 'Vzpomeň si, že Mikey a Bona se bez tebe nudí.'];

/* ---------- on foot ---------- */
const PARK = { mesh: null, x: 0, z: 0, yaw: 0 };
function refreshParked(x, z, yaw) {
  if (PARK.mesh) { SCENE.remove(PARK.mesh); PARK.mesh = null; }
  const sm = buildScooter(P.sc, P.setup); PARK.mesh = sm.root; PARK.x = x; PARK.z = z; PARK.yaw = yaw;
  sm.root.position.set(x, groundAt(x, z), z); sm.root.rotation.set(0, yaw, 0); sm.root.rotation.z = .16; SCENE.add(sm.root);
}
function toggleMount(silent) {
  if (UI.mode !== 'play' && !silent) return;
  if (P.state !== 'ground' && P.state !== 'frozen') return;
  if (!P.onFoot) {
    P.onFoot = true; P.fAir = false; P.vyF = 0; P.stun = 0; P.manual = null; P.trick = null; P.V *= .5;
    const [hx, hz] = dirOf(P.yaw); refreshParked(P.x, P.z, P.yaw);
    P.x += hz * .95; P.z -= hx * .95; P.scooter.root.visible = false;
    if (!silent) { toast(IS_TOUCH ? 'Pěšky. Tlačítkem NASEĎ nasedneš zpět.' : 'Pěšky. V = nasednout zpět na koloběžku', 'info'); if (!NARR.hint) { NARR.hint = true; narrate('Slezl jsi. Pěšky se dá prát, střílet i zapalovat. F nebo tlačítko útok.', { force: true }); } }
  } else {
    const d = Math.hypot(P.x - PARK.x, P.z - PARK.z);
    if (!PARK.mesh || d > 6) { const [hx, hz] = dirOf(P.yaw); refreshParked(P.x + hx * 1.8, P.z + hz * 1.8, P.yaw + 1.2); if (!silent) toast('Koloběžka přijela. Znovu NASEĎ.', 'info'); return; }
    P.onFoot = false; SCENE.remove(PARK.mesh); PARK.mesh = null; P.x = PARK.x; P.z = PARK.z; P.yaw = PARK.yaw - (PARK.yaw === P.yaw ? 0 : 0); P.y = groundAt(P.x, P.z);
    P.V = 0; P.vyF = 0; P.fAir = false; P.scooter.root.visible = true; P.visYaw = P.yaw;
    if (!silent) toast('Zase na koloběžce', 'info');
  }
  updateWbar();
}
const _gs = groundStep;
groundStep = function (dt, first) { if (P.onFoot) return footStep(dt, first); return _gs(dt, first); };
function footStep(dt, first) {
  const run = INP.boost;
  let steer = (INP.r ? 1 : 0) - (INP.l ? 1 : 0) + (INP.ax || 0);
  if (P.stun > 0) { P.stun -= dt; steer *= .3; }
  P.steerS = lerp(P.steerS, clamp(steer, -1.6, 1.6), 1 - Math.exp(-10 * dt));
  P.yaw -= steer * (run ? 2.6 : 3.4) * dt * (P.stun > 0 ? .4 : 1);
  let target = (INP.f ? (run ? 7 : 3.5) : 0) - (INP.b ? 2.2 : 0);
  if (P.stun > 0) target *= .25;
  P.V += (target - P.V) * Math.min(1, dt * 9);
  const [hx, hz] = dirOf(P.yaw);
  let nx = P.x + hx * P.V * dt, nz = P.z + hz * P.V * dt;
  const c = collide(nx, nz, .32, P.y + .3); if (c) { nx += c.nx * c.depth; nz += c.nz * c.depth; }
  if (inWater(nx, nz)) { nx = P.x; nz = P.z; if (P.V > 2) toast('Do vody se nechce ani tobě', 'info'); P.V *= .3; }
  let gh = groundAt(nx, nz);
  if (gh - P.y > .6) { nx = P.x; nz = P.z; gh = groundAt(P.x, P.z); P.V *= .5; }
  P.x = nx; P.z = nz;
  if (first && pressed('jump') && !P.fAir) { P.fAir = true; P.vyF = 6.2; AUDIO.whoosh(); }
  if (P.fAir) { P.vyF -= GRAV * dt; P.y += P.vyF * dt; if (P.y <= gh) { P.y = gh; P.vyF = 0; P.fAir = false; dustPuff(P.x, P.y, P.z, 4, .5); } }
  else if (gh < P.y - .25) { P.fAir = true; P.vyF = 0; }
  else P.y = gh;
  P.slope = 0; P.lat = 0; P.vyG = 0;
}
function animateFoot(dt) {
  const R = P.rig, ch = P.ch, D = ch.D, t = performance.now() / 1000;
  R.root.position.set(P.x, P.y, P.z);
  P.visYaw += angDiff(P.visYaw, P.yaw) * Math.min(1, dt * 16); R.root.rotation.y = P.visYaw;
  R.tilt.rotation.set(0, 0, 0); R.tilt.position.y = 0; R.flipG.rotation.set(0, 0, 0);
  R.riderRoot.rotation.set(0, 0, 0); R.riderRoot.position.set(0, 0, 0); P.scooter.root.visible = false;
  const sp = Math.abs(P.V), k = Math.min(sp / 3.4, 1.2);
  P.footPh = (P.footPh || 0) + dt * (3 + sp * 1.5) * (P.V < 0 ? -1 : 1);
  const ph = P.footPh, s0 = Math.sin(ph), stride = .12 + Math.min(sp, 7) * .035, lift = .05 + Math.min(sp, 7) * .02;
  const legLen = D.thigh + D.shin + D.ankle, fly = P.state === 'fly', air = P.fAir;
  const arm = -.15 - k * .25 - (sp > 5 ? .5 : 0);
  const pose = {
    hipY: legLen * (.985 - (sp > 5 ? .04 : 0)) + Math.abs(Math.cos(ph)) * .015 * (k > 0 ? 1 : 0), hipZ: 0, pitch: .04 + Math.min(sp, 7) * .03, roll: Math.sin(ph) * .03 * k,
    hands: [null, null], armFree: [[-s0 * k * .7, -.1, arm], [s0 * k * .7, .1, arm]],
    feet: [[-.09, Math.max(0, Math.cos(ph)) * lift * Math.min(k, 1), s0 * stride * Math.min(k, 1.2)], [.09, Math.max(0, -Math.cos(ph)) * lift * Math.min(k, 1), -s0 * stride * Math.min(k, 1.2)]],
    head: .08, headYaw: P.steerS * .25, twist: 0,
  };
  if (air && !fly) { pose.hipY *= .93; pose.feet = [[-.09, .2, .12], [.09, .12, -.1]]; pose.armFree = [[-.4, -.7, -.3], [-.4, .7, -.3]]; }
  if (fly) { pose.pitch = 1.15; pose.hipZ = -.15; pose.hipY = legLen * .6; pose.feet = [[-.08, .3, -.9, -.6], [.08, .3, -.95, -.6]]; pose.armFree = [[-2.9, -.05, -.1], [-2.9, .05, -.1]]; }
  const w = WEAPONS.find(x => x.id === PROFILE.weapon) || WEAPONS[0];
  const ranged = w.kind === 'gun' || w.kind === 'bolt' || w.kind === 'flame' || w.kind === 'taser';
  if (!fly) {
    if (P.attackAnim > 0) {
      const u = 1 - P.attackAnim / .35, sn = Math.sin(clamp(u, 0, 1) * Math.PI);
      if (ranged) { pose.armFree[1] = [-1.5, .1, -.05]; pose.twist = -.15; }
      else if (w.id === 'fists') { const side = P.punchSide ? 0 : 1; pose.armFree[side] = [-1.6 * sn - .3, side ? .1 : -.1, -.15 - (1 - sn) * 1.2]; pose.armFree[1 - side] = [-.9, (1 - side ? .1 : -.1), -1.7]; pose.twist = (side ? -1 : 1) * .55 * sn; pose.feet[0][2] += .12 * sn; }
      else { pose.armFree[1] = [-2.3 + u * 2.6, .2, -.4]; pose.twist = -.5 * sn; }
    } else if (ranged && KEYS.KeyF) { pose.armFree[1] = [-1.5, .1, -.05]; }
    else if (w.id === 'fists' && UI.mode === 'play' && !air) { pose.armFree[0] = [-.8, -.25, -1.8]; pose.armFree[1] = [-.8, .25, -1.8]; }
  }
  if (P.hold) P.hold = null;
  applyPose(ch, pose);
  P.happyT = Math.max(0, (P.happyT || 0) - dt);
  const fight = P.attackAnim > 0;
  updateFace(ch, fight ? { smile: -.3, brow: -.3, browIn: .6, squint: .3 } : P.happyT > 0 ? { smile: 1, open: .3, brow: .5 } : { smile: .1 }, dt, [P.steerS * -.3, 0]);
}
const _ar = animateRider;
animateRider = function (dt) { if (P.onFoot && P.state !== 'bail') return animateFoot(dt); _ar(dt); if (P.onFoot) P.scooter.root.visible = false; };

/* ---------- weapon bar ---------- */
function injectCss() {
  const s = document.createElement('style');
  s.textContent = `
#wbar{position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:calc(46px + env(safe-area-inset-bottom,0px));display:flex;gap:4px;flex-wrap:wrap;justify-content:center;max-width:min(96vw,980px);font-family:var(--f-ui)}
#wbar .wc{pointer-events:auto;cursor:pointer;background:rgba(10,12,18,.62);border:1px solid rgba(255,255,255,.18);color:#d6d2c8;padding:3px 9px;border-radius:3px;font-size:14px;letter-spacing:.05em;text-shadow:none;user-select:none}
#wbar .wc b{color:var(--sodium2);margin-right:5px}
#wbar .wc.on{background:var(--sodium);color:#160b00;border-color:var(--sodium)}#wbar .wc.on b{color:#160b00}
body.touch #wbar{left:max(14px,env(safe-area-inset-left,0px));transform:none;bottom:auto;top:calc(150px + env(safe-area-inset-top,0px));flex-wrap:nowrap}
body.touch #wbar .wc{display:none;font-size:15px;padding:6px 12px}body.touch #wbar .wc.on{display:block}body.touch #wbar .arr{display:block;background:rgba(10,12,18,.7)}
#wbar .arr{display:none}
#quest{margin-top:8px;font-family:var(--f-ui);font-size:15px;letter-spacing:.05em;color:#ffd23f;max-width:300px}
#wanted{margin-top:4px;font-family:var(--f-display);font-size:24px;color:#ff3b5c;letter-spacing:.1em;animation:blink .6s infinite alternate}
@keyframes blink{from{opacity:.4}to{opacity:1}}
#narr{position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom,0px));width:min(92vw,760px);text-align:center;pointer-events:none;font-family:var(--f-body);font-size:18px;line-height:1.35;color:#f1eee6;text-shadow:0 2px 8px #000;background:rgba(8,9,13,.55);padding:8px 16px;border-left:3px solid var(--neon)}
#narr small{display:block;font-family:var(--f-ui);font-size:12px;letter-spacing:.22em;color:var(--neon);margin-bottom:2px}
body.touch #narr{bottom:auto;top:calc(210px + env(safe-area-inset-top,0px));font-size:15px}
#questOv .q{display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:center;background:var(--panel);border:1px solid var(--line);padding:10px 14px;margin:8px 0}
#questOv .q h4{margin:0;font-family:var(--f-display);font-size:22px;font-weight:400}
#questOv .q p{margin:2px 0 0;color:var(--mute);font-size:14px;grid-column:1}
#questOv .q .btn{grid-row:1/3;grid-column:2}
#questOv .q.done{opacity:.5}`;
  document.head.appendChild(s);
}
function buildWbar() {
  const w = document.createElement('div'); w.id = 'wbar'; w.className = 'hidden';
  const arr = (txt, d) => { const a = document.createElement('div'); a.className = 'wc arr'; a.textContent = txt; const f = e => { e.preventDefault(); e.stopPropagation(); AUDIO.init(); cycleWeapon(d); }; a.addEventListener('touchstart', f, { passive: false }); a.addEventListener('click', f); return a; };
  w.appendChild(arr('◀', -1));
  WEAPONS.forEach((wp, i) => { const c = document.createElement('div'); c.className = 'wc'; c.dataset.id = wp.id; c.innerHTML = `<b>${i < 9 ? i + 1 : i === 9 ? 0 : ''}</b>${WSHORT[wp.id] || wp.name}`; const f = e => { e.preventDefault(); e.stopPropagation(); selectWeapon(wp.id); }; c.addEventListener('click', f); w.appendChild(c); });
  w.appendChild(arr('▶', 1));
  document.body.appendChild(w); NARR.wbar = w;
}
function updateWbar() { if (!NARR.wbar) return; NARR.wbar.querySelectorAll('.wc[data-id]').forEach(c => c.classList.toggle('on', c.dataset.id === PROFILE.weapon)); }
function cycleWeapon(d) { const i = WEAPONS.findIndex(w => w.id === PROFILE.weapon), n = WEAPONS[(i + d + WEAPONS.length) % WEAPONS.length]; selectWeapon(n.id); toast(n.name, 'info'); }
const _sel = selectWeapon;
selectWeapon = function (id) { _sel(id); updateWbar(); };
const _sh = setHud;
setHud = function (on) { _sh(on); if (NARR.wbar) NARR.wbar.classList.toggle('hidden', !on); };

/* ---------- attack tweaks (foot aim, melee speed) ---------- */
const _atk = attack;
attack = function () {
  _atk();
  if (P.onFoot) { const w = WEAPONS.find(x => x.id === PROFILE.weapon) || WEAPONS[0]; if (w.kind === 'melee') { P.attackT = Math.min(P.attackT, .3); P.punchSide = !P.punchSide; } }
};

/* ---------- wanted level, cops, crime ---------- */
const WANTED = { t: 0, stars: 0 };
function setWanted(sec) { const was = WANTED.t > 0; WANTED.t = Math.max(WANTED.t, sec); if (!was) { toast('HLEDANÝ!', 'bail'); narrate('Policie tě hledá. Utíkej, nebo se schovej.', { force: true }); } }
function copNearby() { return W.peds.some(c => c.type === 'cop' && Math.hypot(c.x - P.x, c.z - P.z) < 45) || W.cars.some(c => c.cop && Math.hypot(c.g.position.x - P.x, c.g.position.z - P.z) < 60); }
function crime(p) { if (copNearby()) setWanted(40); }
const _kp = knockPed;
knockPed = function (p, a, f) {
  const wasDown = p.state === 'down'; _kp(p, a, f); if (wasDown) return;
  if (p.type === 'gang') { questEvent('gangko'); GKO++; if (GKO % 5 === 0) narrate('Další gangster na zemi. Rudé kobry, Modří vlci i Zelení draci si tě pamatují.'); }
  else if (p.type === 'cop') setWanted(60);
  else if (p.type !== 'zombie' && p.type !== 'corpse') crime(p);
};
let GKO = 0;
const GSAY = { taunt: ['Co tu pohledáváš?', 'Tohle je naše území!', 'Chceš do držky?', 'Cizí tu nemají co dělat!', 'Dej sem tu koloběžku!'], hit: ['Tumáš!', 'Padej odtud!', 'Naučím tě slušnosti!'] };
const COPSAY = ['Stůj, policie!', 'Ruce na kapotu!', 'Máš právo mlčet!', 'Zastav, nebo použijeme sílu!'];
function gangAI(p, dt, dpl, t, base) {
  if (p.state !== 'walk' && p.state !== 'flee') return base(p, dt, dpl, t);
  p.state = 'walk'; if (dpl > 110) return;
  const R = p.ch.root; p.cool = (p.cool || 0) - dt; const y = baseAt(p.x, p.z);
  const hostile = dpl < 17 && UI.mode === 'play' && P.state !== 'fly'; let mv = .5;
  if (hostile) {
    mv = 1; moveFree(p, P.x - p.x, P.z - p.z, dpl > 3 ? 4.3 : 2.2, dt);
    if (dpl < 1.4 && p.cool <= 0) { p.cool = 1.5; P.stun = .7; P.V *= .35; const k = 1 / (dpl || 1); P.x += (P.x - p.x) * k * .6; P.z += (P.z - p.z) * k * .6; say(p, pick(GSAY.hit)); CAMSHAKE.t = .2; AUDIO.hit(); }
    else if (dpl < 12 && !p.bubble && Math.random() < dt * .4) say(p, pick(GSAY.taunt));
  } else { if (!p.wander || Math.random() < dt * .15) p.wander = Math.random() * TAU; moveFree(p, Math.sin(p.wander), Math.cos(p.wander), 1.1, dt); }
  limbsWalk(p, Math.sin(p.phase) * (.3 + mv * .35), hostile);
  R.rotation.order = 'YXZ'; R.rotation.set(0, p.yaw, 0); R.position.set(p.x, y, p.z);
}
function copAI(p, dt, dpl, t, base) {
  if (p.state !== 'walk' && p.state !== 'flee') return base(p, dt, dpl, t);
  p.state = 'walk'; if (dpl > 140) return;
  const R = p.ch.root; p.cool = (p.cool || 0) - dt; let y = baseAt(p.x, p.z), chase = WANTED.t > 0 && dpl < 70 && P.state !== 'fly';
  if (chase) {
    moveFree(p, P.x - p.x, P.z - p.z, 5.4, dt); limbsWalk(p, Math.sin(p.phase) * .8, false);
    if (dpl < 1.5 && p.cool <= 0) { p.cool = 2.2; P.stun = 1; P.V *= .2; toast('Policista tě zdržel!', 'info'); say(p, pick(COPSAY)); AUDIO.hit(); WANTED.t -= 4; }
  } else { p.s += p.dir * 1.3 * dt; pedPathPos(p); p.yaw += angDiff(p.yaw, p.tyaw) * Math.min(1, dt * 6); p.phase += dt * 4.6; limbsWalk(p, Math.sin(p.phase) * .5, false); }
  R.rotation.order = 'YXZ'; R.rotation.set(0, p.yaw, 0); R.position.set(p.x, y, p.z);
  if (!chase && dpl < 10 && !p.bubble && Math.random() < dt * .15) say(p, pick(['Dobrý den, pane.', 'Hlídkujeme.', 'Žádné výtržnosti, prosím.']));
}
function keeperAI(p, dt, dpl, t, base) {
  if (p.state !== 'walk' && p.state !== 'flee') return base(p, dt, dpl, t);
  p.state = 'walk'; const c = p.ch, R = c.root;
  const want = dpl < 14 ? Math.atan2(P.x - p.x, P.z - p.z) : Math.PI; p.yaw += angDiff(p.yaw, want) * Math.min(1, dt * 4);
  c.arms[0].up.rotation.set(.1, 0, -.1); c.arms[1].up.rotation.set(dpl < 6 ? -2.6 + Math.sin(t * 7) * .3 : .1, 0, dpl < 6 ? .3 : .1); c.arms[1].el.rotation.set(-.3, 0, 0);
  if (dpl < 6 && !p.greeted) { p.greeted = true; say(p, p.line); } if (dpl > 12) p.greeted = false;
  R.rotation.order = 'YXZ'; R.rotation.set(0, p.yaw, 0); R.position.set(p.x, 0, p.z);
}
const _usp5 = updateSpecialPed;
updateSpecialPed = function (p, dt, dpl, t) {
  const T = p.type;
  if (T === 'gang') return gangAI(p, dt, dpl, t, _usp5);
  if (T === 'cop') return copAI(p, dt, dpl, t, _usp5);
  if (T === 'keeper') return keeperAI(p, dt, dpl, t, _usp5);
  return _usp5(p, dt, dpl, t);
};
const GANGS = [
  { id: 'red', col: '#c8102e', name: 'Rudé kobry', blocks: [[2, 5], [3, 5]] },
  { id: 'blue', col: '#1d5fd6', name: 'Modří vlci', blocks: [[1, 2], [2, 2]] },
  { id: 'green', col: '#2fae5a', name: 'Zelení draci', blocks: [[4, 5], [5, 6]] },
];
function spawnCrowds() {
  const r = mulberry(8181), mob = IS_TOUCH;
  for (const g of GANGS) for (let k = 0; k < (mob ? 4 : 8); k++) {
    const [i, j] = g.blocks[k % 2], cx = blockCenter(i), cz = blockCenter(j), x = cx + (r() - .5) * 52, z = cz + (r() - .5) * 52;
    const L = Object.assign(randomLook(r), { body: r() < .85 ? 'm' : 'f', hair: pick(['buzz', 'short', 'mohawk', 'bald'], r), top: 'tee', bottom: pick(['black', 'baggy', 'cargo'], r), helmet: pick(['capback', 'beanie', 'cap'], r), helmetColor: g.col, tattoo: pick(['sleeves', 'tribal', 'sleeveL'], r), acc: pick(['chain', 'shades', 'none'], r) });
    const { p, ch } = addNightPed('gang', L, x, z, { gang: g.id, bx0: cx - 31, bx1: cx + 31, bz0: cz - 31, bz1: cz + 31 }); recolorTop(ch, g.col, false);
  }
  for (let k = 0; k < (mob ? 5 : 10); k++) {
    const i = 1 + Math.floor(r() * (NB - 2)), j = 1 + Math.floor(r() * (NB - 2)), cx = blockCenter(i), cz = blockCenter(j);
    const L = Object.assign(randomLook(r), { body: r() < .8 ? 'm' : 'f', hair: 'short', top: 'tee', bottom: 'black', shoes: 'etnies', helmet: 'cap', helmetColor: '#0e1630', tattoo: 'none', acc: 'shades' });
    const { p, ch } = addNightPed('cop', L, cx, cz, { cx, cz, ring: BLOCK / 2 - 2.6, s: r() * 200, dir: r() < .5 ? 1 : -1, bx0: -1e5, bx1: 1e5, bz0: -1e5, bz1: 1e5 });
    recolorTop(ch, '#1d3f8a', false); pedPathPos(p);
  }
  // extra street girls so there are plenty
  for (let k = 0; k < (mob ? 14 : 34); k++) {
    const i = Math.floor(r() * NB), j = Math.floor(r() * NB), cx = blockCenter(i), cz = blockCenter(j), e = BLOCK / 2 - 2.2, t = (r() - .5) * 50, side = Math.floor(r() * 4);
    const x = cx + (side < 2 ? t : side === 2 ? e : -e), z = cz + (side < 2 ? (side ? e : -e) : t);
    const { ch } = addNightPed('street', streetLook(r, r() < .12), x, z, { yaw: r() * 6 }); recolorTop(ch, pick(STREET_LOOK_COL, r), true);
  }
}
const _sdp2 = spawnDistrictPeds;
spawnDistrictPeds = function () { _sdp2(); spawnCrowds(); spawnKeepers(); if (RG.hq) spawnFriends(); };

/* police cars */
function spawnCopCars() {
  const r = mulberry(1010), n = IS_TOUCH ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const horiz = k % 2 === 0, dir = r() < .5 ? 1 : -1; let road = 1 + Math.floor(r() * (NB - 1)); if (horiz && road === 4) road = 3;
    const g = buildCar2('#e9ecf2'); SCENE.add(g);
    const sa = new THREE.MeshBasicMaterial({ color: '#ff2020' }), sb = new THREE.MeshBasicMaterial({ color: '#2060ff' });
    const la = mesh(new THREE.BoxGeometry(.5, .12, .22), sa, false), lb = mesh(new THREE.BoxGeometry(.5, .12, .22), sb, false); la.position.set(-.3, 1.55, -.3); lb.position.set(.3, 1.55, -.3); g.add(la, lb);
    for (const s of [-1, 1]) { const pl = mesh(new THREE.PlaneGeometry(1.6, .34), new THREE.MeshBasicMaterial({ map: signTex('POLICIE', '#0a2a6a', '#ffffff') }), false); pl.position.set(s * .82, .8, 0); pl.rotation.y = s * Math.PI / 2; g.add(pl); }
    const c = { g, horiz, line: -HALF + road * CELL + dir * 3.6 * (horiz ? 1 : -1), dir, t: -HALF + r() * HALF * 2, sp: 12 + r() * 3, cur: 12, honk: 0, cop: true, sa, sb }; W.cars.push(c);
  }
}
const _uc = updateCars;
updateCars = function (dt) {
  _uc(dt); const t = performance.now() / 1000, on = WANTED.t > 0 || (Math.floor(t * 2) % 8 === 0);
  for (const c of W.cars) if (c.cop && c.g.visible) { const f = Math.floor(t * 6) % 2; c.sa.color.set(on && f ? '#ff2020' : '#401010'); c.sb.color.set(on && !f ? '#2060ff' : '#101840'); if (WANTED.t > 0 && Math.random() < dt * .6 && Math.hypot(c.g.position.x - P.x, c.g.position.z - P.z) < 50) AUDIO.blip(f ? 700 : 900, .25, 'square', .03); }
};

/* ---------- interiors ---------- */
const INFO = {
  weapons: { name: 'Zbraně & Sport', sign: 'ZBRANĚ & SPORT', bg: '#1c2a1c', fg: '#e8e2d0', floor: '#2b2e2a', wall: '#3a4034', line: 'Zdravím. Dneska je všechno zadarmo, vyber si.', shop: 'weapons' },
  garage: { name: 'Ride Garage', sign: 'RIDE GARAGE', bg: '#111111', fg: '#ff8a1f', floor: '#33353a', wall: '#26282c', line: 'Čau, v garáži máme koloběžky i díly. Zadarmo.', shop: 'garage' },
  fashion: { name: 'Drip Store', sign: 'DRIP STORE', bg: '#f2efe8', fg: '#111111', floor: '#c9c4ba', wall: '#e8e4dc', line: 'Vítej v Drip Storu. Zkus si cokoliv.', shop: 'fashion' },
  bar: { name: 'Bar U Zlatého kola', sign: 'BAR U ZLATÉHO KOLA', bg: '#2a1408', fg: '#ffcf6b', floor: '#4a3220', wall: '#5a3a24', line: 'Dobrý den. Plzeň, nebo něco tvrdšího?', shop: 'bar' },
  barber: { name: 'Tattoo & Barber', sign: 'TATTOO & BARBER', bg: '#2a0f2a', fg: '#ff7ad9', floor: '#2a2230', wall: '#3a2a40', line: 'Pojď si sednout. Účes, vousy, nebo tetování?', shop: 'fashion' },
  rg: { name: 'RG Studio', sign: 'RG STUDIO', bg: '#111111', fg: '#ffffff', floor: '#2a2b2f', wall: '#1d1e22', line: 'Čau, Robine! Podívej se na tabuli s úkoly.', shop: 'fashion' },
};
const INTER = {}; const IKINDS = ['weapons', 'garage', 'fashion', 'bar', 'barber', 'rg'];
function buildInterior(kind, idx) {
  const I = INFO[kind], x0 = 1000 + idx * 44, z0 = 1000, Wd = 24, Dp = 18, H = 5, B = new Batches();
  const fl = mesh(new THREE.PlaneGeometry(Wd, Dp), new THREE.MeshStandardMaterial({ color: I.floor, roughness: .6 }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(x0, .01, z0); SCENE.add(fl);
  const wc = I.wall;
  B.box('solid', x0, H / 2, z0 + Dp / 2, 0, Wd, H, .4, wc); B.box('solid', x0, H / 2, z0 - Dp / 2, 0, Wd, H, .4, wc);
  B.box('solid', x0 - Wd / 2, H / 2, z0, 0, .4, H, Dp, wc); B.box('solid', x0 + Wd / 2, H / 2, z0, 0, .4, H, Dp, wc);
  addBox(x0 - Wd / 2 - .3, x0 + Wd / 2 + .3, z0 + Dp / 2 - .3, z0 + Dp / 2 + .3, 99); addBox(x0 - Wd / 2 - .3, x0 + Wd / 2 + .3, z0 - Dp / 2 - .3, z0 - Dp / 2 + .3, 99);
  addBox(x0 - Wd / 2 - .3, x0 - Wd / 2 + .3, z0 - Dp / 2, z0 + Dp / 2, 99); addBox(x0 + Wd / 2 - .3, x0 + Wd / 2 + .3, z0 - Dp / 2, z0 + Dp / 2, 99);
  const ceil = mesh(new THREE.BoxGeometry(Wd + .8, .4, Dp + .8), mat('#202226', .9), false, false); ceil.position.set(x0, H + .2, z0); SCENE.add(ceil);
  for (let k = -1; k <= 1; k++) { const lamp = mesh(new THREE.BoxGeometry(Wd * .7, .06, .5), new THREE.MeshBasicMaterial({ color: '#fff4dc' }), false); lamp.position.set(x0, H - .04, z0 + k * 5.5); SCENE.add(lamp); }
  const sign = mesh(new THREE.PlaneGeometry(11, 2.4), new THREE.MeshBasicMaterial({ map: signTex(I.sign, I.bg, I.fg) }), false); sign.position.set(x0, 3.6, z0 + Dp / 2 - .22); sign.rotation.y = Math.PI; SCENE.add(sign);
  B.box('solid', x0, .55, z0 + 3.6, 0, 8, 1.1, 1.2, '#3a2a1a'); B.box('solid', x0, 1.12, z0 + 3.6, 0, 8.2, .08, 1.4, '#6a5a44'); addBox(x0 - 4.1, x0 + 4.1, z0 + 2.9, z0 + 4.3, 1.2);
  const deco = (x, z, sx, sy, sz, c, k = 'solid') => { B.box(k, x0 + x, sy / 2, z0 + z, 0, sx, sy, sz, c); addBox(x0 + x - sx / 2, x0 + x + sx / 2, z0 + z - sz / 2, z0 + z + sz / 2, sy); };
  if (kind === 'weapons') { for (let k = 0; k < 6; k++) { deco(-11.2, -5 + k * 2.2, .8, 2.2, 1.6, '#2b2e33', 'metal'); for (let q = 0; q < 4; q++) B.box('solid', x0 - 11.2, .5 + q * .5, z0 - 5 + k * 2.2, 0, .5, .12, .12 + (q % 2) * .5, ['#111', '#7a5a3a', '#2b4a2b', '#d22a2a'][q]); } deco(11, 3, 1.2, 1.8, 1.2, '#7a5a3a'); B.add('decal', PLANE(), MX(x0 + 10.95, 1.6, z0 + 7, -Math.PI / 2, 1.4, 1.4, 1), '#fff', ATLAS.cells['tag0']); }
  if (kind === 'fashion' || kind === 'barber') { for (let k = 0; k < 5; k++) { deco(-11, -6 + k * 3, .5, 1.8, 2.2, '#2b2e33', 'metal'); for (let q = 0; q < 7; q++) B.box('solid', x0 - 10.8, 1.2, z0 - 7 + k * 3 + q * .26, 0, .3, 1.0, .18, pick(['#c8102e', '#1d3f8a', '#111', '#e8e4dc', '#ffd23f', '#59e38f', '#ff7ad9'])); } }
  if (kind === 'bar') { deco(0, 3.6, 8, .2, 1.4, '#6a5a44'); for (let k = -3; k <= 3; k++) { B.cyl('solid', x0 + k * 1.1, .4, z0 + .9, .22, .8, '#c8102e'); } for (let q = 0; q < 12; q++) B.cyl('solid', x0 - 5 + q * .9, 2.2, z0 + Dp / 2 - .9, .12, .5, pick(['#2f7a3a', '#c9a227', '#7a3a1a', '#1d3f8a'])); deco(0, 8.2, 12, .2, .6, '#3a2414'); }
  if (kind === 'garage') { for (const [id, x, z] of [['kukirin-g4max', -6, -2], ['envy-prodigy', 0, -3], ['dualtron-thunder', 6, -2]]) { const sc = SCOOTERS.find(s => s.id === id), sm = buildScooter(sc, defaultSetup(sc)); sm.root.position.set(x0 + x, .2, z0 + z); sm.root.rotation.y = Math.PI / 2 + .4; SCENE.add(sm.root); deco(x, z, 2.4, .2, 1.2, '#222'); } for (let q = 0; q < 8; q++) B.cyl('solid', x0 - 10.6, .5 + (q % 4) * .6, z0 - 6 + Math.floor(q / 4) * 1.4, .3, .22, '#111'); }
  if (kind === 'rg') {
    const logoP = mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: logoTex('#ffffff', null, .04), transparent: true }), false); logoP.position.set(x0 - 8.5, 2.9, z0 + Dp / 2 - .25); logoP.rotation.y = Math.PI; SCENE.add(logoP);
    const logoP2 = logoP.clone(); logoP2.position.x = x0 + 8.5; SCENE.add(logoP2);
    for (const x of [-9, -7]) { deco(x, -3, .8, .9, .8, '#7a5a3a'); B.box('solid', x0 + x, 1.3, z0 - 3.4, 0, .8, .5, .08, '#111'); }
    for (let k = 0; k < 3; k++) B.cyl('metal', x0 + 8 + (k - 1) * .5, .9, z0 - 5 + (k % 2) * .3, .03, 1.8, '#222'); B.box('metal', x0 + 8, 1.95, z0 - 5, 0, .4, .3, .5, '#111'); B.cyl('metal', x0 + 8, 1.95, z0 - 4.7, .12, .3, '#222');
    deco(0, -4, 6, .5, 1.6, '#2b2e33'); deco(11, 2, .5, 2.8, 5, '#1b1d21', 'solid');
    const board = mesh(new THREE.PlaneGeometry(4.6, 2.4), new THREE.MeshBasicMaterial({ map: signTex('ÚKOLY', '#c8102e', '#ffffff', 512, 256) }), false); board.position.set(x0 + 10.7, 2.2, z0 + 2); board.rotation.y = -Math.PI / 2; SCENE.add(board);
    addMarker(x0 + 8.6, z0 + 2, '#ffd23f'); W.pois.push({ id: 'quests', kind: 'quests', name: 'Úkoly', prompt: 'Tabule úkolů', x: x0 + 8.6, z: z0 + 2, r: 2.6 });
  }
  B.build();
  const cx = x0, cz = z0 + 1.6; addMarker(cx, cz, I.fg === '#ffffff' ? '#3ee6ff' : I.fg);
  W.pois.push({ id: 'c_' + kind, kind: 'counter', shop: I.shop, name: I.name, prompt: 'Nakupovat — ' + I.name, x: cx, z: cz, r: 2.8, face: 0 });
  const ex = x0, ez = z0 - Dp / 2 + 1.6; addMarker(ex, ez, '#59e38f'); W.pois.push({ id: 'exit_' + kind, kind: 'exit', name: 'Odejít', prompt: 'Odejít ven', x: ex, z: ez, r: 2.4 });
  W.zones.unshift({ name: I.name + ' (uvnitř)', x0: x0 - Wd / 2, x1: x0 + Wd / 2, z0: z0 - Dp / 2, z1: z0 + Dp / 2 });
  INTER[kind] = { kind, x0, z0, Wd, Dp, ex, ez, in: { x: x0, z: ez + 1.8 }, keeper: { x: x0, z: z0 + 5.2 }, info: I };
}
function spawnKeepers() {
  for (const k of IKINDS) { const I = INTER[k]; if (!I) continue; const L = Object.assign(randomLook(mulberry(k.length * 31)), { helmet: 'none', tattoo: k === 'barber' ? 'sleeves' : 'none', top: k === 'rg' ? 'rghoodie' : 'tee' }); const { p } = addNightPed('keeper', L, I.keeper.x, I.keeper.z, { yaw: Math.PI, line: I.info.line }); p.hx = p.x; p.hz = p.z; }
}
const ENTER = { ret: null, busy: false, kind: null };
function enterInterior(kind, door) {
  const I = INTER[kind]; if (!I || ENTER.busy) return; ENTER.busy = true;
  ENTER.ret = { x: P.x, z: P.z, yaw: P.yaw, mounted: !P.onFoot, kind };
  if (document.pointerLockElement) document.exitPointerLock();
  $('#fade').style.opacity = 1;
  setTimeout(() => {
    if (!P.onFoot) toggleMount(true);
    respawn({ x: I.in.x, z: I.in.z, yaw: 0 }); P.onFoot = true; P.scooter.root.visible = false; P.state = 'ground';
    ENTER.kind = kind; $('#fade').style.opacity = 0; ENTER.busy = false;
    narrate(kind === 'rg' ? 'Vítej v RG Studiu. Vlevo kamera a režisérské židle, vpravo tabule s úkoly.' : 'Jsi uvnitř: ' + I.info.name + '. U pultu si můžeš vybrat.', { force: true });
  }, 380);
}
function exitInterior() {
  if (ENTER.busy || !ENTER.ret) return; ENTER.busy = true; const R = ENTER.ret;
  $('#fade').style.opacity = 1;
  setTimeout(() => { respawn({ x: R.x, z: R.z, yaw: R.yaw + Math.PI }); P.onFoot = true; ENTER.kind = null; if (R.mounted) { PARK.x = P.x; PARK.z = P.z; PARK.yaw = P.yaw; if (!PARK.mesh) refreshParked(P.x, P.z, P.yaw); toggleMount(true); P.yaw = R.yaw + Math.PI; P.visYaw = P.yaw; } $('#fade').style.opacity = 0; ENTER.busy = false; }, 380);
}
function updateInterior() {
  if (!ENTER.kind) return; const I = INTER[ENTER.kind]; if (!I) return;
  NIGHTLIGHTS.forEach((L, i) => { L.position.set(I.x0 + (i % 3 - 1) * 7, 4.2, I.z0 + (Math.floor(i / 3) * 2 - 1) * 5); L.color.set('#fff0d6'); L.intensity = 1.2; L.distance = 18; });
}
function buildInteriors() { IKINDS.forEach((k, i) => buildInterior(k, i)); }

/* extra shop doors around the city */
function buildShopDoors() {
  const r = mulberry(3131), order = ['weapons', 'garage', 'fashion', 'bar', 'barber', 'rg', 'weapons', 'fashion']; let n = 0;
  for (let i = 0; i < NB && n < 16; i++) for (let j = 0; j < NB && n < 16; j++) {
    if (SPECIAL[i + ',' + j] || DISTRICT_AT[i + ',' + j] || (i * 5 + j * 3) % 2) continue;
    const kind = order[n % order.length], I = INFO[kind], cx = blockCenter(i), cz = blockCenter(j), x = cx + (r() - .5) * 20, z = cz + BLOCK / 2 - 1.8;
    for (const s of [-1, 1]) { const post = mesh(new THREE.BoxGeometry(.18, 3.4, .18), neonMat(s < 0 ? I.fg : '#ffffff'), false); post.position.set(x + s * 1.8, CURB + 1.7, z); SCENE.add(post); }
    const sign = mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshBasicMaterial({ map: signTex(I.sign, I.bg, I.fg), side: THREE.DoubleSide }), false); sign.position.set(x, CURB + 3.8, z); SCENE.add(sign);
    addMarker(x, z - 1.5, I.fg === '#111111' ? '#ff8a1f' : I.fg);
    W.pois.push({ id: 'door' + n, kind: 'door', shop: kind, name: I.name, short: I.name, prompt: 'Vstoupit — ' + I.name, x, z: z - 1.5, r: 2.6, color: '#ffd23f' }); n++;
  }
  if (RG.hq) { const x = RG.hq.x - RG.hq.W / 2 - 3, z = RG.hq.z; addMarker(x, z, '#ffffff'); W.pois.push({ id: 'rgdoor', kind: 'door', shop: 'rg', name: 'RG Studio', short: 'RG Studio', prompt: 'Vstoupit do RG Studia', x, z, r: 3, color: '#ffffff' }); }
}
const _up2 = usePoi;
usePoi = function (p) {
  if (p.kind === 'shop') return enterInterior(p.id === 'barber' ? 'barber' : p.id, p);
  if (p.kind === 'door') return enterInterior(p.shop, p);
  if (p.kind === 'exit') return exitInterior();
  if (p.kind === 'counter') return openShop(p.shop, true);
  if (p.kind === 'quests') return openQuests();
  return _up2(p);
};

/* ---------- quests ---------- */
const QUESTS = [
  { id: 'q1', title: 'Rozjezd', desc: 'Udělej v jednom kombu aspoň 2 000 bodů.', type: 'combo', goal: 2000, reward: 1500 },
  { id: 'q2', title: 'Úklid ulic', desc: 'Vyřaď 6 gangsterů (Rudé kobry, Modří vlci, Zelení draci).', type: 'gangko', goal: 6, reward: 3000 },
  { id: 'q3', title: 'Doručení do Klubu Tyčka', desc: 'Dojeď nebo dojdi ke Klubu Tyčka v Neonově.', type: 'reach', target: 'strip', goal: 1, reward: 2000 },
  { id: 'q4', title: 'Hon', desc: 'Přežij 30 sekund jako hledaný (napadni někoho před policistou).', type: 'wanted', goal: 30, reward: 4000 },
  { id: 'q5', title: 'Mega gap', desc: 'Přeskoč mezeru na Mega rampě.', type: 'trick', name: 'MEGA GAP', goal: 1, reward: 5000 },
  { id: 'q6', title: 'Trojité salto', desc: 'Dopadni dvojité nebo trojité salto.', type: 'trickre', re: /Double|Triple/, goal: 1, reward: 6000 },
];
const QS = { active: null, prog: 0, done: {} };
function loadQuests() { try { if (PROFILE.quest) Object.assign(QS, PROFILE.quest); } catch (e) { } }
function saveQ() { PROFILE.quest = { active: QS.active, prog: QS.prog, done: QS.done }; saveProfile(); }
function questComplete(q) {
  QS.done[q.id] = true; QS.active = null; QS.prog = 0; P.score += q.reward; PROFILE.total = P.score; UI.waypoint = null; saveQ();
  toast('ÚKOL SPLNĚN +' + fmt(q.reward), 'good'); AUDIO.ding(4); P.happyT = 2;
  narrate('Úkol splněn: ' + q.title + '. Odměna ' + fmt(q.reward) + ' bodů.', { force: true });
}
function questEvent(type, val, name) {
  const q = QUESTS.find(x => x.id === QS.active); if (!q) return;
  if (q.type === 'combo' && type === 'combo' && val >= q.goal) questComplete(q);
  else if (q.type === 'trick' && type === 'trick' && name === q.name) questComplete(q);
  else if (q.type === 'trickre' && type === 'trick' && q.re.test(name || '')) questComplete(q);
  else if (q.type === 'gangko' && type === 'gangko') { QS.prog++; saveQ(); if (QS.prog >= q.goal) questComplete(q); }
}
function openQuests() {
  UI.mode = 'quest'; if (document.pointerLockElement) document.exitPointerLock();
  let ov = $('#questOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'questOv'; ov.className = 'overlay'; document.body.appendChild(ov); }
  ov.classList.remove('hidden');
  const rows = QUESTS.map(q => `<div class="q ${QS.done[q.id] ? 'done' : ''}"><h4>${q.title}</h4><p>${q.desc} Odměna: ${fmt(q.reward)} bodů.</p><button class="btn ${QS.active === q.id || QS.done[q.id] ? 'ghost' : ''}" data-q="${q.id}">${QS.done[q.id] ? 'Splněno' : QS.active === q.id ? 'Aktivní' : 'Přijmout'}</button></div>`).join('');
  ov.innerHTML = `<div class="sheet"><h2>Úkoly RG Studio</h2><p class="note">Vyber si jeden úkol. Postup uvidíš vlevo nahoře.</p>${rows}<div class="row"><button class="btn" id="qClose">Zavřít</button></div></div>`;
  ov.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const q = QUESTS.find(x => x.id === b.dataset.q); if (QS.done[q.id]) return;
    QS.active = q.id; QS.prog = 0; saveQ(); if (q.type === 'reach') { const p = W.pois.find(x => x.id === q.target); if (p) UI.waypoint = { x: p.x, z: p.z }; }
    narrate('Přijal jsi úkol: ' + q.title + '. ' + q.desc, { force: true }); closeQuests();
  });
  $('#qClose').onclick = closeQuests;
}
function closeQuests() { const ov = $('#questOv'); if (ov) ov.classList.add('hidden'); if (UI.mode === 'quest') UI.mode = 'play'; }

/* ---------- per-frame ---------- */
function buildHudExtras() {
  const tl = $('#hudTL'); const q = document.createElement('div'); q.id = 'quest'; const w = document.createElement('div'); w.id = 'wanted'; w.classList.add('hidden'); tl.appendChild(q); tl.appendChild(w);
  const n = document.createElement('div'); n.id = 'narr'; n.className = 'hidden'; n.innerHTML = '<small>VYPRAVĚČ</small><b></b>'; document.body.appendChild(n); NARR.el = n;
  const top = $('#touchTop'); if (top) { const b = document.createElement('button'); b.className = 'tb sm'; b.textContent = 'SLEZ/NASEĎ'; b.style.fontSize = '9px'; const f = e => { e.preventDefault(); e.stopPropagation(); AUDIO.init(); toggleMount(); }; b.addEventListener('touchstart', f, { passive: false }); top.insertBefore(b, top.firstChild); }
}
let qHudT = 0;
function updateOnFoot(dt, t) {
  if (WANTED.t > 0) { const far = !W.peds.some(c => c.type === 'cop' && Math.hypot(c.x - P.x, c.z - P.z) < 50); WANTED.t -= dt * (far ? 2 : 1); const q = QUESTS.find(x => x.id === QS.active); if (q && q.type === 'wanted') { QS.prog += dt; if (QS.prog >= q.goal) questComplete(q); } if (WANTED.t <= 0) { toast('Policie tě ztratila', 'good'); narrate('Policie tě ztratila z dohledu. Tentokrát.'); } }
  const q = QUESTS.find(x => x.id === QS.active);
  if (q && q.type === 'reach') { const p = W.pois.find(x => x.id === q.target); if (p && Math.hypot(p.x - P.x, p.z - P.z) < 10) questComplete(q); }
  qHudT -= dt; if (qHudT <= 0) {
    qHudT = .3; const qe = $('#quest'), we = $('#wanted'); if (!qe) return;
    qe.textContent = q ? 'ÚKOL: ' + q.title + (q.type === 'gangko' ? ' ' + QS.prog + '/' + q.goal : q.type === 'wanted' ? ' ' + Math.floor(QS.prog) + '/' + q.goal + ' s' : '') : '';
    we.classList.toggle('hidden', WANTED.t <= 0); we.textContent = WANTED.t > 40 ? '★★★' : WANTED.t > 20 ? '★★☆' : '★☆☆';
    const z = zoneName(P.x, P.z); if (z !== NARR.zone) { NARR.zone = z; const l = ZLINES[z]; if (l && UI.mode === 'play') narrate(pick(l), { gap: 14000 }); }
    NARR.idle -= .3; if (NARR.idle <= 0 && UI.mode === 'play') { NARR.idle = 70 + Math.random() * 40; narrate(pick(IDLE_LINES), { gap: 30000 }); }
  }
  updateInterior();
}
function initOnFoot() {
  injectCss(); buildWbar(); buildHudExtras(); loadQuests(); updateWbar();
  addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (UI.mode === 'quest') { if (e.code === 'Escape' || e.code === 'KeyE') closeQuests(); return; }
    if (UI.mode !== 'play' || e.repeat) return;
    if (e.code === 'KeyV') toggleMount(); else if (e.code === 'KeyZ') cycleWeapon(1);
    else if (e.code === 'Digit0') { const w = WEAPONS[9]; if (w) { selectWeapon(w.id); toast(w.name, 'info'); } }
  });
  addEventListener('mousedown', e => { if (e.button === 0 && document.pointerLockElement && UI.mode === 'play') KEYS.KeyF = true; });
  addEventListener('mouseup', e => { if (e.button === 0) KEYS.KeyF = false; });
  addEventListener('wheel', e => { if (document.pointerLockElement && UI.mode === 'play') cycleWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  const _sg = startGame; startGame = function () { _sg(); setTimeout(() => narrate('Vítej v RG City, Robine. Hlavní věž je tvoje, ulice patří gangům a policie tě sleduje. Hodně štěstí.', { force: true }), 1800); };
  refreshWbarOnTouch();
}
function refreshWbarOnTouch() { updateWbar(); }
