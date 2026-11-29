/* ================= WORLD ================= */
const NB = 8, CELL = 80, ROAD = 16, BLOCK = 64, HALF = NB * CELL / 2, CURB = 0.15, EDGE = HALF + 8;
const blockCenter = i => -HALF + i * CELL + CELL / 2;
const W = {
  ramps: [], rampGrid: new Map(), rails: [], railGrid: new Map(),
  boxes: [], circles: [], colGrid: new Map(),
  pois: [], zones: [], peds: [], cars: [], water: [],
  lampMats: [], windowMats: [], carLights: [], userRamps: [],
};
const GKEY = (ix, iz) => ix * 10007 + iz;
function gridAdd(grid, obj, x0, x1, z0, z1, cs) {
  for (let ix = Math.floor(x0 / cs); ix <= Math.floor(x1 / cs); ix++) for (let iz = Math.floor(z0 / cs); iz <= Math.floor(z1 / cs); iz++) {
    const k = GKEY(ix, iz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(obj);
  }
}
function gridRemove(grid, obj) { for (const a of grid.values()) { const i = a.indexOf(obj); if (i >= 0) a.splice(i, 1); } }
function gridGet(grid, x, z, cs) { return grid.get(GKEY(Math.floor(x / cs), Math.floor(z / cs))); }
const RCS = 12, CCS = 16;

/* ---------- RAMP TYPES (u = forward/climb, v = lateral) ---------- */
const RT = {
  kicker: { W: 2.2, L: 2.6, H: 1.0, pow: 1.7, label: 'Skokánek' },
  kickerBig: { W: 3, L: 4.2, H: 2.1, pow: 1.85, label: 'Velký skokan' },
  quarter: { W: 6, R: 3.4, D: 1.6, label: 'Quarter pipe' },
  quarterBig: { W: 8, R: 4.6, D: 2, label: 'Velký quarter' },
  bank: { W: 4, L: 3, H: 1.2, D: 2.2, label: 'Bank' },
  sbank: { W: 6, L: 18, H: 8, D: 4, smooth: true, label: 'Roll-in' },
  funbox: { W: 4.5, L: 2.4, T: 3, H: 1.0, label: 'Funbox' },
  ledge: { W: .6, L: 5, H: .45, label: 'Ledge' },
  box: { W: 1.6, L: 4, H: .35, label: 'Manual pad' },
  bench: { W: .5, L: 1.9, H: .45, label: 'Lavička', wood: true },
  rail: { W: 0, L: 6, H: .55, label: 'Zábradlí' },
  stairs: { W: 4, n: 6, d: .42, sh: .24, top: 3, label: 'Schody' },
};
const RAD72 = 1.25;
let GRAF_MODE = false;
function makeProfile(t, p) {
  if (t === 'kicker' || t === 'kickerBig') return { u0: 0, u1: p.L, f: u => p.H * Math.pow(u / p.L, p.pow), n: 14 };
  if (t === 'quarter' || t === 'quarterBig') { const us = p.R * Math.sin(RAD72), hm = p.R * (1 - Math.cos(RAD72)); p.us = us; p.hm = hm; return { u0: 0, u1: us + p.D, f: u => u < us ? p.R - Math.sqrt(p.R * p.R - u * u) : hm, n: 20, brk: us }; }
  if (t === 'bank' || t === 'sbank') return { u0: 0, u1: p.L + p.D, f: u => u < p.L ? (p.smooth ? p.H * (1 - Math.cos(Math.PI * u / p.L)) / 2 : p.H * u / p.L) : p.H, n: p.smooth ? 26 : 3, brk: p.L };
  if (t === 'funbox') { const a = p.T / 2 + p.L; return { u0: -a, u1: a, f: u => Math.abs(u) <= p.T / 2 ? p.H : p.H * (1 - (Math.abs(u) - p.T / 2) / p.L), n: 4, pts: [-a, -p.T / 2, p.T / 2, a] }; }
  if (t === 'ledge' || t === 'box' || t === 'bench') return { u0: -p.L / 2, u1: p.L / 2, f: () => p.H, n: 2 };
  if (t === 'stairs') { const H = p.n * p.sh; p.H = H; const end = p.top + p.n * p.d; return { u0: 0, u1: end, f: u => u <= p.top ? H : H - Math.ceil((u - p.top) / p.d - 1e-6) * p.sh, n: 0, stairs: true }; }
  return null;
}
const RAMPMATS = {};
function rampMaterial(p, graf) { if (p.wood) return mat('#7a5a3a', .8, 0, { map: TEX.wood }); const k = graf ? 'g' : 'n'; if (!RAMPMATS[k]) { RAMPMATS[k] = new THREE.MeshStandardMaterial({ map: graf ? TEX.rampGraf : TEX.ramp, color: '#ffffff', roughness: .7, side: THREE.DoubleSide, normalMap: TEX.concreteN, normalScale: new THREE.Vector2(.5, .5) }); registerWet(RAMPMATS[k], .32); } return RAMPMATS[k]; }
function extrudeMesh(prof, Wd, material) {
  const pos = [], uv = [], idx = [];
  let us = [];
  if (prof.pts) us = prof.pts.slice();
  else if (prof.stairs) { /* handled separately */ }
  else { for (let i = 0; i <= prof.n; i++) us.push(prof.u0 + (prof.u1 - prof.u0) * i / prof.n); if (prof.brk !== undefined && !us.includes(prof.brk)) { us.push(prof.brk); us.sort((a, b) => a - b); } }
  const hw = Wd / 2;
  const quad = (a, b, c, d) => { idx.push(a, b, c, a, c, d); };
  const v = (x, y, z, s, t) => { pos.push(x, y, z); uv.push(s, t); return pos.length / 3 - 1; };
  // top
  let arc = 0;
  for (let i = 0; i < us.length; i++) {
    const u = us[i], h = prof.f(u);
    if (i > 0) arc += Math.hypot(u - us[i - 1], h - prof.f(us[i - 1]));
    v(-hw, h, u, -hw / 2, arc / 2); v(hw, h, u, hw / 2, arc / 2);
    if (i > 0) { const k = pos.length / 3 - 4; quad(k, k + 1, k + 3, k + 2); }
  }
  // sides
  for (const sx of [-hw, hw]) {
    for (let i = 0; i < us.length - 1; i++) {
      const u0 = us[i], u1 = us[i + 1], h0 = prof.f(u0), h1 = prof.f(u1);
      const a = v(sx, 0, u0, u0 / 2, 0), b = v(sx, h0, u0, u0 / 2, h0 / 2), c = v(sx, h1, u1, u1 / 2, h1 / 2), d = v(sx, 0, u1, u1 / 2, 0);
      quad(a, b, c, d);
    }
  }
  // ends
  for (const u of [us[0], us[us.length - 1]]) { const h = prof.f(u); if (h > 0.01) { const a = v(-hw, 0, u, 0, 0), b = v(hw, 0, u, Wd / 2, 0), c = v(hw, h, u, Wd / 2, h / 2), d = v(-hw, h, u, 0, h / 2); quad(a, b, c, d); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = mesh(g, material, true, true);
  return m;
}
const steelM = () => mat('#b8bec6', .25, .9);
function addRamp(type, x, z, dir, opt = {}) {
  const p = Object.assign({}, RT[type], opt.p || {});
  const prof = makeProfile(type, p);
  const y0 = opt.y0 !== undefined ? opt.y0 : baseAt(x, z);
  const r = { type, x, z, dir, s: Math.sin(dir), c: Math.cos(dir), p, prof, y0, hw: p.W / 2, rails: [], user: !!opt.user };
  const group = new THREE.Group(); group.position.set(x, y0, z); group.rotation.y = dir;
  const material = rampMaterial(p, opt.graf || GRAF_MODE);
  if (prof && !prof.stairs) group.add(extrudeMesh(prof, p.W, material));
  if (prof && prof.stairs) {
    const H = p.H;
    const plat = mesh(new THREE.BoxGeometry(p.W, H, p.top), material, true, true); plat.position.set(0, H / 2, p.top / 2); group.add(plat);
    for (let i = 0; i < p.n; i++) { const h = H - (i + 1) * p.sh; if (h <= 0.001) continue; const st = mesh(new THREE.BoxGeometry(p.W, h, p.d), material, true, true); st.position.set(0, h / 2, p.top + i * p.d + p.d / 2); group.add(st); }
    // handrails both sides
    for (const s of [-1, 1]) {
      const vx = s * (p.W / 2 - .25);
      addRailLocal(r, group, vx, p.top - .2, H + .85, vx, p.top + p.n * p.d + .3, .85 - .3 * p.sh, 'handrail', true);
    }
  }
  if (type === 'quarter' || type === 'quarterBig') { addRailLocal(r, group, -p.W / 2, p.us, p.hm, p.W / 2, p.us, p.hm, 'coping', false, true); }
  if (type === 'funbox') {
    for (const s of [-1, 1]) addRailLocal(r, group, -p.W / 2, s * p.T / 2, p.H, p.W / 2, s * p.T / 2, p.H, 'coping', false, true);
    for (const s of [-1, 1]) addRailLocal(r, group, s * p.W / 2, -p.T / 2, p.H, s * p.W / 2, p.T / 2, p.H, 'ledge', false, true);
  }
  if (type === 'ledge' || type === 'box' || type === 'bench') {
    for (const s of [-1, 1]) addRailLocal(r, group, s * p.W / 2, -p.L / 2, p.H, s * p.W / 2, p.L / 2, p.H, type === 'bench' ? 'bench' : 'ledge', false, true);
    if (type === 'bench') { const back = mesh(new THREE.BoxGeometry(.06, .45, p.L), mat('#7a5a3a', .8, 0, { map: TEX.wood })); back.position.set(-p.W / 2 + .03, p.H + .3, 0); group.add(back); for (const s of [-1, 1]) { const leg = mesh(new THREE.BoxGeometry(p.W, p.H, .08), mat('#2a2a2a', .5, .6)); leg.position.set(0, p.H / 2, s * (p.L / 2 - .15)); group.add(leg); } }
  }
  if (type === 'rail') { addRailLocal(r, group, 0, -p.L / 2, p.H, 0, p.L / 2, p.H, 'rail', true); }
  if (type === 'kicker' || type === 'kickerBig') { const lip = mesh(new THREE.BoxGeometry(p.W, .04, .08), steelM()); lip.position.set(0, p.H - .01, p.L - .04); group.add(lip); }
  if (type === 'ledge' || type === 'box') { group.children[0].material = mat('#8d8a84', .7, 0, { map: TEX.concrete }); }
  r.mesh = group;
  if (!opt.noMesh) SCENE.add(group);
  // bounds
  if (prof) {
    const ex = Math.max(Math.abs(prof.u0), Math.abs(prof.u1)) + 0.5, R = Math.hypot(ex, p.W / 2 + .5);
    r.aabb = [x - R, x + R, z - R, z + R];
    gridAdd(W.rampGrid, r, x - R, x + R, z - R, z + R, RCS);
  }
  W.ramps.push(r);
  return r;
}
function addRailLocal(r, group, v0, u0, h0, v1, u1, h1, kind, posts, invisible) {
  const L = Math.hypot(v1 - v0, u1 - u0, h1 - h0);
  if (!invisible) {
    const rm = mesh(new THREE.CylinderGeometry(.03, .03, L, 10), steelM());
    rm.position.set((v0 + v1) / 2, (h0 + h1) / 2, (u0 + u1) / 2);
    const dir = new THREE.Vector3(v1 - v0, h1 - h0, u1 - u0).normalize();
    rm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    group.add(rm);
    if (posts) { const n = Math.max(2, Math.round(L / 2.2) + 1); for (let i = 0; i < n; i++) { const t = i / (n - 1) * 0.9 + 0.05; const ph = h0 + (h1 - h0) * t; const po = mesh(new THREE.CylinderGeometry(.025, .025, ph, 8), mat('#3a3d44', .4, .7)); po.position.set(v0 + (v1 - v0) * t, ph / 2, u0 + (u1 - u0) * t); group.add(po); } }
  } else if (kind === 'coping') {
    const rm = mesh(new THREE.CylinderGeometry(.035, .035, L, 10), steelM()); rm.position.set((v0 + v1) / 2, (h0 + h1) / 2 - .01, (u0 + u1) / 2);
    const dir = new THREE.Vector3(v1 - v0, h1 - h0, u1 - u0).normalize(); rm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); group.add(rm);
  }
  const toW = (v, u) => [r.x + v * r.c + u * r.s, r.z - v * r.s + u * r.c];
  const [ax, az] = toW(v0, u0), [bx, bz] = toW(v1, u1);
  const rail = { ax, ay: r.y0 + h0, az, bx, by: r.y0 + h1, bz, kind, ramp: r };
  rail.len = Math.hypot(bx - ax, rail.by - rail.ay, bz - az); rail.hl = Math.hypot(bx - ax, bz - az);
  W.rails.push(rail); r.rails.push(rail);
  gridAdd(W.railGrid, rail, Math.min(ax, bx) - 1, Math.max(ax, bx) + 1, Math.min(az, bz) - 1, Math.max(az, bz) + 1, RCS);
  return rail;
}
function removeRamp(r) {
  SCENE.remove(r.mesh); r.mesh.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  gridRemove(W.rampGrid, r);
  for (const rl of r.rails) { gridRemove(W.railGrid, rl); const i = W.rails.indexOf(rl); if (i >= 0) W.rails.splice(i, 1); }
  const i = W.ramps.indexOf(r); if (i >= 0) W.ramps.splice(i, 1);
}

/* ---------- ground ---------- */
function baseAt(x, z) {
  if (Math.abs(x) > HALF || Math.abs(z) > HALF) return 0;
  const lx = x + HALF - Math.floor((x + HALF) / CELL) * CELL, lz = z + HALF - Math.floor((z + HALF) / CELL) * CELL;
  return (lx >= ROAD / 2 && lx <= CELL - ROAD / 2 && lz >= ROAD / 2 && lz <= CELL - ROAD / 2) ? CURB : 0;
}
function groundAt(x, z) {
  let h = baseAt(x, z);
  const cell = gridGet(W.rampGrid, x, z, RCS);
  if (cell) for (let i = 0; i < cell.length; i++) {
    const r = cell[i]; if (!r.prof) continue;
    const dx = x - r.x, dz = z - r.z, u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s;
    if (v < -r.hw || v > r.hw || u < r.prof.u0 || u > r.prof.u1) continue;
    const y = r.y0 + r.prof.f(u); if (y > h) h = y;
  }
  for (const w of W.water) if ((x - w.x) ** 2 + (z - w.z) ** 2 < w.r * w.r) return h - 0.6;
  return h;
}
function inWater(x, z) { for (const w of W.water) if ((x - w.x) ** 2 + (z - w.z) ** 2 < (w.r - .3) ** 2) return true; return false; }
function addBox(x0, x1, z0, z1, h) { const b = { x0, x1, z0, z1, h }; W.boxes.push(b); gridAdd(W.colGrid, b, x0, x1, z0, z1, CCS); return b; }
function addCircle(x, z, r, h) { const c = { x, z, r, h }; W.circles.push(c); gridAdd(W.colGrid, c, x - r, x + r, z - r, z + r, CCS); return c; }
/* push a circle (px,pz,rad) out of solids; returns {nx,nz,depth} or null */
function collide(px, pz, rad, py) {
  const cell = gridGet(W.colGrid, px, pz, CCS); if (!cell) return null;
  let best = null;
  for (const o of cell) {
    if (o.h !== undefined && py > o.h - 0.1) continue;
    if (o.r !== undefined) {
      const dx = px - o.x, dz = pz - o.z, d = Math.hypot(dx, dz), m = o.r + rad;
      if (d < m && d > 1e-5) { const dep = m - d; if (!best || dep > best.depth) best = { nx: dx / d, nz: dz / d, depth: dep }; }
    } else {
      const cx = clamp(px, o.x0, o.x1), cz = clamp(pz, o.z0, o.z1), dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
      if (d < rad) {
        let nx, nz, dep;
        if (d > 1e-5) { nx = dx / d; nz = dz / d; dep = rad - d; }
        else { const l = px - o.x0, r_ = o.x1 - px, t = pz - o.z0, b = o.z1 - pz, m = Math.min(l, r_, t, b); if (m === l) { nx = -1; nz = 0; } else if (m === r_) { nx = 1; nz = 0; } else if (m === t) { nx = 0; nz = -1; } else { nx = 0; nz = 1; } dep = m + rad; }
        if (!best || dep > best.depth) best = { nx, nz, depth: dep };
      }
    }
  }
  return best;
}
function solidAt(x, z, y) { const c = collide(x, z, 0.05, y); return !!c; }

/* ---------- city build ---------- */
let SCENE;
const SPECIAL = {
  '3,3': 'plaza', '4,3': 'skatepark', '1,6': 'mega', '5,2': 'bowl', '6,4': 'park', '5,5': 'lot',
  '2,3': 'shop:garage', '3,4': 'shop:fashion', '3,2': 'shop:bar', '4,4': 'shop:weapons',
};
const DISTRICTS = ['Žižkov', 'Vinohrady', 'Karlín', 'Holešovice', 'Smíchov', 'Nusle', 'Letná', 'Libeň', 'Dejvice', 'Vršovice', 'Košíře', 'Strašnice'];
const STREETS_X = ['Vinohradská', 'Národní', 'Sokolská', 'Korunní', 'Italská', 'Seifertova', 'Husitská', 'Moskevská', 'Plzeňská'];
const STREETS_Z = ['Ječná', 'Žitná', 'Legerova', 'Rumunská', 'Bělehradská', 'Spálená', 'Vodičkova', 'Myslíkova', 'Lazarská'];

function buildWorld(scene) {
  SCENE = scene;
  const rnd = mulberry(77);
  // ground (roads)
  const gsize = NB * CELL + 600;
  TEX.asphalt.repeat.set(gsize / 10, gsize / 10);
  TEX.asphaltN.repeat.copy(TEX.asphalt.repeat);
  const ground = mesh(new THREE.PlaneGeometry(gsize, gsize), new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: .92, normalMap: TEX.asphaltN, normalScale: new THREE.Vector2(.9, .9) }), false, true);
  registerWet(ground.material, .18);
  buildAtlas(); TEX.rampGraf = graffitiConcreteTex();
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  // blocks
  const swGeo = new THREE.BoxGeometry(BLOCK, CURB, BLOCK);
  const uvs = swGeo.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) * BLOCK / 4, uvs.getY(i) * BLOCK / 4);
  const swM = new THREE.MeshStandardMaterial({ map: TEX.sidewalk, roughness: .85, normalMap: TEX.sidewalkN, normalScale: new THREE.Vector2(.8, .8) }); registerWet(swM, .3);
  // markings
  const dashGeo = new THREE.PlaneGeometry(.18, 3); const dashM = new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: .7 });
  const dashes = [], zebra = [];
  for (let k = 0; k <= NB; k++) {
    const c = -HALF + k * CELL;
    for (let t = -HALF; t < HALF; t += 6) {
      const lt = t + HALF - Math.floor((t + HALF) / CELL) * CELL; if (lt < ROAD / 2 + 3 || lt > CELL - ROAD / 2 - 3) continue;
      dashes.push([c, t + 1.5, 0]); dashes.push([t + 1.5, c, Math.PI / 2]);
    }
  }
  const dm = new THREE.InstancedMesh(dashGeo, dashM, dashes.length); const o3 = new THREE.Object3D();
  dashes.forEach((d, i) => { o3.position.set(d[0], 0.012, d[1]); o3.rotation.set(-Math.PI / 2, 0, d[2]); o3.updateMatrix(); dm.setMatrixAt(i, o3.matrix); });
  dm.receiveShadow = true; scene.add(dm);
  for (let kx = 0; kx <= NB; kx++) for (let kz = 0; kz <= NB; kz++) {
    const x = -HALF + kx * CELL, z = -HALF + kz * CELL;
    for (const [ox, oz, rot] of [[0, ROAD / 2 + 1.8, 0], [0, -ROAD / 2 - 1.8, 0], [ROAD / 2 + 1.8, 0, 1], [-ROAD / 2 - 1.8, 0, 1]])
      for (let s = -6; s <= 6; s += 1.5) zebra.push([x + ox + (rot ? 0 : s), z + oz + (rot ? s : 0), rot]);
  }
  const zm = new THREE.InstancedMesh(new THREE.PlaneGeometry(.75, 3.2), dashM, zebra.length);
  zebra.forEach((d, i) => { o3.position.set(d[0], 0.013, d[1]); o3.rotation.set(-Math.PI / 2, 0, d[2] ? Math.PI / 2 : 0); o3.updateMatrix(); zm.setMatrixAt(i, o3.matrix); });
  zm.receiveShadow = true; scene.add(zm);

  const trees = [], lamps = [];
  const facadeMats = {};
  for (const st of Object.keys(TEX.facades)) {
    const m = new THREE.MeshStandardMaterial({ map: TEX.facades[st].map, emissiveMap: TEX.facades[st].emi, emissive: '#ffffff', emissiveIntensity: 0, roughness: st === 'glass' ? .12 : .82, metalness: st === 'glass' ? .7 : 0, normalMap: TEX.facades[st].nrm, normalScale: new THREE.Vector2(.9, .9) });
    facadeMats[st] = m; W.windowMats.push(m);
  }
  const roofM = new THREE.MeshStandardMaterial({ color: '#4a4c52', roughness: .9 });

  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
    const cx = blockCenter(i), cz = blockCenter(j);
    const sw = mesh(swGeo, swM, false, true); sw.position.set(cx, CURB / 2, cz); scene.add(sw);
    const B = new Batches();
    const kind = SPECIAL[i + ',' + j] || 'city';
    const zoneName = kind === 'city' ? DISTRICTS[(i * 3 + j * 5) % DISTRICTS.length] : null;
    // sidewalk props along ring
    const ring = BLOCK / 2 - 1.2;
    for (let t = -ring + 6; t <= ring - 6; t += 16) {
      for (const [x, z] of [[cx + t, cz - ring], [cx + t, cz + ring], [cx - ring, cz + t], [cx + ring, cz + t]]) {
        lamps.push([x, z]); addCircle(x, z, .16, 6);
      }
    }
    if (kind !== 'park' && kind !== 'mega') for (let t = -ring + 14; t <= ring - 10; t += 16) {
      for (const [x, z] of [[cx + t, cz - ring + 1.4], [cx + t, cz + ring - 1.4], [cx - ring + 1.4, cz + t], [cx + ring - 1.4, cz + t]]) {
        if (rnd() < .55) { trees.push([x, z, .8 + rnd() * .5]); addCircle(x, z, .3, 8); }
        else if (rnd() < .3 && kind === 'city') { const along = Math.abs(x - cx) > Math.abs(z - cz) ? 0 : Math.PI / 2; addRamp('bench', x, z, along); }
      }
    }
    if (kind === 'city') buildCityBlock(cx, cz, rnd, facadeMats, roofM, trees, zoneName, B);
    else if (kind.startsWith('shop:')) buildShopBlock(cx, cz, kind.slice(5), rnd, facadeMats, roofM, trees);
    else buildSpecial(kind, cx, cz, rnd, trees);
    GRAF_MODE = false;
    streetFurniture(B, i, j, kind, rnd); B.build();
  }
  // skyline ring beyond edges
  const skyM = new THREE.MeshStandardMaterial({ color: '#2d3038', roughness: 1, emissiveMap: TEX.facades.dark.emi, emissive: '#ffffff', emissiveIntensity: 0, map: TEX.facades.dark.map });
  W.windowMats.push(skyM);
  for (let k = 0; k < 120; k++) {
    const side = k % 4, t = -HALF - 40 + (Math.floor(k / 4) / 30) * (NB * CELL + 80);
    const d = HALF + 30 + rnd() * 60, w = 14 + rnd() * 20, h = 20 + rnd() * 70;
    const x = side === 0 ? t : side === 1 ? t : side === 2 ? d : -d, z = side === 0 ? d : side === 1 ? -d : t;
    const b = buildingMesh(w, h, w, skyM, roofM); b.position.set(x, 0, z); scene.add(b);
  }
  // world edge walls
  addBox(-EDGE - 20, -EDGE, -EDGE - 20, EDGE + 20, 999); addBox(EDGE, EDGE + 20, -EDGE - 20, EDGE + 20, 999);
  addBox(-EDGE - 20, EDGE + 20, -EDGE - 20, -EDGE, 999); addBox(-EDGE - 20, EDGE + 20, EDGE, EDGE + 20, 999);
  // trees instanced
  const trunkG = new THREE.CylinderGeometry(.12, .18, 2.6, 7); trunkG.translate(0, 1.3, 0);
  const cards = []; const C0 = new THREE.Vector3(0, 3.8, 0);
  for (let k = 0; k < 3; k++) cards.push({ g: new THREE.PlaneGeometry(3.8, 3.2), m: MX(0, 3.8, 0, k * Math.PI / 3) });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cards.push({ g: new THREE.PlaneGeometry(2.4, 2.2), m: MX(Math.cos(a) * .9, 3.6 + (k % 2) * .8, Math.sin(a) * .9, a + .6, 1, 1, 1, (Math.random() - .5) * .8, (Math.random() - .5) * .6) }); }
  cards.push({ g: new THREE.PlaneGeometry(3, 3), m: MX(0, 4.9, 0, .4, 1, 1, 1, -Math.PI / 2) });
  const crownG = mergeParts(cards);
  { const p = crownG.attributes.position, n = crownG.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(C0).normalize(); v.y = v.y * .6 + .5; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  const tr = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ map: barkTex(), roughness: .95 }), trees.length);
  const cr = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }), trees.length);
  cr.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(), alphaTest: .45, side: THREE.DoubleSide });
  const col = new THREE.Color();
  trees.forEach((t, i) => { o3.position.set(t[0], CURB, t[1]); o3.rotation.set(0, rnd() * 6, 0); o3.scale.set(t[2], t[2] * (.9 + rnd() * .3), t[2]); o3.updateMatrix(); tr.setMatrixAt(i, o3.matrix); cr.setMatrixAt(i, o3.matrix); col.setHSL(.22 + rnd() * .1, .45 + rnd() * .2, .26 + rnd() * .1); cr.setColorAt(i, col); });
  tr.castShadow = cr.castShadow = true; tr.receiveShadow = cr.receiveShadow = true; scene.add(tr, cr);
  // lamps instanced
  const poleG = new THREE.CylinderGeometry(.06, .09, 5.8, 8); poleG.translate(0, 2.9, 0);
  const headG = new THREE.BoxGeometry(.3, .12, .7); headG.translate(0, 5.8, .25);
  const bulbG = new THREE.BoxGeometry(.22, .04, .5); bulbG.translate(0, 5.73, .25);
  const pm = new THREE.InstancedMesh(poleG, mat('#2b2e33', .5, .7), lamps.length);
  const hm = new THREE.InstancedMesh(headG, mat('#2b2e33', .5, .7), lamps.length);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffb860', emissiveIntensity: 0 }); W.lampMats.push(bulbM);
  const bm = new THREE.InstancedMesh(bulbG, bulbM, lamps.length);
  lamps.forEach((l, i) => { const bc = [Math.round((l[0] + HALF - CELL / 2) / CELL), Math.round((l[1] + HALF - CELL / 2) / CELL)]; const cx = blockCenter(clamp(bc[0], 0, NB - 1)), cz = blockCenter(clamp(bc[1], 0, NB - 1)); const dx = l[0] - cx, dz = l[1] - cz; const rot = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (dz > 0 ? 0 : Math.PI); o3.position.set(l[0], CURB, l[1]); o3.rotation.set(0, rot, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); pm.setMatrixAt(i, o3.matrix); hm.setMatrixAt(i, o3.matrix); bm.setMatrixAt(i, o3.matrix); });
  pm.castShadow = true; scene.add(pm, hm, bm);
  // lamp glow pools (night) — a few fake light pools near center as decals
  W.lampPositions = lamps;
  const TB = new Batches(); buildTramLine(TB); TB.build();
  buildTrafficLights(); buildParkedCars(rnd);
}
function buildingMesh(w, h, d, m, roofM) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
  const uv = g.attributes.uv;
  // face order +x,-x,+y,-y,+z,-z ; 4 verts each
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 12, uv.getY(i) * dims[f][1] / 12.8); }
  const b = mesh(g, [m, m, roofM, roofM, m, m], true, true);
  return b;
}
function buildCityBlock(cx, cz, rnd, fm, roofM, trees, zoneName, B) {
  const styles = ['panel', 'brick', 'glass', 'old', 'old', 'brick', 'panel', 'dark'];
  const inner = BLOCK / 2 - 4.5;
  const mode = rnd();
  const lots = mode < 0.25 ? [[0, 0, inner * 2, inner * 2]] : [[-inner / 2, -inner / 2, inner, inner], [inner / 2, -inner / 2, inner, inner], [-inner / 2, inner / 2, inner, inner], [inner / 2, inner / 2, inner, inner]];
  const distC = Math.hypot(cx, cz) / HALF;
  lots.forEach(([lx, lz, lw, ld], k) => {
    if (lots.length > 1 && rnd() < 0.12) { // courtyard
      for (let t = 0; t < 4; t++) { const x = cx + lx + (rnd() - .5) * lw * .6, z = cz + lz + (rnd() - .5) * ld * .6; trees.push([x, z, 1 + rnd() * .5]); addCircle(x, z, .3, 8); }
      if (rnd() < .6) addRamp(rnd() < .5 ? 'ledge' : 'rail', cx + lx, cz + lz, rnd() < .5 ? 0 : Math.PI / 2);
      return;
    }
    const st = pick(styles, rnd);
    let h = (st === 'glass' ? 30 : 12) + rnd() * (st === 'glass' ? 50 : 22) * (1.2 - distC * .6);
    if (st === 'old') h = 14 + rnd() * 8;
    const w = lw - 1 - rnd() * 3, d = ld - 1 - rnd() * 3;
    const b = buildingMesh(w, h, d, fm[st], roofM); b.position.set(cx + lx, CURB, cz + lz); SCENE.add(b);
    addBox(cx + lx - w / 2, cx + lx + w / 2, cz + lz - d / 2, cz + lz + d / 2, h + CURB);
    const faces = lots.length === 1 ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[Math.sign(lx), 0], [0, Math.sign(lz)]];
    decorateBuilding(B, cx + lx, cz + lz, w, d, h, st, rnd, faces);
    if (st === 'old' && rnd() < .7) { const rf = mesh(new THREE.ConeGeometry(Math.min(w, d) * .6, 4, 4), mat('#8a3b2a', .8)); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.min(w, d), 1, d / Math.min(w, d)); rf.position.set(cx + lx, CURB + h + 2, cz + lz); rf.castShadow = true; SCENE.add(rf); }
  });
  W.zones.push({ name: zoneName, x0: cx - BLOCK / 2, x1: cx + BLOCK / 2, z0: cz - BLOCK / 2, z1: cz + BLOCK / 2 });
}
const SHOPDEF = {
  garage: { name: 'Ride Garage', sub: 'Koloběžky · díly · tuning', sign: 'RIDE GARAGE', bg: '#111', fg: '#ff8a1f', face: 'w' },
  fashion: { name: 'Drip Store', sub: 'Oblečení · helmy · boty', sign: 'DRIP STORE', bg: '#f2efe8', fg: '#111', face: 's' },
  bar: { name: 'Bar U Zlatého kola', sub: 'Pivo · panáky · kofola', sign: 'BAR U ZLATÉHO KOLA', bg: '#2a1408', fg: '#ffcf6b', face: 'n' },
  weapons: { name: 'Zbraně & Sport', sub: 'Pálky · paintball · paralyzéry', sign: 'ZBRANĚ & SPORT', bg: '#1c2a1c', fg: '#e8e2d0', face: 'w' },
  barber: { name: 'Studio Look', sub: 'Postava · vlasy · tetování', sign: 'TATTOO & BARBER', bg: '#2a0f2a', fg: '#ff7ad9', face: 'e' },
};
function buildShopBlock(cx, cz, shop, rnd, fm, roofM, trees) {
  const def = SHOPDEF[shop];
  const inner = BLOCK / 2 - 4.5;
  // shop on facing side, regular buildings elsewhere
  const f = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] }[def.face];
  const sw = 20, sd = 14, sh = 9;
  const sx = cx + f[0] * (inner - sd / 2), sz = cz + f[1] * (inner - sd / 2);
  const rotY = Math.atan2(f[0], f[1]);
  const g = new THREE.Group(); g.position.set(sx, CURB, sz); g.rotation.y = rotY; SCENE.add(g);
  const wallM = mat(shop === 'fashion' ? '#e8e4dc' : shop === 'bar' ? '#5a3a24' : '#33363d', .8);
  const body = mesh(new THREE.BoxGeometry(sw, sh, sd), [wallM, wallM, roofM, roofM, wallM, wallM], true, true); body.position.y = sh / 2; g.add(body);
  const glassM = new THREE.MeshStandardMaterial({ color: '#1e2a36', roughness: .05, metalness: .7, emissive: '#ffcf8a', emissiveIntensity: 0.25 }); glassM.userData.min = .25; W.windowMats.push(glassM);
  const win = mesh(new THREE.PlaneGeometry(sw - 3, 3.6), glassM, false); win.position.set(0, 2.4, sd / 2 + .02); g.add(win);
  const sign = mesh(new THREE.BoxGeometry(sw - 2, 1.8, .3), [mat('#111'), mat('#111'), mat('#111'), mat('#111'), new THREE.MeshStandardMaterial({ map: signTex(def.sign, def.bg, def.fg), emissive: '#ffffff', emissiveMap: signTex(def.sign, def.bg, def.fg), emissiveIntensity: .35 }), mat('#111')], false);
  sign.position.set(0, 5.6, sd / 2 + .2); g.add(sign); sign.material[4].userData.min = .45; W.windowMats.push(sign.material[4]);
  const awn = mesh(new THREE.BoxGeometry(sw - 2, .12, 2), mat(def.fg, .7)); awn.position.set(0, 4.4, sd / 2 + 1); awn.rotation.x = .15; g.add(awn);
  addBox(sx - (f[0] ? sd : sw) / 2, sx + (f[0] ? sd : sw) / 2, sz - (f[0] ? sw : sd) / 2, sz + (f[0] ? sw : sd) / 2, sh + CURB);
  // marker at door (on sidewalk in front)
  const mx = sx + f[0] * (sd / 2 + 3), mz = sz + f[1] * (sd / 2 + 3);
  addMarker(mx, mz, def.fg);
  W.pois.push({ id: shop, kind: 'shop', name: def.name, sub: def.sub, x: mx, z: mz, r: 3.2, face: rotY });
  // other buildings: back half
  const st = pick(['brick', 'old', 'panel'], rnd);
  const bx = cx - f[0] * inner / 2, bz = cz - f[1] * inner / 2, bw = f[0] ? inner - 2 : inner * 2 - 2, bd = f[0] ? inner * 2 - 2 : inner - 2, bh = 14 + rnd() * 16;
  const b = buildingMesh(bw, bh, bd, fm[st], roofM); b.position.set(bx, CURB, bz); SCENE.add(b);
  addBox(bx - bw / 2, bx + bw / 2, bz - bd / 2, bz + bd / 2, bh + CURB);
  // side lots
  for (const s of [-1, 1]) {
    const along = sw / 2 + 7 + 1;
    const w = f[0] ? sd : 14, d = f[0] ? 14 : sd;
    const x = f[0] ? sx : cx + s * along, z = f[0] ? cz + s * along : sz;
    const st2 = pick(['brick', 'old', 'panel', 'glass'], rnd), h2 = 12 + rnd() * 20;
    const b2 = buildingMesh(w, h2, d, fm[st2], roofM); b2.position.set(x, CURB, z);
    SCENE.add(b2); addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2, h2 + CURB);
  }
  W.zones.push({ name: def.name, x0: cx - BLOCK / 2, x1: cx + BLOCK / 2, z0: cz - BLOCK / 2, z1: cz + BLOCK / 2 });
}
const MARKERS = [];
function addMarker(x, z, color) {
  const g = new THREE.Group(); g.position.set(x, CURB + .02, z);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.4, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; g.add(ring);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  col.position.y = 1.2; g.add(col);
  SCENE.add(g); MARKERS.push(g); return g;
}
function floorPlane(cx, cz, w, d, tex, rep, y = CURB + .004) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / rep, d / rep);
  const nm = tex === TEX.concrete ? TEX.concreteN : tex === TEX.sidewalk ? TEX.sidewalkN : null; let n2 = null;
  if (nm) { n2 = nm.clone(); n2.needsUpdate = true; n2.repeat.copy(t.repeat); }
  const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: .85, normalMap: n2, normalScale: new THREE.Vector2(.6, .6) }), false, true);
  if (tex !== TEX.grass) registerWet(m.material, .3);
  m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz); SCENE.add(m); return m;
}
function fence(cx, cz, half, gapSide) {
  const pm = mat('#3a3d44', .5, .6), nm = new THREE.MeshStandardMaterial({ color: '#9aa0a8', roughness: .6, metalness: .6, transparent: true, opacity: .35, side: THREE.DoubleSide });
  for (const [ax, az, horiz] of [[0, -half, 1], [0, half, 1], [-half, 0, 0], [half, 0, 0]]) {
    const len = half * 2;
    for (const seg of [-1, 1]) {
      const segLen = len / 2 - 4;
      const ox = horiz ? seg * (2 + segLen / 2) : 0, oz = horiz ? 0 : seg * (2 + segLen / 2);
      const n = mesh(new THREE.PlaneGeometry(segLen, 2.2), nm, false); n.position.set(cx + ax + ox, CURB + 1.1, cz + az + oz); n.rotation.y = horiz ? 0 : Math.PI / 2; SCENE.add(n);
      const x0 = cx + ax + ox - (horiz ? segLen / 2 : .1), x1 = cx + ax + ox + (horiz ? segLen / 2 : .1), z0 = cz + az + oz - (horiz ? .1 : segLen / 2), z1 = cz + az + oz + (horiz ? .1 : segLen / 2);
      addBox(x0, x1, z0, z1, 2.4);
      const top = mesh(new THREE.CylinderGeometry(.04, .04, segLen, 6), pm); top.rotation.z = Math.PI / 2; if (!horiz) top.rotation.set(Math.PI / 2, 0, 0); top.position.set(cx + ax + ox, CURB + 2.2, cz + az + oz); SCENE.add(top);
    }
  }
}
function buildSpecial(kind, cx, cz, rnd, trees) {
  GRAF_MODE = kind === 'skatepark' || kind === 'bowl' || kind === 'mega';
  const P = (type, x, z, dir, opt) => addRamp(type, cx + x, cz + z, dir, opt);
  if (kind === 'skatepark') {
    floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 8);
    P('quarterBig', -16, 7, 0); P('quarterBig', -16, -7, Math.PI);
    P('funbox', 10, 0, 0, { p: { W: 5 } });
    P('kicker', 3, -17, 0); P('kicker', 17, -17, 0); P('kickerBig', 10, 12, Math.PI);
    P('rail', 21, 1, 0, { p: { L: 7 } }); P('rail', 1, 2, 0, { p: { L: 6, H: .4 } });
    P('ledge', 10, -9, Math.PI / 2, { p: { L: 7 } });
    P('quarter', 24.5, -6, Math.PI / 2, { p: { W: 10 } });
    P('quarter', -24.5, 20, -Math.PI / 2, { p: { W: 8 } });
    P('bank', -2, 21, 0, { p: { W: 6 } });
    P('box', -2, -22, Math.PI / 2, { p: { L: 6 } });
    P('quarter', 14, 24, 0, { p: { W: 12 } });
    P('quarter', 14, -24, Math.PI, { p: { W: 12 } });
    fence(cx, cz, BLOCK / 2 - 2.2);
    W.pois.push({ id: 'skatepark', kind: 'spot', name: 'Skatepark Štvanice', x: cx, z: cz, r: 0 });
    W.zones.push({ name: 'Skatepark Štvanice', x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
  } else if (kind === 'plaza') {
    floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 4);
    P('stairs', 0, 6, Math.PI, { p: { W: 6 } }); P('bank', 0, 10, Math.PI, { p: { L: 4, H: 1.44, D: 0, W: 6 } });
    P('stairs', -16, 18, Math.PI / 2, { p: { W: 4, n: 4 } }); P('bank', -19, 18, Math.PI / 2, { p: { L: 3, H: .96, D: 0, W: 4 } });
    P('ledge', 12, 4, 0, { p: { L: 8, H: .5 } }); P('ledge', 16, 4, 0, { p: { L: 8, H: .5 } });
    P('ledge', -12, -6, Math.PI / 2, { p: { L: 6 } });
    P('rail', 0, -14, Math.PI / 2, { p: { L: 8, H: .5 } });
    P('box', 2, -22, 0, { p: { L: 5, W: 2.2 } });
    // fountain
    const f = mesh(new THREE.CylinderGeometry(3.2, 3.4, .7, 32), mat('#b9b3a8', .7)); f.position.set(cx - 14, CURB + .35, cz - 16); SCENE.add(f);
    const wtr = mesh(new THREE.CylinderGeometry(2.9, 2.9, .05, 32), new THREE.MeshStandardMaterial({ color: '#3b7a9c', roughness: .05, metalness: .3, transparent: true, opacity: .85 }), false); wtr.position.set(cx - 14, CURB + .62, cz - 16); SCENE.add(wtr);
    const jet = mesh(new THREE.CylinderGeometry(.1, .35, 2.4, 10), new THREE.MeshStandardMaterial({ color: '#cfe8f5', transparent: true, opacity: .5 }), false); jet.position.set(cx - 14, CURB + 1.8, cz - 16); SCENE.add(jet);
    addCircle(cx - 14, cz - 16, 3.4, .85);
    buildRGTower(cx + 16, cz - 16);
    for (let k = 0; k < 8; k++) { const x = cx + (rnd() - .5) * 50, z = cz + 22 + rnd() * 6; trees.push([x, z, 1.1]); addCircle(x, z, .3, 8); }
    W.pois.push({ id: 'plaza', kind: 'spot', name: 'Čurkovice', x: cx, z: cz, r: 0 });
    W.zones.push({ name: 'Čurkovice', x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
    W.spawn = { x: cx + 6, z: cz - 6, h: 0 };
  } else if (kind === 'mega') {
    floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 8);
    P('sbank', 0, -4, Math.PI, { p: { W: 6, L: 18, H: 8, D: 4 } });
    P('kickerBig', 0, 2, 0, { p: { W: 4, H: 2.3, L: 4.4 } });
    P('sbank', 0, 26, Math.PI, { p: { W: 8, L: 12, H: 4, D: 1.2 } });
    const tw = mesh(new THREE.BoxGeometry(1.2, 8.15, 1.2), mat('#ff8a1f', .5, .3)); tw.position.set(cx + 4.2, 4.1, cz - 24); SCENE.add(tw); addBox(cx + 3.6, cx + 4.8, cz - 24.6, cz - 23.4, 9);
    W.pois.push({ id: 'mega', kind: 'lift', name: 'Mega Ramp · výtah nahoru', short: 'Mega Ramp', x: cx + 4.2, z: cz - 21.5, r: 2.8, top: { x: cx, z: cz - 24, y: CURB + 8, h: 0 } });
    addMarker(cx + 4.2, cz - 21.5, '#3ee6ff');
    W.megaGap = { kick: [cx, cz + 6.4], land: [cx, cz + 12, cz + 26] };
    W.zones.push({ name: 'Mega Ramp', x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
  } else if (kind === 'bowl') {
    floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 8);
    P('quarter', 0, 7, 0, { p: { W: 14 } }); P('quarter', 0, -7, Math.PI, { p: { W: 14 } });
    P('quarter', 7, 0, Math.PI / 2, { p: { W: 14 } }); P('quarter', -7, 0, -Math.PI / 2, { p: { W: 14 } });
    P('kicker', -18, -18, Math.PI / 4); P('rail', 18, 18, Math.PI / 4, { p: { L: 8 } }); P('ledge', 18, -18, -Math.PI / 4, { p: { L: 6 } });
    W.pois.push({ id: 'bowl', kind: 'spot', name: 'Bowl Holešovice', x: cx, z: cz, r: 0 });
    W.zones.push({ name: 'Bowl Holešovice', x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
  } else if (kind === 'park') {
    floorPlane(cx, cz, BLOCK - 4, BLOCK - 4, TEX.grass, 6);
    floorPlane(cx, cz, 5, BLOCK - 4, TEX.sidewalk, 4, CURB + .008); floorPlane(cx, cz, BLOCK - 4, 5, TEX.sidewalk, 4, CURB + .009);
    for (let k = 0; k < 46; k++) { const x = cx + (rnd() - .5) * 56, z = cz + (rnd() - .5) * 56; if (Math.abs(x - cx) < 4 || Math.abs(z - cz) < 4) continue; if (Math.hypot(x - cx - 14, z - cz - 14) < 9) continue; trees.push([x, z, 1 + rnd() * .7]); addCircle(x, z, .35, 9); }
    const pond = mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshStandardMaterial({ color: '#2f6f8f', roughness: .06, metalness: .35 }), false, true); pond.rotation.x = -Math.PI / 2; pond.position.set(cx + 14, CURB + .02, cz + 14); SCENE.add(pond);
    W.water.push({ x: cx + 14, z: cz + 14, r: 7 });
    P('kicker', 0, -18, 0); P('rail', 0, 12, 0, { p: { L: 6, H: .45 } }); P('bench', -10, 2.8, Math.PI / 2); P('bench', 10, -2.8, Math.PI / 2);
    W.pois.push({ id: 'park', kind: 'spot', name: 'Letenské sady', x: cx, z: cz, r: 0 });
    W.zones.push({ name: 'Letenské sady', x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
  } else if (kind === 'lot') {
    floorPlane(cx, cz, BLOCK - 6, BLOCK - 6, TEX.concrete, 6);
    const lines = mat('#59e38f', .6);
    for (const [x, z, w, d] of [[0, -26, 52, .2], [0, 26, 52, .2], [-26, 0, .2, 52], [26, 0, .2, 52]]) { const l = mesh(new THREE.PlaneGeometry(w, d), lines, false); l.rotation.x = -Math.PI / 2; l.position.set(cx + x, CURB + .01, cz + z); SCENE.add(l); }
    addMarker(cx, cz - 29, '#59e38f');
    W.pois.push({ id: 'editor', kind: 'park', name: 'Tvůj park · editor', short: 'Tvůj park', x: cx, z: cz - 29, r: 3 });
    W.lot = { cx, cz, half: 25 };
    W.zones.push({ name: 'Tvůj park', x0: cx - 32, x1: cx + 32, z0: cz - 32, z1: cz + 32 });
  }
}
function zoneName(x, z) {
  for (const zn of W.zones) if (x >= zn.x0 && x <= zn.x1 && z >= zn.z0 && z <= zn.z1) return zn.name;
  // on a road
  const kx = Math.round((x + HALF) / CELL), kz = Math.round((z + HALF) / CELL);
  const dx = Math.abs(x - (-HALF + kx * CELL)), dz = Math.abs(z - (-HALF + kz * CELL));
  if (dx < dz) return STREETS_Z[clamp(kx, 0, 8)]; return STREETS_X[clamp(kz, 0, 8)];
}

/* ---------- PEDS ---------- */
const PED_SAY_HIT = ['Au!', 'Co děláš?!', 'Policie!', 'Ty jsi magor!', 'Moje záda!', 'Zavolám mámu!', 'Hej!'];
const PED_SAY_NEAR = ['Pěkný!', 'To je mašina', 'Pozor!', 'Jeď, jeď!', 'Hustý', 'Zpomal!'];
function randomLook(r) {
  const body = pick(['m', 'm', 'f', 'f', 'om', 'of'], r);
  return {
    body, skin: Math.floor(r() * SKIN.length), hair: pick(HAIR, r).id, hairColor: body[0] === 'o' ? 5 + Math.floor(r() * 2) : Math.floor(r() * 9),
    face: body.endsWith('m') && r() < .3 ? 'beard' : 'none', tattoo: r() < .15 ? 'sleeves' : 'none', helmet: r() < .2 ? pick(['cap', 'beanie', 'capback'], r) : 'none',
    top: pick(TOPS, r).id, bottom: pick(BOTTOMS, r).id, shoes: pick(SHOES, r).id, acc: 'none',
  };
}
function spawnPeds(n) {
  for (const p of W.peds) SCENE.remove(p.ch.root);
  W.peds.length = 0;
  const r = mulberry(4242);
  for (let k = 0; k < n; k++) {
    let i, j, tries = 0; do { i = clamp(Math.round(3.5 + (r() - .5) * 2 * (1 + r() * 3)), 0, NB - 1); j = clamp(Math.round(3.5 + (r() - .5) * 2 * (1 + r() * 3)), 0, NB - 1); } while (((SPECIAL[i + ',' + j] && !SPECIAL[i + ',' + j].startsWith('shop') && SPECIAL[i + ',' + j] !== 'plaza') || DISTRICT_AT[i + ',' + j]) && tries++ < 30);
    const lk = randomLook(r), ch = buildCharacter(lk, true);
    SCENE.add(ch.root);
    const ring = BLOCK / 2 - 2.6 - r() * 1.2;
    const p = { ch, female: lk.body === 'f' || lk.body === 'of', old: lk.body[0] === 'o', cx: blockCenter(i), cz: blockCenter(j), ring, s: r() * ring * 8, dir: r() < .5 ? 1 : -1, sp: 1.1 + r() * .5, state: 'walk', t: 0, phase: r() * 6, x: 0, z: 0, yaw: 0, say: 0, paint: null };
    pedPathPos(p); W.peds.push(p);
  }
  if (typeof spawnDistrictPeds === 'function') spawnDistrictPeds();
}
function pedPathPos(p) {
  const L = p.ring * 2, per = L * 4; p.s = ((p.s % per) + per) % per;
  const s = p.s; let x, z, yaw;
  if (s < L) { x = -p.ring + s; z = -p.ring; yaw = Math.PI / 2; }
  else if (s < 2 * L) { x = p.ring; z = -p.ring + (s - L); yaw = 0; }
  else if (s < 3 * L) { x = p.ring - (s - 2 * L); z = p.ring; yaw = -Math.PI / 2; }
  else { x = -p.ring; z = p.ring - (s - 3 * L); yaw = Math.PI; }
  if (p.dir < 0) yaw += Math.PI;
  p.x = p.cx + x; p.z = p.cz + z; p.tyaw = yaw;
}

/* ---------- CARS ---------- */
const CAR_COLORS = ['#d22a2a', '#f2f2f2', '#111', '#2a64d6', '#9aa1ab', '#f6c600', '#0f9f6e', '#6b4a8e', '#c96a2a', '#3a3d44', '#e8325c'];
function spawnCars(n) {
  const r = mulberry(99);
  for (let k = 0; k < n; k++) {
    const horiz = k % 2 === 0, dir = r() < .5 ? 1 : -1; let road = 1 + Math.floor(r() * (NB - 1)); if (horiz && road === 4) road = 3;
    const g = buildCar2(pick(CAR_COLORS, r)); SCENE.add(g);
    const c = { g, horiz, line: -HALF + road * CELL + dir * 3.6 * (horiz ? 1 : -1), dir, t: -HALF + r() * HALF * 2, sp: 10 + r() * 5, cur: 0, honk: 0 };
    c.cur = c.sp; W.cars.push(c);
  }
}
