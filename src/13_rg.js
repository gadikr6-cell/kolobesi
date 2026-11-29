/* ================= RG CITY: logo everywhere, HQ tower, characters, dogs ================= */
function loadLogo(cb) { const i = new Image(); i.onload = () => { RG_LOGO.img = i; RG_LOGO.ready = true; cb(); }; i.onerror = () => cb(); i.src = RG_LOGO_SRC; }
const LOGO_TINT = {};
function logoTinted(color) {
  if (LOGO_TINT[color]) return LOGO_TINT[color];
  const im = RG_LOGO.img, c = makeCanvas(512, Math.round(512 * RG_LOGO.ar)), g = c.getContext('2d');
  if (im) { g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); }
  else { g.fillStyle = color; g.font = '300px Anton, Impact'; g.textAlign = 'center'; g.fillText('RG', 256, 330); }
  return (LOGO_TINT[color] = c);
}
function drawLogo(g, x, y, w, color, rot = 0) { const c = logoTinted(color), h = w * RG_LOGO.ar; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); }
const LOGOTEX = {};
function logoTex(color, bg, pad = .12) {
  const k = color + bg + pad; if (LOGOTEX[k]) return LOGOTEX[k];
  return (LOGOTEX[k] = canvasTex(512, 512, (g, w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); drawLogo(g, w / 2, h / 2, w * (1 - pad * 2), color); }));
}

/* ---------- data: clothing, scooter, weapons, characters ---------- */
TOPS.push({ id: 'rghoodie', brand: 'RG Studio', name: 'RG Hoodie (černá)', kind: 'hoodie', color: '#111111', print: 'rg' }, { id: 'rgtee', brand: 'RG Studio', name: 'RG Tričko', kind: 'tee', color: '#111111', print: 'rg' }, { id: 'rgwhite', brand: 'RG Studio', name: 'RG Hoodie (bílá)', kind: 'hoodie', color: '#efefef', print: 'rgblack' });
HELMETS.push({ id: 'rgcap', brand: 'RG Studio', name: 'Kšiltovka RG', kind: 'cap', color: '#111111', logo: true });
SHOES.push({ id: 'aj1panda', brand: 'Nike', name: 'Air Jordan 1 "Panda"', color: '#f4f4f4', sole: '#f4f4f4', accent: '#111' });
WEAPONS.unshift({ id: 'knife', name: 'Nůž', kind: 'melee', range: 1.8, force: 2.6, desc: 'Vždy u pasu.' });
WEAPONS.splice(2, 0, { id: 'pistol', name: 'Pistole', kind: 'gun', range: 50, force: 1.5, desc: 'Vždy v pouzdře.' });
SCOOTERS.unshift({ id: 'rg-custom', brand: 'RG Studio', name: 'RG Monster 2×6000 W', type: 'mega', top: 30, acc: 11, turn: 2.15, pop: 5.8, trick: .82, w: 62, deck: '#111111', bars: '#111111', wheel: '#111', accent: '#ffffff' });
TAGS.push('RG', 'RG CITY');
SHOPNAMES[8] = ['RG STUDIO', '#111', '#fff'];
const _defSetup = defaultSetup;
defaultSetup = function (sc) {
  const s = _defSetup(sc);
  if (sc.id === 'rg-custom') Object.assign(s, { decal: 'rg', decalColor: '#ffffff', glow: '#ffffff', parts: { motor: 'm5400', battery: 'b84', suspension: 'dnm', lights: 'both', tires: 'offroad11', brakes: 'logan' } });
  return s;
};
const CHARACTERS = [
  { id: 'robin', name: 'Robin Gazdík', nick: 'RG', scooter: 'rg-custom', weapon: 'knife', dogs: true,
    look: { body: 'm', toy: true, skinHex: '#151515', ink: '#ffffff', skin: 7, hair: 'buzz', hairColor: 0, face: 'none', tattoo: 'face', eyes: 0, helmet: 'rgcap', helmetColor: null, top: 'rghoodie', bottom: 'black', shoes: 'aj1panda', acc: 'shades', cig: true } },
  { id: 'fada', name: 'Radim Novák', nick: 'Faďa', scooter: 'kukirin-g4max', weapon: 'bat',
    look: { body: 'm', toy: true, skin: 2, hair: 'short', hairColor: 2, face: 'beard', tattoo: 'none', eyes: 1, helmet: 'beanie', helmetColor: '#c8102e', top: 'nikett', bottom: 'cargo', shoes: 'tn', acc: 'none' } },
  { id: 'maro', name: 'Marek Kolaja', nick: 'Maro', scooter: 'dualtron-thunder', weapon: 'pistol',
    look: { body: 'm', toy: true, skin: 1, hair: 'short', hairColor: 0, face: 'stubble', tattoo: 'sleeves', eyes: 0, helmet: 'capback', helmetColor: null, top: 'supbox', bottom: 'baggy', shoes: 'af1', acc: 'chain' } },
  { id: 'sejby', name: 'Sabina Miklová', nick: 'Sejby', scooter: 'xiaomi-4ultra', weapon: 'paint',
    look: { body: 'f', toy: true, skin: 0, hair: 'long', hairColor: 4, face: 'none', tattoo: 'none', eyes: 2, helmet: 'none', helmetColor: null, top: 'offwhite', bottom: 'black', shoes: 'samba', acc: 'none' } },
  { id: 'kika', name: 'Kristýna Čevelová', nick: 'Kika', scooter: 'envy-prodigy', weapon: 'taser',
    look: { body: 'f', toy: true, skin: 1, hair: 'bun', hairColor: 1, face: 'none', tattoo: 'none', eyes: 3, helmet: 'none', helmetColor: null, top: 'tnf', bottom: 'levis', shoes: 'chuck', acc: 'shades' } },
  { id: 'kaja', name: 'Karel Slezák', nick: 'Kája', scooter: 'kaabo-wolf', weapon: 'hockey',
    look: { body: 'm', toy: true, skin: 3, hair: 'buzz', hairColor: 1, face: 'beard', tattoo: 'none', eyes: 0, helmet: 'none', helmetColor: null, top: 'carhartt', bottom: 'dickies', shoes: 'vans', acc: 'none' } },
];
function applyChar(id) {
  const c = CHARACTERS.find(x => x.id === id) || CHARACTERS[0];
  PROFILE.charId = c.id; PROFILE.look = JSON.parse(JSON.stringify(c.look)); PROFILE.scooter = c.scooter; PROFILE.weapon = c.weapon;
  if (!PROFILE.weapons.includes(c.weapon)) PROFILE.weapons.push(c.weapon);
  saveProfile();
}
function currentChar() { return CHARACTERS.find(x => x.id === PROFILE.charId) || null; }

/* ---------- city dressing ---------- */
const BILLBOARD_ADS = [
  ['#111111', '#ffffff', 'RG STUDIO', 'FOTO · VIDEO · DESIGN'], ['#ff8a1f', '#111111', 'VÍTEJ V RG CITY', 'MĚSTO KOLOBĚŽEK'],
  ['#efefef', '#111111', 'RG STUDIO UVÁDÍ', 'KOLOBĚSI'], ['#c8102e', '#ffffff', 'RG CITY DENÍK', 'ČTI KAŽDÝ DEN'], ['#1d3f8a', '#ffffff', 'RG MONSTER', '2×6000 W · 108 KM/H'],
];
const ADTEX = {};
function adTex(i) {
  if (ADTEX[i]) return ADTEX[i];
  const [bg, fg, t1, t2] = BILLBOARD_ADS[i % BILLBOARD_ADS.length];
  return (ADTEX[i] = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let k = 0; k < 10; k++) g.fillRect(0, k * 52, w, 2);
    drawLogo(g, 230, 256, 380, fg);
    g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle';
    let s = 110; g.font = `${s}px Anton, Impact`; while (g.measureText(t1).width > 540 && s > 30) { s -= 4; g.font = `${s}px Anton, Impact`; } g.fillText(t1, 450, 220);
    g.font = '600 44px "Barlow Condensed", Arial'; g.fillText(t2, 452, 320);
  }));
}
function newspaperTex() {
  return ADTEX.news || (ADTEX.news = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#f2efe6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, 90);
    g.fillStyle = '#fff'; g.font = '64px Anton, Impact'; g.textAlign = 'center'; g.fillText('RG CITY DENÍK', w / 2, 68);
    g.fillStyle = '#111'; let fs2 = 40; g.font = `${fs2}px Anton, Impact`; while (g.measureText('RG STUDIO OVLÁDLO MĚSTO!').width > w - 40) { fs2 -= 2; g.font = `${fs2}px Anton, Impact`; } g.fillText('RG STUDIO OVLÁDLO MĚSTO!', w / 2, 150);
    drawLogo(g, w / 2 - 90, 300, 200, '#111');
    g.fillStyle = '#555'; for (let k = 0; k < 9; k++) g.fillRect(w / 2 + 20, 210 + k * 22, 190, 8); for (let k = 0; k < 4; k++) g.fillRect(40, 420 + k * 20, w - 80, 8);
  }));
}
function buildRGTower(x, z) {
  const W2 = 14, H = 72;
  const glass = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: .15, metalness: .6, map: TEX.facades.glass.map, emissiveMap: TEX.facades.glass.emi, emissive: '#ffffff', emissiveIntensity: 0 });
  W.windowMats.push(glass);
  const g = new THREE.BoxGeometry(W2, H, W2); g.translate(0, H / 2, 0);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W2 / 12, uv.getY(i) * H / 12.8);
  const t = mesh(g, [glass, glass, mat('#222', .8), mat('#222', .8), glass, glass], true, true); t.position.set(x, CURB, z); SCENE.add(t);
  addBox(x - W2 / 2, x + W2 / 2, z - W2 / 2, z + W2 / 2, H + CURB);
  const panelM = new THREE.MeshStandardMaterial({ map: logoTex('#ffffff', '#0b0b0d', .1), emissive: '#ffffff', emissiveMap: logoTex('#ffffff', '#000000', .1), emissiveIntensity: .6, roughness: .5 });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, p = mesh(new THREE.PlaneGeometry(12, 12), panelM, false); p.position.set(x + Math.sin(a) * (W2 / 2 + .05), CURB + 52, z + Math.cos(a) * (W2 / 2 + .05)); p.rotation.y = a; SCENE.add(p); }
  const roof = new THREE.Group(); roof.position.set(x, CURB + H + 9, z); SCENE.add(roof);
  const big = mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: logoTex('#ffffff', null, .04), transparent: true, side: THREE.DoubleSide, depthWrite: false }), false); roof.add(big);
  const mast = mesh(new THREE.CylinderGeometry(.3, .3, 9, 8), mat('#333', .4, .8)); mast.position.y = -4.5; roof.add(mast);
  RG.roofSign = roof;
  const door = mesh(new THREE.PlaneGeometry(8, 2.2), new THREE.MeshBasicMaterial({ map: signTex('RG STUDIO', '#0b0b0d', '#ffffff') }), false); door.position.set(x - W2 / 2 - .06, CURB + 4.6, z); door.rotation.y = -Math.PI / 2; SCENE.add(door);
  const lobby = mesh(new THREE.PlaneGeometry(6, 3.2), new THREE.MeshStandardMaterial({ color: '#0e1620', roughness: .05, metalness: .8, emissive: '#ffe0b0', emissiveIntensity: .3 }), false); lobby.position.set(x - W2 / 2 - .05, CURB + 1.6, z); lobby.rotation.y = -Math.PI / 2; SCENE.add(lobby);
  W.pois.push({ id: 'rghq', kind: 'zone', name: 'RG Studio HQ', x: x - W2 / 2 - 3, z, r: 0, color: '#ffffff' });
  W.zones.unshift({ name: 'RG Studio HQ', x0: x - W2 / 2 - 4, x1: x + W2 / 2 + 2, z0: z - W2 / 2 - 2, z1: z + W2 / 2 + 2 });
  RG.hq = { x, z, W: W2 };
}
const RG = { hq: null, roofSign: null, dogs: [], friends: [], labels: [] };
function buildRGCity() {
  const r = mulberry(2468), B = new Batches();
  // billboards along the sidewalks
  let n = 0;
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
    if ((i * 5 + j * 3) % 3 !== 0) continue;
    const cx = blockCenter(i), cz = blockCenter(j), side = (i + j) % 4, e = BLOCK / 2 - 1.2, t = (r() - .5) * 24;
    const x = cx + (side < 2 ? t : side === 2 ? e : -e), z = cz + (side < 2 ? (side ? e : -e) : t), yaw = side === 0 ? Math.PI : side === 1 ? 0 : side === 2 ? Math.PI / 2 : -Math.PI / 2;
    if (collide(x, z, 1.5, 1)) continue;
    for (const s of [-1, 1]) { const px = x + Math.cos(yaw) * s * 2.6, pz = z - Math.sin(yaw) * s * 2.6; B.cyl('metal', px, CURB + 3, pz, .12, 6, '#2b2e33'); addCircle(px, pz, .15, 6); }
    const bb = mesh(new THREE.PlaneGeometry(8, 4), new THREE.MeshStandardMaterial({ map: adTex(n), roughness: .6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: adTex(n), emissiveIntensity: .12 }), false);
    bb.position.set(x, CURB + 7, z); bb.rotation.y = yaw; SCENE.add(bb);
    B.box('solid', x, CURB + 7, z, yaw, 8.3, 4.3, .12, '#1b1d21');
    bb.position.x += Math.sin(yaw) * .08; bb.position.z += Math.cos(yaw) * .08;
    n++;
  }
  // stickers on lamp posts
  W.lampPositions.forEach((l, k) => {
    if (k % 3) return;
    const i = clamp(Math.round((l[0] + HALF - CELL / 2) / CELL), 0, NB - 1), j = clamp(Math.round((l[1] + HALF - CELL / 2) / CELL), 0, NB - 1);
    const dx = l[0] - blockCenter(i), dz = l[1] - blockCenter(j), yaw = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (dz > 0 ? 0 : Math.PI);
    B.add(k % 2 ? 'rg' : 'rgw', PLANE(), MX(l[0] + Math.sin(yaw) * .1, CURB + 1.7, l[1] + Math.cos(yaw) * .1, yaw, .3, .3, 1), '#fff');
  });
  // newspaper boxes
  for (let k = 0; k < 26; k++) {
    const i = Math.floor(r() * NB), j = Math.floor(r() * NB), cx = blockCenter(i), cz = blockCenter(j), e = BLOCK / 2 - 1.4, t = (r() - .5) * 40, side = Math.floor(r() * 4);
    const x = cx + (side < 2 ? t : side === 2 ? e : -e), z = cz + (side < 2 ? (side ? e : -e) : t), yaw = side === 0 ? Math.PI : side === 1 ? 0 : side === 2 ? Math.PI / 2 : -Math.PI / 2;
    if (collide(x, z, .6, 1)) continue;
    B.box('solid', x, CURB + .55, z, yaw, .55, 1.1, .45, '#c8102e'); addCircle(x, z, .35, 1.1);
    const p = mesh(dgeo('newsp', () => new THREE.PlaneGeometry(.44, .44)), new THREE.MeshStandardMaterial({ map: newspaperTex(), roughness: .8 }), false);
    p.position.set(x + Math.sin(yaw) * .24, CURB + .78, z + Math.cos(yaw) * .24); p.rotation.y = yaw; SCENE.add(p);
  }
  B.build();
}
/* big logos on building faces (called from decorateBuilding) */
function rgFacadeLogo(B, plane, fw, h, st, rnd) {
  if (rnd() > .3 || fw < 9 || h < 12) return;
  const s = Math.min(fw * .55, 9, h * .4), dark = st === 'glass' || st === 'dark' || st === 'brick';
  plane(dark ? 'rgw' : 'rg', (rnd() - .5) * (fw - s - 1), Math.min(h - s / 2 - 1, 5 + s / 2 + rnd() * (h - 10)), .05, s, s);
}

/* ---------- labels ---------- */
function addLabel(getPos, text, cls) { const el2 = document.createElement('div'); el2.className = 'nametag' + (cls ? ' ' + cls : ''); el2.textContent = text; $('#bubbles').appendChild(el2); const L = { getPos, el: el2 }; RG.labels.push(L); return L; }
function removeLabel(L) { L.el.remove(); const i = RG.labels.indexOf(L); if (i >= 0) RG.labels.splice(i, 1); }
function updateLabels() {
  const v = new THREE.Vector3(), w = innerWidth, h = innerHeight, show = UI.mode === 'play';
  for (const L of RG.labels) {
    const p = L.getPos(); if (!p) { L.el.style.display = 'none'; continue; }
    v.copy(p); const d = v.distanceTo(CAMERA.position); v.project(CAMERA);
    const vis = show && d < 45 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    L.el.style.display = vis ? '' : 'none';
    if (vis) { L.el.style.left = ((v.x + 1) / 2 * w) + 'px'; L.el.style.top = ((1 - v.y) / 2 * h) + 'px'; }
  }
}

/* ---------- Robin's dogs: Mikey & Bona ---------- */
function spawnDogs() {
  for (const d of RG.dogs) { SCENE.remove(d.a.root); removeLabel(d.label); }
  RG.dogs = [];
  const c = currentChar(); if (!c || !c.dogs) return;
  for (const [name, col, side] of [['Mikey', '#8a5a32', -1], ['Bona', '#1c1c1c', 1]]) {
    const a = buildAnimal('pes'); a.root.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === '8a5a32') { o.material = mat(col, .8); } });
    a.root.scale.setScalar(1.15); SCENE.add(a.root);
    const d = { a, name, side, x: P.x + side, z: P.z - 1.5, yaw: P.yaw, phase: Math.random() * 6, bark: 3 + Math.random() * 6 };
    d.label = addLabel(() => new THREE.Vector3(d.x, 1.2, d.z), name, 'dog');
    RG.dogs.push(d);
  }
}
function updateDogs(dt, t) {
  for (const d of RG.dogs) {
    const [hx, hz] = dirOf(P.yaw), sx = hz, sz = -hx;
    const tx = P.x - hx * 1.4 + sx * d.side * 1.1, tz = P.z - hz * 1.4 + sz * d.side * 1.1;
    const dx = tx - d.x, dz = tz - d.z, dist = Math.hypot(dx, dz);
    if (dist > 30) { d.x = tx; d.z = tz; }
    const sp = dist > .4 ? Math.min(28, 2 + dist * 3) : 0;
    if (sp) { d.x += dx / dist * Math.min(dist, sp * dt); d.z += dz / dist * Math.min(dist, sp * dt); d.yaw += angDiff(d.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 8); }
    else d.yaw += angDiff(d.yaw, P.yaw) * Math.min(1, dt * 2);
    const c = collide(d.x, d.z, .3, .4); if (c) { d.x += c.nx * c.depth; d.z += c.nz * c.depth; }
    d.phase += dt * (sp ? 6 + sp : 0);
    const sw = sp ? Math.sin(d.phase) * .7 : 0;
    d.a.legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3) ? sw : -sw);
    d.a.tail.rotation.z = Math.sin(t * 9 + d.side) * .6;
    const y = P.state === 'fly' ? groundAt(d.x, d.z) : groundAt(d.x, d.z);
    d.a.root.position.set(d.x, y + (sp > 6 ? Math.abs(Math.sin(d.phase)) * .12 : 0), d.z); d.a.root.rotation.set(0, d.yaw, 0);
    d.bark -= dt; if (d.bark <= 0) { d.bark = 6 + Math.random() * 10; if (UI.mode === 'play') AUDIO.blip(d.side < 0 ? 420 : 520, .12, 'square', .05, -180); }
  }
}

/* ---------- friends hanging out at the HQ ---------- */
const FRIEND_SAY = ['Čau, jak to jede?', 'Jedem na Mega rampu?', 'RG Studio navždy!', 'Dneska natáčíme, přijď!', 'Ten tvůj trik byl hustej!', 'Kde jsou Mikey a Bona?'];
function spawnFriends() {
  for (const f of RG.friends) { SCENE.remove(f.ch.root); if (f.sc) SCENE.remove(f.sc.root); removeLabel(f.label); const i = W.peds.indexOf(f); if (i >= 0) W.peds.splice(i, 1); }
  RG.friends = [];
  if (!RG.hq) return;
  const me = PROFILE.charId;
  const spots = [[-12, -6], [-12, 6], [-14, -2], [-14, 3], [-11, 0], [-16, -6]];
  CHARACTERS.filter(c => c.id !== me).forEach((c, k) => {
    const [ox, oz] = spots[k % spots.length], x = RG.hq.x + ox, z = RG.hq.z + oz;
    const ch = buildCharacter(c.look, true);
    SCENE.add(ch.root);
    const sc = SCOOTERS.find(s => s.id === c.scooter) || SCOOTERS[0], sm = buildScooter(sc, defaultSetup(sc));
    sm.root.position.set(x + .9, CURB, z); sm.root.rotation.y = Math.PI / 2 + .3; SCENE.add(sm.root);
    const p = { ch, sc: sm, type: 'friend', female: c.look.body === 'f', old: false, cx: x, cz: z, x, z, hx: x, hz: z, yaw: -Math.PI / 2, tyaw: 0, state: 'walk', t: Math.random() * 4, phase: Math.random() * 6, s: 0, dir: 1, sp: 1, ring: 20, hy: 0, vy: 0, bx0: x - 5, bx1: x + 5, bz0: z - 5, bz1: z + 5, nick: c.nick };
    p.label = addLabel(() => new THREE.Vector3(p.x, 2.35, p.z), c.nick + ' · ' + c.name, 'friend');
    W.peds.push(p); RG.friends.push(p);
  });
}
const _usp3 = updateSpecialPed;
updateSpecialPed = function (p, dt, dpl, t) {
  if (p.type !== 'friend' || (p.state !== 'walk' && p.state !== 'flee')) return _usp3(p, dt, dpl, t);
  p.state = 'walk';
  const R = p.ch.root, c = p.ch;
  p.x += (p.hx - p.x) * Math.min(1, dt); p.z += (p.hz - p.z) * Math.min(1, dt);
  if (dpl < 15) p.yaw += angDiff(p.yaw, Math.atan2(P.x - p.x, P.z - p.z)) * dt * 3;
  const wave = dpl < 8 ? Math.sin(t * 8) : 0;
  c.arms[1].up.rotation.set(dpl < 8 ? -2.7 : .1, 0, dpl < 8 ? .3 + wave * .3 : .1); c.arms[1].el.rotation.set(dpl < 8 ? -.4 : -.2, 0, 0);
  c.arms[0].up.rotation.set(.1, 0, -.1); c.legs.forEach(l => { l.hp.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); });
  if (dpl < 9 && !p.bubble && Math.random() < dt * .3) { const me = currentChar(); say(p, (Math.random() < .5 && me ? 'Čau ' + me.nick + '! ' : '') + pick(FRIEND_SAY)); }
  R.rotation.order = 'YXZ'; R.rotation.set(0, p.yaw, 0); R.position.set(p.x, baseAt(p.x, p.z), p.z);
};
function updateRG(dt, t) {
  if (RG.roofSign) RG.roofSign.rotation.y += dt * .35;
  updateDogs(dt, t); updateLabels();
  // cigarette smoke
  if (P.ch && P.ch.cig && Math.random() < dt * 3 && UI.mode !== 'title') { const v = new THREE.Vector3(); P.ch.cig.getWorldPosition(v); emit(PFX.norm, v.x, v.y + .02, v.z, (Math.random() - .5) * .1, .35, (Math.random() - .5) * .1, 2.2, .06, '#cfcfcf', -.05, .35); }
}
