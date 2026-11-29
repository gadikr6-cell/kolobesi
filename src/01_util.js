'use strict';
/* ================= UTIL ================= */
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RND = mulberry(20261128);
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const fmt = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
let MAXANI = 4;
const GAMEPAD = { state: {}, prev: {} };

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(w, h, draw, opt = {}) {
  const c = makeCanvas(w, h); const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (opt.srgb !== false) t.encoding = THREE.sRGBEncoding;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = MAXANI;
  return t;
}
function noise(g, w, h, n, a, b, alpha = 0.08) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(lerp(a, b, Math.random()));
    g.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    const s = 1 + Math.random() * 2.5;
    g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0'); return '#' + f(n >> 16 & 255) + f(n >> 8 & 255) + f(n & 255); }

const TEX = {};
function buildTextures() {
  TEX.asphalt = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3b3e44'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 26000, 20, 140, 0.16);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.07})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 70, 10 + Math.random() * 40, Math.random() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 4; i++) { const x = Math.random() * w, y = Math.random() * h, pw = 40 + Math.random() * 90, ph = 20 + Math.random() * 60; g.fillStyle = Math.random() < .5 ? 'rgba(15,15,18,.28)' : 'rgba(120,120,120,.12)'; g.fillRect(x, y, pw, ph); g.strokeStyle = 'rgba(10,10,10,.35)'; g.lineWidth = 2; g.strokeRect(x, y, pw, ph); }
    for (let i = 0; i < 6; i++) { const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 22, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(5,5,8,.4)'); gr.addColorStop(1, 'rgba(5,5,8,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    g.strokeStyle = 'rgba(15,15,15,.5)'; g.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (Math.random() - .5) * 40; y += (Math.random() - .5) * 40; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: true });
  TEX.sidewalk = canvasTex(512, 512, (g, w, h) => {
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 150 + Math.floor(Math.random() * 22); g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(i * s, j * s, s, s); }
    noise(g, w, h, 16000, 60, 200, 0.12);
    g.strokeStyle = 'rgba(60,58,55,.55)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, { repeat: true });
  TEX.concrete = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b8b4ab'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 30000, 80, 230, 0.1);
    for (let i = 0; i < 10; i++) { g.fillStyle = `rgba(90,85,80,${Math.random() * 0.06})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 30 + Math.random() * 90, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(70,68,64,.45)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
  }, { repeat: true });
  TEX.ramp = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c4ba'; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, 90, 230, 0.12);
  }, { repeat: true });
  TEX.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#6e5033' : '#86643f'; g.fillRect(0, i * 32, w, 31); }
    noise(g, w, h, 6000, 20, 120, 0.15);
  }, { repeat: true });
  TEX.grass = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#4c7a35'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40000; i++) { const v = Math.random(); g.fillStyle = `rgba(${40 + v * 60},${90 + v * 70},${25 + v * 30},.35)`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 3); }
  }, { repeat: true });
  TEX.cobble = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#4a4744'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 95 + Math.random() * 50; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; const ox = (y % 2) * 16; g.beginPath(); g.ellipse(x * 32 + 16 + ox - 16 * (y % 2 && x === 7 ? 0 : 0), y * 32 + 16, 14, 13, Math.random(), 0, TAU); g.fill(); }
    noise(g, w, h, 5000, 20, 160, .12);
  }, { repeat: true });
  TEX.cobbleN = normalTex(TEX.cobble, 3.5);
  TEX.asphaltN = normalTex(TEX.asphalt, 1.6);
  TEX.sidewalkN = normalTex(TEX.sidewalk, 2.4);
  TEX.concreteN = normalTex(TEX.concrete, 1.2);
  TEX.fabricN = canvasTex(256, 256, (g, w, h) => { const id = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = Math.sin(x * 1.6) * .5 + Math.sin(y * 1.6) * .5, r = (Math.random() - .5) * .35; id.data[i] = 128 + (Math.sin(x * 1.6) * .35 + r) * 90; id.data[i + 1] = 128 + (Math.sin(y * 1.6) * .35 + r) * 90; id.data[i + 2] = 230; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }, { repeat: true, srgb: false });
  TEX.skinN = canvasTex(256, 256, (g, w, h) => { g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = `rgba(${110 + v * 40},${110 + v * 40},255,.5)`; g.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4); } }, { repeat: true, srgb: false });
  TEX.hairN = canvasTex(64, 256, (g, w, h) => { for (let x = 0; x < w; x++) { const v = 128 + (Math.random() - .5) * 140; g.fillStyle = `rgb(${v},128,235)`; g.fillRect(x, 0, 1, h); } }, { repeat: true, srgb: false });
  TEX.facades = {};
  ['panel', 'brick', 'glass', 'old', 'dark'].forEach(st => { TEX.facades[st] = facadeTextures(st); });
}

/* A facade tile = 4 bays (3 m) × 4 floors (3.2 m) = 12 m × 12.8 m */
function facadeTextures(style) {
  const W = 512, H = 512, bw = W / 4, fh = H / 4;
  const lit = [];
  for (let i = 0; i < 16; i++) lit.push(Math.random() < 0.38);
  const cfg = {
    panel: { wall: '#d8d4cb', band: '#b9b3a8', win: '#2b3441', frame: '#efece6', ww: .58, wh: .48 },
    brick: { wall: '#9a4b36', band: '#7d3b2a', win: '#22303d', frame: '#e8e2d8', ww: .42, wh: .58 },
    glass: { wall: '#4a6072', band: '#2f3d49', win: '#6f8ea6', frame: '#1d252d', ww: .92, wh: .78 },
    old: { wall: '#e3c99a', band: '#cdb07c', win: '#273340', frame: '#f6efe2', ww: .4, wh: .6 },
    dark: { wall: '#3a3d44', band: '#2c2e33', win: '#151a22', frame: '#55595f', ww: .7, wh: .6 },
  }[style];
  const map = canvasTex(W, H, g => {
    g.fillStyle = cfg.wall; g.fillRect(0, 0, W, H);
    if (style === 'brick') { g.fillStyle = 'rgba(40,10,5,.25)'; for (let y = 0; y < H; y += 8) { g.fillRect(0, y, W, 1.5); for (let x = (y / 8 % 2) * 10; x < W; x += 20) g.fillRect(x, y, 1.5, 8); } }
    noise(g, W, H, 9000, 40, 220, 0.07);
    for (let f = 0; f < 4; f++) {
      g.fillStyle = cfg.band; g.fillRect(0, f * fh + fh - 10, W, 10);
      for (let b = 0; b < 4; b++) {
        const x = b * bw + bw * (1 - cfg.ww) / 2, y = f * fh + fh * (1 - cfg.wh) / 2 - 6, w = bw * cfg.ww, h = fh * cfg.wh;
        g.fillStyle = cfg.frame; g.fillRect(x - 4, y - 4, w + 8, h + 8);
        const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, shade(cfg.win, 1.5)); gr.addColorStop(1, cfg.win);
        g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.fillStyle = cfg.frame; g.fillRect(x + w / 2 - 2, y, 4, h);
        if (style === 'old') { g.fillStyle = cfg.band; g.fillRect(x - 8, y - 16, w + 16, 8); }
        if (style === 'glass') { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, w * .3, h); }
        if (style !== 'glass') { const sy = y + h + 4, gr = g.createLinearGradient(0, sy, 0, sy + fh * .55); gr.addColorStop(0, 'rgba(40,30,20,.22)'); gr.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = gr; g.fillRect(x + Math.random() * w * .4, sy, w * (.25 + Math.random() * .3), fh * .55); }
      }
    }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(30,25,20,${Math.random() * .08})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, 10 + Math.random() * 60, 5 + Math.random() * 30, 0, 0, TAU); g.fill(); }
  }, { repeat: true });
  const emi = canvasTex(W, H, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
      if (!lit[f * 4 + b]) continue;
      const x = b * bw + bw * (1 - cfg.ww) / 2, y = f * fh + fh * (1 - cfg.wh) / 2 - 6, w = bw * cfg.ww, h = fh * cfg.wh;
      const warm = Math.random() < 0.7;
      g.fillStyle = warm ? `rgb(255,${190 + Math.random() * 40 | 0},${110 + Math.random() * 50 | 0})` : 'rgb(170,200,255)';
      g.fillRect(x, y, w, h);
    }
  }, { repeat: true });
  return { map, emi, nrm: normalTex(map, 2.2) };
}
/* normal map from a texture's brightness (height) */
function normalTex(tex, strength = 2) {
  const src = tex.image, w = src.width, h = src.height;
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data, out = g.createImageData(w, h), o = out.data;
  const L = (x, y) => { x = (x + w) % w; y = (y + h) % h; const i = (y * w + x) * 4; return (sd[i] * .3 + sd[i + 1] * .59 + sd[i + 2] * .11) / 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (L(x + 1, y) - L(x - 1, y)) * strength, dy = (L(x, y + 1) - L(x, y - 1)) * strength;
    const n = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
    o[i] = (-dx * n * .5 + .5) * 255; o[i + 1] = (dy * n * .5 + .5) * 255; o[i + 2] = n * 255; o[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; return t;
}

/* text/sign texture */
function signTex(text, bg, fg, w = 1024, h = 256, font = 'Anton') {
  return canvasTex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = h * 0.62; g.font = `${size}px ${font}, Impact, sans-serif`;
    while (g.measureText(text).width > w * 0.9 && size > 10) { size -= 4; g.font = `${size}px ${font}, Impact, sans-serif`; }
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

/* ================= AUDIO ================= */
const AUDIO = {
  ctx: null, master: null, vol: 0.6,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C();
      this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      setTimeout(() => { if (typeof onAudioReady === 'function') onAudioReady(); }, 0);
      // rolling
      const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      this.rollF = this.ctx.createBiquadFilter(); this.rollF.type = 'lowpass'; this.rollF.frequency.value = 400;
      this.rollG = this.ctx.createGain(); this.rollG.gain.value = 0;
      src.connect(this.rollF); this.rollF.connect(this.rollG); this.rollG.connect(this.master); src.start();
      // grind
      const src2 = this.ctx.createBufferSource(); src2.buffer = buf; src2.loop = true;
      this.grF = this.ctx.createBiquadFilter(); this.grF.type = 'bandpass'; this.grF.frequency.value = 2600; this.grF.Q.value = 3;
      this.grG = this.ctx.createGain(); this.grG.gain.value = 0;
      src2.connect(this.grF); this.grF.connect(this.grG); this.grG.connect(this.master); src2.start();
      // motor
      this.mot = this.ctx.createOscillator(); this.mot.type = 'sawtooth'; this.mot.frequency.value = 80;
      this.mot2 = this.ctx.createOscillator(); this.mot2.type = 'square'; this.mot2.frequency.value = 120;
      const mf = this.ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 900;
      this.motG = this.ctx.createGain(); this.motG.gain.value = 0;
      this.mot.connect(mf); this.mot2.connect(mf); mf.connect(this.motG); this.motG.connect(this.master); this.mot.start(); this.mot2.start();
      // wind
      const src3 = this.ctx.createBufferSource(); src3.buffer = buf; src3.loop = true;
      this.wF = this.ctx.createBiquadFilter(); this.wF.type = 'bandpass'; this.wF.frequency.value = 500; this.wF.Q.value = .5;
      this.wG = this.ctx.createGain(); this.wG.gain.value = 0;
      src3.connect(this.wF); this.wF.connect(this.wG); this.wG.connect(this.master); src3.start();
    } catch (e) { this.ctx = null; }
  },
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
  update(st) {
    if (!this.ctx) return; const t = this.ctx.currentTime, k = 0.08;
    const sp = Math.abs(st.speed);
    this.rollG.gain.setTargetAtTime(st.ground ? Math.min(0.32, sp * 0.025) : 0, t, k);
    this.rollF.frequency.setTargetAtTime(250 + sp * 70, t, k);
    this.grG.gain.setTargetAtTime(st.grind ? 0.22 : 0, t, 0.03);
    this.motG.gain.setTargetAtTime(st.electric && st.ground ? Math.min(0.05, 0.012 + st.throttle * 0.04) : 0, t, k);
    this.mot.frequency.setTargetAtTime(60 + sp * 22, t, k); this.mot2.frequency.setTargetAtTime(90 + sp * 33, t, k);
    this.wG.gain.setTargetAtTime(Math.min(0.12, sp * 0.004 + (st.air ? 0.04 : 0)), t, k);
  },
  blip(freq = 600, dur = 0.12, type = 'sine', vol = 0.2, slide = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  thud(vol = 0.5) {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.3);
    this.blip(90, 0.18, 'sine', vol * 0.6, -40);
  },
  whoosh() {
    if (!this.ctx) return; const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.25);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + 0.35);
  },
  bell() { this.blip(1568, .5, 'triangle', .12); setTimeout(() => this.blip(1568, .5, 'triangle', .12), 180); },
  rainOn(v) { if (!this.ctx) return; if (!this.rainG) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900; this.rainG = this.ctx.createGain(); this.rainG.gain.value = 0; s.connect(f); f.connect(this.rainG); this.rainG.connect(this.master); s.start(); } this.rainG.gain.setTargetAtTime(v ? .09 : 0, this.ctx.currentTime, .8); },
  ding(n = 1) { for (let i = 0; i < Math.min(n, 4); i++) setTimeout(() => this.blip(880 + i * 220, 0.18, 'triangle', 0.14), i * 70); },
  horn() { this.blip(330, 0.35, 'square', 0.08); this.blip(415, 0.35, 'square', 0.06); },
  hit() { this.thud(0.6); this.blip(180, 0.1, 'square', 0.1, -100); },
  zap() { this.blip(1400, 0.25, 'sawtooth', 0.08, -1200); this.blip(2000, 0.2, 'square', 0.05, -1500); },
  pew() { this.blip(700, 0.12, 'square', 0.08, -500); },
};
