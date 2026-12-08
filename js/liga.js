'use strict';
// =====================================================================
//  LIGA DE EQUIA
//  - El Camino del Laurel sale de Ciudad Concordia hacia el oeste (solo con las 8 medallas: lo vigila Voltan).
//    Canon de piedra antigua, una gruta sin luz y estatuas de antiguos campeones; entrenadores veteranos.
//  - Ciudad Corona, en la meseta del centro de Equia: el palacio de la Liga, la plaza del primer campeon,
//    centro de reposo, tienda y vecinos que hablan del campeon nuevo... del que nadie sabe el nombre.
//  - Dentro: vestibulo y cuatro ALTOS MANDOS uno detras de otro (Hiedra, Marea, Ignar y el lider de TU bando),
//    cada uno en una sala decorada segun el tipo de su equipo; despues, la sala del campeon (Ivo, en secreto
//    durante toda la historia) y la Sala de la Fama. Si pierdes, vuelves al vestibulo y empiezas otra vez.
//  - Las salas se dibujan a medida (map.suelo, map.entidades, map.fx: ver world.js).
// =====================================================================
SOLID.add('Ø');   // casilla solida que no se dibuja (debajo de edificios y estatuas dibujados a medida)

// ---------------------------------------------------------------- musica
Object.assign(SONGS, {
  // Camino del Laurel: marcha heroica
  laurel: { bpm: 132, bass: 'drive', arp: 'updown', pad: true, padVol: 0.022, leadWave: 'square', leadVol: 0.15, lead2Wave: 'pulse25', lead2Vol: 0.07, arpVol: 0.028,
    chords: 'Dm Bb C F Dm Bb Gm A',
    lead: `D5 - - - A5 - - - | Bb5 - - - D6 - - - | C6 - - Bb5 A5 - G5 - | A5 - - - F5 - - - |
           D5 - F5 - A5 - D6 - | D6 - - - Bb5 - F5 - | G5 - Bb5 - D6 - G6 - | E6 - - - C#6 - - - |`,
    lead2: `F4 - - - D5 - - - | D5 - - - F5 - - - | E5 - - - C5 - - - | C5 - - - A4 - - - |
            A4 - - - D5 - - - | F5 - - - D5 - - - | D5 - - - Bb4 - - - | C#5 - - - E5 - - - |`,
    drums: ['x.h.s.h.x.h.s.h.', 'x.h.s.hxx.h.s.ss'] },
  // Ciudad Corona: ciudad real, solemne y luminosa
  corona: { bpm: 100, bass: 'walk', arp: 'up', pad: true, padVol: 0.026, leadWave: 'square', leadVol: 0.13, lead2Wave: 'triangle', lead2Vol: 0.09, arpVol: 0.026,
    chords: 'Eb Bb Cm Ab Eb Bb Ab Bb',
    lead: `G5 - - - Bb5 - Eb6 - | D6 - - - Bb5 - F5 - | G5 - C6 - Eb6 - - - | C6 - - - Ab5 - Eb5 - |
           Bb5 - - - G5 - Eb5 - | F5 - Bb5 - D6 - F6 - | Eb6 - - - C6 - Ab5 - | Bb5 - - - - - . . |`,
    lead2: `Eb5 - - - - - - - | D5 - - - - - - - | Eb5 - - - - - - - | C5 - - - - - - - |
            G4 - - - - - - - | Bb4 - - - - - - - | C5 - - - - - - - | D5 - - - - - - - |`,
    drums: ['k...h...k...h...', 'k...h...k.k.h.s.'] },
  // salas de los altos mandos: tension
  sala: { bpm: 88, bass: 'long', pad: true, padVol: 0.03, leadWave: 'triangle', leadVol: 0.18,
    chords: 'Em Em C C Am Am B B',
    lead: `E5 - - - - - - - | G5 - - - F#5 - - - | E5 - - - - - - - | C5 - - - B4 - - - |
           A4 - - - C5 - - - | E5 - - - A5 - - - | F#5 - - - D#5 - - - | B4 - - - - - . . |`,
    drums: ['k.......k.......', 'k.......k...s...'] },
  // Sala de la Fama
  fama: { bpm: 104, bass: 'long', arp: 'up', pad: true, padVol: 0.032, leadWave: 'square', leadVol: 0.14, lead2Wave: 'triangle', lead2Vol: 0.09, arpVol: 0.028,
    chords: 'C G Am F C G F G',
    lead: `E5 - - - G5 - C6 - | B5 - - - G5 - D5 - | C6 - - - E6 - - - | A5 - - - F5 - C6 - |
           E6 - - - D6 - C6 - | B5 - G5 - B5 - D6 - | C6 - - - A5 - F5 - | G5 - - - - - . . |`,
    lead2: `C5 - - - E5 - - - | D5 - - - B4 - - - | E5 - - - A4 - - - | C5 - - - A4 - - - |
            G5 - - - E5 - - - | D5 - - - G5 - - - | A5 - - - C5 - - - | B4 - - - D5 - - - |`,
    drums: ['c...h...k...h...', 'k...h...k.k.s.s.'] },
});
// ---------------------------------------------------------------- musica de los altos mandos y del campeon
Object.assign(SONGS, {
  // los tres primeros altos mandos: epico y a toda velocidad
  altomando: { bpm: 168, bass: 'drive', arp: 'updown', pad: true, padVol: 0.026, leadWave: 'square', leadVol: 0.15, lead2Wave: 'pulse25', lead2Vol: 0.075, arpVol: 0.03,
    chords: 'Em C D B Em C Am B G D Em C Am Em B B',
    lead: `E5 - G5 - B5 - E6 - | D6 - - C6 B5 - G5 - | A5 - - - F#5 - D5 - | D#5 - F#5 - B5 - D#6 - |
           E6 - - D6 B5 - G5 - | C6 - E6 - G6 - E6 - | A5 - - G5 E5 - C5 - | B4 - D#5 - F#5 - A5 - |
           B5 - - - D6 - - B5 | A5 - - - F#5 - D6 - | G5 - - - E5 - B5 - | C6 - - B5 A5 - G5 - |
           A5 - C6 - E6 - A6 - | G6 - - - E6 - B5 - | D#6 - - - F#6 - - - | B5 - - - - - . . |`,
    lead2: `B4 - - - E5 - - - | G5 - - - E5 - - - | F#5 - - - D5 - - - | B4 - - - F#5 - - - |
            G5 - - - E5 - - - | E5 - - - G5 - - - | E5 - - - C5 - - - | D#5 - - - F#5 - - - |
            D5 - - - G5 - - - | F#5 - - - A5 - - - | B4 - - - G5 - - - | E5 - - - G5 - - - |
            E5 - - - C6 - - - | B5 - - - G5 - - - | B5 - - - D#6 - - - | F#5 - - - - - . . |`,
    drums: ['c.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxs.ssssss'] },
  // el cuarto alto mando: el lider de tu bando (Luz: heroico y luminoso)
  lider_luz: { bpm: 172, bass: 'drive', arp: 'up', pad: true, padWave: 'sawtooth', padVol: 0.018, leadWave: 'square', leadVol: 0.15, lead2Wave: 'pulse25', lead2Vol: 0.075, arpVol: 0.028,
    chords: 'D A Bm G D A G A Bm G D A G A D D',
    lead: `F#5 - A5 - D6 - - - | E6 - - D6 C#6 - A5 - | B5 - - A5 F#5 - D5 - | G5 - B5 - D6 - G6 - |
           F#6 - - E6 D6 - A5 - | C#6 - E6 - A6 - E6 - | D6 - - B5 G5 - B5 - | C#6 - - - E6 - - - |
           D6 - - - F#6 - - - | G6 - - F#6 E6 - D6 - | F#6 - - - A6 - - - | E6 - C#6 - A5 - E6 - |
           D6 - B5 - G5 - B5 - | C#6 - E6 - A5 - C#6 - | D6 - - - A5 - F#5 - | D6 - - - - - . . |`,
    lead2: `D5 - - - F#5 - - - | C#5 - - - E5 - - - | D5 - - - B4 - - - | B4 - - - D5 - - - |
            A5 - - - F#5 - - - | E5 - - - C#5 - - - | B4 - - - D5 - - - | A4 - - - C#5 - - - |
            F#5 - - - B5 - - - | D5 - - - B5 - - - | A5 - - - D6 - - - | C#6 - - - A5 - - - |
            B5 - - - G5 - - - | A5 - - - E5 - - - | F#5 - - - D5 - - - | A5 - - - - - . . |`,
    drums: ['c.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxs.ssssss'] },
  // el cuarto alto mando: el lider de tu bando (Sombra: oscuro y solemne)
  lider_sombra: { bpm: 166, bass: 'drive', arp: 'updown', pad: true, padWave: 'sawtooth', padVol: 0.018, leadWave: 'square', leadVol: 0.15, lead2Wave: 'pulse25', lead2Vol: 0.075, arpVol: 0.028,
    chords: 'Dm Bb Gm A Dm Bb C A Gm Dm Bb A Dm Gm A A',
    lead: `D5 - F5 - A5 - D6 - | F6 - - E6 D6 - Bb5 - | G5 - - Bb5 D6 - G6 - | E6 - - C#6 A5 - E5 - |
           F5 - A5 - D6 - F6 - | F6 - - D6 Bb5 - F5 - | G5 - C6 - E6 - G6 - | E6 - - - C#6 - - - |
           D6 - - Bb5 G5 - D5 - | F5 - - A5 D6 - F6 - | F6 - - - D6 - Bb5 - | C#6 - - E6 A6 - E6 - |
           D6 - F6 - A6 - F6 - | G6 - - F6 D6 - Bb5 - | A5 - C#6 - E6 - G6 - | A6 - - - - - . . |`,
    lead2: `A4 - - - D5 - - - | D5 - - - F5 - - - | D5 - - - Bb4 - - - | C#5 - - - E5 - - - |
            A4 - - - F5 - - - | Bb4 - - - D5 - - - | C5 - - - E5 - - - | A4 - - - C#5 - - - |
            Bb4 - - - D5 - - - | A4 - - - F5 - - - | D5 - - - F5 - - - | E5 - - - C#5 - - - |
            A5 - - - D6 - - - | D6 - - - Bb5 - - - | E5 - - - C#6 - - - | E5 - - - - - . . |`,
    drums: ['c.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxx.hxs.hx', 'x.hxs.hxs.rrssss'] },
  // la sala del campeon antes del combate: solemne, con timbales
  trono: { bpm: 72, bass: 'long', pad: true, padWave: 'sawtooth', padVol: 0.02, leadWave: 'sawtooth', leadVol: 0.07, lead2Wave: 'triangle', lead2Vol: 0.08,
    chords: 'Cm Ab Fm G Cm Ab Db G',
    lead: `C5 - - - - - G4 - | C5 - - - Eb5 - - - | F5 - - - Ab5 - - - | G5 - - - - - - - |
           C6 - - - - - G5 - | Ab5 - - - Eb5 - - - | F5 - - - Db5 - - - | B4 - - - D5 - - - |`,
    lead2: `G4 - - - - - - - | Ab4 - - - - - - - | Ab4 - - - - - - - | G4 - - - - - - - |
            Eb5 - - - - - - - | C5 - - - - - - - | Db5 - - - - - - - | D5 - - - - - - - |`,
    drums: ['t.......t.......', 't.......t...r...', 't.......t.......', 't...t...t.t.rrrr'] },
  // EL CAMPEON: marcha imperial (metales, timbales, redobles)
  campeon: { bpm: 132, bass: 'march', pad: true, padWave: 'sawtooth', padVol: 0.02, leadWave: 'sawtooth', leadVol: 0.1, lead2Wave: 'square', lead2Vol: 0.065,
    chords: 'Cm Cm Ab Bb Cm Cm Fm G Ab Bb Eb Cm Ab Bb G G',
    lead: `C5 - - G4 C5 - Eb5 - | G5 - - - - - F5 Eb5 | Eb5 - - C5 Ab4 - C5 - | D5 - - - Bb4 - - - |
           C5 - - G4 C5 - Eb5 - | G5 - - - C6 - - - | Ab5 - - G5 F5 - Eb5 - | D5 - - - G4 - B4 - |
           C6 - - - Ab5 - Eb5 - | D6 - - - Bb5 - F5 - | Eb6 - - D6 C6 - Bb5 - | C6 - - - G5 - Eb5 - |
           Ab5 - - G5 Ab5 - C6 - | Bb5 - - A5 Bb5 - D6 - | G5 - - - B5 - D6 - | G6 - - - - - . . |`,
    lead2: `G4 - - - Eb4 - - - | Eb5 - - - C5 - - - | C5 - - - Ab4 - - - | F4 - - - D4 - - - |
            G4 - - - Eb4 - - - | Eb5 - - - G5 - - - | F5 - - - C5 - - - | B4 - - - D5 - - - |
            Eb5 - - - C5 - - - | F5 - - - D5 - - - | G5 - - - Eb5 - - - | Eb5 - - - C5 - - - |
            C5 - - - Eb5 - - - | D5 - - - F5 - - - | D5 - - - G5 - - - | B5 - - - - - . . |`,
    drums: ['c..ts..rt...s.ss', 't...s..rt...s.rr', 't...s..rt..ts.ss', 't.t.s.t.ttttrrrr'] },
});

// ---------------------------------------------------------------- Ignar de la Fragua: el herrero del reparto con sus verdes pasados a colores de fragua
// (solo cambian los tonos verdes; piel, pelo y metal se quedan como estan)
(function () {
  const hechos = new WeakMap();
  function fragua(src) {
    let out = hechos.get(src); if (out) return out;
    const [cv, x] = makeCanvas(src.width, src.height); x.drawImage(src, 0, 0);
    try {
      const im = x.getImageData(0, 0, cv.width, cv.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 10) continue;
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dd = mx - mn;
        if (dd < 0.08) continue;
        let h = mx === r ? ((g - b) / dd) % 6 : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; if (h < 0) h += 360;
        if (h < 65 || h > 175) continue;   // solo los verdes
        const s = dd / (1 - Math.abs(2 * l - 1)), nh = 8 + (h - 65) / 110 * 26, C = (1 - Math.abs(2 * l - 1)) * Math.min(1, s * 1.15), X = C * (1 - Math.abs((nh / 60) % 2 - 1)), m = l - C / 2;
        const [rr, gg, bb] = nh < 60 ? [C, X, 0] : [X, C, 0];
        d[i] = Math.round((rr + m) * 255); d[i + 1] = Math.round((gg + m) * 255); d[i + 2] = Math.round((bb + m) * 255);
      }
      x.putImageData(im, 0, 0);
    } catch (e) { }
    hechos.set(src, cv); return cv;
  }
  const npi = npcImage;
  npcImage = function (id, kind, dir, walk) { if (id === 'ignar_fragua') { const s = npi('voltan', kind, dir, walk); return s ? fragua(s) : null; } return npi(id, kind, dir, walk); };
  // (no se registra en NPC_INFO: no tiene carpeta propia, se pinta a partir de la del herrero)
})();
// ---------------------------------------------------------------- utilidades de dibujo
const LG = {
  rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; },
  a(h, al) { const [r, g, b] = LG.rgb(h); return 'rgba(' + r + ',' + g + ',' + b + ',' + al + ')'; },
  mix(h1, h2, t) { const a = LG.rgb(h1), b = LG.rgb(h2); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); },
  glow(c, x, y, r, h, al) { r = Math.max(1, r); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, LG.a(h, al)); g.addColorStop(0.45, LG.a(h, al * 0.4)); g.addColorStop(1, LG.a(h, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); },
  // simbolo de cada tipo (hoja, gota, llama, sol, luna, corona...)
  glifo(c, tipo, x, y, r, col) {
    c.save(); c.translate(x, y); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = Math.max(1, r * 0.14); c.lineCap = 'round';
    switch (tipo) {
      case 'PLANTA': c.beginPath(); c.moveTo(0, r); c.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.6, -r * 0.9, 0, -r); c.bezierCurveTo(r * 0.6, -r * 0.9, r * 1.1, r * 0.2, 0, r); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.moveTo(0, r); c.lineTo(0, -r * 0.6); c.stroke(); break;
      case 'AGUA': c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.3, -r * 0.4, r * 0.85, r * 0.05, r * 0.85, r * 0.35); c.arc(0, r * 0.35, r * 0.85, 0, Math.PI); c.bezierCurveTo(-r * 0.85, r * 0.05, -r * 0.3, -r * 0.4, 0, -r); c.fill(); break;
      case 'FUEGO': c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.2, -r * 0.4, r * 0.9, -r * 0.2, r * 0.7, r * 0.4); c.quadraticCurveTo(r * 0.5, r, 0, r); c.quadraticCurveTo(-r * 0.5, r, -r * 0.7, r * 0.4); c.bezierCurveTo(-r * 0.8, 0, -r * 0.3, -r * 0.2, -r * 0.25, -r * 0.55); c.quadraticCurveTo(-r * 0.05, -r * 0.3, 0, -r); c.fill(); break;
      case 'LUZ': for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); c.lineTo(Math.cos(a) * r * (i % 2 ? 0.85 : 1.05), Math.sin(a) * r * (i % 2 ? 0.85 : 1.05)); c.stroke(); }
        c.beginPath(); c.arc(0, 0, r * 0.45, 0, 7); c.fill(); break;
      case 'SOMBRA': c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(r * 0.38, -r * 0.22, r * 0.78, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
        for (const [sx, sy] of [[0.55, 0.45], [0.75, -0.55], [0.2, 0.85]]) c.fillRect(sx * r - 1, sy * r - 1, 2, 2); break;
      default: {   // corona (campeon / Liga)
        c.beginPath(); c.moveTo(-r, r * 0.55); c.lineTo(-r, -r * 0.35); c.lineTo(-r * 0.5, r * 0.1); c.lineTo(0, -r * 0.7); c.lineTo(r * 0.5, r * 0.1); c.lineTo(r, -r * 0.35); c.lineTo(r, r * 0.55); c.closePath(); c.fill();
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-r, r * 0.3, r * 2, r * 0.25);
        c.fillStyle = '#ffffff'; for (const px of [-r, 0, r]) { c.beginPath(); c.arc(px, px === 0 ? -r * 0.75 : -r * 0.4, r * 0.14, 0, 7); c.fill(); }
      }
    }
    c.restore();
  },
  llama(c, x, y, s, col, t, seed = 0) {
    const f = 0.85 + Math.sin(t * 11 + seed) * 0.12 + Math.sin(t * 17 + seed * 2) * 0.06;
    LG.glow(c, x, y - s * 0.6, s * 2.4, col, 0.35);
    c.fillStyle = LG.a(col, 0.95); c.beginPath(); c.moveTo(x - s * 0.55, y); c.quadraticCurveTo(x - s * 0.7, y - s * 0.9 * f, x + Math.sin(t * 7 + seed) * s * 0.2, y - s * 1.7 * f); c.quadraticCurveTo(x + s * 0.7, y - s * 0.9 * f, x + s * 0.55, y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,250,220,0.9)'; c.beginPath(); c.moveTo(x - s * 0.25, y); c.quadraticCurveTo(x - s * 0.3, y - s * 0.6 * f, x, y - s * 0.95 * f); c.quadraticCurveTo(x + s * 0.3, y - s * 0.6 * f, x + s * 0.25, y); c.closePath(); c.fill();
  },
};

// ---------------------------------------------------------------- temas de las salas
const SALA_TEMA = {
  PLANTA: { n: 'Invernadero', suelo: ['#2c4a2a', '#34562f'], junta: '#1a2e18', alfombra: '#2c6e36', ribete: '#d8b450', pared: '#24321e', pared2: '#34482a', moldura: '#8a6a3a', pilar: ['#4a3420', '#6e4e2e', '#9a764a'], fondo: ['#040e06', '#0f2a14'], luz: '#a8ff94', acento: '#5fd35f', antorcha: '#9cff6a' },
  AGUA: { n: 'Acuario', suelo: ['#163a5a', '#1b4568'], junta: '#0c2238', alfombra: '#1c4f96', ribete: '#9fe0ff', pared: '#0e2238', pared2: '#173452', moldura: '#4aa0c8', pilar: ['#24506e', '#36708e', '#82c6dc'], fondo: ['#010814', '#061c38'], luz: '#8fe4ff', acento: '#3fa7ff', antorcha: '#7fd8ff' },
  FUEGO: { n: 'Fragua', suelo: ['#2a1c1a', '#32221e'], junta: '#0e0806', alfombra: '#7e1a12', ribete: '#ffb030', pared: '#261210', pared2: '#3a1c14', moldura: '#c0562a', pilar: ['#2a201e', '#40322e', '#665046'], fondo: ['#100303', '#280805'], luz: '#ffb060', acento: '#ff6b35', antorcha: '#ff8a30' },
  LUZ: { n: 'Catedral del Alba', suelo: ['#e6dfcb', '#f2ede0'], junta: '#c8b47e', alfombra: '#c99a2e', ribete: '#fff3c0', pared: '#d4c8a6', pared2: '#e8dfc2', moldura: '#c9a24a', pilar: ['#cfc2a0', '#ece3c6', '#fffaf0'], fondo: ['#241c0c', '#4a3a16'], luz: '#fff4c4', acento: '#ffd166', antorcha: '#ffe680', claro: true },
  SOMBRA: { n: 'Santuario del Eclipse', suelo: ['#1b152e', '#231b3a'], junta: '#0c0818', alfombra: '#46288a', ribete: '#b48aff', pared: '#140f26', pared2: '#20183a', moldura: '#6e50b6', pilar: ['#261e40', '#362c5a', '#5a4a8a'], fondo: ['#03020a', '#110a22'], luz: '#c8a0ff', acento: '#9a5cff', antorcha: '#b070ff' },
  CAMPEON: { n: 'Sala del Campeón', suelo: ['#1c1622', '#e6dcc4'], junta: '#9a7a32', alfombra: '#9a1626', ribete: '#ffd166', pared: '#241418', pared2: '#361e24', moldura: '#d4af37', pilar: ['#9a7430', '#d4af37', '#fff0a0'], fondo: ['#080306', '#240a12'], luz: '#ffe8a0', acento: '#ffd166', antorcha: '#ffd27a', ajedrez: true },
  FAMA: { n: 'Sala de la Fama', suelo: ['#e8dcc0', '#f6eedc'], junta: '#c8a85a', alfombra: '#2a3a8a', ribete: '#ffd166', pared: '#e2d4b0', pared2: '#f0e6cc', moldura: '#d4af37', pilar: ['#c8a040', '#e8c860', '#fff4c0'], fondo: ['#1a1406', '#3a2a0c'], luz: '#fff0b0', acento: '#ffd166', antorcha: '#ffe680', claro: true },
  VESTIBULO: { n: 'Vestíbulo', suelo: ['#d8d0c0', '#ebe5d8'], junta: '#a8946a', alfombra: '#23356e', ribete: '#ffd166', pared: '#2a2440', pared2: '#3a3258', moldura: '#d4af37', pilar: ['#bfb39a', '#dcd2bc', '#f6f0e2'], fondo: ['#06040e', '#16102a'], luz: '#ffe8a0', acento: '#ffd166', antorcha: '#ffd27a', claro: true },
};
// el tema de la sala del lider (tu bando)
const temaLider = () => (Game.faction() === 'LUZ' ? 'LUZ' : 'SOMBRA');

// ---------------------------------------------------------------- dibujo de una sala (21 x 15 casillas)
const Sala = {
  cache: {}, parts: {},
  // capa fija: suelo, alfombra, emblema, estrado, paredes (se pinta una vez y se guarda)
  fija(key, T, tipo, w, h) {
    const K = typeof SS !== 'undefined' ? SS : 2, ck = key + '@' + K;
    if (this.cache[ck]) return this.cache[ck];
    const [cv, c] = makeCanvas(w * TS * K, h * TS * K); c.scale(K, K); c.imageSmoothingEnabled = true;
    const r = RNG(hashStr(key)), PW = w * TS, PH = h * TS, cx = PW / 2;
    // suelo
    for (let ty = 3; ty < h - 1; ty++) for (let tx = 1; tx < w - 1; tx++) {
      const x = tx * TS, y = ty * TS, alt = (tx + ty) % 2;
      c.fillStyle = T.ajedrez ? (alt ? T.suelo[0] : T.suelo[1]) : LG.mix(T.suelo[alt], T.junta, r() * 0.12);
      c.fillRect(x, y, TS, TS);
      c.fillStyle = LG.a(T.junta, T.ajedrez ? 0.9 : 0.55); c.fillRect(x, y, TS, 0.6); c.fillRect(x, y, 0.6, TS);
      if (tipo === 'PLANTA' && r() < 0.35) { c.fillStyle = LG.a('#5a8a3a', 0.35 + r() * 0.2); c.beginPath(); c.ellipse(x + r() * 16, y + r() * 16, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); c.fill(); if (r() < 0.3) { c.fillStyle = r() < 0.5 ? '#ffd8e8' : '#fff4a0'; c.fillRect(x + r() * 14, y + r() * 14, 1.2, 1.2); } }
      if (tipo === 'AGUA') { c.strokeStyle = LG.a('#8fd8ff', 0.12); c.lineWidth = 0.6; c.beginPath(); for (let u = 0; u <= 16; u += 2) c.lineTo(x + u, y + 8 + Math.sin(u * 0.5 + tx) * 1.5); c.stroke(); }
      if (tipo === 'FUEGO' && r() < 0.5) { c.strokeStyle = '#0a0404'; c.lineWidth = 0.8; c.beginPath(); let px = x + r() * 16, py = y + r() * 16; c.moveTo(px, py); for (let k = 0; k < 3; k++) { px += (r() - 0.5) * 10; py += (r() - 0.5) * 10; c.lineTo(px, py); } c.stroke(); }
      if ((tipo === 'LUZ' || tipo === 'FAMA' || tipo === 'VESTIBULO') && r() < 0.5) { c.strokeStyle = LG.a('#a89a80', 0.25); c.lineWidth = 0.5; c.beginPath(); c.moveTo(x + r() * 16, y); c.quadraticCurveTo(x + r() * 16, y + 8, x + r() * 16, y + 16); c.stroke(); }
      if (tipo === 'SOMBRA' && r() < 0.6) { c.fillStyle = LG.a('#d8c8ff', 0.25 + r() * 0.4); c.fillRect(x + r() * 15, y + r() * 15, 0.8, 0.8); }
    }
    // cenefa dorada alrededor del suelo
    c.strokeStyle = LG.a(T.ribete, 0.55); c.lineWidth = 1; c.strokeRect(TS + 2, 3 * TS + 2, PW - 2 * TS - 4, (h - 4) * TS - 4);
    // alfombra desde la entrada hasta el estrado
    const ax = cx - 22, aw = 44;
    c.fillStyle = T.alfombra; c.fillRect(ax, 3 * TS, aw, PH - 4 * TS);
    c.fillStyle = LG.mix(T.alfombra, '#000000', 0.25); c.fillRect(ax + 4, 3 * TS, 2, PH - 4 * TS); c.fillRect(ax + aw - 6, 3 * TS, 2, PH - 4 * TS);
    c.fillStyle = T.ribete; c.fillRect(ax, 3 * TS, 2, PH - 4 * TS); c.fillRect(ax + aw - 2, 3 * TS, 2, PH - 4 * TS);
    for (let y = 6 * TS + 6; y < PH - TS - 4; y += 14) { c.fillStyle = LG.a(T.ribete, 0.55); c.beginPath(); c.moveTo(cx, y - 4); c.lineTo(cx + 4, y); c.lineTo(cx, y + 4); c.lineTo(cx - 4, y); c.closePath(); c.fill(); }
    // emblema en el suelo
    const ey = 9.6 * TS;
    c.fillStyle = LG.a(T.junta, 0.6); c.beginPath(); c.arc(cx, ey, 30, 0, 7); c.fill();
    c.strokeStyle = T.ribete; c.lineWidth = 2; c.beginPath(); c.arc(cx, ey, 28, 0, 7); c.stroke();
    c.lineWidth = 0.8; c.beginPath(); c.arc(cx, ey, 24, 0, 7); c.stroke();
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.beginPath(); c.moveTo(cx + Math.cos(a) * 24, ey + Math.sin(a) * 24); c.lineTo(cx + Math.cos(a) * 28, ey + Math.sin(a) * 28); c.stroke(); }
    c.fillStyle = LG.a(T.acento, 0.3); c.beginPath(); c.arc(cx, ey, 23, 0, 7); c.fill();
    LG.glifo(c, tipo, cx, ey, 13, LG.a(T.ribete, 0.95));
    // estrado (filas 3 a 5)
    const dx0 = 6.5 * TS, dx1 = PW - 6.5 * TS, dy0 = 3 * TS, dy1 = 6 * TS;
    c.fillStyle = LG.mix(T.suelo[1], T.pared2, 0.35); c.fillRect(dx0, dy0, dx1 - dx0, dy1 - dy0 - 6);
    c.fillStyle = LG.mix(T.suelo[0], '#000000', 0.35); c.fillRect(dx0, dy1 - 6, dx1 - dx0, 3); c.fillStyle = LG.mix(T.suelo[0], '#000000', 0.5); c.fillRect(dx0 + 3, dy1 - 3, dx1 - dx0 - 6, 3);
    c.strokeStyle = T.ribete; c.lineWidth = 1; c.strokeRect(dx0 + 0.5, dy0 + 0.5, dx1 - dx0 - 1, dy1 - dy0 - 6);
    c.fillStyle = T.alfombra; c.fillRect(ax, dy0, aw, dy1 - dy0 - 6); c.fillStyle = T.ribete; c.fillRect(ax, dy0, 2, dy1 - dy0 - 6); c.fillRect(ax + aw - 2, dy0, 2, dy1 - dy0 - 6);
    // paredes laterales e inferior
    for (const wx of [0, PW - TS]) {
      const g = c.createLinearGradient(wx, 0, wx + TS, 0); g.addColorStop(0, wx ? T.pared2 : T.pared); g.addColorStop(1, wx ? T.pared : T.pared2);
      c.fillStyle = g; c.fillRect(wx, 3 * TS, TS, PH - 3 * TS);
      c.fillStyle = T.moldura; c.fillRect(wx ? wx : TS - 2, 3 * TS, 2, PH - 4 * TS);
      for (let y = 4 * TS; y < PH - TS; y += 2 * TS) { c.fillStyle = LG.a('#000000', 0.25); c.fillRect(wx + 3, y, TS - 6, TS + 8); c.strokeStyle = LG.a(T.moldura, 0.6); c.lineWidth = 0.6; c.strokeRect(wx + 3.5, y + 0.5, TS - 7, TS + 7); }
    }
    { const g = c.createLinearGradient(0, PH - TS, 0, PH); g.addColorStop(0, T.pared2); g.addColorStop(1, T.pared); c.fillStyle = g; c.fillRect(0, PH - TS, PW, TS); c.fillStyle = T.moldura; c.fillRect(0, PH - TS, PW, 2);
      c.fillStyle = LG.mix(T.pared, '#000000', 0.4); c.beginPath(); c.moveTo(cx - 14, PH); c.lineTo(cx - 14, PH - 8); c.quadraticCurveTo(cx, PH - 16, cx + 14, PH - 8); c.lineTo(cx + 14, PH); c.fill(); }
    // pared del fondo (filas 0 a 2)
    { const g = c.createLinearGradient(0, 0, 0, 3 * TS); g.addColorStop(0, T.pared); g.addColorStop(1, T.pared2); c.fillStyle = g; c.fillRect(0, 0, PW, 3 * TS);
      for (let y = 6; y < 3 * TS - 4; y += 8) for (let x = ((y / 8) % 2) * 12; x < PW; x += 24) { c.strokeStyle = LG.a('#000000', T.claro ? 0.08 : 0.25); c.lineWidth = 0.5; c.strokeRect(x + 0.5, y + 0.5, 24, 8); }
      c.fillStyle = T.moldura; c.fillRect(0, 2, PW, 2); c.fillRect(0, 3 * TS - 4, PW, 3); c.fillStyle = LG.a('#000000', 0.3); c.fillRect(0, 3 * TS - 1, PW, 1); }
    this.paredTipo(c, T, tipo, PW, r);
    // arco central (la puerta a la siguiente sala)
    c.fillStyle = LG.mix(T.pared, '#000000', 0.55); c.beginPath(); c.moveTo(cx - 14, 3 * TS); c.lineTo(cx - 14, 14); c.quadraticCurveTo(cx, -2, cx + 14, 14); c.lineTo(cx + 14, 3 * TS); c.fill();
    c.strokeStyle = T.moldura; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 16, 3 * TS); c.lineTo(cx - 16, 14); c.quadraticCurveTo(cx, -4, cx + 16, 14); c.lineTo(cx + 16, 3 * TS); c.stroke();
    c.strokeStyle = T.ribete; c.lineWidth = 1; c.stroke();
    // estandartes del tipo a los lados del arco
    for (const bx of [cx - 72, cx + 52]) {
      c.fillStyle = LG.mix(T.alfombra, '#000000', 0.15); c.beginPath(); c.moveTo(bx, 6); c.lineTo(bx + 20, 6); c.lineTo(bx + 20, 38); c.lineTo(bx + 10, 44); c.lineTo(bx, 38); c.closePath(); c.fill();
      c.strokeStyle = T.ribete; c.lineWidth = 1; c.stroke(); c.fillStyle = T.moldura; c.fillRect(bx - 2, 4, 24, 3);
      LG.glifo(c, tipo, bx + 10, 22, 7, T.ribete);
    }
    return (this.cache[ck] = cv);
  },
  // lo propio de cada tipo en la pared del fondo
  paredTipo(c, T, tipo, PW, r) {
    const cx = PW / 2;
    if (tipo === 'PLANTA') {
      for (const [x0, x1] of [[20, cx - 82], [cx + 82, PW - 20]]) {
        const g = c.createLinearGradient(0, 6, 0, 44); g.addColorStop(0, 'rgba(190,255,200,0.55)'); g.addColorStop(1, 'rgba(90,160,90,0.35)'); c.fillStyle = g; c.fillRect(x0, 8, x1 - x0, 34);
        c.strokeStyle = '#3a2a18'; c.lineWidth = 1.5; c.strokeRect(x0, 8, x1 - x0, 34); for (let x = x0 + 12; x < x1; x += 12) { c.beginPath(); c.moveTo(x, 8); c.lineTo(x, 42); c.stroke(); } c.beginPath(); c.moveTo(x0, 25); c.lineTo(x1, 25); c.stroke();
      }
      for (let i = 0; i < 16; i++) { const x = 8 + r() * (PW - 16), L = 10 + r() * 30; c.strokeStyle = LG.a('#3e8a3a', 0.9); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + (r() - 0.5) * 10, L / 2, x + (r() - 0.5) * 6, L); c.stroke();
        for (let k = 4; k < L; k += 5) { c.fillStyle = r() < 0.5 ? '#5fd35f' : '#3a9a3a'; c.beginPath(); c.ellipse(x + (r() - 0.5) * 6, k, 2.4, 1.2, r() * 3, 0, 7); c.fill(); } }
    } else if (tipo === 'AGUA') {
      for (const [x0, x1] of [[18, cx - 80], [cx + 80, PW - 18]]) {
        const g = c.createLinearGradient(0, 6, 0, 44); g.addColorStop(0, '#2a8ad0'); g.addColorStop(1, '#0a2a5a'); c.fillStyle = g; c.fillRect(x0, 7, x1 - x0, 36);
        c.fillStyle = '#c8b888'; c.beginPath(); c.moveTo(x0, 43); for (let x = x0; x <= x1; x += 6) c.lineTo(x, 39 + Math.sin(x) * 1.5); c.lineTo(x1, 43); c.fill();
        for (let i = 0; i < 6; i++) { const sx = x0 + 6 + r() * (x1 - x0 - 12); c.strokeStyle = r() < 0.5 ? '#3aa860' : '#2a8a70'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx, 42); c.quadraticCurveTo(sx + 4, 32, sx - 2, 22 + r() * 8); c.stroke(); }
        c.fillStyle = '#ff8a7a'; c.beginPath(); c.arc(x0 + 10, 40, 3, Math.PI, 0); c.fill();
        c.strokeStyle = '#9fe0ff'; c.lineWidth = 2; c.strokeRect(x0, 7, x1 - x0, 36); c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.moveTo(x0 + 4, 9); c.lineTo(x0 + 18, 9); c.lineTo(x0 + 6, 41); c.lineTo(x0 + 2, 41); c.fill();
      }
    } else if (tipo === 'FUEGO') {
      for (let i = 0; i < 26; i++) { c.fillStyle = LG.a('#0a0404', 0.5); const x = r() * PW, y = 6 + r() * 36; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 3); c.lineTo(x + 2, y + 7); c.fill(); }
      for (const nx of [cx - 108, cx + 92]) { c.fillStyle = '#0a0302'; c.fillRect(nx, 4, 16, 42); c.strokeStyle = T.moldura; c.lineWidth = 1.5; c.strokeRect(nx, 4, 16, 42); }
    } else if (tipo === 'LUZ' || tipo === 'FAMA' || tipo === 'VESTIBULO') {
      for (const wx of [cx - 120, cx - 96, cx + 86, cx + 110]) {
        c.fillStyle = '#5a4a28'; c.beginPath(); c.moveTo(wx, 44); c.lineTo(wx, 14); c.quadraticCurveTo(wx + 6, 2, wx + 12, 14); c.lineTo(wx + 12, 44); c.fill();
        const cols = tipo === 'VESTIBULO' ? ['#6a8ad8', '#ffd166', '#c86a8a', '#7ac08a'] : ['#ffd166', '#ffb060', '#fff4c0', '#8ac8ff'];
        for (let y = 14; y < 44; y += 5) for (let k = 0; k < 2; k++) { c.fillStyle = cols[(y / 5 + k + Math.floor(wx)) % cols.length]; c.fillRect(wx + 1.5 + k * 4.5, y, 4, 4); }
      }
      // roseton sobre el arco
      c.fillStyle = '#5a4a28'; c.beginPath(); c.arc(cx, 18, 17, 0, 7); c.fill();
      for (let i = 0; i < 12; i++) { c.fillStyle = ['#ffd166', '#ff9a5a', '#fff4c0', '#8ac8ff'][i % 4]; c.beginPath(); c.moveTo(cx, 18); c.arc(cx, 18, 15, i * Math.PI / 6, (i + 1) * Math.PI / 6 - 0.08); c.fill(); }
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(cx, 18, 5, 0, 7); c.fill();
    } else if (tipo === 'SOMBRA') {
      for (let i = 0; i < 40; i++) { c.fillStyle = LG.a('#e8d8ff', 0.3 + r() * 0.6); c.fillRect(r() * PW, 4 + r() * 38, 0.8, 0.8); }
      for (const mx of [cx - 96, cx + 96]) { c.fillStyle = '#0a0816'; c.beginPath(); c.arc(mx, 24, 15, 0, 7); c.fill(); c.strokeStyle = T.moldura; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#e8dcff'; c.beginPath(); c.arc(mx, 24, 11, 0, 7); c.fill(); c.fillStyle = '#0a0816'; c.beginPath(); c.arc(mx + 5, 21, 10, 0, 7); c.fill(); }
    } else if (tipo === 'CAMPEON') {
      for (const [x0, x1] of [[16, cx - 70], [cx + 70, PW - 16]]) {   // cortinas
        for (let x = x0; x < x1; x += 6) { const g = c.createLinearGradient(x, 0, x + 6, 0); g.addColorStop(0, '#5a0a14'); g.addColorStop(0.5, '#b01a2a'); g.addColorStop(1, '#5a0a14'); c.fillStyle = g; c.fillRect(x, 4, 6, 42); }
        c.fillStyle = T.moldura; c.fillRect(x0, 4, x1 - x0, 3);
      }
      c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(cx, 16, 16, 0, 7); c.fill(); LG.glifo(c, 'CAMPEON', cx, 15, 10, '#ffd166');
    }
  },
  // fondo de la pantalla alrededor de la sala
  fondo(c, T, tipo, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.fondo[0]); g.addColorStop(1, T.fondo[1]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    c.globalAlpha = 0.5;
    for (let i = 0; i < 40; i++) { const x = (i * 97 + t * (tipo === 'AGUA' ? 0 : 3)) % W, y = (i * 53 + (tipo === 'AGUA' ? -t * 10 : tipo === 'FUEGO' ? -t * 14 : t * 2)) % H; c.fillStyle = LG.a(T.luz, 0.25 + 0.25 * Math.sin(t * 2 + i)); c.fillRect((x + W) % W, (y + H) % H, 1, 1); }
    c.globalAlpha = 1;
  },
  // pilar como entidad (para que tape a quien esta detras)
  pilar(c, T, tipo, X, Y, t, i) {
    const p = T.pilar, bx = X + 2, bw = 12, top = Y - 30;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(X + 8, Y + 15, 10, 3, 0, 0, 7); c.fill();
    c.fillStyle = p[0]; c.fillRect(X, Y + 8, 16, 7); c.fillStyle = p[1]; c.fillRect(X, Y + 7, 16, 2);
    const g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, p[0]); g.addColorStop(0.35, p[2]); g.addColorStop(0.7, p[1]); g.addColorStop(1, p[0]);
    c.fillStyle = g; c.fillRect(bx, top + 4, bw, Y + 7 - top - 4);
    c.strokeStyle = LG.a('#000000', 0.18); c.lineWidth = 0.5; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(bx + k * 3, top + 5); c.lineTo(bx + k * 3, Y + 7); c.stroke(); }
    c.fillStyle = p[1]; c.fillRect(X - 1, top, 18, 5); c.fillStyle = T.moldura; c.fillRect(X - 1, top + 4, 18, 1.5);
    // remate segun el tipo
    const mx = X + 8;
    if (tipo === 'PLANTA') { c.fillStyle = '#6a4a2a'; c.fillRect(mx - 5, top - 5, 10, 5); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45 + Math.sin(t * 1.5 + i + k) * 0.06; c.fillStyle = k % 2 ? '#5fd35f' : '#3a9a3a'; c.beginPath(); c.ellipse(mx + Math.cos(a) * 6, top - 6 + Math.sin(a) * 6, 4.5, 1.8, a, 0, 7); c.fill(); } c.fillStyle = '#ffd8e8'; c.beginPath(); c.arc(mx, top - 10, 1.6, 0, 7); c.fill(); }
    else if (tipo === 'AGUA') { c.fillStyle = '#e8d8c0'; c.beginPath(); c.moveTo(mx - 7, top); c.quadraticCurveTo(mx, top - 12, mx + 7, top); c.closePath(); c.fill(); c.strokeStyle = '#b8a080'; c.lineWidth = 0.6; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(mx, top - 1); c.lineTo(mx + k * 3, top - 9 + Math.abs(k)); c.stroke(); } LG.glow(c, mx, top - 6, 10, '#8fe4ff', 0.4 + 0.2 * Math.sin(t * 2 + i)); }
    else if (tipo === 'FUEGO') { c.fillStyle = '#2a201e'; c.fillRect(mx - 6, top - 3, 12, 3); LG.llama(c, mx, top - 3, 5, '#ff8a30', t, i * 1.7); }
    else if (tipo === 'LUZ' || tipo === 'FAMA' || tipo === 'VESTIBULO') { LG.glow(c, mx, top - 6, 14, '#fff4c4', 0.55 + 0.15 * Math.sin(t * 2 + i)); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(mx, top - 6 + Math.sin(t * 2 + i) * 1.2, 3.5, 0, 7); c.fill(); }
    else if (tipo === 'SOMBRA') { c.fillStyle = '#1a1430'; c.fillRect(mx - 5, top - 3, 10, 3); LG.llama(c, mx, top - 3, 4.5, '#b070ff', t, i * 1.3); }
    else { c.fillStyle = '#ffd166'; LG.glifo(c, 'CAMPEON', mx, top - 6, 5, '#ffd166'); LG.glow(c, mx, top - 6, 12, '#ffe8a0', 0.3 + 0.15 * Math.sin(t * 3 + i)); }
  },
  // lo que se mueve: puerta, antorchas, peces, lava, brillos (debajo de los personajes)
  vivo(c, T, tipo, PW, PH, t, abierta) {
    const cx = PW / 2;
    // puerta a la siguiente sala
    if (abierta) { const g = c.createLinearGradient(0, 0, 0, 3 * TS); g.addColorStop(0, LG.a('#ffffff', 0.95)); g.addColorStop(1, LG.a(T.luz, 0.5)); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 13, 3 * TS); c.lineTo(cx - 13, 14); c.quadraticCurveTo(cx, -1, cx + 13, 14); c.lineTo(cx + 13, 3 * TS); c.fill(); LG.glow(c, cx, 3 * TS + 6, 34, T.luz, 0.5 + 0.1 * Math.sin(t * 3)); }
    else { LG.glow(c, cx, 26, 16, T.acento, 0.35 + 0.15 * Math.sin(t * 2)); c.strokeStyle = LG.a(T.acento, 0.8); c.lineWidth = 1; c.beginPath(); c.arc(cx, 26, 8, 0, 7); c.stroke(); LG.glifo(c, tipo === 'FAMA' ? 'CAMPEON' : tipo, cx, 26, 5, LG.a(T.ribete, 0.9)); for (let y = 12; y < 3 * TS; y += 5) { c.fillStyle = LG.a(T.moldura, 0.5); c.fillRect(cx - 12, y, 24, 1); } }
    // antorchas de las paredes laterales
    for (let y = 4 * TS + 4; y < PH - TS; y += 2 * TS) for (const x of [8, PW - 8]) { c.fillStyle = T.moldura; c.fillRect(x - 2, y + 4, 4, 3); LG.llama(c, x, y + 4, 3, T.antorcha, t, x + y); }
    // braseros a los lados del estrado
    for (const bx of [6 * TS + 8, PW - 6 * TS - 8]) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(bx, 3 * TS + 14, 8, 3, 0, 0, 7); c.fill(); c.fillStyle = T.pilar[0]; c.fillRect(bx - 3, 3 * TS + 4, 6, 10); c.fillStyle = T.moldura; c.fillRect(bx - 6, 3 * TS + 2, 12, 3); LG.llama(c, bx, 3 * TS + 2, 5, T.antorcha, t, bx); }
    if (tipo === 'AGUA') {
      for (let i = 0; i < 5; i++) { const side = i % 2, x0 = side ? cx + 80 : 18, x1 = side ? PW - 18 : cx - 80, w = x1 - x0, fx = x0 + ((t * (8 + i * 3) + i * 40) % (w + 20)) - 10, fy = 14 + i * 5;
        if (fx < x0 + 2 || fx > x1 - 6) continue; c.fillStyle = ['#ffb030', '#ff7a8a', '#9fe0ff', '#ffe066', '#7cf29a'][i]; c.beginPath(); c.ellipse(fx, fy, 3.2, 1.6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(fx - 3, fy); c.lineTo(fx - 6, fy - 2); c.lineTo(fx - 6, fy + 2); c.fill(); }
      for (let i = 0; i < 10; i++) { const x = (i * 33 + Math.sin(t + i) * 6) % PW, y = 3 * TS + ((i * 47 + t * 12) % (PH - 4 * TS)); c.fillStyle = LG.a('#bfeaff', 0.08); c.beginPath(); c.ellipse(x, y, 14, 4, 0, 0, 7); c.fill(); }
    }
    if (tipo === 'FUEGO') {
      for (const nx of [cx - 108, cx + 92]) { for (let y = 4; y < 46; y += 3) { const k = ((y + t * 30) % 12) / 12; c.fillStyle = LG.mix('#ff4010', '#ffd060', k); c.fillRect(nx + 2 + Math.sin(y * 0.4 + t * 3) * 1.5, y, 12, 3); } LG.glow(c, nx + 8, 40, 26, '#ff6a20', 0.4); }
      const pulse = 0.35 + 0.25 * Math.sin(t * 2.2);
      for (let i = 0; i < 14; i++) { const x = 24 + (i * 89) % (PW - 48), y = 3 * TS + 10 + (i * 53) % (PH - 5 * TS); LG.glow(c, x, y, 7, '#ff5a1a', pulse * (0.5 + (i % 3) * 0.25)); }
    }
    if (tipo === 'LUZ' || tipo === 'FAMA' || tipo === 'VESTIBULO') LG.glow(c, cx, 18, 34, '#fff4c4', 0.25 + 0.12 * Math.sin(t * 1.5));
    if (tipo === 'SOMBRA') { for (const mx of [cx - 96, cx + 96]) LG.glow(c, mx, 24, 22, '#c8a0ff', 0.2 + 0.1 * Math.sin(t + mx)); }
    if (tipo === 'CAMPEON') { LG.glow(c, cx, 16, 30, '#ffd166', 0.3 + 0.1 * Math.sin(t * 2)); }
  },
  // particulas y luces encima de todo
  encima(c, T, tipo, PW, PH, t, key) {
    const P = this.parts[key] = this.parts[key] || [];
    const nueva = () => {
      const p = { x: 20 + Math.random() * (PW - 40), y: 3 * TS + Math.random() * (PH - 4 * TS), t: 0, vida: 3 + Math.random() * 3, s: Math.random() };
      if (tipo === 'PLANTA') { p.y = 3 * TS; p.vx = (Math.random() - 0.5) * 6; p.vy = 8 + Math.random() * 6; }
      else if (tipo === 'AGUA') { p.y = PH - TS - Math.random() * 40; p.vx = 0; p.vy = -10 - Math.random() * 8; }
      else if (tipo === 'FUEGO') { p.vx = (Math.random() - 0.5) * 4; p.vy = -12 - Math.random() * 10; }
      else if (tipo === 'SOMBRA') { p.vx = (Math.random() - 0.5) * 3; p.vy = -3; }
      else { p.vx = (Math.random() - 0.5) * 3; p.vy = -4 - Math.random() * 3; }
      return p;
    };
    const dt = Math.min(0.05, Math.max(0, t - (P.last || t))); P.last = t;
    while (P.length < 28) P.push(nueva());
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; p.x += (p.vx + Math.sin(t * 1.3 + p.s * 9) * (tipo === 'PLANTA' ? 6 : 1.5)) * dt; p.y += p.vy * dt;
      if (p.t > p.vida || p.y < 0 || p.y > PH) { P[i] = nueva(); continue; }
      const a = Math.sin(Math.min(1, p.t / p.vida) * Math.PI);
      if (tipo === 'PLANTA') { c.fillStyle = LG.a(p.s < 0.5 ? '#7cd860' : '#c8e870', a * 0.9); c.save(); c.translate(p.x, p.y); c.rotate(t * 2 + p.s * 6); c.beginPath(); c.ellipse(0, 0, 2.2, 1, 0, 0, 7); c.fill(); c.restore(); }
      else if (tipo === 'AGUA') { c.strokeStyle = LG.a('#cff4ff', a * 0.7); c.lineWidth = 0.6; c.beginPath(); c.arc(p.x, p.y, 1 + p.s * 1.5, 0, 7); c.stroke(); }
      else if (tipo === 'FUEGO') { c.fillStyle = LG.a(p.s < 0.5 ? '#ffb030' : '#ff5a1a', a); c.fillRect(p.x, p.y, 1.2, 1.2); }
      else if (tipo === 'SOMBRA') { LG.glow(c, p.x, p.y, 4, '#b48aff', a * 0.5); }
      else { c.fillStyle = LG.a(T.luz, a * 0.8); c.fillRect(p.x, p.y, 1, 1); }
    }
    // luces
    if (tipo === 'PLANTA' || tipo === 'LUZ' || tipo === 'FAMA' || tipo === 'VESTIBULO') {
      for (let k = 0; k < 3; k++) { const x = PW * (0.25 + k * 0.25) + Math.sin(t * 0.4 + k) * 10; c.fillStyle = LG.a(T.luz, 0.06 + 0.03 * Math.sin(t + k)); c.beginPath(); c.moveTo(x - 6, 0); c.lineTo(x + 6, 0); c.lineTo(x + 40, PH); c.lineTo(x + 10, PH); c.fill(); }
    }
    if (tipo === 'SOMBRA') { for (let k = 0; k < 6; k++) { const x = ((k * 70 + t * 8) % (PW + 80)) - 40; c.fillStyle = 'rgba(120,90,190,0.08)'; c.beginPath(); c.ellipse(x, PH - TS - 8 - (k % 3) * 18, 50, 9, 0, 0, 7); c.fill(); } }
    if (tipo === 'CAMPEON') { for (const s of [-1, 1]) { const a = Math.sin(t * 0.6) * 0.3 * s; c.save(); c.translate(PW / 2 + s * 120, -10); c.rotate(a); c.fillStyle = 'rgba(255,240,190,0.07)'; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.lineTo(40, PH); c.lineTo(-40, PH); c.fill(); c.restore(); } }
  },
};

// ---------------------------------------------------------------- mapa de una sala
const ligaRun = () => (Game.save && Game.save.ligaRun) || 0;
function salaRows(opts = {}) {
  const r = [];
  for (let y = 0; y < 15; y++) {
    let s = '';
    for (let x = 0; x < 21; x++) {
      let t = 'O';
      if (x === 0 || x === 20 || y <= 2 || y === 14) t = 'X';
      if ((x === 3 || x === 17) && (y === 6 || y === 11)) t = 'X';   // pilares
      if ((x === 6 || x === 14) && y === 3) t = 'X';                            // braseros
      if (opts.vest && y === 14 && x === 10) t = 'O';
      s += t;
    }
    r.push(s);
  }
  return r;
}
function salaMapa(o) {
  const tipoDe = () => (typeof o.tipo === 'function' ? o.tipo() : o.tipo);
  return {
    get name() { return typeof o.name === 'function' ? o.name() : o.name; }, theme: 'nula', music: o.music || 'sala', bg: 'arena', indoor: true, liga: true,
    rows: o.rows || salaRows(o), warps: o.warps || [], doors: o.doors || [], dyn: o.dyn || [], npcs: o.npcs || [], signs: o.signs || [], onEnter: o.onEnter,
    suelo(c, Wd) {
      const tipo = tipoDe(), T = SALA_TEMA[tipo], t = G.time, ox = -Wd.cam.x, oy = -Wd.cam.y;
      c.save();
      Sala.fondo(c, T, tipo, t);
      c.translate(ox, oy);
      c.drawImage(Sala.fija(o.id + ':' + tipo, T, tipo, Wd.w, Wd.h), 0, 0, Wd.w * TS, Wd.h * TS);
      Sala.vivo(c, T, tipo, Wd.w * TS, Wd.h * TS, t, o.abierta ? o.abierta() : false);
      if (o.extraSuelo) o.extraSuelo(c, T, t, Wd);
      c.restore();
    },
    entidades(ents, Wd) {
      const tipo = tipoDe(), T = SALA_TEMA[tipo];
      let i = 0;
      for (const [px, py] of [[3, 6], [3, 11], [17, 6], [17, 11]]) {
        const k = i++;
        ents.push({ y: py * TS - 0.05, draw: c => Sala.pilar(c, T, tipo, px * TS - Wd.cam.x, py * TS - Wd.cam.y, G.time, k) });
      }
      if (o.extraEnts) o.extraEnts(ents, Wd, T);
    },
    fx(c, Wd) {
      const tipo = tipoDe(), T = SALA_TEMA[tipo];
      c.save(); c.translate(-Wd.cam.x, -Wd.cam.y);
      Sala.encima(c, T, tipo, Wd.w * TS, Wd.h * TS, G.time, o.id);
      c.restore();
      const v = c.createRadialGradient(W / 2, H / 2, 90, W / 2, H / 2, 300); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
      if (o.extraFx) o.extraFx(c, Wd, T);
    },
  };
}

// ---------------------------------------------------------------- los altos mandos
const ALTOS = [
  { id: 'hiedra', tipo: 'PLANTA', img: 'ignar', nombre: 'Hiedra', bg: 'forest', money: 5000,
    team: u => team([['musguin', 66 + u], ['bellotin', 66 + u], ['rayuelo', 66 + u], ['vilanejo', 67 + u], ['ninforqui', 67 + u], ['brotin', 68 + u]]),
    hola: () => ['Bienvenido al Invernadero. Soy Hiedra, primera de los cuatro altos mandos de la Liga de Equia.', 'Mientras el puerto se recuperaba, cuidé del bosque. Aquí todo crece despacio... y cuando por fin crece, no hay quien lo arranque.', 'Veamos si tú has cuidado de tus ecos tanto como yo de los míos.'],
    derrota: 'Tu vínculo con tus ecos es puro como la savia.', despues: ['Has ganado. La puerta del fondo se ha abierto.', 'Marea te espera. Y te advierto: el agua no tiene bando, pero sí memoria.'] },
  { id: 'marea', tipo: 'AGUA', img: 'hiedra', nombre: 'Marea', bg: 'water', money: 5500,
    team: u => team([['gotin', 67 + u], ['salpico', 67 + u], ['pozuga', 68 + u], ['tintajo', 68 + u], ['ajoloto', 69 + u], ['anguilin', 70 + u]]),
    hola: () => ['Soy Marea, segunda de los altos mandos.', 'La crecida me enseñó que el agua no tiene bando. Se lleva lo que encuentra, sin preguntar de qué orilla es.', 'Muéstrame que la corriente de tu equipo puede con la mía.'],
    derrota: 'La marea ha cambiado. Eres digno.', despues: ['Sigue. Ignar lleva toda la mañana calentando la sala... literalmente.'] },
  { id: 'ignar', tipo: 'FUEGO', img: 'ignar_fragua', nombre: 'Ignar', bg: 'volcan', money: 6000,
    team: u => team([['chispico', 68 + u], ['barrotin', 68 + u], ['lumbri', 69 + u], ['hormatiz', 69 + u], ['chispo', 70 + u], ['alborico', 71 + u]]),
    hola: () => ['¡JA! ¡Por fin alguien con agallas! Soy Ignar, tercero de los altos mandos.', 'Ayudé a sellar la grieta del dique con mis ecos de fuego. Aquí dentro forjo el metal y a los aspirantes.', '¡Quiero un combate de verdad! ¡Que se derrita el suelo!'],
    derrota: '¡Uf! Me has dejado sin carbón.', despues: ['La siguiente sala... ya sabes quién la ocupa. O lo vas a saber ahora.'] },
  { id: 'lider', tipo: temaLider, img: () => CAST().leader, nombre: () => LID(), bg: () => (isLuz() ? 'luz' : 'sombra'), money: 7000,
    team: u => isLuz() ? team([['lumi', 70 + u], ['alborico', 70 + u], ['vitrolin', 71 + u], ['perlafoca', 71 + u], ['albor', 72 + u, 3], ['lumbrelo', 74 + u, 3]])
      : team([['sombrin', 70 + u], ['tiznince', 70 + u], ['ecolin', 71 + u], ['fosfin', 71 + u], ['canofidio', 72 + u], ['velisco', 74 + u, 3]]),
    hola: () => isLuz()
      ? [ME() + '. Sabía que llegarías hasta aquí.', 'Después de la audiencia dejé el mando de la Orden mientras el Consejo revisa lo que hice en el faro. Voltan me ofreció su silla entre los cuatro.', 'Aquí no decido por nadie. Solo combato. Y quiero saber si mi recluta ya me ha superado.']
      : ['Llegas, ' + ME() + '. Te esperaba.', 'Tras la audiencia dejé el mando del Clan hasta que la asamblea revise lo que hice en el faro. Voltan me cedió su sitio entre los cuatro.', 'Aquí no abro caminos por nadie: solo recorro el mío. Veamos el tuyo.'],
    derrota: () => isLuz() ? 'Ya no eres mi recluta. Eres quien debería guiarnos.' : 'Has elegido bien cada paso. Todos y cada uno.',
    despues: () => ['Detrás de esa puerta está el campeón de Equia.', isLuz() ? 'No me corresponde decirte quién es. Pero te diré algo: no te va a sorprender que sea fuerte.' : 'Su nombre no me toca decirlo. Lo sabrás al entrar.'] },
];
const alto = k => ALTOS[k];
const altoVal = (k, f) => { const v = ALTOS[k][f]; return typeof v === 'function' ? v() : v; };
const ligaU = () => (Game.flag('liga_ivo') ? 8 : 0);   // revancha: todos suben de nivel

const Liga = {
  // reto de un alto mando (k = 0..3)
  async reto(k) {
    const A = ALTOS[k], sp = altoVal(k, 'nombre').toUpperCase(), tp = typeof A.tipo === 'function' ? A.tipo() : A.tipo;
    if (ligaRun() > k) return G.say(sp, ['La puerta está abierta. Sigue adelante.']);
    const visto = Game.flag('lg_vista_' + A.id);
    if (!visto) await G.say(sp, altoVal(k, 'hola'));
    else await G.say(sp, ligaU() ? ['Has vuelto, campeón. Esta vez no me voy a contener.'] : ['Otra vez aquí. Bien: eso es lo que hace un aspirante de verdad.']);
    Game.setFlag('lg_vista_' + A.id);
    const r = await G.ask(sp, '¿Empezamos?', ['¡Sí!', 'Un momento']);
    if (r !== 0) return G.say(sp, ['Prepárate. No me voy a mover de aquí.']);
    const res = await World.battle({ kind: 'boss', enemy: { name: 'Alto mando ' + altoVal(k, 'nombre'), pal: PAL.aldeano, portrait: altoVal(k, 'img'), team: A.team(ligaU()), diff: 2, intro: '¡' + 'El alto mando ' + altoVal(k, 'nombre') + ' te desafía!', defeat: altoVal(k, 'derrota'), money: A.money }, music: k < 3 ? 'altomando' : (isLuz() ? 'lider_luz' : 'lider_sombra'), bg: altoVal(k, 'bg') });
    if (!res.win) return;   // si pierdes: vuelves al vestibulo (World.battle hace el blackout)
    Game.save.ligaRun = k + 1; Game.write(true);
    await G.say(sp, altoVal(k, 'despues'));
    World.refreshDyn(); sfx('door'); Shake.start(2, 0.4);
    Particles.burst(W / 2, 40, 30, ['#ffffff', SALA_TEMA[tp].luz], { speed: 60, life: 0.9 });
    Music.play(World.map.music);
  },
  // entrar en la Liga desde el vestibulo
  async entrar() {
    const r = await G.ask('GUARDIA DE LA LIGA', ['Detrás de esta puerta están los cuatro altos mandos y el campeón, uno detrás de otro.', 'Una vez dentro no podrás volver atrás hasta ganar... o caer. ¿Entras?'], ['Entrar', 'Todavía no']);
    if (r !== 0) return;
    Game.save.ligaRun = 0; Game.write(true);
    sfx('door'); World.warp('liga_m1', 10, 13, 'up');
  },
  async presentadora() {
    const fama = (Game.save.fama || []).length;
    if (!Game.flag('lg_pres')) {
      Game.setFlag('lg_pres');
      await G.say('PRESENTADORA', ['¡Bienvenido al Palacio de la Liga de Equia!', 'Cuatro altos mandos y el campeón. Se lucha uno detrás de otro, sin salir. Si caes, vuelves aquí y empiezas desde el principio.',
        Game.flag('liga_ivo') ? '¡Pero si es el campeón en persona! Los altos mandos están deseando la revancha.' : 'El campeón es nuevo. Hace unos días alguien subió el Camino del Laurel, venció a los cuatro y al antiguo campeón, que llevaba años invicto.',
        Game.flag('liga_ivo') ? '' : 'Pidió que no se dijera su nombre hasta que llegara cierta persona. Nadie sabe a quién espera.'].filter(Boolean));
    }
    const q = await G.ask('PRESENTADORA', '¿Te ayudo en algo?', ['Curar a mis ecos', 'Reserva de ecos', 'El campeón', 'Nada']);
    if (q === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: 'liga', x: 11, y: 12 }; Game.write(true); await G.say('PRESENTADORA', ['¡Equipo listo! Mucha suerte ahí dentro.']); }
    if (q === 1) await Scenes.run(new ReserveScene());
    if (q === 2) await G.say('PRESENTADORA', Game.flag('liga_ivo') ? ['¡Eres tú! Y antes que tú, Ivo: ' + (fama > 1 ? 'tu nombre ya está ' + fama + ' veces en la Sala de la Fama.' : 'tu nombre está ya en la Sala de la Fama.')] : ['No puedo decir su nombre. Me lo hizo prometer.', 'Solo te diré que es muy joven... y que sonrió cuando le pregunté a quién esperaba.']);
  },
  // sala del campeon
  async campeonEntrar() {
    const n = World.npcById('campeon');
    World._camRev = Game.flag('liga_ivo');
    if (n) n.dir = World._camRev ? 'down' : 'up';   // de espaldas hasta que te acercas
    if (World._camRev) return;
    await wait(0.4);
    await G.say('', ['La sala del campeón está en penumbra.', 'Al fondo, junto al estrado, alguien te espera de espaldas.']);
  },
  async campeon(n) {
    const s = Game.save, nuevo = !Game.flag('liga_ivo');
    if (ligaRun() > 4) return G.say('IVO', ['Ve. La Sala de la Fama te espera.']);
    if (nuevo && n) {
      // se da la vuelta: se enciende la sala
      n.dir = 'down'; World._camRev = true;
      sfx('flash'); Shake.start(2, 0.3);
      await wait(0.5);
      await G.say('IVO', ['¿Sorprendido? Yo también lo estaría.',
        'Mientras tú buscabas a ' + LEG() + ', yo subí el Camino del Laurel. Gané a los cuatro... y al campeón que llevaba años sin perder.',
        'Pedí que no dijeran mi nombre. Quería que llegaras hasta aquí sin saber quién te esperaba.',
        s.apoyo === false ? 'Aquel día en el archivo te pusiste de mi lado. Hoy no esperes lo mismo.' : 'Aquel día en el archivo no me hiciste caso. Hoy vas a tener que hacérmelo.',
        'Mismo broche, el mismo laboratorio... y ahora, la última sala. Esta vez no es un entrenamiento.']);
    } else await G.say('IVO', ['La revancha. Ahora el título es tuyo... y yo vengo a por él.']);
    const r = await G.ask('IVO', '¿Listo?', ['¡Sí!', 'Un momento']);
    if (r !== 0) return G.say('IVO', ['Tómate tu tiempo. No me voy a ir a ningún sitio.']);
    const u = ligaU(), k = kaiStarter();
    const res = await World.battle({ kind: 'final', enemy: { name: 'Campeón Ivo', pal: PAL.kai, portrait: kaiImg(), team: team([['plumi', 74 + u], ['lumbri', 74 + u], ['copalpin', 75 + u], [kaiFEco(0), 75 + u], [kaiFEco(1), 76 + u], [k, 78 + u]]), diff: 2,
      intro: nuevo ? '¡El campeón de Equia, Ivo, te desafía!' : '¡Revancha contra Ivo!', defeat: '...Siempre un paso por delante. Felicidades, de verdad.', money: 10000 }, music: 'campeon', bg: 'arena' });
    if (!res.win) return;
    Game.save.ligaRun = 5; Game.setFlag('liga_ivo'); Game.write(true);
    sfx('caught'); Music.play('victory');
    await G.say('IVO', nuevo ? ['Así que esto se siente desde el otro lado.', 'Campeón o campeona, me da igual cómo te llamen. Para mí sigues siendo quien llevaba el compás aquel día.', 'Ven. Queda una sala. La que de verdad importa.']
      : ['Otra vez. ¡Otra vez! Algún día te gano. Ven, la Sala de la Fama te espera.']);
    World.refreshDyn(); sfx('door');
  },
  // Sala de la Fama: se registra el equipo y vuelves a Ciudad Corona
  async fama() {
    if (World._famaHecha) return;
    World._famaHecha = true;
    Music.play('fama');
    await wait(0.5);
    await G.say('IVO', ['Aquí se graba el equipo de cada campeón. Pon a tus ecos en el registro.']);
    const reg = { d: Date.now(), team: Game.save.team.map(e => ({ sp: e.species, st: e.stage, nick: e.nick || null, lv: e.level })) };
    (Game.save.fama = Game.save.fama || []).push(reg);
    Game.healAll(); Game.write(true);
    await Scenes.run(new FamaScene(Game.save.team.slice()));
    await G.say('IVO', ['Nos vemos fuera, campeón. Y prepárate: los otros guías no se van a quedar quietos.', RT('Dicen que Umbroscén ha vuelto a recorrer el Soto Umbrío. Igual quiere conocerte.', 'Dicen que Aurevía ha vuelto a la cornisa del Santuario del Alba. Igual quiere conocerte.')]);
    Game.save.ligaRun = 0;
    await fadeSwap(async () => { World.load('corona', 21, 12, 'down'); Game.save.lastHeal = { map: 'corona', x: 21, y: 26 }; Game.write(true); }, 1.5);
    World._famaHecha = false;
    await G.say('', ['¡Eres el campeón de la Liga de Equia!', 'Puedes volver a retar a los altos mandos cuando quieras: esta vez irán con todo.']);
  },
};

// ---------------------------------------------------------------- Sala de la Fama (escena)
class FamaScene {
  constructor(team) { this.team = team; this.t = 0; this.done = false; }
  update(dt) {
    this.t += dt;
    const n = this.team.length, fin = 1 + n * 0.9;
    for (let i = 0; i < n; i++) if (this.t > 1 + i * 0.9 && !this['s' + i]) { this['s' + i] = 1; sfx('levelup'); }
    if (this.t > fin && !this.fs) { this.fs = 1; sfx('caught'); }
    if (this.t > fin + 0.8 && (Input.btn('a') || Input.btn('b') || Input.mouse.click)) { sfx('ok'); Scenes.pop(); }
  }
  draw(c) {
    const t = this.t, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a1a06'); g.addColorStop(1, '#5a3a0c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9 + t * 0.1; c.fillStyle = 'rgba(255,220,140,0.06)'; c.beginPath(); c.moveTo(W / 2, 40); c.lineTo(W / 2 + Math.cos(a) * 600, 40 + Math.sin(a) * 600); c.lineTo(W / 2 + Math.cos(a + 0.08) * 600, 40 + Math.sin(a + 0.08) * 600); c.fill(); }
    LG.glifo(c, 'CAMPEON', W / 2, 26, 14, '#ffd166');
    Font.center(c, 'SALA DE LA FAMA', W / 2, 46, '#fff0b0', COL.shadow);
    const n = this.team.length, sw = 72, x0 = W / 2 - (n * sw) / 2;
    this.team.forEach((e, i) => {
      const k = Math.max(0, Math.min(1, (t - 1 - i * 0.9) / 0.5)); if (!k) return;
      const x = x0 + i * sw, y = 70;
      c.save(); c.globalAlpha = k;
      c.fillStyle = '#3a2a10'; c.fillRect(x + 8, y + 98, sw - 16, 10); c.fillStyle = '#d4af37'; c.fillRect(x + 6, y + 94, sw - 12, 5);
      LG.glow(c, x + sw / 2, y + 90, 36, '#ffe8a0', 0.4);
      drawFondoTipo(c, e, x + 6, y + 6 - (1 - k) * 10, sw - 12, 86);
      drawEcoFit(c, e, x + 9, y + 9 - (1 - k) * 10, sw - 18, 80);
      Font.center(c, Font.fit(ecoName(e), sw - 4), x + sw / 2, y + 112, '#fff0b0', COL.shadow);
      Font.center(c, 'Nv ' + e.level, x + sw / 2, y + 124, COL.dim);
      c.restore();
    });
    const fin = 1 + n * 0.9;
    if (t > fin) {
      const a = Math.min(1, (t - fin) / 0.5); c.globalAlpha = a;
      Font.center(c, '¡CAMPEÓN DE EQUIA: ' + Game.save.name.toUpperCase() + '!', W / 2, 218, '#ffd166', COL.shadow, 2);
      Font.center(c, new Date().toLocaleDateString('es-ES'), W / 2, 240, COL.dim);
      if (t > fin + 0.8 && Math.floor(t * 2) % 2) Font.center(c, 'A: continuar', W / 2, 254, COL.text);
      c.globalAlpha = 1;
      if (Math.random() < 0.4) Particles.burst(Math.random() * W, -4, 3, ['#ffd166', '#ff6b8b', '#7cf29a', '#5ab0ff'], { speed: 30, g: 40, life: 2.5 });
    }
    Particles.update(1 / 60); Particles.draw(c);
  }
}

// =====================================================================
//  MAPAS
// =====================================================================
// ---------------------------------------------------------------- vestibulo del palacio
MAPS.liga = salaMapa({ id: 'vest', tipo: 'VESTIBULO', name: 'Palacio de la Liga', music: 'liga', vest: true,
  rows: (() => { const r = salaRows({ vest: true }).map(s => s.split('')); r[2][10] = 'O'; r[1][10] = 'X'; return r.map(a => a.join('')); })(),
  doors: [{ x: 10, y: 14, to: 'corona', tx: 21, ty: 11, dir: 'down' }, { x: 10, y: 2, run: () => Liga.entrar() }],
  signs: [{ x: 4, y: 2, get text() { const f = Game.save.fama || []; return 'MURO DE LOS CAMPEONES. ' + (Game.flag('liga_ivo') ? 'El último nombre grabado: ' + Game.save.name + '. Justo encima: Ivo.' : 'El último nombre está tapado con una tela. Una nota dice: «Hasta que llegue quien tiene que llegar».'); } },
    { x: 16, y: 2, text: 'LIGA DE EQUIA. «El laurel no se gana: se defiende.»' }],
  npcs: [
    palNpc('l_pres', 6, 6, 'down', PAL.presentadora, 'PRESENTADORA', async () => Liga.presentadora(), { img: 'presentadora' }),
    Object.assign(tendero('TENDERO DE LA LIGA', PJ('#2b1d14', '#23356e', '#2b2d42'), 'liga', 'Lo mejor de lo mejor. Aquí nadie entra con las manos vacías.'), { id: 'l_tend', x: 14, y: 6, dir: 'down' }),
    palNpc('l_guard', 11, 3, 'left', PAL.guardia, 'GUARDIA DE LA LIGA', async () => Liga.entrar(), { img: 'guardia' }),
  ],
  onEnter: async () => { Game.save.lastHeal = { map: 'liga', x: 10, y: 12 }; Game.save.ligaRun = 0; },
  abierta: () => true,
  extraSuelo(c, T, t, Wd) {   // pedestales con los tipos de los cuatro y la corona
    const cols = [['PLANTA', 4], ['AGUA', 7.5], ['FUEGO', 12.5], [temaLider(), 16]];
    for (const [tp, tx] of cols) { const x = tx * TS + 8, y = 12.5 * TS; c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 6, 9, 3, 0, 0, 7); c.fill(); c.fillStyle = '#bfb39a'; c.fillRect(x - 6, y - 6, 12, 12); c.fillStyle = '#d4af37'; c.fillRect(x - 7, y - 7, 14, 2);
      LG.glow(c, x, y - 14, 12, SALA_TEMA[tp].acento, 0.5 + 0.15 * Math.sin(t * 2 + tx)); LG.glifo(c, tp, x, y - 14 + Math.sin(t * 2 + tx), 5, SALA_TEMA[tp].ribete); }
  },
});
// las cuatro salas y la del campeon
[0, 1, 2, 3].forEach(k => {
  const id = 'liga_m' + (k + 1), next = k < 3 ? 'liga_m' + (k + 2) : 'liga_campeon';
  MAPS[id] = salaMapa({ id: 'm' + (k + 1), tipo: () => (typeof ALTOS[k].tipo === 'function' ? ALTOS[k].tipo() : ALTOS[k].tipo),
    name: () => SALA_TEMA[typeof ALTOS[k].tipo === 'function' ? ALTOS[k].tipo() : ALTOS[k].tipo].n + ' de ' + altoVal(k, 'nombre'),
    dyn: [{ x: 10, y: 2, tile: 'O', cond: () => ligaRun() > k }, { x: 10, y: 1, tile: 'O', cond: () => ligaRun() > k }],
    warps: [{ x: 10, y: 1, to: next, tx: 10, ty: 13, dir: 'up', cond: () => ligaRun() > k }],
    abierta: () => ligaRun() > k,
    npcs: [{ id: 'alto_' + k, x: 10, y: 4, dir: 'down', get img() { return altoVal(k, 'img'); }, get name() { return altoVal(k, 'nombre').toUpperCase(); }, talk: async () => Liga.reto(k) }],
    onEnter: async () => { if (ligaRun() > k) return; await wait(0.3); const n = World.npcById('alto_' + k); if (n) n.emote = { t: 0 }; sfx('encounter'); },
  });
});
MAPS.liga_campeon = salaMapa({ id: 'campeon', tipo: 'CAMPEON', name: 'Sala del Campeón', music: 'trono',
  dyn: [{ x: 10, y: 2, tile: 'O', cond: () => ligaRun() > 4 }, { x: 10, y: 1, tile: 'O', cond: () => ligaRun() > 4 }],
  warps: [{ x: 10, y: 1, to: 'liga_fama', tx: 10, ty: 13, dir: 'up', cond: () => ligaRun() > 4 }],
  abierta: () => ligaRun() > 4,
  npcs: [{ id: 'campeon', x: 10, y: 4, dir: 'up', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', talk: async n => Liga.campeon(n) }],
  onEnter: async () => Liga.campeonEntrar(),
  extraFx(c, Wd) {   // penumbra hasta que el campeon se da la vuelta; luego, foco
    const n = World.npcById('campeon'); if (!n) return;
    const x = n.px + 8 - Wd.cam.x, y = n.py - Wd.cam.y;
    const revel = Game.flag('liga_ivo') || World._camRev;
    const g = c.createRadialGradient(x, y, 10, x, y, revel ? 220 : 130);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, revel ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.6)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    LG.glow(c, x, y + 4, 26, '#ffe8a0', revel ? 0.25 : 0.12);
  },
});
MAPS.liga_fama = salaMapa({ id: 'fama', tipo: 'FAMA', name: 'Sala de la Fama', music: 'fama',
  npcs: [{ id: 'ivo_fama', x: 12, y: 6, dir: 'left', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', talk: async () => G.say('IVO', ['Pon a tus ecos en el registro.']) }],
  onEnter: async () => Liga.fama(),
  abierta: () => false,
  extraSuelo(c, T, t) {
    // el registro: un cristal que flota sobre un pedestal
    const x = 10 * TS + 8, y = 4 * TS + 4; c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y + 12, 14, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#c8a040'; c.fillRect(x - 10, y, 20, 10); c.fillStyle = '#fff0b0'; c.fillRect(x - 12, y - 2, 24, 3);
    LG.glow(c, x, y - 14, 30, '#fff4c0', 0.5 + 0.2 * Math.sin(t * 2));
    c.fillStyle = '#e8f8ff'; c.beginPath(); const yy = y - 14 + Math.sin(t * 2) * 2; c.moveTo(x, yy - 9); c.lineTo(x + 6, yy); c.lineTo(x, yy + 9); c.lineTo(x - 6, yy); c.closePath(); c.fill();
    // placas de los campeones en las paredes laterales
    (Game.save.fama || []).slice(-8).forEach((f, i) => { const px = i % 2 ? 19 * TS + 2 : 2, py = (4 + Math.floor(i / 2) * 2) * TS + 4; c.fillStyle = '#d4af37'; c.fillRect(px, py, 12, 9); c.fillStyle = '#7a5a1a'; c.fillRect(px + 2, py + 2, 8, 5); });
  },
});
// el registro de la Sala de la Fama es solido (no se pisa)
MAPS.liga_fama.rows = MAPS.liga_fama.rows.map((r, y) => y === 4 ? r.slice(0, 10) + 'X' + r.slice(11) : r);

// ---------------------------------------------------------------- tiendas
SHOPS.liga = () => ['ultraesfera', 'superesfera', 'superpocion', 'maxipocion', 'revivir', 'remedio', 'tonico'];
SHOPS.corona = () => ['esfera', 'superesfera', 'ultraesfera', 'superpocion', 'maxipocion', 'revivir', 'remedio', 'tonico'];

// ---------------------------------------------------------------- CONCORDIA: salida al oeste hacia el Camino del Laurel
(function () {
  const m = MAPS.concordia, g = m.rows.map(r => r.split(''));
  for (let x = 0; x <= 12; x++) { g[32][x] = '='; g[33][x] = '='; }
  for (const [x, y] of [[1, 31], [2, 31], [3, 31], [1, 34], [2, 34], [3, 34], [4, 34]]) if (g[y][x] !== 'H' && g[y][x] !== 'D' && g[y][x] !== 'w') g[y][x] = '.';
  m.rows = g.map(r => r.join(''));
  m.warps.push(...salida([[0, 32], [0, 33]], 'laurel', 38, [38, 39], 'left'));
  const veto = () => nMed() < 8;
  const guardia = async () => G.say('GUARDIA DEL LAUREL', ['El Camino del Laurel lleva a Ciudad Corona y a la Liga de Equia.', 'Solo pasan entrenadores con las ocho medallas de gimnasio. Tienes ' + nMed() + '.']);
  m.npcs.push(palNpc('lau_g1', 1, 32, 'right', PAL.guardia, 'GUARDIA DEL LAUREL', guardia, { img: 'guardia', cond: veto }));
  m.npcs.push(palNpc('lau_g2', 1, 33, 'right', PAL.guardia, 'GUARDIA DEL LAUREL', guardia, { img: 'guardia', cond: veto }));
  m.npcs.push({ id: 'voltan_c', x: 3, y: 34, dir: 'up', img: 'voltan', name: 'VOLTAN', talk: async () => {
    if (nMed() < 8) return G.say('VOLTAN', ['Soy Voltan. Fui alto mando de la Liga de Equia muchos años.', 'Ahora vigilo el Camino del Laurel, que sube hasta Ciudad Corona. Solo pasa quien tiene las ocho medallas. Tú llevas ' + nMed() + '.']);
    if (Game.flag('liga_ivo')) return G.say('VOLTAN', ['Campeón... Te dije que no te diría su nombre. Ahora ya lo sabes.', 'Ese chico subió por aquí sin pararse ni a beber agua. Tú, en cambio, miraste cada estatua. Por eso ganaste.']);
    if (!Game.flag('voltan_regalo')) {
      await G.say('VOLTAN', ['Ocho medallas. Entonces te toca subir.', 'El Camino del Laurel cruza un cañón de piedra antigua y una gruta sin luz. Arriba, en la meseta, está Ciudad Corona y el palacio de la Liga.', 'Dejé mi silla entre los cuatro a alguien que necesitaba un sitio donde ser solo un entrenador. Ya lo verás.', 'Llévate esto. Ahí arriba nadie regala nada.']);
      Game.addItem('maxipocion', 3); Game.addItem('revivir', 2); sfx('coin'); Game.setFlag('voltan_regalo'); Game.write(true);
      return G.say('', ['Recibes 3 Maxipociones y 2 Revivir.']);
    }
    return G.say('VOLTAN', ['¿El campeón? Hace poco hubo uno nuevo. No me preguntes su nombre: lo prometí.']);
  } });
})();

// ---------------------------------------------------------------- CAMINO DEL LAUREL (exterior)
const LAU = MB(40, 46, 'C');
LAU.rect(3, 34, 36, 9, '.').rect(3, 22, 5, 12, '.').rect(3, 20, 34, 6, '.').rect(3, 3, 34, 12, '.').rect(4, 0, 2, 3, '.');
LAU.rect(39, 38, 1, 2, '=').hline(8, 38, 38).hline(8, 38, 39).vline(5, 22, 39).vline(6, 22, 39).hline(5, 34, 22).hline(5, 34, 23).vline(34, 19, 21).set(35, 19, '.');
LAU.vline(33, 12, 15).hline(5, 33, 11).hline(5, 33, 12).vline(4, 0, 11).vline(5, 0, 11);
LAU.rect(9, 35, 7, 2, ',').rect(20, 40, 8, 2, ',').rect(28, 35, 6, 2, ',').rect(10, 24, 9, 2, ',').rect(22, 20, 7, 2, ',').rect(14, 4, 8, 4, ',').rect(25, 13, 6, 2, ',').rect(3, 27, 2, 5, ',');
LAU.rect(16, 34, 2, 3, 'C').rect(24, 41, 2, 2, 'C').rect(30, 40, 2, 3, 'C').rect(12, 20, 2, 2, 'C').rect(26, 24, 3, 2, 'C').rect(20, 13, 3, 2, 'C').rect(10, 3, 2, 2, 'C');
LAU.scatter(3, 3, 34, 40, 'T', 0.03, 211);
// estatuas de antiguos campeones a lo largo del ultimo tramo
const LAU_EST = [[8, 9], [8, 13], [14, 9], [20, 9], [26, 9]];
LAU_EST.forEach(([x, y]) => LAU.set(x, y, 'Ø'));
LAU.set(33, 15, '.').set(34, 19, '.').set(35, 19, '.').set(37, 37, 'S');
MAPS.laurel = {
  name: 'Camino del Laurel', theme: 'ruinas', music: 'laurel', bg: 'mountain', mundo: true,
  rows: LAU.rows(),
  warps: salida([[39, 38], [39, 39]], 'concordia', 1, [32, 33], 'right')
    .concat(salida([[4, 0], [5, 0]], 'corona', [21, 22], 36, 'up'))
    .concat([{ x: 34, y: 19, to: 'laurel_gruta', tx: 25, ty: 21, dir: 'up' }, { x: 35, y: 19, to: 'laurel_gruta', tx: 25, ty: 21, dir: 'up' }, { x: 33, y: 15, to: 'laurel_gruta', tx: 3, ty: 2, dir: 'down' }]),
  signs: [{ x: 37, y: 37, text: 'CAMINO DEL LAUREL. Oeste: Ciudad Corona y la Liga de Equia. «Quien sube, sube con lo que es.»' }]
    .concat([['«Lía, campeona del año de la gran sequía. Ganó con tres ecos y una cantimplora.»'], ['«Odón, primer campeón después del armisticio. Pidió que su estatua mirase a las dos orillas.»'], ['«Nerea, campeona a los once años. Volvió cada año a perder contra quien viniera.»'], ['«Bruno el Lento. Tardó nueve años en llegar. Nadie le ganó en los diez siguientes.»'], ['«Sin nombre. Quien la esculpió dejó escrito: el próximo.»']].map(([t], i) => ({ x: LAU_EST[i][0], y: LAU_EST[i][1], text: 'ESTATUA. ' + t, sinPoste: true }))),
  encounters: { rate: 0.12, list: [['cabrihielo', 58, 63, 1]] },
  encFor: () => [['copalpin', 3], ['cuarzin', 3], ['ojisa', 2], ['anillur', 2], ['brumhoc', 2], ['secretario', 2], ['garuda', 1], ['sleipnir', 1], ['dunario', 2], ['briseta', 2], ['vitralin', 1], ['zumbi', 2], ['sierpita', 1], ['muesquin', 1], ['silbita', 2], ['foseta', 2], ['yelmito', 2], ['ganchito', 1], ['kentrito', 2]]
    .filter(([s]) => SPECIES[s]).map(([s, w]) => [s, 58, 64, w]),
  npcs: [
    entrenador('lau1', 12, 37, 'down', PJ('#6b3e1f', '#c2412f', '#2b2d42'), 'Veterano Ramiro', [['cuarzin', 61], ['zumbi', 61], ['anillur', 62, 'cinta_fuerza']], 3200, 'Llevo doce años subiendo este camino. ¡Este año llego arriba!', 'El año que viene...', 'Arriba la gruta no tiene luz. Ve pegado a la pared.', 4),
    entrenador('lau2', 30, 38, 'left', PJ('#d8d0e0', '#4d7de0', '#f4f1de'), 'As Celeste', [['briseta', 62], ['garuda', 62], ['copalpin', 63]], 3400, 'Un As no retrocede. ¡Combate!', 'Me has bajado de las nubes.', 'Dicen que el campeón nuevo subió esto sin descansar ni una vez.', 4),
    entrenador('lau3', 15, 23, 'right', PJ('#2b1d14', '#3bb273', '#5a3a22'), 'Guardabosques Iván', [['secretario', 62], ['ojisa', 62], ['silbita', 63]].filter(([s]) => SPECIES[s]), 3300, 'Este cañón tiene sus normas. La primera: nadie pasa sin combatir.', 'Norma cumplida.', 'La gruta está al este. Sal por la boca del norte.', 4),
    entrenador('lau4', 28, 21, 'down', PJ('#c264d9', '#2b2d42', '#7b4ee0'), 'Dama del Laurel', [['vitralin', 62], ['brumhoc', 63], ['sleipnir', 64]].filter(([s]) => SPECIES[s]), 3600, 'Cuando gane, pondré mi propia estatua junto a las otras.', 'Me tocará esperar otro año.', 'La última estatua no tiene nombre. ¿Será para ti?', 4),
    entrenador('lau5', 24, 10, 'down', PJ('#f0d57a', '#ffd166', '#2b2d42'), 'As Dorado', [['kentrito', 63], ['yelmito', 63], ['garuda', 64]].filter(([s]) => SPECIES[s]), 3800, 'Desde aquí arriba ya se ve el palacio. ¡Pero antes estoy yo!', 'Brillas más que yo.', 'Suerte ahí dentro. De verdad.', 5),
    entrenador('lau6', 7, 8, 'left', PJ('#e6e6ee', '#5a5a64', '#2b2d42'), 'Campeón de pueblo Anselmo', [['dunario', 63], ['sierpita', 64], ['cuarzin', 64], ['anillur', 65]].filter(([s]) => SPECIES[s]), 4200, 'En mi pueblo soy el campeón. Aquí arriba... ya veremos. ¡En guardia!', 'Volveré a mi pueblo con la cabeza alta. Algo más baja, eso sí.', 'Ciudad Corona está justo arriba. Bienvenido a la meseta.', 3),
    objeto('lau1', 37, 35, 'maxipocion', 1), objeto('lau2', 3, 40, 'ultraesfera', 2), objeto('lau3', 36, 24, 'revivir', 1), objeto('lau4', 35, 4, 'tonico', 2), objeto('lau5', 18, 6, 'superpocion', 3, true), objeto('lau6', 4, 22, 'fruta_eco', 2, true),
  ],
  // estatuas y bocas de la gruta, dibujadas a medida
  entidades(ents, Wd) {
    for (const [x, y] of LAU_EST) ents.push({ y: y * TS - 0.05, draw: c => Laurel.estatua(c, x * TS - Wd.cam.x, y * TS - Wd.cam.y, x * 7 + y) });
    ents.push({ y: 19 * TS - 20, draw: c => Laurel.boca(c, 34 * TS - Wd.cam.x, 19 * TS - Wd.cam.y, 2) });
    ents.push({ y: 15 * TS - 20, draw: c => Laurel.boca(c, 33 * TS - Wd.cam.x, 15 * TS - Wd.cam.y, 1) });
  },
};
const Laurel = {
  estatua(c, X, Y, s) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(X + 8, Y + 15, 9, 3, 0, 0, 7); c.fill();
    c.fillStyle = '#8a7a5a'; c.fillRect(X + 1, Y + 6, 14, 9); c.fillStyle = '#b8a888'; c.fillRect(X, Y + 5, 16, 2); c.fillStyle = '#6a5a42'; c.fillRect(X + 3, Y + 9, 10, 1);
    const g = c.createLinearGradient(X + 4, 0, X + 12, 0); g.addColorStop(0, '#8e8676'); g.addColorStop(0.5, '#c8c0ae'); g.addColorStop(1, '#7a7262');
    c.fillStyle = g; c.fillRect(X + 5, Y - 14, 6, 19); c.fillRect(X + 4, Y - 6, 8, 6);
    c.beginPath(); c.arc(X + 8, Y - 17, 3.4, 0, 7); c.fill();
    c.fillRect(X + (s % 2 ? 10 : 2), Y - 24, 2, 12);   // el brazo en alto
    c.strokeStyle = '#d4af37'; c.lineWidth = 1.2; c.beginPath(); c.arc(X + (s % 2 ? 11 : 3), Y - 26, 3.2, 0, 7); c.stroke();   // la corona de laurel
    LG.glow(c, X + (s % 2 ? 11 : 3), Y - 26, 7, '#ffd166', 0.25 + 0.1 * Math.sin(G.time * 2 + s));
  },
  boca(c, X, Y, w) {
    const ww = w * TS;
    c.fillStyle = '#5a4a32'; c.beginPath(); c.moveTo(X - 4, Y + TS); c.lineTo(X - 4, Y + 2); c.quadraticCurveTo(X + ww / 2, Y - 16, X + ww + 4, Y + 2); c.lineTo(X + ww + 4, Y + TS); c.fill();
    c.fillStyle = '#0c0806'; c.beginPath(); c.moveTo(X, Y + TS); c.lineTo(X, Y + 4); c.quadraticCurveTo(X + ww / 2, Y - 10, X + ww, Y + 4); c.lineTo(X + ww, Y + TS); c.fill();
    c.strokeStyle = '#b8a070'; c.lineWidth = 1; c.beginPath(); c.moveTo(X - 4, Y + TS); c.lineTo(X - 4, Y + 2); c.quadraticCurveTo(X + ww / 2, Y - 16, X + ww + 4, Y + 2); c.lineTo(X + ww + 4, Y + TS); c.stroke();
  },
};
// ---------------------------------------------------------------- la gruta sin luz
MAPS.laurel_gruta = {
  name: 'Gruta del Laurel', theme: 'dique', music: 'cave', bg: 'cave', indoor: true,
  rows: [
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCcCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCccccccccCCCCCcccccccccccCCCC',
    'CCcc*ccccccCCCccccc~~~ccccCCCC',
    'CCcccCCCccccccccccc~~~~cc*CCCC',
    'CCcccCCCCCCCCCCcccc~~~~ccccCCC',
    'CCcccccccccCCCCCCCccccccccccCC',
    'CCCCCCCcccccCCCCCCCCCCCCCcccCC',
    'CCCCCCCCcccccccccccccCCCCcccCC',
    'CCc*ccCCCCCCCCCCccccccCCCcccCC',
    'CCccccccccccCCCCCCCcccCCCcccCC',
    'CCccccCCCCcccccccCCcccccccccCC',
    'CCCCccCCCCccccc*ccCCCCCCCCcCCC',
    'CCCCccccccccCCCCccccccccccccCC',
    'CCCCCCCCCCccCCCCcccc~~~~ccccCC',
    'CCcccccccccccCCCcccc~~~~ccccCC',
    'CCcc~~~ccccccccccccccccccc*cCC',
    'CCcc~~~ccCCCCCCCCCCCCCCcccccCC',
    'CCcccccccCCCCccccccccCCCCCccCC',
    'CCCCCcccccccccccCCCcccccccccCC',
    'CCCCCCCCCCCCCcccCCCcccCCCCccCC',
    'CCCCCCCCCCCCCcccccccccCCCcccCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCcCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
  ],
  warps: [{ x: 25, y: 22, to: 'laurel', tx: 34, ty: 20, dir: 'down' }, { x: 3, y: 1, to: 'laurel', tx: 33, ty: 14, dir: 'up' }],
  encounters: { rate: 0.1, any: true, list: [['cuarzin', 58, 63, 1]] },
  encFor: () => [['cuarzin', 3], ['anillur', 2], ['brumhoc', 2], ['ojisa', 1], ['foseta', 2], ['morulin', 2], ['muesquin', 2], ['olm', 1], ['desman', 1], ['yelmito', 1]].filter(([s]) => SPECIES[s]).map(([s, w]) => [s, 58, 64, w]),
  npcs: [
    entrenador('lgr1', 14, 8, 'left', PJ('#2b1d14', '#8d6e63', '#3a2a22'), 'Espeleóloga Nuria', [['foseta', 62], ['cuarzin', 62], ['morulin', 63]].filter(([s]) => SPECIES[s]), 3300, '¡Shhh! Si gritas, se despiertan todos los ecos de la gruta. ...Bueno, ya da igual. ¡Combate!', 'Me he quedado a oscuras.', 'La salida está arriba a la izquierda. Sigue el agua.', 4),
    entrenador('lgr2', 24, 16, 'left', PJ('#e6e6ee', '#2b2d42', '#4a4a5a'), 'Monje del Laurel', [['brumhoc', 63], ['muesquin', 63], ['anillur', 64]].filter(([s]) => SPECIES[s]), 3500, 'Medito aquí desde hace años. Tu paso me ha distraído. Deberás compensarme con un combate.', 'Tu camino es más claro que esta gruta.', 'El campeón nuevo pasó por aquí. Me pidió perdón por hacer ruido. Muy educado.', 3),
    objeto('lgr1', 3, 3, 'ultraesfera', 2), objeto('lgr2', 25, 15, 'maxipocion', 1), objeto('lgr3', 2, 9, 'revivir', 2, true), objeto('lgr4', 14, 12, 'fruta_eco', 2),
  ],
};

// ---------------------------------------------------------------- CIUDAD CORONA
const COR = MB(44, 38).border('#');
COR.rect(13, 1, 18, 10, 'Ø').set(21, 10, 'D').set(22, 10, 'D');
COR.rect(15, 11, 14, 2, '=').vline(21, 13, 37).vline(22, 13, 37);
COR.rect(14, 18, 16, 7, '=').rect(21, 20, 2, 2, 'Ø').set(16, 21, 'F').set(27, 21, 'F');
COR.hline(1, 42, 21).hline(1, 42, 22).hline(1, 42, 31).hline(1, 42, 32);
COR.house(3, 14, 7); COR.vline(6, 17, 20);
COR.house(12, 14, 5); COR.vline(14, 17, 20);
COR.house(27, 14, 5); COR.vline(29, 17, 20);
COR.house(34, 14, 7); COR.vline(37, 17, 20);
COR.house(3, 26, 7); COR.vline(6, 29, 30);
COR.house(34, 26, 7); COR.vline(37, 29, 30);
COR.house(12, 26, 5); COR.vline(14, 29, 30);
COR.house(27, 26, 5); COR.vline(29, 29, 30);
COR.set(20, 35, 'S');
const COR_MASTILES = [[19, 14], [24, 14], [19, 27], [24, 27], [19, 34], [24, 34]];
COR_MASTILES.forEach(([x, y]) => COR.set(x, y, 'Ø'));
COR.scatter(1, 13, 42, 24, '#', 0.04, 301).scatter(1, 13, 42, 24, 'f', 0.06, 303);
COR.rect(21, 36, 2, 2, '=');
MAPS.corona = {
  name: 'Ciudad Corona', theme: 'ciudad', music: 'corona', bg: 'grass', town: true, mundo: true,
  rows: COR.rows(),
  warps: salida([[21, 37], [22, 37]], 'laurel', [4, 5], 1, 'down'),
  doors: [{ x: 21, y: 10, to: 'liga', tx: 10, ty: 13, dir: 'up' }, { x: 22, y: 10, to: 'liga', tx: 10, ty: 13, dir: 'up' }],
  fountains: [{ x: 16, y: 21 }, { x: 27, y: 21 }],
  signs: [{ x: 20, y: 35, text: 'CIUDAD CORONA, en la meseta del centro de Equia. Al norte: el Palacio de la Liga. «El laurel no se gana: se defiende.»' },
    { x: 21, y: 20, text: 'ESTATUA DEL PRIMER CAMPEÓN. Nadie recuerda su nombre: solo que, al ganar, devolvió la corona a la Liga y dijo «que la defienda el siguiente».', sinPoste: true },
    { x: 22, y: 20, text: 'ESTATUA DEL PRIMER CAMPEÓN. Nadie recuerda su nombre: solo que, al ganar, devolvió la corona a la Liga y dijo «que la defienda el siguiente».', sinPoste: true },
    { x: 21, y: 21, text: 'Al pie de la estatua, una placa: «Ningún campeón lo es solo. Detrás de cada uno hay un equipo, y un rival que no lo dejó dormirse».', sinPoste: true },
    { x: 22, y: 21, text: 'Al pie de la estatua, una placa: «Ningún campeón lo es solo. Detrás de cada uno hay un equipo, y un rival que no lo dejó dormirse».', sinPoste: true }],
  npcs: [
    vecino('VECINA DE CORONA', PAL.vecina, dlg([() => true, ['¿Vienes a la Liga? ¡Qué suerte! Hace unos días hubo campeón nuevo y la ciudad no habla de otra cosa.', 'Nadie sabe quién es. Dicen que es muy joven y que no quiso que se dijera su nombre.']], [() => Game.flag('liga_ivo'), ['¡Eres tú! ¡El campeón! ¿Me firmas la Esfera?']]), { id: 'cor_v1', x: 18, y: 23, dir: 'right', wander: true }),
    vecino('NIÑO DE CORONA', PAL.nino, dlg([() => true, ['¡Yo vi al campeón nuevo! Bueno, vi su espalda. ¡Llevaba un broche! ...Como todo el mundo, ya.']], [() => Game.flag('liga_ivo'), ['¡Te he visto en el muro de los campeones! ¡Debajo de tu amigo!']]), { id: 'cor_n', x: 26, y: 24, dir: 'left', wander: true }),
    vecino('GUARDIA DEL PALACIO', PAL.guardia, dlg([() => true, ['El Palacio de la Liga. Dentro esperan los cuatro altos mandos y el campeón.', 'Si caes, no pasa nada: vuelves al vestíbulo y lo intentas de nuevo. Eso sí, desde el primero.']], [() => Game.flag('liga_ivo'), ['¡Campeón! Los altos mandos están deseando la revancha.']]), { id: 'cor_g', x: 18, y: 12, dir: 'down', img: 'guardia' }),
    vecino('HISTORIADOR', PAL.viejo, ['La Liga es más antigua que la guerra. Durante once años estuvo cerrada: no se combatía por deporte mientras se combatía de verdad.', 'Después del armisticio, el primer campeón pidió que su estatua mirase a las dos orillas. Por eso Ciudad Corona está en el centro de todo.'], { id: 'cor_h', x: 25, y: 19, dir: 'down' }),
    vecino('ASPIRANTE', PJ('#6b3e1f', '#e84a5f', '#2f3a5c'), dlg([() => true, ['He perdido contra Ignar tres veces. Su sala quema. ¡Literalmente!', 'Consejo: lleva ecos de Agua y Tierra. Y algo para Planta, que Hiedra es la primera.']], [() => Game.flag('liga_ivo'), ['¿Has ganado a los cinco? ¿Seguidos? ...Me vuelvo a la Forja Brasa a entrenar.']]), { id: 'cor_a', x: 9, y: 22, dir: 'down', wander: true }),
  ],
  entidades(ents, Wd) {
    ents.push({ y: 10 * TS, draw: c => Corona.palacio(c, 13 * TS - Wd.cam.x, TS - Wd.cam.y, G.time) });
    ents.push({ y: 21 * TS, draw: c => Corona.estatua(c, 21 * TS - Wd.cam.x, 20 * TS - Wd.cam.y, G.time) });
    COR_MASTILES.forEach(([x, y], i) => ents.push({ y: y * TS - 0.05, draw: c => Corona.mastil(c, x * TS - Wd.cam.x, y * TS - Wd.cam.y, G.time, i) }));
    for (const f of MAPS.corona.fountains) ents.push({ y: f.y * TS - 0.05, draw: c => Corona.fuente(c, f.x * TS - Wd.cam.x, f.y * TS - Wd.cam.y, G.time) });
  },
  suelo(c, Wd) {   // escalinata ante el palacio
    const X = 15 * TS - Wd.cam.x, Y = 11 * TS - Wd.cam.y;
    for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#e2d8c4' : '#cfc3aa'; c.fillRect(X + k * 6, Y + k * 8, 14 * TS - k * 12, 8); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(X + k * 6, Y + k * 8 + 7, 14 * TS - k * 12, 1); }
    c.fillStyle = '#9a1626'; c.fillRect(21 * TS - Wd.cam.x + 2, Y, 2 * TS - 4, 32); c.fillStyle = '#ffd166'; c.fillRect(21 * TS - Wd.cam.x + 2, Y, 1.5, 32); c.fillRect(23 * TS - Wd.cam.x - 3.5, Y, 1.5, 32);
  },
};
// cerca del palacio la camara sube para que se vea entero (cupula, fronton y torres)
MAPS.corona.camBias = Wd => Math.max(0, Math.min(1, (20 * TS - Wd.player.py) / (9 * TS))) * 56;
(function () {
  const uc = World.updateCam;
  World.updateCam = function (snap) { uc.call(this, snap); const b = this.map && this.map.camBias ? this.map.camBias(this) : 0; if (b) this.cam.y = Math.max(0, Math.round(this.cam.y - b)); };
})();
const Corona = {
  // el palacio de la Liga: 18 casillas de ancho, columnata, frontón, cúpula dorada y dos torres
  palacio(c, X, Y, t) {
    const PW = 18 * TS, base = Y + 10 * TS - 2, cx = X + PW / 2;
    c.save();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(X + 4, base - 6, PW - 8, 8);
    // torres
    for (const tx of [X, X + PW - 32]) {
      const g = c.createLinearGradient(tx, 0, tx + 32, 0); g.addColorStop(0, '#c8bca0'); g.addColorStop(0.5, '#f2ead6'); g.addColorStop(1, '#b8ac90');
      c.fillStyle = g; c.fillRect(tx + 2, Y + 30, 28, base - Y - 30);
      c.fillStyle = '#2a3a8a'; c.beginPath(); c.moveTo(tx - 1, Y + 32); c.lineTo(tx + 16, Y + 2); c.lineTo(tx + 33, Y + 32); c.closePath(); c.fill();
      c.fillStyle = '#d4af37'; c.fillRect(tx - 1, Y + 31, 34, 3);
      for (let y = Y + 44; y < base - 20; y += 26) { c.fillStyle = '#2a1e10'; c.beginPath(); c.moveTo(tx + 11, y + 14); c.lineTo(tx + 11, y + 4); c.quadraticCurveTo(tx + 16, y - 2, tx + 21, y + 4); c.lineTo(tx + 21, y + 14); c.fill(); c.fillStyle = LG.a('#ffd88a', 0.75 + 0.2 * Math.sin(t * 2 + y)); c.fillRect(tx + 12.5, y + 5, 7, 8); }
      // bandera en lo alto
      const fc = tx === X ? '#ffd166' : '#9a5cff';
      c.fillStyle = '#5a4a32'; c.fillRect(tx + 15.5, Y - 14, 1.2, 18);
      c.fillStyle = fc; c.beginPath(); c.moveTo(tx + 16.7, Y - 14); for (let k = 0; k <= 12; k += 2) c.lineTo(tx + 16.7 + k, Y - 14 + Math.sin(t * 5 + k * 0.6) * 1.5); for (let k = 12; k >= 0; k -= 2) c.lineTo(tx + 16.7 + k, Y - 7 + Math.sin(t * 5 + k * 0.6) * 1.5); c.fill();
    }
    // cuerpo central
    const bx0 = X + 32, bx1 = X + PW - 32;
    { const g = c.createLinearGradient(0, Y + 64, 0, base); g.addColorStop(0, '#f4eedd'); g.addColorStop(1, '#d6cab0'); c.fillStyle = g; c.fillRect(bx0, Y + 64, bx1 - bx0, base - Y - 64); }
    // cupula
    { const dy = Y + 40, r = 40, g = c.createLinearGradient(cx - r, 0, cx + r, 0); g.addColorStop(0, '#9a7a28'); g.addColorStop(0.45, '#ffe08a'); g.addColorStop(1, '#8a6a20');
      c.fillStyle = '#e8e0cc'; c.fillRect(cx - r - 4, dy, 2 * r + 8, 14); c.fillStyle = g; c.beginPath(); c.arc(cx, dy, r, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(90,60,10,0.5)'; c.lineWidth = 0.8; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(cx + k * 11, dy); c.quadraticCurveTo(cx + k * 6, dy - r * 0.8, cx, dy - r); c.stroke(); }
      c.fillStyle = '#f4eedd'; c.fillRect(cx - 4, dy - r - 10, 8, 10); c.fillStyle = '#d4af37'; c.beginPath(); c.arc(cx, dy - r - 12, 3.5, 0, 7); c.fill(); LG.glow(c, cx, dy - r - 12, 14, '#ffe8a0', 0.4 + 0.2 * Math.sin(t * 2)); }
    // fronton
    c.fillStyle = '#efe6d2'; c.beginPath(); c.moveTo(bx0 + 20, Y + 66); c.lineTo(cx, Y + 46); c.lineTo(bx1 - 20, Y + 66); c.closePath(); c.fill();
    c.strokeStyle = '#d4af37'; c.lineWidth = 2; c.stroke(); LG.glifo(c, 'CAMPEON', cx, Y + 59, 6, '#d4af37');
    c.fillStyle = '#d4af37'; c.fillRect(bx0, Y + 64, bx1 - bx0, 5); c.fillStyle = '#8a6a20'; c.fillRect(bx0, Y + 69, bx1 - bx0, 2);
    for (let x = bx0 + 6; x < bx1 - 6; x += 10) { c.fillStyle = '#c8a040'; c.fillRect(x, Y + 72, 6, 3); }
    // columnata con estandartes y ventanas encendidas
    const nc = 9, step = (bx1 - bx0 - 16) / (nc - 1);
    for (let i = 0; i < nc - 1; i++) {
      const x = bx0 + 8 + i * step + step / 2;
      if (Math.abs(x - cx) < 20) continue;
      c.fillStyle = '#2a1e10'; c.beginPath(); c.moveTo(x - 6, base - 22); c.lineTo(x - 6, Y + 92); c.quadraticCurveTo(x, Y + 84, x + 6, Y + 92); c.lineTo(x + 6, base - 22); c.fill();
      c.fillStyle = LG.a('#ffd88a', 0.6 + 0.25 * Math.sin(t * 1.7 + i)); c.fillRect(x - 4.5, Y + 93, 9, base - 22 - Y - 93);
      const bc = i % 2 ? '#7b4ee0' : '#ffd166'; c.fillStyle = bc; c.beginPath(); c.moveTo(x - 5, Y + 78); c.lineTo(x + 5, Y + 78); c.lineTo(x + 5 + Math.sin(t * 2 + i) * 0.8, Y + 100); c.lineTo(x, Y + 104); c.lineTo(x - 5 + Math.sin(t * 2 + i) * 0.8, Y + 100); c.closePath(); c.fill();
    }
    for (let i = 0; i < nc; i++) {
      const x = bx0 + 8 + i * step; if (Math.abs(x - cx) < 14) continue;
      const g = c.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, '#cfc6b0'); g.addColorStop(0.4, '#ffffff'); g.addColorStop(1, '#b8ae96');
      c.fillStyle = g; c.fillRect(x - 4, Y + 76, 8, base - Y - 82); c.fillStyle = '#efe6d2'; c.fillRect(x - 6, Y + 74, 12, 4); c.fillRect(x - 6, base - 8, 12, 4);
    }
    // gran puerta
    c.fillStyle = '#d4af37'; c.beginPath(); c.moveTo(cx - 20, base); c.lineTo(cx - 20, Y + 112); c.quadraticCurveTo(cx, Y + 90, cx + 20, Y + 112); c.lineTo(cx + 20, base); c.fill();
    const gd = c.createLinearGradient(0, Y + 104, 0, base); gd.addColorStop(0, '#fff2c0'); gd.addColorStop(1, '#ffb860');
    c.fillStyle = gd; c.beginPath(); c.moveTo(cx - 16, base); c.lineTo(cx - 16, Y + 114); c.quadraticCurveTo(cx, Y + 95, cx + 16, Y + 114); c.lineTo(cx + 16, base); c.fill();
    LG.glow(c, cx, base - 10, 40, '#ffd88a', 0.35 + 0.1 * Math.sin(t * 2));
    c.fillStyle = '#9a1626'; c.fillRect(cx - 14, base - 3, 28, 3);
    c.restore();
  },
  estatua(c, X, Y, t) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(X + 16, Y + 30, 18, 5, 0, 0, 7); c.fill();
    c.fillStyle = '#a89a80'; c.fillRect(X + 2, Y + 14, 28, 16); c.fillStyle = '#d4c8ae'; c.fillRect(X, Y + 12, 32, 4); c.fillStyle = '#d4af37'; c.fillRect(X + 6, Y + 20, 20, 5); c.fillStyle = '#7a5a1a'; c.fillRect(X + 8, Y + 21.5, 16, 2);
    const g = c.createLinearGradient(X + 10, 0, X + 22, 0); g.addColorStop(0, '#8e8676'); g.addColorStop(0.5, '#d8d0be'); g.addColorStop(1, '#7a7262');
    c.fillStyle = g; c.fillRect(X + 12, Y - 18, 8, 30); c.beginPath(); c.moveTo(X + 9, Y + 12); c.lineTo(X + 12, Y - 8); c.lineTo(X + 20, Y - 8); c.lineTo(X + 23, Y + 12); c.fill();
    c.beginPath(); c.arc(X + 16, Y - 22, 5, 0, 7); c.fill();
    c.fillRect(X + 20, Y - 36, 3, 20); c.fillRect(X + 9, Y - 36, 3, 20);
    c.strokeStyle = '#d4af37'; c.lineWidth = 2; c.beginPath(); c.arc(X + 16, Y - 39, 7, Math.PI, 0); c.stroke();
    for (let k = 0; k < 7; k++) { const a = Math.PI + k * Math.PI / 6; c.fillStyle = '#e8c860'; c.beginPath(); c.ellipse(X + 16 + Math.cos(a) * 7, Y - 39 + Math.sin(a) * 7, 2.2, 1, a + Math.PI / 2, 0, 7); c.fill(); }
    LG.glow(c, X + 16, Y - 40, 18, '#ffe8a0', 0.25 + 0.12 * Math.sin(t * 2));
  },
  fuente(c, X, Y, t) {
    const cx = X + 8, cy = Y + 9;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx, cy + 6, 13, 4, 0, 0, 7); c.fill();
    c.fillStyle = '#bfb39a'; c.beginPath(); c.ellipse(cx, cy + 2, 12, 6, 0, 0, 7); c.fill();
    c.fillStyle = '#3f86e8'; c.beginPath(); c.ellipse(cx, cy + 1, 10, 4.5, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(220,240,255,0.6)'; c.lineWidth = 0.6; for (let k = 0; k < 2; k++) { const r = ((t * 0.8 + k * 0.5) % 1) * 9; c.globalAlpha = 1 - r / 9; c.beginPath(); c.ellipse(cx, cy + 1, r, r * 0.45, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = '#d4c8ae'; c.fillRect(cx - 1.5, cy - 9, 3, 10); c.fillStyle = '#d4af37'; c.fillRect(cx - 3, cy - 10, 6, 2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + t, ph = (t * 1.6 + k / 6) % 1; c.fillStyle = 'rgba(200,236,255,' + (1 - ph) + ')'; c.fillRect(cx + Math.cos(a) * ph * 8, cy - 10 + ph * ph * 12 - ph * 6, 1, 1); }
  },
  mastil(c, X, Y, t, i) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(X + 8, Y + 15, 7, 2.5, 0, 0, 7); c.fill();
    c.fillStyle = '#bfb39a'; c.fillRect(X + 3, Y + 9, 10, 6); c.fillStyle = '#d4af37'; c.fillRect(X + 2, Y + 8, 12, 2);
    c.fillStyle = '#6a5a42'; c.fillRect(X + 7.4, Y - 34, 1.4, 43); c.fillStyle = '#d4af37'; c.beginPath(); c.arc(X + 8, Y - 35, 1.8, 0, 7); c.fill();
    const col = i % 2 ? '#7b4ee0' : '#ffd166', col2 = i % 2 ? '#3a1f6a' : '#8a5a10';
    c.fillStyle = col; c.beginPath(); c.moveTo(X + 8.8, Y - 32);
    for (let k = 0; k <= 14; k += 2) c.lineTo(X + 8.8 + k, Y - 32 + Math.sin(t * 4 + k * 0.5 + i) * 1.6);
    for (let k = 14; k >= 0; k -= 2) c.lineTo(X + 8.8 + k, Y - 22 + Math.sin(t * 4 + k * 0.5 + i) * 1.6);
    c.closePath(); c.fill(); c.fillStyle = col2; LG.glifo(c, 'CAMPEON', X + 15.5, Y - 27 + Math.sin(t * 4 + 3.5 + i) * 1.6, 2.6, col2);
  },
};
// interiores de Ciudad Corona
houseInterior('corona', 6, 16, { name: 'Centro de reposo de Corona', style: 'ciudad', kind: 'centro', w: 13, h: 9, npcs: [
  Object.assign(curandero('ENFERMERA DE CORONA', PJ('#f78fb3', '#f4f1de', '#c264d9'), () => Game.flag('liga_ivo') ? '¡El campeón! ¿Descansan tus ecos un rato?' : '¿Descansan tus ecos antes de subir al palacio?'), { x: 6, y: 2 }),
  vecino('ENTRENADORA RETIRADA', PAL.vecina, ['Llegué hasta la sala de Ignar una vez. Desde entonces vengo aquí a ver entrar a los aspirantes.', 'Los que salen sonriendo son los que han perdido bien. Los que ganan... esos ya no salen por esta puerta.']),
] });
houseInterior('corona', 37, 16, { name: 'Tienda de Corona', style: 'ciudad', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO DE CORONA', PJ('#c98b3c', '#2a3a8a', '#3a2a22'), 'corona', 'Aquí arriba todo es más caro. Pero también mejor.'), { x: 5, y: 3 })] });
houseInterior('corona', 6, 28, { name: 'Museo de los campeones', style: 'ciudad', kind: 'museo', w: 15, h: 9, npcs: [
  vecino('GUÍA DEL MUSEO DE CORONA', PJ('#2b1d14', '#5a6fb0', '#2b2d42'), dlg([() => true, ['Aquí guardamos una prenda de cada campeón: una gorra, un broche, un cuaderno de combates...', 'La del campeón nuevo aún no ha llegado. Dijo que la traería cuando perdiera el título.']],
    [() => Game.flag('liga_ivo'), ['¡Ha llegado la prenda del último campeón! Una bufanda amarilla, de su abuela. Y una nota: «Para quien me ganó».']])),
  vecino('VISITANTE', PAL.residente, ['Mira esta vitrina: el cuaderno del primer campeón después del armisticio. Apuntaba los combates de los dos bandos en la misma página.']),
] });
houseInterior('corona', 14, 16, { name: 'Casa de Corona', style: 'ciudad', w: 11, h: 8, npcs: [
  vecino('ABUELA DE CORONA', PAL.viejo, ['En mis tiempos el campeón salía al balcón del palacio a saludar. Este de ahora no ha salido ni una vez.', 'Será tímido. O estará esperando a alguien.']),
] });
houseInterior('corona', 29, 16, { name: 'Casa del cronista', style: 'ciudad', w: 11, h: 8, npcs: [
  vecino('CRONISTA DE LA LIGA', PJ('#e6e6ee', '#3a5bd9', '#2b2d42'), dlg([() => true, ['Llevo cuarenta años escribiendo la crónica de la Liga. El último combate del antiguo campeón duró seis turnos.', 'El aspirante pidió que no apuntara su nombre. Es la primera página en blanco de mi crónica.']],
    [() => Game.flag('liga_ivo'), ['Ya puedo llenar la página en blanco. Y la siguiente, con tu nombre.']])),
] });
houseInterior('corona', 37, 28, { name: 'Casa de los aspirantes', style: 'ciudad', w: 13, h: 9, npcs: [
  entrenador('cor_e1', 3, 4, 'right', PJ('#6b3e1f', '#3bb273', '#2b2d42'), 'Aspirante Mireia', [['copalpin', 64], ['anillur', 64], ['garuda', 65]].filter(([s]) => SPECIES[s]), 3500, 'Mañana entro al palacio. Hoy necesito un último entrenamiento. ¿Me ayudas?', 'Vale. Mañana no. Pasado.', 'Los altos mandos curan a sus ecos entre combates. Tú no puedes. Lleva pociones.', 3),
  vecino('ASPIRANTE CANSADO', PAL.aldeano, ['Hiedra, Marea, Ignar... y luego un cuarto que nadie me ha sabido describir. Dicen que es alguien que mandaba mucho y ahora solo combate.']),
] });
houseInterior('corona', 14, 28, { name: 'Casa de Corona', style: 'ciudad', w: 11, h: 8, npcs: [vecino('VECINO DE CORONA', PAL.aldeano, ['Desde aquí se oyen los aplausos del palacio cuando alguien gana. Hace unos días se oyeron muy fuerte.'])] });
houseInterior('corona', 29, 28, { name: 'Casa de Corona', style: 'ciudad', w: 11, h: 8, npcs: [ecoMascota('silbita' in SPECIES ? 'silbita' : 'miguelo', 30, ['¡Fiiiu!', 'Silba la melodía de la Liga.'])] });

// ---------------------------------------------------------------- mismo render que el resto del mundo exterior (js/mundo.js):
// suelo procedural, casas, arboles, hierba alta y rocas con el arte de cada tema (se definen despues de mundo.js)
for (const id of ['laurel', 'corona']) { const m = MAPS[id]; m.render = 'biomas'; m.rows = ajustarCasas(m.rows); }
// ---------------------------------------------------------------- arte de los NPC nuevos (js/npc_arte3.js), por nombre, como en el resto del juego
(function () {
  const art = n => (typeof NPC_ART_LIGA !== 'undefined' && NPC_ART_LIGA[n]) || (typeof NPC_ART_BY_NAME2 !== 'undefined' && NPC_ART_BY_NAME2[n]) || null;
  for (const id in MAPS) {
    if (!/^(corona|laurel|liga|in_corona)/.test(id)) continue;
    for (const d of MAPS[id].npcs || []) {
      if (d.kind) continue;
      let img, name; try { img = d.img; name = d.name; } catch (e) { continue; }
      if (img || !name) continue;
      const a = art(name); if (a) Object.defineProperty(d, 'img', { value: a, configurable: true, enumerable: true, writable: true });
    }
  }
})();
// ---------------------------------------------------------------- region, viaje rapido y objetivos
Object.assign(REGION.nodes, {
  laurel: { n: 'Camino del Laurel', x: 290, y: 92, t: 'ruta' },
  corona: { n: 'Ciudad Corona', x: 232, y: 100, t: 'liga' },
});
REGION.links.push(['concordia', 'laurel'], ['laurel', 'corona']);
TRAVEL.push({ id: 'corona', n: 'Ciudad Corona', map: 'corona', x: 21, y: 26 });
