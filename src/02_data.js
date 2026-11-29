/* ================= DATA ================= */
/* type: stunt (kick), commuter (e), offroad (e).  top = m/s, acc = m/s², turn = rad/s, pop = jump m/s, trick = trick speed ×, w = weight kg */
const SCOOTERS = [
  { id: 'envy-prodigy', brand: 'Envy', name: 'Prodigy S9 Pro', type: 'stunt', top: 9.6, acc: 6.2, turn: 2.7, pop: 7.0, trick: 1.15, w: 3.4, deck: '#18181c', bars: '#c7ccd4', wheel: '#111' },
  { id: 'envy-one', brand: 'Envy', name: 'One S3', type: 'stunt', top: 9.0, acc: 5.8, turn: 2.6, pop: 6.6, trick: 1.0, w: 3.6, deck: '#2a64d6', bars: '#e9edf2', wheel: '#eee' },
  { id: 'apex-pro', brand: 'Apex', name: 'Pro Complete 5"', type: 'stunt', top: 9.8, acc: 6.0, turn: 2.8, pop: 7.2, trick: 1.2, w: 3.3, deck: '#d22a2a', bars: '#141414', wheel: '#d22a2a' },
  { id: 'district-titan', brand: 'District', name: 'Titan R Series', type: 'stunt', top: 9.4, acc: 6.1, turn: 2.6, pop: 7.1, trick: 1.1, w: 3.5, deck: '#121212', bars: '#121212', wheel: '#f2c200' },
  { id: 'tilt-theory', brand: 'Tilt', name: 'Theory Pro', type: 'stunt', top: 9.5, acc: 6.3, turn: 2.75, pop: 7.0, trick: 1.18, w: 3.3, deck: '#6c2bd9', bars: '#e5e5e5', wheel: '#6c2bd9' },
  { id: 'root-type-r', brand: 'Root Industries', name: 'Type R', type: 'stunt', top: 9.2, acc: 6.0, turn: 2.8, pop: 6.9, trick: 1.12, w: 3.2, deck: '#0f9f6e', bars: '#0d0d0d', wheel: '#0f9f6e' },
  { id: 'blunt-prodigy', brand: 'Blunt', name: 'Prodigy X', type: 'stunt', top: 9.3, acc: 5.9, turn: 2.7, pop: 6.8, trick: 1.08, w: 3.5, deck: '#f06a16', bars: '#111', wheel: '#111' },
  { id: 'lucky-crew', brand: 'Lucky', name: 'Crew Pro', type: 'stunt', top: 9.1, acc: 5.9, turn: 2.75, pop: 6.8, trick: 1.1, w: 3.4, deck: '#0a7bd4', bars: '#0a7bd4', wheel: '#fff' },
  { id: 'ethic-erawan', brand: 'Ethic DTC', name: 'Erawan V2', type: 'stunt', top: 9.7, acc: 6.2, turn: 2.7, pop: 7.3, trick: 1.22, w: 3.1, deck: '#c9a227', bars: '#1b1b1b', wheel: '#1b1b1b' },
  { id: 'grit-elite', brand: 'Grit', name: 'Elite 2025', type: 'stunt', top: 9.0, acc: 5.8, turn: 2.65, pop: 6.7, trick: 1.05, w: 3.6, deck: '#e8325c', bars: '#f3f3f3', wheel: '#e8325c' },
  { id: 'mgp-vx', brand: 'Madd Gear', name: 'MGP VX Extreme', type: 'stunt', top: 9.2, acc: 6.0, turn: 2.7, pop: 6.9, trick: 1.1, w: 3.5, deck: '#2f2f2f', bars: '#ff4e00', wheel: '#ff4e00' },
  { id: 'xiaomi-4pro', brand: 'Xiaomi', name: 'Electric Scooter 4 Pro', type: 'commuter', top: 12.5, acc: 3.6, turn: 2.2, pop: 5.0, trick: 0.8, w: 17, deck: '#2b2d31', bars: '#2b2d31', wheel: '#111' },
  { id: 'xiaomi-4ultra', brand: 'Xiaomi', name: '4 Ultra', type: 'commuter', top: 14, acc: 4.4, turn: 2.2, pop: 5.0, trick: 0.78, w: 26, deck: '#3a3c40', bars: '#3a3c40', wheel: '#111' },
  { id: 'segway-g2', brand: 'Segway-Ninebot', name: 'Max G2', type: 'commuter', top: 12.8, acc: 3.8, turn: 2.2, pop: 4.9, trick: 0.78, w: 24, deck: '#1d1f22', bars: '#1d1f22', wheel: '#111' },
  { id: 'kukirin-g2', brand: 'Kukirin', name: 'G2 Pro', type: 'commuter', top: 13.5, acc: 4.2, turn: 2.25, pop: 5.0, trick: 0.8, w: 21, deck: '#0e0f11', bars: '#0e0f11', wheel: '#111', accent: '#ff6a00' },
  { id: 'kukirin-g3', brand: 'Kukirin', name: 'G3 Pro', type: 'offroad', top: 16, acc: 5.2, turn: 2.1, pop: 5.0, trick: 0.75, w: 30, deck: '#111214', bars: '#111214', wheel: '#111', accent: '#ff6a00' },
  { id: 'kukirin-g4max', brand: 'Kukirin', name: 'G4 Max', type: 'offroad', top: 20, acc: 6.4, turn: 2.0, pop: 5.1, trick: 0.72, w: 38, deck: '#141518', bars: '#141518', wheel: '#111', accent: '#ff6a00' },
  { id: 'teverun-fighter', brand: 'Teverun', name: 'Fighter Supreme 7260R', type: 'offroad', top: 24, acc: 8.0, turn: 1.9, pop: 5.0, trick: 0.68, w: 46, deck: '#1a1a1a', bars: '#1a1a1a', wheel: '#111', accent: '#19c3ff' },
  { id: 'segway-gt2', brand: 'Segway', name: 'SuperScooter GT2', type: 'offroad', top: 19.5, acc: 6.8, turn: 2.0, pop: 5.0, trick: 0.7, w: 52, deck: '#202225', bars: '#202225', wheel: '#111', accent: '#e8e8e8' },
  { id: 'kaabo-mantis', brand: 'Kaabo', name: 'Mantis King GT', type: 'offroad', top: 19, acc: 6.3, turn: 2.05, pop: 5.1, trick: 0.73, w: 34, deck: '#151515', bars: '#151515', wheel: '#111', accent: '#f6c600' },
  { id: 'kaabo-wolf', brand: 'Kaabo', name: 'Wolf Warrior X Pro', type: 'offroad', top: 20, acc: 6.8, turn: 1.95, pop: 5.0, trick: 0.7, w: 41, deck: '#111', bars: '#111', wheel: '#111', accent: '#e21e26' },
  { id: 'dualtron-thunder', brand: 'Minimotors Dualtron', name: 'Thunder 3', type: 'offroad', top: 25, acc: 8.4, turn: 1.9, pop: 5.0, trick: 0.66, w: 47, deck: '#0d0d0d', bars: '#0d0d0d', wheel: '#111', accent: '#e8d36a' },
  { id: 'dualtron-victor', brand: 'Minimotors Dualtron', name: 'Victor Luxury+', type: 'offroad', top: 18.5, acc: 6.0, turn: 2.05, pop: 5.0, trick: 0.72, w: 31, deck: '#232323', bars: '#232323', wheel: '#111', accent: '#e8d36a' },
  { id: 'vsett-10', brand: 'Vsett', name: '10+ Super', type: 'offroad', top: 21, acc: 7.0, turn: 2.0, pop: 5.0, trick: 0.7, w: 38, deck: '#161616', bars: '#161616', wheel: '#111', accent: '#ff2a2a' },
  { id: 'inmotion-rs', brand: 'Inmotion', name: 'RS Lite', type: 'offroad', top: 22, acc: 7.6, turn: 1.95, pop: 5.0, trick: 0.68, w: 45, deck: '#202020', bars: '#202020', wheel: '#111', accent: '#3dd3ff' },
  { id: 'nami-burne', brand: 'NAMI', name: 'Burn-E 2 Max', type: 'offroad', top: 26, acc: 8.6, turn: 1.9, pop: 5.0, trick: 0.65, w: 47, deck: '#141414', bars: '#141414', wheel: '#111', accent: '#ff7b00' },
  { id: 'apollo-phantom', brand: 'Apollo', name: 'Phantom 2.0', type: 'offroad', top: 17.5, acc: 6.0, turn: 2.1, pop: 5.0, trick: 0.74, w: 33, deck: '#1c1c1c', bars: '#1c1c1c', wheel: '#111', accent: '#ff3d3d' },
];

/* fx: top, acc, turn, pop, trick, spin, land (hard-landing tolerance), grip, brake, stab (balance) */
const PARTS = {
  wheels: { label: 'Kola', only: 'stunt', list: [
    { id: 'stock', name: 'Sériová kola', fx: {} },
    { id: 'eagle110', brand: 'Eagle Supply', name: 'Hollowtech 110 mm', fx: { acc: .5, top: .4 } },
    { id: 'river115', brand: 'River Wheel Co.', name: 'Glide 115 mm', fx: { top: .8, land: 1 } },
    { id: 'envy120', brand: 'Envy', name: 'Hollow Core 120 mm', fx: { top: 1.1, turn: -.1 } },
    { id: 'tilt120', brand: 'Tilt', name: 'Durare Spoked 120 mm', fx: { pop: .3, top: .6 } },
    { id: 'lucky110', brand: 'Lucky', name: 'Toaster 110 mm', fx: { turn: .2, acc: .3 } },
    { id: 'apex110', brand: 'Apex', name: 'Hollow Core 110 mm', fx: { spin: .4 } },
  ] },
  tires: { label: 'Pneu', only: 'electric', list: [
    { id: 'stock', name: 'Sériové pneu', fx: {} },
    { id: 'cst10', brand: 'CST', name: '10" silniční', fx: { top: 1, turn: .05 } },
    { id: 'tubeless', brand: 'PMT', name: '10×3 Tubeless Slick', fx: { top: 1.6, turn: -.05 } },
    { id: 'offroad11', brand: 'Yuanxing', name: '11" Off-road vzorek', fx: { turn: .2, land: 2, top: -.5 } },
    { id: 'racing', brand: 'PMT', name: 'Racing Soft Compound', fx: { turn: .3, top: .6 } },
  ] },
  bars: { label: 'Řídítka', list: [
    { id: 'stock', name: 'Sériová řídítka', fx: {} },
    { id: 'ethicTi', brand: 'Ethic DTC', name: 'Dylan Titanium Bars', fx: { spin: .6, trick: .08 } },
    { id: 'tiltOS', brand: 'Tilt', name: 'Stage II Oversized', fx: { stab: .2 } },
    { id: 'apexInf', brand: 'Apex', name: 'Infinity Bars 600 mm', fx: { trick: .06, stab: .1 } },
    { id: 'rootAir', brand: 'Root Industries', name: 'Air Bars', fx: { spin: .4 } },
    { id: 'moto', brand: 'Renthal', name: 'Fatbar 800 mm (moto styl)', fx: { stab: .3, turn: -.1 } },
  ] },
  deck: { label: 'Deska', list: [
    { id: 'stock', name: 'Sériová deska', fx: {} },
    { id: 'envyDeck', brand: 'Envy', name: 'Prodigy Deck 21"', fx: { pop: .3, trick: .05 } },
    { id: 'tiltForm', brand: 'Tilt', name: 'Formula Deck', fx: { pop: .4 } },
    { id: 'distStreet', brand: 'District', name: 'Street Deck 6.5"', fx: { land: 1.5, stab: .15 } },
    { id: 'ethicVul', brand: 'Ethic DTC', name: 'Vulcain Deck', fx: { pop: .25, spin: .3 } },
    { id: 'carbon', brand: 'Custom', name: 'Karbonová deska', fx: { pop: .5, trick: .1, top: .3 } },
  ] },
  clamp: { label: 'Objímka', only: 'stunt', list: [
    { id: 'stock', name: 'Sériová objímka', fx: {} },
    { id: 'quad', brand: 'Apex', name: 'Quad Clamp', fx: { trick: .06 } },
    { id: 'scs', brand: 'Ethic DTC', name: 'SCS Clamp', fx: { trick: .1, stab: .1 } },
  ] },
  headset: { label: 'Hlavové složení', list: [
    { id: 'stock', name: 'Sériové', fx: {} },
    { id: 'abec9', brand: 'Root Industries', name: 'Air Headset ABEC-9', fx: { trick: .08, turn: .1 } },
    { id: 'luckyInt', brand: 'Lucky', name: 'Integrated Sealed', fx: { trick: .05 } },
  ] },
  grip: { label: 'Griptape', list: [
    { id: 'stock', name: 'Černý griptape', fx: {}, color: '#151515' },
    { id: 'jessup', brand: 'Jessup', name: 'Ultra Grip', fx: { stab: .15 }, color: '#0b0b0b' },
    { id: 'mobCamo', brand: 'Mob Grip', name: 'Camo', fx: { stab: .1 }, color: '#4a5a3a' },
    { id: 'clear', brand: 'Mob Grip', name: 'Clear (průhledný)', fx: { stab: .1 }, color: null },
    { id: 'galaxy', brand: 'Custom', name: 'Galaxy', fx: { stab: .1 }, color: '#2a1d5c' },
  ] },
  motor: { label: 'Motor', only: 'electric', list: [
    { id: 'stock', name: 'Sériový motor', fx: {} },
    { id: 'm1500', brand: 'QS Motor', name: 'Single 1500 W', fx: { acc: .8, top: .8 } },
    { id: 'm2000', brand: 'Kukirin', name: 'Dual 2×2000 W', fx: { acc: 1.6, top: 1.6 } },
    { id: 'm3300', brand: 'Teverun', name: 'Dual 2×3300 W Racing', fx: { acc: 2.6, top: 2.5 } },
    { id: 'm5400', brand: 'NAMI', name: 'Dual 2×5400 W Monster', fx: { acc: 3.8, top: 3.4, turn: -.1 } },
  ] },
  battery: { label: 'Baterie', only: 'electric', list: [
    { id: 'stock', name: 'Sériová baterie', fx: {} },
    { id: 'b52', brand: 'Samsung', name: '52 V 20 Ah', fx: { top: .7 } },
    { id: 'b60', brand: 'LG', name: '60 V 35 Ah', fx: { top: 1.5, acc: .3 } },
    { id: 'b72', brand: 'Samsung 50S', name: '72 V 40 Ah', fx: { top: 2.4, acc: .6 } },
    { id: 'b84', brand: 'Molicel P45B', name: '84 V 50 Ah', fx: { top: 3.4, acc: .9 } },
  ] },
  controller: { label: 'Řídící jednotka', only: 'electric', list: [
    { id: 'stock', name: 'Sériová', fx: {} },
    { id: 'sine30', brand: 'Minimotors', name: 'Sinusová 30 A', fx: { acc: .5 } },
    { id: 'race50', brand: 'Kelly', name: 'Racing 50 A', fx: { acc: 1.2 } },
    { id: 'nami70', brand: 'NAMI', name: 'Max 70 A', fx: { acc: 1.9, top: .5 } },
  ] },
  suspension: { label: 'Odpružení', only: 'electric', list: [
    { id: 'stock', name: 'Sériové pružiny', fx: {} },
    { id: 'nutt', brand: 'Nutt', name: 'Hydraulické tlumiče', fx: { land: 3, stab: .1 } },
    { id: 'swing', brand: 'Kaabo', name: 'Swing Arm C-Type', fx: { land: 4, turn: .1 } },
    { id: 'dnm', brand: 'DNM', name: 'Vzduchové tlumiče', fx: { land: 5, stab: .2, pop: .3 } },
  ] },
  brakes: { label: 'Brzdy', list: [
    { id: 'stock', name: 'Sériová brzda', fx: {} },
    { id: 'zoom', brand: 'Zoom', name: 'Xtech hydraulické', fx: { brake: 4 } },
    { id: 'logan', brand: 'Logan', name: 'Hydraulické 4-pístek', fx: { brake: 6 } },
  ] },
  lights: { label: 'Světla', list: [
    { id: 'none', name: 'Bez doplňků', fx: {} },
    { id: 'rgb', brand: 'Custom', name: 'RGB podsvícení (underglow)', fx: {} },
    { id: 'beam', brand: 'Custom', name: 'Světlomety 2×2000 lm', fx: {} },
    { id: 'both', brand: 'Custom', name: 'Podsvícení + světlomety', fx: {} },
  ] },
};
const PAINT = ['#111214', '#f2f2f2', '#d22a2a', '#ff6a00', '#f6c600', '#59e38f', '#0f9f6e', '#19c3ff', '#2a64d6', '#6c2bd9', '#e8325c', '#ff7ad9', '#8a6a3a', '#9aa1ab', '#c9a227', '#3a3d44'];
const DECALS = [
  { id: 'none', name: 'Bez polepu' }, { id: 'stripes', name: 'Závodní pruhy' }, { id: 'flames', name: 'Plameny' },
  { id: 'checker', name: 'Šachovnice' }, { id: 'camo', name: 'Maskáč' }, { id: 'pride', name: 'Duha (Pride)' },
  { id: 'trans', name: 'Trans vlajka' }, { id: 'skull', name: 'Lebky' }, { id: 'stars', name: 'Hvězdy' },
  { id: 'bolt', name: 'Blesky' }, { id: 'czech', name: 'Česká trikolóra' }, { id: 'text', name: 'Vlastní nápis' },
];

/* ---- character ---- */
const SKIN = ['#f6d8c3', '#efc3a0', '#e0a87e', '#c98b62', '#a86d45', '#8a5533', '#6b3f24', '#4a2a17'];
const HAIRC = ['#141010', '#3a2416', '#6b4423', '#b8864b', '#e6c27a', '#c3c3c3', '#efefef', '#b3261e', '#ff7ad9', '#3d7bff', '#59e38f', 'rainbow'];
const HAIR = [
  { id: 'short', name: 'Krátké' }, { id: 'buzz', name: 'Ježek' }, { id: 'long', name: 'Dlouhé' }, { id: 'bun', name: 'Drdol' },
  { id: 'mohawk', name: 'Číro' }, { id: 'afro', name: 'Afro' }, { id: 'bald', name: 'Pleš' }, { id: 'pony', name: 'Culík' },
];
const BODY = [
  { id: 'm', name: 'Muž' }, { id: 'f', name: 'Žena' }, { id: 'om', name: 'Důchodce' }, { id: 'of', name: 'Důchodkyně' },
];
const FACEHAIR = [{ id: 'none', name: 'Nic' }, { id: 'stubble', name: 'Strniště' }, { id: 'beard', name: 'Plnovous' }, { id: 'stache', name: 'Knír' }];
const TATTOO = [
  { id: 'none', name: 'Bez tetování' }, { id: 'sleeveL', name: 'Rukáv levý' }, { id: 'sleeves', name: 'Oba rukávy' },
  { id: 'full', name: 'Ruce + krk' }, { id: 'face', name: 'Obličej + ruce' }, { id: 'tribal', name: 'Tribal' },
];
const HELMETS = [
  { id: 'none', brand: '', name: 'Bez helmy', kind: 'none' },
  { id: 'protec', brand: 'Pro-Tec', name: 'Classic (kokoska)', kind: 'kokos', color: '#111' },
  { id: 'tse', brand: 'Triple Eight', name: 'Sweatsaver (kokoska)', kind: 'kokos', color: '#e8e8e8' },
  { id: 'tsgpass', brand: 'TSG', name: 'Pass (integrál)', kind: 'integral', color: '#1d1d1d' },
  { id: 'bellf9', brand: 'Bell', name: 'Full-9 (integrál)', kind: 'integral', color: '#d22a2a' },
  { id: 'foxpf', brand: 'Fox', name: 'Proframe (integrál, lehký)', kind: 'integral', color: '#f2f2f2' },
  { id: 'bmx', brand: 'Troy Lee Designs', name: 'A3 se štítkem', kind: 'mtb', color: '#2a64d6' },
  { id: 'cap', brand: 'New Era', name: 'Kšiltovka 9FORTY', kind: 'cap', color: '#111' },
  { id: 'capback', brand: 'Supreme', name: 'Kšiltovka dozadu', kind: 'capback', color: '#c8102e' },
  { id: 'beanie', brand: 'Carhartt WIP', name: 'Kulich Acrylic Watch', kind: 'beanie', color: '#d46a1a' },
];
/* print: drawn on chest; kind: tee/hoodie/jacket */
const TOPS = [
  { id: 'tee', brand: 'Basic', name: 'Bílé triko', kind: 'tee', color: '#ececec', print: null },
  { id: 'supbox', brand: 'Supreme', name: 'Box Logo Hoodie', kind: 'hoodie', color: '#1c1c1e', print: 'boxlogo' },
  { id: 'supred', brand: 'Supreme', name: 'Box Logo Tee', kind: 'tee', color: '#f2f2f2', print: 'boxlogo' },
  { id: 'nikett', brand: 'Nike', name: 'Tech Fleece Hoodie', kind: 'hoodie', color: '#4b4f55', print: 'swoosh' },
  { id: 'thrasher', brand: 'Thrasher', name: 'Flame Logo Tee', kind: 'tee', color: '#111', print: 'flame' },
  { id: 'palace', brand: 'Palace', name: 'Tri-Ferg Tee', kind: 'tee', color: '#2a64d6', print: 'tri' },
  { id: 'offwhite', brand: 'Off-White', name: 'Arrows Hoodie', kind: 'hoodie', color: '#efefef', print: 'arrows' },
  { id: 'stussy', brand: 'Stüssy', name: 'World Tour Tee', kind: 'tee', color: '#b7c9a8', print: 'script' },
  { id: 'carhartt', brand: 'Carhartt WIP', name: 'Detroit Jacket', kind: 'jacket', color: '#c48a3a', print: null },
  { id: 'tnf', brand: 'The North Face', name: 'Nuptse Puffer', kind: 'jacket', color: '#111', print: null },
  { id: 'pride', brand: 'Pride', name: 'Rainbow Tee', kind: 'tee', color: '#ffffff', print: 'rainbow' },
  { id: 'jersey', brand: 'Envy Team', name: 'Rider Jersey', kind: 'tee', color: '#ff6a00', print: 'number' },
  { id: 'leather', brand: 'Schott', name: 'Kožená bunda Perfecto', kind: 'jacket', color: '#1a1a1a', print: null },
  { id: 'cardigan', brand: 'Babička', name: 'Pletený svetr', kind: 'hoodie', color: '#7a6a8e', print: null },
];
const BOTTOMS = [
  { id: 'levis', brand: "Levi's", name: '501 Original', color: '#3c5a86' },
  { id: 'niketech', brand: 'Nike', name: 'Tech Fleece Joggers', color: '#3a3d42' },
  { id: 'dickies', brand: 'Dickies', name: '874 Work Pant', color: '#6b6b4e' },
  { id: 'cargo', brand: 'Carhartt WIP', name: 'Cargo Pant', color: '#2f3a2b' },
  { id: 'baggy', brand: 'Polar', name: '93! Baggy Denim', color: '#8fa7c4' },
  { id: 'black', brand: 'Basic', name: 'Černé džíny', color: '#151515' },
  { id: 'shorts', brand: 'Nike', name: 'Dri-FIT kraťasy', color: '#202020', shorts: true },
  { id: 'adidas', brand: 'Adidas', name: 'Firebird Track Pant', color: '#111', stripes: true },
];
const SHOES = [
  { id: 'af1', brand: 'Nike', name: 'Air Force 1 \'07', color: '#f4f4f4', sole: '#f4f4f4', accent: '#f4f4f4' },
  { id: 'dunk', brand: 'Nike', name: 'Dunk Low "Panda"', color: '#f4f4f4', sole: '#f4f4f4', accent: '#111' },
  { id: 'aj1', brand: 'Nike', name: 'Air Jordan 1 "Chicago"', color: '#f4f4f4', sole: '#f4f4f4', accent: '#c8102e' },
  { id: 'tn', brand: 'Nike', name: 'Air Max Plus TN', color: '#1a1a1a', sole: '#e8e8e8', accent: '#ff6a00' },
  { id: 'vans', brand: 'Vans', name: 'Old Skool', color: '#111', sole: '#f2f2f2', accent: '#f2f2f2' },
  { id: 'samba', brand: 'Adidas', name: 'Samba OG', color: '#f2f2f2', sole: '#7a5a3a', accent: '#111' },
  { id: 'chuck', brand: 'Converse', name: 'Chuck 70 Hi', color: '#151515', sole: '#efe8d8', accent: '#efe8d8' },
  { id: 'etnies', brand: 'Etnies', name: 'Marana', color: '#2a2a2a', sole: '#c4382a', accent: '#c4382a' },
  { id: 'crocs', brand: 'Crocs', name: 'Classic Clog', color: '#59e38f', sole: '#59e38f', accent: '#59e38f' },
  { id: 'sandals', brand: 'Děda', name: 'Sandály s ponožkami', color: '#8a6a3a', sole: '#3a2a1a', accent: '#f2f2f2' },
];
const ACCS = [
  { id: 'none', name: 'Nic' }, { id: 'chain', name: 'Zlatý řetěz' }, { id: 'shades', name: 'Sluneční brýle' },
  { id: 'glasses', name: 'Dioptrické brýle' }, { id: 'backpack', name: 'Batoh' }, { id: 'headphones', name: 'Sluchátka' },
];

const WEAPONS = [
  { id: 'fists', name: 'Superpěsti', kind: 'melee', range: 1.9, force: 3.5, desc: 'Nadlidská síla — lidi odletí.' },
  { id: 'bat', name: 'Baseballová pálka', kind: 'melee', range: 2.4, force: 4, desc: 'Louisville Slugger, dřevo.' },
  { id: 'hockey', name: 'Hokejka', kind: 'melee', range: 2.7, force: 1.6, desc: 'Bauer, karbon.' },
  { id: 'paint', name: 'Paintballová puška', kind: 'gun', range: 40, force: 1, desc: 'Tippmann, barevné kuličky.' },
  { id: 'water', name: 'Vodní pistole', kind: 'gun', range: 14, force: .4, desc: 'Super Soaker. Hlavně zchladí.' },
  { id: 'taser', name: 'Paralyzér', kind: 'taser', range: 7, force: 1.5, desc: 'Krátký dosah, dlouhý účinek.' },
  { id: 'pillow', name: 'Polštář', kind: 'melee', range: 2.0, force: .6, desc: 'Pro pacifisty.' },
  { id: 'fireball', name: 'Ohnivá koule', kind: 'gun', range: 60, force: 3, desc: 'Nadpřirozená schopnost. Zapálí cíl.' },
  { id: 'lightning', name: 'Blesk z ruky', kind: 'bolt', range: 40, force: 4.5, desc: 'Nadpřirozená schopnost. Okamžitý zásah.' },
  { id: 'confetti', name: 'Konfetomet', kind: 'gun', range: 30, force: 0, desc: 'Kdo dostane konfety, začne tancovat.' },
];
const DRINKS = [
  { id: 'plzen', name: 'Plzeň 12°', d: .35, desc: 'Půllitr ležáku.' },
  { id: 'kozel', name: 'Kozel Černý', d: .3, desc: 'Tmavý, sladší.' },
  { id: 'wine', name: 'Moravské víno', d: .45, desc: 'Deci a půl ryzlinku.' },
  { id: 'becher', name: 'Becherovka', d: .5, desc: 'Panák bylinného.' },
  { id: 'slivo', name: 'Slivovice', d: .65, desc: 'Domácí, 52 %.' },
  { id: 'vodka', name: 'Vodka', d: .6, desc: 'Panák, ledová.' },
  { id: 'absinth', name: 'Absint', d: 1.0, desc: 'Zelená víla. Opatrně.' },
  { id: 'kofola', name: 'Kofola', d: -.15, desc: 'Nealko, trochu pomůže.' },
  { id: 'coffee', name: 'Espresso', d: -.3, desc: 'Probudí.' },
  { id: 'water', name: 'Voda', d: -.2, desc: 'Nejlepší volba.' },
];

const DEFAULT_PROFILE = {
  look: { body: 'm', skin: 1, hair: 'short', hairColor: 1, face: 'stubble', tattoo: 'face', helmet: 'none', helmetColor: null, top: 'supbox', bottom: 'levis', shoes: 'dunk', acc: 'none' },
  scooter: 'envy-prodigy',
  setups: {},
  weapons: ['fists'], weapon: 'fists',
  best: 0, total: 0,
  park: null,
};
function defaultSetup(sc) {
  return { parts: {}, deck: sc.deck, bars: sc.bars, wheel: sc.wheel, grip: 'stock', decal: 'none', decalColor: '#ff6a00', text: 'KOLOBĚSI', glow: '#ff2bd6' };
}

/* ---- tricks ---- */
const TRICKS = {
  tailwhip: { name: 'Tailwhip', pts: 400, dur: .42 },
  doublewhip: { name: 'Double Whip', pts: 1000, dur: .7 },
  heelwhip: { name: 'Heel Whip', pts: 650, dur: .5 },
  fingerwhip: { name: 'Finger Whip', pts: 800, dur: .55 },
  barspin: { name: 'Barspin', pts: 350, dur: .38 },
  doublebar: { name: 'Double Barspin', pts: 850, dur: .65 },
  briflip: { name: 'Bri Flip', pts: 1200, dur: .7 },
  scootflip: { name: 'Scooter Flip', pts: 1000, dur: .62 },
  nohander: { name: 'No Hander', pts: 200, rate: 300, hold: true },
  superman: { name: 'Superman', pts: 450, rate: 450, hold: true },
  cancan: { name: 'Can-Can', pts: 300, rate: 300, hold: true },
  nothing: { name: 'Nothing', pts: 650, rate: 550, hold: true },
};
