/* ================= MODELS ================= */
const MAT_CACHE = {};
function mat(color, rough = 0.7, metal = 0, extra = {}) {
  const key = color + '|' + rough + '|' + metal + '|' + JSON.stringify(extra);
  if (!extra.noCache && MAT_CACHE[key]) return MAT_CACHE[key];
  const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
  delete m.noCache;
  if (!extra.noCache) MAT_CACHE[key] = m;
  return m;
}
function mesh(geo, material, cast = true, recv = false) { const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = recv; return m; }
function limbGeo(r1, r2, len, seg = 12) {
  const pts = [];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, r2 * Math.cos(a)), -len + r2 * Math.sin(a))); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.0001, r1 * Math.cos(a)), r1 * Math.sin(a))); }
  return new THREE.LatheGeometry(pts, seg);
}
function latheGeo(profile, seg = 16) { return new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(Math.max(0.0001, p[0]), p[1])), seg); }
const GEO = {};
function geo(key, make) { return GEO[key] || (GEO[key] = make()); }

/* ---------- textures for clothing ---------- */
const PRINT_CACHE = {};
function printTex(kind) {
  if (PRINT_CACHE[kind]) return PRINT_CACHE[kind];
  const t = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'boxlogo') { g.fillStyle = '#da2128'; g.fillRect(28, 92, 200, 72); g.fillStyle = '#fff'; g.font = 'italic 700 54px Futura, "Arial Black", sans-serif'; g.fillText('Supreme', 128, 130); }
    else if (kind === 'swoosh') { g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(70, 120); g.quadraticCurveTo(100, 175, 200, 95); g.stroke(); }
    else if (kind === 'flame') { g.font = '700 46px Georgia, serif'; const gr = g.createLinearGradient(0, 90, 0, 170); gr.addColorStop(0, '#ffd200'); gr.addColorStop(.6, '#ff6a00'); gr.addColorStop(1, '#c8102e'); g.fillStyle = gr; g.fillText('THRASHER', 128, 130); }
    else if (kind === 'tri') { g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 60); g.lineTo(200, 190); g.lineTo(56, 190); g.closePath(); g.stroke(); g.font = '700 26px Arial'; g.fillStyle = '#fff'; g.fillText('PALACE', 128, 155); }
    else if (kind === 'arrows') { g.fillStyle = '#111'; for (let i = 0; i < 2; i++) { g.save(); g.translate(128, 128); g.rotate(i ? -0.78 : 0.78); g.fillRect(-8, -80, 16, 160); g.beginPath(); g.moveTo(-26, -70); g.lineTo(0, -100); g.lineTo(26, -70); g.fill(); g.restore(); } }
    else if (kind === 'script') { g.fillStyle = '#1a1a1a'; g.font = 'italic 700 58px "Brush Script MT", cursive'; g.fillText('Stüssy', 128, 128); }
    else if (kind === 'rainbow') { const c = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787']; c.forEach((col, i) => { g.fillStyle = col; g.fillRect(40, 70 + i * 20, 176, 20); }); }
    else if (kind === 'rg' || kind === 'rgblack') drawLogo(g, 128, 128, 180, kind === 'rg' ? '#ffffff' : '#111111');
    else if (kind === 'number') { g.fillStyle = '#111'; g.font = '700 120px Anton, Impact'; g.fillText('69', 128, 135); }
  });
  PRINT_CACHE[kind] = t; return t;
}
const TAT_CACHE = {};
function tattooSkinMat(skinHex, style, ink) {
  const key = skinHex + style + (ink || '');
  if (TAT_CACHE[key]) return TAT_CACHE[key];
  const t = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = skinHex; g.fillRect(0, 0, w, h);
    g.strokeStyle = ink || 'rgba(20,30,45,.85)'; g.fillStyle = ink || 'rgba(20,30,45,.8)'; g.lineWidth = 4;
    const r = mulberry(style.length * 77);
    if (style === 'tribal') {
      for (let i = 0; i < 5; i++) { g.beginPath(); const y = 30 + i * 45; g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.quadraticCurveTo(x + 16, y + (i % 2 ? 26 : -26), x + 32, y); g.lineWidth = 9; g.stroke(); }
    } else {
      for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 14 + r() * 26; g.lineWidth = 3 + r() * 3; g.beginPath(); if (i % 3 === 0) { g.arc(x, y, s, 0, TAU); } else if (i % 3 === 1) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU * 2; g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } g.closePath(); } else { g.moveTo(x - s, y); g.quadraticCurveTo(x, y - s * 1.5, x + s, y); g.quadraticCurveTo(x, y + s, x - s, y); } g.stroke(); }
      g.globalAlpha = .55; for (let i = 0; i < 200; i++) g.fillRect(r() * w, r() * h, 2, 2); g.globalAlpha = 1;
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .62 });
  TAT_CACHE[key] = m; return m;
}
function rainbowHairMat() {
  if (MAT_CACHE.rainbowHair) return MAT_CACHE.rainbowHair;
  const t = canvasTex(64, 256, (g, w, h) => { const c = ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787']; c.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * h / 6, w, h / 6 + 1); }); });
  return (MAT_CACHE.rainbowHair = new THREE.MeshStandardMaterial({ map: t, roughness: .55 }));
}

/* ---------- CHARACTER ---------- */
function findById(list, id) { return list.find(x => x.id === id) || list[0]; }
const SKMAT = {};
function toyMat(hex) { return SKMAT['t' + hex] || (SKMAT['t' + hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: .28, metalness: .05 })); }
function skinMat(hex) { return SKMAT['s' + hex] || (SKMAT['s' + hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: .5, normalMap: TEX.skinN, normalScale: new THREE.Vector2(.18, .18) })); }
function clothMat(hex, rough, metal, kind) { const k = 'c' + hex + rough + metal + kind; if (SKMAT[k]) return SKMAT[k]; return (SKMAT[k] = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, map: kind === 'denim' ? denimDetail() : kind === 'cloth' ? clothDetail() : null, normalMap: TEX.fabricN, normalScale: new THREE.Vector2(.35, .35) })); }
/* ---------- painted textures (San Andreas style) ---------- */
const FACEMAT = {};
function faceMat(L, skinHex, lite, old, tat) {
  const hairHex = HAIRC[L.hairColor] === 'rainbow' ? '#3a2416' : (HAIRC[L.hairColor] || '#222');
  const iris = IRIS[L.eyes !== undefined ? L.eyes : (L.skin > 4 ? 0 : (L.skin * 7 + (L.hair || '').length) % IRIS.length)];
  const female = L.body === 'f' || L.body === 'of';
  const key = [skinHex, lite, old, tat, L.face, hairHex, iris, female, L.ink || ''].join('|');
  if (FACEMAT[key]) return FACEMAT[key];
  const t = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = skinHex; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { const d = Math.random() < .5; g.fillStyle = d ? 'rgba(60,30,20,.045)' : 'rgba(255,240,230,.04)'; g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6); }
    const rg = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
    rg(128, 128, 110, 'rgba(255,238,220,.10)');
    rg(384, 130, 150, 'rgba(40,20,10,.12)');
    rg(128, 84, 42, 'rgba(255,255,255,.07)');
    for (const s of [-1, 1]) {
      rg(128 + s * 28, 113, 21, 'rgba(70,35,25,.30)');
      rg(128 + s * 37, 150, 26, female ? 'rgba(225,95,95,.18)' : 'rgba(205,95,80,.10)');
      rg(128 + s * 62, 135, 30, 'rgba(50,25,15,.12)');
    }
    for (const s of [-1, 1]) rg(128 + s * 10, 130, 10, 'rgba(80,40,30,.10)');
    rg(128, 147, 10, 'rgba(60,25,20,.28)');
    g.strokeStyle = `rgba(90,45,35,${old ? .32 : .15})`; g.lineWidth = 2.2;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 13, 142); g.quadraticCurveTo(128 + s * 25, 153, 128 + s * 22, 172); g.stroke(); }
    rg(128, 178, 15, 'rgba(60,20,20,.16)');
    const gr = g.createLinearGradient(0, 180, 0, 250); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,15,10,.28)'); g.fillStyle = gr; g.fillRect(0, 180, w, 76);
    if (!female && L.face && L.face !== 'none') {
      const dens = L.face === 'beard' ? 1 : L.face === 'stubble' ? .55 : 0;
      const mask = (x, y) => { const dx = Math.abs(x - 128); const top = 150 - Math.max(0, dx - 38) * 1.6; if (y < top) return 0; const e = ((x - 128) / 74) ** 2 + ((y - 168) / 78) ** 2; if (e > 1) return 0; if (dx < 19 && y > 157 && y < 175) return 0; if (dx < 22 && y < 156) return 0; return Math.min(1, (1 - e) * 4) * Math.min(1, (y - top) / 10); };
      g.strokeStyle = hairHex; g.lineWidth = 1;
      for (let i = 0; i < 16000 * dens; i++) {
        const x = 54 + Math.random() * 148, y = 110 + Math.random() * 140, m = mask(x, y); if (m <= 0 || Math.random() > m) continue;
        g.globalAlpha = (.16 + Math.random() * .3) * (L.face === 'stubble' ? .7 : 1); const a = Math.PI / 2 + (x - 128) / 90 + (Math.random() - .5) * .6, l = L.face === 'beard' ? 2.5 : 1.3;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      }
      if (L.face === 'stache' || L.face === 'beard') { g.fillStyle = hairHex; g.globalAlpha = .7; g.beginPath(); g.moveTo(110, 160); g.quadraticCurveTo(128, 148, 146, 160); g.quadraticCurveTo(128, 156, 110, 160); g.fill(); g.globalAlpha = .35; g.lineWidth = 1; for (let i = 0; i < 300; i++) { const x = 112 + Math.random() * 32, y = 152 + Math.random() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 128) * .05, y + 2.5); g.stroke(); } }
      g.globalAlpha = 1;
    }
    g.fillStyle = hairHex;
    for (const s of [-1, 1]) { g.globalAlpha = lite ? .95 : .32; g.beginPath(); g.ellipse(128 + s * 28, 95, 15, lite ? 3.8 : 5, s * -.1, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    if (lite) {
      for (const s of [-1, 1]) {
        const ex = 128 + s * 28;
        g.fillStyle = '#f2eee6'; g.beginPath(); g.ellipse(ex, 116, 8.5, 4.4, 0, 0, TAU); g.fill();
        g.fillStyle = iris; g.beginPath(); g.arc(ex, 116, 3.8, 0, TAU); g.fill();
        g.fillStyle = '#050505'; g.beginPath(); g.arc(ex, 116, 1.8, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(ex + 1, 114, 1.4, 1.4);
        g.strokeStyle = 'rgba(25,12,8,.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(ex, 117, 9, 5, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
        g.fillStyle = 'rgba(30,10,8,.6)'; g.beginPath(); g.arc(128 + s * 4, 145, 1.8, 0, TAU); g.fill();
      }
      const lip = new THREE.Color(shade(skinHex, .8)).lerp(new THREE.Color('#b0404a'), female ? .45 : .25);
      g.fillStyle = '#' + lip.getHexString(); g.beginPath(); g.ellipse(128, 166, 13, 3.8, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(40,10,10,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(115, 166); g.quadraticCurveTo(128, 168, 141, 166); g.stroke();
    }
    if (old) {
      g.strokeStyle = 'rgba(80,40,30,.25)'; g.lineWidth = 1.3;
      for (const y of [72, 79, 86]) { g.beginPath(); g.moveTo(100, y); g.quadraticCurveTo(128, y - 4, 156, y); g.stroke(); }
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(128 + s * 40, 112 + k * 4); g.lineTo(128 + s * 50, 108 + k * 6); g.stroke(); }
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 28, 124, 9, 3, 0, 0, Math.PI); g.stroke(); }
    }
    if (tat === 'face') {
      const ink = L.ink || 'rgba(22,34,52,.88)'; g.fillStyle = ink; g.strokeStyle = ink;
      if (L.ink) { g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128 + s * 52, 70); g.quadraticCurveTo(128 + s * 70, 140, 128 + s * 50, 205); g.stroke(); g.beginPath(); g.arc(128 + s * 60, 160, 6, 0, TAU); g.stroke(); } g.font = '700 13px Georgia, serif'; g.textAlign = 'center'; g.fillText('RG', 128, 76); for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(96 + k * 16, 196); g.lineTo(104 + k * 16, 214); g.stroke(); } }
      // teardrop under the eye
      g.beginPath(); g.moveTo(152, 124); g.quadraticCurveTo(158, 133, 152, 136); g.quadraticCurveTo(146, 133, 152, 124); g.fill();
      // three dots at the eye corner
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(166 + k * 4, 110 - k * 3, 1.5, 0, TAU); g.fill(); }
      // star on the other cheek
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3.2 : 7.5; g.lineTo(98 + Math.cos(a) * r, 142 + Math.sin(a) * r); } g.closePath(); g.fill();
      // script above the eyebrow
      g.font = 'italic 700 11px Georgia, serif'; g.textAlign = 'center'; g.fillText(L.ink ? 'RG City' : 'Praha', 156, 86);
      // tribal lines on the temple
      g.lineWidth = 2.4; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(76 - k * 6, 92 + k * 4); g.quadraticCurveTo(64 - k * 6, 112, 78 - k * 5, 128 + k * 3); g.stroke(); }
      // roses on the neck area (bottom of the head texture)
      for (const x of [104, 152]) { g.beginPath(); g.arc(x, 236, 6, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, 236, 2.5, 0, TAU); g.stroke(); }
    }
  }, { srgb: false });
  return (FACEMAT[key] = new THREE.MeshStandardMaterial({ map: t, roughness: .5, normalMap: TEX.skinN, normalScale: new THREE.Vector2(.15, .15) }));
}
let CLOTHTEX = null, DENIMTEX = null;
function clothDetail() {
  if (CLOTHTEX) return CLOTHTEX;
  return (CLOTHTEX = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#efefef'; g.fillRect(0, 0, w, h); noise(g, w, h, 7000, 140, 255, .08);
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * w, a = .05 + Math.random() * .09, gr = g.createLinearGradient(x - 14, 0, x + 14, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.save(); g.translate(x, h / 2); g.rotate((Math.random() - .5) * .6); g.translate(-x, -h / 2); g.fillStyle = gr; g.fillRect(x - 14, -20, 28, h + 40); g.restore();
    }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(w * .25 - 1, 0, 2, h); g.fillRect(w * .75 - 1, 0, 2, h);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, h - 9, w, 2); g.fillRect(0, 5, w, 3);
  }, { srgb: false }));
}
function denimDetail() {
  if (DENIMTEX) return DENIMTEX;
  return (DENIMTEX = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1; for (let k = -h; k < w; k += 3) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
    noise(g, w, h, 6000, 120, 255, .1);
    for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(Math.random() * w, Math.random() * h, 0, 0, 0, 0); }
    const wear = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    wear(10, 40, 40); wear(w - 10, 40, 40); wear(w / 2, 200, 50);
    for (const x of [w * .25, w * .75]) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 1, 0, 2, h); g.fillStyle = 'rgba(230,170,90,.55)'; for (let y = 0; y < h; y += 6) g.fillRect(x + 3, y, 1.4, 3); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 7, w, 3);
  }, { srgb: false }));
}
let LEAFTEX = null, BARKTEX = null;
function leafTex() {
  if (LEAFTEX) return LEAFTEX;
  return (LEAFTEX = canvasTex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const a = Math.random() * TAU, r = Math.pow(Math.random(), .6) * w * .45, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * .9;
      const shadeK = .55 + (y / h) * -.25 + Math.random() * .35;
      g.fillStyle = `rgb(${Math.round(70 * shadeK + Math.random() * 30)},${Math.round(130 * shadeK + Math.random() * 30)},${Math.round(45 * shadeK)})`;
      g.save(); g.translate(x, y); g.rotate(Math.random() * TAU); g.beginPath(); g.ellipse(0, 0, 7 + Math.random() * 4, 3.2, 0, 0, TAU); g.fill(); g.restore();
    }
  }));
}
function barkTex() {
  if (BARKTEX) return BARKTEX;
  return (BARKTEX = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#5b4330'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '20,12,6' : '140,110,80'},.35)`; g.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h); } noise(g, w, h, 2000, 20, 120, .2); }, { repeat: true }));
}

function hairMat(hex) { return SKMAT['h' + hex] || (SKMAT['h' + hex] = new THREE.MeshStandardMaterial({ color: hex, roughness: .48, normalMap: TEX.hairN, normalScale: new THREE.Vector2(.6, .6) })); }
function skullGeo() {
  return geo('skull2', () => {
    const g = new THREE.SphereGeometry(.112, 40, 30), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let x = v.x, y = v.y, z = v.z;
      if (n.z > 0) z *= 1 - .07 * n.z;
      if (n.y < -.05) { const k = (-n.y - .05) / .95; x *= 1 - .36 * k * k; z *= 1 - .1 * k + (n.z > .3 ? .12 * k : 0); y *= 1 + .14 * k; }
      if (n.z < 0) z *= 1.07;
      for (const sx of [-1, 1]) { const d = Math.hypot(n.x - sx * .34, n.y - .15, n.z - .92); if (d < .27) { const f = 1 - .05 * (1 - d / .27); x *= f; y *= f; z *= f; } }
      const cb = Math.max(0, 1 - Math.hypot(Math.abs(n.x) - .6, n.y + .02, n.z - .7) / .3); x *= 1 + .035 * cb; z *= 1 + .02 * cb;
      p.setXYZ(i, x * .93, y * 1.04, z);
    }
    g.computeVertexNormals(); return g;
  });
}
const IRIS = ['#4a2c17', '#6b4423', '#3a6ea5', '#5f8a4a', '#7a8a96', '#2a1a10'];
function buildFace(head, look, skinHex, skin, hairM, lite, old, tat) {
  const before = head.children.length;
  const F = { eyes: [], lidsU: [], brows: [], blink: 0, nextBlink: 2 + Math.random() * 3, e: { smile: .15, open: 0, brow: 0, browIn: 0, closed: 0, squint: 0 }, talk: 0 };
  const irisC = IRIS[look.eyes !== undefined ? look.eyes : (look.skin > 4 ? 0 : (look.skin * 7 + (look.hair || '').length) % IRIS.length)];
  const scleraM = mat('#f3efe8', .12), irisM = mat(irisC, .25), pupM = mat('#050505', .1);
  const lidM = skinMat(shade(skinHex, .96));
  for (const sx of [-1, 1]) {
    if (!lite) {
    const eg = new THREE.Group(); eg.position.set(sx * .036, .118, .083); head.add(eg);
    eg.add(mesh(geo('sclera', () => new THREE.SphereGeometry(.0135, 16, 12)), scleraM, false));
    const ir = mesh(geo('iris', () => new THREE.CircleGeometry(.0064, 20)), irisM, false); ir.position.z = .0131; eg.add(ir);
    const pu = mesh(geo('pupil', () => new THREE.CircleGeometry(.0029, 14)), pupM, false); pu.position.z = .0134; eg.add(pu);
    F.eyes.push(eg);
    if (!lite) {
      const lp = new THREE.Group(); lp.position.copy(eg.position); head.add(lp);
      const lu = mesh(geo('lidU', () => new THREE.SphereGeometry(.0149, 18, 8, 0, TAU, 0, Math.PI / 2)), lidM, false); lp.add(lu); F.lidsU.push(lu);
      const ll = mesh(geo('lidL', () => new THREE.SphereGeometry(.0147, 18, 6, 0, TAU, Math.PI * .62, Math.PI * .38)), lidM, false); ll.rotation.x = .35; lp.add(ll);
      const lash = mesh(geo('lash', () => new THREE.TorusGeometry(.0146, .0012, 4, 16, Math.PI)), mat('#120c08', .6), false); lash.rotation.z = 0; lu.add(lash); lash.rotation.x = Math.PI / 2;
    }
    const br = mesh(geo('brow2', () => { const g = new THREE.BoxGeometry(.038, .0075, .012, 6, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - x * x * 6); } g.computeVertexNormals(); return g; }), look.hairColor === 11 ? mat('#3a2416') : hairM, false);
    br.position.set(sx * .038, .145, .096); br.rotation.y = sx * -.25; head.add(br); F.brows.push(br);
    }
    const ear = mesh(geo('ear2', () => new THREE.TorusGeometry(.017, .006, 6, 14, Math.PI * 1.55)), skin, false); ear.position.set(sx * .1, .104, -.006); ear.rotation.set(0, sx * Math.PI / 2, -1.9); ear.scale.set(1, 1.35, 1); head.add(ear);
    const lobe = mesh(geo('earin', () => new THREE.SphereGeometry(.012, 8, 6)), skin, false); lobe.scale.set(.45, 1.1, .8); lobe.position.set(sx * .102, .104, -.004); head.add(lobe);
  }
  // nose
  const nb = mesh(geo('nbridge', () => new THREE.SphereGeometry(.011, 10, 8)), skin, false); nb.scale.set(1, 2.5, 1.3); nb.position.set(0, .108, .098); nb.rotation.x = -.3; head.add(nb);
  const nt = mesh(geo('ntip', () => new THREE.SphereGeometry(.016, 12, 10)), skin, false); nt.scale.set(1.1, .85, 1); nt.position.set(0, .083, .107); head.add(nt);
  for (const sx of [-1, 1]) { const al = mesh(geo('nala', () => new THREE.SphereGeometry(.0095, 8, 6)), skin, false); al.position.set(sx * .014, .079, .1); head.add(al); }
  // mouth
  F.lite = lite;
  if (!lite) {
  const lipC = shade(skinHex, .82), lipM = new THREE.MeshStandardMaterial({ color: new THREE.Color(lipC).lerp(new THREE.Color('#b0404a'), .28), roughness: .38 });
  const mk = () => { const g = new THREE.BoxGeometry(.046, .0072, .012, 10, 1, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * 9); } g.computeVertexNormals(); return g; };
  const inner = mesh(geo('mouthIn', () => new THREE.SphereGeometry(.019, 12, 8)), mat('#2a0d0d', .8), false); inner.scale.set(1, .4, .45); inner.position.set(0, .053, .088); head.add(inner);
  const teeth = mesh(geo('teeth', () => new THREE.BoxGeometry(.03, .007, .004)), mat('#f2eee4', .3), false); teeth.position.set(0, .056, .094); head.add(teeth);
  const lu = mesh(lite ? geo('lipS', mk) : mk(), lipM, false); lu.position.set(0, .0585, .097); head.add(lu);
  const ll = mesh(lite ? geo('lipS', mk) : mk(), lipM, false); ll.position.set(0, .049, .096); ll.scale.set(.92, 1.25, 1); head.add(ll);
  F.parts = null; F.before = before;
  F.lipU = lu; F.lipL = ll; F.baseU = Float32Array.from(lu.geometry.attributes.position.array); F.baseL = Float32Array.from(ll.geometry.attributes.position.array);
  }
  if (!lite) {
    if (old) { for (const sx of [-1, 1]) { const w = mesh(geo('wrinkle', () => new THREE.BoxGeometry(0.026, 0.0025, 0.004)), mat(shade(skinHex, .72)), false); w.position.set(sx * .058, .108, .086); w.rotation.z = sx * .5; head.add(w); } const fw = mesh(geo('fwr', () => new THREE.BoxGeometry(.05, .002, .004)), mat(shade(skinHex, .78)), false); fw.position.set(0, .168, .094); head.add(fw); }
  }
  F.parts = head.children.slice(before); F.vis = true;
  return F;
}
/* expression: { smile -1..1, open 0..1, brow -1..1 (up), browIn 0..1, closed 0..1, squint 0..1 } */
function updateFace(ch, target, dt, lookAt) {
  const F = ch.face; if (!F) return;
  const k = 1 - Math.exp(-8 * dt);
  for (const key in F.e) F.e[key] += ((target[key] || 0) - F.e[key]) * k;
  F.nextBlink -= dt; if (F.nextBlink <= 0) { F.blink = 1; F.nextBlink = 2 + Math.random() * 4; }
  F.blink = Math.max(0, F.blink - dt * 7);
  const e = F.e, closed = clamp(Math.max(e.closed, Math.sin(F.blink * Math.PI)), 0, 1);
  for (const l of F.lidsU) l.rotation.x = lerp(-.55 + e.squint * .5, 1.5, closed);
  F.brows.forEach((b, i) => { const sx = i ? 1 : -1; b.position.y = .145 + e.brow * .006; b.rotation.z = sx * (-.05 + e.browIn * .3 - e.brow * .05); });
  if (lookAt) for (const eg of F.eyes) { eg.rotation.y = clamp(lookAt[0], -.5, .5); eg.rotation.x = clamp(lookAt[1], -.3, .3); }
  if (!F.lipL) return;
  const open = clamp(e.open + (F.talk > 0 ? (Math.sin(performance.now() / 55) * .5 + .5) * .5 : 0), 0, 1);
  if (F.talk > 0) F.talk -= dt;
  F.lipL.position.y = .049 - open * .014; F.lipU.position.y = .0585 + open * .002;
  if (!F.lite) {
    for (const [m, base, sgn] of [[F.lipU, F.baseU, 1], [F.lipL, F.baseL, 1]]) {
      const a = m.geometry.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) { const x = base[i] / .023; a[i + 1] = base[i + 1] + e.smile * .0055 * x * x * sgn; a[i] = base[i] * (1 + e.smile * .08 + open * .05); }
      m.geometry.attributes.position.needsUpdate = true;
    }
  }
}
function buildCharacter(look, lite = false) {
  const female = look.body === 'f' || look.body === 'of';
  const old = look.body === 'om' || look.body === 'of';
  const S = old ? 0.96 : female ? 0.95 : 1.0;
  const skinHex = look.skinHex || SKIN[look.skin] || SKIN[1];
  const skin = look.toy ? toyMat(skinHex) : skinMat(skinHex);
  const top = findById(TOPS, look.top), bottom = findById(BOTTOMS, look.bottom), shoe = findById(SHOES, look.shoes);
  const topM = clothMat(top.color, top.id === 'leather' ? .32 : top.kind === 'jacket' ? .7 : .88, top.id === 'leather' ? .15 : 0, top.id === 'leather' ? 'none' : 'cloth');
  const botM = clothMat(bottom.color, .9, 0, ['levis', 'baggy', 'black'].includes(bottom.id) ? 'denim' : 'cloth');
  const tat = look.tattoo || 'none';
  const armSkinL = (tat === 'sleeveL' || tat === 'sleeves' || tat === 'full' || tat === 'face' || tat === 'tribal') ? tattooSkinMat(skinHex, tat, look.ink) : skin;
  const armSkinR = (tat === 'sleeves' || tat === 'full' || tat === 'face' || tat === 'tribal') ? tattooSkinMat(skinHex, tat, look.ink) : skin;
  const hairM = look.hairColor === 11 || HAIRC[look.hairColor] === 'rainbow' ? rainbowHairMat() : hairMat(HAIRC[look.hairColor] || '#222');
  const longSleeve = top.kind !== 'tee';

  const D = { thigh: 0.43 * S, shin: 0.43 * S, upA: 0.29 * S, loA: 0.27 * S, shY: 0.5 * S, shX: (female ? 0.17 : 0.195) * S, hipX: (female ? 0.1 : 0.095) * S, neck: 0.6 * S, ankle: 0.075 };
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.set(0, D.thigh + D.shin + D.ankle, 0); root.add(hips);
  // pelvis
  const pelvis = mesh(geo('pelvis' + female, () => { const g = new THREE.SphereGeometry(1, 14, 10); return g; }), botM);
  pelvis.scale.set((female ? 0.175 : 0.16) * S, 0.11 * S, 0.11 * S); pelvis.position.y = 0.01; hips.add(pelvis);
  // spine & torso
  const spine = new THREE.Group(); hips.add(spine);
  const big = top.kind === 'jacket' ? 1.1 : top.kind === 'hoodie' ? 1.06 : 1;
  const prof = female
    ? [[0, 0], [.15, .03], [.135, .16], [.13, .24], [.16, .36], [.165, .44], [.17 * big, .5], [.11, .57], [.05, .6]]
    : [[0, 0], [.15, .03], [.155, .14], [.155, .25], [.185, .38], [.2 * big, .47], [.2 * big, .51], [.12, .58], [.05, .6]];
  const torso = mesh(geo('torso' + female + big, () => latheGeo(prof.map(p => [p[0] * (p[1] > .3 ? big : 1), p[1]]), 18)), topM);
  torso.scale.set(S, S, 0.64 * S); spine.add(torso);
  if (old) spine.userData.hunch = 0.22;
  if (!lite) {
    if (top.print) {
      const pr = mesh(geo('printPlane', () => new THREE.PlaneGeometry(0.2, 0.2)), new THREE.MeshStandardMaterial({ map: printTex(top.print), transparent: true, roughness: .8 }), false);
      pr.position.set(0, 0.37 * S, (female ? 0.17 : 0.2) * big * 0.64 * S + 0.012); pr.scale.setScalar(S * (top.print === 'number' ? 1.2 : 1)); spine.add(pr);
    }
    if (top.kind === 'hoodie') { const hood = mesh(geo('hood', () => new THREE.SphereGeometry(0.13, 12, 8, 0, TAU, 0, Math.PI / 2)), topM); hood.scale.set(1.1, 0.6, 0.8); hood.position.set(0, 0.55 * S, -0.08 * S); hood.rotation.x = -0.5; spine.add(hood); }
    if (top.kind === 'jacket') { const col = mesh(geo('collar', () => new THREE.TorusGeometry(0.085, 0.025, 6, 14)), topM); col.rotation.x = Math.PI / 2; col.position.y = 0.58 * S; spine.add(col); }
    if (top.kind === 'hoodie') { const pk = mesh(geo('pocket', () => new THREE.BoxGeometry(.2, .1, .03)), topM, false); pk.position.set(0, .18 * S, .118 * S); pk.rotation.x = -.12; spine.add(pk); for (const s2 of [-1, 1]) { const ds = mesh(geo('draw', () => new THREE.CylinderGeometry(.004, .004, .13, 5)), mat('#f2f2f2', .7), false); ds.position.set(s2 * .03, .5 * S, .125 * S); ds.rotation.x = -.15; spine.add(ds); } }
    if (top.kind === 'jacket') { const zp = mesh(geo('zip', () => new THREE.BoxGeometry(.012, .5, .01)), mat('#c9ccd2', .3, .9), false); zp.position.set(0, .3 * S, .132 * big * S); zp.rotation.x = -.06; spine.add(zp); }
    if (female) { for (const s2 of [-1, 1]) { const br = mesh(geo('breast', () => new THREE.SphereGeometry(.056, 14, 10)), topM); br.scale.set(1, .88, .72); br.position.set(s2 * .066 * S, .37 * S, .068 * S); spine.add(br); } }
    if (!bottom.shorts && bottom.id !== 'niketech' && bottom.id !== 'adidas') { const belt = mesh(geo('belt', () => new THREE.TorusGeometry(.152, .016, 6, 24)), mat('#3a2616', .55), false); belt.rotation.x = Math.PI / 2; belt.scale.set(1, .68, 1); belt.position.y = .055; spine.add(belt); const bk = mesh(geo('buckle', () => new THREE.BoxGeometry(.04, .03, .01)), mat('#c9ccd2', .25, 1), false); bk.position.set(0, .055, .107); spine.add(bk); }
  }
  // neck & head
  const neck = mesh(geo('neck2', () => latheGeo([[.047, 0], [.05, .05], [.053, .1], [.06, .135]], 14)), tat === 'full' || tat === 'face' ? armSkinL : skin);
  neck.position.y = D.neck - .02; neck.rotation.x = .12; spine.add(neck);
  const head = new THREE.Group(); head.position.y = D.neck + 0.1 * S; spine.add(head);
  if (look.toy) { head.scale.setScalar(1.35); head.position.y += .03; }
  const skull = mesh(skullGeo(), faceMat(look, skinHex, lite, old, tat)); skull.position.y = 0.1; head.add(skull);
  const face = buildFace(head, look, skinHex, skin, hairM, lite, old, tat);
  // face hair
  const fh = look.face || 'none';
  if (fh !== 'none' && !lite) {
    const fm = look.hairColor === 11 ? mat('#3a2416') : hairM;
    if (fh === 'beard') { const b = mesh(geo('beard', () => new THREE.SphereGeometry(0.105, 14, 10, 0, TAU, Math.PI * 0.52, Math.PI * 0.4)), fh === 'stubble' ? new THREE.MeshStandardMaterial({ color: (fm.color || new THREE.Color('#222')), transparent: true, opacity: .45, roughness: 1 }) : fm, false); b.position.set(0, 0.1, 0.012); b.scale.set(.92, 1.05, 1); head.add(b); }
    if (fh === 'stache' || fh === 'beard') { const s = mesh(geo('stache', () => new THREE.BoxGeometry(0.06, 0.014, 0.02)), fm, false); s.position.set(0, 0.068, 0.103); head.add(s); }
  }
  // hair
  addHair(head, look.hair, hairM, female, lite);
  // helmet
  const helm = findById(HELMETS, look.helmet);
  addHelmet(head, helm, look.helmetColor || helm.color, lite);
  // accessories
  if (!lite) addAcc(head, spine, look.acc, S);

  // arms
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * D.shX, D.shY, 0); spine.add(sh);
    const shoulderBall = mesh(geo('shball', () => new THREE.SphereGeometry(0.062, 10, 8)), topM); shoulderBall.scale.setScalar(S * big); sh.add(shoulderBall);
    const upArm = new THREE.Group(); sh.add(upArm);
    const skinArm = s < 0 ? armSkinL : armSkinR;
    const ua = mesh(geo('ua' + S, () => limbGeo(0.053 * S, 0.045 * S, D.upA)), longSleeve ? topM : skinArm); upArm.add(ua);
    if (!longSleeve) { const sl = mesh(geo('sleeve' + S, () => limbGeo(0.066 * S, 0.058 * S, D.upA * 0.42)), topM); upArm.add(sl); }
    const el = new THREE.Group(); el.position.y = -D.upA; upArm.add(el);
    const la = mesh(geo('la' + S, () => limbGeo(0.044 * S, 0.036 * S, D.loA)), longSleeve ? topM : skinArm); el.add(la);
    const hand = new THREE.Group(); hand.position.y = -D.loA - 0.025; el.add(hand);
    const palm = mesh(geo('palm', () => new THREE.SphereGeometry(1, 12, 8)), skin); palm.scale.set(.036, .046, .02); palm.position.y = -.025; hand.add(palm);
    const fingers = [];
    if (!lite) {
      for (let f = 0; f < 4; f++) { const fg = new THREE.Group(); fg.position.set(-.022 + f * .0147, -.062, 0); const fm = mesh(geo('finger' + f, () => limbGeo(.0085, .0072, [.042, .05, .047, .036][f], 7)), skin, false); fg.add(fm); hand.add(fg); fingers.push(fg); }
      const th = new THREE.Group(); th.position.set(s * -.03, -.025, .01); th.rotation.z = s * .5; const tm = mesh(geo('thumb', () => limbGeo(.0095, .008, .04, 7)), skin, false); th.add(tm); hand.add(th); fingers.push(th);
    } else { const mitt = mesh(geo('mitt', () => new THREE.SphereGeometry(1, 8, 6)), skin); mitt.scale.set(.034, .03, .018); mitt.position.y = -.07; hand.add(mitt); }
    if (longSleeve) { const cuff = mesh(geo('cuff', () => new THREE.CylinderGeometry(0.042, 0.042, 0.03, 10)), skinArm, false); cuff.position.y = -D.loA + 0.01; el.add(cuff); }
    arms.push({ sh, up: upArm, el, hand, fingers });
  }
  // legs
  const legs = [];
  const shoeM = mat(shoe.color, .55), soleM = mat(shoe.sole, .7), accM = mat(shoe.accent, .5);
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * D.hipX, 0, 0); hips.add(hp);
    const th = mesh(geo('th' + S, () => limbGeo(0.08 * S, 0.062 * S, D.thigh)), botM); hp.add(th);
    if (bottom.stripes && !lite) { const st = mesh(geo('stripe' + S, () => new THREE.BoxGeometry(0.012, D.thigh + D.shin, 0.04)), mat('#f2f2f2'), false); st.position.set(s * 0.075 * S, -(D.thigh + D.shin) / 2 + 0.05, 0); hp.add(st); }
    const kn = new THREE.Group(); kn.position.y = -D.thigh; hp.add(kn);
    const sh = mesh(geo('sh' + S + bottom.shorts, () => limbGeo(bottom.shorts ? 0.055 * S : 0.062 * S, 0.048 * S, D.shin)), bottom.shorts ? skin : botM); kn.add(sh);
    if (bottom.shorts) { th.material = botM; }
    const ft = new THREE.Group(); ft.position.y = -D.shin; kn.add(ft);
    const sb = mesh(geo('shoe', () => new THREE.BoxGeometry(0.105, 0.075, 0.26)), shoeM); sb.position.set(0, -0.035, 0.055); ft.add(sb);
    const so = mesh(geo('sole', () => new THREE.BoxGeometry(0.112, 0.03, 0.275)), soleM); so.position.set(0, -0.075, 0.055); ft.add(so);
    if (!lite) {
      const ac = mesh(geo('shacc', () => new THREE.BoxGeometry(0.11, 0.025, 0.13)), accM, false); ac.position.set(0, -0.03, 0.04); ft.add(ac);
      const toe = mesh(geo('toe', () => new THREE.SphereGeometry(0.056, 10, 6, 0, TAU, 0, Math.PI / 2)), shoeM, false); toe.scale.set(1, .7, 1.1); toe.position.set(0, -0.06, 0.17); ft.add(toe);
      if (shoe.id === 'sandals') { const sock = mesh(geo('sock', () => new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10)), mat('#f2f2f2'), false); sock.position.y = 0.02; ft.add(sock); }
    }
    legs.push({ hp, up: hp, kn, ft });
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = !lite; });
  let cig = null;
  if (look.cig && !lite) { cig = mesh(geo('cig', () => new THREE.CylinderGeometry(.0045, .0045, .07, 6)), mat('#f2f0ea', .6), false); cig.rotation.set(Math.PI / 2 - .25, .35, 0); cig.position.set(.026, .05, .125); head.add(cig); const em = mesh(geo('ember', () => new THREE.SphereGeometry(.006, 6, 4)), new THREE.MeshBasicMaterial({ color: '#ff6a1a' }), false); em.position.y = -.036; cig.add(em); cig = em; }
  if (!lite) {
    const sheath = mesh(geo('sheath', () => new THREE.BoxGeometry(.035, .2, .06)), mat('#2a1a10', .7)); sheath.position.set(-.17 * S, -.08, .02); sheath.rotation.z = .15; hips.add(sheath);
    const handle = mesh(geo('khandle', () => new THREE.CylinderGeometry(.014, .014, .09, 6)), mat('#111', .5)); handle.position.set(-.18 * S, .05, .02); handle.rotation.z = .15; hips.add(handle);
    const hol = mesh(geo('holster', () => new THREE.BoxGeometry(.05, .16, .11)), mat('#111', .5)); hol.position.set(.18 * S, -.06, .0); hips.add(hol);
    const grip = mesh(geo('pgrip', () => new THREE.BoxGeometry(.035, .09, .05)), mat('#2b2e33', .4, .5)); grip.position.set(.18 * S, .05, -.02); grip.rotation.x = -.3; hips.add(grip);
  }
  return { root, hips, spine, head, arms, legs, D, S, old, female, face, cig };
}
function addHair(head, style, hm, female, lite) {
  const cap = (sc, y = 0.12) => { const m = mesh(geo('haircap', () => new THREE.SphereGeometry(0.118, 18, 12, 0, TAU, 0, Math.PI * 0.55)), hm); m.scale.set(0.94 * sc, 1.05 * sc, 1.02 * sc); m.position.y = y; head.add(m); return m; };
  if (style === 'bald') return;
  if (style === 'buzz') { const m = cap(0.99, 0.105); m.material = hm; return; }
  if (style === 'short') { cap(1.03); const f = mesh(geo('fringe', () => new THREE.BoxGeometry(0.17, 0.035, 0.05)), hm); f.position.set(0, 0.19, 0.07); f.rotation.x = 0.3; head.add(f); return; }
  if (style === 'mohawk') { cap(0.99, 0.105); const m = mesh(geo('mohawk', () => new THREE.BoxGeometry(0.035, 0.09, 0.22)), hm); m.position.set(0, 0.23, -0.01); head.add(m); return; }
  if (style === 'afro') { const m = mesh(geo('afro', () => new THREE.IcosahedronGeometry(0.16, 2)), hm); m.position.set(0, 0.17, -0.015); m.scale.set(1, .9, 1); head.add(m); return; }
  if (style === 'long') { cap(1.04); const b = mesh(geo('longback', () => new THREE.BoxGeometry(0.2, 0.26, 0.07)), hm); b.position.set(0, 0.03, -0.07); head.add(b); for (const s of [-1, 1]) { const sd = mesh(geo('longside', () => new THREE.BoxGeometry(0.04, 0.2, 0.08)), hm); sd.position.set(s * 0.1, 0.06, 0.0); head.add(sd); } return; }
  if (style === 'bun') { cap(1.03); const b = mesh(geo('bun', () => new THREE.SphereGeometry(0.055, 10, 8)), hm); b.position.set(0, 0.24, -0.05); head.add(b); return; }
  if (style === 'pony') { cap(1.03); const b = mesh(geo('pony', () => limbGeo(0.035, 0.02, 0.2)), hm); b.position.set(0, 0.16, -0.11); b.rotation.x = 0.4; head.add(b); return; }
}
function addHelmet(head, h, color, lite) {
  if (h.kind === 'none') return;
  const m = mat(color, .35, .1);
  if (h.kind === 'kokos') {
    const s = mesh(geo('kokos', () => new THREE.SphereGeometry(0.142, 20, 14, 0, TAU, 0, Math.PI * 0.56)), m); s.position.y = 0.11; s.scale.set(.96, 1, 1.05); head.add(s);
    if (!lite) for (let i = 0; i < 6; i++) { const v = mesh(geo('vent', () => new THREE.CylinderGeometry(0.008, 0.008, 0.02, 6)), mat('#111'), false); const a = i / 6 * TAU; v.position.set(Math.cos(a) * 0.07, 0.235, Math.sin(a) * 0.07); head.add(v); }
    const strap = mesh(geo('strap', () => new THREE.TorusGeometry(0.11, 0.006, 4, 16, Math.PI)), mat('#111'), false); strap.rotation.set(0, Math.PI / 2, Math.PI); strap.position.y = 0.08; head.add(strap);
  } else if (h.kind === 'integral' || h.kind === 'mtb') {
    const s = mesh(geo('integral', () => new THREE.SphereGeometry(0.152, 22, 16)), m); s.position.set(0, 0.1, -0.005); s.scale.set(.95, 1.02, 1.08); head.add(s);
    if (h.kind === 'integral') {
      const vis = mesh(geo('visor', () => new THREE.SphereGeometry(0.157, 18, 8, Math.PI / 2 - 0.9, 1.8, Math.PI * 0.38, Math.PI * 0.2)), mat('#0a1520', .05, .6, { transparent: true, opacity: .88 }), false);
      vis.position.set(0, 0.1, 0.0); vis.scale.set(.96, 1.02, 1.08); head.add(vis);
      const chin = mesh(geo('chin', () => new THREE.TorusGeometry(0.11, 0.03, 8, 16, Math.PI)), m); chin.rotation.set(Math.PI / 2 + 0.25, 0, 0); chin.position.set(0, 0.01, 0.02); head.add(chin);
    } else {
      const peak = mesh(geo('peak', () => new THREE.BoxGeometry(0.2, 0.012, 0.09)), m); peak.position.set(0, 0.2, 0.15); peak.rotation.x = -0.25; head.add(peak);
    }
  } else if (h.kind === 'cap' || h.kind === 'capback') {
    const s = mesh(geo('capdome', () => new THREE.SphereGeometry(0.122, 18, 10, 0, TAU, 0, Math.PI * 0.5)), m); s.position.y = 0.13; head.add(s);
    const p = mesh(geo('capbill', () => new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16, 1, false, -Math.PI / 2, Math.PI)), m); p.position.set(0, 0.135, h.kind === 'cap' ? 0.09 : -0.09); p.rotation.y = h.kind === 'cap' ? 0 : Math.PI; p.scale.set(1, 1, 0.9); head.add(p);
    if (h.logo) { const lp = mesh(geo('caplogo', () => new THREE.PlaneGeometry(.1, .1)), new THREE.MeshStandardMaterial({ map: logoTex('#ffffff', null, .05), transparent: true, alphaTest: .3, roughness: .8 }), false); lp.position.set(0, .19, .108); lp.rotation.x = -.5; head.add(lp); }
  } else if (h.kind === 'beanie') {
    const s = mesh(geo('beanie', () => new THREE.SphereGeometry(0.125, 18, 12, 0, TAU, 0, Math.PI * 0.55)), mat(color, .95)); s.position.y = 0.125; s.scale.set(1, 1.15, 1.03); head.add(s);
    const r = mesh(geo('beanieRim', () => new THREE.CylinderGeometry(0.122, 0.122, 0.04, 18, 1, true)), mat(color, .95)); r.position.y = 0.12; head.add(r);
  }
}
function addAcc(head, spine, acc, S) {
  if (acc === 'chain') { const c = mesh(geo('chain', () => new THREE.TorusGeometry(0.09, 0.008, 6, 20)), mat('#e0b04a', .25, 1)); c.rotation.x = Math.PI / 2 - 0.5; c.position.set(0, 0.52 * S, 0.06); spine.add(c); }
  if (acc === 'shades' || acc === 'glasses') {
    const fm = mat(acc === 'shades' ? '#111' : '#6b5a3a', .3, .5);
    const lm = acc === 'shades' ? new THREE.MeshStandardMaterial({ color: '#05070a', roughness: .05, metalness: .8 }) : new THREE.MeshStandardMaterial({ color: '#cfe6ff', transparent: true, opacity: .35, roughness: .05 });
    for (const s of [-1, 1]) { const l = mesh(geo('lens', () => new THREE.CylinderGeometry(0.024, 0.024, 0.006, 14)), lm, false); l.rotation.x = Math.PI / 2; l.position.set(s * 0.04, 0.115, 0.112); head.add(l); }
    const br = mesh(geo('bridge', () => new THREE.BoxGeometry(0.18, 0.006, 0.006)), fm, false); br.position.set(0, 0.125, 0.112); head.add(br);
  }
  if (acc === 'backpack') { const b = mesh(geo('backpack', () => new THREE.BoxGeometry(0.28, 0.34, 0.13)), mat('#26313d', .85)); b.position.set(0, 0.35 * S, -0.17 * S); spine.add(b); }
  if (acc === 'headphones') { const hm = mat('#111', .4); const band = mesh(geo('hband', () => new THREE.TorusGeometry(0.125, 0.012, 6, 16, Math.PI)), hm, false); band.position.y = 0.11; head.add(band); for (const s of [-1, 1]) { const c = mesh(geo('hcup', () => new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12)), hm, false); c.rotation.z = Math.PI / 2; c.position.set(s * 0.115, 0.1, 0); head.add(c); } }
}

/* IK in sagittal plane: bones point down at rest. Returns [upperRotX, lowerRotX] */
function solve2(a, b, dy, dz, knee) {
  let d = Math.hypot(dy, dz); d = clamp(d, 0.04, a + b - 1e-4);
  const phi = Math.atan2(dz, -dy);
  const alpha = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const inner = Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  return knee ? [-(phi + alpha), Math.PI - inner] : [-(phi - alpha), -(Math.PI - inner)];
}
/* pose: { hipY, hipZ, pitch, roll, hands:[[x,y,z]|null,...], armFree:[[rx,rz,elbow],...], feet:[[x,y,z],[x,y,z]], head } — positions in root space */
function applyPose(ch, P) {
  const D = ch.D;
  ch.hips.position.set(P.hipX || 0, P.hipY, P.hipZ);
  ch.hips.rotation.set(0, P.hipYaw || 0, P.roll || 0);
  const p = P.pitch + (ch.spine.userData.hunch || 0);
  ch.spine.rotation.set(p, P.twist || 0, 0);
  ch.head.rotation.set((P.head || 0) - p * 0.6, P.headYaw || 0, 0);
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1, A = ch.arms[i];
    const h = P.hands && P.hands[i];
    if (h) {
      const shy = D.shY * Math.cos(p), shz = D.shY * Math.sin(p);
      const ty = h[1] - P.hipY - shy, tz = h[2] - P.hipZ - shz;
      const ly = ty * Math.cos(p) + tz * Math.sin(p), lz = -ty * Math.sin(p) + tz * Math.cos(p);
      const dx = h[0] - (P.hipX || 0) - s * D.shX;
      const r = solve2(D.upA, D.loA + 0.03, ly, lz, false);
      A.up.rotation.set(r[0], 0, clamp(Math.atan2(dx, Math.hypot(ly, lz)), -1.2, 1.2));
      A.el.rotation.set(r[1], 0, 0);
    } else {
      const f = (P.armFree && P.armFree[i]) || [0.1, s * 0.12, -0.2];
      A.up.rotation.set(f[0], 0, f[1]); A.el.rotation.set(f[2], 0, 0);
    }
    if (A.fingers && A.fingers.length) { const curl = h ? 1 : .25; for (let q = 0; q < 4; q++) A.fingers[q].rotation.x = -curl * 1.45; A.fingers[4].rotation.x = -curl * .7; }
  }
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1, L = ch.legs[i], f = P.feet[i];
    const ay = f[1] + D.ankle - P.hipY, az = f[2] - 0.05 - P.hipZ;
    const dx = f[0] - (P.hipX || 0) - s * D.hipX;
    const r = solve2(D.thigh, D.shin, ay, az, true);
    L.hp.rotation.set(r[0], 0, clamp(Math.atan2(dx, Math.hypot(ay, az)), -1, 1));
    L.kn.rotation.set(r[1], 0, 0);
    L.ft.rotation.set(-(r[0] + r[1]) + (f[3] || 0), 0, 0);
  }
}

/* ---------- DECALS ---------- */
function decalTex(setup, deckHex) {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = deckHex; g.fillRect(0, 0, w, h);
    const c = setup.decalColor || '#ff6a00';
    const d = setup.decal;
    g.save();
    if (d === 'stripes') { g.fillStyle = c; g.fillRect(0, h * .3, w, h * .14); g.fillRect(0, h * .56, w, h * .14); }
    else if (d === 'flames') { g.fillStyle = c; for (let i = 0; i < 9; i++) { g.beginPath(); const x = i * 50; g.moveTo(x, h); g.quadraticCurveTo(x + 30, h * .3, x + 90, h * (.1 + .2 * (i % 3))); g.quadraticCurveTo(x + 60, h * .55, x + 100, h); g.fill(); } }
    else if (d === 'checker') { const s = h / 4; for (let x = 0; x < w / s; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) { g.fillStyle = c; g.fillRect(x * s, y * s, s, s); } }
    else if (d === 'camo') { const r = mulberry(9); for (let i = 0; i < 70; i++) { g.fillStyle = [c, shade(c, .6), shade(deckHex, 1.6), '#2b2b22'][i % 4]; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 8 + r() * 20, r() * 3, 0, TAU); g.fill(); } }
    else if (d === 'pride') { ['#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * h / 6, w, h / 6 + 1); }); }
    else if (d === 'trans') { ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * h / 5, w, h / 5 + 1); }); }
    else if (d === 'czech') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#d7141a'; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = '#11457e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .3, h / 2); g.lineTo(0, h); g.fill(); }
    else if (d === 'skull' || d === 'stars' || d === 'bolt') {
      g.fillStyle = c; g.strokeStyle = c;
      for (let i = 0; i < 6; i++) {
        const x = 45 + i * 85, y = h / 2;
        g.beginPath();
        if (d === 'stars') { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 16 : 38; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
        else if (d === 'bolt') { g.moveTo(x + 10, y - 45); g.lineTo(x - 18, y + 6); g.lineTo(x, y + 4); g.lineTo(x - 10, y + 45); g.lineTo(x + 20, y - 8); g.lineTo(x + 2, y - 6); g.closePath(); g.fill(); }
        else { g.arc(x, y - 6, 26, 0, TAU); g.fill(); g.fillRect(x - 16, y + 10, 32, 22); g.fillStyle = deckHex; g.beginPath(); g.arc(x - 10, y - 6, 7, 0, TAU); g.arc(x + 10, y - 6, 7, 0, TAU); g.fill(); g.fillStyle = c; }
      }
    }
    else if (d === 'rg') { for (let k = 0; k < 3; k++) drawLogo(g, 90 + k * 165, h / 2, 118, c); }
    else if (d === 'text') { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 96; g.font = `${s}px Anton, Impact`; const tx = (setup.text || '').slice(0, 22); while (g.measureText(tx).width > w * .92 && s > 20) { s -= 4; g.font = `${s}px Anton, Impact`; } g.fillText(tx, w / 2, h / 2 + 4); }
    g.restore();
  });
}
const GLOW_TEX = { t: null };
function glowTex() {
  if (GLOW_TEX.t) return GLOW_TEX.t;
  GLOW_TEX.t = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  return GLOW_TEX.t;
}

/* ---------- SCOOTER ---------- */
function scooterGeom(type) {
  if (type === 'stunt') return { wr: .056, ww: .026, dl: .5, dw: .115, dt: .036, dy: .086, rz: -.27, fz: .29, barY: .86, barW: .57, stemZ: .27 };
  if (type === 'commuter') return { wr: .118, ww: .06, dl: .52, dw: .17, dt: .06, dy: .12, rz: -.43, fz: .47, barY: 1.12, barW: .56, stemZ: .38 };
  if (type === 'mega') return { wr: .2, ww: .14, dl: .78, dw: .32, dt: .1, dy: .27, rz: -.66, fz: .76, barY: 1.3, barW: .82, stemZ: .56 };
  return { wr: .145, ww: .095, dl: .6, dw: .24, dt: .085, dy: .2, rz: -.52, fz: .58, barY: 1.2, barW: .7, stemZ: .44 };
}
function buildScooter(sc, setup) {
  const G = scooterGeom(sc.type), elec = sc.type !== 'stunt';
  const deckTop = G.dy + G.dt;
  const root = new THREE.Group();
  const flip = new THREE.Group(); flip.position.set(0, G.barY, G.stemZ); root.add(flip);
  const flipIn = new THREE.Group(); flipIn.position.set(0, -G.barY, -G.stemZ); flip.add(flipIn);
  const spin = new THREE.Group(); spin.position.z = G.stemZ; flipIn.add(spin);
  const spinIn = new THREE.Group(); spinIn.position.z = -G.stemZ; spin.add(spinIn);
  const whip = new THREE.Group(); whip.position.z = G.stemZ; spinIn.add(whip);
  const whipIn = new THREE.Group(); whipIn.position.z = -G.stemZ; whip.add(whipIn);
  const frontP = new THREE.Group(); frontP.position.z = G.stemZ; spinIn.add(frontP);
  const front = new THREE.Group(); front.position.z = -G.stemZ; frontP.add(front);

  const deckM = mat(setup.deck, .45, .45);
  const barM = mat(setup.bars, .3, .8);
  const blackM = mat('#121212', .6, .2);
  const tireM = mat('#151515', .85);
  const coreM = mat(setup.wheel, .35, .6);
  const accentM = mat(sc.accent || setup.deck, .4, .3);
  const gripDef = PARTS.grip.list.find(g => g.id === setup.grip) || PARTS.grip.list[0];
  const gripM = gripDef.color ? mat(gripDef.color, .98) : deckM;
  const side = new THREE.MeshStandardMaterial({ map: decalTex(setup, setup.deck), roughness: .45, metalness: .35 });

  // deck
  const deck = mesh(new THREE.BoxGeometry(G.dw, G.dt, G.dl), [side, side, gripM, deckM, deckM, deckM]);
  deck.position.set(0, G.dy + G.dt / 2, (G.rz + G.fz) / 2 - (elec ? .02 : .01)); whipIn.add(deck);
  if (!elec) {
    // neck + dropouts
    const neck = mesh(new THREE.BoxGeometry(G.dw * .7, .06, .1), deckM); neck.position.set(0, G.dy + .03, G.stemZ - .02); neck.rotation.x = -0.5; whipIn.add(neck);
    const dro = mesh(new THREE.BoxGeometry(G.dw * .9, .05, .1), deckM); dro.position.set(0, G.wr, G.rz + .02); whipIn.add(dro);
    const brake = mesh(new THREE.BoxGeometry(G.dw * .8, .01, .1), blackM); brake.position.set(0, G.wr * 2 + .006, G.rz - .015); brake.rotation.x = 0.15; whipIn.add(brake);
  } else {
    const fend = mesh(new THREE.CylinderGeometry(G.wr + .02, G.wr + .02, G.ww + .03, 16, 1, true, 0, Math.PI * 0.8), blackM); fend.rotation.z = Math.PI / 2; fend.rotation.x = Math.PI * 0.2; fend.position.set(0, G.wr, G.rz); whipIn.add(fend);
    const tail = mesh(new THREE.BoxGeometry(.06, .02, .02), mat('#ff1a1a', .3, 0, { emissive: '#ff1a1a', emissiveIntensity: 2 }), false); tail.position.set(0, G.dy + G.dt * .7, G.rz - .02 - G.wr * .3); whipIn.add(tail);
    if ((sc.type === 'offroad' || sc.type === 'mega')) {
      for (const s of [-1, 1]) { const arm = mesh(new THREE.BoxGeometry(.03, .04, Math.abs(G.rz) - .1), accentM); arm.position.set(s * (G.ww / 2 + .03), G.wr + .04, G.rz / 2 - .05); arm.rotation.x = -0.18; whipIn.add(arm); }
      const spring = mesh(new THREE.CylinderGeometry(.025, .025, .14, 8), mat('#e8b21a', .3, .7)); spring.position.set(0, G.dy - .01, G.rz + .12); spring.rotation.x = 1.0; whipIn.add(spring);
    }
  }
  // rear wheel
  const wheelGeo = new THREE.CylinderGeometry(G.wr, G.wr, G.ww, elec ? 24 : 20);
  const coreGeo = new THREE.CylinderGeometry(G.wr * (elec ? .6 : .72), G.wr * (elec ? .6 : .72), G.ww * 1.04, 16);
  function wheel() {
    const w = new THREE.Group();
    const t = mesh(wheelGeo, tireM); t.rotation.z = Math.PI / 2; w.add(t);
    const c = mesh(coreGeo, coreM); c.rotation.z = Math.PI / 2; w.add(c);
    for (let i = 0; i < (elec ? 5 : 6); i++) { const sp = mesh(geo('spoke' + elec, () => new THREE.BoxGeometry(G.ww * 1.08, G.wr * .14, G.wr * 1.2)), blackM, false); sp.rotation.x = i / (elec ? 5 : 6) * Math.PI; w.add(sp); }
    if ((sc.type === 'offroad' || sc.type === 'mega')) { for (let i = 0; i < 18; i++) { const k = mesh(geo('knob', () => new THREE.BoxGeometry(G.ww * 1.05, .018, .03)), tireM, false); const a = i / 18 * TAU; k.position.set(0, Math.cos(a) * G.wr, Math.sin(a) * G.wr); k.rotation.x = -a; w.add(k); } }
    return w;
  }
  const wR = wheel(); wR.position.set(0, G.wr, G.rz); whipIn.add(wR);
  const wF = wheel(); wF.position.set(0, G.wr, G.fz); front.add(wF);
  // fork & stem
  const forkLen = elec ? .32 : .16;
  for (const s of [-1, 1]) { const fk = mesh(new THREE.BoxGeometry(.016, forkLen, .035), elec ? blackM : barM); fk.position.set(s * (G.ww / 2 + .014), G.wr + forkLen / 2, G.fz - .01); front.add(fk); }
  const topY = G.barY;
  const stemBase = new THREE.Vector3(0, G.wr + forkLen, G.fz - .02);
  const stemTop = new THREE.Vector3(0, topY, elec ? G.stemZ - .1 : G.stemZ + .02);
  const stemLen = stemBase.distanceTo(stemTop);
  const stem = mesh(new THREE.CylinderGeometry(elec ? .026 : .018, elec ? .03 : .02, stemLen, 12), elec ? ((sc.type === 'offroad' || sc.type === 'mega') ? accentM : blackM) : barM);
  stem.position.copy(stemBase).add(stemTop).multiplyScalar(.5);
  stem.rotation.x = Math.atan2(stemTop.z - stemBase.z, stemTop.y - stemBase.y) * -1 * -1;
  stem.rotation.x = -Math.atan2(stemBase.z - stemTop.z, stemTop.y - stemBase.y);
  front.add(stem);
  if ((sc.type === 'offroad' || sc.type === 'mega')) { const s2 = stem.clone(); s2.position.x = .05; front.add(s2); stem.position.x = -.05; }
  if (!elec) { const clampM = mesh(new THREE.CylinderGeometry(.03, .03, .06, 10), barM); clampM.position.set(0, .55, stemTop.z - .005); front.add(clampM); const hs = mesh(new THREE.CylinderGeometry(.03, .03, .05, 12), blackM); hs.position.set(0, G.wr + forkLen + .02, G.fz - .02); front.add(hs); }
  // bars
  const barT = mesh(new THREE.CylinderGeometry(.013, .013, G.barW, 10), barM); barT.rotation.z = Math.PI / 2; barT.position.copy(stemTop); front.add(barT);
  if (!elec) { const up = mesh(new THREE.CylinderGeometry(.015, .015, .34, 10), barM); up.position.set(0, topY - .17, stemTop.z); front.add(up); }
  for (const s of [-1, 1]) { const gp = mesh(geo('grip' + elec, () => new THREE.CylinderGeometry(.018, .018, .12, 10)), blackM); gp.rotation.z = Math.PI / 2; gp.position.set(s * (G.barW / 2 - .06), topY, stemTop.z); front.add(gp); }
  if (elec) {
    const disp = mesh(new THREE.BoxGeometry(.09, .02, .06), blackM); disp.position.set(0, topY + .02, stemTop.z + .01); front.add(disp);
    const scr = mesh(new THREE.PlaneGeometry(.07, .04), new THREE.MeshBasicMaterial({ color: '#46d7ff' }), false); scr.rotation.x = -Math.PI / 2 + .4; scr.position.set(0, topY + .032, stemTop.z + .005); front.add(scr);
    const hl = mesh(new THREE.CylinderGeometry(.03, .03, .03, 12), mat('#fff', .2, 0, { emissive: '#fff6d6', emissiveIntensity: 1.5 }), false); hl.rotation.x = Math.PI / 2; hl.position.set(0, (sc.type === 'offroad' || sc.type === 'mega') ? .75 : .9, stemTop.z + .05 + (stemBase.z - stemTop.z) * .2); front.add(hl);
    const ff = mesh(new THREE.CylinderGeometry(G.wr + .02, G.wr + .02, G.ww + .03, 16, 1, true, 0, Math.PI * .6), blackM); ff.rotation.z = Math.PI / 2; ff.rotation.x = -Math.PI * .1; ff.position.set(0, G.wr, G.fz); front.add(ff);
    if ((sc.type === 'offroad' || sc.type === 'mega')) { const fs = mesh(new THREE.CylinderGeometry(.02, .02, .2, 8), mat('#e8b21a', .3, .7)); fs.position.set(G.ww / 2 + .03, G.wr + .25, G.fz - .02); front.add(fs); }
  }
  if (sc.type === 'mega') { // coil-over suspension front and rear
    const coilM = mat('#e8e8e8', .3, .9), dampM = mat('#d22a2a', .4, .6);
    for (const [grp, x, y, z, rx] of [[front, G.ww / 2 + .05, G.wr + .3, G.fz - .04, .1], [front, -G.ww / 2 - .05, G.wr + .3, G.fz - .04, .1], [whipIn, 0, G.dy - .02, G.rz + .2, 1.1]]) {
      const d = mesh(new THREE.CylinderGeometry(.022, .022, .3, 8), dampM); d.position.set(x, y, z); d.rotation.x = rx; grp.add(d);
      for (let k = 0; k < 7; k++) { const c = mesh(geo('coil', () => new THREE.TorusGeometry(.04, .008, 5, 12)), coilM, false); c.rotation.x = Math.PI / 2 + rx; c.position.set(x, y + (k - 3) * .04 * Math.cos(rx), z + (k - 3) * .04 * Math.sin(rx)); grp.add(c); }
    }
    for (const s of [-1, 1]) { const sw = mesh(new THREE.BoxGeometry(.05, .07, Math.abs(G.rz) + .05), mat('#111', .4, .6)); sw.position.set(s * (G.ww / 2 + .05), G.wr + .02, G.rz / 2 - .05); whipIn.add(sw); }
    const bat = mesh(new THREE.BoxGeometry(G.dw * .8, .1, G.dl * .8), mat('#1a1a1a', .5, .3)); bat.position.set(0, G.dy - .05, (G.rz + G.fz) / 2); whipIn.add(bat);
  }
  // extras
  const lights = setup.parts.lights || 'none';
  let glow = null, beam = null;
  if (lights === 'rgb' || lights === 'both') {
    glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .9), new THREE.MeshBasicMaterial({ map: glowTex(), color: setup.glow || '#ff2bd6', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; whipIn.add(glow);
    const strip = mesh(new THREE.BoxGeometry(G.dw + .01, .008, G.dl * .9), new THREE.MeshBasicMaterial({ color: setup.glow || '#ff2bd6' }), false); strip.position.set(0, G.dy - .004, deck.position.z); whipIn.add(strip);
  }
  if (lights === 'beam' || lights === 'both') {
    beam = new THREE.SpotLight('#fff3dc', 0, 28, 0.5, 0.6, 1.2); beam.position.set(0, .8, G.fz); beam.target.position.set(0, 0, G.fz + 8); front.add(beam); front.add(beam.target);
    for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(.05, .035, .03), mat('#fff', .2, 0, { emissive: '#fff', emissiveIntensity: 2.5 }), false); l.position.set(s * .05, .7, stemTop.z + .1); front.add(l); }
  }
  root.traverse(o => { if (o.isMesh && o !== glow) o.castShadow = true; });
  G.stemTopZ = stemTop.z;
  return { root, flip, spin, whip, front, frontP, wheels: [wR, wF], G, deckTop, glow, beam, elec, deckZ: deck.position.z };
}

/* ---------- CAR ---------- */
function buildCar(color) {
  const g = new THREE.Group();
  const bodyM = mat(color, .35, .5), glassM = mat('#1a2430', .1, .8), blackM = mat('#111', .8), chromeM = mat('#ccc', .2, 1);
  const body = mesh(geo('carbody', () => new THREE.BoxGeometry(1.8, .62, 4.3)), bodyM); body.position.y = .62; g.add(body);
  const cab = mesh(geo('carcab', () => { const b = new THREE.BoxGeometry(1.6, .55, 2.2); const p = b.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) p.setZ(i, p.getZ(i) * .8 - .1); } b.computeVertexNormals(); return b; }), glassM); cab.position.set(0, 1.2, -.2); g.add(cab);
  const roof = mesh(geo('carroof', () => new THREE.BoxGeometry(1.5, .06, 1.6)), bodyM); roof.position.set(0, 1.49, -.3); g.add(roof);
  for (const x of [-.82, .82]) for (const z of [-1.35, 1.35]) { const w = mesh(geo('carwheel', () => new THREE.CylinderGeometry(.34, .34, .25, 16)), blackM); w.rotation.z = Math.PI / 2; w.position.set(x, .34, z); g.add(w); const hub = mesh(geo('carhub', () => new THREE.CylinderGeometry(.2, .2, .27, 10)), chromeM, false); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); g.add(hub); }
  const hlM = mat('#fff', .2, 0, { emissive: '#fff4d6', emissiveIntensity: 1.2 }), tlM = mat('#ff2020', .3, 0, { emissive: '#ff1010', emissiveIntensity: 1.4 });
  for (const x of [-.6, .6]) { const h = mesh(geo('carhl', () => new THREE.BoxGeometry(.35, .14, .05)), hlM, false); h.position.set(x, .72, 2.16); g.add(h); const t = mesh(geo('cartl', () => new THREE.BoxGeometry(.35, .12, .05)), tlM, false); t.position.set(x, .76, -2.16); g.add(t); }
  const bump = mesh(geo('carbump', () => new THREE.BoxGeometry(1.84, .18, .12)), blackM, false); bump.position.set(0, .4, 2.17); g.add(bump); const b2 = bump.clone(); b2.position.z = -2.17; g.add(b2);
  return g;
}
