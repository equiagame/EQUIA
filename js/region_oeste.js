'use strict';
// =====================================================================
//  EL OESTE: Aldea Robledal (entre la Ruta Musgo y el Bosque Susurro, Gimnasio Bicho),
//  Ruta Salitre (costa al oeste de la Cuenca Baja), Cala Brisa (Gimnasio Viento) y la Gruta del agua quieta.
// =====================================================================
// curandero de un centro de reposo (cura y guarda el punto de regreso)
const curandero = (name, look, lines) => vecino(name, look, [], { talk: async n => {
  const r = await G.ask(name, (typeof lines === 'function' ? lines() : lines) || '¿Descansan tus ecos un rato?', ['Curar a mis ecos', 'Reserva de ecos', 'Nada']);
  if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: World.mapId, x: World.player.x, y: World.player.y }; Game.write(true); await G.say(name, ['¡Listo! Tus ecos están como nuevos.']); }
  if (r === 1) await Scenes.run(new ReserveScene());
} });
const tendero = (name, look, shop, hello) => vecino(name, look, [], { talk: async () => { if (hello) await G.say(name, [hello]); await Scenes.run(new ShopScene(shop)); } });
// ---------------------------------------------------------------- ALDEA ROBLEDAL
const ROB = MB(36, 30).border('#');
ROB.rect(17, 0, 2, 1, '=').rect(17, 29, 2, 1, '=').vline(17, 1, 28).vline(18, 1, 28).hline(2, 33, 7);
ROB.rect(2, 2, 12, 4, ','); [3, 6, 9, 12].forEach(x => ROB.set(x, 3, '#')); ROB.hline(2, 13, 6, 'x').set(8, 6, '=');
const ROB_GYM = ROB.house(22, 2, 5); ROB.vline(24, 5, 6);
ROB.house(29, 2, 5); ROB.vline(31, 5, 6);
ROB.rect(13, 10, 10, 5, '=').set(20, 12, 'F').set(15, 8, 'S').rect(3, 10, 5, 3, '#').scatter(2, 9, 10, 6, 'f', 0.12, 11);
ROB.hline(3, 33, 19);
ROB.house(3, 15, 7); ROB.vline(6, 18, 18); ROB.house(11, 15, 5); ROB.vline(13, 18, 18); ROB.house(21, 15, 7); ROB.vline(24, 18, 18); ROB.house(29, 15, 5); ROB.vline(31, 18, 18);
ROB.house(3, 22, 5); ROB.set(5, 25, '='); ROB.hline(5, 16, 25); ROB.house(22, 22, 5); ROB.set(24, 25, '='); ROB.hline(19, 24, 25);
ROB.rect(28, 23, 6, 5, ',').scatter(1, 26, 15, 3, '#', 0.3, 5).scatter(25, 9, 9, 5, 'f', 0.1, 3).scatter(28, 9, 6, 4, '#', 0.18, 8);
const ROB_ENC1 = [['hormatiz', 7, 11, 4], ['bellotin', 7, 11, 3], ['ninforqui', 7, 11, 2], ['grillon', 8, 11, 2], ['jirafa', 8, 12, 2], ['miguelo', 7, 11, 2], ['vilanejo', 7, 11, 2], ['azulejoz', 7, 11, 2], ['malurin', 7, 11, 1], ['musguito', 7, 11, 2], ['silbita', 7, 11, 1]];
const ROB_ENC2 = [['kakapo', 8, 12, 3], ['bellotin', 8, 12, 3], ['ninforqui', 8, 12, 2], ['grillon', 8, 12, 2], ['jirafa', 8, 12, 2], ['hormatiz', 8, 12, 1], ['vilanejo', 8, 12, 2], ['azulejoz', 8, 12, 2], ['malurin', 8, 12, 2], ['limicota', 8, 12, 1], ['musguito', 8, 12, 2], ['silbita', 8, 12, 1], ['foseta', 8, 12, 1]];
MAPS.robledal = {
  name: 'Aldea Robledal', theme: 'verde', music: 'robledal', bg: 'forest', town: true, mundo: true,
  rows: ROB.rows(),
  warps: salida([[17, 29], [18, 29]], 'ruta', [15, 16], 1, 'down').concat(salida([[17, 0], [18, 0]], 'bosque', [17, 18], 28, 'up')),
  signs: [{ x: 15, y: 8, text: 'ALDEA ROBLEDAL. Madera, frutas y talleres desde antes de la guerra. Norte: Bosque Susurro. Sur: Ruta Musgo.' }],
  fountains: [{ x: 20, y: 12 }],
  encounters: { rate: 0.12, list: ROB_ENC1 },
  encFor: () => Quest.done('huerto') ? ROB_ENC2 : ROB_ENC1,
  npcs: [
    vecino('HORTELANA BRÍGIDA', PJ('#6b3e1f', '#3bb273', '#8a5530', '#d9a066'), [], { id: 'brigida', x: 8, y: 7, dir: 'up', talk: async () => {
      const N = 'HORTELANA BRÍGIDA';
      if (Quest.done('huerto')) return G.say(N, dlg([() => true, ['Los frutales vuelven a dar fruta. Y hasta han venido unos Musgapo a dormir entre las coles.']], [() => nMed() >= 4, ['Dicen que ya llevas cuatro medallas. Yo sigo con mis manzanas, que también son una forma de pelear.']])());
      if (Quest.on('huerto')) {
        if (!Game.flag('se_reina_hormatiz')) return G.say(N, ['El nido estaba en el claro del noroeste del Bosque Susurro. Algo los ha echado de allí.']);
        await G.say(N, ['¿Una Cobrera herida bajo el árbol hueco? Claro... los leñadores talaron su roble y la colonia se quedó sin casa.', 'Ahora que está tranquila, volverán al bosque. ¡Gracias! Toma, de parte de todo el huerto.']);
        return Quest.finish('huerto');
      }
      await G.say(N, ['¡Mira mis frutales! Los Hormatiz se los están comiendo. Nunca bajaban del bosque.', 'Algo los ha echado de su nido, en el claro del noroeste del Bosque Susurro. ¿Puedes mirar?', 'Si los derrotas uno a uno no acabaremos nunca. Hay que saber por qué han venido.']);
      Quest.start('huerto');
    } }),
    { id: 'kai_rob', x: 19, y: 9, dir: 'down', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 10 && ST() < 20 && !Game.flag('kai_rob'), talk: async () => {
      await G.say('IVO', ['¡Eh! ¿Tú también has venido por el gimnasio? Mateo es durísimo. Yo ya lo he intentado... dos veces.', 'Sus bichos parecen pequeños, pero aguantan muchísimo. El fuego y el viento les hacen mucho daño, eso sí lo sé.', '¡Me voy al bosque a entrenar! La próxima vez gano yo.']);
      Game.setFlag('kai_rob');
    } },
    vecino('LEÑADOR BRUNO', PJ('#2b1d14', '#c2412f', '#3a2a22', '#a86b3c'), dlg([() => true, ['Mi abuelo dice que en la guerra este bosque era la frontera. Por aquí no pasaba nadie sin un salvoconducto.', 'Hoy pasa todo el mundo. Hasta los Cuellín de los talleres, que se cuelan a robar tornillos.']], [() => ST() >= 85, ['Estamos mandando madera al puerto para las casas nuevas. Nunca había visto tanta gente de las dos orillas cargando juntos.']]), { id: 'bruno', x: 26, y: 20, dir: 'left' }),
    vecino('NIÑA ALBA', PJ('#f0d57a', '#f78fb3', '#3a5bd9'), dlg([() => true, ['¡Cuando sea mayor tendré seis ecos y ganaré a Mateo!', '...Bueno, primero tengo que conseguir uno.']], [() => hasMedal('bicho'), ['¿¡Has ganado a Mateo!? ¿Me enseñas la medalla? ¡Qué bonita!']]), { id: 'n_alba', x: 15, y: 12, dir: 'right', wander: true }),
    vecino('ABUELA FLORA', PAL.viejo, ['¿Ves la fuente? La hicieron juntos dos hermanos que trabajaron para bandos distintos.', 'Comían juntos los domingos y no hablaban del faro. Así sobrevivió esta aldea.'], { id: 'flora', x: 22, y: 11, dir: 'left' }),
    entrenador('rob1', 31, 26, 'left', PAL.explorador, 'Cazabichos Teo', [['hormatiz', 9], ['grillon', 10]], 220, '¡En la hierba de Robledal salen bichos rarísimos! ¿Combate?', '¡Me has cazado tú a mí!', 'Los Cuellín salen junto a los talleres. Les encanta el metal.', 3),
    objeto('rob1', 33, 23, 'pocion', 3), objeto('rob2', 2, 28, 'esfera', 3, true), objeto('rob3', 11, 2, 'fruta_eco', 1, true),
  ],
};
// el camino del sur: Ruta Musgo -> Robledal -> Bosque Susurro
MAPS.ruta.warps.forEach(w => { if (w.to === 'bosque') { w.to = 'robledal'; w.tx = w.x === 15 ? 17 : 18; w.ty = 28; } });
MAPS.bosque.warps.forEach(w => { if (w.to === 'ruta') { w.to = 'robledal'; w.tx = w.x === 17 ? 17 : 18; w.ty = 1; } });
MAPS.ruta.signs.forEach(s => { if (s.text.startsWith('RUTA MUSGO')) s.text = 'RUTA MUSGO. Norte: Aldea Robledal, Bosque Susurro y Puerto Ceniza. ¡Cuidado con la hierba alta!'; });
// la reina del huerto, bajo el arbol hueco del claro del Bosque Susurro
MAPS.bosque.npcs.push(
  ecoEspecial('reina_hormatiz', 10, 3, 'hormatiz', 16, ['Bajo un tocón recién cortado, una Cobrera herida protege lo que queda de su nido.', '¡Se lanza a por ti, asustada!'], () => Quest.on('huerto')),
  { id: 'tocon', x: 11, y: 4, kind: 'obj', icon: 'piedra', cond: () => Quest.on('huerto') && !Game.flag('se_reina_hormatiz'), talk: async () => G.say('', ['Un roble enorme, talado hace poco. Del tronco hueco salen restos de un nido de Hormatiz.']) },
);
defQuest('huerto', { t: 'La plaga del huerto', giver: 'Hortelana Brígida', start: 'Habla con Brígida en Aldea Robledal', avail: () => ST() >= 10,
  d: 'Los Hormatiz bajan del bosque y se comen los frutales de Robledal. Algo los ha echado de su nido en el claro del noroeste del Bosque Susurro.',
  steps: [{ t: 'Busca el nido en el claro del noroeste del Bosque Susurro.', done: () => Game.flag('se_reina_hormatiz') }, { t: 'Vuelve con Brígida en Robledal.', done: () => false }],
  reward: { items: [['semilla_roble', 1], ['superpocion', 3]], money: 600 }, rewardText: 'Semilla de Roble, 3 Superpociones, 600 monedas y Musgapo en el huerto.',
  target: () => Game.flag('se_reina_hormatiz') ? { map: 'robledal', x: 8, y: 7 } : { map: 'bosque', x: 10, y: 3 } });
// interiores de Robledal
houseInterior('robledal', 31, 4, { name: 'Casa de la alcaldesa', style: 'bosque', w: 12, h: 9, npcs: [
  regaloNpc('ALCALDESA OLMO', PJ('#c98b3c', '#5a6fb0', '#3a2a22', '#f2c29b'), { flag: 'g_olmo', need: () => hasMedal('bicho'), needLines: ['Bienvenido a Robledal. Aquí cortamos madera, cultivamos fruta y arreglamos lo que se rompe.', 'Cuando Mateo te dé su medalla, ven a verme. Tengo algo para quien proteja la aldea.'],
    lines: ['¡La Medalla Élitro! Mateo no se la da a cualquiera.', 'Toma: fruta de los árboles más viejos del valle. Dicen que hace crecer a los ecos.'], give: { items: [['fruta_eco', 2]] }, after: ['Robledal es pequeño, pero sin nuestra madera no habría barcas en el puerto.'] }),
  ecoMascota('kakapo', 6, ['¡Musgaaa!', 'Se acurruca junto a la chimenea.']),
] });
houseInterior('robledal', 6, 17, { name: 'Centro de reposo de Robledal', style: 'bosque', kind: 'centro', w: 13, h: 9, npcs: [
  Object.assign(curandero('ENFERMERA ROBLE', PJ('#6b3e1f', '#f4f1de', '#3bb273')), { x: 6, y: 2 }),
  vecino('VIAJERO', PAL.explorador, ['Vengo de las Cuatro Tierras. Al este de la Ruta Musgo hay cuatro aldeas, cada una con su propio cielo.', 'Si tienes poco tiempo, en Puerto Ceniza hay una diligencia que te lleva a los pueblos que ya conoces.']),
] });
houseInterior('robledal', 13, 17, { name: 'Tienda de Robledal', style: 'bosque', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO CEDRO', PJ('#2b1d14', '#8d6e63', '#3a2a22'), 'robledal', 'Esferas, pociones y fruta del huerto. ¡Pasa!'), { x: 5, y: 3 })] });
houseInterior('robledal', 24, 17, { name: 'Serrería de Robledal', style: 'bosque', kind: 'taller', w: 14, h: 9, npcs: [
  vecino('CARPINTERA ENCINA', PJ('#d94f3d', '#c98b3c', '#3a2a22'), dlg([() => true, ['Aquí hacemos de todo: mesas, barcas, juguetes... Los Cuellín nos ayudan a levantar los troncos.', 'Durante la guerra, esta serrería trabajó para los dos bandos. El diario del leñador está en la mesa, si te interesa.']], [() => ST() >= 85, ['Estamos haciendo vigas para las casas nuevas del puerto. ¡Robledal ayuda a reconstruir!']])),
  ecoMascota('jirafa', 10, ['¡Cuuuu!', 'El Cuellín estira el cuello para mirar qué llevas en la mochila.']),
  docObj('diario_lenador', 3, 4),
] });
houseInterior('robledal', 31, 17, { name: 'Casa de los Fresno', style: 'bosque', w: 11, h: 8, npcs: [
  vecino('NIÑO MARCO', PAL.nino, dlg([() => true, ['¡Mi hermana y yo vamos a ser entrenadores! Ya tenemos nombre para el equipo: «Los Fresnos Furiosos».']], [() => nMed() >= 3, ['¿Tres medallas? ¿¡TRES!? ¡Firma aquí, en mi cuaderno!']])),
  vecino('MADRE ROSA', PAL.aldeana, ['Mis hijos solo hablan de ecos. Yo, a su edad, solo hablaba de cuándo acabaría el racionamiento.', 'Eso ya lo contaba mi abuela, en realidad. Pero se me quedó.']),
] });
houseInterior('robledal', 5, 24, { name: 'Casa del abuelo Ciprián', style: 'bosque', w: 11, h: 8, npcs: [
  vecino('ABUELO CIPRIÁN', PAL.viejo, dlg([() => true, ['Mi padre fue guardabosques en la frontera. Decía que la guerra no tenía cara: era una niebla dorada por un lado y una sombra con mil ojos por el otro.', 'Pero los soldados que pasaban por aquí sí tenían cara. Muy jóvenes. De los dos lados.']], [() => ST() >= 20, ['¿Estuviste en el homenaje del puerto? Leyeron los nombres de los dos bandos juntos... Mi padre habría llorado.']], [() => ST() >= 80, ['Dicen que los legendarios han despertado y vuelto a dormir sin una guerra. Eso, chico, es lo más importante que ha pasado en cien años.']])),
  docObj('cartilla_brote', 8, 3),
] });
houseInterior('robledal', 24, 24, { name: 'Casa de los gemelos', style: 'bosque', w: 10, h: 8, npcs: [
  vecino('GEMELA IRIS', PAL.nina, ['Mi hermano esconde cosas en el huerto. Una vez escondió una fruta tan buena que la buscó medio pueblo.', '...Creo que sigue allí, por la esquina de arriba a la derecha.']),
  ecoMascota('bellotin', 7, ['¡Bello-tín!', 'Rueda por el suelo como una bellota.']),
  objeto('rob_casa', 7, 3, 'remedio', 2, true),
] });
// ---------------------------------------------------------------- RUTA SALITRE (oeste de la Cuenca Baja)
const SAL = MB(40, 30).border('#');
SAL.rect(0, 0, 9, 30, '~').rect(9, 1, 3, 28, 's').rect(2, 4, 5, 6, 's').set(3, 5, 'r').set(5, 8, 'r');
SAL.rect(12, 1, 27, 3, 'C').vline(20, 1, 3, '~');
SAL.rect(14, 6, 8, 4, ',').rect(26, 6, 9, 5, ',').rect(13, 17, 7, 6, ',').rect(33, 18, 5, 8, ',');
SAL.scatter(12, 4, 26, 24, 'r', 0.03, 7).scatter(12, 4, 27, 24, '#', 0.05, 9);
SAL.hline(30, 38, 14).hline(30, 38, 15).vline(30, 14, 22).vline(31, 14, 22).hline(21, 31, 22).hline(21, 31, 23).vline(21, 22, 28).vline(22, 22, 28).rect(21, 29, 2, 1, '=').rect(39, 14, 1, 2, '=');
SAL.hline(5, 8, 12, 'p').hline(12, 21, 12).vline(21, 12, 22).rect(19, 4, 4, 1, '.').set(24, 13, 'S');
SAL.set(7, 6, 'V').set(7, 7, 'V');
MAPS.salitre = {
  name: 'Ruta Salitre', theme: 'costa', music: 'salitre', bg: 'water', mundo: true,
  rows: SAL.rows(),
  warps: salida([[39, 14], [39, 15]], 'lago', 1, 12, 'right').concat(salida([[21, 29], [22, 29]], 'cala', [21, 22], 1, 'down'), [{ x: 21, y: 3, to: 'gruta', tx: 12, ty: 17, dir: 'up', cond: () => Docs.has('mapa_antiguo') }]),
  dyn: [{ x: 21, y: 3, tile: 'h', cond: () => Docs.has('mapa_antiguo') }, { x: 7, y: 6, tile: '~', cond: () => Quest.done('naufragio') }, { x: 7, y: 7, tile: '~', cond: () => Quest.done('naufragio') }],
  signs: [{ x: 24, y: 13, text: 'RUTA SALITRE. Este: Cuenca Baja. Sur: Cala Brisa. «Cuidado con la marea: el islote solo se alcanza en barca.»' }],
  encounters: { rate: 0.12, list: [['plumi', 30, 34, 3]] },
  encFor: () => { const L = Math.max(30, progLv()); return [['plumi', 3], ['anguilin', 3], ['salpico', 2], ['desman', 3], ['limulo', 2], ['voltin', 2], ['briseta', 2], ['silbico', 2], ['pedreguin', 1], ['glaucus', 1], ['sifonoforo', 1], ['copelia', 2], ['salpetin', 2], ['alevuela', 2], ['aguijin', 2], ['mantilla', 1], ['sierpita', 1], ['morulin', 1]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    vecino('BARQUERO TOMÉ', PAL.barquero, [], { id: 'tome', x: 11, y: 12, dir: 'left', talk: async () => {
      if (Quest.on('naufragio') || Keys.has('permiso_cala')) {
        Game.setFlag('nau_barca');
        const r = await G.ask('BARQUERO TOMÉ', 'Te llevo al islote. ¡Agárrate!', ['Vamos', 'Ahora no']);
        if (r === 0) { sfx('door'); World.warp('salitre', 4, 7, 'right'); }
      } else await G.say('BARQUERO TOMÉ', ['El islote solo es para la gente de Cala Brisa. Sin permiso de amarre, no te puedo llevar.', 'Desde que encalló La Gaviota con el temporal, ni ellos se acercan.']);
    } }),
    vecino('BARQUERO TOMÉ', PAL.barquero, [], { id: 'tome2', x: 6, y: 7, dir: 'left', talk: async () => { const r = await G.ask('BARQUERO TOMÉ', '¿Volvemos a tierra?', ['Sí', 'Todavía no']); if (r === 0) { sfx('door'); World.warp('salitre', 12, 12, 'right'); } } }),
    vecino('MARINERO JONÁS', PJ('#2b1d14', '#4d9de0', '#f4f1de', '#a86b3c'), ['¡Nos has salvado! Llevábamos dos días en el islote, con ese Kelpinar dando vueltas.', 'Dile a Céfira que estamos bien. Volveremos en cuanto baje la marea.'], { id: 'jonas', x: 3, y: 7, dir: 'right', cond: () => Game.flag('se_kelpie_furioso') && !Quest.done('naufragio') }),
    ecoEspecial('kelpie_furioso', 5, 6, 'kelpie', () => Math.max(42, progLv()), ['Un Kelpinar enorme da vueltas al barco encallado, furioso por el temporal.', '¡Se lanza contra ti entre la espuma!'], () => Quest.on('naufragio')),
    vecino('PESCADOR VIEJO', PAL.viejo, dlg([() => true, ['Detrás de esa cascada se oye agua quieta. Mi abuelo decía que allí hay una gruta.', 'Nadie sabe cómo entrar. Dicen que hay un mapa antiguo que lo explica... en algún museo de una ciudad grande.']], [() => Docs.has('mapa_antiguo'), ['¿Un mapa que dice «tras la cascada»? ¡Mira bien la roca de la derecha del agua!']]), { id: 'pviejo', x: 19, y: 5, dir: 'up' }),
    entrenador('sal1', 26, 12, 'down', PJ('#f0d57a', '#2ec4b6', '#f4f1de'), 'Marinera Olga', [['anguilin', 32], ['plumi', 33]], 900, 'El viento de la costa no perdona. ¿Y tú?', '¡Me has dejado a la deriva!', 'En Cala Brisa enseñan a navegar. Y a perder con elegancia.'),
    entrenador('sal2', 15, 16, 'right', PAL.pesca, 'Pescador Andrés', [['voltin', 33], ['limulo', 33], ['desman', 34]], 950, '¡Ha picado algo gordo! ...Ah, no, eres tú.', 'Se me ha escapado el pez y el combate.', 'Los Límulo salen en la playa. Llevan cien años con la misma coraza.'),
    entrenador('sal3', 35, 20, 'left', PJ('#3d5bd9', '#ffd166', '#2b2d42'), 'Surfista Nerea', [['briseta', 33], ['brisin', 34], ['silbico', 34]], 950, '¡Las olas de hoy son perfectas para un combate!', '¡Me has tirado de la tabla!', 'El tipo Viento vuela sobre el agua. Pero el Hielo lo frena.', 3),
    objeto('sal1', 3, 8, 'ultraesfera', 2, true), objeto('sal2', 36, 4, 'escama_marea', 1, true), objeto('sal3', 14, 25, 'superpocion', 2), objeto('sal4', 27, 25, 'tonico', 2),
  ],
};
// la Cuenca Baja se abre al oeste
MAPS.lago.warps.push({ x: 0, y: 12, to: 'salitre', tx: 38, ty: 14, dir: 'left' });
MAPS.lago.npcs.push(palNpc('bl_salitre', 1, 12, 'right', PAL.guardia, 'GUARDIA', async () => G.say('GUARDIA', ['La Ruta Salitre sigue cortada por la crecida.', 'Cuando baje el agua, podrás llegar a Cala Brisa.']), { cond: () => ST() < 40 }));
// ---------------------------------------------------------------- CALA BRISA
const CAL = MB(40, 30).border('#');
CAL.rect(0, 24, 40, 6, '~').rect(1, 21, 38, 3, 's').rect(21, 0, 2, 1, '=').vline(21, 1, 20).vline(22, 1, 20).hline(3, 37, 8).hline(3, 37, 16);
CAL.house(4, 4, 7); CAL.set(7, 7, '='); CAL.house(13, 4, 5); CAL.set(15, 7, '='); const CAL_GYM = CAL.house(30, 3, 5); CAL.vline(32, 6, 7);
CAL.house(4, 12, 5); CAL.set(6, 15, '='); CAL.house(12, 12, 5); CAL.set(14, 15, '='); CAL.house(27, 12, 7); CAL.set(30, 15, '='); CAL.house(34, 12, 5); CAL.set(36, 15, '=');
CAL.vline(18, 17, 27, 'p').vline(19, 17, 27, 'p').set(17, 26, 'V').set(20, 26, 'V').set(17, 24, 'V');
CAL.set(37, 18, 'a').set(37, 19, 'A').set(37, 20, 'A').set(25, 10, 'F').set(20, 2, 'S');
CAL.scatter(1, 1, 38, 20, 'f', 0.04, 21).scatter(1, 17, 15, 4, 'T', 0.15, 4).scatter(24, 17, 12, 4, 'r', 0.08, 6).scatter(1, 1, 18, 3, 'T', 0.2, 9);
MAPS.cala = {
  name: 'Cala Brisa', theme: 'costa', music: 'cala', bg: 'water', town: true, mundo: true,
  rows: CAL.rows(),
  warps: salida([[21, 0], [22, 0]], 'salitre', [21, 22], 28, 'up'),
  signs: [{ x: 20, y: 2, text: 'CALA BRISA. Pescadores, velas y el viento más terco de EQUIA. Norte: Ruta Salitre.' }],
  fountains: [{ x: 25, y: 10 }],
  npcs: [
    vecino('CÉFIRA', 'cefira', [], { id: 'cefira_out', x: 23, y: 20, dir: 'down', cond: () => !Quest.done('naufragio') && !(Quest.on('naufragio') && Game.flag('se_kelpie_furioso')), talk: async () => {
      const N = 'CÉFIRA';
      if (nMed() < 4) return G.say(N, ['¿Vienes al gimnasio? Mi viento es para quien ya lleva cuatro medallas.', 'Vuelve cuando las tengas. El mar no se va a ningún sitio.']);
      if (ST() < 71) return G.say(N, ['Hoy el mar está tranquilo... demasiado tranquilo. Los viejos dicen que se avecina un temporal.', 'Ven a verme más adelante. Ahora mismo estoy ayudando a reforzar los amarres.']);
      if (Quest.on('naufragio')) return G.say(N, Game.flag('se_kelpie_furioso') ? ['¿Has calmado al Kelpinar? ¿Y Jonás está bien?', '¡Gracias! Abro el gimnasio ahora mismo. Ven cuando quieras... y prepárate.'].concat([]) : ['El barquero Tomé está en el muelle de la Ruta Salitre. Él te llevará al islote.']);
      await G.say(N, ['El temporal de la crecida también llegó aquí. La Gaviota encalló en el islote de la Ruta Salitre con mi tripulación dentro.', 'Un Kelpinar furioso no deja acercarse a nadie. Mis ecos de viento solo lo enfurecen más.', 'He cerrado el gimnasio hasta que vuelvan. ¿Me ayudas? Tomé, en el muelle de la ruta, te llevará.']);
      Quest.start('naufragio');
    } }),
    vecino('CÉFIRA', 'cefira', [], { id: 'cefira_fin', x: 23, y: 20, dir: 'down', cond: () => Quest.on('naufragio') && Game.flag('se_kelpie_furioso'), talk: async () => {
      await G.say('CÉFIRA', ['¡Jonás y los demás vuelven en el bote de Tomé! Has hecho algo que mi viento no podía.', 'Toma: una pluma de mis ecos más rápidos. Y este permiso: los barcos de Cala Brisa son tuyos.', 'El gimnasio está abierto. Allí no seré tan amable.']);
      await Quest.finish('naufragio');
    } }),
    vecino('BARQUERA LÚA', PJ('#6b3e1f', '#2ec4b6', '#3a2a22', '#a86b3c'), [], { id: 'ferry', x: 20, y: 20, dir: 'down', talk: async () => {
      const r = await G.ask('BARQUERA LÚA', 'Hago la travesía hasta Puerto Ceniza. ¿Subes?', ['A Puerto Ceniza', 'Nada']);
      if (r === 0) { sfx('door'); World.warp('villa', 23, 15, 'up'); }
    } }),
    vecino('MARINA', PAL.nina, [], { id: 'nieta_ada', x: 8, y: 17, dir: 'up', talk: async () => {
      const N = 'MARINA';
      if (Quest.on('carta') && Keys.has('carta_elio')) {
        await G.say(N, ['¿Una carta... para mi bisabuela Ada? ¿De Elio?', 'Mi bisabuela guardó un sitio en la barca durante cuarenta años. Decía que alguien iba a volver.', 'Él no volvió. Pero su carta sí.']);
        Keys.take('carta_elio'); return Quest.finish('carta');
      }
      if (Quest.done('carta')) return G.say(N, ['Hemos puesto la carta en la casa, junto a la foto de la bisabuela. Ahora la barca tiene dueño.']);
      return G.say(N, ['En casa siempre dejamos un sitio libre en la barca. Es una costumbre de la familia.', 'Nadie se acuerda ya de por qué.']);
    } }),
    vecino('VIEJO LOBO DE MAR', PAL.viejo, dlg([() => true, ['En la guerra, Cala Brisa no tenía bando: teníamos barcas. Y las barcas sacaban gente de las dos orillas.', 'Ahora nos dan medallas por aquello. Lo que yo quería entonces era un bocadillo.']], [() => ST() >= 85, ['Han venido barcos del puerto a pedirnos redes. ¡Después de cien años, nos piden ayuda a nosotros!']]), { id: 'lobo', x: 27, y: 18, dir: 'left' }),
    vecino('NIÑO DE LA CALA', PAL.nino, ['¡El faro pequeño lo encendemos los niños! Bueno, nos dejan mirar cuando lo encienden.'], { id: 'ncala', x: 33, y: 18, dir: 'right', wander: true }),
    entrenador('cal1', 9, 9, 'down', PJ('#2b1d14', '#f4f1de', '#4d9de0'), 'Navegante Iker', [['pedreguin', 36], ['brisin', 36], ['plumi', 37]], 1100, '¡Viento a favor! ¿Combate?', 'Me has cambiado el rumbo.', 'Para el gimnasio de Céfira, lleva Hielo, Rayo o Acero.', 3),
    objeto('cal1', 2, 22, 'superesfera', 3), objeto('cal2', 38, 22, 'baya_aguante', 1, true),
  ],
};
defQuest('naufragio', { cat: 'gym', t: 'El naufragio de La Gaviota', giver: 'Céfira, Cala Brisa', start: 'Habla con Céfira en el muelle de Cala Brisa (4 medallas)', avail: () => nMed() >= 4 && ST() >= 71,
  d: 'El temporal de la crecida ha encallado La Gaviota en el islote de la Ruta Salitre. Un Kelpinar furioso no deja acercarse a nadie y Céfira ha cerrado su gimnasio.',
  steps: [{ t: 'Habla con el barquero Tomé, en el muelle de la Ruta Salitre.', done: () => Game.flag('nau_barca') }, { t: 'Calma al eco furioso del islote.', done: () => Game.flag('se_kelpie_furioso') }, { t: 'Vuelve con Céfira en Cala Brisa.', done: () => false }],
  reward: { items: [['pluma_veloz', 1]], key: 'permiso_cala' }, rewardText: 'Pluma Veloz, Permiso de amarre y el Gimnasio Viento abierto.',
  target: () => !Game.flag('nau_barca') ? { map: 'salitre', x: 11, y: 12 } : !Game.flag('se_kelpie_furioso') ? { map: 'salitre', x: 5, y: 6 } : { map: 'cala', x: 23, y: 20 } });
defQuest('carta', { t: 'La carta sin entregar', giver: 'Cartero Anselmo, Puerto Ceniza', start: 'Habla con el cartero de la oficina del puerto, en Puerto Ceniza', avail: () => ST() >= 71,
  d: 'Al vaciar la oficina del puerto después de la crecida apareció una carta de hace cien años: de un soldado llamado Elio para una tal Ada, de Cala Brisa.',
  steps: [{ t: 'Lleva la carta a la familia de Ada, en Cala Brisa.', done: () => false }],
  reward: { items: [['superesfera', 5], ['escama_marea', 1]], doc: 'carta_elio' }, rewardText: '5 Superesferas, Escama de Marea y la carta en tu diario.',
  target: () => ({ map: 'cala', x: 8, y: 17 }) });
// interiores de Cala Brisa
houseInterior('cala', 7, 6, { name: 'Centro de reposo de Cala Brisa', style: 'costa', kind: 'centro', w: 13, h: 9, npcs: [
  Object.assign(curandero('ENFERMERO BRISA', PJ('#2b1d14', '#f4f1de', '#2ec4b6')), { x: 6, y: 2 }),
  vecino('MARINERA CANSADA', PAL.pesca, ['Aquí te curan los ecos y te dan sopa de pescado. A los ecos no les gusta la sopa. A mí sí.']),
] });
houseInterior('cala', 15, 6, { name: 'Pescadería y suministros', style: 'costa', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERA NÁCAR', PJ('#f0d57a', '#2ec4b6', '#f4f1de'), 'cala', 'Redes, esferas... ¡y pociones con sabor a mar!'), { x: 5, y: 3 })] });
houseInterior('cala', 6, 14, { name: 'Casa de la familia de Ada', style: 'costa', w: 11, h: 8, npcs: [
  vecino('ABUELO DE MARINA', PAL.viejo, dlg([() => true, ['Mi madre, Ada, no se casó hasta muy tarde. Siempre decía que esperaba a alguien que le había prometido un viaje en barca.']], [() => Quest.done('carta'), ['Elio... Así se llamaba. Mi madre nunca dijo su nombre. Gracias por traerlo a casa.']])),
  { id: 'foto_ada', x: 3, y: 3, kind: 'obj', icon: 'foto', talk: async () => G.say('', ['Una foto antigua: una chica joven en una barca, con un sitio vacío a su lado.']) },
] });
houseInterior('cala', 14, 14, { name: 'Casa del farero de la cala', style: 'costa', w: 11, h: 9, npcs: [
  trueque('FARERO SALVIO', PJ('#e6e6ee', '#2b2d42', '#4a4a5a', '#d9a066'), { flag: 'tq_salvio', want: 'desman', give: 'hipocampo', hint: 'la Ruta Salitre o las acequias del puerto', nick: 'Faro', lines: ['Un Hipoleta me sigue desde que era un potrillo. Quiere ver mundo, y yo ya no salgo del faro.', 'Te lo cambio por un Desmita: me ayudaría a limpiar las acequias.'], after: ['¿Cómo está Faro? Que no se olvide del olor a sal.'], thanks: ['Cuida de Faro. Los Hipoleta son raros: los pilotos decían que guiaban a los barcos entre los arrecifes.'] }),
] });
houseInterior('cala', 30, 14, { name: 'Escuela de vela', style: 'costa', kind: 'escuela', w: 14, h: 9, npcs: [
  vecino('PROFESORA VELA', PJ('#c264d9', '#f4f1de', '#2ec4b6'), ['Aquí los niños aprenden a navegar... y a leer el viento.', 'Lección del día: el tipo Viento es fuerte contra Planta y Bicho, pero el Hielo, el Rayo y el Acero lo frenan.']),
  vecino('ALUMNO', PAL.nino, ['¡Cuando sea mayor pilotaré La Gaviota!']), vecino('ALUMNA', PAL.nina, ['Céfira dice que el viento no se pelea: se aprovecha.']),
] });
houseInterior('cala', 36, 14, { name: 'Casa marinera', style: 'costa', w: 10, h: 8, npcs: [
  vecino('PESCADORA RUTH', PAL.pesca, ['Mi Límulo lleva cien años en la familia. ¡Es más viejo que el armisticio!', 'Bueno, no es el mismo. Es la nieta del nieto del primero. Pero tiene la misma cara de enfado.']),
  ecoMascota('limulo', 30, ['¡Clac, clac!', 'El Límulo te mira con cara de enfado.']),
  objeto('cala_casa', 7, 3, 'superpocion', 2, true),
] });
// ---------------------------------------------------------------- GRUTA DEL AGUA QUIETA (secreta, tras la cascada)
MAPS.gruta = {
  name: 'Gruta del agua quieta', theme: 'dique', music: 'cave', bg: 'cave', indoor: true,
  rows: [
    'CCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCc~~~~~~~~~~cCCCCCCCC',
    'CCCCcccc~~~~~~~~ccccCCCCCC',
    'CCCccccccc~~~~cccccccCCCCC',
    'CCcccc*cccccccccccc*cccCCC',
    'CCcccccccc~~~ccccccccccCCC',
    'CCccccccc~~~~~cccccccccCCC',
    'CCCcccccc~~~~~ccccccccCCCC',
    'CCCCcccccc~~~cccccccccCCCC',
    'CCCCCcccccccccccccccCCCCCC',
    'CCCCCCccccc~~cccccccCCCCCC',
    'CCCCCcccccc~~ccccccccCCCCC',
    'CCCCccccccc~~cccc*ccccCCCC',
    'CCCcccccccccccccccccccCCCC',
    'CCCcccccCCCcccCCCcccccCCCC',
    'CCCCccccCCCcccCCCccccCCCCC',
    'CCCCCcccccccccccccccCCCCCC',
    'CCCCCCCCCCcccccCCCCCCCCCCC',
    'CCCCCCCCCCCchcCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCC',
  ],
  warps: [{ x: 12, y: 18, to: 'salitre', tx: 21, ty: 4, dir: 'down' }],
  encounters: { rate: 0.1, any: true, list: [['olm', 34, 38, 2]] },
  encFor: () => { const L = Math.max(34, progLv()); return [['olm', 2], ['desman', 3], ['gotin', 3], ['pozuga', 2], ['fosfin', 2], ['tintajo', 2], ['puntazul', 2], ['cofrillo', 2], ['pepitinta', 2], ['mantilla', 1], ['morulin', 2]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    ecoEspecial('olm_quieto', 12, 3, 'olm', () => Math.max(40, progLv() + 3), ['En el agua más quieta que has visto nunca, un Velolm abre unos ojos sin color.', 'Parece que te estaba esperando.']),
    objeto('gruta1', 5, 4, 'fruta_eco', 2), objeto('gruta2', 20, 4, 'velo_seda', 1), objeto('gruta3', 16, 12, 'ultraesfera', 3, true),
  ],
};
