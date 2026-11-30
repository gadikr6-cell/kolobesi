/* ================= DZONES, ANIMALS, FIRE, SUPERPOWERS ================= */
const DZONES = {
  zombie: { name: 'Kokotizmy', color: '#7bd35a', blocks: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  idiot: { name: 'Kokotismus', color: '#ffd23f', blocks: [[2, 0], [3, 0], [4, 0]] },
  gym: { name: 'Přepleskov', color: '#ff8a1f', blocks: [[5, 0], [6, 0], [7, 0]] },
  rich: { name: 'Pičusové', color: '#e8c35a', blocks: [[6, 6], [7, 6], [6, 7], [7, 7]] },
  women: { name: 'Kundy', color: '#ff7ad9', blocks: [[4, 6], [3, 7], [4, 7]] },
  dead: { name: 'Hovňousov', color: '#b9b9c8', blocks: [[7, 2], [7, 3]] },
  zoo: { name: 'Čuránkov', color: '#59e38f', blocks: [[0, 6], [0, 7], [1, 7]] },
  fire: { name: 'Chcanka', color: '#ff3b2a', blocks: [[0, 3], [0, 4], [1, 4]] },
};
const DISTRICT_AT = {};
for (const [id, d] of Object.entries(DZONES)) for (const [i, j] of d.blocks) DISTRICT_AT[i + ',' + j] = id;
SPECIAL['7,2'] = SPECIAL['7,3'] = 'cemetery';
SPECIAL['0,6'] = SPECIAL['0,7'] = SPECIAL['1,7'] = 'zoo';
function districtAt(x, z) { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return DISTRICT_AT[i + ',' + j] || null; }

/* ---------- special blocks ---------- */
function buildCemetery(cx, cz, rnd, trees) {
  floorPlane(cx, cz, BLOCK - 4, BLOCK - 4, TEX.grass, 6);
  floorPlane(cx, cz, 4, BLOCK - 4, TEX.sidewalk, 4, CURB + .008);
  const B = new Batches();
  for (let gx = -24; gx <= 24; gx += 4) for (let gz = -24; gz <= 24; gz += 3.4) {
    if (Math.abs(gx) < 3.5) continue;
    const x = cx + gx + (rnd() - .5) * .6, z = cz + gz, st = ['#8d8a84', '#6f6c68', '#a9a59c', '#4a4846'][Math.floor(rnd() * 4)];
    if (rnd() < .5) { B.box('solid', x, CURB + .55, z, (rnd() - .5) * .15, .7, 1.1, .16, st); }
    else { B.box('solid', x, CURB + .75, z, 0, .14, 1.5, .14, st); B.box('solid', x, CURB + 1.15, z, 0, .7, .14, .14, st); }
    B.box('solid', x, CURB + .06, z + .9, 0, .9, .12, 1.6, '#5a4a3a');
    addCircle(x, z, .25, 1.6);
  }
  // chapel
  B.box('solid', cx, CURB + 3, cz - 27, 0, 6, 6, 4, '#c9c1b0'); B.box('solid', cx, CURB + 8, cz - 27, 0, 1.4, 4, 1.4, '#c9c1b0');
  B.box('solid', cx, CURB + 10.6, cz - 27, 0, .2, 1.4, .2, '#3a3a3a'); B.box('solid', cx, CURB + 10.8, cz - 27, 0, .8, .2, .2, '#3a3a3a');
  addBox(cx - 3, cx + 3, cz - 29, cz - 25, 8);
  B.build();
  for (let k = 0; k < 14; k++) { const x = cx + (rnd() - .5) * 56, z = cz + (rnd() - .5) * 56; if (Math.abs(x - cx) < 3) continue; trees.push([x, z, 1.2]); addCircle(x, z, .3, 8); }
  W.zones.unshift({ name: DZONES.dead.name, x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
}
function buildZoo(cx, cz, rnd, trees) {
  floorPlane(cx, cz, BLOCK - 4, BLOCK - 4, TEX.grass, 6);
  const B = new Batches();
  for (let k = 0; k < 8; k++) { const x = cx + (rnd() - .5) * 50, z = cz + (rnd() - .5) * 50; B.add('solid', dgeo('rock', () => new THREE.IcosahedronGeometry(1, 0)), MX(x, CURB + .4, z, rnd() * 6, 1 + rnd(), .7 + rnd() * .6, 1 + rnd()), '#7a7670'); addCircle(x, z, 1.2, 1.2); }
  B.build();
  for (let k = 0; k < 18; k++) { const x = cx + (rnd() - .5) * 56, z = cz + (rnd() - .5) * 56; trees.push([x, z, 1 + rnd() * .6]); addCircle(x, z, .35, 9); }
  const pond = mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshStandardMaterial({ color: '#2f6f8f', roughness: .1 }), false, true); pond.rotation.x = -Math.PI / 2; pond.position.set(cx - 12, CURB + .02, cz + 10); SCENE.add(pond);
  W.water.push({ x: cx - 12, z: cz + 10, r: 5 });
}
const _bs = buildSpecial;
buildSpecial = function (kind, cx, cz, rnd, trees) {
  if (kind === 'cemetery') return buildCemetery(cx, cz, rnd, trees);
  if (kind === 'zoo') return buildZoo(cx, cz, rnd, trees);
  return _bs(kind, cx, cz, rnd, trees);
};

/* ---------- district dressing after the city is built ---------- */
const FIRES = [];
function buildDistricts() {
  const rnd = mulberry(606);
  for (const [id, d] of Object.entries(DZONES)) {
    let sx = 0, sz = 0;
    for (const [i, j] of d.blocks) { const cx = blockCenter(i), cz = blockCenter(j); sx += cx; sz += cz; if (id !== 'dead' && id !== 'zoo') W.zones.unshift({ name: d.name, x0: cx - 40, x1: cx + 40, z0: cz - 40, z1: cz + 40 }); else W.zones.unshift({ name: d.name, x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 }); }
    W.pois.push({ id: 'd_' + id, kind: 'zone', name: d.name, x: sx / d.blocks.length, z: sz / d.blocks.length + 8, r: 0, color: d.color });
  }
  // fire district: fire spots along the sidewalks + burnt cars + scorch marks
  const B = new Batches();
  for (const [i, j] of DZONES.fire.blocks) {
    const cx = blockCenter(i), cz = blockCenter(j);
    for (let k = 0; k < 7; k++) {
      const side = k % 4, t = (rnd() - .5) * 44, e = BLOCK / 2 - 3.5;
      const x = cx + (side < 2 ? t : side === 2 ? e : -e), z = cz + (side < 2 ? (side ? e : -e) : t);
      FIRES.push({ x, z, y: CURB, s: .8 + rnd() * .8 });
      B.add('ao', PLANE(), MX(x, CURB + .015, z, rnd() * 6, 4.5, 4.5, 1, -Math.PI / 2), '#000');
    }
    for (let k = 0; k < 2; k++) {
      const x = cx + (rnd() - .5) * 30, z = cz + BLOCK / 2 + 6.6 * (rnd() < .5 ? 1 : -1) * 0 + 6.6;
      const car = buildCar2('#1b1a19'); car.position.set(cx - 12 + k * 18, 0, cz - BLOCK / 2 - ROAD / 2 + 6.6); car.rotation.y = Math.PI / 2; SCENE.add(car); addBox(car.position.x - 2.2, car.position.x + 2.2, car.position.z - .9, car.position.z + .9, 1.4);
      FIRES.push({ x: car.position.x, z: car.position.z, y: .8, s: 1.6 });
    }
  }
  B.build();
}
function updateFires(dt) {
  if (!FIRES.length) return;
  const near = FIRES.filter(f => Math.abs(f.x - P.x) < 140 && Math.abs(f.z - P.z) < 140);
  for (const f of near) {
    const n = Math.random() < dt * 40 * f.s ? 2 : 0;
    for (let k = 0; k < n; k++) emit(PFX.add, f.x + (Math.random() - .5) * f.s, f.y + Math.random() * .4, f.z + (Math.random() - .5) * f.s, (Math.random() - .5) * .6, 2 + Math.random() * 2.5, (Math.random() - .5) * .6, .5 + Math.random() * .5, .5 * f.s + Math.random() * .4, Math.random() < .5 ? '#ff7a1a' : '#ffc23a', -1, -.4);
    if (Math.random() < dt * 5) emit(PFX.norm, f.x, f.y + 1.5, f.z, (Math.random() - .5) * .5, 2.2 + Math.random(), (Math.random() - .5) * .5, 3.5, 1.2, '#3a3634', -.2, 1.6);
    if (Math.hypot(f.x - P.x, f.z - P.z) < 1.2 * f.s + .5 && P.y < f.y + 2) { if (!(P.onFire > 0)) toast('Hoříš! Ale jsi nesmrtelný.', 'info'); P.onFire = 3; }
  }
  // flickering fire light near the player
  if (districtAt(P.x, P.z) === 'fire' && near.length) {
    near.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z));
    NIGHTLIGHTS.forEach((L, i) => { const f = near[i % near.length]; L.position.set(f.x, f.y + 2, f.z); L.color.set('#ff7a2a'); L.intensity = 1.6 + Math.random() * .8; L.distance = 16; });
  } else NIGHTLIGHTS.forEach(L => { L.intensity = SKY.night * 2.2; L.color.set('#ffb860'); });
  if (P.onFire > 0) { P.onFire -= dt; for (let k = 0; k < 2; k++) emit(PFX.add, P.x + (Math.random() - .5) * .5, P.y + .5 + Math.random() * 1.2, P.z + (Math.random() - .5) * .5, 0, 2 + Math.random() * 2, 0, .45, .45, Math.random() < .5 ? '#ff7a1a' : '#ffc23a', -1, -.4); }
}

/* ---------- animals ---------- */
const ANIMALS = {
  pes: { L: .7, H: .32, Wd: .26, leg: .38, head: .2, col: '#8a5a32', say: 'Haf haf!' },
  kocka: { L: .45, H: .2, Wd: .17, leg: .22, head: .14, col: '#d9822b', say: 'Mňau!' },
  prase: { L: .9, H: .45, Wd: .45, leg: .25, head: .26, col: '#f2a6a6', say: 'Kvik!' },
  krava: { L: 1.7, H: .8, Wd: .65, leg: .7, head: .38, col: '#f2f0ea', spots: '#111', say: 'Búúú!' },
  kun: { L: 1.6, H: .65, Wd: .5, leg: .95, head: .4, col: '#5a3a22', neck: 1, say: 'Íhahá!' },
  jelen: { L: 1.2, H: .5, Wd: .38, leg: .8, head: .3, col: '#9a6a3a', neck: 1, antlers: 1, say: '…' },
  medved: { L: 1.5, H: .9, Wd: .8, leg: .5, head: .45, col: '#4a3020', say: 'Vrrr!' },
  slepice: { L: .3, H: .25, Wd: .22, leg: .16, head: .11, col: '#f4efe4', biped: 1, say: 'Kokodák!' },
};
function buildAnimal(kind) {
  const A = ANIMALS[kind], m = mat(A.col, .85), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const torso = mesh(geo('an_body', () => new THREE.SphereGeometry(.5, 14, 10)), m); torso.scale.set(A.Wd, A.H, A.L); torso.position.y = A.leg + A.H * .45; body.add(torso);
  if (A.spots) for (let k = 0; k < 5; k++) { const sp = mesh(geo('an_spot', () => new THREE.SphereGeometry(.5, 8, 6)), mat(A.spots, .9), false); sp.scale.set(A.Wd * .5, A.H * .4, A.L * .3); sp.position.set((k % 2 ? 1 : -1) * A.Wd * .3, A.leg + A.H * (.4 + (k % 3) * .1), (k / 5 - .4) * A.L); body.add(sp); }
  const legs = [];
  const lp = A.biped ? [[-.06, 0], [.06, 0]] : [[-A.Wd * .3, A.L * .32], [A.Wd * .3, A.L * .32], [-A.Wd * .3, -A.L * .32], [A.Wd * .3, -A.L * .32]];
  for (const [x, z] of lp) { const g = new THREE.Group(); g.position.set(x, A.leg, z); const l = mesh(geo('an_leg' + kind, () => limbGeo(A.leg * .13 + .015, A.leg * .1 + .01, A.leg, 8)), A.biped ? mat('#e8a020', .6) : m); g.add(l); body.add(g); legs.push(g); }
  const neck = new THREE.Group(); neck.position.set(0, A.leg + A.H * .6, A.L * .45); body.add(neck);
  const head = mesh(geo('an_head', () => new THREE.SphereGeometry(.5, 12, 10)), m); head.scale.set(A.head * .9, A.head * .9, A.head * 1.3); head.position.set(0, A.neck ? A.head * 1.4 : A.head * .3, A.head * .5); neck.add(head);
  if (A.neck) { const nk = mesh(geo('an_neck', () => new THREE.CylinderGeometry(.5, .5, 1, 8)), m); nk.scale.set(A.head * .5, A.head * 1.6, A.head * .5); nk.position.set(0, A.head * .7, A.head * .15); nk.rotation.x = .4; neck.add(nk); }
  for (const s of [-1, 1]) { const e = mesh(geo('an_eye', () => new THREE.SphereGeometry(.5, 8, 6)), mat('#111', .2), false); e.scale.setScalar(A.head * .14); e.position.set(s * A.head * .28, head.position.y + A.head * .12, head.position.z + A.head * .45); neck.add(e);
    if (!A.biped) { const ear = mesh(geo('an_ear', () => new THREE.ConeGeometry(.5, 1, 6)), m, false); ear.scale.set(A.head * .2, A.head * .35, A.head * .12); ear.position.set(s * A.head * .3, head.position.y + A.head * .45, head.position.z - A.head * .1); neck.add(ear); }
    if (A.antlers) { const an = mesh(geo('an_ant', () => new THREE.CylinderGeometry(.02, .03, .6, 5)), mat('#d8c8a0', .7), false); an.position.set(s * .12, head.position.y + .35, head.position.z - .05); an.rotation.z = s * -.5; neck.add(an); } }
  if (A.biped) { const beak = mesh(geo('an_beak', () => new THREE.ConeGeometry(.5, 1, 6)), mat('#e8a020', .6), false); beak.scale.set(.03, .06, .03); beak.rotation.x = Math.PI / 2; beak.position.set(0, head.position.y, head.position.z + A.head * .7); neck.add(beak); const cr = mesh(geo('an_comb', () => new THREE.BoxGeometry(.02, .05, .07)), mat('#d22a2a', .6), false); cr.position.set(0, head.position.y + A.head * .5, head.position.z); neck.add(cr); }
  const tail = mesh(geo('an_tail', () => limbGeo(.03, .015, .3, 6)), m, false); tail.position.set(0, A.leg + A.H * .7, -A.L * .48); tail.rotation.x = -.8; body.add(tail);
  root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return { root, spine: { children: [torso], userData: {} }, body, legs, neck, tail, face: null, arms: [], animal: kind };
}

/* ---------- district people ---------- */
const SAY = {
  zombie: ['Mozkyyy…', 'Uaaargh…', 'Hladový…', 'Brrrrr…'],
  gym: ['Kolik zvedáš?', 'Den nohou se nevynechává!', 'Protein!', 'Ještě jedno opakování!', 'Bez bolesti není růst!', 'Sleduj ten biceps!'],
  rich: ['Peníze nejsou problém.', 'Můj řidič je na dovolené.', 'Koupím si celou ulici.', 'Tohle je moje třetí jachta.', 'Chudoba? Neznám.'],
  women: ['Ahoj!', 'Pěkná koloběžka!', 'Jedeš na kafe?', 'Tady jsou jen holky!', 'Dávej pozor, kam jedeš!'],
  idiot: ['Kde je tady moře?', 'Jsem tučňák!', 'Kolik je hodin? Modrá!', 'Neviděl jsi moji hlavu?', 'Brm brm, jsem auto!', 'Proč je tráva zelená?', 'Já umím lítat! Asi.'],
  burn: ['Hoří!', 'Pomoc, hasiči!', 'Au, horko!', 'Kde je voda?!'],
};
function lookFor(type, r) {
  const L = randomLook(r);
  if (type === 'zombie') Object.assign(L, { skinHex: pick(['#8fa38a', '#7f9a7a', '#9aab8e', '#6e8a70'], r), hairColor: 5, top: pick(['tee', 'jersey', 'cardigan', 'leather'], r), helmet: 'none', tattoo: 'none' });
  if (type === 'gym') Object.assign(L, { body: 'm', top: pick(['tee', 'jersey', 'nikett'], r), bottom: pick(['shorts', 'niketech', 'adidas'], r), helmet: pick(['none', 'cap', 'capback'], r), hair: pick(['buzz', 'short', 'bald'], r), tattoo: pick(['sleeves', 'tribal', 'none'], r) });
  if (type === 'rich') Object.assign(L, { top: 'leather', bottom: 'black', shoes: 'af1', acc: pick(['chain', 'shades'], r), helmet: 'none' });
  if (type === 'women') Object.assign(L, { body: r() < .85 ? 'f' : 'of', hair: pick(['long', 'bun', 'pony', 'afro'], r), helmet: 'none' });
  if (type === 'corpse') Object.assign(L, { skinHex: pick(['#c9c3b8', '#b8b4ac', '#a9b0a8'], r), helmet: 'none' });
  return L;
}
function freeSpot(cx, cz, r) { for (let k = 0; k < 20; k++) { const x = cx + (r() - .5) * 56, z = cz + (r() - .5) * 56; if (!collide(x, z, .5, .5) && !inWater(x, z)) return [x, z]; } return [cx, cz + 30]; }
function spawnDistrictPeds() {
  const r = mulberry(31337), mobile = IS_TOUCH;
  const plan = { zombie: 16, gym: 9, rich: 10, women: 12, idiot: 12, fire: 6, dead: 10, zoo: 16 };
  for (const [id, n0] of Object.entries(plan)) {
    const n = Math.round(n0 * (mobile ? .55 : 1)), d = DZONES[id];
    for (let k = 0; k < n; k++) {
      const [i, j] = d.blocks[k % d.blocks.length], cx = blockCenter(i), cz = blockCenter(j);
      const type = id === 'fire' ? 'burn' : id === 'dead' ? 'corpse' : id === 'zoo' ? 'animal' : id;
      let ch, lk = null;
      if (type === 'animal') { ch = buildAnimal(pick(Object.keys(ANIMALS), r)); }
      else {
        lk = lookFor(type, r); ch = buildCharacter(lk, true);
        if (type === 'gym') { ch.spine.scale.set(1.25, 1.04, 1.35); for (const a of ch.arms) a.up.scale.set(1.55, 1, 1.55); for (const l of ch.legs) l.hp.scale.set(1.3, 1, 1.3); }
      }
      SCENE.add(ch.root);
      const p = { ch, type, female: lk ? (lk.body === 'f' || lk.body === 'of') : false, old: lk ? lk.body[0] === 'o' : false, mute: type === 'animal' || type === 'corpse',
        cx, cz, ring: BLOCK / 2 - 2.6 - r() * 1.2, s: r() * 200, dir: r() < .5 ? 1 : -1, sp: type === 'zombie' ? .7 + r() * .4 : 1.1 + r() * .5,
        state: type === 'corpse' ? 'corpse' : 'walk', t: r() * 5, phase: r() * 6, x: 0, z: 0, yaw: r() * 6, tyaw: 0, act: 0, actT: 0, hy: 0, vy: 0 };
      if (type === 'women' || type === 'rich') pedPathPos(p);
      else { const sp = (type === 'animal' || type === 'corpse') ? freeSpot(cx, cz, r) : (() => { pedPathPos(p); return [p.x, p.z]; })(); p.x = sp[0]; p.z = sp[1]; }
      p.bx0 = cx - 31; p.bx1 = cx + 31; p.bz0 = cz - 31; p.bz1 = cz + 31;
      if (type === 'corpse') poseCorpse(p, r);
      W.peds.push(p);
    }
  }
}
function poseCorpse(p, r) {
  const R = p.ch.root; R.rotation.order = 'YXZ'; R.rotation.set(-Math.PI / 2, p.yaw, 0); R.position.set(p.x, CURB + .12, p.z);
  p.ch.arms[0].up.rotation.set(-.4, 0, -.9); p.ch.arms[1].up.rotation.set(.3, 0, 1.1); p.ch.legs[0].hp.rotation.set(.2, 0, -.15);
  if (r() < .5) { const sheet = mesh(geo('sheet', () => new THREE.BoxGeometry(.7, 1.9, .22)), mat('#eeeeea', .95)); sheet.position.set(0, 1.0, .05); p.ch.root.add(sheet); }
  const pts = []; for (let a = 0; a <= 24; a++) { const t = a / 24 * TAU; pts.push(new THREE.Vector3(Math.sin(t) * .55, 0, Math.cos(t) * 1.05)); }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#f4f4f4' }));
  line.position.set(p.x + Math.sin(p.yaw + Math.PI) * .9, CURB + .02, p.z + Math.cos(p.yaw + Math.PI) * .9); line.rotation.y = p.yaw; SCENE.add(line);
}
function limbsWalk(p, sw, armsUp) {
  const c = p.ch; if (!c.legs.length) return;
  c.legs[0].hp.rotation.set(sw, 0, 0); c.legs[1].hp.rotation.set(-sw, 0, 0);
  c.legs[0].kn.rotation.set(Math.max(0, -sw) * .8, 0, 0); c.legs[1].kn.rotation.set(Math.max(0, sw) * .8, 0, 0);
  if (armsUp) { c.arms[0].up.rotation.set(-1.45 + sw * .1, 0, -.12); c.arms[1].up.rotation.set(-1.45 - sw * .1, 0, .12); c.arms[0].el.rotation.set(-.15, 0, 0); c.arms[1].el.rotation.set(-.15, 0, 0); }
  else { c.arms[0].up.rotation.set(-sw * .8, 0, -.08); c.arms[1].up.rotation.set(sw * .8, 0, .08); c.arms[0].el.rotation.set(-.3, 0, 0); c.arms[1].el.rotation.set(-.3, 0, 0); }
}
function moveFree(p, dx, dz, sp, dt) {
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  p.x += dx * sp * dt; p.z += dz * sp * dt;
  const c = collide(p.x, p.z, .35, .5); if (c) { p.x += c.nx * c.depth; p.z += c.nz * c.depth; p.wander = Math.random() * TAU; }
  if (p.type !== 'zombie') { p.x = clamp(p.x, p.bx0, p.bx1); p.z = clamp(p.z, p.bz0, p.bz1); }
  p.tyaw = Math.atan2(dx, dz); p.yaw += angDiff(p.yaw, p.tyaw) * Math.min(1, dt * 6); p.phase += dt * sp * 3.4;
}
function pedDown(p, dt) {
  const R = p.ch.root, u = clamp(p.t / .35, 0, 1);
  if (p.t < 1.6) { p.x += Math.sin(p.fallDir) * p.kv * dt; p.z += Math.cos(p.fallDir) * p.kv * dt; p.kv *= Math.pow(.15, dt); const c = collide(p.x, p.z, .3, p.hy + .5); if (c) { p.x += c.nx * c.depth; p.z += c.nz * c.depth; p.kv *= .3; } }
  p.vy -= 16 * dt; p.hy = Math.max(0, p.hy + p.vy * dt); if (p.hy === 0) p.vy = 0;
  R.rotation.order = 'YXZ';
  if (p.type === 'animal') R.rotation.set(0, p.yaw, Math.PI / 2 * u + (p.hy > 0 ? p.t * 8 : 0));
  else R.rotation.set(-Math.PI / 2 * u * .95 - (p.hy > 0 ? p.t * 7 : 0), p.fallDir + Math.PI, 0);
  R.position.set(p.x, baseAt(p.x, p.z) + .12 * u + p.hy, p.z);
}
function updateSpecialPed(p, dt, dpl, t) {
  const R = p.ch.root;
  if (p.state === 'corpse') return;
  if (p.state === 'down') {
    pedDown(p, dt);
    if (p.t > (p.type === 'zombie' ? 2.5 : 4)) { p.state = p.type === 'zombie' || p.type === 'gym' || p.type === 'idiot' ? 'walk' : 'flee'; p.t = 0; R.rotation.order = 'XYZ'; R.rotation.set(0, p.yaw, 0); p.hy = 0; }
    return;
  }
  if (p.state === 'shock') { R.rotation.set(Math.sin(t * 60) * .08, p.yaw, Math.sin(t * 47) * .08); if (p.t > 1.2) { p.state = 'down'; p.t = 0; p.fallDir = Math.atan2(p.x - P.x, p.z - P.z); p.kv = .5; } return; }
  if (!R.visible && dpl > 160) return;
  let y = baseAt(p.x, p.z), pitch = 0, roll = 0;
  const near = dpl < 10 && !p.bubble && Math.random() < dt * .25;
  if (p.party > 0) { p.party -= dt; dance(p, t); R.rotation.set(0, p.yaw, 0); R.position.set(p.x, y + Math.abs(Math.sin(t * 6)) * .15, p.z); return; }
  switch (p.type) {
    case 'zombie': {
      if (dpl < 28 && UI.mode === 'play') { moveFree(p, P.x - p.x, P.z - p.z, p.sp * 1.8, dt); if (dpl < .9 && p.t > 1.5) { p.t = 0; say(p, pick(SAY.zombie)); CAMSHAKE.t = .2; AUDIO.blip(90, .4, 'sawtooth', .05, -30); } }
      else { if (!p.wander || Math.random() < dt * .2) p.wander = Math.random() * TAU; moveFree(p, Math.sin(p.wander), Math.cos(p.wander), p.sp, dt); }
      limbsWalk(p, Math.sin(p.phase) * .35, true); roll = Math.sin(p.phase * .5) * .12;
      if (dpl < 20 && Math.random() < dt * .15) AUDIO.blip(70 + Math.random() * 40, .6, 'sawtooth', .025, -20);
      if (near) say(p, pick(SAY.zombie));
      break;
    }
    case 'animal': {
      const A = ANIMALS[p.ch.animal];
      let sp = .6;
      if (dpl < 5 && UI.mode === 'play') { moveFree(p, p.x - P.x, p.z - P.z, 3.5, dt); sp = 3.5; }
      else { if (!p.wander || Math.random() < dt * .3) { p.wander = Math.random() * TAU; p.rest = Math.random() < .35 ? 2 + Math.random() * 3 : 0; } if (p.rest > 0) { p.rest -= dt; sp = 0; } else moveFree(p, Math.sin(p.wander), Math.cos(p.wander), .7, dt); }
      const sw = sp ? Math.sin(p.phase * 1.6) * .5 : 0;
      p.ch.legs.forEach((l, i) => l.rotation.x = (i % 2 === (i < 2 ? 0 : 1) ? sw : -sw));
      p.ch.tail.rotation.z = Math.sin(t * 6 + p.phase) * .4; p.ch.neck.rotation.x = sp ? 0 : Math.sin(t * .8 + p.phase) * .25 + .2;
      if (near && Math.random() < .5) { say(p, A.say); AUDIO.blip(300 + Math.random() * 400, .15, 'square', .04, -150); }
      break;
    }
    case 'gym': {
      p.actT -= dt; if (p.actT <= 0) { p.act = Math.floor(Math.random() * 4); p.actT = 5 + Math.random() * 4; }
      const c = p.ch, s = Math.sin(t * 4 + p.phase);
      c.arms.forEach(a => a.up.rotation.set(0, 0, 0)); c.legs.forEach(l => { l.hp.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); });
      if (p.act === 0) { pitch = 1.32; y += .25 + Math.max(0, s) * .14; for (const a of c.arms) { a.up.rotation.set(-1.4, 0, 0); a.el.rotation.set(-(.3 + Math.max(0, -s) * 1.2), 0, 0); } }
      else if (p.act === 1) { c.arms.forEach((a, i) => { a.up.rotation.set(-.2, 0, (i ? 1 : -1) * 1.45); a.el.rotation.set(-1.6 - s * .3, 0, 0); }); }
      else if (p.act === 2) { const o = Math.abs(s); c.arms.forEach((a, i) => { a.up.rotation.set(0, 0, (i ? 1 : -1) * (.2 + o * 2.4)); a.el.rotation.set(0, 0, 0); }); c.legs.forEach((l, i) => l.hp.rotation.set(0, 0, (i ? 1 : -1) * o * .35)); y += o * .2; }
      else { const q = (s + 1) / 2; y -= q * .35; c.legs.forEach(l => { l.hp.rotation.set(-1.3 * q, 0, 0); l.kn.rotation.set(2.2 * q, 0, 0); }); c.arms.forEach(a => { a.up.rotation.set(-1.5, 0, 0); a.el.rotation.set(0, 0, 0); }); }
      if (dpl < 30) p.yaw += angDiff(p.yaw, Math.atan2(P.x - p.x, P.z - p.z)) * dt;
      if (near) say(p, pick(SAY.gym));
      break;
    }
    case 'idiot': {
      p.actT -= dt; if (p.actT <= 0) { p.act = Math.floor(Math.random() * 6); p.actT = 4 + Math.random() * 5; }
      if (p.act === 0) { p.s += p.dir * 1.2 * dt; pedPathPos(p); p.yaw = p.tyaw + Math.PI; p.phase += dt * 4; limbsWalk(p, Math.sin(p.phase) * .5); }
      else if (p.act === 1) { const a = t * 1.5 + p.phase; moveFree(p, Math.cos(a), -Math.sin(a), 2.2, dt); limbsWalk(p, Math.sin(p.phase) * .6); }
      else if (p.act === 2) { y += Math.abs(Math.sin(t * 5 + p.phase)) * .6; limbsWalk(p, 0); p.ch.arms.forEach((a, i) => a.up.rotation.set(-2.6, 0, (i ? 1 : -1) * .3)); }
      else if (p.act === 3) { p.yaw += dt * 9; limbsWalk(p, 0); p.ch.arms.forEach((a, i) => a.up.rotation.set(0, 0, (i ? 1 : -1) * 1.5)); }
      else if (p.act === 4) { const f = Math.sin(t * 14); p.ch.arms.forEach((a, i) => a.up.rotation.set(0, 0, (i ? 1 : -1) * (1 + f * .6))); y += Math.abs(f) * .1; limbsWalk(p, Math.sin(t * 7) * .3); p.ch.arms.forEach((a, i) => a.up.rotation.set(0, 0, (i ? 1 : -1) * (1 + f * .6))); }
      else { dance(p, t); }
      if (near) say(p, pick(SAY.idiot));
      break;
    }
    case 'burn': {
      if (!p.wander || Math.random() < dt * .8) p.wander = Math.random() * TAU;
      moveFree(p, Math.sin(p.wander), Math.cos(p.wander), 3.2, dt); limbsWalk(p, Math.sin(p.phase) * .9);
      p.ch.arms.forEach((a, i) => a.up.rotation.set(-2.7 + Math.sin(t * 9 + i) * .4, 0, (i ? 1 : -1) * .4));
      if (dpl < 90 && Math.random() < dt * 25) emit(PFX.add, p.x + (Math.random() - .5) * .4, y + .6 + Math.random() * 1.2, p.z + (Math.random() - .5) * .4, 0, 2, 0, .4, .35, Math.random() < .5 ? '#ff7a1a' : '#ffc23a', -1, -.3);
      if (near || (dpl < 25 && Math.random() < dt * .1)) say(p, pick(SAY.burn));
      break;
    }
  }
  if (p.burnT > 0) { p.burnT -= dt; if (Math.random() < dt * 25) emit(PFX.add, p.x, y + .5 + Math.random(), p.z, 0, 2, 0, .4, .35, '#ff8a2a', -1, -.3); }
  R.rotation.order = 'YXZ'; R.rotation.set(pitch, p.yaw, roll);
  R.position.set(p.x, y, p.z);
}
function dance(p, t) {
  const c = p.ch; if (!c.arms.length) return;
  const s = Math.sin(t * 6 + p.phase);
  c.arms.forEach((a, i) => { a.up.rotation.set(-2.4 + s * .4 * (i ? 1 : -1), 0, (i ? 1 : -1) * .5); a.el.rotation.set(-.5, 0, 0); });
  c.legs.forEach((l, i) => { l.hp.rotation.set(s * .3 * (i ? 1 : -1), 0, 0); l.kn.rotation.set(Math.max(0, s) * .4, 0, 0); });
  p.yaw += .02;
}

/* ---------- superpowers: flight & slow motion ---------- */
const POWER = { slow: 0 };
function toggleFly() {
  if (UI.mode !== 'play') return;
  if (P.state === 'fly' && P.onFoot) { P.state = 'ground'; P.fAir = true; P.vyF = Math.min(P.vy, 0); P.V = Math.min(P.V, 6); if (P.rig.cape) P.rig.cape.visible = false; toast('Přistávání…', 'info'); return; }
  if (P.state === 'fly') { toAir(Math.sin(P.yaw) * P.V, P.vy, Math.cos(P.yaw) * P.V, false); P.air.regrabT = .3; toast('Přistávání…', 'info'); if (P.rig.cape) P.rig.cape.visible = false; return; }
  if (P.state === 'bail') return;
  P.state = 'fly'; P.trick = P.hold = P.grind = P.manual = null; P.air = null; P.vy = 4; P.V = Math.abs(P.V);
  if (P.rig.cape) P.rig.cape.visible = true;
  toast(IS_TOUCH ? 'Létáš! Joystick = směr, SKOK = nahoru, MANUAL = dolů' : 'Létáš! W/S, A/D, mezerník nahoru, Q dolů, G přistát', 'info');
  AUDIO.whoosh();
}
function flyStep(dt) {
  let steer = (INP.r ? 1 : 0) - (INP.l ? 1 : 0) + (INP.ax || 0);
  P.yaw -= steer * 2.3 * dt;
  const boost = INP.boost ? 2 : 1;
  const tv = ((INP.f ? 24 : 0) - (INP.b ? 9 : 0)) * boost;
  P.V += (tv - P.V) * Math.min(1, dt * 1.8);
  const tvy = (INP.jump ? 10 : 0) - (INP.Q ? 10 : 0);
  P.vy += (tvy - P.vy) * Math.min(1, dt * 3);
  const [hx, hz] = dirOf(P.yaw);
  P.x += hx * P.V * dt; P.z += hz * P.V * dt; P.y += P.vy * dt;
  P.x = clamp(P.x, -EDGE + 1, EDGE - 1); P.z = clamp(P.z, -EDGE + 1, EDGE - 1); P.y = Math.min(P.y, 160);
  const gh = groundAt(P.x, P.z); if (P.y < gh + .05) { P.y = gh + .05; P.vy = Math.max(0, P.vy); }
  const c = collide(P.x, P.z, .4, P.y + .3); if (c) { P.x += c.nx * c.depth; P.z += c.nz * c.depth; P.V *= .6; }
  P.vx = hx * P.V; P.vz = hz * P.V;
  if (Math.random() < dt * 30) emit(PFX.add, P.x - hx * .6, P.y + .2, P.z - hz * .6, -hx * 2, -.5, -hz * 2, .5, .25, '#7fd8ff', 0, -.2);
}
