/* ================= CZECH VOICES (Web Speech) ================= */
const SPEECH = {
  on: true, voices: [], ready: false, busy: false,
  init() {
    if (!window.speechSynthesis) return;
    const load = () => { const all = speechSynthesis.getVoices(); this.all = all; this.voices = all.filter(v => /^cs/i.test(v.lang)); this.en = all.filter(v => /^en[-_]US/i.test(v.lang)).concat(all.filter(v => /^en/i.test(v.lang) && !/^en[-_]US/i.test(v.lang))); this.ready = true; };
    load(); speechSynthesis.onvoiceschanged = load;
  },
  pickVoice(gender, lang) {
    if (lang && /^en/.test(lang)) { const L = this.en || []; if (!L.length) return null; const male = L.filter(v => /david|guy|aaron|fred|alex|daniel|male|christopher|eric|roger|tom/i.test(v.name)); return (gender === 'm' && male.length ? male : L)[0]; }
    if (!this.voices.length) return null;
    const fem = /vlasta|zuzana|iveta|female|žena|eliska|eliška/i, male = /jakub|antonin|antonín|male|muž/i;
    const want = this.voices.filter(v => gender === 'f' ? fem.test(v.name) : male.test(v.name));
    return (want.length ? want : this.voices)[0];
  },
  say(text, opt = {}) {
    if (!this.on || !window.speechSynthesis || !text) return false;
    if (opt.priority) speechSynthesis.cancel(); else if (speechSynthesis.speaking) return false;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = opt.lang || 'cs-CZ'; const v = this.pickVoice(opt.gender, opt.lang); if (v) u.voice = v;
      u.rate = opt.rate || 1.05; u.pitch = opt.pitch || 1; u.volume = opt.volume !== undefined ? opt.volume : .9;
      u.onstart = () => { this.busy = true; opt.onstart && opt.onstart(); };
      u.onend = u.onerror = () => { this.busy = false; opt.onend && opt.onend(); };
      speechSynthesis.speak(u); return true;
    } catch (e) { return false; }
  },
};

/* ================= RADIO — procedurally composed stations ================= */
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10] };
const BANDS = ['MC Rampa', 'Beton Boys', 'Lavička Crew', 'DJ Kolobrzeg', 'Zlatý Grind', 'Pražský Bass', 'Holky z Karlína', 'Sídliště 3000', 'Tramvaj 22', 'Kokoska', 'Noční Žižkov', 'Vltava Soundsystem'];
const SONGS = ['Beton v krvi', 'Večerka', 'Poslední tramvaj', 'Tailwhip na Letné', 'Sto kilometrů', 'Kofola a déšť', 'Rampa', 'Grind do rána', 'Panelák', 'Svítí lampy', 'Nedělní jam', 'Kolo kolo mlýnský', 'Smíchov blues', 'Mokrý asfalt'];
const STATIONS = [
  { id: 'trap', name: 'Trap City 808', fq: '106.1 FM', genre: 'trap', bpm: [138, 146], scale: 'minor', color: '#c77dff', dj: 'm', lang: 'en', tag: 'the hardest trap in Prague' },
  { id: 'gfunk', name: 'West Coast Radio', fq: '102.7 FM', genre: 'gfunk', bpm: [88, 96], scale: 'dorian', color: '#ffd23f', dj: 'm', lang: 'en', tag: 'that smooth West Coast funk' },
  { id: 'boombap', name: 'NYC Boom Bap', fq: '97.3 FM', genre: 'boombap', bpm: [86, 92], scale: 'minor', color: '#3ee6ff', dj: 'm', lang: 'en', tag: 'real hip hop from the streets' },
  { id: 'beton', name: 'Rádio Beton', fq: '98.4 FM', genre: 'hiphop', bpm: [86, 94], scale: 'minor', color: '#ff8a1f', dj: 'm', tag: 'nejlepší beaty pro tvoji koloběžku' },
  { id: 'rock', name: 'Rampa Rock', fq: '101.9 FM', genre: 'rock', bpm: [160, 178], scale: 'minor', color: '#ff3b5c', dj: 'm', tag: 'kytary, co vydrží každý pád' },
  { id: 'lofi', name: 'Noční Praha', fq: '89.1 FM', genre: 'lofi', bpm: [72, 80], scale: 'dorian', color: '#9b8cff', dj: 'f', tag: 'pohoda na noční jízdu městem' },
  { id: 'dnb', name: 'Koloběh DnB', fq: '104.6 FM', genre: 'dnb', bpm: [172, 176], scale: 'minor', color: '#3ee6ff', dj: 'm', tag: 'sto sedmdesát čtyři úderů za minutu' },
  { id: 'techno', name: 'Techno Holešovice', fq: '93.7 FM', genre: 'techno', bpm: [126, 132], scale: 'minor', color: '#59e38f', dj: 'f', tag: 'jedeme až do rána' },
];
const RADIO = {
  ctx: null, bus: null, rev: null, idx: -1, playing: false, step: 0, next: 0, song: null, timer: null, vol: .5, duck: 1, talk: false,
  init(ctx, dest) {
    if (this.ctx) return; this.ctx = ctx;
    this.bus = ctx.createGain(); this.bus.gain.value = this.vol;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    this.bus.connect(comp); comp.connect(dest);
    // reverb
    const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.rev = ctx.createConvolver(); this.rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = .35; this.rev.connect(rg); rg.connect(this.bus);
    this.noise = AUDIO.noiseBuf;
    this.dist = ctx.createWaveShaper(); const k = 60, cv = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cv[i] = (1 + k) * x / (1 + k * Math.abs(x)); } this.dist.curve = cv;
    const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 3200; this.dist.connect(df); const dg = ctx.createGain(); dg.gain.value = .22; df.connect(dg); dg.connect(this.bus); dg.connect(this.rev);
    this.timer = setInterval(() => this.tick(), 25);
  },
  setVol(v) { this.vol = v; if (this.bus) this.bus.gain.setTargetAtTime(v * this.duck, this.ctx.currentTime, .1); },
  setDuck(d) { this.duck = d; this.setVol(this.vol); },
  tune(i, silent) {
    if (!this.ctx) return;
    this.idx = i; this.playing = i >= 0;
    if (!this.playing) { showRadio('Rádio vypnuto', ''); return; }
    this.newSong(); this.next = this.ctx.currentTime + .1; this.step = 0;
    const st = STATIONS[i];
    if (!silent) { showRadio(st.name + ' · ' + st.fq, this.song.artist + ' — ' + this.song.title, st.color); }
    if (!silent && Math.random() < .6) setTimeout(() => this.djTalk(), 1200);
  },
  nextStation() { this.tune(this.idx + 1 >= STATIONS.length ? -1 : this.idx + 1); },
  newSong() {
    const st = STATIONS[this.idx], r = Math.random;
    const bpm = st.bpm[0] + r() * (st.bpm[1] - st.bpm[0]);
    const root = 33 + Math.floor(r() * 10); // bass root around A1..F#2
    const progs = st.genre === 'rock' ? [[0, 5, 3, 4], [0, 3, 4, 3], [0, 6, 5, 4]] : st.genre === 'lofi' ? [[1, 4, 0, 5], [0, 3, 1, 4], [5, 4, 2, 1]] : [[0, 5, 3, 6], [0, 3, 4, 0], [0, 6, 5, 6], [0, 2, 5, 4]];
    this.song = { bpm, root, scale: SCALES[st.scale], prog: pick(progs), bars: 40 + Math.floor(r() * 4) * 8, artist: pick(BANDS), title: pick(SONGS), seed: Math.floor(r() * 1e6), lead: Array.from({ length: 16 }, () => r() < .55 ? Math.floor(r() * 7) : -1), fill: r() };
  },
  deg(d, oct = 0) { const s = this.song.scale; const o = Math.floor(d / 7); return this.song.root + s[((d % 7) + 7) % 7] + 12 * (o + oct); },
  tick() {
    if (!this.playing || !this.ctx || this.ctx.state !== 'running') return;
    const sd = 60 / this.song.bpm / 4;
    while (this.next < this.ctx.currentTime + .15) {
      let t = this.next;
      const g = STATIONS[this.idx].genre;
      if ((g === 'hiphop' || g === 'lofi' || g === 'gfunk' || g === 'boombap') && this.step % 2 === 1) t += sd * .28; // swing
      this.play(this.step, t, sd, g);
      this.next += sd; this.step++;
      if (this.step >= this.song.bars * 16) { this.step = 0; this.newSong(); const st = STATIONS[this.idx]; showRadio(st.name + ' · ' + st.fq, this.song.artist + ' — ' + this.song.title, st.color); if (Math.random() < .5) this.djTalk(); }
    }
  },
  play(step, t, sd, g) {
    const bar = Math.floor(step / 16), s = step % 16, S = this.song;
    const sec = bar < 4 ? 'intro' : bar >= S.bars - 4 ? 'outro' : (Math.floor((bar - 4) / 8) % 2 ? 'chorus' : 'verse');
    const chordDeg = S.prog[Math.floor(bar / (g === 'rock' || g === 'dnb' ? 1 : 2)) % 4];
    const full = sec !== 'intro' && sec !== 'outro';
    if ((g === 'trap' || g === 'gfunk' || g === 'boombap') && s === 0 && bar % 4 === 0 && full && bar > 4) this.rap();
    if (g === 'trap') {
      if (s === 0 || s === 11 || (s === 7 && bar % 2) || (s === 14 && bar % 4 === 3)) { this.kick(t, 1); this.b808(t, NOTE(this.deg(chordDeg, 0)) * (s === 11 ? 1.5 : 1), sd * (s === 0 ? 7 : 4), s === 14 ? NOTE(this.deg(chordDeg + 4, 0)) : 0); }
      if (s === 8) { this.clap(t, .55); this.snare(t, .35); }
      const roll = bar % 2 === 1 && s >= 12;
      if (roll) { const n = s >= 14 ? 4 : 3; for (let k = 0; k < n; k++) this.hat(t + k * sd / n, .06); }
      else if (s % 2 === 0 || (full && Math.random() < .3)) this.hat(t, s % 4 === 0 ? .09 : .06);
      if (s === 0 && bar % 2 === 0) this.chord(t, chordDeg, sd * 30, 'pad', .03);
      if (full && sec === 'chorus' && s % 2 === 0 && S.lead[s] >= 0) this.bell(t, NOTE(this.deg(chordDeg + [0, 2, 4, 7, 4, 2][S.lead[s] % 6], 5)), sd * 2.5);
      if (sec === 'verse' && s % 4 === 2 && S.lead[s] >= 0) this.bell(t, NOTE(this.deg(chordDeg + S.lead[s], 4)), sd * 3);
      if (sec === 'chorus' && s === 0 && bar % 2 === 0 && Math.random() < .5) this.adlib();
    } else if (g === 'gfunk') {
      if ([0, 7, 10].includes(s)) this.kick(t, .95);
      if (s === 4 || s === 12) { this.snare(t, .5); this.clap(t, .3); }
      if (s % 2 === 0) this.hat(t, s % 4 === 2 ? .1 : .06, s === 14);
      const bn = [0, 0, 7, 0, 5, 0, 7, 12][Math.floor(s / 2)];
      if (s % 2 === 0 && [0, 3, 6, 7].includes(Math.floor(s / 2))) this.glideBass(t, NOTE(this.deg(chordDeg) + bn), sd * 2);
      if (s === 0 && bar % 2 === 0) this.chord(t, chordDeg, sd * 30, 'ep', .06, true);
      if (full && sec === 'chorus' && s % 4 === 0 && S.lead[s] >= 0) this.whine(t, NOTE(this.deg(chordDeg + S.lead[s], 5)), sd * 4);
    } else if (g === 'boombap') {
      if ([0, 7, 10].includes(s) || (s === 3 && bar % 2)) this.kick(t, .9);
      if (s === 4 || s === 12) this.snare(t, .6);
      if (s % 2 === 0) this.hat(t, s % 4 === 2 ? .09 : .05);
      if (full && [2, 6, 11].includes(s)) this.chord(t, chordDeg, sd * 1.2, 'ep', .07, true);
      if (s % 4 === 0) this.bass(t, NOTE(this.deg(chordDeg + [0, 2, 4, 2][s / 4])), sd * 3, 'triangle', .45);
      if (Math.random() < .2) this.crackle(t);
      if (s === 14 && bar % 4 === 3) this.scratch(t, sd * 2);
    } else if (g === 'hiphop') {
      if ([0, 7, 10].includes(s) || (s === 3 && bar % 2)) this.kick(t, .9);
      if (s === 4 || s === 12) this.snare(t, .5);
      if (s % 2 === 0 || (full && s % 4 === 3)) this.hat(t, s % 4 === 2 ? .12 : .07);
      if (full && [0, 7, 10].includes(s)) this.bass(t, NOTE(this.deg(chordDeg)), sd * 2.5, 'sine', .5);
      if (s === 0 && bar % 2 === 0) this.chord(t, chordDeg, sd * 14, 'ep', .07);
      if (sec === 'chorus' && S.lead[s] >= 0 && s % 2 === 0) this.lead(t, NOTE(this.deg(chordDeg + S.lead[s], 4)), sd * 1.6, 'triangle', .05);
    } else if (g === 'lofi') {
      if ([0, 7, 9].includes(s)) this.kick(t, .6);
      if (s === 4 || s === 12) this.snare(t, .25, true);
      if (s % 2 === 0) this.hat(t, .05);
      if (s === 0 && bar % 2 === 0) { this.chord(t, chordDeg, sd * 30, 'ep', .085, true); this.bass(t, NOTE(this.deg(chordDeg)), sd * 6, 'sine', .4); }
      if (s === 8 && bar % 2 === 1) this.bass(t, NOTE(this.deg(chordDeg + 4)), sd * 4, 'sine', .3);
      if (full && S.lead[s] >= 0 && s % 4 === 0) this.lead(t, NOTE(this.deg(chordDeg + S.lead[s], 4)), sd * 3, 'sine', .05);
      if (Math.random() < .25) this.crackle(t);
    } else if (g === 'rock') {
      if (s % 8 === 0 || (full && s === 10)) this.kick(t, .9);
      if (s === 4 || s === 12) this.snare(t, .65);
      if (s % 2 === 0) this.hat(t, full ? .09 : .05, sec === 'chorus');
      if (s % 2 === 0) { this.guitar(t, chordDeg, sd * 1.8, full ? .5 : .3); this.bass(t, NOTE(this.deg(chordDeg)), sd * 1.8, 'sawtooth', .28); }
      if (sec === 'chorus' && S.lead[s] >= 0 && s % 4 === 0) this.lead(t, NOTE(this.deg(chordDeg + S.lead[s], 3)), sd * 3.5, 'square', .035);
      if (s === 15 && bar % 8 === 7) this.snare(t, .5);
    } else if (g === 'dnb') {
      if (s === 0 || s === 10) this.kick(t, 1);
      if (s === 4 || s === 12 || (full && s === 7 && bar % 2)) this.snare(t, s === 7 ? .25 : .6);
      if (s % 2 === 0 || full) this.hat(t, s % 2 ? .035 : .07);
      if (s === 0) this.reese(t, NOTE(this.deg(chordDeg)), sd * 14, full ? .32 : .18);
      if (s === 0 && bar % 4 === 0) this.chord(t, chordDeg, sd * 60, 'pad', .045);
    } else if (g === 'techno') {
      if (s % 4 === 0 && sec !== 'intro' || (sec === 'intro' && s % 4 === 0 && bar >= 2)) this.kick(t, 1);
      if (s % 4 === 2) this.hat(t, .1, true);
      if (full && (s === 4 || s === 12)) this.clap(t, .35);
      if (full) this.acid(t, NOTE(this.deg(chordDeg + [0, 0, 7, 0, 3, 0, 5, 0][s % 8] * (s % 3 === 0 ? 1 : 0), 1)), sd * .8, step);
      if (sec === 'chorus' && s % 8 === 3) this.chord(t, chordDeg, sd * 2, 'stab', .06);
    }
  },
  out(node, rev = .2) { node.connect(this.bus); if (rev) { const g = this.ctx.createGain(); g.gain.value = rev; node.connect(g); g.connect(this.rev); } },
  env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); },
  kick(t, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); this.env(g, t, .002, .35, v); o.connect(g); this.out(g, 0); o.start(t); o.stop(t + .4); },
  snare(t, v, soft) { const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = soft ? 1400 : 1900; f.Q.value = .8; const g = c.createGain(); this.env(g, t, .001, soft ? .12 : .18, v); n.connect(f); f.connect(g); this.out(g, .3); n.start(t, Math.random()); n.stop(t + .25); const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(200, t); this.env(og, t, .001, .08, v * .5); o.connect(og); this.out(og, 0); o.start(t); o.stop(t + .1); },
  clap(t, v) { for (let i = 0; i < 3; i++) this.snare(t + i * .01, v * .6, true); },
  hat(t, v, open) { const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500; const g = c.createGain(); this.env(g, t, .001, open ? .18 : .035, v); n.connect(f); f.connect(g); this.out(g, .1); n.start(t, Math.random()); n.stop(t + .25); },
  crackle(t) { const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000; const g = c.createGain(); this.env(g, t + Math.random() * .05, .0005, .006, .05); n.connect(f); f.connect(g); this.out(g, 0); n.start(t, Math.random()); n.stop(t + .06); },
  bass(t, fq, d, type, v) { const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = fq; f.type = 'lowpass'; f.frequency.value = type === 'sine' ? 800 : 500; this.env(g, t, .005, d, v); o.connect(f); f.connect(g); this.out(g, 0); o.start(t); o.stop(t + d + .05); },
  reese(t, fq, d, v) { const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(220, t); f.frequency.linearRampToValueAtTime(700, t + d * .5); f.frequency.linearRampToValueAtTime(260, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.setValueAtTime(v, t + d * .9); g.gain.linearRampToValueAtTime(0.0001, t + d); for (const dt of [-9, 9]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + d + .02); } f.connect(g); this.out(g, .05); },
  acid(t, fq, d, step) { const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = fq; f.type = 'lowpass'; f.Q.value = 12; const cut = 400 + (Math.sin(step / 37) * .5 + .5) * 2200; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(180, t + d); this.env(g, t, .003, d, .13); o.connect(f); f.connect(g); this.out(g, .1); o.start(t); o.stop(t + d + .05); },
  chordNotes(deg, oct) { return [0, 2, 4, 6].map(k => NOTE(this.deg(deg + k, oct))); },
  chord(t, deg, d, kind, v, seventh) {
    const c = this.ctx, notes = this.chordNotes(deg, 3).slice(0, seventh || kind === 'ep' ? 4 : 3);
    for (const fq of notes) {
      const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'pad' ? 1200 : kind === 'stab' ? 2400 : 1800;
      if (kind === 'ep') { const o = c.createOscillator(), o2 = c.createOscillator(); o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = fq; o2.frequency.value = fq * 2; const g2 = c.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(f); o.connect(f); this.env(g, t, .01, d, v); o.start(t); o2.start(t); o.stop(t + d + .1); o2.stop(t + d + .1); }
      else { for (const dt of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + d + .2); } if (kind === 'pad') { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0.0001, t + d); } else this.env(g, t, .005, d, v); }
      f.connect(g); this.out(g, kind === 'pad' ? .6 : .35);
    }
  },
  guitar(t, deg, d, v) { const c = this.ctx; for (const k of [0, 4, 7]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = NOTE(this.deg(deg, 2)) * Math.pow(2, k / 12); this.env(g, t, .004, d, v * .33); o.connect(g); g.connect(this.dist); o.start(t); o.stop(t + d + .05); } },
  lead(t, fq, d, type, v) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); o.type = type; o.frequency.value = fq; lfo.frequency.value = 5.5; lg.gain.value = fq * .006; lfo.connect(lg); lg.connect(o.frequency); this.env(g, t, .02, d, v); o.connect(g); this.out(g, .45); o.start(t); lfo.start(t); o.stop(t + d + .1); lfo.stop(t + d + .1); },
  b808(t, fq, d, slideTo) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.setValueAtTime(fq, t); o2.frequency.setValueAtTime(fq * 2, t);
    if (slideTo) { o.frequency.exponentialRampToValueAtTime(slideTo, t + d * .6); o2.frequency.exponentialRampToValueAtTime(slideTo * 2, t + d * .6); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.7, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g2.gain.value = .18;
    o.connect(g); o2.connect(g2); g2.connect(g); this.out(g, 0); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05);
  },
  bell(t, fq, d) { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = fq; o2.frequency.value = fq * 3.01; const g2 = c.createGain(); g2.gain.value = .3; this.env(g, t, .003, d, .07); o.connect(g); o2.connect(g2); g2.connect(g); this.out(g, .5); o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05); },
  glideBass(t, fq, d) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'sine'; o.frequency.setValueAtTime(fq * .94, t); o.frequency.linearRampToValueAtTime(fq, t + .06); f.type = 'lowpass'; f.frequency.value = 600; this.env(g, t, .01, d, .55); o.connect(f); f.connect(g); this.out(g, 0); o.start(t); o.stop(t + d + .05); },
  whine(t, fq, d) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(fq * .97, t); o.frequency.linearRampToValueAtTime(fq, t + .12); lfo.frequency.value = 6; lg.gain.value = fq * .012; lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.06, t + .05); g.gain.setValueAtTime(.06, t + d * .8); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(g); this.out(g, .5); o.start(t); lfo.start(t); o.stop(t + d + .05); lfo.stop(t + d + .05); },
  scratch(t, d) { const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noise; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2400, t + d * .3); f.frequency.exponentialRampToValueAtTime(500, t + d * .6); f.frequency.exponentialRampToValueAtTime(2000, t + d); const g = c.createGain(); this.env(g, t, .01, d, .25); n.connect(f); f.connect(g); this.out(g, 0); n.start(t, Math.random()); n.stop(t + d + .05); },
  rap() {
    if (!SPEECH.on || this.talk || (window.speechSynthesis && speechSynthesis.speaking)) return;
    const bars = ['Yeah, rolling through Prague on my scooter at night', 'Two wheels, one deck, every landing clean and tight', 'Tail whip, bar spin, watch me fly above the street', 'Skate park legend with the bass beneath my feet', 'Zombies on the east side, money on the west', 'Ride until the sunrise, never gonna rest', 'Kick push, kick push, catching speed down the hill', 'Grinding on the rail and I am doing it for real', 'From the bowl to the mega ramp I never slow it down', 'Kolobesi forever, I am the king of this town', 'Triple flip, no hands, crowd is going wild', 'Been riding this scooter since I was a child', 'Tram twenty two, I am faster than the bell', 'Burning block behind me and I am riding through it well'];
    const i = Math.floor(Math.random() * (bars.length / 2)) * 2;
    SPEECH.say(bars[i] + '. ' + bars[i + 1] + '.', { lang: 'en-US', gender: 'm', rate: 1.18, pitch: .75, volume: .95 });
  },
  adlib() { if (!SPEECH.on || (window.speechSynthesis && speechSynthesis.speaking)) return; SPEECH.say(pick(['Yeah!', 'Let\'s go!', 'Uh!', 'Woo!']), { lang: 'en-US', gender: 'm', rate: 1.2, pitch: .7, volume: .8 }); },
  djTalk() {
    if (this.idx < 0 || this.talk) return;
    const st = STATIONS[this.idx], hh = Math.floor(SKY.hour), mm = Math.floor((SKY.hour % 1) * 60);
    if (st.lang === 'en') {
      const hh2 = Math.floor(SKY.hour);
      const en = [`Hey darlings! You are listening to ${st.name}, honey. Absolutely fabulous!`, `Oh my god, this next track is everything! Turn it up, sweeties!`, `Look at you riding that scooter, gorgeous. Serve it!`, `You are listening to ${st.name}, ${st.fq.replace(' FM', '')} FM. ${st.tag}.`, `It is ${hh2 > 12 ? hh2 - 12 : hh2} o clock in Prague and the sun is shining. Stay on your wheels.`, `Next up, ${this.song.artist}, with ${this.song.title}. Turn it up!`, `Big shout out to all the riders at the skate park. Keep it locked to ${st.name}.`, `Traffic update: zombies on the east side again. Ride safe, people.`];
      const text = pick(en);
      this.talk = true; showRadio(st.name + ' · DJ', '“' + text + '”', st.color); this.setDuck(.3);
      const ok = SPEECH.say(text, { lang: 'en-US', gender: 'm', rate: 1.12, pitch: 1.6, priority: true, onend: () => { this.talk = false; this.setDuck(1); } });
      if (!ok) setTimeout(() => { this.talk = false; this.setDuck(1); }, 4500);
      return;
    }
    const lines = [
      `Ahoj zlatíčka! Tady ${st.name}, a dneska to bude naprostá bomba, miláčci!`,
      `Jéžiši, ta další písnička je úplně boží! Dejte to nahlas, broučci!`,
      `Vidím vás, jak tam jezdíte na koloběžkách. Jste nádherní, fakt!`,
      `Kdo dá trojitý backflip, dostane ode mě pusu. Mwah!`,
      `Posloucháte ${st.name}, ${st.fq}. ${st.tag[0].toUpperCase() + st.tag.slice(1)}.`,
      `Je ${hh} hodin a ${mm} minut. ${WEATHER.kind === 'rain' ? 'Venku leje, tak pozor na mokrý asfalt.' : SKY.night > .5 ? 'Město svítí, ulice jsou vaše.' : 'Krásný den na ježdění.'}`,
      `Další skladba: ${this.song.artist}, ${this.song.title}.`,
      `Pozdrav pro všechny na Štvanici. Kdo dneska dá double whip, má u nás pivo. Teda kofolu.`,
      `Dopravní hlášení: na Mega rampě je provoz. Policie připomíná, helma je základ.`,
      `Tohle je ${st.name}. Nevypínejte, jedeme dál.`,
      `Soutěž! Nejdelší grind dneska vyhrává nové kolečka. Posílejte videa.`,
    ];
    const text = pick(lines);
    this.talk = true; showRadio(st.name + ' · DJ', '„' + text + '“', st.color);
    this.setDuck(.3);
    const ok = SPEECH.say(text, { gender: 'm', rate: 1.12, pitch: 1.6, priority: true, onend: () => { this.talk = false; this.setDuck(1); } });
    if (!ok) setTimeout(() => { this.talk = false; this.setDuck(1); }, 4500);
  },
};
let radioT = null;
function showRadio(a, b, col) {
  const e = $('#radio'); if (!e) return;
  $('#radioName').textContent = a; $('#radioSong').textContent = b; e.style.setProperty('--rc', col || '#ff8a1f');
  e.classList.remove('hidden'); e.classList.remove('fadeout'); void e.offsetWidth;
  clearTimeout(radioT); radioT = setTimeout(() => e.classList.add('fadeout'), 4200);
}
/* ped / shop lines spoken aloud */
function speak(text, gender, opt = {}) { return SPEECH.say(text, Object.assign({ gender, rate: 1.08 + Math.random() * .1, pitch: gender === 'f' ? 1.1 : .9 + Math.random() * .2, volume: .85 }, opt)); }
