'use strict';
// =====================================================================
//  Audio: sintetizador chiptune propio + musica compuesta para Equia
// =====================================================================
const AudioSys = {
  ctx: null, master: null, musicBus: null, sfxBus: null, noiseBuf: null, waves: {},
  ok: false,
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    this.musicBus = c.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
    this.setVolumes();
    // ruido blanco
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // ondas de pulso (duty 25% y 12.5%)
    const pulse = duty => {
      const n = 64, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(Math.PI * k * duty);
      return c.createPeriodicWave(re, im);
    };
    this.waves.pulse25 = pulse(0.25); this.waves.pulse12 = pulse(0.125);
    this.ok = true;
  },
  setVolumes() {
    if (!this.ctx) return;
    this.musicBus.gain.value = G.opts.music * 0.8;
    this.sfxBus.gain.value = G.opts.sfx;
  },
  unlock() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  osc(type, freq, t0, dur, vol, bus, opts = {}) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    if (type === 'pulse25' || type === 'pulse12') o.setPeriodicWave(this.waves[type]); else o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (opts.f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.f1), t0 + (opts.slide || dur));
    const a = opts.attack || 0.004, rel = opts.release || 0.04;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + a);
    let sus = vol, tS = t0 + a;
    if (opts.decay) { sus = vol * (opts.sustain != null ? opts.sustain : 0.6); tS = t0 + a + opts.decay;
      if (tS < t0 + dur - rel) g.gain.linearRampToValueAtTime(sus, tS); else sus = vol; }
    g.gain.setValueAtTime(sus, Math.max(tS, t0 + dur - rel));
    g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    if (opts.vib && dur > 0.25) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t0); lg.gain.linearRampToValueAtTime(freq * 0.012, t0 + 0.25);
      l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05);
    }
    o.connect(g); g.connect(bus || this.sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  noise(t0, dur, vol, bus, opts = {}) {
    const c = this.ctx; if (!c) return;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    s.playbackRate.value = opts.rate || 1;
    const f = c.createBiquadFilter(); f.type = opts.filter || 'highpass';
    f.frequency.setValueAtTime(opts.f0 || 1000, t0);
    if (opts.f1) f.frequency.exponentialRampToValueAtTime(opts.f1, t0 + dur);
    f.Q.value = opts.q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    s.connect(f); f.connect(g); g.connect(bus || this.sfxBus);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  },
};
G.audioUnlock = () => AudioSys.unlock();

const midiOf = name => {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name); if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
  return base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3]) + 1) * 12;
};
const freqOf = midi => 440 * Math.pow(2, (midi - 69) / 12);
const CHORD_Q = { '': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11],
  'sus': [0, 5, 7], 'sus2': [0, 2, 7], 'dim': [0, 3, 6], 'aug': [0, 4, 8], '5': [0, 7] };
function parseChord(s) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(s);
  const root = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return { root: (root + 12) % 12, iv: CHORD_Q[m[3]] || CHORD_Q[''] };
}

// --------------------------------------------------------- partituras
const SONGS = {
  title: { bpm: 136, bass: 'octave', arp: 'up', pad: true, leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'C Em F G Am F Dm G C Em F G F G Am G',
    lead: `G4 - C5 - E5 - G5 - | B5 - - A5 G5 - E5 - | F5 - A5 - C6 - A5 - | G5 - - - D5 - G5 - |
           E5 - A5 - C6 - B5 A5 | A5 - G5 - F5 - E5 F5 | D5 - F5 - A5 - G5 F5 | G5 - - - - - . . |
           C6 - B5 C6 G5 - E5 - | G5 - E5 - B4 - E5 G5 | A5 - - G5 F5 - A5 - | G5 - D5 - B4 - G4 - |
           F5 - E5 - F5 - A5 - | G5 - F5 - G5 - B5 - | C6 - - B5 A5 - E5 - | G5 - - - D5 - B4 - |`,
    lead2: `. . . . C5 - - - | . . . . G4 - - - | . . . . F4 - - - | . . . . B4 - - - |
            . . . . E5 - - - | . . . . C5 - - - | . . . . D5 - - - | B4 - - - D5 - - - |
            E5 - - - C5 - - - | E5 - - - G4 - - - | F5 - - - C5 - - - | D5 - - - B4 - - - |
            C5 - - - A4 - - - | D5 - - - B4 - - - | E5 - - - C5 - - - | D5 - - - B4 - - - |`,
    drums: ['x.h.s.h.x.hxs.h.', 'x.h.s.h.x.hxs.h.', 'x.h.s.h.x.hxs.h.', 'x.h.s.h.x.s.ssss'] },
  town: { bpm: 104, bass: 'walk', pad: true, leadWave: 'pulse25',
    chords: 'F C Dm Bb F C Bb C Dm Bb F C Bb C F F',
    lead: `F5 - - E5 D5 - C5 - | E5 - - D5 C5 - G4 - | A4 - D5 - F5 - E5 D5 | D5 - - - C5 - Bb4 - |
           A4 - C5 - F5 - A5 - | G5 - - F5 E5 - C5 - | D5 - F5 - E5 - D5 - | C5 - - - - - . . |
           F5 - E5 - D5 - A4 - | Bb4 - D5 - F5 - D5 - | C5 - F5 - A5 - G5 F5 | E5 - - - G5 - - - |
           F5 - E5 - D5 - Bb4 - | C5 - E5 - G5 - Bb5 - | A5 - - G5 F5 - C5 - | F5 - - - - - . . |`,
    drums: ['k...h...k.k.h...', 'k...h...k.k.h.h.'] },
  route: { bpm: 128, bass: 'octave', arp: 'up', leadWave: 'square',
    chords: 'G D Em C G D C D Em C G D C D G G',
    lead: `D5 - G5 - - A5 B5 - | A5 - - F#5 D5 - A4 - | B4 - E5 - G5 - F#5 E5 | E5 - - D5 C5 - - - |
           D5 - G5 - B5 - D6 - | C6 - B5 - A5 - F#5 - | G5 - E5 - C5 - E5 G5 | F#5 - - - A5 - - - |
           G5 - - F#5 E5 - B4 - | C5 - E5 - G5 - E5 - | D5 - G5 - B5 - A5 G5 | A5 - - - F#5 - D5 - |
           E5 - G5 - C6 - B5 A5 | B5 - A5 - F#5 - D5 - | G5 - - - D5 - B4 - | G5 - - - - - . . |`,
    drums: ['x.h.s.hhx.h.s.h.', 'x.h.s.hhx.h.s.h.', 'x.h.s.hhx.h.s.h.', 'x.h.s.hhx.hss.so'] },
  forest: { bpm: 112, bass: 'walk', pad: true, leadWave: 'triangle', leadVol: 0.2,
    chords: 'Dm C Bb C Dm C Bb A',
    lead: `D5 - F5 - A5 - G5 F5 | E5 - - - C5 - E5 - | D5 - - F5 - - Bb4 - | C5 - E5 - G5 - - - |
           A5 - G5 - F5 - D5 - | E5 - G5 - C6 - - - | Bb5 - A5 - G5 - F5 - | E5 - - - C#5 - - - |`,
    drums: ['k.......h.......', 'k.......h...k.h.'] },
  cave: { bpm: 96, bass: 'long', arp: 'up', leadWave: 'triangle', leadVol: 0.2, arpVol: 0.03,
    chords: 'Am G F E Am G F E',
    lead: `A4 - - - E5 - - - | D5 - - - B4 - - - | C5 - - - A4 - F4 - | G#4 - - - B4 - E5 - |
           A5 - - - E5 - C5 - | B4 - D5 - G5 - - - | A5 - - G5 F5 - C5 - | E5 - - - G#4 - - - |`,
    drums: ['k.......s.......', 'k.......s.....h.'] },
  battle: { bpm: 162, bass: 'octave', arp: 'updown', leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'Am Am F G Am Am F E Dm Am F G Dm E Am E',
    lead: `A4 - C5 - E5 - A5 - | G5 - E5 - A5 - - - | F5 - E5 - F5 - A5 - | G5 - - D5 - G5 B5 - |
           C6 - B5 - A5 - E5 - | A5 - G5 - E5 - C5 - | F5 - A5 - C6 - A5 - | G#5 - - - E5 - B4 - |
           D5 - F5 - A5 - F5 - | E5 - A5 - C6 - A5 - | F5 - A5 - C6 - D6 - | B5 - - - G5 - D5 - |
           F5 - E5 - D5 - F5 - | E5 - G#5 - B5 - D6 - | C6 - B5 - A5 - - - | B5 - G#5 - E5 - B4 - |`,
    lead2: `E4 - - - A4 - - - | E5 - - - C5 - - - | C5 - - - A4 - - - | D5 - - - B4 - - - |
            E5 - - - C5 - - - | E5 - - - A4 - - - | C5 - - - F5 - - - | E5 - - - B4 - - - |
            A4 - - - D5 - - - | C5 - - - E5 - - - | A4 - - - A5 - - - | G5 - - - D5 - - - |
            A4 - - - F4 - - - | G#4 - - - E5 - - - | A5 - - - E5 - - - | G#5 - - - E5 - - - |`,
    drums: ['x.hxs.hxx.hxs.hs', 'x.hxs.hxx.hxs.hs', 'x.hxs.hxx.hxs.hs', 'x.hxs.hxs.ssssss'] },
  boss: { bpm: 150, bass: 'octave', arp: 'up', leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'Dm Bb C A Dm Bb Gm A Dm Bb C A Gm A Dm A',
    lead: `D5 - A4 - D5 - F5 - | F5 - E5 - D5 - Bb4 - | C5 - E5 - G5 - E5 - | C#5 - - - E5 - A5 - |
           A5 - G5 - F5 - D5 - | D6 - - C6 Bb5 - F5 - | G5 - Bb5 - A5 - G5 - | A5 - - - C#6 - E6 - |
           F6 - - E6 D6 - A5 - | Bb5 - A5 - G5 - F5 - | E5 - G5 - C6 - G5 - | A5 - - - E5 - C#5 - |
           D5 - G5 - Bb5 - D6 - | C#6 - - - A5 - E5 - | D6 - - - A5 - F5 - | E5 - - - C#5 - A4 - |`,
    lead2: `A4 - - - F4 - - - | D5 - - - F4 - - - | E4 - - - C5 - - - | A4 - - - C#5 - - - |
            F5 - - - A4 - - - | F5 - - - D5 - - - | D5 - - - G4 - - - | E5 - - - A5 - - - |
            A5 - - - F5 - - - | D5 - - - D5 - - - | C5 - - - E5 - - - | C#5 - - - A4 - - - |
            Bb4 - - - D5 - - - | E5 - - - C#5 - - - | A5 - - - D5 - - - | C#5 - - - E4 - - - |`,
    drums: ['x.hxs.hxx.hxs.ss', 'x.hxs.hxx.hxs.ss', 'x.hxs.hxx.hxs.ss', 'c.hxs.hxs.ssssss'] },
  final: { bpm: 168, bass: 'octave', arp: 'updown', leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'Cm Ab Bb G Cm Ab Fm G',
    lead: `C5 - Eb5 - G5 - C6 - | Bb5 - Ab5 - G5 - Eb5 - | F5 - G5 - Ab5 - Bb5 - | B5 - - - D6 - G5 - |
           C6 - - Bb5 G5 - Eb5 - | Ab5 - C6 - Eb6 - C6 - | F5 - Ab5 - C6 - Ab5 - | B5 - D6 - G6 - - - |`,
    lead2: `G4 - - - C5 - - - | Eb5 - - - C5 - - - | D5 - - - F5 - - - | G4 - - - B4 - - - |
            G5 - - - C5 - - - | C5 - - - Ab4 - - - | C5 - - - F4 - - - | D5 - - - B4 - - - |`,
    drums: ['x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'c.hxs.hxs.ssssss'] },
  tower: { bpm: 118, bass: 'pulse8', arp: 'up', leadWave: 'pulse25', pad: true, arpVol: 0.035,
    chords: 'Em C Am B Em C D B C D Em Em Am B Em B',
    lead: `E5 - - - B4 - G5 - | E5 - - - C5 - G5 - | A5 - - G5 E5 - C5 - | B4 - - - D#5 - F#5 - |
           G5 - - F#5 E5 - B5 - | G5 - - E5 C5 - E5 - | F#5 - A5 - D6 - A5 - | B5 - - - - - . . |
           E6 - - D6 C6 - G5 - | D6 - - C6 B5 - A5 - | B5 - G5 - E5 - G5 - | B5 - - - E5 - - - |
           C6 - - B5 A5 - E5 - | D#5 - F#5 - B5 - A5 - | G5 - - - F#5 - E5 - | F#5 - - - D#5 - B4 - |`,
    drums: ['k.....h.k...s...', 'k.....h.k...s.h.'] },
  victory: { bpm: 150, bass: 'octave', arp: 'up', leadWave: 'square',
    chords: 'C F G C',
    lead: `C5 E5 G5 C6 - G5 C6 - | A5 - F5 - A5 - C6 - | B5 - G5 - D6 - B5 - | C6 - - - - - . . |`,
    drums: ['x.h.s.h.x.h.s.h.', 'x.h.s.h.x.h.s.h.', 'x.h.s.h.x.h.s.h.', 'x.h.s.h.x.s.ssss'] },
  // el faro y el santuario: misterioso, lento, con campanas en el arpegio
  faro: { bpm: 84, bass: 'long', arp: 'up', leadWave: 'triangle', leadVol: 0.22, arpVol: 0.028, pad: true,
    chords: 'Dm Dm Bb C Dm Dm Gm A Bb F C Dm Gm Dm A A',
    lead: `A4 - - - D5 - - - | F5 - - - E5 - D5 - | D5 - - - Bb4 - - - | C5 - - - - - . . |
           A4 - - - D5 - - - | A5 - - - G5 - F5 - | G5 - - - Bb4 - D5 - | C#5 - - - - - . . |
           D5 - F5 - Bb5 - A5 - | A5 - - - F5 - C5 - | E5 - - - G5 - E5 - | F5 - - - D5 - - - |
           Bb4 - D5 - G5 - - - | A5 - - - F5 - D5 - | E5 - - - C#5 - - - | A4 - - - - - . . |`,
    drums: ['k...............', '........k.......'] },
  // escenas tristes (el error, la crecida, la placa): sin bateria
  triste: { bpm: 70, bass: 'long', leadWave: 'triangle', leadVol: 0.24, pad: true,
    chords: 'Am F C G Am F E E F C Dm Am F G C C',
    lead: `E5 - - - - - C5 - | A4 - - - C5 - - - | G4 - - - E5 - - - | D5 - - - - - . . |
           E5 - - - A5 - - - | A5 - - - G5 - F5 - | E5 - - - - - D5 - | B4 - - - - - . . |
           A4 - - - C5 - F5 - | E5 - - - G5 - - - | F5 - - - D5 - - - | C5 - - - A4 - - - |
           A4 - - - C5 - - - | D5 - - - B4 - - - | C5 - - - - - - - | C5 - - - - - . . |` },
  // prologo: la ultima noche de la guerra, hace cien anos
  prologo: { bpm: 100, bass: 'pulse8', leadWave: 'pulse25', leadVol: 0.18, pad: true,
    chords: 'Em Em C C Am Am B B Em Em C D Am B Em Em',
    lead: `B4 - - - - - E5 - | G5 - - - F#5 - E5 - | C5 - - - - - E5 - | G5 - - - - - . . |
           A4 - - - C5 - E5 - | A5 - - - G5 - E5 - | D#5 - - - F#5 - B5 - | B5 - - - - - . . |
           B4 - E5 - G5 - B5 - | A5 - G5 - E5 - - - | G5 - - - E5 - C5 - | D5 - - - F#5 - - - |
           E5 - - - C5 - A4 - | D#5 - - - B4 - - - | E5 - - - - - - - | E5 - - - - - . . |`,
    drums: ['k.......k.......', 'k.......k...s...'] },
  // ---- Las Cuatro Tierras (una por bioma)
  luz: { bpm: 108, bass: 'walk', arp: 'up', leadWave: 'pulse25', leadVol: 0.18, pad: true, arpVol: 0.03,
    chords: 'D A Bm G D A G A Bm F#m G D Em A D D',
    lead: `F#5 - - - A5 - D6 - | C#6 - - - A5 - E5 - | F#5 - - - B5 - A5 - | G5 - - - - - . . |
           F#5 - A5 - D6 - - - | E6 - - - C#6 - A5 - | B5 - - - G5 - B5 - | A5 - - - - - . . |
           D5 - F#5 - B5 - - - | C#6 - - - A5 - F#5 - | G5 - B5 - D6 - - - | F#5 - - - A5 - - - |
           G5 - - - E5 - B4 - | C#5 - - - E5 - A5 - | F#5 - - - D5 - - - | D5 - - - - - . . |`,
    drums: ['k...h...k...h...', 'k...h...k.k.h.h.'] },
  sombra: { bpm: 84, bass: 'long', arp: 'up', leadWave: 'triangle', leadVol: 0.22, arpVol: 0.03, pad: true,
    chords: 'Em C Am B Em C D B Am Em C B Em C B Em',
    lead: `E5 - - - G5 - B5 - | C6 - - - B5 - G5 - | A5 - - - E5 - C5 - | D#5 - - - - - . . |
           E5 - - - B4 - E5 - | G5 - - - - - E5 - | F#5 - - - D5 - A4 - | B4 - - - - - . . |
           C5 - - - E5 - A5 - | G5 - - - - - E5 - | C5 - E5 - G5 - - - | F#5 - - - D#5 - - - |
           E5 - - - B4 - G4 - | C5 - - - E5 - G5 - | F#5 - - - D#5 - B4 - | E5 - - - - - . . |`,
    drums: ['k...............', '........h.......'] },
  desierto: { bpm: 100, bass: 'pulse8', arp: 'updown', leadWave: 'pulse25', leadVol: 0.18, arpVol: 0.03,
    chords: 'E F E Dm E F G F E F E Dm Am G F E',
    lead: `E5 - F5 - G#5 - - - | A5 - G#5 - F5 - E5 - | E5 - - - B4 - C5 - | D5 - C5 - B4 - - - |
           E5 - - - G#5 - B5 - | C6 - B5 - A5 - - - | B5 - A5 - G#5 - F5 - | E5 - - - - - . . |
           A5 - - - G#5 - F5 - | E5 - - - F5 - G#5 - | A5 - B5 - C6 - B5 - | A5 - - - - - . . |
           C5 - D5 - E5 - - - | F5 - E5 - D5 - C5 - | B4 - C5 - D5 - F5 - | E5 - - - - - . . |`,
    drums: ['k..hk.h.k..hk.h.', 'k..hk.h.k.shk.hs'] },
  volcan: { bpm: 136, bass: 'octave', arp: 'up', leadWave: 'square', leadVol: 0.16,
    chords: 'Am Am F G Am Am F E Dm Am F E Dm F E E',
    lead: `A4 - C5 - E5 - A5 - | G5 - E5 - C5 - E5 - | F5 - - - E5 - D5 - | E5 - - - B4 - - - |
           A4 - C5 - E5 - A5 - | B5 - A5 - G5 - E5 - | F5 - A5 - C6 - A5 - | G#5 - - - E5 - - - |
           D5 - F5 - A5 - - - | C6 - B5 - A5 - E5 - | F5 - - - A5 - C6 - | B5 - - - G#5 - - - |
           A5 - - - F5 - D5 - | F5 - A5 - C6 - - - | B5 - G#5 - E5 - B4 - | E5 - - - - - . . |`,
    drums: ['x.h.s.hhx.h.s.h.', 'x.h.s.hhx.hxs.h.', 'x.h.s.hhx.h.s.h.', 'x.h.s.hhx.s.ssss'] },
  // ---- una musica por zona
  puerto: { bpm: 100, bass: 'walk', pad: true, leadWave: 'pulse25', leadVol: 0.17,
    chords: 'F C Dm Bb F C Bb C',
    lead: `A4 - C5 - F5 - - - | E5 - - - C5 - G4 - | F4 - A4 - D5 - - - | D5 - C5 - Bb4 - - - |
           A4 - C5 - F5 - A5 - | G5 - - - E5 - C5 - | D5 - - - F5 - Bb5 - | A5 - - - G5 - . . |`,
    drums: ['k...h...k...h...', 'k...h...k.k.h.h.'] },
  interior: { bpm: 92, bass: 'long', pad: true, leadWave: 'triangle', leadVol: 0.2,
    chords: 'C Am F G C Em F G',
    lead: `E5 - - - G5 - - - | E5 - - - C5 - - - | F5 - - - A5 - - - | G5 - - - - - . . |
           C5 - E5 - G5 - - - | B4 - - - G4 - - - | A4 - C5 - F5 - - - | D5 - - - - - . . |`,
    drums: ['k.......h.......'] },
  cuenca: { bpm: 112, bass: 'walk', arp: 'up', leadWave: 'triangle', leadVol: 0.21, arpVol: 0.03,
    chords: 'G Em C D G Bm C D',
    lead: `B4 - D5 - G5 - - - | E5 - - - B4 - - - | C5 - E5 - G5 - E5 - | D5 - - - F#5 - - - |
           G5 - - - B5 - A5 - | F#5 - - - D5 - - - | E5 - G5 - C6 - B5 - | A5 - - - - - . . |`,
    drums: ['k...h...k...h.h.'] },
  risco: { bpm: 124, bass: 'octave', arp: 'up', leadWave: 'square', leadVol: 0.15,
    chords: 'Dm C Bb C Dm F G A',
    lead: `D5 - - - A5 - - - | G5 - E5 - C5 - - - | D5 - F5 - Bb5 - - - | C6 - - - G5 - E5 - |
           F5 - - - D6 - C6 - | A5 - - - F5 - C5 - | D5 - G5 - Bb5 - D6 - | C#6 - - - A5 - - - |`,
    drums: ['x.h.s.h.x.h.s.h.', 'x.h.s.h.x.hxs.ho'] },
  rescate: { bpm: 96, bass: 'pulse8', pad: true, leadWave: 'triangle', leadVol: 0.22,
    chords: 'Em Em C C Am Am B B',
    lead: `E5 - - - - - D#5 - | E5 - - - G5 - - - | C5 - - - - - B4 - | C5 - - - E5 - - - |
           A4 - - - C5 - E5 - | A5 - - - G5 - - - | F#5 - - - D#5 - - - | B4 - - - - - . . |`,
    drums: ['k.......k...k...', 'k.......k...s...'] },
  liga: { bpm: 120, bass: 'octave', arp: 'up', pad: true, leadWave: 'square', leadVol: 0.15,
    chords: 'C G Am F C G F G',
    lead: `C5 - - E5 G5 - - - | B4 - - D5 G5 - - - | A4 - C5 - E5 - A5 - | F5 - - - C5 - - - |
           E5 - - G5 C6 - - - | B5 - - - G5 - D5 - | A5 - - - F5 - C6 - | B5 - - - D6 - - - |`,
    drums: ['x.h.s.h.x.h.s.h.', 'x.h.s.h.x.hss.so'] },
  cruce: { bpm: 104, bass: 'walk', arp: 'updown', leadWave: 'pulse25', leadVol: 0.17, arpVol: 0.028,
    chords: 'D C G D D C A A',
    lead: `F#5 - - - A5 - - - | G5 - E5 - C5 - - - | D5 - G5 - B5 - - - | A5 - - - F#5 - - - |
           D5 - F#5 - A5 - D6 - | C6 - - - G5 - E5 - | E5 - - - C#5 - E5 - | A5 - - - - - . . |`,
    drums: ['k...h...k...h...'] },
  // gimnasios: epica (bajo potente, pads, segunda voz en armonia, platillos)
  gimnasio: { bpm: 144, bass: 'drive', arp: 'updown', pad: true, padVol: 0.028, leadWave: 'square', leadVol: 0.15, lead2Wave: 'pulse25', lead2Vol: 0.075, arpVol: 0.03,
    chords: 'Am F C G Am F E E F G Em Am Dm Bb E E',
    lead: `A4 - C5 - E5 - A5 - | C6 - - - A5 - F5 - | G5 - - - E5 - C5 - | D5 - G5 - B5 - D6 - |
           E6 - - - D6 - C6 - | A5 - - - C6 - F6 - | E6 - - - B5 - G#5 - | E5 - G#5 - B5 - E6 - |
           F6 - - - E6 - C6 - | D6 - - - B5 - G5 - | E6 - - - B5 - G5 - | A5 - C6 - E6 - A6 - |
           F6 - - - E6 - D6 - | D6 - - - F6 - Bb5 - | G#5 - B5 - E6 - G#6 - | B5 - - - - - . . |`,
    lead2: `E4 - - - A4 - - - | F4 - - - C5 - - - | E5 - - - G4 - - - | B4 - - - D5 - - - |
            C5 - - - A4 - - - | F5 - - - C5 - - - | G#4 - - - B4 - - - | E5 - - - G#4 - - - |
            A5 - - - C5 - - - | B5 - - - D5 - - - | G5 - - - E5 - - - | E5 - - - C5 - - - |
            A5 - - - F5 - - - | F5 - - - D5 - - - | E5 - - - B4 - - - | G#5 - - - E5 - - - |`,
    drums: ['c.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxs.ssssss'] },
  // ---- una musica por tipo de combate
  entrenador: { bpm: 158, bass: 'octave', arp: 'updown', leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'Gm Eb F D Gm Eb Cm D',
    lead: `G5 - D5 - G5 - Bb5 - | G5 - - - Eb5 - G5 - | F5 - - - A5 - C6 - | A5 - - - F#5 - D5 - |
           G5 - Bb5 - D6 - Bb5 - | Eb6 - - - D6 - Bb5 - | C6 - G5 - Eb5 - G5 - | F#5 - - - A5 - D6 - |`,
    lead2: `D5 - - - G4 - - - | Bb4 - - - G4 - - - | C5 - - - F4 - - - | F#4 - - - A4 - - - |
            D5 - - - G5 - - - | G5 - - - Eb5 - - - | Eb5 - - - C5 - - - | D5 - - - F#5 - - - |`,
    drums: ['x.hxs.hxx.hxs.hs', 'x.hxs.hxx.hxs.hs', 'x.hxs.hxx.hxs.hs', 'x.hxs.hxs.ssssss'] },
  lider: { bpm: 164, bass: 'drive', arp: 'up', pad: true, padVol: 0.024, leadWave: 'square', lead2Wave: 'pulse25',   // lider de gimnasio: con bajo potente y pads
    chords: 'Bm G A F# Bm G Em F#',
    lead: `B4 - D5 - F#5 - B5 - | B5 - A5 - G5 - D5 - | E5 - A5 - C#6 - A5 - | A#5 - - - F#5 - C#6 - |
           D6 - - C#6 B5 - F#5 - | G5 - B5 - D6 - G6 - | E6 - D6 - B5 - G5 - | F#5 - A#5 - C#6 - F#6 - |`,
    lead2: `F#4 - - - B4 - - - | D5 - - - B4 - - - | C#5 - - - E5 - - - | C#5 - - - A#4 - - - |
            F#5 - - - D5 - - - | D5 - - - B4 - - - | G5 - - - E5 - - - | C#5 - - - F#5 - - - |`,
    drums: ['x.hxs.hxx.hxs.ss', 'x.hxs.hxx.hxs.ss', 'x.hxs.hxx.hxs.ss', 'c.hxs.hxs.ssssss'] },
  rival: { bpm: 156, bass: 'octave', arp: 'updown', leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'A E F#m D A E D E',
    lead: `E5 - A5 - C#6 - - - | B5 - G#5 - E5 - - - | F#5 - A5 - C#6 - A5 - | D6 - - - A5 - F#5 - |
           E6 - - D6 C#6 - A5 - | B5 - - - E5 - G#5 - | A5 - F#5 - D5 - F#5 - | E5 - - - G#5 - B5 - |`,
    lead2: `C#5 - - - E5 - - - | G#4 - - - B4 - - - | A4 - - - C#5 - - - | F#4 - - - A4 - - - |
            A5 - - - E5 - - - | G#5 - - - B4 - - - | F#5 - - - A4 - - - | G#4 - - - E5 - - - |`,
    drums: ['x.hxs.hxx.hxs.hs', 'x.hxs.hxx.hxs.hs', 'x.hxs.hxx.hxs.hs', 'x.hxs.hxs.ssssss'] },
  maestro: { bpm: 160, bass: 'octave', arp: 'updown', leadWave: 'square', lead2Wave: 'pulse25',
    chords: 'Cm Ab Eb Bb Cm Ab Fm G',
    lead: `C5 - G5 - C6 - - - | C6 - Bb5 - Ab5 - Eb5 - | Eb5 - G5 - Bb5 - G5 - | F5 - - - D5 - Bb4 - |
           C6 - - Bb5 Ab5 - G5 - | Ab5 - C6 - Eb6 - C6 - | F5 - Ab5 - C6 - F6 - | D6 - - - B5 - G5 - |`,
    lead2: `Eb5 - - - G4 - - - | Eb5 - - - C5 - - - | G4 - - - Eb5 - - - | D5 - - - F4 - - - |
            G5 - - - Eb5 - - - | C5 - - - Ab4 - - - | C5 - - - Ab4 - - - | B4 - - - D5 - - - |`,
    drums: ['x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'c.hxs.hxs.ssssss'] },
  // ---- combate ante los legendarios: muy epico
  legendario: { bpm: 172, bass: 'drive', arp: 'updown', pad: true, padVol: 0.028, leadWave: 'square', leadVol: 0.15, lead2Wave: 'pulse25', lead2Vol: 0.075, arpVol: 0.03,
    chords: 'Dm Bb F C Dm Bb Gm A Bb C Dm Bb Gm A Dm A',
    lead: `D5 - - - A5 - - - | F5 - - D5 Bb5 - - - | A5 - - - C6 - - - | G5 - - - E5 - C5 - |
           D6 - - - A5 - - - | F6 - - - D6 - Bb5 - | G5 - Bb5 - D6 - G6 - | E6 - - - C#6 - A5 - |
           F5 - - - D6 - - - | E6 - - - G6 - - - | F6 - E6 - D6 - A5 - | Bb5 - - - D6 - F6 - |
           G6 - - - Bb5 - D6 - | C#6 - - - E6 - - - | D6 - - - - - - - | A5 - - - C#6 - E6 - |`,
    lead2: `F4 - - - A4 - - - | D5 - - - F5 - - - | C5 - - - A4 - - - | E5 - - - C5 - - - |
            A5 - - - F5 - - - | D6 - - - Bb5 - - - | D5 - - - Bb5 - - - | C#6 - - - A5 - - - |
            D5 - - - Bb5 - - - | C6 - - - E6 - - - | A5 - - - F5 - - - | F5 - - - Bb5 - - - |
            D6 - - - G5 - - - | A5 - - - C#6 - - - | A5 - - - F5 - - - | E5 - - - A5 - - - |`,
    drums: ['c.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxs.ssssss'] },
  // ---- momentos epicos de la aventura (despertar, segunda campana, el legendario te elige)
  epica: { bpm: 96, bass: 'long', arp: 'up', pad: true, padVol: 0.032, leadWave: 'square', leadVol: 0.14, lead2Wave: 'pulse25', lead2Vol: 0.07, arpVol: 0.026,
    chords: 'D Bm G A D Bm G A',
    lead: `D5 - - - F#5 - - - | B5 - - - A5 - - - | G5 - - - B5 - - - | A5 - - - - - - - |
           D6 - - - C#6 - - - | B5 - - - F#5 - - - | G5 - B5 - D6 - E6 - | C#6 - - - - - - - |`,
    lead2: `A4 - - - D5 - - - | F#5 - - - D5 - - - | D5 - - - G5 - - - | E5 - - - C#5 - - - |
            F#5 - - - A5 - - - | F#5 - - - D5 - - - | D5 - - - B5 - - - | A5 - - - E5 - - - |`,
    drums: ['c...........k.k.', 'k.......s.......', 'k.......s.......', 'k.......s...s.s.'] },
  evolve: { bpm: 120, bass: 'long', arp: 'up', leadWave: 'pulse25', pad: true, loop: false,
    chords: 'F G Am F G C',
    lead: `C5 - F5 - A5 - C6 - | D6 - B5 - G5 - D5 - | E5 - A5 - C6 - E6 - | F6 - - - C6 - A5 - |
           B5 - - - D6 - - - | C6 - - - - - - - |`,
    drums: ['k.......s.......', 'k.......s.......', 'k.......s.......', 'k...s...s.s.ssss', 'k...s...k.ssssss', 'c...............'] },
};

const Music = {
  compiled: {}, cur: null, curName: null, step: 0, nextT: 0, gain: null, timer: null, onEnd: null,
  compile(name) {
    if (this.compiled[name]) return this.compiled[name];
    const s = SONGS[name];
    const chords = s.chords.split(/\s+/).filter(Boolean).map(parseChord);
    const bars = chords.length, total = bars * 16;
    const steps = Array.from({ length: total }, () => []);
    const addLine = (txt, ch, res) => {
      if (!txt) return;
      const toks = txt.split(/\s+/).filter(t => t && t !== '|');
      for (let i = 0; i < toks.length; i++) {
        const m = midiOf(toks[i]); if (m == null) continue;
        let len = 1; while (toks[i + len] === '-') len++;
        const st = (i * res) % total;
        steps[st].push({ ch, midi: m, dur: len * res });
      }
    };
    addLine(s.lead, 'lead', s.res || 2);
    addLine(s.lead2, 'lead2', s.res || 2);
    chords.forEach((cd, b) => {
      const base = 36 + cd.root; // C2..B2
      const b0 = b * 16;
      const st = s.bass;
      if (st === 'octave') for (let i = 0; i < 8; i++) steps[b0 + i * 2].push({ ch: 'bass', midi: base + (i % 2 ? 12 : 0), dur: 1.8 });
      else if (st === 'pulse8') for (let i = 0; i < 8; i++) steps[b0 + i * 2].push({ ch: 'bass', midi: base + (i === 7 ? 7 : 0), dur: 1.6 });
      else if (st === 'walk') [0, 7, 12, 7].forEach((iv, i) => steps[b0 + i * 4].push({ ch: 'bass', midi: base + iv, dur: 3.5 }));
      else if (st === 'long') { steps[b0].push({ ch: 'bass', midi: base, dur: 8 }); steps[b0 + 8].push({ ch: 'bass', midi: base + 7, dur: 8 }); }
      else if (st === 'drive') for (let i = 0; i < 16; i++) steps[b0 + i].push({ ch: 'bass', midi: base + (i % 4 === 2 ? 12 : i % 8 === 6 ? 7 : 0), dur: 0.9 });   // bajo epico en semicorcheas
      else if (st === 'march') [[0, 0, 3], [4, 0, 3], [8, 7, 3], [12, 12, 1.6], [14, 7, 1.6]].forEach(([p, iv, d]) => steps[b0 + p].push({ ch: 'bass', midi: base + iv, dur: d }));   // marcha imperial
      else if (st === 'waltz') [[0, 0, 5], [6, 7, 1.5], [10, 12, 1.5]].forEach(([p, iv, d]) => steps[b0 + p].push({ ch: 'bass', midi: base + iv, dur: d }));   // compas balanceado
      if (s.arp) {
        const tones = cd.iv.map(iv => 60 + cd.root + iv).concat([72 + cd.root]);
        const seq = s.arp === 'updown' ? tones.concat(tones.slice(1, -1).reverse()) : tones;
        for (let i = 0; i < 16; i++) steps[b0 + i].push({ ch: 'arp', midi: seq[i % seq.length], dur: 0.8 });
      }
      if (s.pad) cd.iv.slice(0, 3).forEach(iv => steps[b0].push({ ch: 'pad', midi: 60 + cd.root + iv, dur: 15.5 }));
      const dp = s.drums ? s.drums[b % s.drums.length] : null;
      if (dp) for (let i = 0; i < 16; i++) if (dp[i] && dp[i] !== '.') steps[b0 + i].push({ ch: 'drum', d: dp[i] });
    });
    const out = { steps, total, stepDur: 60 / s.bpm / 4, spec: s, loop: s.loop !== false };
    this.compiled[name] = out;
    return out;
  },
  play(name, opts = {}) {
    if (!AudioSys.ok) { this.pending = name; return; }
    if (this.curName === name && !opts.restart) return;
    this.stop(0.25);
    const c = AudioSys.ctx;
    this.cur = this.compile(name); this.curName = name; this.step = 0;
    this.gain = c.createGain(); this.gain.gain.value = 1; this.gain.connect(AudioSys.musicBus);
    this.nextT = c.currentTime + 0.06; this.onEnd = opts.onEnd || null;
    if (!this.timer) this.timer = setInterval(() => this.tick(), 25);
  },
  stop(fade = 0.2) {
    if (this.gain && AudioSys.ctx) {
      const g = this.gain, t = AudioSys.ctx.currentTime;
      g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + fade);
      setTimeout(() => { try { g.disconnect(); } catch (e) { } }, fade * 1000 + 400);
    }
    this.cur = null; this.curName = null; this.gain = null;
  },
  tick() {
    const c = AudioSys.ctx; if (!this.cur || !c) return;
    while (this.cur && this.nextT < c.currentTime + 0.12) {
      this.playStep(this.cur, this.step, this.nextT);
      this.nextT += this.cur.stepDur;
      this.step++;
      if (this.step >= this.cur.total) {
        if (this.cur.loop) this.step = 0;
        else { const cb = this.onEnd; const endAt = this.nextT; this.cur = null; this.curName = null;
          if (cb) setTimeout(cb, Math.max(0, (endAt - c.currentTime) * 1000)); }
      }
    }
  },
  playStep(song, i, t) {
    const sd = song.stepDur, s = song.spec, bus = this.gain;
    for (const e of song.steps[i]) {
      if (e.ch === 'drum') { this.drum(e.d, t, bus); continue; }
      const f = freqOf(e.midi), dur = e.dur * sd;
      if (e.ch === 'lead') AudioSys.osc(s.leadWave || 'square', f, t, dur * 0.95, s.leadVol || 0.11, bus, { decay: 0.1, sustain: 0.7, vib: true });
      else if (e.ch === 'lead2') AudioSys.osc(s.lead2Wave || 'pulse25', f, t, dur * 0.95, s.lead2Vol || 0.055, bus, { decay: 0.1, sustain: 0.6 });
      else if (e.ch === 'bass') AudioSys.osc('triangle', f, t, dur * 0.95, 0.26, bus, { release: 0.02 });
      else if (e.ch === 'arp') AudioSys.osc('pulse12', f, t, dur, s.arpVol || 0.028, bus, { release: 0.02 });
      else if (e.ch === 'pad') AudioSys.osc(s.padWave || 'pulse25', f, t, dur, s.padVol || 0.018, bus, { attack: 0.15, release: 0.3 });
    }
  },
  drum(d, t, bus) {
    if (d === 'k' || d === 'x') AudioSys.osc('sine', 150, t, 0.16, 0.5, bus, { f1: 42, slide: 0.12, release: 0.08 });
    if (d === 'x' || d === 'h') AudioSys.noise(t, 0.035, 0.07, bus, { f0: 7500 });
    if (d === 'o') AudioSys.noise(t, 0.16, 0.06, bus, { f0: 6500 });
    if (d === 's') { AudioSys.noise(t, 0.13, 0.22, bus, { filter: 'bandpass', f0: 1800, q: 0.7 }); AudioSys.osc('triangle', 190, t, 0.07, 0.15, bus, { f1: 120 }); }
    if (d === 'c') AudioSys.noise(t, 0.9, 0.12, bus, { f0: 4000 });
    if (d === 't') { AudioSys.osc('sine', 98, t, 0.45, 0.42, bus, { f1: 62, slide: 0.4, release: 0.2 }); AudioSys.noise(t, 0.08, 0.05, bus, { filter: 'lowpass', f0: 600 }); }   // timbal
    if (d === 'r') { for (let k = 0; k < 3; k++) AudioSys.noise(t + k * 0.03, 0.05, 0.12, bus, { filter: 'bandpass', f0: 2200, q: 0.8 }); }      // redoble de caja
    if (d === 'b') { AudioSys.osc('sine', 880, t, 0.6, 0.05, bus, { release: 0.4 }); AudioSys.osc('sine', 1320, t, 0.4, 0.025, bus, { release: 0.3 }); }   // campanita
    if (d === 'a') { AudioSys.osc('triangle', 1600, t, 0.08, 0.09, bus, { f1: 1500, release: 0.06 }); AudioSys.noise(t, 0.05, 0.08, bus, { f0: 5000 }); }   // yunque
  },
};

// --------------------------------------------------------- efectos
function sfx(name) {
  const A = AudioSys; if (!A.ok) return;
  const t = A.ctx.currentTime + 0.005;
  switch (name) {
    case 'cursor': A.osc('square', 1046, t, 0.035, 0.05); break;
    case 'ok': A.osc('square', 784, t, 0.05, 0.06); A.osc('square', 1175, t + 0.05, 0.07, 0.06); break;
    case 'back': A.osc('square', 523, t, 0.05, 0.05); A.osc('square', 392, t + 0.05, 0.06, 0.05); break;
    case 'text': A.osc('pulse25', 1400 + Math.random() * 200, t, 0.016, 0.025); break;
    case 'error': A.osc('square', 140, t, 0.18, 0.07); A.osc('square', 147, t, 0.18, 0.07); break;
    case 'bump': A.osc('square', 85, t, 0.07, 0.07); break;
    case 'door': A.noise(t, 0.2, 0.15, null, { filter: 'lowpass', f0: 800, f1: 200 }); A.osc('triangle', 110, t, 0.15, 0.2, null, { f1: 60 }); break;
    case 'encounter': [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => A.osc('square', 300 + i * 120, t + i * 0.035, 0.05, 0.06)); A.noise(t + 0.25, 0.4, 0.15, null, { f0: 2000, f1: 8000 }); break;
    case 'hit': A.noise(t, 0.14, 0.4, null, { filter: 'lowpass', f0: 3000, f1: 300 }); A.osc('square', 180, t, 0.1, 0.12, null, { f1: 60 }); break;
    case 'hitSuper': A.noise(t, 0.3, 0.55, null, { filter: 'lowpass', f0: 5000, f1: 200 }); A.osc('square', 220, t, 0.25, 0.16, null, { f1: 40 }); A.noise(t + 0.05, 0.5, 0.12, null, { f0: 3000 }); break;
    case 'hitWeak': A.noise(t, 0.1, 0.2, null, { filter: 'lowpass', f0: 1200, f1: 300 }); break;
    case 'faint': A.osc('square', 700, t, 0.6, 0.08, null, { f1: 70, slide: 0.6 }); break;
    case 'heal': [523, 659, 784, 1046, 1318].forEach((f, i) => A.osc('triangle', f, t + i * 0.07, 0.2, 0.15)); break;
    case 'levelup': [523, 659, 784, 1046].forEach((f, i) => A.osc('square', f, t + i * 0.08, 0.1, 0.06)); A.osc('square', 1318, t + 0.34, 0.3, 0.06, null, { vib: true }); break;
    case 'throw': A.noise(t, 0.3, 0.2, null, { filter: 'bandpass', f0: 600, f1: 3000, q: 2 }); break;
    case 'shake': A.osc('square', 300, t, 0.04, 0.06); A.osc('square', 220, t + 0.06, 0.04, 0.06); break;
    case 'caught': [784, 988, 1175, 1568].forEach((f, i) => A.osc('square', f, t + i * 0.09, 0.12, 0.06)); A.osc('pulse25', 1568, t + 0.4, 0.5, 0.05, null, { vib: true }); break;
    case 'escape': A.noise(t, 0.2, 0.3, null, { f0: 500, f1: 4000 }); A.osc('square', 400, t, 0.15, 0.06, null, { f1: 900 }); break;
    case 'buff': A.osc('square', 300, t, 0.3, 0.05, null, { f1: 1200, slide: 0.3 }); A.osc('square', 450, t + 0.05, 0.3, 0.04, null, { f1: 1800, slide: 0.3 }); break;
    case 'debuff': A.osc('square', 1000, t, 0.35, 0.05, null, { f1: 200, slide: 0.35 }); break;
    case 'status': for (let i = 0; i < 4; i++) A.osc('triangle', i % 2 ? 300 : 450, t + i * 0.06, 0.06, 0.12); break;
    case 'evolve': A.osc('square', 200, t, 2.5, 0.05, null, { f1: 2000, slide: 2.5 }); break;
    case 'flash': A.noise(t, 0.6, 0.25, null, { f0: 2000 }); A.osc('square', 1568, t, 0.4, 0.05, null, { vib: true }); break;
    case 'coin': A.osc('square', 988, t, 0.06, 0.05); A.osc('square', 1318, t + 0.06, 0.15, 0.05); break;
    case 'save': [659, 880, 1318].forEach((f, i) => A.osc('triangle', f, t + i * 0.1, 0.25, 0.15)); break;
    case 'step': A.noise(t, 0.03, 0.03, null, { filter: 'lowpass', f0: 600 }); break;
    case 'whoosh': A.noise(t, 0.35, 0.18, null, { filter: 'bandpass', f0: 300, f1: 2500, q: 1.5 }); break;
    case 'boom': A.noise(t, 0.8, 0.5, null, { filter: 'lowpass', f0: 1500, f1: 60 }); A.osc('sine', 90, t, 0.6, 0.5, null, { f1: 30 }); break;
    case 'voxel': A.osc('pulse25', 600 + Math.random() * 900, t, 0.03, 0.025); break;
    // ataques por elemento
    case 'fx_FUEGO': A.noise(t, 0.5, 0.35, null, { filter: 'lowpass', f0: 600, f1: 3500 }); A.noise(t + 0.15, 0.4, 0.2, null, { filter: 'lowpass', f0: 2500, f1: 300 }); break;
    case 'fx_AGUA': for (let i = 0; i < 6; i++) A.osc('sine', 400 + Math.random() * 600, t + i * 0.05, 0.07, 0.15, null, { f1: 1500 }); A.noise(t, 0.35, 0.12, null, { filter: 'bandpass', f0: 1200, q: 1 }); break;
    case 'fx_PLANTA': for (let i = 0; i < 3; i++) A.noise(t + i * 0.08, 0.1, 0.2, null, { filter: 'highpass', f0: 3000, f1: 7000 }); break;
    case 'fx_RAYO': for (let i = 0; i < 8; i++) A.osc('square', 200 + Math.random() * 1800, t + i * 0.03, 0.03, 0.06); A.noise(t, 0.3, 0.2, null, { f0: 3000 }); break;
    case 'fx_ARENA': A.noise(t, 0.5, 0.22, null, { filter: 'bandpass', f0: 2500, f1: 800, q: 1.2 }); A.noise(t + 0.1, 0.3, 0.12, null, { filter: 'highpass', f0: 4000 }); break;
    case 'fx_DRAGON': A.osc('sawtooth', 110, t, 0.5, 0.16, null, { f1: 220, vib: true }); A.osc('square', 55, t, 0.5, 0.1, null, { f1: 90 }); A.noise(t, 0.4, 0.15, null, { filter: 'lowpass', f0: 800 }); break;
    case 'fx_BICHO': for (let i = 0; i < 10; i++) A.osc('pulse25', 300 + (i % 2) * 60, t + i * 0.035, 0.03, 0.05); break;
    case 'fx_PSIQUICO': A.osc('sine', 440, t, 0.6, 0.12, null, { f1: 880, vib: true }); A.osc('sine', 660, t + 0.05, 0.55, 0.08, null, { f1: 330, vib: true }); break;
    case 'fx_HIELO': [2637, 3136, 3520, 2794, 3951].forEach((f, i) => A.osc('triangle', f, t + i * 0.045, 0.12, 0.05)); A.noise(t, 0.3, 0.1, null, { filter: 'highpass', f0: 5000 }); break;
    case 'fx_VOLADOR': A.noise(t, 0.4, 0.22, null, { filter: 'bandpass', f0: 2000, f1: 500, q: 2 }); A.osc('sine', 800, t, 0.25, 0.05, null, { f1: 300 }); break;
    case 'fx_ACERO': [1046, 1567].forEach((f, i) => A.osc('square', f, t + i * 0.03, 0.35, 0.06, null, { f1: f * 0.98 })); A.noise(t, 0.08, 0.3, null, { filter: 'highpass', f0: 2500 }); break;
    case 'fx_TIERRA':
    case 'fx_ROCA': for (let i = 0; i < 3; i++) { A.osc('sine', 120 - i * 15, t + i * 0.09, 0.15, 0.4, null, { f1: 40 }); A.noise(t + i * 0.09, 0.12, 0.2, null, { filter: 'lowpass', f0: 900 }); } break;
    case 'fx_VIENTO': A.noise(t, 0.6, 0.25, null, { filter: 'bandpass', f0: 400, f1: 3000, q: 3 }); break;
    case 'fx_SOMBRA': A.osc('sawtooth', 70, t, 0.6, 0.12, null, { f1: 50 }); A.osc('sawtooth', 73, t, 0.6, 0.12, null, { f1: 52 }); A.noise(t + 0.1, 0.4, 0.12, null, { filter: 'lowpass', f0: 500 }); break;
    case 'fx_LUZ': [1568, 2093, 2637, 3136].forEach((f, i) => A.osc('sine', f, t + i * 0.05, 0.3, 0.06)); break;
    case 'fx_NORMAL': A.noise(t, 0.12, 0.3, null, { filter: 'lowpass', f0: 1500, f1: 200 }); A.osc('square', 150, t, 0.08, 0.1, null, { f1: 70 }); break;
  }
}
