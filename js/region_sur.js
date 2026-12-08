'use strict';
// =====================================================================
//  EL SUR Y LAS SALIDAS DE LAS CUATRO TIERRAS
//  Dunas de Azahar (sur de Aldea Cauce) -> Piedrahonda (pueblo entre ruinas) -> Ruinas del primer faro (2 niveles).
//  Caldera Roja (este de Forja Brasa). Las Cuatro Tierras se abren tambien al norte: Santuario del Alba y Soto Umbrio.
// =====================================================================
// abre casillas en Las Cuatro Tierras (colision, dibujo y arboles pregenerados)
function tierrasAbrir(cells, c = '=') {
  const R = TIERRAS_DATA.rows.map(s => s.split('')), M = MAPS.tierras.rows.map(s => s.split(''));
  for (const [x, y] of cells) { R[y][x] = c; M[y][x] = c; }
  TIERRAS_DATA.rows = R.map(a => a.join('')); MAPS.tierras.rows = M.map(a => a.join(''));
  TIERRAS_DATA.props = TIERRAS_DATA.props.filter(([k, px, py]) => !cells.some(([x, y]) => Math.abs(px - x) <= 1 && py >= y - 1 && py <= y + 1));
}
tierrasAbrir([[20, 0], [21, 0], [20, 1], [21, 1], [20, 2], [21, 2], [57, 0], [58, 0], [57, 1], [58, 1], [57, 2], [58, 2], [6, 46], [7, 46], [6, 47], [7, 47], [62, 42], [63, 42], [62, 43], [63, 43]]);
MAPS.tierras.warps.push(...salida([[20, 0], [21, 0]], 'alba', [16, 17], 28, 'up'), ...salida([[57, 0], [58, 0]], 'soto', [18, 19], 32, 'up'),
  ...salida([[6, 47], [7, 47]], 'canon', [6, 7], 1, 'down'), ...salida([[63, 42], [63, 43]], 'crater', 1, [17, 18], 'right'));
MAPS.tierras.npcs.push(
  palNpc('vig_c1', 61, 42, 'right', PAL.guardia, 'VIGÍA DE LA FORJA', async () => G.say('VIGÍA DE LA FORJA', ['La Caldera Roja está despierta. Solo dejamos subir a entrenadores con cinco medallas.', 'Tienes ' + nMed() + '. Vuelve cuando seas más fuerte.']), { cond: () => nMed() < 5 }),
  palNpc('vig_c2', 61, 43, 'right', PAL.guardia, 'VIGÍA DE LA FORJA', async () => G.say('VIGÍA DE LA FORJA', ['Más allá está la Caldera Roja. Hace falta tener cinco medallas para subir.']), { cond: () => nMed() < 5 }),
  // aprendices delante de los gimnasios cerrados por un acontecimiento
  vecino('APRENDIZ SIROCO', 'aprendiz_c', [], { id: 'ap_arena', x: 21, y: 43, dir: 'left', cond: () => !Quest.done('inscripciones'), talk: async () => {
    if (nMed() < 3) return G.say('APRENDIZ SIROCO', ['Samira solo acepta retos de quien tenga tres medallas.']);
    if (!Quest.st('inscripciones')) { await G.say('APRENDIZ SIROCO', ['La líder Samira no está. Se fue a las ruinas de Piedrahonda, al sur de las dunas, detrás de unas inscripciones nuevas.', 'Dijo que volvería en un día. Han pasado cinco. ¿Puedes buscarla?']); Quest.start('inscripciones'); return; }
    return G.say('APRENDIZ SIROCO', ['Piedrahonda está al sur: sal de la aldea por abajo y cruza las Dunas de Azahar.']);
  } }),
  vecino('APRENDIZ CHISPA', 'aprendiz_d', [], { id: 'ap_acero', x: 50, y: 42, dir: 'right', cond: () => !Quest.done('caldera'), talk: async () => {
    if (nMed() < 5) return G.say('APRENDIZ CHISPA', ['Fermín acepta retos de quien tenga cinco medallas. Y de quien le traiga carbón, pero eso es otra historia.']);
    if (!Quest.st('caldera')) { await G.say('APRENDIZ CHISPA', ['El maestro Fermín subió a la Caldera Roja a por hierro de lava. Dijo que volvería al anochecer... de anteayer.', 'Desde entonces la montaña ruge más que nunca. ¡Por favor, búscalo! Sal por el este de la Forja.']); Quest.start('caldera'); return; }
    return G.say('APRENDIZ CHISPA', ['La Caldera Roja está al este de la Forja. ¡Ten cuidado con la lava!']);
  } }),
);
// ---------------------------------------------------------------- DUNAS DE AZAHAR
const DUN = MB(36, 32, 's').border('C');
DUN.rect(6, 0, 2, 1, '=').vline(6, 1, 9).vline(7, 1, 9).hline(6, 20, 8).hline(6, 20, 9).vline(19, 8, 19).vline(20, 8, 19).hline(19, 28, 18).hline(19, 28, 19).vline(27, 18, 26).vline(28, 18, 26).hline(27, 35, 25).hline(27, 35, 26);
DUN.blob(28, 6, 3, 2, '~').blob(28, 6, 5, 3, '.', 's').set(23, 4, 'T').set(33, 5, 'T').set(25, 9, 'T').set(31, 9, 'T');
DUN.rect(2, 11, 8, 6, ',').rect(23, 12, 9, 4, ',').rect(10, 24, 9, 5, ',').rect(30, 28, 4, 2, ',');
DUN.rect(8, 19, 9, 1, 'X').rect(8, 19, 1, 8, 'X').rect(16, 19, 1, 8, 'X').rect(9, 20, 7, 6, 'O').rect(9, 26, 3, 1, 'X').rect(13, 26, 3, 1, 'X').set(12, 26, 'O').set(10, 21, 'U').set(14, 21, 'U');
DUN.scatter(1, 1, 34, 30, 'r', 0.035, 31, 's').scatter(1, 1, 34, 30, 'C', 0.02, 37, 's').set(9, 2, 'S');
MAPS.canon = {
  name: 'Dunas de Azahar', theme: 'ruinas', music: 'desierto', bg: 'desierto', mundo: true,
  rows: DUN.rows(),
  warps: salida([[6, 0], [7, 0]], 'tierras', [6, 7], 45, 'up').concat(salida([[35, 25], [35, 26]], 'piedrahonda', 1, [14, 15], 'right')),
  signs: [{ x: 9, y: 2, text: 'DUNAS DE AZAHAR. Norte: Aldea Cauce. Este: Piedrahonda. «En la guerra, aquí corría un río.»' }],
  encounters: { rate: 0.12, list: [['saiga', 28, 32, 3]] },
  encFor: () => { const L = Math.max(28, progLv()); return [['saiga', 3], ['granujo', 3], ['datilo', 2], ['dunario', 2], ['pedreguin', 2], ['brujulo', 2], ['lumbri', 2], ['esfinge', 1], ['muesquin', 2], ['silbita', 1]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    ecoEspecial('esfinge_archivo', 12, 22, 'esfinge', () => Math.max(34, progLv() + 2), ['En el centro del «Archivo de las dunas», una Acertara te observa como si te hiciera una pregunta.', 'No esperes la respuesta: ¡ataca!']),
    { id: 'insc_dunas', x: 12, y: 20, kind: 'obj', icon: 'piedra', talk: async () => G.say('', ['Sobre la piedra: «Aquí guardaban los mapas del río. Cuando el agua se fue, se fueron los mapas».']) },
    entrenador('dun1', 13, 9, 'down', PJ('#f0d57a', '#c98b3c', '#f4f1de', '#d9a066'), 'Nómada Yusuf', [['saiga', 31], ['granujo', 32]], 900, 'La arena borra las huellas. Las de tu derrota también.', '¡La tormenta eras tú!', 'Las Narizca huelen el agua a kilómetros. Síguelas si te pierdes.'),
    entrenador('dun2', 24, 18, 'up', PJ('#6b3e1f', '#8d6e63', '#3a5a2a'), 'Arqueólogo Bastián', [['dunario', 32], ['brujulo', 33], ['datilo', 33]], 1000, '¡Cuidado con las piezas! ...Bueno, combate, pero con cuidado.', 'Me has dejado hecho polvo... arqueológico.', 'Samira lleva días bajo tierra en Piedrahonda. Es muy cabezota.'),
    entrenador('dun3', 31, 24, 'left', PJ('#2b1d14', '#2ec4b6', '#c98b3c', '#a86b3c'), 'Aguadora Leila', [['pedreguin', 33], ['saiga', 33]], 950, 'El agua del oasis es para todos. El combate, solo para ti.', '¡Me he quedado seca!', 'Antes del dique, el río pasaba justo por donde estás.'),
    objeto('dun1', 2, 16, 'superesfera', 3), objeto('dun2', 33, 3, 'fruta_eco', 1, true), objeto('dun3', 15, 25, 'remedio', 3), objeto('dun4', 10, 25, 'revivir', 1, true),
  ],
};
// ---------------------------------------------------------------- PIEDRAHONDA
const PIE = MB(38, 30).border('C');
PIE.rect(0, 14, 1, 2, '=').hline(1, 36, 14).hline(1, 36, 15).vline(18, 5, 28).vline(19, 5, 28);
PIE.rect(14, 1, 10, 4, 'X').set(18, 4, 'D').set(19, 4, 'X').rect(13, 4, 1, 1, 'U').rect(24, 4, 1, 1, 'U');
PIE.house(3, 3, 7); PIE.vline(6, 6, 13); PIE.house(27, 3, 5); PIE.vline(29, 6, 13);
PIE.house(3, 18, 5); PIE.set(5, 21, '='); PIE.hline(5, 17, 22); PIE.house(10, 18, 5); PIE.set(12, 21, '=');
PIE.house(23, 18, 5); PIE.set(25, 21, '='); PIE.hline(20, 32, 22); PIE.house(30, 18, 5); PIE.set(32, 21, '=');
PIE.house(4, 24, 5); PIE.set(6, 27, '='); PIE.hline(6, 17, 27); PIE.house(24, 24, 3); PIE.set(25, 27, '='); PIE.house(29, 24, 3); PIE.set(30, 27, '='); PIE.hline(20, 30, 27);
PIE.set(21, 10, 'F').set(16, 12, 'S').scatter(1, 1, 36, 28, 'r', 0.03, 41).scatter(1, 1, 36, 28, 'U', 0.012, 43).scatter(9, 7, 8, 6, ',', 0.5, 45).scatter(30, 7, 7, 6, ',', 0.5, 47);
MAPS.piedrahonda = {
  name: 'Piedrahonda', theme: 'ruinas', music: 'piedrahonda', bg: 'desierto', town: true, mundo: true,
  rows: PIE.rows(),
  warps: salida([[0, 14], [0, 15]], 'canon', 34, [25, 26], 'left'),
  doors: [{ x: 18, y: 4, to: 'ruinas', tx: 14, ty: 21, dir: 'up', cond: () => Quest.st('inscripciones') || nMed() >= 3, closed: 'La entrada a las ruinas está cerrada con una reja. Un cartel: «Solo personal de la excavación».' }],
  signs: [{ x: 16, y: 12, text: 'PIEDRAHONDA. Pueblo levantado sobre las ruinas del primer faro. Museo, excavación y la mejor sopa de dátiles del sur.' }],
  fountains: [{ x: 21, y: 10 }],
  encounters: { rate: 0.1, list: [['granujo', 30, 34, 3]] },
  encFor: () => { const L = Math.max(30, progLv()); return [['granujo', 3], ['gorgona', 1], ['datilo', 2], ['dunario', 2], ['solenodonte', 2]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    vecino('ARQUEÓLOGA JEFA NORA', PJ('#c98b3c', '#8d6e63', '#3a5a2a', '#d9a066'), dlg([() => true, ['Estas ruinas son de antes de la guerra. De antes de todo. Aquí estuvo el primer faro.', 'Samira bajó a la sala honda hace cinco días. Dice que hay inscripciones que cambian lo que sabemos de los legendarios.']], [() => Quest.done('inscripciones'), ['«Uno alumbra el paso, el otro lo que queda a los lados.» Llevo veinte años excavando para leer esa frase. Y la leíste tú primero.']]), { id: 'nora_arq', x: 21, y: 6, dir: 'down' }),
    vecino('NIÑO EXCAVADOR', PAL.nino, ['¡Yo encontré un trozo de cerámica! Bueno, era de la cocina de mi madre. Pero era muy viejo.'], { id: 'nexc', x: 25, y: 12, dir: 'left', wander: true }),
    vecino('ANCIANA DE PIEDRAHONDA', PAL.viejo, dlg([() => true, ['En el museo está el broche partido de mis abuelos. Ella era de la Luz y él de la Sombra.', 'Lo partieron el primer año de la guerra. Lo soldaron el día del armisticio. Yo nací porque aguantaron.']], [() => ST() >= 80, ['Dicen que los legendarios se han dejado tocar la mano. Mis abuelos lo habrían querido ver.']]), { id: 'anc_pie', x: 10, y: 15, dir: 'up' }),
    { id: 'kai_pied', x: 20, y: 13, dir: 'left', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => Quest.done('inscripciones') && !Game.flag('kai_pied'), trainer: { music: 'rival', flag: 'kai_pied', name: 'Ivo', boss: true, sight: 5, money: 1500, diff: 2,
      team: () => { const s = kaiStarter(); return equipo([['lumbri', 34], ['plumi', 34], [kaiFEco(0), 35], [s, 37]]); },
      intro: '¡Me he enterado! ¡Inscripciones sobre los dos legendarios! «No despertéis a uno sin el otro»... Da escalofríos.', defeat: 'Vale, vale. Tú también lo has entendido mejor que yo.', after: 'Los mayores dirán que son leyendas de antes de los mapas. Yo no pienso olvidarlo.' } },
    objeto('pie1', 35, 26, 'superpocion', 2), objeto('pie2', 2, 26, 'gafas_foco', 1, true),
  ],
};
defQuest('inscripciones', { cat: 'gym', t: 'Las inscripciones de Piedrahonda', giver: 'Aprendiz Siroco, Aldea Cauce', start: 'Habla con el aprendiz frente al gimnasio de Aldea Cauce (3 medallas)', avail: () => nMed() >= 3,
  d: 'La líder Samira bajó a las ruinas del primer faro, en Piedrahonda, a estudiar unas inscripciones. No ha vuelto y su gimnasio sigue cerrado.',
  steps: [{ t: 'Viaja a Piedrahonda (sur de Aldea Cauce, cruzando las Dunas de Azahar).', done: () => !!sx().visited.piedrahonda }, { t: 'Encuentra a Samira en la sala honda: baja por la escalera del fondo de la sala central de las ruinas.', done: () => Game.flag('samira_hallada') },
    { t: 'Lee las tres inscripciones de las ruinas.', done: () => Docs.has('piedra_faro') && Game.flag('ins_a') && Game.flag('ins_b') }, { t: 'Vuelve con Samira.', done: () => false }],
  reward: { items: [['superesfera', 5]], key: 'sello_sala' }, rewardText: '5 Superesferas, el Sello de la sala honda y el Gimnasio Arena abierto.',
  target: () => !sx().visited.piedrahonda ? { map: 'canon', x: 35, y: 25 }
    : !Game.flag('samira_hallada') ? (World.mapId === 'piedrahonda' ? { map: 'piedrahonda', x: 18, y: 4 } : World.mapId === 'ruinas' ? { map: 'ruinas', x: 15, y: 2 } : { map: 'ruinas_honda', x: 13, y: 3 })
    : World.mapId === 'ruinas' && Docs.has('piedra_faro') && Game.flag('ins_a') && Game.flag('ins_b') ? { map: 'ruinas', x: 15, y: 2 } : { map: 'ruinas_honda', x: 13, y: 3 } });
// ---------------------------------------------------------------- RUINAS DEL PRIMER FARO
MAPS.ruinas = {
  name: 'Ruinas del primer faro', theme: 'faro', music: 'ruinas', bg: 'cave', indoor: true,
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XOOOOOOOOXXXXXXXXXXXXOOOOOOOOX',
    'XOUOOOUOOXOOOOOOOOOOXOOUOOOUOX',
    'XOOOOOOOOXOOOOOOOOOOXOOOOOOOOX',
    'XOUOOOUOOOOOOUOOUOOOOOOUOOOUOX',
    'XOOOOOOOOXOOOOOOOOOOXOOOOOOOOX',
    'XOUOOOUOOXOOOOOOOOOOXOOUOOOUOX',
    'XOOOOOOOOXXXXOOOOXXXXOOOOOOOOX',
    'XXXXOXXXXXXXXOOOOXXXXXXXXOXXXX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XOOXXXXXOOOOUOOUOOOOXXXXXXOOOX',
    'XOOXOOOXOOOOOOOOOOOOXOOOOXOOOX',
    'XOOXOOOXOOOOOOOOOOOOXOOOOXOOOX',
    'XOOXOOOOOOOOOOOOOOOOOOOOOXOOOX',
    'XOOXXXXXOOOOUOOUOOOOXXXXXXOOOX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XXXXXXXXXXXOOOOOOOXXXXXXXXXXXX',
    'XXXXXXXXXXXOOOOOOOXXXXXXXXXXXX',
    'XXXXXXXXXXXOOOOOOOXXXXXXXXXXXX',
    'XXXXXXXXXXXOOOOOOOXXXXXXXXXXXX',
    'XXXXXXXXXXXXXXDXXXXXXXXXXXXXXX',
  ],
  doors: [{ x: 14, y: 22, to: 'piedrahonda', tx: 18, ty: 5, dir: 'down' }],
  warps: [{ x: 15, y: 2, to: 'ruinas_honda', tx: 13, ty: 18, dir: 'up' }],
  encounters: { rate: 0.08, any: true, list: [['gorgona', 32, 36, 1]] },
  encFor: () => { const L = Math.max(31, progLv()); return [['gorgona', 2], ['solenodonte', 3], ['cuarzin', 2], ['brumhoc', 1], ['esfinge', 1], ['murci', 3], ['gravin', 2], ['yelmito', 2], ['kentrito', 2]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    docObj('piedra_faro', 14, 4),
    { id: 'ins_a', x: 2, y: 3, kind: 'obj', icon: 'piedra', talk: async () => { await G.say('', ['Galería de las estatuas. Una inscripción a los pies de una figura con muchos ojos:', '«No guía quien manda, sino quien vuelve a por los que se quedan atrás.»']); Game.setFlag('ins_a'); } },
    { id: 'ins_b', x: 27, y: 3, kind: 'obj', icon: 'piedra', talk: async () => { await G.say('', ['Bajo un ave de piedra con las alas abiertas:', '«Sin camino, la niebla se lo traga todo. Sin otros caminos, el camino se vuelve muro.»']); Game.setFlag('ins_b'); } },
    ecoEspecial('gorgona_estatuas', 4, 5, 'gorgona', () => Math.max(35, progLv() + 2), ['Una de las estatuas... parpadea. ¡Es una Serpivela que se hacía pasar por piedra!']),
    entrenador('rui1', 12, 13, 'right', PJ('#6b3e1f', '#e0b87a', '#5a3a22'), 'Excavadora Pilar', [['solenodonte', 33], ['gravin', 34]], 1000, '¡No pises las piezas numeradas!', 'Vale, pisa lo que quieras.', 'Más abajo las paredes tienen más letras. Y más ecos raros.'),
    entrenador('rui2', 22, 9, 'down', PJ('#2b1d14', '#5a6fb0', '#2f3a5c'), 'Epigrafista Lino', [['cuarzin', 34], ['brumhoc', 34], ['murci', 35]], 1050, '¿Sabes leer estas letras? Yo tampoco. Pero sé luchar.', 'Me has dejado sin palabras. Literalmente.', 'Dicen que las inscripciones hablan de los legendarios como «guías», no como armas.'),
    objeto('rui1', 1, 16, 'ultraesfera', 2), objeto('rui2', 5, 13, 'maxipocion', 1, true), objeto('rui3', 28, 16, 'superpocion', 3),
  ],
};
// la bajada a la sala honda (15,2) se ve: escalones hacia abajo y un brillo que la senala
MAPS.ruinas.fx = (c, Wd) => {
  const x = 15 * TS - Math.round(Wd.cam.x), y = 2 * TS - Math.round(Wd.cam.y);
  c.fillStyle = '#120c16'; c.fillRect(x, y, TS, TS);
  ['#b8a888', '#8a7a64', '#6a5c4c', '#4a4038', '#302a26'].forEach((col, k) => { c.fillStyle = col; c.fillRect(x + 1 + k, y + 1 + k * 3, TS - 2 - k * 2, 2); });
  c.fillStyle = '#d8c8a0'; c.fillRect(x, y, TS, 1); c.fillRect(x, y, 1, TS); c.fillRect(x + TS - 1, y, 1, TS);
  const b = Math.abs(Math.sin(G.time * 3));
  c.globalAlpha = 0.5 + b * 0.5; c.fillStyle = '#ffd166';
  c.fillRect(x + 7, y - 9 - b * 2, 2, 5); c.fillRect(x + 5, y - 6 - b * 2, 6, 1); c.fillRect(x + 6, y - 5 - b * 2, 4, 1); c.fillRect(x + 7, y - 4 - b * 2, 2, 1);
  c.globalAlpha = 1;
};
MAPS.ruinas.signs = (MAPS.ruinas.signs || []).concat([{ x: 16, y: 3, text: 'Unas escaleras bajan hacia la oscuridad: «Sala honda». Se oye a alguien pasar páginas ahí abajo.' }]);
MAPS.ruinas_honda = {
  name: 'Ruinas del primer faro (sala honda)', theme: 'faro', music: 'ruinas', bg: 'cave', indoor: true,
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    'XXXXXXXXXXOOOOOOOXXXXXXXXXXX',
    'XXXXXXXXXXOOOEOOOXXXXXXXXXXX',
    'XXXXXXXXXXOOOOOOOXXXXXXXXXXX',
    'XXXXXXXXXXXXXOXXXXXXXXXXXXXX',
    'XOOOOOOOXXXXXOXXXXXOOOOOOOOX',
    'XOUOOOUOOOOOOOOOOOOOOUOOOUOX',
    'XOOOOOOOXXXXOOOXXXXOOOOOOOOX',
    'XOOOOOOOXXXXOOOXXXXOOOOOOOOX',
    'XXXXOXXXXXXXOOOXXXXXXXXOXXXX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XOOUOOOOOOOOOOOOOOOOOOOUOOOX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XXXXXXXXOOOOOOOOOOOOXXXXXXXX',
    'XOOOOOOOOOOUOOOOUOOOOOOOOOOX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XOOOOOOOOOOOOOOOOOOOOOOOOOOX',
    'XXXXXXXXXXXXOOOOXXXXXXXXXXXX',
    'XXXXXXXXXXXXOOOOXXXXXXXXXXXX',
    'XXXXXXXXXXXXXOOXXXXXXXXXXXXX',
  ],
  warps: [{ x: 13, y: 19, to: 'ruinas', tx: 15, ty: 3, dir: 'down' }, { x: 14, y: 19, to: 'ruinas', tx: 15, ty: 3, dir: 'down' }],
  dyn: [{ x: 13, y: 4, tile: 'X', cond: () => !Keys.has('sello_sala') }],
  encounters: { rate: 0.08, any: true, list: [['gorgona', 33, 37, 1]] },
  encFor: () => { const L = Math.max(33, progLv() + 1); return [['gorgona', 2], ['solenodonte', 3], ['cuarzin', 2], ['esfinge', 1], ['olm', 1], ['gravin', 2], ['yelmito', 2]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    vecino('SAMIRA', 'samira', [], { id: 'samira_r', x: 13, y: 6, dir: 'down', cond: () => !Quest.done('inscripciones'), talk: async () => {
      const N = 'SAMIRA';
      if (!Game.flag('samira_hallada')) {
        Game.setFlag('samira_hallada');
        if (!Quest.st('inscripciones')) Quest.start('inscripciones');
        return G.say(N, ['¿Me buscaban? ¿Ya han pasado cinco días? Aquí abajo se pierde la cuenta.', 'Mira estas paredes: hablan de Aurevía y Umbroscén como «guías», no como armas. Y siempre juntos.', 'Hay tres inscripciones principales en el piso de arriba. Léelas tú también: quiero saber si entiendes lo mismo que yo.']);
      }
      if (!(Docs.has('piedra_faro') && Game.flag('ins_a') && Game.flag('ins_b'))) return G.say(N, ['Faltan inscripciones. Están en el piso de arriba: la del centro y las de las dos galerías.']);
      await G.say(N, ['Lo has leído. «No despertéis a uno sin el otro.»', 'Cien años de guerra por despertar solo a uno... y la respuesta estaba aquí, bajo la arena.', 'Vuelvo al gimnasio. Toma este sello: abre la sala del fondo. Lo que hay dentro merece que lo veas tú.', 'Y luego ven a por tu medalla. No pienso ponértelo fácil.']);
      await Quest.finish('inscripciones');
    } }),
    docObj('estela_guias', 15, 2),
    ecoEspecial('esfinge_honda', 11, 2, 'esfinge', () => Math.max(38, progLv() + 3), ['En la sala sellada, una Esfíngora duerme junto a la estela. Al verte, abre los ojos despacio.'], () => Keys.has('sello_sala')),
    entrenador('rui3', 4, 11, 'right', PJ('#e6e6ee', '#7b4ee0', '#2b2d42'), 'Médium Celia', [['brumhoc', 35], ['murci', 35], ['gorgona', 36]], 1100, 'Las paredes susurran. ¿Las oyes?', 'Las paredes se ríen de mí...', 'Samira está justo al norte. No la molestes: lee rapidísimo.'),
    entrenador('rui4', 23, 15, 'left', PJ('#2b1d14', '#c98b3c', '#3a5a2a'), 'Topógrafo Rubén', [['gravin', 35], ['solenodonte', 36]], 1100, 'Estoy midiendo la sala. Mide tú tus fuerzas.', 'Error de cálculo.', 'Esta sala está justo debajo de donde estuvo el faro. Exactamente debajo.'),
    objeto('ruh1', 1, 5, 'fruta_eco', 1, true), objeto('ruh2', 26, 5, 'coraza_roble', 1), objeto('ruh3', 2, 16, 'revivir', 2),
  ],
};
// ---------------------------------------------------------------- CALDERA ROJA (este de Forja Brasa)
const CAD = MB(36, 34).border('C');
CAD.blob(27, 21, 6, 4, 'L').blob(13, 28, 7, 3, 'L').blob(30, 8, 3, 5, 'L');
CAD.scatter(1, 1, 34, 32, 'r', 0.05, 61, '.').scatter(1, 1, 34, 32, 'C', 0.03, 67, '.').rect(2, 21, 5, 5, ',').rect(26, 26, 7, 5, ',').rect(25, 12, 4, 5, ',');
CAD.rect(29, 21, 3, 3, '.').rect(0, 17, 1, 2, '=').hline(1, 10, 17).hline(1, 10, 18).vline(9, 10, 18).vline(10, 10, 18).hline(9, 22, 10).hline(9, 22, 11).vline(21, 4, 11).vline(22, 4, 11).rect(15, 2, 12, 3, '.').set(20, 3, 'O');
CAD.vline(9, 18, 21).vline(10, 18, 21).hline(9, 20, 21).hline(21, 28, 21, 'b').rect(23, 1, 11, 2, '.');
CAD.set(4, 15, 'S');
MAPS.crater = {
  name: 'Caldera Roja', theme: 'brasa', music: 'caldera', bg: 'volcan', mundo: true,
  rows: CAD.rows(),
  warps: salida([[0, 17], [0, 18]], 'tierras', 62, [42, 43], 'left'),
  signs: [{ x: 4, y: 15, text: 'CALDERA ROJA. «Aquí se fundieron las armas de la guerra.» Peligro: el volcán está despierto.' }],
  encounters: { rate: 0.12, list: [['lembris', 45, 50, 3]] },
  encFor: () => [['lembris', 3], ['chisquir', 3], ['barrotin', 2], ['chispico', 2], ['picantejo', 2], ['hormatiz', 2], ['lumbri', 2], ['tiznince', 1], ['sulfurin', 3], ['yelmito', 1], ['calderinix', 3]].map(([s, w]) => [s, 45, 50, w]),
  npcs: [
    vecino('FERMÍN', 'fermin', [], { id: 'fermin_c', x: 30, y: 22, dir: 'left', cond: () => !Quest.done('caldera'), talk: async () => {
      const N = 'FERMÍN';
      if (!Game.flag('fermin_hallado')) {
        Game.setFlag('fermin_hallado'); if (!Quest.st('caldera')) Quest.start('caldera');
        return G.say(N, ['¡Por fin alguien! Una colada de lava me cortó el camino de vuelta.', 'La montaña no ruge sola: arriba, en la boca de la caldera, hay un Trifauce enorme. Cada vez que ruge, la lava se mueve.', 'Si lo calmas, podré bajar. Mis ecos de acero no aguantan tanto calor.']);
      }
      if (!Game.flag('se_quimera_caldera')) return G.say(N, ['La boca de la caldera está al norte. ¡Cuidado con el Trifauce!']);
      await G.say(N, ['¿Lo has calmado? La lava ya baja tranquila.', 'Te debo una. Toma: carbón de la forja de mi abuelo. A los ecos de fuego les encanta.', 'Y ahora vuelve a la Forja. El combate que me debes no pienso perdértelo.']);
      await Quest.finish('caldera');
    } }),
    ecoEspecial('quimera_caldera', 20, 3, 'quimera', 50, ['En la boca de la caldera, un Trifauce de tres cabezas ruge contra el cielo.', 'Las tres cabezas te miran a la vez.'], () => Quest.st('caldera')),
    docObj('placa_fundicion', 16, 2),
    entrenador('cad1', 9, 13, 'down', PJ('#d94f3d', '#5a3a30', '#2a1a18', '#a86b3c'), 'Fundidora Ascen', [['chisquir', 46, 'cinta_fuerza'], ['barrotin', 47]], 1400, 'Aquí arriba solo suben los valientes y los despistados. ¿Cuál eres tú?', '¡Valiente, entonces!', 'Fermín subió hace dos días. Si está vivo, estará al este, junto a la lava.', 3),
    entrenador('cad2', 22, 15, 'left', PJ('#2b1d14', '#e84a5f', '#3a2a22', '#d9a066'), 'Vigía Ruy (hijo)', [['lembris', 47], ['chispico', 47], ['picantejo', 48, 'baya_aguante']], 1500, 'Mi padre vigila la lava desde la Forja. Yo vigilo desde aquí arriba.', 'Me has quemado... digo, ganado.', 'El rugido viene de arriba del todo. Nunca lo había oído tan fuerte.', 4),
    entrenador('cad3', 5, 24, 'up', PJ('#e6e6ee', '#3a3030', '#2a1a18'), 'Ermitaño Cendal', [['tiznince', 47], ['hormatiz', 48], ['lumbri', 48]], 1500, 'Vivo aquí desde que acabó la guerra. El fuego no pregunta de qué bando eres.', 'Hmm. Buen fuego el tuyo.', 'Las armas de los dos bandos se fundieron aquí juntas. De ellas salieron arados.', 3),
    objeto('cad1', 2, 26, 'maxipocion', 2), objeto('cad2', 33, 30, 'revivir', 2), objeto('cad3', 26, 13, 'fruta_eco', 2, true), objeto('cad4', 33, 2, 'ultraesfera', 3),
  ],
};
defQuest('caldera', { cat: 'gym', t: 'El rugido de la Caldera', giver: 'Aprendiz Chispa, Forja Brasa', start: 'Habla con la aprendiz frente al gimnasio de Forja Brasa (5 medallas)', avail: () => nMed() >= 5,
  d: 'El líder Fermín subió a la Caldera Roja a por hierro de lava y no ha vuelto. Desde entonces, el volcán ruge más que nunca.',
  steps: [{ t: 'Encuentra a Fermín en la Caldera Roja (al este de la Forja).', done: () => Game.flag('fermin_hallado') }, { t: 'Calma al eco que ruge en la boca de la caldera.', done: () => Game.flag('se_quimera_caldera') }, { t: 'Vuelve a hablar con Fermín.', done: () => false }],
  reward: { items: [['carbon_forja', 1], ['maxipocion', 2]] }, rewardText: 'Carbón de Forja, 2 Maxipociones y el Gimnasio Acero abierto.',
  target: () => !Game.flag('fermin_hallado') ? { map: 'crater', x: 30, y: 22 } : !Game.flag('se_quimera_caldera') ? { map: 'crater', x: 20, y: 3 } : { map: 'crater', x: 30, y: 22 } });
// interiores de Piedrahonda
houseInterior('piedrahonda', 6, 5, { name: 'Museo de Piedrahonda', style: 'ruina', kind: 'museo', w: 15, h: 10, stairs: [13, 2],
  npcs: [
    vecino('CONSERVADOR ÍÑIGO', PJ('#e6e6ee', '#5a6fb0', '#2b2d42', '#d9a066'), [], { x: 7, y: 7, dir: 'up', talk: async () => {
      const N = 'CONSERVADOR ÍÑIGO';
      if (Quest.done('inscripciones') && !Game.flag('g_inigo')) {
        Game.setFlag('g_inigo');
        await G.say(N, ['¡Así que tú ayudaste a Samira! Entonces mereces ver esto.', 'Una copia del cuaderno de uno de los dos fareros de la última noche de la guerra. El original está en el Archivo común de Puerto Ceniza.']);
        await Docs.read('cuaderno_farero'); return Game.addItem('fruta_eco', 1);
      }
      return G.say(N, ['Bienvenido al museo. Abajo, la vida antes y durante la guerra. Arriba, el armisticio.', 'Mira la vitrina del broche partido. Es lo más visitado... después de la sopa de dátiles.']);
    } }),
    docObj('broche_partido', 4, 4),
    { id: 'vit_m1', x: 10, y: 4, kind: 'obj', icon: 'reliquia', talk: async () => G.say('', ['Una vitrina con puntas de lanza fundidas y convertidas en una campanilla. La etiqueta: «Forja Brasa, año del armisticio».']) },
  ],
  floors: [{ name: 'Museo de Piedrahonda (planta alta)', kind: 'museo', w: 15, h: 9, stairs: [13, 7], npcs: [
    { id: 'vit_m2', x: 4, y: 4, kind: 'obj', icon: 'foto', talk: async () => G.say('', ['Una fotografía enorme: el monumento del puerto el día que se grabaron los nombres. Gente de los dos bandos, sin broche, mirando la piedra.']) },
    { id: 'vit_m3', x: 9, y: 4, kind: 'obj', icon: 'carta', talk: async () => G.say('', ['Copia del bando del armisticio. Al lado, un cuaderno abierto con dibujos de niños de las dos orillas: dos ecos, uno de luz y uno de sombra, durmiendo juntos.']) },
    vecino('VISITANTE', PAL.residente, ['Vine desde Concordia solo para ver este museo. En la ciudad tienen la biblioteca más grande de EQUIA, pero esto es otra cosa: aquí pasó.']),
  ] }] });
houseInterior('piedrahonda', 29, 5, { name: 'Centro de reposo de Piedrahonda', style: 'ruina', kind: 'centro', w: 13, h: 9, npcs: [Object.assign(curandero('CURANDERA DUNA', PJ('#2b1d14', '#f4f1de', '#c98b3c', '#a86b3c')), { x: 6, y: 2 }), vecino('EXCAVADOR AGOTADO', PAL.explorador, ['Tres días cavando para encontrar... un botón. Un botón de la guerra, eso sí.'])] });
houseInterior('piedrahonda', 5, 20, { name: 'Tienda de la excavación', style: 'ruina', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO DÁTIL', PJ('#6b3e1f', '#c98b3c', '#f4f1de', '#a86b3c'), 'piedrahonda', 'Picos, cepillos... y esferas, que es lo que tú quieres.'), { x: 5, y: 3 })] });
houseInterior('piedrahonda', 12, 20, { name: 'Casa de la anciana Ofelia', style: 'ruina', w: 11, h: 8, npcs: [vecino('NIETA DE OFELIA', PAL.nina, ['Mi abuela cuenta que sus abuelos se escribían cartas de una trinchera a otra. Con ecos mensajeros.', 'Una vez la carta llegó al bando equivocado. El capitán la leyó... y la mandó al sitio correcto.']), ecoMascota('datilo', 20, ['¡Drom!', 'El Dátilo mastica algo con mucha calma.'])] });
houseInterior('piedrahonda', 25, 20, { name: 'Casa del epigrafista', style: 'ruina', w: 11, h: 9, npcs: [vecino('EPIGRAFISTA MARTA', PJ('#3d5bd9', '#f4f1de', '#2b2d42'), dlg([() => true, ['Llevo años intentando leer las letras del primer faro. Son anteriores a cualquier mapa.', 'La palabra que más se repite significa algo así como «guía»... o «compañero de camino».']], [() => Docs.has('estela_guias'), ['¿Has leído la estela de la sala honda? «No despertéis a uno sin el otro». Llevo veinte años esperando confirmarlo.']]))] });
houseInterior('piedrahonda', 32, 20, { name: 'Casa de los Halcón', style: 'ruina', w: 10, h: 8, npcs: [regaloNpc('VIEJO HALCÓN', PAL.viejo, { flag: 'g_halcon', need: () => tieneTipo('ARENA'), needLines: ['De joven fui jinete de Dromuna. ¿Tienes algún eco de Arena? Me gustaría verlo.'], lines: ['¡Un eco de Arena! Mira cómo se le mete la arena entre los dedos... Me recuerda a mi juventud.', 'Toma, para que lo cuides: una baya que aguanta lo que no aguanta nadie.'], give: { items: [['baya_aguante', 1]] }, after: ['La arena borra las huellas, pero no los recuerdos.'] })] });
houseInterior('piedrahonda', 6, 26, { name: 'Casa abandonada', style: 'abandonada', kind: 'abandonada', w: 11, h: 8, npcs: [{ id: 'nota_ab', x: 5, y: 3, kind: 'obj', icon: 'carta', talk: async () => G.say('', ['Una nota en la mesa: «Nos vamos a Concordia. Allí hay trabajo en la reconstrucción. Dejamos la llave de la bodega debajo del barril».']) }, objeto('pie_ab', 8, 5, 'ultraesfera', 2, true)] });
houseInterior('piedrahonda', 25, 26, { name: 'Tienda de campaña de la excavación', style: 'ruina', w: 9, h: 7, npcs: [vecino('ESTUDIANTE', PAL.residente, ['Dormimos aquí para no perder tiempo. Bueno, y porque las casas del pueblo están llenas de turistas.'])] });
houseInterior('piedrahonda', 30, 26, { name: 'Almacén de piezas', style: 'ruina', kind: 'taller', w: 9, h: 7, npcs: [{ id: 'caja_pie', x: 4, y: 3, kind: 'obj', icon: 'reliquia', talk: async () => G.say('', ['Cajas con piezas numeradas: «PIEZA 1.204: fragmento de faro. PIEZA 1.205: fragmento de faro. PIEZA 1.206: cuchara».']) }] });
