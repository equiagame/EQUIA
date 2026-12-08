'use strict';
// =====================================================================
//  MUSICAS DE LAS ZONAS NUEVAS (mismo formato que js/audio.js: un acorde por compas, 8 tiempos por compas)
// =====================================================================
Object.assign(SONGS, {
  // Aldea Robledal: aire de aldea, madera y huertos
  robledal: { bpm: 108, bass: 'walk', arp: 'updown', leadWave: 'triangle', leadVol: 0.21, arpVol: 0.03,
    chords: 'D G A D Bm G A D',
    lead: `F#5 - A5 - D6 - - - | B5 - G5 - D5 - - - | E5 - F#5 - G5 - A5 - | F#5 - - - D5 - . . |
           D5 - F#5 - B5 - - - | G5 - - - B5 - D6 - | C#6 - B5 - A5 - E5 - | D5 - - - - - . . |`,
    drums: ['k...h.h.k...h...', 'k...h.h.k.k.h.h.'] },
  // Ruta Salitre: brisa de costa
  salitre: { bpm: 116, bass: 'octave', arp: 'up', leadWave: 'pulse25', leadVol: 0.17, arpVol: 0.03,
    chords: 'F Dm Bb C F Am Bb C',
    lead: `C5 - F5 - A5 - - - | D5 - F5 - A5 - G5 - | F5 - D5 - Bb4 - - - | C5 - E5 - G5 - - - |
           A5 - - - C6 - A5 - | G5 - E5 - C5 - - - | D5 - F5 - Bb5 - A5 - | G5 - - - - - . . |`,
    drums: ['k...h...k...h.h.', 'k...h...k.k.h.hh'] },
  // Cala Brisa: pueblo de pescadores, tranquilo
  cala: { bpm: 96, bass: 'long', pad: true, leadWave: 'triangle', leadVol: 0.21,
    chords: 'G C G D Em C D G',
    lead: `D5 - - - B4 - D5 - | E5 - - - G5 - - - | B4 - - - D5 - G5 - | F#5 - - - A4 - - - |
           G5 - - - E5 - B4 - | C5 - E5 - G5 - - - | A5 - G5 - F#5 - D5 - | G5 - - - - - . . |`,
    drums: ['k.......h...h...'] },
  // Piedrahonda y las ruinas del primer faro: antiguo y misterioso
  ruinas: { bpm: 88, bass: 'long', pad: true, leadWave: 'triangle', leadVol: 0.2,
    chords: 'Dm Dm C C Bb Bb A A',
    lead: `D5 - - - F5 - A5 - | G5 - - - F5 - E5 - | E5 - - - G5 - C6 - | B5 - - - G5 - - - |
           F5 - - - D5 - Bb4 - | A4 - - - D5 - F5 - | E5 - - - C#5 - E5 - | A4 - - - - - . . |`,
    drums: ['k.......k...h...', 'k.......k.h.h...'] },
  // Caldera Roja: el volcan despierto
  caldera: { bpm: 140, bass: 'drive', arp: 'up', leadWave: 'square', leadVol: 0.15, arpVol: 0.03,
    chords: 'Em Em C D Em Em C B',
    lead: `E5 - G5 - B5 - - - | A5 - G5 - E5 - D5 - | E5 - - - C5 - E5 - | F#5 - - - D5 - - - |
           B5 - - - G5 - E5 - | G5 - A5 - B5 - E6 - | C6 - B5 - A5 - G5 - | F#5 - - - D#5 - . . |`,
    drums: ['x.h.s.hhx.h.s.h.', 'x.h.s.hhx.hxs.ss'] },
  // Paso de la Escarcha, Refugio Cumbre y Ladera Helada
  nieve: { bpm: 104, bass: 'pulse8', arp: 'updown', leadWave: 'triangle', leadVol: 0.21, arpVol: 0.035,
    chords: 'Am F C G Am F E E',
    lead: `A5 - - - E5 - C5 - | F5 - - - A5 - - - | G5 - E5 - C5 - - - | D5 - - - G5 - - - |
           C6 - - - B5 - A5 - | A5 - G5 - F5 - - - | E5 - - - G#5 - B5 - | E5 - - - - - . . |`,
    drums: ['k...h...k...h...', 'k...h...k.h.h.h.'] },
  // Villa Escarcha: calor de hogar en la nieve
  escarcha: { bpm: 92, bass: 'walk', pad: true, leadWave: 'triangle', leadVol: 0.2,
    chords: 'C Am Dm G C Em F G',
    lead: `E5 - G5 - C6 - - - | A5 - - - E5 - - - | F5 - A5 - D6 - - - | B5 - - - G5 - - - |
           C6 - - - G5 - E5 - | G5 - - - B5 - - - | A5 - C6 - F5 - A5 - | G5 - - - - - . . |`,
    drums: ['k.......h.......', 'k...k...h.......'] },
  // Ruta del Deshielo: primavera
  deshielo: { bpm: 120, bass: 'octave', arp: 'up', leadWave: 'pulse25', leadVol: 0.17, arpVol: 0.03,
    chords: 'G D Em C G D C D',
    lead: `G5 - B5 - D6 - - - | A5 - F#5 - D5 - - - | E5 - G5 - B5 - - - | C6 - - - G5 - E5 - |
           D6 - - - B5 - G5 - | A5 - - - F#5 - A5 - | G5 - E5 - C5 - E5 - | D5 - - - - - . . |`,
    drums: ['k...h...k...h.h.', 'k.h.h...k.k.h.h.'] },
  // Ciudad Concordia: la gran ciudad del Consejo
  concordia: { bpm: 110, bass: 'walk', arp: 'up', pad: true, leadWave: 'square', leadVol: 0.14, arpVol: 0.03,
    chords: 'Bb F Gm Eb Bb F Eb F',
    lead: `D5 - F5 - Bb5 - - - | C6 - - - A5 - F5 - | G5 - - - Bb5 - D6 - | C6 - - - G5 - Eb5 - |
           F5 - - - D6 - C6 - | A5 - - - F5 - C5 - | Eb5 - G5 - Bb5 - G5 - | F5 - - - - - . . |`,
    drums: ['k...h...k...h...', 'k...h...k.k.h.s.'] },
  // ---- una musica propia para cada pueblo y ciudad
  // Aldea Albor (la luz no se apaga): celestial, lidio, con campanitas
  albor: { bpm: 96, bass: 'long', arp: 'up', pad: true, padVol: 0.03, leadWave: 'triangle', leadVol: 0.22, arpVol: 0.022,
    chords: 'F G Em Am F G C C',
    lead: `A5 - C6 - F6 - E6 - | D6 - - - B5 - G5 - | G5 - B5 - E6 - D6 - | C6 - - - A5 - - - |
           F5 - A5 - C6 - B5 - | E6 - D6 - B5 - G5 - | C6 - E6 - G6 - E6 - | C6 - - - - - . . |`,
    drums: ['b.......h...b...', 'b...h...b.h.h...'] },
  // Aldea Velo (la niebla de la sombra): vals misterioso
  velo: { bpm: 84, bass: 'waltz', pad: true, padVol: 0.026, leadWave: 'pulse25', leadVol: 0.16,
    chords: 'Dm Gm A Dm Bb Gm A A',
    lead: `D5 - - - F5 - A5 - | Bb5 - - - A5 - G5 - | E5 - - - C#5 - E5 - | F5 - - - D5 - - - |
           D5 - - - F5 - Bb5 - | D6 - - - C6 - Bb5 - | A5 - - - G5 - E5 - | C#5 - - - - - . . |`,
    drums: ['k.....h...h.....', 'k.....h...h...o.'] },
  // Aldea Cauce (el oasis del rio seco): aire de desierto
  cauce: { bpm: 104, bass: 'pulse8', arp: 'updown', leadWave: 'pulse25', leadVol: 0.17, arpVol: 0.02,
    chords: 'E F E Am Dm F E E',
    lead: `E5 - F5 - G#5 - A5 - | C6 - - B5 A5 - G#5 - | B5 - - - G#5 - E5 - | A5 - C6 - E6 - - - |
           D6 - - C6 B5 - A5 - | C6 - - B5 A5 - F5 - | G#5 - - - B5 - D6 - | E6 - - - - - . . |`,
    drums: ['k..s..k.k.s.....', 'k..s..k.k.s.k.s.'] },
  // Forja Brasa: martillo y yunque
  forja: { bpm: 112, bass: 'octave', leadWave: 'square', leadVol: 0.14, lead2Wave: 'triangle', lead2Vol: 0.08,
    chords: 'Am Am F G Am Am E E',
    lead: `A4 - - C5 E5 - - A5 | G5 - - E5 C5 - - - | F5 - - A5 C6 - - A5 | B5 - - G5 D5 - - - |
           E5 - - A5 C6 - - E6 | D6 - - C6 B5 - A5 - | G#5 - - B5 E6 - - D6 | B5 - - - - - . . |`,
    lead2: `E4 - - - - - - - | C5 - - - - - - - | C5 - - - - - - - | D5 - - - - - - - |
            C5 - - - - - - - | E5 - - - - - - - | E5 - - - - - - - | G#4 - - - - - - - |`,
    drums: ['k...a...k.k.a...', 'k...a...k.k.a.a.'] },
  // Piedrahonda: pueblo antiguo del desierto, sereno (dorico)
  piedrahonda: { bpm: 92, bass: 'walk', pad: true, padVol: 0.024, leadWave: 'triangle', leadVol: 0.21,
    chords: 'Am D Am D G D Am Em',
    lead: `E5 - - - A5 - B5 - | C6 - - B5 A5 - F#5 - | E5 - - - C5 - E5 - | F#5 - - - D5 - - - |
           G5 - - - B5 - D6 - | C6 - - - A5 - F#5 - | A5 - - G5 E5 - C5 - | B4 - - - - - . . |`,
    drums: ['k.......h.......', 'k...k...h...h...'] },
  // Refugio Cumbre: calor de chimenea entre la nieve
  refugio: { bpm: 88, bass: 'waltz', pad: true, padVol: 0.026, leadWave: 'triangle', leadVol: 0.2, lead2Wave: 'triangle', lead2Vol: 0.1,
    chords: 'F C Dm Bb F C Bb C',
    lead: `A5 - - - C6 - A5 - | G5 - - - E5 - C5 - | F5 - - - A5 - D6 - | D6 - - - Bb5 - - - |
           C6 - - - A5 - F5 - | G5 - - - E5 - G5 - | F5 - - - D5 - Bb4 - | C5 - - - E5 - G5 - |`,
    lead2: `F4 - - - - - - - | E4 - - - - - - - | D4 - - - - - - - | F4 - - - - - - - |
            A4 - - - - - - - | G4 - - - - - - - | D4 - - - - - - - | E4 - - - - - - - |`,
    drums: ['k.......h.......'] },
  // las tiendas (antes sonaba la musica de Pueblo Brote en todas)
  tienda: { bpm: 120, bass: 'walk', arp: 'up', leadWave: 'pulse25', leadVol: 0.16, arpVol: 0.024,
    chords: 'G Em C D G Em C D',
    lead: `B5 - D6 - G5 - B5 - | E6 - - D6 B5 - G5 - | C6 - E6 - G6 - E6 - | F#6 - - E6 D6 - A5 - |
           B5 - D6 - G6 - D6 - | E6 - - G6 E6 - B5 - | C6 - - E6 D6 - C6 - | A5 - - - D6 - . . |`,
    drums: ['k...h...k...h.h.', 'k.h.h...k.k.h.h.'] },
});
