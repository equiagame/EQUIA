'use strict';
// =====================================================================
//  EL NORTE: Paso de la Escarcha (desde la cima del Risco Alto), Refugio Cumbre, Ladera Helada,
//  Villa Escarcha (Gimnasio Hielo), Ruta del Deshielo y Ciudad Concordia (Gimnasio Psiquico).
// =====================================================================
// maestro que ensena un movimiento especial (una sola vez)
function maestroMov(name, look, o, extra = {}) {
  const npc = vecino(name, look, [], extra);
  npc.talk = async () => {
    if (Game.flag(o.flag)) return G.say(name, o.after || ['Practica lo que te enseñé.']);
    if (o.need && !o.need()) return G.say(name, o.needLines);
    await G.say(name, o.lines);
    const opts = o.moves.map(id => MOVES[id].n + ' (' + EL_INFO[MOVES[id].el].n + ')').concat(['Ahora no']);
    const r = await G.ask(name, '¿Qué movimiento quieres aprender?', opts);
    if (r == null || r >= o.moves.length) return;
    if (await enseñarMovimiento(o.moves[r], name)) Game.setFlag(o.flag);
  };
  return npc;
}
// el Risco Alto se abre por la cima (el antiguo gimnasio de Hielo se muda a Villa Escarcha)
(function () {
  const r = MAPS.pico.rows.map(s => s.split('')); r[0][14] = 'm'; MAPS.pico.rows = r.map(a => a.join(''));
  MAPS.pico.warps.push({ x: 14, y: 0, to: 'paso', tx: 14, ty: 34, dir: 'up' });
  MAPS.pico.signs = (MAPS.pico.signs || []).concat([{ x: 12, y: 4, text: 'CIMA DEL RISCO ALTO. Norte: Paso de la Escarcha, Refugio Cumbre y Villa Escarcha.' }]);
  const rr = MAPS.pico.rows.map(s => s.split('')); rr[4][12] = 'S'; MAPS.pico.rows = rr.map(a => a.join(''));
  // el camino al Risco: cerrado por la crecida y, despues, solo para quien tenga cinco medallas
  MAPS.villa.npcs.push(palNpc('bl_risco2', 20, 1, 'down', PAL.guardia, 'GUARDIA', async () => G.say('GUARDIA', ['El camino del Risco Alto ya está despejado, pero arriba el tiempo es muy duro.', 'Solo dejamos pasar a entrenadores con cinco medallas. Tienes ' + nMed() + '.']), { cond: () => ST() >= 71 && nMed() < 5 }));
})();
// ---------------------------------------------------------------- PASO DE LA ESCARCHA
const PAS = MB(30, 36).border('C');
PAS.blob(24, 28, 3, 2, '~').scatter(1, 1, 28, 34, 'C', 0.07, 71).scatter(1, 1, 28, 34, 'T', 0.06, 73);
PAS.rect(9, 30, 4, 4, ',').rect(17, 20, 8, 5, ',').rect(3, 10, 10, 6, ',').rect(24, 11, 4, 6, ',').rect(2, 1, 6, 4, '.').set(3, 3, '*').set(26, 3, '*');
PAS.rect(14, 35, 2, 1, '=').rect(16, 0, 2, 1, '=').vline(14, 28, 34).vline(15, 28, 34).hline(6, 15, 28).hline(6, 15, 29).vline(6, 18, 29).vline(7, 18, 29).hline(6, 22, 18).hline(6, 22, 19).vline(21, 8, 19).vline(22, 8, 19).hline(16, 22, 8).hline(16, 22, 9).vline(16, 1, 9).vline(17, 1, 9).hline(8, 15, 3).set(13, 32, 'S');
MAPS.paso = {
  name: 'Paso de la Escarcha', theme: 'nieve', music: 'nieve', bg: 'mountain', mundo: true,
  rows: PAS.rows(),
  warps: salida([[14, 35], [15, 35]], 'pico', 14, 1, 'down').concat(salida([[16, 0], [17, 0]], 'refugio', [16, 17], 24, 'up')),
  signs: [{ x: 13, y: 32, text: 'PASO DE LA ESCARCHA. Norte: Refugio Cumbre. «Aquí se salvaron, atados a la misma cuerda, soldados de los dos bandos.»' }],
  encounters: { rate: 0.12, list: [['cabrihielo', 48, 53, 3]] },
  encFor: () => [['cabrihielo', 3], ['nivilla', 2], ['lanubin', 2], ['copalpin', 2], ['cuarzin', 2], ['ojisa', 2], ['perlafoca', 1], ['sleipnir', 1], ['nivo', 1], ['miraboc', 2], ['nivipata', 2], ['sierpita', 1], ['foseta', 1]].map(([s, w]) => [s, 48, 53, w]),
  npcs: [
    ecoEspecial('sleipnir_paso', 4, 2, 'sleipnir', 54, ['En la cornisa, un Sleipnival de ocho patas rasca el hielo. El viento helado sale de sus crines.', '¡Te ha visto!']),
    entrenador('pas1', 8, 18, 'right', PAL.alpinista, 'Alpinista Gorka', [['cabrihielo', 49], ['guijo', 50, 'coraza_roble']], 1600, 'El frío te enseña a no desperdiciar ni un paso. ¿Y a luchar?', '¡Avalancha de derrota!', 'En el refugio hay un maestro que enseña ataques de hielo.', 4),
    entrenador('pas2', 21, 12, 'down', PJ('#f0d57a', '#4d7de0', '#f4f1de'), 'Esquiadora Inés', [['nivilla', 50], ['lanubin', 50], ['copalpin', 51, 'pluma_veloz']], 1700, '¡Bajo la ladera más rápido que nadie! ¿Combate?', 'Me he caído... en el combate.', 'Villa Escarcha está pasando la Ladera Helada, hacia el este del refugio.', 4),
    objeto('pas1', 26, 4, 'ultraesfera', 2), objeto('pas2', 2, 13, 'maxipocion', 1), objeto('pas3', 27, 30, 'fruta_eco', 2, true),
  ],
};
// ---------------------------------------------------------------- REFUGIO CUMBRE
const REF = MB(34, 26).border('T');
REF.rect(16, 25, 2, 1, '=').rect(33, 12, 1, 2, '=').vline(16, 14, 24).vline(17, 14, 24).hline(2, 32, 12).hline(2, 32, 13);
REF.house(3, 4, 7); REF.vline(6, 7, 11); REF.house(12, 4, 5); REF.vline(14, 7, 11); REF.house(20, 4, 5); REF.vline(22, 7, 11); REF.house(27, 4, 5); REF.vline(29, 7, 11);
REF.house(3, 16, 5); REF.house(23, 16, 5); REF.house(28, 16, 5); REF.hline(5, 30, 19);
REF.set(15, 10, 'S').scatter(1, 1, 32, 24, 'T', 0.06, 81).scatter(1, 20, 32, 4, ',', 0.35, 83);
MAPS.refugio = {
  name: 'Refugio Cumbre', theme: 'nieve', music: 'refugio', bg: 'mountain', town: true, mundo: true,
  rows: REF.rows(),
  warps: salida([[16, 25], [17, 25]], 'paso', [16, 17], 1, 'down').concat(salida([[33, 12], [33, 13]], 'ladera', 1, [12, 13], 'right')),
  signs: [{ x: 15, y: 10, text: 'REFUGIO CUMBRE. Fuego, sopa y una cuerda para quien la necesite. Este: Ladera Helada y Villa Escarcha.' }],
  encounters: { rate: 0.08, list: [['cabrihielo', 48, 52, 3], ['lanubin', 48, 52, 2], ['nivilla', 48, 52, 1], ['nivipata', 48, 52, 2]] },
  npcs: [
    vecino('GUÍA DE MONTAÑA', PAL.alpinista, dlg([() => true, ['El refugio lleva aquí desde antes de la guerra. Durante la guerra no tenía bando: tenía mantas.', 'Si vas a la Ladera Helada, ve con cuidado. Dos alpinistas no han vuelto desde ayer.']], [() => Quest.done('cordada'), ['Hugo y Vera están bien gracias a ti y a tu amigo. Esta noche invita la casa.']]), { id: 'guia_ref', x: 18, y: 14, dir: 'down' }),
    vecino('NIÑO DEL REFUGIO', PAL.nino, ['¡Mi padre dice que en la cima del paso vive un caballo de ocho patas! Yo no le creo. Bueno, un poco sí.'], { id: 'nref', x: 10, y: 13, dir: 'right', wander: true }),
    objeto('ref1', 32, 22, 'superpocion', 3),
  ],
};
houseInterior('refugio', 6, 6, { name: 'Refugio de montaña', style: 'nieve', kind: 'posada', w: 14, h: 10, npcs: [
  Object.assign(curandero('GUARDESA MARTA', PJ('#6b3e1f', '#c2412f', '#3a2a22', '#d9a066'), '¿Te quedas a calentarte? Tus ecos también lo agradecerán.'), { x: 6, y: 3 }),
  vecino('ALPINISTA VIEJO', PAL.viejo, ['En la guerra, este refugio acogió a soldados de los dos bandos la misma noche. Nadie preguntó. Hacía demasiado frío para preguntar.']),
  docObj('foto_cordada', 11, 3),
] });
houseInterior('refugio', 14, 6, { name: 'Tienda del refugio', style: 'nieve', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERA ESCARCHA', PJ('#e6e6ee', '#4d7de0', '#2b2d42'), 'refugio', 'Aquí arriba todo cuesta subirlo. Pero merece la pena.'), { x: 5, y: 3 })] });
houseInterior('refugio', 22, 6, { name: 'Casa del maestro Iceo', style: 'nieve', w: 11, h: 8, npcs: [
  maestroMov('MAESTRO ICEO', PJ('#e6e6ee', '#5a6a8a', '#2b2d42', '#d9a066'), { flag: 'mm_iceo', moves: ['ventisca', 'glaciar', 'aurora_boreal'], lines: ['El hielo no es frío: es paciencia. Puedo enseñarle a uno de tus ecos de Hielo un ataque de verdad.'], after: ['El hielo se gana gota a gota.'] }),
] });
houseInterior('refugio', 29, 6, { name: 'Ermita de la cumbre', style: 'nieve', kind: 'santuario', w: 11, h: 9, npcs: [
  vecino('ERMITAÑA LUCE', PJ('#d8d0e0', '#f4f1de', '#8a8098', '#e6c8b0'), ['Aquí se rezaba por los que no volvían de la montaña. En la guerra, se rezaba por todos los que no volvían.', 'Los nombres de la pared son de los dos bandos. Nadie los separó nunca.']),
  { id: 'pared_ermita', x: 5, y: 2, kind: 'obj', icon: 'piedra', talk: async () => G.say('', ['Nombres grabados en la piedra, sin broche ni bando. Junto a algunos, una flor de escarcha seca.']) },
] });
houseInterior('refugio', 5, 18, { name: 'Casa de la fotógrafa', style: 'nieve', w: 11, h: 8, npcs: [vecino('FOTÓGRAFA ALBA', PJ('#3d5bd9', '#ffd166', '#2b2d42'), ['Mi abuelo sacó la foto de la primera cordada después de la guerra. Está en el refugio, junto a la chimenea.', 'Yo fotografío ecos. Los de aquí arriba nunca posan quietos.']), ecoMascota('lanubin', 40, ['¡Beeee!', 'El Carnerube parece una nube con patas.'])] });
houseInterior('refugio', 25, 18, { name: 'Casa del guía', style: 'nieve', w: 10, h: 8, npcs: [vecino('MUJER DEL GUÍA', PAL.vecina, ['Mi marido se pasa el día en la puerta del refugio. Dice que así ve venir el tiempo... y a la gente.']), objeto('ref_casa', 6, 3, 'remedio', 3, true)] });
houseInterior('refugio', 30, 18, { name: 'Leñera', style: 'nieve', kind: 'taller', w: 10, h: 7, npcs: [{ id: 'lena_ref', x: 4, y: 3, kind: 'obj', icon: 'bolsa', talk: async () => G.say('', ['Leña apilada hasta el techo. Detrás, alguien ha escondido una caja de galletas.']) }, objeto('ref_lena', 7, 4, 'fruta_eco', 1, true)] });
// ---------------------------------------------------------------- LADERA HELADA
const LAD = MB(40, 26).border('C');
LAD.scatter(1, 1, 38, 24, 'C', 0.05, 91).scatter(1, 1, 38, 24, 'T', 0.05, 93).rect(2, 15, 8, 6, ',').rect(14, 8, 5, 6, ',').rect(31, 12, 7, 8, ',').blob(6, 5, 3, 2, '~');
LAD.vline(20, 7, 24, 'v').vline(21, 7, 24, 'v').rect(22, 17, 8, 1, 'C').rect(29, 17, 1, 8, 'C').rect(22, 24, 7, 1, 'C').rect(22, 18, 7, 6, '.').set(23, 23, 'h').set(19, 16, 'h');
LAD.rect(0, 12, 1, 2, '=').rect(39, 8, 1, 2, '=').hline(1, 12, 12).hline(1, 12, 13).vline(11, 4, 13).vline(12, 4, 13).hline(11, 30, 4).hline(11, 30, 5).vline(29, 4, 9).vline(30, 4, 9).hline(29, 38, 8).hline(29, 38, 9);
LAD.set(17, 15, '.').set(18, 16, '.').set(18, 15, '.');
MAPS.ladera = {
  name: 'Ladera Helada', theme: 'nieve', music: 'nieve', bg: 'mountain', mundo: true,
  rows: LAD.rows(),
  warps: salida([[0, 12], [0, 13]], 'refugio', 32, [12, 13], 'left').concat(salida([[39, 8], [39, 9]], 'escarcha', 1, [14, 15], 'right'),
    [{ x: 19, y: 16, to: 'ladera', tx: 23, ty: 21, dir: 'down', cond: () => Keys.has('cuerda') }, { x: 23, y: 23, to: 'ladera', tx: 18, ty: 16, dir: 'left' }]),
  encounters: { rate: 0.12, list: [['cabrihielo', 50, 55, 3]] },
  encFor: () => [['cabrihielo', 3], ['nivilla', 2], ['perlafoca', 2], ['salpico', 2], ['lanubin', 2], ['glaucus', 1], ['sleipnir', 1], ['brumhoc', 1], ['nivipata', 2], ['felparin', 2]].map(([s, w]) => [s, 50, 55, w]),
  npcs: [
    { id: 'ivo_lad', x: 3, y: 11, dir: 'right', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => !Quest.done('cordada') && ST() < 75, talk: async () => {
      if (Quest.on('cordada')) {
        if (Game.flag('alp_hugo') && Game.flag('alp_vera')) { await G.say('IVO', ['¡Los dos a salvo! Vera dice que la sacaste tú de la grieta. Y Hugo, que le diste tu bufanda.', '...Vale, eso último me lo invento. Pero quedaba bien.', 'Toma, esto me lo dio mi abuela para el frío. A ti te hará más falta en Villa Escarcha.']); return Quest.finish('cordada'); }
        return G.say('IVO', [!Game.flag('alp_hugo') ? 'Hugo iba por el camino de arriba, hacia el este.' : 'Vera se cayó en la grieta. Con la cuerda puedes bajar por el borde, al oeste de la grieta.']);
      }
      await G.say('IVO', ['¡Tú por aquí! Llevo una hora buscando a dos alpinistas del refugio: Hugo y Vera.', 'Hugo iba por el camino de arriba. Vera... creo que se cayó a la grieta del centro.', 'Toma esta cuerda del refugio. Tú bajas a la grieta; yo vigilo el camino por si vuelven.']);
      Quest.start('cordada'); Keys.give('cuerda');
    } },
    vecino('ALPINISTA HUGO', PAL.alpinista, [], { id: 'hugo', x: 33, y: 3, dir: 'down', cond: () => !Quest.done('cordada'), talk: async () => {
      if (!Quest.on('cordada')) return G.say('ALPINISTA HUGO', ['Me he torcido el tobillo... Espero a que alguien venga del refugio.']);
      if (!Game.flag('alp_hugo')) { Game.setFlag('alp_hugo'); sfx('ok'); return G.say('ALPINISTA HUGO', ['¿Te manda Ivo? ¡Gracias! Me torcí el tobillo y no podía bajar.', 'Puedo volver despacio al refugio. Busca a Vera, por favor: se resbaló en la grieta.']); }
      return G.say('ALPINISTA HUGO', ['Vuelvo despacio. Busca a Vera.']);
    } }),
    vecino('ALPINISTA VERA', PJ('#d94f3d', '#4d7de0', '#2b2d42'), [], { id: 'vera', x: 26, y: 20, dir: 'left', cond: () => !Quest.done('cordada'), talk: async () => {
      if (!Game.flag('alp_vera')) { Game.setFlag('alp_vera'); sfx('ok'); return G.say('ALPINISTA VERA', ['¡Una cuerda! ¡Por fin! Llevo aquí desde ayer, comiendo nieve.', 'Subo detrás de ti. Dile a Ivo que le debo un chocolate caliente.']); }
      return G.say('ALPINISTA VERA', ['Sube tú primero, yo te sigo.']);
    } }),
    entrenador('lad1', 15, 5, 'down', PAL.alpinista, 'Alpinista Íñigo', [['cabrihielo', 51], ['perlafoca', 52]], 1800, 'La ladera es traicionera. Como yo en combate.', 'Me resbalé.', 'Villa Escarcha está al este. Nieves es dura... pero justa.', 4),
    entrenador('lad2', 34, 15, 'left', PJ('#e6e6ee', '#3a5bd9', '#f4f1de'), 'Patinadora Hielo', [['salpico', 52], ['glaucus', 52], ['nivilla', 53, 'velo_seda']], 1900, '¡Giro triple y combate!', '¡Me he caído de culo!', 'Para el gimnasio de Hielo, lleva Fuego, Acero o Tierra.', 3),
    objeto('lad1', 27, 19, 'ultraesfera', 3), objeto('lad2', 2, 24, 'maxipocion', 2), objeto('lad3', 37, 23, 'cinta_fuerza', 1, true),
  ],
};
defQuest('cordada', { t: 'La cordada perdida', giver: 'Ivo, Ladera Helada', start: 'Habla con Ivo al entrar en la Ladera Helada', avail: () => !!sx().visited.ladera,
  d: 'Dos alpinistas del Refugio Cumbre no han vuelto. Ivo los busca en la Ladera Helada y te pide ayuda.',
  steps: [{ t: 'Encuentra a Hugo en el camino alto de la ladera.', done: () => Game.flag('alp_hugo') }, { t: 'Baja con la cuerda a la grieta y encuentra a Vera.', done: () => Game.flag('alp_vera') }, { t: 'Vuelve con Ivo.', done: () => false }],
  reward: { items: [['velo_seda', 1], ['ultraesfera', 3]] }, rewardText: 'Velo de Seda y 3 Ultraesferas.',
  target: () => !Game.flag('alp_hugo') ? { map: 'ladera', x: 33, y: 3 } : !Game.flag('alp_vera') ? { map: 'ladera', x: 19, y: 16 } : { map: 'ladera', x: 3, y: 11 } });
// ---------------------------------------------------------------- VILLA ESCARCHA
const ESC = MB(38, 30).border('T');
ESC.rect(0, 14, 1, 2, '=').rect(37, 20, 1, 2, '=').hline(1, 36, 14).hline(1, 36, 15).vline(18, 6, 27).vline(19, 6, 27).hline(19, 36, 20).hline(19, 36, 21);
ESC.house(16, 3, 5); ESC.house(3, 4, 7); ESC.vline(6, 7, 13); ESC.house(26, 4, 5); ESC.vline(28, 7, 13); ESC.house(31, 4, 5); ESC.vline(33, 7, 13);
ESC.house(3, 18, 7); ESC.set(6, 21, '='); ESC.house(11, 18, 5); ESC.set(13, 21, '='); ESC.hline(6, 17, 22);
ESC.house(23, 23, 5); ESC.set(25, 26, '='); ESC.house(29, 23, 5); ESC.set(31, 26, '='); ESC.hline(19, 31, 26);
ESC.blob(8, 26, 5, 2, '~').set(16, 12, 'S').set(22, 10, 'F').scatter(1, 1, 36, 28, 'T', 0.04, 101).scatter(1, 22, 15, 6, ',', 0.0, 1);
MAPS.escarcha = {
  name: 'Villa Escarcha', theme: 'nieve', music: 'escarcha', bg: 'mountain', town: true, mundo: true,
  rows: ESC.rows(),
  warps: salida([[0, 14], [0, 15]], 'ladera', 38, [8, 9], 'left').concat(salida([[37, 20], [37, 21]], 'deshielo', 1, [14, 15], 'right')),
  signs: [{ x: 16, y: 12, text: 'VILLA ESCARCHA. «Aquí el invierno dura nueve meses y la amistad, el año entero.» Este: Ruta del Deshielo y Concordia.' }],
  fountains: [{ x: 22, y: 10 }],
  npcs: [
    vecino('PATINADOR', PAL.nino, ['¡El lago está congelado todo el año! Bueno, casi. En agosto hay que patinar con cuidado.'], { id: 'pat_e', x: 12, y: 24, dir: 'right', wander: true }),
    vecino('ANCIANO DE ESCARCHA', PAL.viejo, dlg([() => true, ['El hospital de la nieve está al oeste. Ahora es museo. Allí se curaba a todo el mundo, sin preguntar.', 'Nieves, la líder, es nieta de la enfermera que lo dirigía.']], [() => hasMedal('hielo'), ['Nieves dice que eres de los pocos que han entendido su hielo. Eso aquí es un gran cumplido.']]), { id: 'anc_e', x: 24, y: 16, dir: 'left' }),
    vecino('NIEVES', 'nieves', [], { id: 'nieves_out', x: 20, y: 7, dir: 'down', cond: () => !Game.flag('kai3') && !hasMedal('hielo'), talk: async () => G.say('NIEVES', ['¿Vienes a por mi medalla? Ivo me ha hablado de ti. Dice que te espera en la cima del Risco Alto.', 'Gánale primero. Quiero ver qué tal te manejas con alguien que te conoce bien.', 'Mi gimnasio está abierto para quien haya vencido a su rival.']) }),
    objeto('esc1', 2, 28, 'ultraesfera', 2, true), objeto('esc2', 35, 27, 'maxipocion', 1),
  ],
};
houseInterior('escarcha', 6, 6, { name: 'Hospital de la nieve (museo)', style: 'nieve', kind: 'museo', w: 15, h: 10, npcs: [
  vecino('GUÍA DEL MUSEO', PJ('#e6e6ee', '#f4f1de', '#5a6a8a'), ['Este hospital atendió a heridos de los dos bandos durante los once años de guerra. Aquí arriba, el frío mataba igual a todos.', 'La enfermera jefe escribió un diario. Está en la vitrina del centro.']),
  docObj('diario_enfermera', 7, 4),
  { id: 'camas_h', x: 3, y: 6, kind: 'obj', icon: 'foto', talk: async () => G.say('', ['Una foto de dos camas juntas. Dos soldados con broches distintos comparten una manta.']) },
] });
houseInterior('escarcha', 28, 6, { name: 'Centro de reposo de Escarcha', style: 'nieve', kind: 'centro', w: 13, h: 9, npcs: [Object.assign(curandero('ENFERMERA AURORA', PJ('#d8d0e0', '#f4f1de', '#4d7de0', '#e6c8b0')), { x: 6, y: 2 }), vecino('ESQUIADOR HERIDO', PAL.explorador, ['Me he roto la pierna esquiando. Mis ecos, en cambio, están perfectos.'])] });
houseInterior('escarcha', 33, 6, { name: 'Tienda de Escarcha', style: 'nieve', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO GÉLIDO', PJ('#2b1d14', '#4d7de0', '#2b2d42'), 'escarcha', 'Bufandas no vendo. Esferas, todas las que quieras.'), { x: 5, y: 3 })] });
houseInterior('escarcha', 6, 20, { name: 'Casa de la familia de Nieves', style: 'nieve', w: 13, h: 9, npcs: [
  vecino('MADRE DE NIEVES', PAL.vecina, dlg([() => true, ['Mi abuela era la enfermera del hospital. Mi hija, Nieves, heredó su cabezonería... y su frío para las emergencias.']], [() => hasMedal('hielo'), ['¿Le has ganado a Nieves? ¡Llevaba años sin perder! Esta noche estará insoportable... o encantada. Con ella nunca se sabe.']])),
  ecoMascota('cabrihielo', 30, ['¡Meeeh!', 'El Cabrihielo te mira desde la chimenea, sin ganas de moverse.']),
] });
houseInterior('escarcha', 13, 20, { name: 'Casa de los esquiadores', style: 'nieve', w: 11, h: 8, npcs: [regaloNpc('ESQUIADORA PEPA', PJ('#f0d57a', '#e84a5f', '#2b2d42'), { flag: 'g_pepa', need: () => tieneTipo('HIELO'), needLines: ['Colecciono fotos de ecos de Hielo con sus entrenadores. ¿Tienes alguno?'], lines: ['¡Qué eco de Hielo tan bonito! Quieto... ¡Foto!', 'Toma, por dejarme. Me sobran de la última carrera.'], give: { items: [['ultraesfera', 3], ['fruta_eco', 1]] }, after: ['Tu foto está en mi pared. ¡Eres famoso!'] })] });
houseInterior('escarcha', 25, 25, { name: 'Casa del pescador de hielo', style: 'nieve', w: 10, h: 8, npcs: [vecino('PESCADOR DE HIELO', PAL.pesca, ['Hago un agujero en el lago y espero. A veces sale un pez. A veces sale un Glaucín y me roba el pez.']), objeto('esc_casa', 6, 3, 'tonico', 3, true)] });
houseInterior('escarcha', 31, 25, { name: 'Casa vacía', style: 'abandonada', kind: 'abandonada', w: 10, h: 8, npcs: [{ id: 'nota_e', x: 4, y: 3, kind: 'obj', icon: 'carta', talk: async () => G.say('', ['«Me he ido a Concordia a estudiar en la escuela de entrenadores. Volveré con seis ecos y una medalla. — Tomás, 12 años.»']) }] });
// ---------------------------------------------------------------- RUTA DEL DESHIELO
const DES = MB(40, 28).border('#');
DES.blob(5, 5, 4, 3, '~').vline(18, 1, 26, '~').vline(19, 1, 26, '~').rect(2, 17, 8, 7, ',').rect(22, 15, 10, 7, ',').rect(28, 2, 8, 6, ',');
DES.scatter(1, 1, 38, 26, '#', 0.06, 111, '.n').scatter(20, 1, 19, 26, 'f', 0.05, 113);
DES.rect(0, 14, 1, 2, '=').rect(39, 12, 1, 2, '=').hline(1, 12, 14).hline(1, 12, 15).vline(11, 8, 15).vline(12, 8, 15).hline(11, 26, 8).hline(11, 26, 9).vline(25, 8, 13).vline(26, 8, 13).hline(25, 38, 12).hline(25, 38, 13);
DES.rect(18, 8, 2, 2, 'b').set(14, 6, 'S');
MAPS.deshielo = {
  name: 'Ruta del Deshielo', theme: 'verde', music: 'deshielo', bg: 'grass', mundo: true,
  rows: DES.rows(),
  warps: salida([[0, 14], [0, 15]], 'escarcha', 36, [20, 21], 'left').concat(salida([[39, 12], [39, 13]], 'concordia', 1, [17, 18], 'right')),
  signs: [{ x: 14, y: 6, text: 'RUTA DEL DESHIELO. Oeste: Villa Escarcha. Este: Ciudad Concordia, la ciudad del Consejo.' }],
  encounters: { rate: 0.12, list: [['secretario', 56, 60, 2]] },
  encFor: () => [['secretario', 2], ['briseta', 2], ['lanubin', 2], ['vilanejo', 2], ['kakapo', 2], ['copalpin', 2], ['voltio', 2], ['zumbi', 2], ['anillur', 2], ['ojisa', 2], ['albor', 1], ['felparin', 2], ['ganchito', 2], ['sierpita', 1], ['muesquin', 1]].map(([s, w]) => [s, 56, 60, w]),
  npcs: [
    entrenador('des1', 6, 14, 'right', PJ('#6b3e1f', '#3bb273', '#5a3a22'), 'Guarda Forestal Elio', [['kakapo', 57], ['vilanejo', 57], ['secretario', 58, 'semilla_roble']], 2000, 'El deshielo trae flores... y entrenadores con ganas de pelea.', 'La primavera es tuya.', 'En Concordia hay una biblioteca con todo lo que se sabe de la guerra.', 4),
    entrenador('des2', 24, 18, 'up', PJ('#ffd166', '#2b2d42', '#ffd166', '#d9a066'), 'Electricista Volta', [['voltio', 57], ['zumbi', 58], ['anillur', 58, 'gafas_foco']], 2100, '¡Estoy revisando los cables de Concordia! Y a los entrenadores.', '¡Cortocircuito!', 'Sibila, la líder de Concordia, dicen que lee el futuro. Yo creo que solo es muy lista.', 4),
    entrenador('des3', 31, 5, 'left', PJ('#f78fb3', '#f4f1de', '#c264d9'), 'Poeta Brisa', [['briseta', 58], ['copalpin', 58], ['ojisa', 59]], 2100, 'El viento escribe versos en la hierba. ¿Los lees conmigo?', 'Un final inesperado.', '«Dos orillas, un río, un puente que nadie quería y que todos cruzan.» Es mío.', 3),
    objeto('des1', 3, 3, 'fruta_eco', 2, true), objeto('des2', 36, 25, 'maxipocion', 2), objeto('des3', 22, 25, 'ultraesfera', 3),
  ],
};
// ---------------------------------------------------------------- CIUDAD CONCORDIA
const CON = MB(48, 36).border('#');
CON.rect(0, 17, 1, 2, '=').rect(23, 35, 2, 1, '=').hline(1, 46, 17).hline(1, 46, 18).vline(23, 1, 34).vline(24, 1, 34).hline(1, 46, 7).hline(1, 46, 12).hline(1, 46, 26).hline(1, 46, 32);
CON.rect(17, 13, 14, 9, '=').set(20, 15, 'U').set(27, 15, 'U').set(20, 20, 'F').set(27, 20, 'F').set(23, 15, 'U').set(24, 15, 'U');
CON.house(3, 3, 7); CON.set(6, 6, '='); CON.house(12, 3, 7); CON.set(15, 6, '='); CON.house(32, 3, 5); CON.set(34, 6, '='); CON.house(39, 3, 7); CON.set(42, 6, '=');
CON.house(3, 9, 7); CON.house(12, 9, 5); CON.house(34, 9, 7); CON.house(42, 9, 5);
CON.house(3, 22, 7); CON.set(6, 25, '='); CON.house(12, 22, 5); CON.set(14, 25, '='); CON.house(33, 23, 5); CON.house(39, 23, 5);
CON.house(3, 28, 5); CON.set(5, 31, '='); CON.house(12, 28, 5); CON.set(14, 31, '='); CON.house(33, 29, 5); CON.house(40, 29, 5);
CON.set(25, 11, 'S').scatter(1, 1, 46, 34, '#', 0.05, 121).scatter(1, 1, 46, 34, 'f', 0.06, 123);
MAPS.concordia = {
  name: 'Ciudad Concordia', theme: 'ciudad', music: 'concordia', bg: 'grass', town: true, mundo: true,
  rows: CON.rows(),
  warps: salida([[0, 17], [0, 18]], 'deshielo', 38, [12, 13], 'left').concat(salida([[23, 35], [24, 35]], 'soto', [18, 19], 1, 'down')),
  signs: [{ x: 25, y: 11, text: 'CIUDAD CONCORDIA. Sede del Consejo de las dos orillas desde el armisticio. «Ningún camino es el único.»' }],
  fountains: [{ x: 20, y: 20 }, { x: 27, y: 20 }],
  npcs: [
    { id: 'monumento_c', x: 23, y: 16, kind: 'obj', icon: 'piedra', talk: async () => G.say('', ['MONUMENTO DE LA CONCORDIA. Dos manos, una dorada y una violeta, sujetan juntas una lámpara.', '«Aquí firmaron el armisticio las dos orillas. Que nadie vuelva a despertar a un guía para una guerra.»']) },
    { id: 'kai_con', x: 25, y: 19, dir: 'left', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 80 && !Game.flag('kai_con'), talk: async () => {
      await G.say('IVO', ['¡Concordia! Nunca había visto tantos edificios juntos. Ni tanta gente discutiendo tan educadamente.', 'Oye... Voy a estar un tiempo fuera. Hay algo que quiero hacer yo solo.', 'No me preguntes qué. Ya lo sabrás. ¡Y no te duermas con las medallas!']);
      Game.setFlag('kai_con');
    } },
    vecino('CONCEJAL DE LA LUZ', PJ('#f0d57a', '#ffd166', '#f4f1de'), dlg([() => true, ['En el Consejo, la mitad somos de la Luz y la otra mitad de la Sombra. Votamos todo por parejas.', 'Es lentísimo. Pero desde el armisticio no ha habido otra guerra.']], [() => ST() >= 90, ['Después de la audiencia del puerto, el Consejo va a revisar todos los protocolos del faro. Juntos.']]), { id: 'conc_l', x: 18, y: 14, dir: 'right' }),
    vecino('CONCEJAL DE LA SOMBRA', PJ('#2b2d42', '#7b4ee0', '#2b2d42', '#e6c8b0'), ['Mi compañero de la Luz y yo no estamos de acuerdo en casi nada. Pero comemos juntos todos los días.', 'Eso también lo puso el armisticio, aunque no esté escrito.'], { id: 'conc_s', x: 29, y: 14, dir: 'left' }),
    vecino('ESTUDIANTE', PAL.residente, ['En la escuela de entrenadores nos enseñan tipos, estados... ¡y objetos para equipar! Una Cinta Fuerza bien puesta cambia un combate.'], { id: 'est_c', x: 10, y: 18, dir: 'down', wander: true }),
    vecino('VENDEDORA AMBULANTE', PAL.aldeana, ['¡Castañas! ¡Castañas calientes! ...Ah, ¿eres entrenador? La tienda de objetos especiales está junto al centro de reposo.'], { id: 'vend_c', x: 37, y: 19, dir: 'down' }),
    vecino('NIÑO DE CONCORDIA', PAL.nino, ['Mi abuelo dice que su abuelo firmó el armisticio. El de todos los niños de mi clase también lo dice. Firmaron muchos abuelos.'], { id: 'nin_c', x: 15, y: 27, dir: 'up', wander: true }),
    objeto('con1', 46, 34, 'fruta_eco', 1, true), objeto('con2', 1, 1, 'ultraesfera', 2, true),
  ],
};
houseInterior('concordia', 6, 5, { name: 'Biblioteca de Concordia', style: 'ciudad', kind: 'biblioteca', w: 16, h: 11, stairs: [14, 2],
  npcs: [
    vecino('BIBLIOTECARIA CLÍO', PJ('#c98b3c', '#5a6fb0', '#2b2d42'), [], { x: 7, y: 3, dir: 'down', talk: async () => {
      const N = 'BIBLIOTECARIA CLÍO', n = sx().docs.length;
      if (Quest.done('cronistas')) return G.say(N, ['La planta de arriba es tuya cuando quieras. Ahí está el Tratado del faro, que pocos han leído.']);
      if (!Quest.st('cronistas')) { await G.say(N, ['Bienvenido a la Biblioteca de Concordia. Aquí guardamos todo lo que se sabe de la guerra... que es menos de lo que parece.', 'Mucha historia está repartida por los pueblos: en cartas, diarios, piedras. Si encuentras documentos, léelos: se apuntarán en tu DIARIO.', 'Cuando hayas reunido doce, vuelve. Te abriré la sala de arriba.']); return Quest.start('cronistas'); }
      if (n < 12) return G.say(N, ['Llevas ' + n + ' documentos de doce. Busca en museos, casas antiguas, ruinas y santuarios.']);
      await G.say(N, ['¡Doce documentos! Has visto la guerra desde muchas orillas.', 'Toma la insignia del Consejo: abre la sala de arriba. Y este colgante, de los que se daban a los cronistas.']);
      await Quest.finish('cronistas');
    } }),
    docObj('cronica_once', 3, 3), docObj('censo_sombra', 12, 7),
    vecino('LECTOR', PAL.viejo, ['Shhh. Estoy leyendo la versión de la Luz de la batalla del dique. Luego leeré la de la Sombra. Luego me iré a casa confundido, como cada martes.']),
  ],
  floors: [{ name: 'Biblioteca de Concordia (sala de archivos)', kind: 'biblioteca', w: 14, h: 9, stairs: [12, 7], npcs: [
    docObj('tratado_faro', 6, 3),
    vecino('ARCHIVERO', PAL.residente, ['Esta sala solo se abre a los cronistas. El Tratado del faro explica por qué nadie debería controlar solo el faro. Nadie lo leyó a tiempo.']),
    objeto('bib_p1', 2, 6, 'gafas_foco', 1, true),
  ] }] });
// la sala de arriba de la biblioteca necesita la insignia
(function () { const m = MAPS.in_concordia_6_5; m.warps.forEach(w => { if (w.to.endsWith('_p1')) w.cond = () => Keys.has('insignia_concordia'); }); const st = m.warps.find(w => w.to.endsWith('_p1')); m.triggers = [{ x: st.x, y: st.y, w: 1, h: 1, cond: () => !Keys.has('insignia_concordia'), run: () => G.say('', ['Un cordón cierra la escalera: «Sala de archivos. Solo cronistas con la insignia del Consejo».']) }]; })();
defQuest('cronistas', { t: 'Cronista de la guerra', giver: 'Bibliotecaria Clío, Concordia', start: 'Habla con la bibliotecaria de Concordia', avail: () => !!sx().visited.concordia,
  d: 'La historia de la guerra está repartida por EQUIA en cartas, diarios, fotos e inscripciones. Clío quiere que reúnas doce documentos.',
  steps: [{ get t() { return 'Lee doce documentos de la guerra (' + Math.min(12, sx().docs.length) + '/12).'; }, done: () => sx().docs.length >= 12 }, { t: 'Vuelve con Clío en la Biblioteca de Concordia.', done: () => false }],
  reward: { items: [['colgante_alba', 1], ['colgante_umbra', 1]], key: 'insignia_concordia' }, rewardText: 'Insignia del Consejo (sala de archivos) y los Colgantes del Alba y de Umbra.',
  target: () => sx().docs.length >= 12 ? { map: 'concordia', x: 6, y: 5 } : null });
houseInterior('concordia', 15, 5, { name: 'Escuela de entrenadores', style: 'ciudad', kind: 'escuela', w: 15, h: 10, npcs: [
  vecino('PROFESOR TEO', PJ('#2b1d14', '#2b2d42', '#4a4a5a', '#a86b3c'), ['Lección de hoy: objetos equipados. Una Baya Aguante salva a un eco de un golpe fatal. Una cinta sube una estadística al entrar.', 'Y lo más importante: cambia de eco cuando el tipo no te conviene. Huir de un mal emparejamiento no es cobardía, es estrategia.']),
  entrenador('esc_al', 3, 6, 'right', PAL.nino, 'Alumno aventajado', [['grillon', 58], ['tinterete', 58, 'gafas_foco'], ['vilanejo', 59]], 1800, '¡Saqué un diez en el examen de tipos! ¡Combate!', 'En el examen no había esto.', 'El profe dice que pierdo porque no cambio de eco. Lo apunto.', 2),
  vecino('ALUMNA', PAL.nina, ['¿Sabías que los ecos por debajo del nivel de su rival aprenden más deprisa? ¡Por eso nunca hay que rendirse!']),
] });
houseInterior('concordia', 42, 5, { name: 'Laboratorio de investigación de ecos', style: 'ciudad', kind: 'lab', w: 15, h: 10, npcs: [
  vecino('INVESTIGADORA LÍA', PJ('#c264d9', '#f4f1de', '#2b2d42'), [], { x: 7, y: 6, dir: 'up', talk: async () => {
    const N = 'INVESTIGADORA LÍA', c = Object.keys(Game.save.caught).length;
    const tiers = [[20, 'lab_20', [['superesfera', 5]]], [35, 'lab_35', [['ultraesfera', 5]]], [50, 'lab_50', [['fruta_eco', 3]]], [70, 'lab_70', [['maxipocion', 5], ['fruta_eco', 3]]]];
    await G.say(N, ['Estudio cómo se reparten los ecos por EQUIA. Los de Luz viven donde la luz de Aurevía se quedó; los de Sombra, donde se quedó la de Umbroscén.', 'Tu Ecopedia tiene ' + c + ' especies capturadas.']);
    for (const [n, fl, items] of tiers) if (c >= n && !Game.flag(fl)) { Game.setFlag(fl); await G.say(N, ['¡' + n + ' especies! Esto me ayuda muchísimo. Toma, para tu investigación.']); await darRecompensa({ items }); }
    const nx = tiers.find(([n, fl]) => !Game.flag(fl)); if (nx) await G.say(N, ['Cuando tengas ' + nx[0] + ' especies, vuelve. Te daré algo más.']);
  } }),
  ecoMascota('cuarzin', 50, ['¡Prismm!', 'El Geodóculo refleja la luz de las máquinas.']),
] });
houseInterior('concordia', 6, 11, { name: 'Centro de reposo de Concordia', style: 'ciudad', kind: 'centro', w: 13, h: 9, npcs: [Object.assign(curandero('ENFERMERO CÁNDIDO', PJ('#2b1d14', '#f4f1de', '#3a5bd9')), { x: 6, y: 2 })] });
houseInterior('concordia', 14, 11, { name: 'Objetos especiales', style: 'ciudad', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERA ÁMBAR', PJ('#c98b3c', '#c264d9', '#2b2d42'), 'concordia_esp', 'Cintas, gafas, corazas, velos, plumas y bayas. Lo que un buen entrenador equipa.'), { x: 5, y: 3 })] });
houseInterior('concordia', 37, 11, { name: 'Museo de Concordia', style: 'ciudad', kind: 'museo', w: 15, h: 10, npcs: [
  vecino('CONSERVADORA', PJ('#e6e6ee', '#5a6fb0', '#2b2d42'), ['En este museo guardamos mapas de antes y después de la guerra. Compararlos es ver cómo cambió el valle.', 'El mapa más antiguo tiene una nota que nadie ha sabido explicar: una gruta tras una cascada.']),
  docObj('mapa_antiguo', 4, 4), docObj('periodico_obras', 10, 4, () => ST() >= 85),
  { id: 'vit_con', x: 7, y: 7, kind: 'obj', icon: 'reliquia', talk: async () => G.say('', ['La pluma con la que se firmó el armisticio. Mitad dorada, mitad violeta: la tallaron para la ocasión.']) },
] });
houseInterior('concordia', 44, 11, { name: 'Sede del Consejo', style: 'ciudad', w: 13, h: 9, npcs: [
  regaloNpc('CONSEJERA IRIS', PJ('#e6e6ee', '#3a5bd9', '#2b2d42', '#d9a066'), { flag: 'g_iris', need: () => ST() >= 90, needLines: ['El Consejo está pendiente de lo que pasó en el faro de Puerto Ceniza. Cuando se celebre la audiencia, sabremos qué hacer.'], lines: ['Hemos leído el acta de la audiencia del puerto. Tu nombre sale varias veces.', 'El Consejo quiere darte las gracias. No es mucho, pero viene de las dos orillas.'], give: { items: [['fruta_eco', 3], ['maxipocion', 3]] }, after: ['Lo que hiciste en el faro lo estudiarán los niños de Concordia.'] }),
  vecino('SECRETARIO', PAL.residente, ['Cada ley lleva dos firmas: una de la Luz y otra de la Sombra. Yo solo vigilo que no se acabe la tinta.']),
] });
houseInterior('concordia', 6, 24, { name: 'Centro de intercambio', style: 'ciudad', kind: 'intercambio', w: 15, h: 9, npcs: [
  trueque('COLECCIONISTA RAÚL', PJ('#2b1d14', '#ff8c42', '#2b2d42'), { flag: 'tq_raul', want: 'saiga', give: 'okapi', hint: 'las Dunas de Azahar', nick: 'Rayitas', item: 'semilla_roble' }),
  trueque('VIAJERA SOL', PJ('#f0d57a', '#2ec4b6', '#f4f1de'), { flag: 'tq_sol', want: 'binturong', give: 'perlafoca', hint: 'el Soto Umbrío', nick: 'Escarcha' }),
  trueque('MARINERO LEÓN', PAL.barquero, { flag: 'tq_leon', want: 'kakapo', give: 'glaucus', hint: 'los huertos de Aldea Robledal', nick: 'Cristal', item: 'escama_marea' }),
  vecino('ENCARGADO', PAL.residente, ['Aquí la gente cambia ecos que encontró en sus viajes. Cada eco que viene de lejos trae algo de su tierra.']),
] });
houseInterior('concordia', 14, 24, { name: 'Casa del antiguo líder', style: 'ciudad', w: 12, h: 9, npcs: [
  maestroMov('ANTIGUO LÍDER CASIO', PAL.viejo, { flag: 'mm_casio', moves: ['paradoja', 'psicocorte', 'premonicion'], need: () => tieneTipo('PSIQUICO'), needLines: ['Fui líder del gimnasio de Concordia antes que Sibila. Si traes un eco Psíquico, le enseñaré lo que aprendí en cuarenta años.'], lines: ['Un eco Psíquico... Sí, tiene la mirada. Puedo enseñarle algo.'], after: ['Sibila es mejor líder de lo que yo fui. Pero no se lo digas.'] }),
  { id: 'foto_casio', x: 2, y: 3, kind: 'obj', icon: 'foto', talk: async () => G.say('', ['Una foto de Casio joven, con la Medalla Oráculo en el pecho y un Prismeco en brazos.']) },
] });
houseInterior('concordia', 35, 25, { name: 'Tienda de Concordia', style: 'ciudad', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO MARCOS', PJ('#2b1d14', '#3bb273', '#2b2d42'), 'concordia', '¡La tienda más grande de EQUIA! Bueno, la segunda. Bueno, una grande.'), { x: 5, y: 3 })] });
houseInterior('concordia', 41, 25, { name: 'Casa de los Vidal', style: 'ciudad', w: 11, h: 8, npcs: [vecino('PADRE DE LA LUZ', PJ('#f0d57a', '#ffd166', '#2b2d42'), ['Yo soy de la Orden de la Luz y mi mujer, del Clan de la Sombra. Los niños dicen que son «de la Penumbra».', 'Las cenas de Navidad son... animadas.']), vecino('MADRE DE LA SOMBRA', PJ('#2b2d42', '#7b4ee0', '#2b2d42', '#e6c8b0'), ['Él cree que hace falta una senda. Yo creo que hace falta poder salirse de ella. Los dos tenemos razón a medias.'])] });
houseInterior('concordia', 5, 30, { name: 'Casa de la abuela Remedios', style: 'ciudad', w: 11, h: 8, npcs: [vecino('ABUELA REMEDIOS', PAL.viejo, dlg([() => true, ['Mi madre vivió la guerra de niña. Contaba que en el colegio había dos filas: la de la Luz y la de la Sombra.', 'El día del armisticio, la maestra mezcló las filas. Mi madre se sentó con una niña de la Sombra. Fueron amigas setenta años.']], [() => ST() >= 80, ['Dicen que un chico ha tocado la mano de un legendario. Mi madre decía que los legendarios solo querían que alguien los llevara de la mano, como a los niños en la niebla.']])), ecoMascota('vitrolin', 40, ['¡Vitrí!', 'Se ilumina un poco al verte.'])] });
houseInterior('concordia', 14, 30, { name: 'Casa del músico', style: 'ciudad', w: 11, h: 8, npcs: [vecino('MÚSICO', PJ('#d94f3d', '#2b2d42', '#4a4a5a'), ['Toco en la plaza los domingos. La canción que más piden es una nana de la niebla, de la guerra.', 'Dicen que la cantaba un farero para dormir a los legendarios.'])] });
houseInterior('concordia', 35, 31, { name: 'Casa de la cartógrafa', style: 'ciudad', w: 11, h: 8, npcs: [vecino('CARTÓGRAFA RUTH', PJ('#e6e6ee', '#4d9de0', '#5a3a22'), ['Hago mapas para el Consejo. Desde el armisticio, cada mapa oficial lleva todos los caminos: los de la senda y los que no.', 'Antes, cada bando dibujaba solo los suyos.']), objeto('con_casa', 7, 3, 'superpocion', 3, true)] });
houseInterior('concordia', 42, 31, { name: 'Casa en obras', style: 'abandonada', kind: 'abandonada', w: 10, h: 8, npcs: [vecino('ALBAÑIL', PAL.tecnico, ['Estamos reformando la casa. Bueno, estamos tomando café. Luego reformamos.'])] });
