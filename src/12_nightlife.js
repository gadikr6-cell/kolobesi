/* ================= NEONOV: night club, strip club, street walkers ================= */
DZONES.night = { name: 'Neonov', color: '#ff2bd6', blocks: [[5, 1], [6, 1]] };
DISTRICT_AT['5,1'] = DISTRICT_AT['6,1'] = 'night';
SPECIAL['5,1'] = 'club'; SPECIAL['6,1'] = 'strip';
const NIGHT = { club: null, strip: null, tiles: [], ball: null, spots: [], prevStation: null, inside: null, beat: 0 };
const NEON = ['#ff2bd6', '#3ee6ff', '#c77dff', '#ffd23f', '#59e38f', '#ff3b5c'];

function neonMat(c) { return new THREE.MeshBasicMaterial({ color: c }); }
function buildHall(cx, cz, name, signBg, signFg) {
  const B = new Batches();
  const hw = 15, hd = 12, h = 7, x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd;
  const wallC = '#1b1620';
  B.box('solid', cx, CURB + h / 2, z1, 0, hw * 2, h, .5, wallC); addBox(x0, x1, z1 - .3, z1 + .3, h);
  for (const x of [x0, x1]) { B.box('solid', x, CURB + h / 2, cz, 0, .5, h, hd * 2, wallC); addBox(x - .3, x + .3, z0, z1, h); }
  for (const [a, b] of [[x0, cx - 5], [cx + 5, x1]]) { B.box('solid', (a + b) / 2, CURB + h / 2, z0, 0, b - a, h, .5, wallC); addBox(a, b, z0 - .3, z0 + .3, h); }
  B.box('solid', cx, CURB + h + .2, cz, 0, hw * 2 + .6, .4, hd * 2 + .6, '#121014');
  B.box('solid', cx, CURB + h - 1.2, z0, 0, 10, 2.4, .5, wallC);
  B.build();
  const dark = mesh(new THREE.PlaneGeometry(hw * 2, hd * 2), new THREE.MeshStandardMaterial({ color: '#141018', roughness: .4 }), false, true); dark.rotation.x = -Math.PI / 2; dark.position.set(cx, CURB + .006, cz); SCENE.add(dark);
  // neon sign + tubes over the entrance
  const sign = mesh(new THREE.PlaneGeometry(9, 2.2), new THREE.MeshBasicMaterial({ map: signTex(name, signBg, signFg) }), false); sign.position.set(cx, CURB + h + 1.6, z0 - .32); sign.rotation.y = Math.PI; SCENE.add(sign);
  for (let k = 0; k < 6; k++) { const tube = mesh(new THREE.BoxGeometry(.08, 4.6, .08), neonMat(NEON[k % NEON.length]), false); tube.position.set(cx - 7 + k * 2.8 * (k < 3 ? 1 : 1), CURB + 2.6, z0 - .3); if (k >= 3) tube.position.x = cx + 5.6 + (k - 3) * 1.3; else tube.position.x = cx - 9 + k * 1.3; SCENE.add(tube); }
  const strip = mesh(new THREE.BoxGeometry(hw * 2, .1, .1), neonMat(signFg), false); strip.position.set(cx, CURB + h - .05, z0 - .3); SCENE.add(strip);
  return { cx, cz, x0, x1, z0, z1, h };
}
function buildClub(cx, cz, rnd, trees) {
  floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 6);
  const H = buildHall(cx, cz, 'CLUB DISKOKOULE', '#140018', '#ff2bd6');
  // dance floor
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
    const m = new THREE.MeshBasicMaterial({ color: pick(NEON) }), t = mesh(dgeo('tile', () => new THREE.PlaneGeometry(2.3, 2.3)), m, false, false);
    t.rotation.x = -Math.PI / 2; t.position.set(cx - 9.6 + i * 2.4 + 1.2, CURB + .012, cz - 4 + j * 2.4); SCENE.add(t); NIGHT.tiles.push(m);
  }
  // disco ball + moving coloured lights
  const ball = mesh(new THREE.IcosahedronGeometry(.8, 2), new THREE.MeshStandardMaterial({ color: '#dfe6ee', metalness: 1, roughness: .15, flatShading: true }), false); ball.position.set(cx, CURB + 5.6, cz + 1); SCENE.add(ball); NIGHT.ball = ball;
  const cord = mesh(new THREE.CylinderGeometry(.02, .02, 1.2, 4), mat('#111'), false); cord.position.set(cx, CURB + 6.6, cz + 1); SCENE.add(cord);
  // DJ booth, speakers, bar
  const B = new Batches();
  B.box('solid', cx, CURB + .6, cz + 10, 0, 6, 1.2, 1.4, '#222'); B.box('metal', cx - 1, CURB + 1.25, cz + 10, 0, 1.2, .1, .8, '#888'); B.box('metal', cx + 1, CURB + 1.25, cz + 10, 0, 1.2, .1, .8, '#888');
  for (const s of [-1, 1]) B.box('solid', cx + s * 5, CURB + 1.4, cz + 10.5, 0, 1.4, 2.8, 1.2, '#0c0c0e');
  B.box('solid', cx - 13, CURB + .55, cz, 0, 1.2, 1.1, 14, '#3a2414'); B.box('metal', cx - 13.4, CURB + 2, cz, 0, .2, 2, 12, '#555');
  B.build(); addBox(cx - 3, cx + 3, cz + 9.3, cz + 10.7, 1.2); addBox(cx - 13.6, cx - 12.4, cz - 7, cz + 7, 1.1);
  NIGHT.club = H;
  W.zones.unshift({ name: 'Club Diskokoule', x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1 });
  W.pois.push({ id: 'club', kind: 'zone', name: 'Club Diskokoule', x: cx, z: H.z0 - 3, r: 0, color: '#ff2bd6' });
}
function buildStrip(cx, cz, rnd, trees) {
  floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 6);
  const H = buildHall(cx, cz, 'KLUB TYČKA', '#1a0006', '#ff3b5c');
  const B = new Batches();
  B.box('solid', cx, CURB + .4, cz + 6, 0, 16, .8, 6, '#2a0a14');
  B.box('solid', cx, CURB + .4, cz + 1.5, 0, 3, .8, 4, '#2a0a14');
  for (let k = 0; k < 6; k++) B.box('solid', cx - 10 + k * 4, CURB + .45, cz - 6, 0, 1.2, .9, 1.2, '#5a1a2a');
  B.build();
  addRamp('box', cx, cz + 6, Math.PI / 2, { noMesh: true, p: { W: 6, L: 16, H: .8 } });
  addRamp('box', cx, cz + 1.5, 0, { noMesh: true, p: { W: 3, L: 4, H: .8 } });
  NIGHT.poles = [];
  for (const [x, z] of [[cx - 5, cz + 6], [cx, cz + 6], [cx + 5, cz + 6], [cx, cz + 1.5]]) {
    const pole = mesh(new THREE.CylinderGeometry(.05, .05, 6, 10), new THREE.MeshStandardMaterial({ color: '#e8e8ee', metalness: 1, roughness: .1 })); pole.position.set(x, CURB + .8 + 3, z); SCENE.add(pole);
    NIGHT.poles.push([x, z]); addCircle(x, z, .08, 7);
  }
  for (let k = 0; k < 5; k++) { const l = mesh(new THREE.BoxGeometry(.1, .1, 6), neonMat(NEON[k % 3]), false); l.position.set(cx - 8 + k * 4, CURB + 6.7, cz + 4); SCENE.add(l); }
  NIGHT.strip = H;
  W.zones.unshift({ name: 'Klub Tyčka', x0: H.x0, x1: H.x1, z0: H.z0, z1: H.z1 });
  W.pois.push({ id: 'strip', kind: 'zone', name: 'Klub Tyčka', x: cx, z: H.z0 - 3, r: 0, color: '#ff3b5c' });
}
const _bs2 = buildSpecial;
buildSpecial = function (kind, cx, cz, rnd, trees) {
  if (kind === 'club') return buildClub(cx, cz, rnd, trees);
  if (kind === 'strip') return buildStrip(cx, cz, rnd, trees);
  return _bs2(kind, cx, cz, rnd, trees);
};

/* ---------- people ---------- */
const NSAY = {
  street: ['Ahoj fešáku, svezeš mě?', 'Pěkná koloběžka, zlato!', 'Za dvě stovky ti zamávám!', 'Hledáš společnost, miláčku?', 'Dneska mám slevu na úsměvy!', 'Nejezdi tak rychle, zlatíčko!', 'Ty máš ale helmu, frajere!'],
  bouncer: ['Dneska jen VIP!', 'Boty máš v pořádku, pojď dál.', 'S koloběžkou dovnitř? No dobře, jsi borec.', 'Žádné rvačky, jasný?'],
  pole: ['Hoď mi stovku!', 'Tohle je umění, ne?', 'Babička taky umí!', 'Točím se jak kolotoč!', 'Bez rukou, koukej!'],
  audience: ['Bravooo!', 'Přídavek!', 'Tady máš stovku!', 'Ještě jednou!', 'Tak tohle je kultura!'],
  dancer: ['Jůůů!', 'Tohle je moje písnička!', 'Pojď tancovat!', 'DJ, přidej basy!', 'Nejlepší párty v Praze!'],
};
const NIGHT_TYPES = { street: 1, bouncer: 1, pole: 1, audience: 1, dancer: 1 };
function recolorTop(ch, col, shiny) { const torso = ch.spine.children[0]; if (torso && torso.isMesh) torso.material = new THREE.MeshStandardMaterial({ color: col, roughness: shiny ? .25 : .7, metalness: shiny ? .3 : 0 }); }
function addNightPed(type, look, x, z, extra = {}) {
  const ch = buildCharacter(look, true); SCENE.add(ch.root);
  const p = Object.assign({ ch, type, female: look.body === 'f' || look.body === 'of', old: look.body[0] === 'o', cx: x, cz: z, ring: 20, s: 0, dir: 1, sp: 1, state: 'walk', t: Math.random() * 5, phase: Math.random() * 6, x, z, yaw: 0, tyaw: 0, hx: x, hz: z, hy: 0, vy: 0, bx0: x - 30, bx1: x + 30, bz0: z - 30, bz1: z + 30 }, extra);
  W.peds.push(p); return { p, ch };
}
function spawnNightPeds() {
  const r = mulberry(6969), scale = IS_TOUCH ? .6 : 1;
  const C = NIGHT.club, S = NIGHT.strip; if (!C || !S) return;
  // club crowd
  for (let k = 0; k < Math.round(16 * scale); k++) { const L = randomLook(r); L.helmet = 'none'; const { ch } = addNightPed('dancer', L, C.cx - 8 + r() * 16, C.cz - 3 + r() * 9, { yaw: r() * 6 }); recolorTop(ch, pick(NEON, r), r() < .4); }
  addNightPed('bouncer', Object.assign(randomLook(r), { body: 'm', top: 'leather', bottom: 'black', acc: 'shades', helmet: 'none', hair: 'bald' }), C.cx + 6, C.z0 - 1.6, { yaw: Math.PI }).ch.spine.scale.set(1.3, 1.05, 1.4);
  // strip club: pole dancers (one grandma, one zombie, one buff guy) + audience
  const looks = [
    { body: 'f', hair: 'long', hairColor: 8 }, { body: 'of', hair: 'bun', hairColor: 6 }, { body: 'f', hair: 'pony', hairColor: 4, skinHex: '#8fa38a' }, { body: 'm', hair: 'buzz', hairColor: 0 },
  ];
  NIGHT.poles.forEach(([x, z], k) => {
    const L = Object.assign(randomLook(r), looks[k % looks.length], { top: 'tee', bottom: 'shorts', shoes: k % 2 ? 'aj1' : 'tn', helmet: 'none', tattoo: k === 3 ? 'tribal' : 'none' });
    const { ch } = addNightPed('pole', L, x, z, { px: x, pz: z, phase: k * 1.7 });
    recolorTop(ch, ['#ff2bd6', '#ffd23f', '#3ee6ff', '#111111'][k % 4], true);
    if (k === 3) { ch.spine.scale.set(1.25, 1.04, 1.35); for (const a of ch.arms) a.up.scale.set(1.5, 1, 1.5); }
  });
  for (let k = 0; k < Math.round(8 * scale); k++) addNightPed('audience', Object.assign(randomLook(r), { helmet: 'none' }), S.cx - 10 + (k % 6) * 4, S.cz - 6 - 1.2, { yaw: 0 });
  // street walkers along both blocks
  for (let k = 0; k < Math.round(10 * scale); k++) {
    const [i, j] = DZONES.night.blocks[k % 2], cx = blockCenter(i), cz = blockCenter(j), e = BLOCK / 2 - 1.6;
    const side = k % 4, t = (r() - .5) * 46;
    const x = cx + (side < 2 ? t : side === 2 ? e : -e), z = cz + (side < 2 ? (side ? e : -e) : t);
    const male = r() < .2;
    const L = Object.assign(randomLook(r), { body: male ? 'm' : 'f', hair: male ? 'mohawk' : pick(['long', 'pony', 'afro', 'bun'], r), hairColor: pick([8, 9, 11, 4, 0], r), top: 'tee', bottom: 'shorts', shoes: pick(['aj1', 'tn', 'af1'], r), acc: pick(['shades', 'chain', 'none'], r), helmet: 'none' });
    const { ch } = addNightPed('street', L, x, z, { yaw: Math.atan2(cx - x, cz - z) + Math.PI });
    recolorTop(ch, pick(['#ff2bd6', '#c8102e', '#ffd23f', '#111111', '#c77dff'], r), true);
  }
}
const _sdp = spawnDistrictPeds;
spawnDistrictPeds = function () { _sdp(); spawnNightPeds(); };

const _usp = updateSpecialPed;
updateSpecialPed = function (p, dt, dpl, t) {
  if (!NIGHT_TYPES[p.type] || (p.state !== 'walk' && p.state !== 'flee')) return _usp(p, dt, dpl, t);
  if (p.state === 'flee') { p.state = 'walk'; }
  const R = p.ch.root, c = p.ch; if (!R.visible) return;
  let y = baseAt(p.x, p.z), pitch = 0;
  const near = dpl < 9 && !p.bubble && Math.random() < dt * .3;
  p.x += (p.hx - p.x) * Math.min(1, dt * .5); p.z += (p.hz - p.z) * Math.min(1, dt * .5);
  if (p.type === 'pole') {
    const a = t * 1.3 + p.phase, climb = Math.max(0, Math.sin(t * .45 + p.phase)) * 1.4;
    p.x = p.px + Math.sin(a) * .32; p.z = p.pz + Math.cos(a) * .32; p.yaw = a + Math.PI / 2; y = CURB + .8 + climb;
    c.arms[1].up.rotation.set(-2.9, 0, .25); c.arms[1].el.rotation.set(-.2, 0, 0);
    c.arms[0].up.rotation.set(-1.2 + Math.sin(t * 2) * .5, 0, -1.1); c.arms[0].el.rotation.set(-.6, 0, 0);
    c.legs[0].hp.rotation.set(climb > .2 ? -1.1 : -.2, 0, -.2); c.legs[0].kn.rotation.set(climb > .2 ? 1.6 : .3, 0, 0);
    c.legs[1].hp.rotation.set(climb > .2 ? .4 : .1, 0, .15); c.legs[1].kn.rotation.set(.2, 0, 0);
    c.hips.rotation.z = Math.sin(t * 3) * .15; pitch = -.15;
    if (Math.random() < dt * .4) for (let k = 0; k < 6; k++) emit(PFX.norm, p.x + (Math.random() - .5) * 2, y + 2, p.z - 2, (Math.random() - .5) * 2, 1 + Math.random() * 2, 2 + Math.random() * 2, 2, .14, '#3fae4a', 3);
    if (near) say(p, pick(NSAY.pole));
  } else if (p.type === 'street') {
    const s = Math.sin(t * 1.6 + p.phase);
    c.hips.rotation.z = s * .14; c.spine.rotation.set(.02, 0, -s * .1);
    c.arms[0].up.rotation.set(0, 0, -.5); c.arms[0].el.rotation.set(-1.8, 0, 0);
    c.arms[1].up.rotation.set(dpl < 8 ? -2.6 + Math.sin(t * 8) * .3 : .1, 0, dpl < 8 ? .4 : .15); c.arms[1].el.rotation.set(-.2, 0, 0);
    c.legs[0].hp.rotation.set(0, 0, -.05); c.legs[1].hp.rotation.set(-.15, 0, .12); c.legs[1].kn.rotation.set(.35, 0, 0);
    if (dpl < 14) p.yaw += angDiff(p.yaw, Math.atan2(P.x - p.x, P.z - p.z)) * dt * 2;
    if (near) { say(p, pick(NSAY.street)); }
  } else if (p.type === 'bouncer') {
    c.arms.forEach((a, i) => { a.up.rotation.set(-.6, 0, (i ? 1 : -1) * .5); a.el.rotation.set(-1.9, 0, 0); });
    if (dpl < 12) p.yaw += angDiff(p.yaw, Math.atan2(P.x - p.x, P.z - p.z)) * dt * 2;
    if (near) say(p, pick(NSAY.bouncer));
  } else if (p.type === 'audience') {
    const s = Math.sin(t * 5 + p.phase);
    c.arms[1].up.rotation.set(-2.5 + s * .3, 0, .3); c.arms[1].el.rotation.set(-.3, 0, 0); c.arms[0].up.rotation.set(-.4, 0, -.2);
    if (Math.random() < dt * .5) emit(PFX.norm, p.x, y + 2.1, p.z, (Math.random() - .5), 2 + Math.random() * 2, 3 + Math.random() * 2, 1.6, .14, '#3fae4a', 4);
    if (near) say(p, pick(NSAY.audience));
  } else if (p.type === 'dancer') { dance(p, t); y += Math.abs(Math.sin(t * 6 + p.phase)) * .18; if (near) say(p, pick(NSAY.dancer)); }
  R.rotation.order = 'YXZ'; R.rotation.set(pitch, p.yaw, 0); R.position.set(p.x, y, p.z);
};

/* ---------- lights, music & disco floor ---------- */
function updateNightlife(dt, t) {
  if (!NIGHT.club) return;
  const C = NIGHT.club, S = NIGHT.strip;
  const nearC = Math.hypot(P.x - C.cx, P.z - C.cz) < 120;
  if (nearC) {
    NIGHT.beat -= dt; if (NIGHT.beat <= 0) { NIGHT.beat = .45; for (const m of NIGHT.tiles) m.color.set(pick(NEON)); }
    if (NIGHT.ball) NIGHT.ball.rotation.y += dt * 1.2;
  }
  const inside = (P.x > C.x0 && P.x < C.x1 && P.z > C.z0 && P.z < C.z1) ? 'club' : (P.x > S.x0 && P.x < S.x1 && P.z > S.z0 && P.z < S.z1) ? 'strip' : null;
  if (districtAt(P.x, P.z) === 'night') {
    const hall = inside === 'strip' ? S : C;
    NIGHTLIGHTS.forEach((L, i) => { const a = t * 1.5 + i; L.position.set(hall.cx + Math.sin(a) * 8, CURB + 5, hall.cz + Math.cos(a * .7) * 6); L.color.set(NEON[(i + Math.floor(t * 2)) % NEON.length]); L.intensity = 2.4; L.distance = 22; });
  }
  if (inside !== NIGHT.inside && RADIO.ctx) {
    if (inside && NIGHT.inside === null) NIGHT.prevStation = RADIO.idx;
    if (inside === 'club') { RADIO.tune(STATIONS.findIndex(s => s.id === 'techno'), true); showRadio('Club Diskokoule', 'DJ hraje techno až do rána', '#ff2bd6'); }
    else if (inside === 'strip') { RADIO.tune(STATIONS.findIndex(s => s.id === 'trap'), true); showRadio('Klub Tyčka', 'Trap City 808 na plné pecky', '#ff3b5c'); }
    else if (NIGHT.prevStation !== null) { RADIO.tune(NIGHT.prevStation, true); }
    RADIO.setVol(inside ? Math.min(1, SETTINGS.radioVol * 1.6) : SETTINGS.radioVol);
  }
  NIGHT.inside = inside;
}
const _bd = buildDistricts;
buildDistricts = function () { _bd(); for (const n of ['Klub Tyčka', 'Club Diskokoule']) { const i = W.zones.findIndex(z => z.name === n); if (i > 0) W.zones.unshift(W.zones.splice(i, 1)[0]); } };

/* ---------- street girls on every corner, flirty street dance ---------- */
const STREET_LOOK_COL = ['#ff2bd6', '#c8102e', '#ffd23f', '#111111', '#c77dff', '#3ee6ff'];
function streetLook(r, male) {
  return Object.assign(randomLook(r), { body: male ? 'm' : 'f', hair: male ? 'mohawk' : pick(['long', 'pony', 'afro', 'bun'], r), hairColor: pick([8, 9, 11, 4, 0, 6], r), top: 'tee', bottom: 'shorts', shoes: pick(['aj1', 'tn', 'af1'], r), acc: pick(['shades', 'chain', 'none'], r), helmet: 'none', tattoo: pick(['none', 'sleeveL', 'none'], r) });
}
function spawnStreetEverywhere() {
  const r = mulberry(4747);
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
    const k = SPECIAL[i + ',' + j];
    if (k && !k.startsWith('shop') && k !== 'plaza') continue;
    if (IS_TOUCH && (i + j) % 2) continue;
    const cx = blockCenter(i), cz = blockCenter(j), e = BLOCK / 2 - 2.2;
    const corners = [[1, 1], [-1, -1], [1, -1], [-1, 1]];
    const n = IS_TOUCH ? 1 : 1 + (r() < .5 ? 1 : 0);
    for (let q = 0; q < n; q++) {
      const [sx, sz] = corners[(i * 3 + j + q * 2) % 4], x = cx + sx * e, z = cz + sz * e;
      const { ch } = addNightPed('street', streetLook(r, r() < .15), x, z, { yaw: Math.atan2(-sx, -sz) + Math.PI });
      recolorTop(ch, pick(STREET_LOOK_COL, r), true);
    }
  }
}
const _snp = spawnNightPeds;
spawnNightPeds = function () { _snp(); spawnStreetEverywhere(); };

const DANCE = { p: null, t: 0, cool: 0, prev: null };
const DSAY = ['Tohle je jen pro tebe, zlato!', 'Líbí se ti to?', 'Zadarmo, protože máš hezkou koloběžku!', 'Ještě jedno kolečko!', 'Jsi můj nejoblíbenější jezdec!'];
function startStreetDance(p) {
  DANCE.p = p; DANCE.t = 0; P.state = 'frozen'; P.V = 0;
  const a = P.yaw; p.hx = P.x + Math.sin(a) * 1.15; p.hz = P.z + Math.cos(a) * 1.15; p.x = p.hx; p.z = p.hz;
  toast('Taneček zdarma! Pohni se, až budeš chtít jet dál.', 'good');
  say(p, pick(DSAY));
  if (RADIO.ctx) { DANCE.prev = RADIO.idx; RADIO.tune(STATIONS.findIndex(s => s.id === 'gfunk'), true); showRadio('Taneček', 'West Coast Radio', '#ff2bd6'); }
}
function endStreetDance() {
  if (!DANCE.p) return;
  DANCE.p.hx = DANCE.p.ox !== undefined ? DANCE.p.ox : DANCE.p.hx; DANCE.p.hz = DANCE.p.oz !== undefined ? DANCE.p.oz : DANCE.p.hz;
  DANCE.p = null; DANCE.cool = 6; if (P.state === 'frozen' && UI.mode === 'play') P.state = 'ground';
  if (RADIO.ctx && DANCE.prev !== null) RADIO.tune(DANCE.prev, true);
}
function updateStreetDance(dt, t) {
  DANCE.cool -= dt;
  if (UI.mode !== 'play') return;
  if (DANCE.p) {
    DANCE.t += dt;
    const i = rawInput();
    if (DANCE.t > 1 && (i.f || i.b || i.jump || i.l || i.r || Math.abs(i.ax) > .3 || DANCE.t > 12)) { endStreetDance(); return; }
    if (Math.random() < dt * 6) emit(PFX.add, DANCE.p.x + (Math.random() - .5), 1.4 + Math.random(), DANCE.p.z + (Math.random() - .5), 0, .8, 0, 1.2, .18, '#ff4fa8', -.4);
    if (Math.random() < dt * .25) say(DANCE.p, pick(DSAY));
    return;
  }
  if (DANCE.cool > 0 || P.state !== 'ground' || Math.abs(P.V) > 1.6) return;
  for (const p of W.peds) {
    if (p.type !== 'street' || p.state !== 'walk') continue;
    if (Math.abs(p.x - P.x) < 1.9 && Math.abs(p.z - P.z) < 1.9) { p.ox = p.hx; p.oz = p.hz; startStreetDance(p); break; }
  }
}
const _usp2 = updateSpecialPed;
updateSpecialPed = function (p, dt, dpl, t) {
  if (p !== DANCE.p || p.state !== 'walk') return _usp2(p, dt, dpl, t);
  const R = p.ch.root, c = p.ch, s = Math.sin(t * 3), u = DANCE.t;
  p.x += (p.hx - p.x) * Math.min(1, dt * 4); p.z += (p.hz - p.z) * Math.min(1, dt * 4);
  const face = Math.atan2(P.x - p.x, P.z - p.z), spin = (u % 6) > 4.4 ? ((u % 6) - 4.4) / 1.6 * TAU : 0;
  p.yaw = face + spin;
  const squat = Math.max(0, Math.sin(t * 1.5)) * .35;
  c.hips.rotation.z = s * .2; c.spine.rotation.set(.05 + Math.sin(t * 1.5) * .12, 0, -s * .14);
  c.arms[0].up.rotation.set(-2.8 + Math.sin(t * 3 + 1) * .3, 0, -.35); c.arms[1].up.rotation.set(-2.6 + Math.sin(t * 3) * .3, 0, .35);
  c.arms[0].el.rotation.set(-.8, 0, 0); c.arms[1].el.rotation.set(-.6, 0, 0);
  c.legs.forEach((l, i) => { l.hp.rotation.set(-squat * 1.2, 0, (i ? 1 : -1) * .12); l.kn.rotation.set(squat * 2.2, 0, 0); });
  R.rotation.order = 'YXZ'; R.rotation.set(0, p.yaw, 0); R.position.set(p.x, baseAt(p.x, p.z) - squat * .3, p.z);
};

/* ---------- strip-club entrances all over the city (lead into Klub Tyčka) ---------- */
function buildStripDoors() {
  const r = mulberry(1212); let n = 0;
  for (let i = 0; i < NB && n < 8; i++) for (let j = 0; j < NB && n < 8; j++) {
    if (SPECIAL[i + "," + j] || DISTRICT_AT[i + "," + j] || (i * 7 + j * 3) % 3) continue;
    const cx = blockCenter(i), cz = blockCenter(j), x = cx + (r() - .5) * 20, z = cz - BLOCK / 2 + 1.6;
    for (const s of [-1, 1]) { const post = mesh(new THREE.BoxGeometry(.18, 3.4, .18), neonMat(s < 0 ? '#ff2bd6' : '#3ee6ff'), false); post.position.set(x + s * 1.8, CURB + 1.7, z); SCENE.add(post); }
    const sign = mesh(new THREE.PlaneGeometry(4.2, 1.1), new THREE.MeshBasicMaterial({ map: signTex('KLUB TYČKA ' + (n + 2), '#1a0006', '#ff3b5c'), side: THREE.DoubleSide }), false); sign.position.set(x, CURB + 3.8, z); SCENE.add(sign);
    addMarker(x, z - 1.6, '#ff2bd6');
    W.pois.push({ id: 'sd' + n, kind: 'stripdoor', name: 'Strip klub — vstoupit', short: 'Klub Tyčka ' + (n + 2), x, z: z - 1.6, r: 2.6, color: '#ff3b5c' });
    n++;
  }
}
const _bd2 = buildDistricts;
buildDistricts = function () { _bd2(); buildStripDoors(); };
const _usePoi = usePoi;
usePoi = function (p) {
  if (p.kind === 'stripdoor' && NIGHT.strip) { respawn({ x: NIGHT.strip.cx, z: NIGHT.strip.z0 + 3, yaw: 0 }); toast('Klub Tyčka', 'good'); return; }
  return _usePoi(p);
};

/* ---------- open-top party bus ---------- */
const BUSES = [];
function buildPartyBus(r) {
  const g = new THREE.Group();
  const pink = new THREE.MeshStandardMaterial({ color: '#ff2bd6', roughness: .35, metalness: .3 }), dark = carMats().glass, white = mat('#f2efe8', .5);
  const L = 11, Wd = 2.5;
  const low = mesh(new THREE.BoxGeometry(Wd, 1.6, L), pink); low.position.y = 1.15; g.add(low);
  const win = mesh(new THREE.BoxGeometry(Wd + .02, .9, L - .6), dark); win.position.y = 2.25; g.add(win);
  const deck = mesh(new THREE.BoxGeometry(Wd, .25, L), white); deck.position.y = 2.82; g.add(deck);
  for (const s of [-1, 1]) { const rail = mesh(new THREE.BoxGeometry(.06, .06, L), neonMat('#ffd23f'), false); rail.position.set(s * Wd / 2, 3.85, 0); g.add(rail); for (let k = -5; k <= 5; k += 1.25) { const po = mesh(dgeo('buspost', () => new THREE.BoxGeometry(.05, 1, .05)), mat('#ccc', .3, .8), false); po.position.set(s * Wd / 2, 3.35, k); g.add(po); } }
  for (const x of [-1, 1]) for (const z of [-3.6, 3.6]) { const w = mesh(dgeo('buswheel', () => { const c = new THREE.CylinderGeometry(.5, .5, .35, 16); c.rotateZ(Math.PI / 2); return c; }), carMats().tire); w.position.set(x * 1.1, .5, z); g.add(w); }
  const sign = mesh(new THREE.PlaneGeometry(6, .9), new THREE.MeshBasicMaterial({ map: signTex('PÁRTY BUS', '#140018', '#ffd23f'), side: THREE.DoubleSide }), false); sign.position.set(Wd / 2 + .02, 1.3, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
  const s2 = sign.clone(); s2.position.x = -Wd / 2 - .02; s2.rotation.y = -Math.PI / 2; g.add(s2);
  const hl = mesh(new THREE.BoxGeometry(1.8, .2, .05), carMats().hl, false); hl.position.set(0, .8, L / 2 + .02); g.add(hl);
  const riders = [];
  for (let k = 0; k < (IS_TOUCH ? 4 : 7); k++) {
    const ch = buildCharacter(streetLook(r, r() < .12), true); recolorTop(ch, pick(STREET_LOOK_COL, r), true);
    ch.root.position.set((k % 2 ? .55 : -.55), 2.95, -4.2 + k * 1.3); ch.root.rotation.y = (k % 2 ? 1 : -1) * Math.PI / 2; g.add(ch.root); riders.push({ ch, ph: r() * 6 });
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  SCENE.add(g);
  return { g, riders };
}
function spawnBuses() {
  const r = mulberry(5150);
  for (const [road, dir, t0] of [[2, 1, -200], [6, -1, 100], [3, 1, 120]]) {
    if (IS_TOUCH && road === 3) continue;
    const b = buildPartyBus(r); b.line = -HALF + road * CELL + dir * 3.6; b.dir = dir; b.t = t0; b.sp = 9; b.cur = 9; b.honk = 0; BUSES.push(b);
  }
}
function updateBuses(dt, t) {
  for (const b of BUSES) {
    const dx = P.x - b.t, dz = P.z - b.line, along = dx * b.dir;
    let target = b.sp;
    if (along > 5 && along < 16 && Math.abs(dz) < 2 && UI.mode === 'play') { target = 0; if (b.honk <= 0) { AUDIO.horn(); b.honk = 3; } }
    b.honk -= dt;
    b.cur += clamp(target - b.cur, -8 * dt, 3 * dt);
    b.t += b.dir * b.cur * dt; if (b.t > HALF + 15) b.t = -HALF - 15; if (b.t < -HALF - 15) b.t = HALF + 15;
    b.g.position.set(b.t, 0, b.line); b.g.rotation.y = b.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const vis = Math.hypot(dx, dz) < 200; b.g.visible = vis;
    if (vis && Math.hypot(dx, dz) < 70) for (const rd of b.riders) {
      const c = rd.ch, s = Math.sin(t * 4 + rd.ph);
      c.arms[0].up.rotation.set(-2.7 + s * .3, 0, -.4); c.arms[1].up.rotation.set(-2.5 - s * .3, 0, .4);
      c.hips.rotation.z = s * .18; c.legs.forEach((l, i) => l.hp.rotation.set(0, 0, (i ? 1 : -1) * .1));
      c.root.position.y = 2.95 + Math.abs(s) * .08;
    }
    if ((P.state === 'ground' || P.state === 'air' || P.state === 'grind') && Math.abs(along) < 5.8 && Math.abs(dz) < 1.4 && P.y < 2.9 && UI.mode === 'play') {
      if (P.state === 'air' && P.y > 2.4) { P.vy = Math.max(P.vy, 3); continue; }
      AUDIO.hit(); doBail('Srazil tě párty bus!');
      if (P.state === 'bail' && P.bail) { P.bail.vx = b.dir * (b.cur + 3); P.bail.vy = 5; } else { P.z += Math.sign(dz || 1) * .9; }
    }
  }
}
