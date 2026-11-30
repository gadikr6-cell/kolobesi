/* ================= PROFILE ================= */
let PROFILE = JSON.parse(JSON.stringify(DEFAULT_PROFILE));
function loadProfile() {
  try { const s = localStorage.getItem('kolobesi.v1'); if (s) { const p = JSON.parse(s); PROFILE = Object.assign(JSON.parse(JSON.stringify(DEFAULT_PROFILE)), p); PROFILE.look = Object.assign({}, DEFAULT_PROFILE.look, p.look || {}); } } catch (e) { }
  if (!PROFILE.v5) { PROFILE.v5 = true; PROFILE.v4 = true; applyChar('robin'); }
  if (!PROFILE.v4) { PROFILE.look = randomPlayerLook(); PROFILE.v4 = true; saveProfile(); }
}
function randomPlayerLook() {
  const r = Math.random, body = r() < .5 ? 'm' : 'f';
  return { body, skin: Math.floor(r() * SKIN.length), hair: pick(body === 'm' ? ['short', 'buzz', 'mohawk', 'afro', 'bun'] : ['long', 'bun', 'pony', 'afro', 'short']), hairColor: Math.floor(r() * 5),
    face: body === 'm' ? pick(['stubble', 'beard', 'stache', 'none']) : 'none', tattoo: 'face', eyes: Math.floor(r() * IRIS.length), helmet: pick(['none', 'none', 'capback', 'beanie']), helmetColor: null,
    top: pick(TOPS).id, bottom: pick(BOTTOMS).id, shoes: pick(SHOES.filter(s => s.id !== 'sandals')).id, acc: pick(['none', 'chain', 'shades', 'none']) };
}
function saveProfile() { try { localStorage.setItem('kolobesi.v1', JSON.stringify(PROFILE)); } catch (e) { } }

/* ================= SHOP UI ================= */
const UI = { mode: 'title', shop: null, tab: null, orbit: { yaw: 0, pitch: .15, dist: 3.4 }, map: { zoom: 1, cx: 0, cz: 0 }, waypoint: null, prevState: null };
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

function openShop(id, inPlace) {
  UI.shop = id; UI.mode = 'shop';
  UI.prevState = { x: P.x, z: P.z, yaw: P.yaw };
  if (P.state !== 'frozen') { P.V = 0; P.state = 'frozen'; P.trick = P.hold = P.grind = P.manual = null; P.air = null; }
  if (document.pointerLockElement) document.exitPointerLock();
  const poi = W.pois.find(p => p.id === id);
  if (poi && !inPlace) { P.x = poi.x; P.z = poi.z; P.y = groundAt(P.x, P.z); P.yaw = poi.face; P.visYaw = P.yaw; }
  UI.orbit.yaw = P.yaw + .5; UI.orbit.pitch = .12; UI.orbit.dist = id === 'garage' ? 2.9 : 3.1;
  const def = SHOPDEF[id] || { name: 'Postava', sub: '' };
  $('#shopKicker').textContent = id === 'fashion' ? 'Obchod s oblečením' : id === 'garage' ? 'Garáž a tuning' : id === 'bar' ? 'Hospoda' : id === 'weapons' ? 'Zbrojnice' : 'Obchod';
  $('#shopTitle').textContent = def.name; $('#shopSub').textContent = 'Všechno zdarma · ' + def.sub;
  const tabs = { garage: ['Koloběžky', 'Díly', 'Lak a polepy'], fashion: ['Postavy', 'Postava', 'Helmy', 'Oblečení', 'Boty', 'Doplňky'], bar: ['Nápoje'], weapons: ['Zbraně'] }[id];
  UI.tab = tabs[0];
  const tb = $('#shopTabs'); tb.innerHTML = '';
  tabs.forEach(t => { const b = el('button', 'tab' + (t === UI.tab ? ' on' : ''), t); b.onclick = () => { UI.tab = t; [...tb.children].forEach(c => c.classList.toggle('on', c === b)); renderShop(); }; tb.appendChild(b); });
  $('#shop').classList.remove('hidden');
  const greet = { garage: ['Čau, vítej v Ride Garage! Dneska je všechno zadarmo, vyber si.', 'm'], fashion: ['Ahoj! Nová kolekce je venku, zkus si cokoliv.', 'f'], bar: ['Dobrý večer. Co to bude? Plzeň?', 'm'], weapons: ['Zdravím. Hlavně opatrně, jo?', 'm'] }[id];
  if (greet && !inPlace) speak(greet[0], greet[1], { priority: true });
  setHud(false); $('#combo').classList.add('hidden');
  renderShop();
}
function closeShop() {
  $('#shop').classList.add('hidden'); UI.shop = null;
  if (UI.mode === 'shop') { UI.mode = 'play'; P.state = 'ground'; P.V = 0; setHud(true); }
  saveProfile();
}
function rebuildRig() { const s = P.state; buildPlayerRig(); P.state = s; }
function itemBtn({ brand, name, desc, on, price = 'ZDARMA', onClick }) {
  const b = el('button', 'item' + (on ? ' on' : ''));
  b.innerHTML = `<span><span class="br">${esc(brand || '')}</span><br><span class="nm">${esc(name)}</span></span><span class="pr">${on ? 'VYBAVENO' : price}</span>${desc ? `<span class="ds">${esc(desc)}</span>` : ''}`;
  b.onclick = onClick; return b;
}
function group(title) { const g = el('div', 'group'); g.appendChild(el('h4', '', esc(title))); const items = el('div', 'items'); g.appendChild(items); g.items = items; return g; }
function swatches(colors, cur, onPick) { const w = el('div', 'swatches'); colors.forEach(c => { const b = el('button', 'sw' + (c === cur ? ' on' : '')); b.style.background = c === 'rainbow' ? 'linear-gradient(#e40303,#ff8c00,#ffed00,#008026,#004dff,#750787)' : c; b.title = c; b.setAttribute('aria-label', 'Barva ' + c); b.onclick = () => onPick(c); w.appendChild(b); }); return w; }
function statRows(sc, st) {
  const rows = [['Rychlost', Math.round(st.top * 3.6), 100, ' km/h'], ['Zrychlení', st.acc, 12], ['Ovladatelnost', st.turn, 3.2], ['Odraz', st.pop, 8], ['Triky', st.trick, 1.4], ['Dopady', st.land, 25]];
  const box = el('div', 'stats');
  rows.forEach(([n, v, m, u]) => { box.appendChild(el('span', '', n)); const b = el('div', 'bar'); b.innerHTML = `<i style="width:${clamp(v / m * 100, 4, 100)}%"></i>`; box.appendChild(b); box.appendChild(el('b', '', (Math.round(v * 10) / 10) + (u || ''))); });
  return box;
}
function renderShop() {
  const body = $('#shopBody'); body.innerHTML = ''; body.scrollTop = 0;
  const id = UI.shop, tab = UI.tab, L = PROFILE.look;
  const relook = () => { rebuildRig(); renderShop(); saveProfile(); };
  if (id === 'garage') {
    const sc = P.sc, setup = P.setup, elec = sc.type !== 'stunt';
    body.appendChild(el('div', 'note', `<b style="color:var(--chalk)">${esc(sc.brand)} ${esc(sc.name)}</b> · ${elec ? (sc.type === 'offroad' ? 'elektro off-road' : 'elektro městská') : 'freestyle (odraz nohou)'} · ${sc.w} kg`));
    body.appendChild(statRows(sc, P.stats));
    if (tab === 'Koloběžky') {
      for (const [type, title] of [['mega', 'RG Studio — custom monstrum'], ['stunt', 'Freestyle koloběžky'], ['commuter', 'Elektrokoloběžky — město'], ['offroad', 'Elektrokoloběžky — výkon a off-road']]) {
        const g = group(title);
        SCOOTERS.filter(s => s.type === type).forEach(s => g.items.appendChild(itemBtn({ brand: s.brand, name: s.name, desc: `${Math.round(s.top * 3.6)} km/h · ${s.w} kg · odraz ${s.pop}`, on: s.id === sc.id, onClick: () => { PROFILE.scooter = s.id; relook(); } })));
        body.appendChild(g);
      }
    } else if (tab === 'Díly') {
      for (const [slot, def] of Object.entries(PARTS)) {
        if (def.only === 'stunt' && elec) continue; if (def.only === 'electric' && !elec) continue;
        const g = group(def.label);
        const cur = setup.parts[slot] || def.list[0].id;
        def.list.forEach(p => {
          const fx = Object.entries(p.fx).map(([k, v]) => ({ top: 'rychlost', acc: 'zrychlení', turn: 'zatáčení', pop: 'odraz', trick: 'triky', spin: 'rotace', land: 'dopady', brake: 'brzdy', stab: 'stabilita' }[k] + (v > 0 ? ' +' : ' ') + v)).join(' · ');
          g.items.appendChild(itemBtn({ brand: p.brand, name: p.name, desc: fx || (slot === 'lights' ? 'vizuální' : 'základ'), on: p.id === cur, onClick: () => { setup.parts[slot] = p.id; if (slot === 'grip') setup.grip = p.id; relook(); } }));
        });
        body.appendChild(g);
      }
    } else {
      const g1 = group('Barva desky'); g1.appendChild(swatches(PAINT, setup.deck, c => { setup.deck = c; relook(); })); body.appendChild(g1);
      const g2 = group('Barva řídítek a vidlice'); g2.appendChild(swatches(PAINT, setup.bars, c => { setup.bars = c; relook(); })); body.appendChild(g2);
      const g3 = group('Barva kol'); g3.appendChild(swatches(PAINT, setup.wheel, c => { setup.wheel = c; relook(); })); body.appendChild(g3);
      const g4 = group('Polep na desce');
      DECALS.forEach(d => g4.items.appendChild(itemBtn({ name: d.name, on: setup.decal === d.id, onClick: () => { setup.decal = d.id; relook(); } })));
      body.appendChild(g4);
      const g5 = group('Barva polepu'); g5.appendChild(swatches(PAINT, setup.decalColor, c => { setup.decalColor = c; relook(); })); body.appendChild(g5);
      const g6 = group('Vlastní nápis');
      const inp = el('input', 'txt'); inp.id = 'decalText'; inp.maxLength = 22; inp.value = setup.text || ''; inp.setAttribute('aria-label', 'Vlastní nápis na desku');
      inp.onchange = () => { setup.text = inp.value; setup.decal = 'text'; relook(); }; inp.onkeydown = e => e.stopPropagation();
      g6.appendChild(inp); g6.appendChild(el('div', 'note', 'Napiš text a potvrď Enterem. Polep se přepne na „Vlastní nápis“.')); body.appendChild(g6);
      const g7 = group('Barva podsvícení (díl Světla → RGB)'); g7.appendChild(swatches(['#ff2bd6', '#3ee6ff', '#59e38f', '#ff8a1f', '#f6c600', '#6c2bd9', '#ff3b5c', '#ffffff'], setup.glow, c => { setup.glow = c; if (!setup.parts.lights || setup.parts.lights === 'none' || setup.parts.lights === 'beam') setup.parts.lights = setup.parts.lights === 'beam' ? 'both' : 'rgb'; relook(); })); body.appendChild(g7);
    }
  } else if (id === 'fashion') {
    if (tab === 'Postavy') {
      body.appendChild(el('div', 'note', 'Parta z RG City. Každý má svoji koloběžku. Robin má vždycky u sebe psy Mikeyho a Bonu.'));
      const g = group('Vyber postavu');
      CHARACTERS.forEach(c => g.items.appendChild(itemBtn({ brand: c.nick, name: c.name, desc: (SCOOTERS.find(s => s.id === c.scooter) || {}).name + (c.dogs ? ' · psi Mikey a Bona' : ''), on: PROFILE.charId === c.id, price: 'VYBRAT', onClick: () => { applyChar(c.id); Object.assign(L, PROFILE.look); rebuildRig(); spawnDogs(); spawnFriends(); selectWeapon(PROFILE.weapon); renderShop(); } })));
      body.appendChild(g);
    } else if (tab === 'Postava') {
      const rb = el('button', 'btn', 'Náhodný člověk'); rb.onclick = () => { PROFILE.look = randomPlayerLook(); Object.assign(L, PROFILE.look); rebuildRig(); renderShop(); saveProfile(); }; body.appendChild(rb);
      const g = group('Postava'); BODY.forEach(b => g.items.appendChild(itemBtn({ name: b.name, on: L.body === b.id, onClick: () => { L.body = b.id; relook(); } }))); body.appendChild(g);
      const gs = group('Barva pleti'); gs.appendChild(swatches(SKIN, SKIN[L.skin], c => { L.skin = SKIN.indexOf(c); relook(); })); body.appendChild(gs);
      const ge = group('Barva očí'); ge.appendChild(swatches(IRIS, IRIS[L.eyes !== undefined ? L.eyes : -1], c => { L.eyes = IRIS.indexOf(c); relook(); })); body.appendChild(ge);
      const gh = group('Účes'); HAIR.forEach(h => gh.items.appendChild(itemBtn({ name: h.name, on: L.hair === h.id, onClick: () => { L.hair = h.id; relook(); } }))); body.appendChild(gh);
      const gc = group('Barva vlasů'); gc.appendChild(swatches(HAIRC, HAIRC[L.hairColor], c => { L.hairColor = HAIRC.indexOf(c); relook(); })); body.appendChild(gc);
      const gf = group('Vousy'); FACEHAIR.forEach(h => gf.items.appendChild(itemBtn({ name: h.name, on: L.face === h.id, onClick: () => { L.face = h.id; relook(); } }))); body.appendChild(gf);
      const gt = group('Tetování'); TATTOO.forEach(h => gt.items.appendChild(itemBtn({ name: h.name, on: L.tattoo === h.id, onClick: () => { L.tattoo = h.id; relook(); } }))); body.appendChild(gt);
    } else if (tab === 'Helmy') {
      const g = group('Helmy a pokrývky hlavy'); HELMETS.forEach(h => g.items.appendChild(itemBtn({ brand: h.brand, name: h.name, desc: { kokos: 'Skate „kokoska“', integral: 'Integrální, chrání bradu', mtb: 'Otevřená se štítkem', cap: 'Bez ochrany', capback: 'Bez ochrany', beanie: 'Bez ochrany', none: '' }[h.kind], on: L.helmet === h.id, onClick: () => { L.helmet = h.id; L.helmetColor = null; relook(); } }))); body.appendChild(g);
      const gc = group('Barva helmy'); gc.appendChild(swatches(PAINT, L.helmetColor, c => { L.helmetColor = c; relook(); })); body.appendChild(gc);
    } else if (tab === 'Oblečení') {
      const g = group('Mikiny, trička, bundy'); TOPS.forEach(t => g.items.appendChild(itemBtn({ brand: t.brand, name: t.name, on: L.top === t.id, onClick: () => { L.top = t.id; relook(); } }))); body.appendChild(g);
      const g2 = group('Kalhoty'); BOTTOMS.forEach(t => g2.items.appendChild(itemBtn({ brand: t.brand, name: t.name, on: L.bottom === t.id, onClick: () => { L.bottom = t.id; relook(); } }))); body.appendChild(g2);
    } else if (tab === 'Boty') {
      const g = group('Boty'); SHOES.forEach(t => g.items.appendChild(itemBtn({ brand: t.brand, name: t.name, on: L.shoes === t.id, onClick: () => { L.shoes = t.id; relook(); } }))); body.appendChild(g);
    } else {
      const g = group('Doplňky'); ACCS.forEach(t => g.items.appendChild(itemBtn({ name: t.name, on: L.acc === t.id, onClick: () => { L.acc = t.id; relook(); } }))); body.appendChild(g);
    }
  } else if (id === 'bar') {
    body.appendChild(el('div', 'note', `Promile: <b style="color:${P.drunk > 1 ? 'var(--bail)' : 'var(--chalk)'};font-size:18px">${P.drunk.toFixed(1)} ‰</b> — čím víc, tím víc se jízda kymácí, řízení zpožďuje a grind i manual se hůř drží. Nad 3,5 ‰ usneš.`));
    const g = group('Nápojový lístek');
    DRINKS.forEach(d => g.items.appendChild(itemBtn({ name: d.name, desc: d.desc + (d.d > 0 ? ` · +${d.d.toFixed(2)} ‰` : ' · střízliví'), price: d.d > 0 ? 'NAPÍT SE' : 'DÁT SI', onClick: () => { drink(d); renderShop(); } })));
    body.appendChild(g);
    const b = el('button', 'btn ghost', 'Vystřízlivět hned'); b.onclick = () => { P.drunk = 0; renderShop(); }; body.appendChild(b);
    body.appendChild(el('div', 'note', 'Ve hře bez následků. Ve skutečnosti je jízda pod vlivem na koloběžce trestná a končí na úrazovce.'));
  } else if (id === 'weapons') {
    const g = group('Výzbroj (klávesy 1–7, útok F)');
    WEAPONS.forEach((w, i) => g.items.appendChild(itemBtn({ brand: (i + 1) + '', name: w.name, desc: w.desc, on: PROFILE.weapon === w.id, onClick: () => { selectWeapon(w.id); renderShop(); } })));
    body.appendChild(g);
    body.appendChild(el('div', 'note', 'Chodci po zásahu upadnou, chvíli leží a pak utečou. Paintball barví oblečení, vodní pistole je jen naštve.'));
  }
}
function drink(d) {
  P.drunk = clamp(P.drunk + d.d, 0, 4);
  AUDIO.blip(d.d > 0 ? 300 : 700, .15, 'sine', .1, d.d > 0 ? -100 : 200);
  if (P.drunk >= 3.5) { blackout(); }
}
function blackout() {
  closeShop(); $('#fade').style.opacity = 1;
  setTimeout(() => { respawn({ x: W.spawn.x - 4, z: W.spawn.z + 8, yaw: Math.PI / 2 }); P.drunk = 1.2; $('#fade').style.opacity = 0; toast('Probudil ses na lavičce na náměstí…', 'info'); }, 1400);
}
function selectWeapon(id) { PROFILE.weapon = id; if (!PROFILE.weapons.includes(id)) PROFILE.weapons.push(id); setWeaponProp(); saveProfile(); $('#weaponVal').textContent = (WEAPONS.find(w => w.id === id) || {}).name; $('#crosshair').classList.toggle('hidden', !((WEAPONS.find(w => w.id === id) || {}).kind === 'gun') || UI.mode !== 'play'); }

/* ================= HUD ================= */
function setHud(on) {
  const tc = document.getElementById('touch'); if (tc) tc.classList.toggle('hidden', !(on && IS_TOUCH));
  for (const id of ['#hudTL', '#hudTR', '#hudBR', '#mini', '#helpHint']) $(id).classList.toggle('hidden', !on);
  const w = WEAPONS.find(w => w.id === PROFILE.weapon) || {};
  $('#crosshair').classList.toggle('hidden', !(on && w.kind === 'gun'));
}
let hudT = 0;
function updateHud(dt) {
  hudT -= dt;
  const sp = P.state === 'ground' ? Math.abs(P.V) : P.state === 'air' ? Math.hypot(P.vx, P.vz) : P.state === 'grind' ? P.grind.speed : 0;
  $('#speed').firstChild.nodeValue = Math.round(sp * 3.6);
  $('#hudBR').classList.toggle('turbo', !!P.turbo);
  // combo
  const cb = $('#combo');
  const live = [...P.combo];
  if (P.trick) live.push({ name: P.trick.name, pts: P.trick.pts, live: true });
  if (P.hold && P.hold.amt > .2) live.push({ name: P.hold.name, live: true });
  if (P.grind) live.push({ name: P.grind.name, live: true });
  if (P.manual && P.manual.t > .2) live.push({ name: 'Manual', live: true });
  if (live.length && UI.mode === 'play') {
    cb.classList.remove('hidden');
    $('#comboTricks').textContent = live.slice(-6).map(t => t.name).join(' + ');
    const [s, m] = comboValue();
    $('#comboScore').innerHTML = fmt(s) + ' <em>× ' + m + '</em>';
  } else cb.classList.add('hidden');
  // balance
  const bal = P.grind ? P.grind.bal : P.manual ? P.manual.bal : null;
  $('#balance').classList.toggle('hidden', bal === null || UI.mode !== 'play');
  if (bal !== null) $('#balanceNeedle').style.left = (50 + clamp(bal, -1, 1) * 48) + '%';
  if (hudT > 0) return; hudT = .15;
  $('#scoreVal').textContent = fmt(P.score);
  $('#bestVal').textContent = fmt(P.best);
  $('#loc').textContent = zoneName(P.x, P.z);
  $('#clockVal').textContent = clockStr(SKY.hour);
  $('#promileVal').textContent = P.drunk.toFixed(1) + ' ‰';
  $('#promile').classList.toggle('drunk', P.drunk > .8);
  // prompts
  let pr = '';
  if (UI.mode === 'play' && (P.state === 'ground')) {
    for (const p of W.pois) if (p.r && Math.hypot(P.x - p.x, P.z - p.z) < p.r) { pr = `<kbd>E</kbd>${p.prompt ? p.prompt : p.kind === 'lift' ? p.name : p.kind === 'park' ? 'Otevřít editor parku' : 'Vstoupit — ' + p.name}`; UI.nearPoi = p; break; }
  }
  if (!pr) UI.nearPoi = null;
  if (UI.waypoint && !pr) { const d = Math.hypot(UI.waypoint.x - P.x, UI.waypoint.z - P.z); if (d < 8) { UI.waypoint = null; toast('Cíl dosažen', 'info'); } }
  const pe = $('#prompt'); pe.innerHTML = pr; pe.classList.toggle('hidden', !pr);
}
function clockStr(h) { const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
function updateBubbles(dt) {
  const v = new THREE.Vector3(), w = innerWidth, h = innerHeight;
  for (const p of W.peds) {
    if (!p.bubble) continue;
    p.sayT -= dt; if (p.sayT <= 0) { p.bubble.remove(); p.bubble = null; continue; }
    v.set(p.x, p.ch.root.position.y + 2.1, p.z).project(CAMERA);
    const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    p.bubble.style.display = vis ? '' : 'none';
    if (vis) { p.bubble.style.left = ((v.x + 1) / 2 * w) + 'px'; p.bubble.style.top = ((1 - v.y) / 2 * h) + 'px'; }
  }
}

/* ================= MAP ================= */
const MAPC = { px: 1.6, canvas: null };
function buildMapCanvas() {
  const S = MAPC.px, size = Math.ceil((EDGE * 2) * S), c = makeCanvas(size, size), g = c.getContext('2d');
  const tx = x => (x + EDGE) * S;
  g.fillStyle = '#1b1f27'; g.fillRect(0, 0, size, size);
  // blocks
  for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) {
    const cx = blockCenter(i), cz = blockCenter(j), kind = SPECIAL[i + ',' + j] || 'city';
    g.fillStyle = kind === 'park' ? '#2f5a2a' : kind === 'lot' ? '#24402f' : (kind === 'skatepark' || kind === 'bowl' || kind === 'mega' || kind === 'plaza') ? '#4c4f55' : '#3a3e47';
    g.fillRect(tx(cx - BLOCK / 2), tx(cz - BLOCK / 2), BLOCK * S, BLOCK * S);
  }
  // road center lines
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.setLineDash([6, 6]);
  for (let k = 0; k <= NB; k++) { const v = tx(-HALF + k * CELL); g.beginPath(); g.moveTo(v, tx(-HALF)); g.lineTo(v, tx(HALF)); g.stroke(); g.beginPath(); g.moveTo(tx(-HALF), v); g.lineTo(tx(HALF), v); g.stroke(); }
  g.setLineDash([]);
  // buildings
  for (const b of W.boxes) { if (b.h > 500) continue; const hh = clamp(b.h / 70, 0, 1); g.fillStyle = `rgb(${88 + hh * 60},${92 + hh * 60},${104 + hh * 60})`; g.fillRect(tx(b.x0), tx(b.z0), (b.x1 - b.x0) * S, (b.z1 - b.z0) * S); }
  for (const [id, d] of Object.entries(DZONES)) for (const [i, j] of d.blocks) { g.fillStyle = d.color + '55'; g.fillRect(tx(blockCenter(i) - BLOCK / 2), tx(blockCenter(j) - BLOCK / 2), BLOCK * S, BLOCK * S); }
  for (const w of W.water) { g.fillStyle = '#2f6f8f'; g.beginPath(); g.arc(tx(w.x), tx(w.z), w.r * S, 0, TAU); g.fill(); }
  // ramps
  g.fillStyle = '#9aa0a8';
  for (const r of W.ramps) { if (!r.prof || r.type === 'bench') continue; g.save(); g.translate(tx(r.x), tx(r.z)); g.rotate(-r.dir); g.fillRect(-r.p.W / 2 * S, r.prof.u0 * S, r.p.W * S, (r.prof.u1 - r.prof.u0) * S); g.restore(); }
  MAPC.canvas = c;
}
const POI_COL = { shop: '#ffd23f', spot: '#3ee6ff', park: '#59e38f', lift: '#3ee6ff' };
function drawMinimap() {
  const c = $('#miniCanvas'), g = c.getContext('2d'), W2 = c.width, S = MAPC.px, zoom = 1.45;
  g.save(); g.fillStyle = '#12151b'; g.fillRect(0, 0, W2, W2);
  g.translate(W2 / 2, W2 / 2); g.rotate(CAM.yaw + Math.PI); g.scale(zoom, zoom);
  g.drawImage(MAPC.canvas, -(P.x + EDGE) * S, -(P.z + EDGE) * S);
  // peds/cars
  g.fillStyle = 'rgba(255,255,255,.55)';
  for (const p of W.peds) { const dx = (p.x - P.x) * S, dz = (p.z - P.z) * S; if (Math.abs(dx) < 140 && Math.abs(dz) < 140) g.fillRect(dx - 1.5, dz - 1.5, 3, 3); }
  g.fillStyle = '#ff6b6b';
  for (const cr of W.cars) { const dx = (cr.g.position.x - P.x) * S, dz = (cr.g.position.z - P.z) * S; if (Math.abs(dx) < 140 && Math.abs(dz) < 140) g.fillRect(dx - 3, dz - 3, 6, 6); }
  for (const p of W.pois) { const dx = (p.x - P.x) * S, dz = (p.z - P.z) * S; g.fillStyle = p.color || POI_COL[p.kind]; g.beginPath(); g.arc(dx, dz, 5 / zoom * 1.6, 0, TAU); g.fill(); }
  g.restore();
  // waypoint arrow
  if (UI.waypoint) {
    const dx = UI.waypoint.x - P.x, dz = UI.waypoint.z - P.z;
    const ang = Math.atan2(dx, dz) - CAM.yaw; // relative to camera forward
    const r = Math.min(W2 / 2 - 14, Math.hypot(dx, dz) * S * zoom);
    const sx = W2 / 2 - Math.sin(ang) * r, sy = W2 / 2 - Math.cos(ang) * r;
    g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(sx, sy, 9, 0, TAU); g.fill();
  }
  // player arrow (always up = camera forward)
  g.save(); g.translate(W2 / 2, W2 / 2); g.rotate(-(P.yaw - CAM.yaw) + 0);
  g.fillStyle = '#ff8a1f'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
  // north
  g.save(); g.translate(W2 / 2, W2 / 2); g.rotate(CAM.yaw + Math.PI); g.fillStyle = '#fff'; g.font = '700 22px Barlow Condensed, sans-serif'; g.textAlign = 'center'; g.fillText('S', 0, -W2 / 2 + 26); g.restore();
}
function openMap() {
  UI.mode = 'map'; $('#mapOv').classList.remove('hidden'); if (document.pointerLockElement) document.exitPointerLock();
  UI.map.cx = P.x; UI.map.cz = P.z; UI.map.zoom = 1.1; drawBigMap();
}
function closeMap() { $('#mapOv').classList.add('hidden'); UI.mode = 'play'; }
function mapView() {
  const c = $('#mapCanvas'), r = c.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  return { c, w: c.width, h: c.height, dpr, k: UI.map.zoom * Math.min(c.width, c.height) / (EDGE * 2) };
}
function mapToScreen(V, x, z) { return [V.w / 2 + (x - UI.map.cx) * V.k, V.h / 2 + (z - UI.map.cz) * V.k]; }
function drawBigMap() {
  if (UI.mode !== 'map') return;
  const V = mapView(), g = V.c.getContext('2d'), S = MAPC.px;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c0f14'; g.fillRect(0, 0, V.w, V.h);
  g.save(); g.translate(V.w / 2, V.h / 2); g.scale(V.k / S, V.k / S); g.translate(-(UI.map.cx + EDGE) * S, -(UI.map.cz + EDGE) * S);
  g.imageSmoothingEnabled = true; g.drawImage(MAPC.canvas, 0, 0); g.restore();
  // POIs
  g.font = `600 ${Math.round(15 * V.dpr)}px "Barlow Condensed", sans-serif`; g.textBaseline = 'middle';
  for (const p of W.pois) {
    const [sx, sy] = mapToScreen(V, p.x, p.z);
    g.fillStyle = p.color || POI_COL[p.kind]; g.beginPath(); g.arc(sx, sy, 7 * V.dpr, 0, TAU); g.fill();
    g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
    const label = (p.short || p.name).toUpperCase();
    g.lineWidth = 4 * V.dpr; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(label, sx + 11 * V.dpr, sy); g.fillStyle = '#f1eee6'; g.fillText(label, sx + 11 * V.dpr, sy);
  }
  // waypoint
  if (UI.waypoint) { const [sx, sy] = mapToScreen(V, UI.waypoint.x, UI.waypoint.z); g.strokeStyle = '#ff3b5c'; g.lineWidth = 3 * V.dpr; g.beginPath(); g.arc(sx, sy, 10 * V.dpr, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(sx, sy - 18 * V.dpr); g.lineTo(sx, sy + 18 * V.dpr); g.moveTo(sx - 18 * V.dpr, sy); g.lineTo(sx + 18 * V.dpr, sy); g.stroke(); }
  // player
  const [px, py] = mapToScreen(V, P.x, P.z);
  g.save(); g.translate(px, py); g.rotate(-P.yaw + Math.PI); g.scale(V.dpr, V.dpr);
  g.fillStyle = '#ff8a1f'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fill(); g.stroke(); g.restore();
}
function initMapInput() {
  const c = $('#mapCanvas'); let drag = null, moved = false;
  c.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, cx: UI.map.cx, cz: UI.map.cz }; moved = false; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!drag) return; const V = mapView(); const dx = (e.clientX - drag.x) * V.dpr / V.k, dz = (e.clientY - drag.y) * V.dpr / V.k; if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) moved = true; UI.map.cx = clamp(drag.cx - dx, -EDGE, EDGE); UI.map.cz = clamp(drag.cz - dz, -EDGE, EDGE); drawBigMap(); });
  c.addEventListener('pointerup', e => {
    const wasDrag = moved; drag = null; if (wasDrag) return;
    const V = mapView(), r = c.getBoundingClientRect();
    const sx = (e.clientX - r.left) * V.dpr, sy = (e.clientY - r.top) * V.dpr;
    const wx = UI.map.cx + (sx - V.w / 2) / V.k, wz = UI.map.cz + (sy - V.h / 2) / V.k;
    if (IS_TOUCH) { for (const p of W.pois) { const [px, py] = mapToScreen(V, p.x, p.z); if (Math.hypot(px - sx, py - sy) < 26 * V.dpr) { closeMap(); respawn({ x: p.x, z: p.kind === 'spot' ? p.z - 6 : p.z, yaw: p.face !== undefined ? p.face + Math.PI : 0 }); toast(p.short || p.name, 'info'); return; } } }
    UI.waypoint = { x: wx, z: wz }; drawBigMap();
  });
  c.addEventListener('dblclick', e => {
    const V = mapView(), r = c.getBoundingClientRect(); const sx = (e.clientX - r.left) * V.dpr, sy = (e.clientY - r.top) * V.dpr;
    let best = null, bd = 30 * V.dpr;
    for (const p of W.pois) { const [px, py] = mapToScreen(V, p.x, p.z); const d = Math.hypot(px - sx, py - sy); if (d < bd) { bd = d; best = p; } }
    if (best) { UI.waypoint = null; closeMap(); const [fx, fz] = best.kind === 'spot' ? [best.x, best.z - 6] : [best.x, best.z]; respawn({ x: fx, z: fz, yaw: best.face !== undefined ? best.face + Math.PI : 0 }); toast(best.short || best.name, 'info'); }
  });
  c.addEventListener('wheel', e => { e.preventDefault(); UI.map.zoom = clamp(UI.map.zoom * (e.deltaY > 0 ? .85 : 1.18), .6, 8); drawBigMap(); }, { passive: false });
  $('#mapClose').onclick = closeMap; $('#mapClear').onclick = () => { UI.waypoint = null; drawBigMap(); };
}

/* ================= PARK EDITOR ================= */
const ED = { type: 'kicker', dir: 0, ghost: null, cam: { x: 0, z: 0, zoom: 1 }, mouse: new THREE.Vector2(), hover: null, valid: false };
const ED_TYPES = ['kicker', 'kickerBig', 'quarter', 'quarterBig', 'bank', 'funbox', 'ledge', 'box', 'rail', 'bench', 'stairs'];
function openEditor() {
  UI.mode = 'editor'; P.state = 'frozen'; P.rig.root.visible = false;
  if (document.pointerLockElement) document.exitPointerLock();
  ED.cam.x = W.lot.cx; ED.cam.z = W.lot.cz; ED.cam.zoom = 1;
  setHud(false); $('#editorBar').classList.remove('hidden'); $('#prompt').classList.add('hidden');
  const box = $('#editorPieces'); box.innerHTML = '';
  ED_TYPES.forEach(t => { const b = el('button', 'tab' + (t === ED.type ? ' on' : ''), RT[t].label); b.onclick = () => { ED.type = t; [...box.children].forEach(c => c.classList.toggle('on', c === b)); makeGhost(); }; box.appendChild(b); });
  makeGhost();
}
function closeEditor() {
  UI.mode = 'play'; $('#editorBar').classList.add('hidden'); if (ED.ghost) { SCENE.remove(ED.ghost); ED.ghost = null; }
  P.rig.root.visible = true; respawn({ x: W.lot.cx, z: W.lot.cz - 29, yaw: 0 }); setHud(true); saveProfile();
}
function makeGhost() {
  if (ED.ghost) SCENE.remove(ED.ghost);
  const p = Object.assign({}, RT[ED.type]); const prof = makeProfile(ED.type, p);
  const g = new THREE.Group();
  const u0 = prof ? prof.u0 : -p.L / 2, u1 = prof ? prof.u1 : p.L / 2, Wd = Math.max(.25, p.W), H = prof ? Math.max(.2, prof.stairs ? p.H : Math.max(prof.f(u0), prof.f(u1), prof.f((u0 + u1) / 2))) : p.H;
  const box = new THREE.Mesh(new THREE.BoxGeometry(Wd, H, u1 - u0), new THREE.MeshBasicMaterial({ color: '#59e38f', transparent: true, opacity: .35, depthWrite: false }));
  box.position.set(0, H / 2, (u0 + u1) / 2); g.add(box);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: '#59e38f' })); edges.position.copy(box.position); g.add(edges);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(.4, 1, 3), new THREE.MeshBasicMaterial({ color: '#ff8a1f' })); arrow.rotation.x = Math.PI / 2; arrow.position.set(0, H + .3, u1 - .3); g.add(arrow);
  g.userData = { u0, u1, Wd };
  ED.ghost = g; SCENE.add(g);
}
function editorPlacePoint(e) {
  const r = RENDERER.domElement.getBoundingClientRect();
  ED.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(ED.mouse, CAMERA);
  const t = (CURB - ray.ray.origin.y) / ray.ray.direction.y; if (!(t > 0)) return null;
  const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t);
  return { x: Math.round(p.x * 2) / 2, z: Math.round(p.z * 2) / 2 };
}
function editorValid(x, z) {
  const g = ED.ghost.userData, L = W.lot; const R = Math.max(Math.abs(g.u0), Math.abs(g.u1), g.Wd / 2);
  const ex = Math.abs(Math.sin(ED.dir)) * Math.max(Math.abs(g.u0), Math.abs(g.u1)) + Math.abs(Math.cos(ED.dir)) * g.Wd / 2;
  const ez = Math.abs(Math.cos(ED.dir)) * Math.max(Math.abs(g.u0), Math.abs(g.u1)) + Math.abs(Math.sin(ED.dir)) * g.Wd / 2;
  return Math.abs(x - L.cx) + ex <= L.half + 1 && Math.abs(z - L.cz) + ez <= L.half + 1 && R < 30;
}
function editorMove(e) {
  if (UI.mode !== 'editor' || !ED.ghost) return;
  const p = editorPlacePoint(e); if (!p) return; ED.hover = p;
  ED.ghost.position.set(p.x, CURB, p.z); ED.ghost.rotation.y = ED.dir;
  ED.valid = editorValid(p.x, p.z);
  ED.ghost.children[0].material.color.set(ED.valid ? '#59e38f' : '#ff3b5c');
}
function editorClick(e) {
  if (UI.mode !== 'editor' || !ED.hover) return;
  if (e.button === 2) { // delete nearest user ramp
    let best = null, bd = 4;
    for (const r of W.ramps) if (r.user) { const d = Math.hypot(r.x - ED.hover.x, r.z - ED.hover.z); if (d < bd) { bd = d; best = r; } }
    if (best) { removeRamp(best); syncPark(); AUDIO.blip(300, .1, 'square', .05); }
    return;
  }
  if (!ED.valid) { AUDIO.blip(150, .1, 'square', .05); return; }
  addRamp(ED.type, ED.hover.x, ED.hover.z, ED.dir, { user: true, y0: CURB });
  syncPark(); AUDIO.blip(800, .08, 'triangle', .08);
}
function syncPark() { PROFILE.park = W.ramps.filter(r => r.user).map(r => ({ t: r.type, x: r.x - W.lot.cx, z: r.z - W.lot.cz, d: r.dir })); saveProfile(); }
function loadPark() {
  let list = PROFILE.park;
  if (!list) list = [{ t: 'quarter', x: 0, z: 18, d: 0 }, { t: 'quarter', x: 0, z: -14, d: Math.PI }, { t: 'kicker', x: -10, z: 2, d: 0 }, { t: 'rail', x: 10, z: 0, d: 0 }, { t: 'funbox', x: 0, z: 2, d: Math.PI / 2 }];
  for (const r of list) addRamp(r.t, W.lot.cx + r.x, W.lot.cz + r.z, r.d, { user: true, y0: CURB });
}
function editorUpdate(dt) {
  const s = 22 * dt * ED.cam.zoom;
  if (KEYS.KeyW || KEYS.ArrowUp) ED.cam.z -= s; if (KEYS.KeyS || KEYS.ArrowDown) ED.cam.z += s;
  if (KEYS.KeyA || KEYS.ArrowLeft) ED.cam.x -= s; if (KEYS.KeyD || KEYS.ArrowRight) ED.cam.x += s;
  ED.cam.x = clamp(ED.cam.x, W.lot.cx - 30, W.lot.cx + 30); ED.cam.z = clamp(ED.cam.z, W.lot.cz - 30, W.lot.cz + 30);
  CAMERA.position.set(ED.cam.x, 34 * ED.cam.zoom, ED.cam.z + 22 * ED.cam.zoom);
  CAMERA.lookAt(ED.cam.x, 0, ED.cam.z);
  CAMERA.fov = 55; CAMERA.updateProjectionMatrix();
}
