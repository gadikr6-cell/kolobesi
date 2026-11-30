/* ================= CITY DETAILS (batched geometry) ================= */
function mergeParts(parts) {
  let n = 0;
  const gs = parts.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g; n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  let o = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], g = gs[i], PA = g.attributes.position, NA = g.attributes.normal, UA = g.attributes.uv, r = p.r;
    nm.getNormalMatrix(p.m); c.set(p.c || '#ffffff');
    for (let k = 0; k < PA.count; k++) {
      const j = (o + k) * 3;
      v.fromBufferAttribute(PA, k).applyMatrix4(p.m); pos[j] = v.x; pos[j + 1] = v.y; pos[j + 2] = v.z;
      if (NA) { v.fromBufferAttribute(NA, k).applyMatrix3(nm).normalize(); nor[j] = v.x; nor[j + 1] = v.y; nor[j + 2] = v.z; }
      col[j] = c.r; col[j + 1] = c.g; col[j + 2] = c.b;
      if (UA) { let a = UA.getX(k), b = UA.getY(k); if (r) { a = r[0] + a * r[2]; b = r[1] + b * r[3]; } uv[(o + k) * 2] = a; uv[(o + k) * 2 + 1] = b; }
    }
    o += PA.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}
const _e3 = new THREE.Euler(), _q3 = new THREE.Quaternion();
function MX(x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) { _e3.set(rx, ry, rz, 'YXZ'); _q3.setFromEuler(_e3); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q3, new THREE.Vector3(sx, sy, sz)); }
const DG = {};
const dgeo = (k, f) => DG[k] || (DG[k] = f());
const BOX = () => dgeo('box', () => new THREE.BoxGeometry(1, 1, 1));
const CYL = () => dgeo('cyl', () => new THREE.CylinderGeometry(.5, .5, 1, 12));
const PLANE = () => dgeo('plane', () => new THREE.PlaneGeometry(1, 1));
const DMAT = {};
function detailMats() {
  if (DMAT.solid) return DMAT;
  DMAT.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
  DMAT.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .8 });
  DMAT.glass = new THREE.MeshStandardMaterial({ color: '#0d141c', roughness: .05, metalness: .9, emissive: '#ffc98a', emissiveIntensity: 0 }); W.windowMats.push(DMAT.glass);
  DMAT.sign = new THREE.MeshStandardMaterial({ map: ATLAS.tex, emissiveMap: ATLAS.tex, emissive: '#ffffff', emissiveIntensity: .2, roughness: .45 }); DMAT.sign.userData.min = .22; W.windowMats.push(DMAT.sign);
  DMAT.decal = new THREE.MeshStandardMaterial({ map: ATLAS.tex, transparent: true, alphaTest: .15, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  DMAT.rg = new THREE.MeshStandardMaterial({ map: logoTex('#111111', null, .02), transparent: true, alphaTest: .25, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  DMAT.rgw = new THREE.MeshStandardMaterial({ map: logoTex('#ffffff', null, .02), transparent: true, alphaTest: .25, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  DMAT.ao = new THREE.MeshBasicMaterial({ map: aoTex(), color: '#000000', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  return DMAT;
}
function aoTex() { return canvasTex(8, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.45, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { srgb: false }); }
class Batches {
  constructor() { this.b = { solid: [], metal: [], glass: [], sign: [], decal: [], ao: [], rg: [], rgw: [] }; }
  add(kind, g, m, c, r) { this.b[kind].push({ g, m, c, r }); }
  box(kind, x, y, z, ry, sx, sy, sz, c, r, rx = 0) { this.add(kind, BOX(), MX(x, y, z, ry, sx, sy, sz, rx), c, r); }
  cyl(kind, x, y, z, rad, h, c) { this.add(kind, CYL(), MX(x, y, z, 0, rad * 2, h, rad * 2), c); }
  build() {
    const M = detailMats();
    for (const [k, list] of Object.entries(this.b)) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeParts(list), M[k]);
      m.castShadow = k === 'solid' || k === 'metal'; m.receiveShadow = k !== 'ao';
      if (k === 'ao' || k === 'decal' || k === 'rg' || k === 'rgw') m.renderOrder = 1;
      if (k === 'rg' || k === 'rgw') m.castShadow = false;
      SCENE.add(m);
    }
  }
}

/* ---------- texture atlas: shop signs, street names, posters, graffiti ---------- */
const ATLAS = { tex: null, cells: {} };
const SHOPNAMES = [['POTRAVINY', '#1f6f3a', '#fff'], ['VEČERKA', '#c8102e', '#fff'], ['LÉKÁRNA', '#1aa260', '#fff'], ['TRAFIKA', '#1d3f8a', '#ffd23f'], ['KEBAB', '#ffb000', '#7a0d0d'], ['HOSPODA', '#3a2414', '#ffcf6b'], ['PEKÁRNA', '#f2e2c0', '#7a4a1a'], ['KADEŘNICTVÍ', '#111', '#ff7ad9'], ['SECOND HAND', '#e8e4dc', '#111'], ['ELEKTRO', '#0a5bd4', '#fff'], ['KAVÁRNA', '#2b1d16', '#e8d7b8'], ['BISTRO', '#7a1d2a', '#fff'], ['ŘEZNICTVÍ', '#c43a2a', '#fff'], ['KVĚTINY', '#2f5a2a', '#f6f0d8'], ['SMĚNÁRNA', '#ffd23f', '#111'], ['HERNA', '#111', '#3ee6ff']];
const POSTERS = [['SKATE JAM', 'SOBOTA · ŠTVANICE', '#ff8a1f', '#111'], ['LÉTO V PRAZE', 'FESTIVAL NA NÁPLAVCE', '#3ee6ff', '#0b2a40'], ['KOLOBĚSI 2026', 'JEDEŠ TAKY?', '#ff3b5c', '#fff'], ['PIVO 39 Kč', 'JEN DNES', '#ffd23f', '#3a2414'], ['KONCERT', 'LUCERNA · PÁTEK', '#9b8cff', '#111'], ['HELMA ZACHRÁNÍ', 'NOS JI', '#59e38f', '#0b2a1a']];
const TAGS = ['KOLO', 'BETON', 'RAMPA', 'PRG', 'GRIND', 'ŽIŽKOV', 'SKATE', 'DRIP', 'BOMB', 'JAM', 'WHIP', 'KRÁL'];
function atlasCell(i) { const cx = i % 8, cy = Math.floor(i / 8); return [cx / 8, 1 - (cy + 1) / 8, 1 / 8, 1 / 8]; }
function buildAtlas() {
  const W2 = 2048, H2 = 1024, cw = 256, ch = 128;
  ATLAS.tex = canvasTex(W2, H2, g => {
    g.clearRect(0, 0, W2, H2); g.textAlign = 'center'; g.textBaseline = 'middle';
    const fit = (txt, maxW, size, font) => { let s = size; g.font = `${s}px ${font}`; while (g.measureText(txt).width > maxW && s > 10) { s -= 2; g.font = `${s}px ${font}`; } };
    let i = 0;
    for (const [t, bg, fg] of SHOPNAMES) { const x = (i % 8) * cw, y = Math.floor(i / 8) * ch; g.fillStyle = bg; g.fillRect(x, y, cw, ch); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, cw, 10); g.fillStyle = fg; fit(t, cw - 24, 70, 'Anton, Impact, sans-serif'); g.fillText(t, x + cw / 2, y + ch / 2 + 3); ATLAS.cells['shop' + i] = atlasCell(i); i++; }
    // street names (Prague style: red frame, white plate)
    const streets = [...new Set([...STREETS_X, ...STREETS_Z])];
    streets.forEach((t, k) => { const x = (i % 8) * cw, y = Math.floor(i / 8) * ch; g.fillStyle = '#c8102e'; g.fillRect(x, y, cw, ch); g.fillStyle = '#fbfbf6'; g.fillRect(x + 10, y + 10, cw - 20, ch - 20); g.fillStyle = '#111'; fit(t, cw - 40, 46, '"Barlow Condensed", Arial, sans-serif'); g.fillText(t, x + cw / 2, y + ch / 2 + 2); ATLAS.cells['st:' + t] = atlasCell(i); i++; });
    // posters
    POSTERS.forEach((p, k) => { const x = (i % 8) * cw, y = Math.floor(i / 8) * ch; const gr = g.createLinearGradient(x, y, x + cw, y + ch); gr.addColorStop(0, p[2]); gr.addColorStop(1, shade(p[2], .55)); g.fillStyle = gr; g.fillRect(x, y, cw, ch); g.fillStyle = p[3]; fit(p[0], cw - 20, 52, 'Anton, Impact'); g.fillText(p[0], x + cw / 2, y + 48); fit(p[1], cw - 20, 22, '"Barlow Condensed", Arial'); g.fillText(p[1], x + cw / 2, y + 96); ATLAS.cells['poster' + k] = atlasCell(i); i++; });
    // graffiti (transparent)
    TAGS.forEach((t, k) => {
      const x = (i % 8) * cw, y = Math.floor(i / 8) * ch;
      const cols = ['#ff2bd6', '#3ee6ff', '#ffd23f', '#59e38f', '#ff6a00', '#9b8cff', '#ff3b5c'];
      const c1 = cols[k % cols.length], c2 = cols[(k + 3) % cols.length];
      g.save(); g.translate(x + cw / 2, y + ch / 2); g.rotate((k % 3 - 1) * .08);
      fit(t, cw - 30, 84, 'Anton, Impact'); g.lineJoin = 'round';
      g.lineWidth = 16; g.strokeStyle = '#111'; g.strokeText(t, 0, 4);
      g.lineWidth = 8; g.strokeStyle = '#fff'; g.strokeText(t, 0, 4);
      const gr = g.createLinearGradient(0, -40, 0, 40); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillText(t, 0, 4);
      g.fillStyle = c1; for (let d = 0; d < 6; d++) g.fillRect(-90 + d * 33, 34, 3, 10 + Math.random() * 18);
      g.restore(); ATLAS.cells['tag' + k] = atlasCell(i); i++;
    });
    // tram destination & stop sign
    { const x = (i % 8) * cw, y = Math.floor(i / 8) * ch; g.fillStyle = '#0a0a0a'; g.fillRect(x, y, cw, ch); g.fillStyle = '#ffa31a'; g.font = '700 64px "Barlow Condensed", monospace'; g.textAlign = 'left'; g.fillText('22', x + 14, y + ch / 2); fit('BÍLÁ HORA', 170, 40, '"Barlow Condensed", Arial'); g.fillText('BÍLÁ HORA', x + 78, y + ch / 2); g.textAlign = 'center'; ATLAS.cells.tram = atlasCell(i); i++; }
    { const x = (i % 8) * cw, y = Math.floor(i / 8) * ch; g.fillStyle = '#f2f2ee'; g.fillRect(x, y, cw, ch); g.fillStyle = '#c8102e'; g.fillRect(x, y, 70, ch); g.fillStyle = '#fff'; g.font = '700 80px Anton, Impact'; g.fillText('Z', x + 35, y + ch / 2 + 4); g.fillStyle = '#111'; fit('Náměstí Míru', 170, 34, '"Barlow Condensed", Arial'); g.fillText('Náměstí Míru', x + 160, y + ch / 2); ATLAS.cells.stop = atlasCell(i); i++; }
    { const x = (i % 8) * cw, y = Math.floor(i / 8) * ch; g.fillStyle = '#111'; g.fillRect(x, y + 34, cw, 60); g.fillStyle = '#fbfbf6'; g.fillRect(x + 3, y + 37, cw - 6, 54); g.fillStyle = '#1d3f8a'; g.fillRect(x + 3, y + 37, 30, 54); g.fillStyle = '#ffd23f'; g.font = '700 14px Arial'; g.fillText('CZ', x + 18, y + 80); g.fillStyle = '#111'; fit('4A2 1337', 200, 44, '"Barlow Condensed", Arial'); g.fillText('4A2 1337', x + 140, y + 66); const c = atlasCell(i); ATLAS.cells.plate = [c[0], c[1] + c[3] * (34 / 128), c[2], c[3] * (60 / 128)]; i++; }
  });
}
function graffitiConcreteTex() {
  return canvasTex(1024, 1024, (g, w, h) => {
    g.drawImage(TEX.ramp.image, 0, 0, w, h);
    const cols = ['#ff2bd6', '#3ee6ff', '#ffd23f', '#59e38f', '#ff6a00', '#9b8cff', '#ff3b5c', '#111'];
    for (let i = 0; i < 14; i++) {
      g.save(); g.globalAlpha = .55 + Math.random() * .35; g.translate(Math.random() * w, Math.random() * h); g.rotate((Math.random() - .5) * .6);
      const t = pick(TAGS), s = 60 + Math.random() * 90; g.font = `${s}px Anton, Impact`; g.textAlign = 'center';
      g.lineWidth = s * .14; g.strokeStyle = '#111'; g.strokeText(t, 0, 0); g.fillStyle = pick(cols); g.fillText(t, 0, 0); g.restore();
    }
    for (let i = 0; i < 6; i++) drawLogo(g, Math.random() * w, Math.random() * h, 140 + Math.random() * 160, pick(['#111111', '#ffffff', '#ff2bd6', '#111111']), (Math.random() - .5) * .6);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 20 + Math.random() * 60, 0, TAU); g.fill(); }
  }, { repeat: true });
}

/* ---------- per-building decoration ---------- */
const AWN = ['#c8102e', '#1f6f3a', '#1d3f8a', '#3a2414', '#e8e4dc', '#ffb000', '#6b4a8e', '#111'];
function decorateBuilding(B, bx, bz, w, d, h, st, rnd, faces) {
  const y0 = CURB, nf = Math.max(1, Math.floor(h / 3.2));
  // rooftop parapet & gear
  const roofC = st === 'old' ? '#8a3b2a' : '#55585e';
  if (st !== 'old') { for (const [x, z, sx, sz] of [[0, d / 2 - .12, w, .25], [0, -d / 2 + .12, w, .25], [w / 2 - .12, 0, .25, d], [-w / 2 + .12, 0, .25, d]]) B.box('solid', bx + x, y0 + h + .3, bz + z, 0, sx, .6, sz, '#6a6d73'); }
  if (st === 'old') { for (let k = 0; k < 2 + Math.floor(rnd() * 2); k++) B.box('solid', bx + (rnd() - .5) * w * .6, y0 + h + 3.2, bz + (rnd() - .5) * d * .6, 0, .7, 1.6, .7, '#7a4535'); }
  else {
    for (let k = 0; k < 2 + Math.floor(rnd() * 3); k++) B.box('solid', bx + (rnd() - .5) * (w - 4), y0 + h + .6, bz + (rnd() - .5) * (d - 4), 0, 1.6, 1.1, 1.1, '#c9c9c4');
    if (rnd() < .35) { const tx = bx + (rnd() - .5) * (w - 6), tz = bz + (rnd() - .5) * (d - 6); B.cyl('metal', tx, y0 + h + 2.4, tz, 1.3, 2.2, '#8a8f96'); for (const [a, c] of [[.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]]) B.box('metal', tx + a, y0 + h + .65, tz + c, 0, .12, 1.3, .12, '#555'); }
    if (rnd() < .45) B.cyl('metal', bx + (rnd() - .5) * w * .5, y0 + h + 2.5, bz + (rnd() - .5) * d * .5, .05, 5, '#999');
    if (rnd() < .3) B.box('solid', bx, y0 + h + .9, bz, 0, Math.min(6, w * .4), 1.8, Math.min(5, d * .4), '#b0aea8');
  }
  for (const f of faces) {
    const nx = f[0], nz = f[1], fw = nx ? d : w, half = nx ? w / 2 : d / 2;
    const yaw = Math.atan2(nx, nz), ax = Math.cos(yaw), az = -Math.sin(yaw);
    const P3 = (lx, lz) => [bx + nx * half + ax * lx + nx * lz, bz + nz * half + az * lx + nz * lz];
    const put = (kind, lx, ly, lz, sx, sy, sz, c, r, rx = 0) => { const [x, z] = P3(lx, lz); B.box(kind, x, y0 + ly, z, yaw, sx, sy, sz, c, r, rx); };
    const plane = (kind, lx, ly, lz, sx, sy, r) => { const [x, z] = P3(lx, lz); B.add(kind, PLANE(), MX(x, y0 + ly, z, yaw, sx, sy, 1), '#ffffff', r); };
    rgFacadeLogo(B, plane, fw, h, st, rnd);
    // plinth and cornices / floor ledges
    put('solid', 0, .45, .06, fw + .1, .9, .12, st === 'brick' ? '#5a2a1e' : st === 'glass' ? '#22262c' : '#8a857c');
    put('solid', 0, h - .15, .12, fw + .3, .3, .26, st === 'glass' ? '#2a2e34' : st === 'brick' ? '#6e3426' : '#bdb6aa');
    if (st === 'old' || st === 'panel') for (let fl = 1; fl < Math.min(nf, 9); fl++) put('solid', 0, fl * 3.2 - .02, .07, fw, .1, .14, st === 'old' ? '#cdb07c' : '#b9b3a8');
    // ambient occlusion strip on the ground
    { const [x, z] = P3(0, .75); B.add('ao', PLANE(), MX(x, y0 + .012, z, yaw, fw + 1.5, 1.5, 1, -Math.PI / 2), '#000'); }
    // ground floor
    const shop = st !== 'glass' ? rnd() < .75 : true;
    if (shop && fw > 7) {
      const gw = Math.min(fw - 1.6, 16);
      put('glass', 0, 1.6, .05, gw, 2.5, .08, '#fff');
      put('solid', 0, .17, .08, gw + .4, .34, .16, '#2a2c30');
      for (const s of [-1, 1]) put('solid', s * (gw / 2 + .2), 1.55, .1, .4, 3.1, .2, st === 'brick' ? '#7a3b2a' : '#cfcac0');
      put('solid', 0, 3.05, .1, gw + .8, .22, .2, '#2a2c30');
      if (st !== 'glass') {
        const cell = ATLAS.cells['shop' + Math.floor(rnd() * SHOPNAMES.length)];
        put('sign', 0, 3.6, .12, Math.min(gw * .8, 7), .8, .12, '#fff', cell);
        if (rnd() < .6) put('solid', 0, 2.95, .8, gw - .2, .07, 1.5, pick(AWN, rnd), null, .28);
      } else put('sign', 0, 3.6, .12, 4.5, .7, .1, '#fff', ATLAS.cells['shop' + (8 + Math.floor(rnd() * 8))]);
      put('solid', gw * .32, 1.15, .1, 1.1, 2.3, .06, '#1c1d20');
    } else if (rnd() < .55 && fw > 8) {
      put('solid', 0, .45, .55, fw - 2.5, .9, .8, '#2f5a2a');
      for (let q = 0; q < Math.floor(fw / 1.4); q++) put('solid', -fw / 2 + 1.6 + q * 1.4, .95, .55 + (rnd() - .5) * .4, .16, .16, .16, pick(['#ff3b5c', '#ffd23f', '#f2f2f2', '#c77dff'], rnd));
    } else if (rnd() < .5) {
      plane('decal', (rnd() - .5) * (fw - 5), 1.3, .03, 3.4, 1.7, ATLAS.cells['tag' + Math.floor(rnd() * TAGS.length)]);
    }
    if (rnd() < .22 && fw > 10) plane('decal', fw / 2 - 1.6, 1.8, .035, 1.4, 2, ATLAS.cells['poster' + Math.floor(rnd() * POSTERS.length)]);
    // balconies
    if ((st === 'panel' && rnd() < .8) || (st === 'old' && rnd() < .45)) {
      const bays = Math.floor(fw / 3);
      for (let fl = 1; fl < Math.min(nf, 8); fl++) for (let b = 0; b < bays; b++) {
        if (st === 'panel' ? (b % 2 !== fl % 2 && rnd() < .3) : rnd() < .75) continue;
        const lx = -fw / 2 + 1.5 + b * 3, ly = fl * 3.2 + .02;
        if (Math.abs(lx) > fw / 2 - 1.2) continue;
        put('solid', lx, ly, .55, 2.5, .14, 1.1, st === 'panel' ? '#bdb8ae' : '#d9c39a');
        if (st === 'panel') { put('solid', lx, ly + .55, 1.07, 2.5, .95, .06, pick(['#d8d4cb', '#c87a4a', '#5a8a9a', '#a8a090'], rnd)); }
        else { put('metal', lx, ly + .95, 1.07, 2.5, .05, .05, '#222'); for (let q = -2; q <= 2; q++) put('metal', lx + q * .55, ly + .5, 1.07, .03, .9, .03, '#222'); }
        if (rnd() < .2) put('solid', lx + .7, ly + .35, .4, .5, .6, .4, pick(['#2f5a2a', '#c8102e', '#e8e4dc'], rnd));
      }
    }
    // AC units & drainpipes
    if (st !== 'glass') for (let k = 0; k < Math.floor(rnd() * 4); k++) put('solid', (rnd() - .5) * (fw - 4), (1 + Math.floor(rnd() * (nf - 1))) * 3.2 + 1.3, .2, .8, .55, .38, '#d6d6d0');
    if (st === 'brick' || st === 'old') for (const s of [-1, 1]) { const [x, z] = P3(s * (fw / 2 - .25), .09); B.cyl('metal', x, y0 + h / 2, z, .06, h, '#6a6d73'); }
  }
}

/* ---------- street furniture for a block ---------- */
function streetFurniture(B, i, j, kind, rnd) {
  const cx = blockCenter(i), cz = blockCenter(j), e = BLOCK / 2 - .9;
  // light granite curb stones around the block and manholes on the road
  for (const [x, z, sx, sz] of [[0, BLOCK / 2 - .15, BLOCK, .3], [0, -BLOCK / 2 + .15, BLOCK, .3], [BLOCK / 2 - .15, 0, .3, BLOCK], [-BLOCK / 2 + .15, 0, .3, BLOCK]]) B.box('solid', cx + x, CURB / 2 + .005, cz + z, 0, sx + .02, CURB + .02, sz + .02, '#b7b4ad');
  for (let k = 0; k < 2; k++) { const s = rnd() < .5 ? 1 : -1, t = (rnd() - .5) * 40; const x = rnd() < .5 ? cx + t : cx + s * (BLOCK / 2 + 4), z = rnd() < .5 ? cz + s * (BLOCK / 2 + 4) : cz + t; B.cyl('metal', x, .012, z, .38, .02, '#2a2b2e'); }
  // corner street-name signs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = cx + sx * (e - 1.4), z = cz + sz * (e - 1.4);
    B.cyl('metal', x, CURB + 1.5, z, .04, 3, '#3a3d44'); addCircle(x, z, .1, 3);
    const kx = clamp(i + (sx > 0 ? 1 : 0), 0, 8), kz = clamp(j + (sz > 0 ? 1 : 0), 0, 8);
    const nX = STREETS_X[kz], nZ = STREETS_Z[kx];
    B.box('sign', x, CURB + 2.75, z + sz * .0, 0, 1.1, .3, .03, '#fff', ATLAS.cells['st:' + nX]);
    B.box('sign', x, CURB + 2.4, z, Math.PI / 2, 1.1, .3, .03, '#fff', ATLAS.cells['st:' + nZ]);
  }
  if (kind === 'park' || kind === 'mega') return;
  // trash bins and bollards along the curb
  for (let k = 0; k < 6; k++) {
    const side = Math.floor(rnd() * 4), t = (rnd() - .5) * (BLOCK - 14);
    const x = cx + (side === 0 ? t : side === 1 ? t : side === 2 ? e - .4 : -e + .4), z = cz + (side === 0 ? e - .4 : side === 1 ? -e + .4 : t);
    if (Math.abs(t) < 4) continue;
    if (rnd() < .6) { B.cyl('solid', x, CURB + .45, z, .32, .9, '#2f4a32'); B.cyl('solid', x, CURB + .93, z, .35, .06, '#1f2a20'); addCircle(x, z, .35, 1); }
    else { B.cyl('metal', x, CURB + .45, z, .08, .9, '#2b2e33'); B.cyl('metal', x, CURB + .92, z, .1, .06, '#c8a040'); addCircle(x, z, .1, 1); }
  }
}

/* ---------- parked cars (instanced) ---------- */
let CARGEO = null;
function carGeometries() {
  if (CARGEO) return CARGEO;
  const ex = (pts, depth, bevel) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 3, curveSegments: 4 });
    g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); g.computeVertexNormals(); return g;
  };
  const body = ex([[2.18, .3], [2.24, .55], [2.16, .74], [1.75, .84], [.95, .98], [-1.75, 1.02], [-2.12, .95], [-2.2, .72], [-2.2, .34], [-1.6, .3], [-1.6, .52], [-1.0, .52], [-1.0, .3], [1.0, .3], [1.0, .52], [1.6, .52], [1.6, .3]], 1.62, .07);
  const glass = ex([[.95, .97], [.3, 1.38], [-1.0, 1.4], [-1.72, 1.02]], 1.56, .03);
  const roof = ex([[.32, 1.36], [.27, 1.44], [-1.0, 1.46], [-1.05, 1.38]], 1.56, .03);
  const tire = new THREE.CylinderGeometry(.33, .33, .24, 18); tire.rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(.21, .21, .26, 12); rim.rotateZ(Math.PI / 2);
  const hl = new THREE.BoxGeometry(.42, .13, .06), tl = new THREE.BoxGeometry(.42, .12, .06);
  CARGEO = { body, glass, roof, tire, rim, hl, tl };
  return CARGEO;
}
const CARMAT = {};
function carMats() {
  if (CARMAT.glass) return CARMAT;
  CARMAT.glass = new THREE.MeshStandardMaterial({ color: '#0f1720', roughness: .04, metalness: .95 });
  CARMAT.tire = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .9 });
  CARMAT.rim = new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: .25, metalness: 1 });
  CARMAT.hl = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff2d8', emissiveIntensity: .4 });
  CARMAT.tl = new THREE.MeshStandardMaterial({ color: '#550000', emissive: '#ff1a1a', emissiveIntensity: .6 });
  return CARMAT;
}
function plateGeo() { return dgeo('plate', () => { const g = new THREE.PlaneGeometry(.52, .12), r = ATLAS.cells.plate, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * r[2], r[1] + uv.getY(i) * r[3]); return g; }); }
let PLATEM = null; function plateMat() { return PLATEM || (PLATEM = new THREE.MeshStandardMaterial({ map: ATLAS.tex, roughness: .4 })); }
function buildCar2(color) {
  const G = carGeometries(), M = carMats(), g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: .28, metalness: .55 });
  const b = mesh(G.body, paint); g.add(b); const r = mesh(G.roof, paint); g.add(r); g.add(mesh(G.glass, M.glass));
  const wheels = [];
  for (const x of [-.8, .8]) for (const z of [-1.3, 1.3]) { const w = new THREE.Group(); w.position.set(x, .33, z); w.add(mesh(G.tire, M.tire)); w.add(mesh(G.rim, M.rim, false)); g.add(w); wheels.push(w); }
  for (const x of [-.62, .62]) { const h = mesh(G.hl, M.hl, false); h.position.set(x, .7, 2.22); g.add(h); const t = mesh(G.tl, M.tl, false); t.position.set(x, .8, -2.21); g.add(t); }
  const pg = plateGeo(); const pm = plateMat(); const pf = mesh(pg, pm, false); pf.position.set(0, .5, 2.31); g.add(pf); const pr = mesh(pg, pm, false); pr.position.set(0, .62, -2.31); pr.rotation.y = Math.PI; g.add(pr);
  const gr = mesh(dgeo('grille', () => new THREE.BoxGeometry(1.0, .16, .04)), mat('#121314', .4, .6), false); gr.position.set(0, .68, 2.27); g.add(gr);
  g.userData.wheels = wheels;
  return g;
}
function buildParkedCars(rnd) {
  const G = carGeometries(), M = carMats(), spots = [];
  for (let k = 1; k < NB; k++) {
    const line = -HALF + k * CELL;
    for (let b = 0; b < NB; b++) {
      const c0 = blockCenter(b);
      for (const side of [-1, 1]) {
        for (let s = -22; s <= 22; s += 5.6) {
          if (rnd() < .45) continue;
          // horizontal road (along x) at z=line; vertical road at x=line
          if (k !== 4) spots.push([c0 + s, line + side * 6.6, side > 0 ? Math.PI / 2 : -Math.PI / 2]);
          spots.push([line + side * 6.6, c0 + s, side > 0 ? Math.PI : 0]);
        }
      }
    }
  }
  // keep away from shop markers and POIs
  const free = spots.filter(([x, z]) => !W.pois.some(p => Math.hypot(p.x - x, p.z - z) < 8));
  const n = free.length;
  const paint = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .3, metalness: .5 });
  const mk = (geo, m, count) => { const im = new THREE.InstancedMesh(geo, m, count); im.castShadow = true; im.receiveShadow = true; SCENE.add(im); return im; };
  const body = mk(G.body, paint, n), roof = mk(G.roof, paint, n), glass = mk(G.glass, M.glass, n), tire = mk(G.tire, M.tire, n * 4), rim = mk(G.rim, M.rim, n * 4), plates = mk(plateGeo(), plateMat(), n * 2);
  const pF = new THREE.Matrix4().makeTranslation(0, .5, 2.31), pR = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, .62, -2.31);
  const o = new THREE.Object3D(), col = new THREE.Color(), w = new THREE.Object3D();
  free.forEach(([x, z, yaw], i) => {
    o.position.set(x, 0, z); o.rotation.set(0, yaw + (rnd() - .5) * .04, 0); o.updateMatrix();
    body.setMatrixAt(i, o.matrix); roof.setMatrixAt(i, o.matrix); glass.setMatrixAt(i, o.matrix);
    col.set(pick(CAR_COLORS, rnd)); body.setColorAt(i, col); roof.setColorAt(i, col);
    plates.setMatrixAt(i * 2, o.matrix.clone().multiply(pF)); plates.setMatrixAt(i * 2 + 1, o.matrix.clone().multiply(pR));
    let q = 0; for (const wx of [-.8, .8]) for (const wz of [-1.3, 1.3]) { w.position.set(wx, .33, wz); w.rotation.set(0, 0, 0); w.updateMatrix(); const m = o.matrix.clone().multiply(w.matrix); tire.setMatrixAt(i * 4 + q, m); rim.setMatrixAt(i * 4 + q, m); q++; }
    const along = Math.abs(Math.sin(yaw)) > .5; // car length along x
    addRamp('box', x, z, along ? Math.PI / 2 : 0, { noMesh: true, y0: 0, p: { W: 1.75, L: 4.3, H: 1.42 } });
  });
}

/* ---------- traffic lights ---------- */
const TL = { meshes: {}, cycle: 26 };
function buildTrafficLights() {
  const poles = [], lamps = { EW: [], NS: [] };
  for (let kx = 1; kx < NB; kx++) for (let kz = 1; kz < NB; kz++) {
    const X = -HALF + kx * CELL, Z = -HALF + kz * CELL, o = ROAD / 2 + 1.3;
    for (const [x, z, face, grp] of [[X - o, Z - o, Math.PI, 'NS'], [X + o, Z + o, 0, 'NS'], [X - o, Z + o, -Math.PI / 2, 'EW'], [X + o, Z - o, Math.PI / 2, 'EW']]) {
      poles.push([x, z, face]); lamps[grp].push([x, z, face]); addCircle(x, z, .12, 4);
    }
  }
  const poleG = new THREE.CylinderGeometry(.07, .09, 3.4, 8); poleG.translate(0, 1.7, 0);
  const headG = new THREE.BoxGeometry(.34, 1.0, .26); headG.translate(0, 3.6, 0);
  const pm = new THREE.InstancedMesh(poleG, mat('#25282d', .45, .7), poles.length), hm = new THREE.InstancedMesh(headG, mat('#16181b', .6, .3), poles.length);
  const o = new THREE.Object3D();
  poles.forEach(([x, z, f], i) => { o.position.set(x, CURB, z); o.rotation.set(0, f, 0); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); hm.setMatrixAt(i, o.matrix); });
  pm.castShadow = hm.castShadow = true; SCENE.add(pm, hm);
  const sph = new THREE.SphereGeometry(.09, 10, 8);
  const COLS = { r: '#ff2a1a', y: '#ffb31a', g: '#2aff7a' };
  for (const grp of ['EW', 'NS']) for (const [c, dy] of [['r', .3], ['y', 0], ['g', -.3]]) {
    const m = new THREE.MeshStandardMaterial({ color: '#222', emissive: COLS[c], emissiveIntensity: .05 });
    const im = new THREE.InstancedMesh(sph, m, lamps[grp].length);
    lamps[grp].forEach(([x, z, f], i) => { o.position.set(x + Math.sin(f) * .14, CURB + 3.6 + dy, z + Math.cos(f) * .14); o.rotation.set(0, f, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    SCENE.add(im); TL.meshes[grp + c] = m;
  }
}
function lightState(grp, t) {
  const c = ((t % TL.cycle) + TL.cycle) % TL.cycle;
  if (grp === 'EW') return c < 11 ? 'g' : c < 13 ? 'y' : 'r';
  return c < 13 ? 'r' : c < 24 ? 'g' : 'y';
}
function updateTrafficLights(t) {
  for (const grp of ['EW', 'NS']) { const s = lightState(grp, t); for (const c of ['r', 'y', 'g']) TL.meshes[grp + c].emissiveIntensity = s === c ? 3.2 : .04; }
}

/* ---------- tram line 22 ---------- */
const TRAMS = [];
const TRAM_Z = 0, TRAM_STOP_X = -60;
function buildTramLine(B) {
  const len = NB * CELL + 40;
  const cob = TEX.cobble.clone(); cob.needsUpdate = true; cob.repeat.set(len / 4, 6 / 4);
  const strip = mesh(new THREE.PlaneGeometry(len, 6.4), new THREE.MeshStandardMaterial({ map: cob, roughness: .8, normalMap: TEX.cobbleN, normalScale: new THREE.Vector2(.8, .8) }), false, true);
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, .006, TRAM_Z); SCENE.add(strip); registerWet(strip.material, .3);
  for (const tz of [-1.45, 1.45]) for (const g of [-.72, .72]) B.box('metal', 0, .03, TRAM_Z + tz + g, 0, len, .05, .08, '#9aa0a6');
  for (const tz of [-1.45, 1.45]) B.box('metal', 0, 6.2, TRAM_Z + tz, 0, len, .02, .02, '#333');
  for (let x = -HALF + 20; x < HALF; x += 40) { if (Math.abs(((x + HALF) % CELL) - 0) < 12) continue; B.cyl('metal', x, 3.2, TRAM_Z, .1, 6.4, '#3a3d44'); B.box('metal', x, 6.3, TRAM_Z, 0, .1, .1, 3.4, '#3a3d44'); addCircle(x, TRAM_Z, .15, 7); }
  // stops
  for (const s of [-1, 1]) {
    const z = TRAM_Z + s * 9.9, x = TRAM_STOP_X;
    B.box('solid', x, CURB + 2.6, z, 0, 5, .12, 1.8, '#3a3d44');
    for (const q of [-2.4, 2.4]) B.box('metal', x + q, CURB + 1.3, z + s * .7, 0, .08, 2.6, .08, '#3a3d44');
    B.box('glass', x, CURB + 1.3, z + s * .8, 0, 4.8, 2.2, .04, '#fff');
    B.box('solid', x, CURB + .45, z + s * .45, 0, 3.6, .08, .45, '#7a5a3a');
    B.add('decal', PLANE(), MX(x + 1.3, CURB + 1.4, z + s * .77, s > 0 ? Math.PI : 0, 1.5, .75, 1), '#fff', ATLAS.cells['poster' + (s > 0 ? 2 : 0)]);
    B.cyl('metal', x - 3, CURB + 1.4, z - s * .4, .04, 2.8, '#3a3d44'); B.box('sign', x - 3, CURB + 2.9, z - s * .4, 0, .9, .45, .04, '#fff', ATLAS.cells.stop);
    addBox(x - 2.5, x + 2.5, z + s * .7 - .1, z + s * .7 + .1 + (s > 0 ? .1 : 0), 2.6);
  }
  W.pois.push({ id: 'tram', kind: 'spot', name: 'Zastávka Náměstí Míru', short: 'Tramvaj 22', x: TRAM_STOP_X, z: TRAM_Z - 9.9, r: 0 });
}
function buildTram() {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: '#c8102e', roughness: .35, metalness: .3 }), cream = new THREE.MeshStandardMaterial({ color: '#efe6cf', roughness: .5 }), glassM = carMats().glass, grey = mat('#8a8f96', .5, .4), dark = mat('#1a1b1e', .7);
  const L = 14.5;
  const lower = mesh(new THREE.BoxGeometry(2.5, 1.1, L), red); lower.position.y = .95; g.add(lower);
  const win = mesh(new THREE.BoxGeometry(2.46, 1.1, L - .3), glassM); win.position.y = 2.05; g.add(win);
  const band = mesh(new THREE.BoxGeometry(2.52, .18, L), cream); band.position.y = 1.55; g.add(band);
  const top = mesh(new THREE.BoxGeometry(2.5, .45, L), red); top.position.y = 2.82; g.add(top);
  const roof = mesh(new THREE.BoxGeometry(2.3, .12, L - .6), grey); roof.position.y = 3.08; g.add(roof);
  for (const s of [-1, 1]) {
    const nose = mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.6, 20, 1, false, 0, Math.PI), red); nose.scale.set(1, 1, .55); nose.position.set(0, 1.75, s * L / 2); nose.rotation.y = s > 0 ? 0 : Math.PI; g.add(nose);
    const nwin = mesh(new THREE.CylinderGeometry(1.22, 1.22, .9, 20, 1, false, .4, Math.PI - .8), glassM); nwin.scale.set(1, 1, .56); nwin.position.set(0, 2.15, s * L / 2); nwin.rotation.y = s > 0 ? 0 : Math.PI; g.add(nwin);
    const lamp = mesh(new THREE.BoxGeometry(.3, .14, .05), s > 0 ? carMats().hl : carMats().tl, false); lamp.position.set(.7, .95, s * (L / 2 + .66)); g.add(lamp); const l2 = lamp.clone(); l2.position.x = -.7; g.add(l2);
    const dest = mesh(new THREE.PlaneGeometry(1.3, .3), new THREE.MeshBasicMaterial({ map: ATLAS.tex }), false);
    const r = ATLAS.cells.tram, uv = dest.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * r[2], r[1] + uv.getY(i) * r[3]);
    dest.position.set(0, 2.78, s * (L / 2 + .7)); dest.rotation.y = s > 0 ? 0 : Math.PI; g.add(dest);
    const bog = mesh(new THREE.BoxGeometry(2.2, .5, 2.6), dark); bog.position.set(0, .35, s * (L / 2 - 3)); g.add(bog);
  }
  const pa = mesh(new THREE.BoxGeometry(1.4, .05, .05), grey); pa.position.set(0, 3.9, 0); g.add(pa);
  const a1 = mesh(new THREE.BoxGeometry(.05, .05, 1.6), grey); a1.position.set(0, 3.5, .3); a1.rotation.x = .6; g.add(a1);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  SCENE.add(g);
  return g;
}
function spawnTrams() {
  for (const [dir, x] of [[1, -200], [-1, 150]]) TRAMS.push({ g: buildTram(), dir, x, sp: 0, max: 10, dwell: 0, done: false, bell: 0 });
}
function updateTrams(dt) {
  for (const T of TRAMS) {
    const z = TRAM_Z + T.dir * 1.45;
    let target = T.max;
    const toStop = (TRAM_STOP_X - T.x) * T.dir;
    if (T.dwell > 0) { T.dwell -= dt; target = 0; if (T.dwell <= 0) { T.done = true; if (Math.hypot(T.x - P.x, z - P.z) < 60) AUDIO.bell(); } }
    else if (!T.done && toStop > 0 && toStop < 30) { target = Math.min(T.max, Math.sqrt(2 * 1.2 * toStop) + .2); if (toStop < .4) { T.dwell = 7; T.sp = 0; } }
    if (toStop < -20) T.done = false;
    const along = (P.x - T.x) * T.dir, lat = P.z - z;
    if (along > 7 && along < 24 && Math.abs(lat) < 2 && UI.mode === 'play') { target = Math.min(target, Math.max(0, (along - 9) * .8)); if (T.bell <= 0 && along < 18) { AUDIO.bell(); T.bell = 3; } }
    T.bell -= dt;
    T.sp += clamp(target - T.sp, -2.6 * dt, 1.1 * dt);
    T.x += T.dir * T.sp * dt;
    if (T.x > HALF + 30) T.x = -HALF - 30; if (T.x < -HALF - 30) T.x = HALF + 30;
    T.g.position.set(T.x, 0, z); T.g.rotation.y = T.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    T.g.visible = Math.abs(T.x - P.x) < 280;
    // collision with player
    if ((P.state === 'ground' || P.state === 'air' || P.state === 'grind') && Math.abs(along) < 7.9 && Math.abs(lat) < 1.4 && P.y < 3.2 && UI.mode === 'play') {
      CAMSHAKE.t = .6; AUDIO.hit(); doBail('Srazila tě tramvaj!'); if (P.bail) { P.bail.vx = T.dir * (T.sp + 3); P.bail.vz = Math.sign(lat || 1) * 4; P.bail.vy = 5; }
    }
    // peds stop trams
  }
}
