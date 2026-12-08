'use strict';
// =====================================================================
//  LUZ Y SOMBRA: Santuario del Alba (norte de Aldea Albor) y Soto Umbrio (norte de Aldea Velo).
//  Aqui viven los ecos de Luz y de Sombra mas raros: donde la luz de Aurevia y la sombra de Umbroscen
//  se quedaron tras la guerra. Los legendarios no aparecen como ecos salvajes: solo su rastro.
// =====================================================================
// Los legendarios en su tierra (Aurevia en el Alba, Umbroscen en el Soto):
//  - el TUYO: tras el umbral se va a su tierra y te espera; aparece al ganar la ultima medalla (antes de la Liga).
//    Puedes ofrecerle la mano (se une) o pedirle un combate y capturarlo (Nv 66).
//  - el del OTRO bando: tras la Liga (se puede combatir y capturar, Nv 70).
const LEG_PROPIO_LV = 66, LEG_RIVAL_LV = 70;
const legPropioVisible = () => typeof hasMedal === 'function' && hasMedal('psiquico') && ST() >= 80;
const legRivalVisible = () => Game.flag('liga_ivo');
function legendarioRival(x, y, sp, lines) {
  let v = null, vp = null;
  const owned = () => Game.save.team.concat(Game.save.reserve || []).some(e => e.species === sp);
  const mio = () => myF().legend === sp;
  return { id: 'lr_' + sp, x, y, dir: 'down', kind: 'eco', eco: () => mio() ? (vp || (vp = makeEco(sp, LEG_PROPIO_LV, RNG(1000 + (sp === 'leg_luz' ? 1 : 2)), { stage: 3 }))) : (v || (v = makeEco(sp, LEG_RIVAL_LV, RNG(77), { stage: 3 }))),
    cond: () => !owned() && (mio() ? legPropioVisible() : legRivalVisible()),
    talk: async () => {
      if (mio()) return legendarioPropio(sp);
      await G.say('', lines);
      const r = await G.ask('', '¿Qué haces?', ['Pedirle un combate', 'Dejarlo en paz']); if (r !== 0) return;
      const res = await World.battle({ kind: 'wild', enemyEco: makeEco(sp, LEG_RIVAL_LV, RNG(78), { stage: 3 }), music: 'legendario', noBlackout: true });
      if (res.caught) await G.say('', ['Los dos guías vuelven a caminar juntos. «No despertéis a uno sin el otro»: esta vez, nadie lo ha hecho para una guerra.']);
      else { Game.healAll(); await G.say('', [SPECIES[sp].names[2] + ' sigue aquí, tranquilo. Puedes volver a intentarlo cuando quieras.']); }
      Game.write(true);
    } };
}
// tu legendario te esperaba: la mano o un combate de captura
async function legendarioPropio(sp) {
  const nm = SPECIES[sp].names[2];
  await G.say('', [sp === 'leg_luz' ? 'En la Cornisa del amanecer, Aurevía abre las alas al verte llegar. Te estaba esperando.' : 'En el claro de la niebla, Umbroscén deja de recorrer los caminos y se vuelve hacia ti. Te estaba esperando.',
    'Desde el umbral del faro has ganado la última medalla. ' + nm + ' lo sabe.']);
  const r = await G.ask('', '¿Qué haces?', ['Ofrecer tu mano', 'Pedirle un combate', 'Todavía no']);
  if (r !== 0 && r !== 1) return G.say('', [nm + ' seguirá aquí. No tiene prisa.']);
  let caught = false, where = 'team';
  if (r === 1) {
    await G.say('', [nm + ' da un paso atrás y despliega toda su fuerza. Quiere saber si puedes con ella antes de caminar a tu lado.']);
    if (!Game.flag('leg_bolas') && (Game.save.items.ultraesfera || 0) < 3) { Game.setFlag('leg_bolas'); Game.addItem('ultraesfera', 3); sfx('coin'); await G.say('', ['En el fondo de la mochila encuentras tres Ultraesferas con una nota de Ivo: «Por si acaso».']); }
    const e = makeEco(sp, LEG_PROPIO_LV, RNG(1000 + (sp === 'leg_luz' ? 1 : 2)), { stage: 3 });
    const res = await World.battle({ kind: 'wild', enemyEco: e, music: 'legendario', noBlackout: true });
    if (!res.caught) {
      Game.healAll(); Game.write(true);
      return G.say('', [res.win ? nm + ' cae... y vuelve a levantarse, sin rencor. Sigue aquí, esperándote.' : nm + ' se detiene. No quiere hacerte daño. Sigue aquí, esperándote.']);
    }
    caught = true;
  } else {
    const e = makeEco(sp, LEG_PROPIO_LV, RNG(1000 + (sp === 'leg_luz' ? 1 : 2)), { stage: 3 });
    Game.markCaught(e); where = Game.addEco(e);
  }
  sfx('caught'); Music.play('epica');
  await G.say('', [caught ? 'Dentro de la esfera, ' + nm + ' ya no se resiste. Ha visto tu fuerza... y la de ' + ECO() + ' a tu lado.' : nm + ' te huele la mano, igual que ' + ECO() + ' el primer día. Y elige quedarse contigo.',
    caught ? '¡' + nm + ' viaja contigo!' : where === 'team' ? '¡' + nm + ' se ha unido a tu equipo!' : '¡' + nm + ' se ha unido a ti! (Tu equipo está lleno: espera en la Reserva.)',
    'Sin el faro, su influencia no pasa de unos pasos a su alrededor. Viajar con tu eco es seguro para la región.']);
  Game.write(true); World.refreshNpcs(); Music.play(World.map.music);
}
// ---------------------------------------------------------------- SANTUARIO DEL ALBA
const ALB = MB(34, 30).border('#');
ALB.rect(24, 1, 9, 11, 'C').rect(26, 2, 6, 3, '.').vline(25, 4, 11, '.').set(25, 12, '.').rect(26, 3, 5, 2, '.').blob(8, 20, 3, 2, '~');
ALB.rect(3, 12, 8, 5, ',').rect(20, 17, 10, 6, ',').rect(3, 24, 9, 4, ',').scatter(1, 1, 32, 28, '#', 0.05, 131).scatter(1, 1, 32, 28, 'f', 0.08, 133);
ALB.rect(26, 2, 6, 3, '.').vline(25, 4, 12, '.'); ALB.house(13, 3, 7); ALB.rect(16, 29, 2, 1, '=').vline(16, 6, 28).vline(17, 6, 28).hline(17, 25, 13).set(25, 13, '=').set(4, 4, '*').set(10, 8, '*').set(21, 10, '*').set(14, 25, 'S');
MAPS.alba = {
  name: 'Santuario del Alba', theme: 'alba', music: 'luz', bg: 'luz', mundo: true,
  rows: ALB.rows(),
  warps: salida([[16, 29], [17, 29]], 'tierras', [20, 21], 1, 'down'),
  signs: [{ x: 14, y: 25, text: 'SANTUARIO DEL ALBA. «Que la luz sea un camino y no una jaula.» Sur: Aldea Albor.' }],
  encounters: { rate: 0.12, list: [['candili', 20, 24, 3]] },
  encFor: () => { const L = Math.max(18, progLv()); return [['candili', 3], ['vitralin', 3], ['lumi', 2], ['alborico', 2], ['vitrolin', 2], ['okapi', 2], ['perlafoca', 1], ['garuda', 1], ['ampolin', 2], ['limicota', 1], ['malurin', 1]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    legendarioRival(27, 2, 'leg_luz', ['En la Cornisa del amanecer, Aurevía descansa con las alas abiertas al sol. Desde que se fue por la verja del faro, vive aquí.', 'Te mira sin miedo. Parece que sabe quién eres.']),
    ecoEspecial('garuda_cornisa', 29, 3, 'garuda', () => Math.max(30, progLv() + 3), ['En la Cornisa del amanecer, un Aureala extiende las alas hacia el sol. Brilla como una vidriera.', 'Al verte, chilla y se lanza en picado.']),
    { id: 'rastro_aur', x: 9, y: 6, kind: 'obj', icon: 'reliquia', talk: async () => G.say('', ['En la hierba, la silueta de unas alas enormes quemada en dorado. Cien años después, todavía brilla.', ST() >= 80 ? 'Ahora sabes de quién es. ' + (isLuz() ? 'Aurevía viaja contigo.' : 'Aurevía volvió a dormir, esta vez sin guerra.') : 'Dicen que aquí se posó Aurevía la noche del armisticio.']) },
    entrenador('alb1', 12, 15, 'right', PJ('#f0d57a', '#f4f1de', '#ffd166'), 'Peregrina Clara', () => { const L = Math.max(20, progLv()); return [['candili', L], ['vitrolin', L + 1]]; }, 900, 'Vengo cada año a ver amanecer en la cornisa. Y a luchar, claro.', 'La luz te ha elegido hoy.', 'En el santuario hay un guardián que regala huevos a quien cuida bien a un eco de Luz.'),
    entrenador('alb2', 22, 20, 'left', PJ('#e6e6ee', '#ffd166', '#f4f1de'), 'Monje del Alba', () => { const L = Math.max(21, progLv()); return [['alborico', L], ['lumi', L + 1], ['okapi', L + 1]]; }, 1000, 'La luz no ciega a quien la mira con calma.', 'Has mirado sin parpadear.', 'Los ecos de Luz viven donde Aurevía dejó su rastro. Como este prado.'),
    objeto('alb1', 31, 4, 'colgante_alba', 1, true), objeto('alb2', 2, 27, 'superesfera', 3), objeto('alb3', 31, 26, 'fruta_eco', 1, true),
  ],
};
houseInterior('alba', 16, 5, { name: 'Santuario del Alba', style: 'luz', kind: 'santuario', w: 13, h: 10, music: 'luz', npcs: [
  vecino('GUARDIÁN DEL ALBA', PJ('#e6e6ee', '#f4f1de', '#d4af37', '#d9a066'), [], { x: 9, y: 5, dir: 'left', talk: async () => {
    const N = 'GUARDIÁN DEL ALBA';
    if (Game.flag('g_huevo_alba')) return G.say(N, ['¿Cómo va el huevo? Los ecos de luz nacen cuando menos te lo esperas. Como el amanecer.']);
    if (!tieneTipo('LUZ')) return G.say(N, ['Este santuario lo levantaron juntos los de Albor y los de Velo, el día que hicieron la fuente del cruce.', 'Tengo algo para quien cuide de un eco de Luz. Vuelve con uno en tu equipo.']);
    await G.say(N, ['Un eco de Luz que te mira con confianza. Eso no se finge.', 'Encontramos este huevo en la cornisa, solo, al amanecer. Creo que debe ir contigo.']);
    Game.setFlag('g_huevo_alba'); Eggs.give('garuda', 700, N);
  } }),
  maestroMov('MONJA DE LA LUZ', PJ('#f0d57a', '#f4f1de', '#ffd166'), { flag: 'mm_alba', moves: ['espada_alba', 'juicio', 'supernova'], need: () => tieneTipo('LUZ'), needLines: ['Enseño las técnicas del alba a los ecos de Luz. Tráeme uno.'], lines: ['La luz se puede empuñar o se puede dejar caer. ¿Qué prefieres?'], after: ['Que tu luz alumbre también a quien va por otro camino.'] }),
  docObj('oracion_alba', 6, 2),
] });
// ---------------------------------------------------------------- SOTO UMBRIO
const SOT = MB(38, 34).border('T');
SOT.scatter(1, 1, 36, 32, 'T', 0.16, 141).scatter(1, 1, 36, 32, '#', 0.06, 143);
SOT.rect(2, 4, 9, 6, ',').rect(26, 6, 9, 7, ',').rect(4, 20, 8, 7, ',').rect(25, 22, 9, 6, ',').blob(30, 17, 3, 2, '~');
SOT.rect(18, 33, 2, 1, '=').rect(18, 0, 2, 1, '=').vline(18, 1, 32).vline(19, 1, 32).hline(6, 18, 16).hline(6, 18, 17).hline(19, 31, 26).set(15, 30, 'S');
SOT.rect(2, 11, 9, 9, 'T').rect(3, 12, 7, 7, 'z').rect(4, 13, 5, 5, '.').set(6, 15, '*').set(10, 16, '=').set(10, 17, '=');
MAPS.soto = {
  name: 'Soto Umbrío', theme: 'umbrio', music: 'sombra', bg: 'sombra', mundo: true,
  rows: SOT.rows(),
  warps: salida([[18, 33], [19, 33]], 'tierras', [57, 58], 1, 'down').concat(salida([[18, 0], [19, 0]], 'concordia', [23, 24], 34, 'up')),
  dyn: [3, 4, 5, 6, 7, 8, 9].flatMap(x => [12, 13, 14, 15, 16, 17, 18].map(y => ({ x, y, tile: '.', cond: () => Keys.has('linterna') && (x === 3 || x === 9 || y === 12 || y === 18) }))),
  signs: [{ x: 15, y: 30, text: 'SOTO UMBRÍO. «Aquí nadie pregunta de dónde vienes. Ni tú mismo, si te quedas mucho tiempo.» Sur: Aldea Velo. Norte: Concordia.' }],
  encounters: { rate: 0.13, list: [['hilvan', 22, 26, 3]] },
  encFor: () => { const L = Math.max(20, progLv()); return [['hilvan', 3], ['tiznin', 2], ['sombrin', 2], ['ecolin', 2], ['murci', 2], ['binturong', 3], ['potoo', 2], ['tiznince', 1], ['brumhoc', 1], ['canofidio', 1]].map(([s, w]) => [s, L - 2, L + 2, w]); },
  npcs: [
    vecino('NOÉ', 'noe', [], { id: 'noe_soto', x: 20, y: 29, dir: 'left', cond: () => !Quest.done('olvido'), talk: async () => {
      const N = 'NOÉ';
      if (Quest.on('olvido') && Game.flag('lior_hallado')) {
        await G.say(N, ['¿Lior? ¿Está bien? ¿Se acordaba de...?', '...De mi voz. Se acordaba de mi voz.', 'Gracias. Lo llevo a casa y abro el gimnasio. Te espero allí: te lo has ganado... o casi. Tendrás que demostrarlo.']);
        return Quest.finish('olvido');
      }
      if (Quest.on('olvido')) return G.say(N, ['Con la linterna verás los senderos que la niebla esconde. Lior suele ir al claro del oeste, donde brilla un cristal.']);
      if (nMed() < 2) return G.say(N, ['Busco a mi hermano. No tengo tiempo para combates... ni para aspirantes con menos de dos medallas.']);
      await G.say(N, ['Eres el aspirante del que hablan en Velo. Lo siento: el gimnasio está cerrado.', 'Mi hermano Lior vino al Soto para olvidar quién fue nuestro abuelo en la guerra. Lleva tres días sin volver.', 'La niebla de aquí se queda con lo que olvidas. A mí me conoce demasiado: se esconde de mí. A ti no.', 'Toma esta linterna. Su luz violeta enseña los senderos. Por favor, encuéntralo.']);
      Quest.start('olvido'); Keys.give('linterna');
    } }),
    vecino('LIOR', PJ('#2b2d42', '#4a3e62', '#1b1424', '#d8d0e0'), [], { id: 'lior', x: 5, y: 14, dir: 'right', cond: () => !Game.flag('lior_hallado') || Quest.done('olvido'), talk: async () => {
      if (Quest.done('olvido')) return maestroMov('LIOR', null, { flag: 'mm_lior', moves: ['abismo', 'eclipse', 'devorasuenos'], need: () => tieneTipo('SOMBRA'), needLines: ['Me quedé un poco más en el Soto. Ahora vengo porque quiero, no para olvidar.', 'Si traes un eco de Sombra, le enseñaré lo que la niebla me enseñó a mí.'], lines: ['Un eco de Sombra. La niebla lo reconoce. Puedo enseñarle algo.'], after: ['La sombra no es olvido. Es descanso.'] }).talk();
      Game.setFlag('lior_hallado'); sfx('ok');
      await G.say('LIOR', ['¿Quién eres? ...No me lo digas. Aquí los nombres se pierden.', 'Yo tenía uno. Lo olvidé a propósito, para no cargar con el de mi abuelo.', '...¿Noé? ¿Noé me está buscando? Esa voz... Esa voz sí la recuerdo.', 'Me llamo Lior. Ahora me acuerdo. Dile que voy. Que voy a casa.']);
    } }),
    docObj('diario_lior', 7, 13, () => Keys.has('linterna')),
    palNpc('bl_soto1', 18, 1, 'down', PAL.guardia, 'GUARDABOSQUES', async () => G.say('GUARDABOSQUES', ['Un árbol enorme ha caído en el camino de Concordia.', 'Lo estamos cortando, pero tardaremos. Solo dejamos pasar a entrenadores con siete medallas, que saben trepar.']), { cond: () => nMed() < 7 }),
    palNpc('bl_soto2', 19, 1, 'down', PAL.guardia, 'GUARDABOSQUES', async () => G.say('GUARDABOSQUES', ['El paso a Concordia está cortado. Con siete medallas te dejaremos trepar por el tronco.']), { cond: () => nMed() < 7 }),
    entrenador('sot1', 12, 16, 'right', PJ('#2b2d42', '#4a3e62', '#1b1424', '#d8d0e0'), 'Errante sin nombre', () => { const L = Math.max(22, progLv()); return [['hilvan', L], ['potoo', L + 1]]; }, 900, 'No recuerdo cómo me llamo. Pero recuerdo cómo se lucha.', 'Me suena tu cara... no, no me suena nada.', 'Si te quedas mucho aquí, empezarás a olvidar. Cuidado.'),
    entrenador('sot2', 26, 26, 'left', PJ('#c264d9', '#2b2d42', '#3a2a5a', '#e6c8b0'), 'Cazadora de setas', () => { const L = Math.max(23, progLv()); return [['binturong', L], ['ecolin', L + 1], ['tiznin', L + 1]]; }, 1000, 'Estas setas brillan donde se quedó la sombra de Umbroscén. ¿Combate?', 'Me has dejado a oscuras.', 'Los Bintín duermen en las copas. Si los despiertas, se enfadan.'),
    legendarioRival(7, 16, 'leg_sombra', ['En el claro de la niebla, Umbroscén enseña a la niebla los caminos que nadie recuerda. Desde que se fue por la verja del faro, vive aquí.', 'Sus muchos ojos te reconocen.']),
    ecoEspecial('nulox_soto', 34, 30, 'nulox', () => Math.max(52, progLv() + 4), ['En el rincón más oscuro del Soto, algo con un solo ojo rojo te mira desde la niebla.', 'No es un eco de ninguna tierra. Es como si la sombra de la guerra hubiera aprendido a moverse.'], () => Quest.done('olvido') && nMed() >= 6),
    objeto('sot1', 4, 15, 'colgante_umbra', 1, true), objeto('sot2', 34, 3, 'superesfera', 3), objeto('sot3', 2, 30, 'fruta_eco', 1, true), objeto('sot4', 33, 18, 'remedio', 3),
  ],
};
defQuest('olvido', { cat: 'gym', t: 'El hombre que olvidó su nombre', giver: 'Noé, Soto Umbrío', start: 'Habla con Noé en la entrada del Soto Umbrío, al norte de Aldea Velo (2 medallas)', avail: () => nMed() >= 2,
  d: 'Noé, el líder de Velo, ha cerrado su gimnasio: su hermano Lior se perdió en el Soto Umbrío, donde la niebla se queda con lo que uno olvida.',
  steps: [{ t: 'Recibe la linterna de Noé.', done: () => Keys.has('linterna') }, { t: 'Encuentra a Lior en el claro del oeste del Soto.', done: () => Game.flag('lior_hallado') }, { t: 'Vuelve con Noé.', done: () => false }],
  reward: { items: [['superpocion', 4], ['remedio', 3]] }, rewardText: '4 Superpociones, 3 Remedios y el Gimnasio Sombra abierto.',
  target: () => !Keys.has('linterna') ? { map: 'soto', x: 20, y: 29 } : !Game.flag('lior_hallado') ? { map: 'soto', x: 5, y: 14 } : { map: 'soto', x: 20, y: 29 } });
// aviso delante del gimnasio de Velo mientras Noe busca a su hermano
MAPS.tierras.npcs.push(vecino('VECINA DE VELO', PJ('#2b2d42', '#6d4fb0', '#2b2d42', '#e6c8b0'), [], { id: 'ap_sombra', x: 57, y: 16, dir: 'left', cond: () => !Quest.done('olvido'), talk: async () => G.say('VECINA DE VELO', nMed() < 2 ? ['El gimnasio de Noé es para quien tenga dos medallas.'] : ['Noé ha cerrado el gimnasio. Su hermano Lior se perdió en el Soto Umbrío, al norte de la aldea.', 'Noé está allí, en la entrada. Si quieres tu medalla... ayúdale primero.']) }));
