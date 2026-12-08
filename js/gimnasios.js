'use strict';
// [niveles reescalados a la curva 2]
// =====================================================================
//  GIMNASIOS Y MEDALLAS
//  8 gimnasios (tipos que no tiene la Liga). Para entrar en la Liga del Puerto hacen falta las 8 medallas.
//  Orden obligatorio: Bicho (Robledal), Luz (Albor), Sombra (Velo), Arena (Cauce), Viento (Cala Brisa),
//  Acero (Forja Brasa), Hielo (Villa Escarcha) y Psiquico (Concordia). Cada uno pide antes un acontecimiento distinto.
// =====================================================================
Object.assign(NPC_INFO, {
  mateo: { n: 'Mateo', r: 'Líder del Gimnasio Bicho' }, albina: { n: 'Albina', r: 'Líder del Gimnasio Luz' },
  noe: { n: 'Noé', r: 'Líder del Gimnasio Sombra' }, samira: { n: 'Samira', r: 'Líder del Gimnasio Arena' },
  cefira: { n: 'Céfira', r: 'Líder del Gimnasio Viento' }, fermin: { n: 'Fermín', r: 'Líder del Gimnasio Acero' },
  nieves: { n: 'Nieves', r: 'Líder del Gimnasio Hielo' }, sibila: { n: 'Sibila', r: 'Líder del Gimnasio Psíquico' },
  aprendiz_a: { n: 'Aprendiz', r: 'Aprendiz de gimnasio' }, aprendiz_b: { n: 'Aprendiz', r: 'Aprendiz de gimnasio' },
  aprendiz_c: { n: 'Aprendiz', r: 'Aprendiz de gimnasio' }, aprendiz_d: { n: 'Aprendiz', r: 'Aprendiz de gimnasio' },
});
const medals = () => (Game.save && Game.save.medals) || [];
const hasMedal = id => medals().includes(id);
const GYMS = [
  { id: 'bicho', type: 'BICHO', medal: 'Medalla Élitro', col: '#9be564', leader: 'mateo', title: 'Líder Mateo', where: 'Aldea Robledal',
    host: 'robledal', door: [24, 4], theme: 'bosque', floor: ',', deco: 'T', bg: 'forest', items: [],
    team: [['grillon', 12], ['bellotin', 14], ['ninforqui', 15]], money: 1200, reward: ['pocion', 3],
    apr: [['aprendiz_a', 'Aprendiz Lía', [['chispo', 8], ['grillon', 10]]], ['aprendiz_b', 'Aprendiz Pau', [['bellotin', 10], ['murci', 10]]]],
    intro: ['Los bichos son pequeños, pero no se rinden nunca.', 'Yo tampoco. ¡A ver qué tal se te da!'], defeat: '¡Me has aplastado... como a una hormiga!', after: 'Sigue entrenando. Hay siete gimnasios más esperándote.' },
  { id: 'luz', type: 'LUZ', medal: 'Medalla Alba', col: '#ffd166', leader: 'albina', title: 'Líder Albina', where: 'Aldea Albor (Las Cuatro Tierras)',
    host: 'tierras', door: [8, 10], theme: 'faro', floor: 'O', deco: '*', bg: 'luz', items: [],
    team: [['candili', 19], ['ampolin', 19], ['lumi', 21], ['alborico', 23]], money: 1800, reward: ['superpocion', 2],
    apr: [['aprendiz_c', 'Aprendiz Iris', [['lumi', 15], ['malurin', 17]]], ['aprendiz_d', 'Aprendiz Dalia', [['vitrolin', 17], ['alborico', 17]]]],
    intro: ['En Albor la luz no se apaga nunca. Aprendimos a vivir con ella.', 'Enséñame si sabes mirar sin que te ciegue.'], defeat: 'Has encontrado la sombra justa para ver.', after: 'La luz guía, pero no decide por ti. Que no se te olvide.' },
  { id: 'sombra', type: 'SOMBRA', medal: 'Medalla Penumbra', col: '#7b4ee0', leader: 'noe', title: 'Líder Noé', where: 'Aldea Velo (Las Cuatro Tierras)',
    host: 'tierras', door: [59, 15], theme: 'nula', floor: 'O', deco: '*', bg: 'sombra', items: ['pocion'],
    team: [['hilvan', 26], ['ecolin', 26], ['tiznin', 28], ['sombrin', 30]], money: 2400, reward: ['remedio', 3],
    apr: [['aprendiz_a', 'Aprendiz Bruma', [['murci', 23], ['hilvan', 24]]], ['aprendiz_b', 'Aprendiz Olvido', [['tiznin', 24], ['ecolin', 24]]]],
    intro: ['En Velo nadie pregunta quién fuiste. Aquí solo importa cómo luchas.', 'Entra en la sombra conmigo.'], defeat: 'Sabes moverte a oscuras. Bien.', after: 'La sombra no es mala. Es donde descansa lo que la luz cansa.' },
  { id: 'arena', type: 'ARENA', medal: 'Medalla Duna', col: '#c98b3c', leader: 'samira', title: 'Líder Samira', where: 'Aldea Cauce (Las Cuatro Tierras)',
    host: 'tierras', door: [19, 42], theme: 'cueva', floor: 's', deco: 'r', bg: 'desierto', items: ['coraza_roble'],
    team: [['pedreguin', 33], ['granujo', 33], ['brujulo', 35], ['dunario', 35], ['datilo', 37]], money: 3000, reward: ['superesfera', 3],
    apr: [['aprendiz_c', 'Aprendiz Siroco', [['granujo', 30], ['lumbri', 32]]], ['aprendiz_d', 'Aprendiz Arena', [['dunario', 32], ['pedreguin', 32]]]],
    intro: ['Aquí había un río. Ahora solo queda arena, y la arena no olvida nada.', '¿Aguantarás la tormenta?'], defeat: 'La arena se ha quedado quieta... por ti.', after: 'Dicen que algún día el río volverá. Mientras tanto, entrenamos.' },
  { id: 'viento', type: 'VIENTO', medal: 'Medalla Veleta', col: '#3fd1a0', leader: 'cefira', title: 'Líder Céfira', where: 'Cala Brisa',
    host: 'cala', door: [32, 5], theme: 'pico', floor: 'm', deco: '*', bg: 'mountain', items: ['pluma_veloz', 'superpocion'],
    team: [['brisin', 40], ['copalpin', 40], ['silbico', 42], ['lanubin', 42], ['ojisa', 44]], money: 3600, reward: ['tonico', 3],
    apr: [['aprendiz_a', 'Aprendiz Brisa', [['briseta', 37], ['copalpin', 38]]], ['aprendiz_b', 'Aprendiz Vendaval', [['silbico', 38], ['brisin', 38]]]],
    intro: ['El viento cambia de dirección sin pedir permiso.', 'A ver si tú sabes cambiar con él.'], defeat: '¡Me has dejado sin aire!', after: 'El viento siempre vuelve. Y yo también: entrena y nos vemos en la Liga.' },
  { id: 'acero', type: 'ACERO', medal: 'Medalla Yunque', col: '#c0c0c0', leader: 'fermin', title: 'Líder Fermín', where: 'Forja Brasa (Las Cuatro Tierras)',
    host: 'tierras', door: [52, 41], theme: 'dique', floor: 'O', deco: 'G', bg: 'volcan', items: ['baya_aguante', 'coraza_roble'],
    team: [['solenodonte', 47], ['yelmito', 47], ['gravin', 49], ['sulfurin', 49], ['anillur', 49], ['felparin', 51]], money: 4200, reward: ['revivir', 2],
    apr: [['aprendiz_c', 'Aprendiz Tornillo', [['gravin', 44], ['kentrito', 46]]], ['aprendiz_d', 'Aprendiz Chispa', [['anillur', 46], ['cofrillo', 46]]]],
    intro: ['En esta forja se hicieron espadas para los dos bandos. Ahora hacemos campanas.', 'Veamos de qué metal estás hecho.'], defeat: 'Buen temple. Te lo has ganado.', after: 'El metal recuerda para qué lo hicieron. Por eso lo fundimos y lo volvemos a forjar.' },
  { id: 'hielo', type: 'HIELO', medal: 'Medalla Escarcha', col: '#bfeaff', leader: 'nieves', title: 'Líder Nieves', where: 'Villa Escarcha',
    host: 'escarcha', door: [18, 5], theme: 'pico', floor: 'n', deco: '*', bg: 'mountain', items: ['baya_aguante', 'velo_seda', 'superpocion'],
    team: [['salpico', 54], ['glaucus', 54], ['gotin', 56], ['cabrihielo', 56], ['nivilla', 56], ['sleipnir', 57]], money: 4800, reward: ['ultraesfera', 2],
    apr: [['aprendiz_a', 'Aprendiz Carámbano', [['cabrihielo', 51], ['glaucus', 52]]], ['aprendiz_b', 'Aprendiz Ventisca', [['gotin', 52], ['salpico', 52]]]],
    intro: ['Subiste hasta la cima. Aquí arriba el frío no perdona errores.', 'Respira hondo... y no te congeles.'], defeat: 'Has fundido mi hielo. Impresionante.', after: 'Baja con cuidado. El camino de vuelta resbala más que el de subida.' },
  { id: 'psiquico', type: 'PSIQUICO', medal: 'Medalla Oráculo', col: '#f78fb3', leader: 'sibila', title: 'Líder Sibila', where: 'Ciudad Concordia',
    host: 'concordia', door: [34, 5], theme: 'nula', floor: 'O', deco: 'e', bg: 'tower', items: ['baya_aguante', 'gafas_foco', 'maxipocion'],
    team: [['tintajo', 62], ['brumhoc', 62], ['olm', 63], ['gorgona', 63], ['esfinge', 64], ['albor', 65]], money: 6000, reward: ['maxipocion', 2],
    apr: [['aprendiz_c', 'Aprendiz Augur', [['tinterete', 59], ['murci', 60]]], ['aprendiz_d', 'Aprendiz Eco', [['cuarzin', 60], ['olm', 60]]]],
    intro: ['Te estaba esperando. Ya sabía que vendrías hoy.', 'Lo que no sé es cómo acabará. Eso es lo bonito.'], defeat: 'No lo vi venir. Hacía años que no me pasaba.', after: 'Tienes las ocho. El Camino del Laurel sale de aquí mismo, hacia el oeste. Arriba, en Ciudad Corona, te espera la Liga... y alguien que ya sabe que vas.' },
];
const GYM_BY = {}; GYMS.forEach(g => GYM_BY[g.id] = g);
// lo que falta para poder entrar (null = abierto): el orden de las medallas y un acontecimiento propio de cada pueblo
const GYM_GATES = {
  bicho: () => ST() < 10 ? 'Consigue tu primer eco en el laboratorio de Pueblo Brote.' : null,
  luz: () => !Docs.has('oracion_alba') ? 'Albina pide a los aspirantes que antes visiten el Santuario del Alba (al norte de Aldea Albor) y lean la oración del altar.' : null,
  sombra: () => !Quest.done('olvido') ? 'Ayuda a Noé a encontrar a su hermano Lior en el Soto Umbrío (norte de Aldea Velo).' : null,
  arena: () => !Quest.done('inscripciones') ? 'Encuentra a la líder Samira en las ruinas de Piedrahonda (sur de Aldea Cauce).' : null,
  viento: () => !Quest.done('naufragio') ? (ST() < 71 ? 'Céfira está reforzando la cala ante un temporal. Vuelve después de la crecida del puerto.' : 'Ayuda a Céfira con el naufragio de La Gaviota.') : null,
  acero: () => !Quest.done('caldera') ? 'Busca al líder Fermín en la Caldera Roja (este de Forja Brasa).' : null,
  hielo: () => !Game.flag('kai3') ? 'Vence a Ivo en la cima del Risco Alto.' : null,
  psiquico: () => ST() < 80 ? 'Vive la última campana en el santuario del faro.' : null,
};
function gymGate(g) {
  if (hasMedal(g.id)) return null;
  const i = GYMS.indexOf(g);
  if (i > 0 && !hasMedal(GYMS[i - 1].id)) return 'Consigue antes la ' + GYMS[i - 1].medal + ' (Gimnasio ' + EL_INFO[GYMS[i - 1].type].n + ', ' + GYMS[i - 1].where + ').';
  return GYM_GATES[g.id] ? GYM_GATES[g.id]() : null;
}
GYMS.forEach(g => { g.cond = () => !gymGate(g); Object.defineProperty(g, 'closed', { configurable: true, get: () => 'GIMNASIO ' + EL_INFO[g.type].n.toUpperCase() + ' · ' + g.title + '. ' + (gymGate(g) || '') }); });
// equipo del lider con sus objetos equipados (el primer objeto de la lista lo lleva el eco mas fuerte)
const gymTeam = g => { const t = team(g.team); (g.items || []).forEach((it, k) => { const e = t[t.length - 1 - k]; if (e) e.item = it; }); return t; };
// interior: entrada abajo, dos aprendices y el lider al fondo
function gymRows(g) {
  const T = ['XXXXXXXXXXXXX', 'X...........X', 'X.dd.....dd.X', 'X...........X', 'X..XXX.XXX..X', 'X...........X', 'X.d.......d.X', 'X...........X',
    'XXX.XXXXX.XXX', 'X...........X', 'X.d.......d.X', 'X...........X', 'X...........X', 'X..d.....d..X', 'X...........X', 'XXXXXXDXXXXXX'];
  return T.map(r => r.replace(/\./g, g.floor).replace(/d/g, g.deco));
}
const Gyms = {
  // pista del guia: que tipos le hacen mucho dano al del gimnasio
  tip(g) {
    const strong = Object.keys(EL_INFO).filter(t => t !== 'NORMAL' && MOVES && Object.values(MOVES).some(m => m.el === t) && typeMult(t, g.type) > 1).map(t => EL_INFO[t].n);
    return ['¡Bienvenido al Gimnasio ' + EL_INFO[g.type].n + '! ' + g.title + ' usa ecos de tipo ' + EL_INFO[g.type].n + '.',
      strong.length ? 'Te irán bien los ataques de tipo ' + strong.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.' : 'Ningún tipo le hace mucho daño. Suerte.',
      'Medallas: ' + medals().length + ' de 8.'];
  },
  async leader(g) {
    const nm = g.title.toUpperCase();
    if (hasMedal(g.id)) return G.say(nm, [g.after]);
    await G.say(nm, g.intro);
    const res = await World.battle({ kind: 'boss', enemy: { name: g.title, pal: PAL.aldeano, portrait: g.leader, team: gymTeam(g), diff: 2, intro: '¡' + g.title + ' te desafía!', defeat: g.defeat, money: g.money }, music: 'lider', bg: g.bg });
    if (!res.win) return;
    Game.save.medals = medals().concat([g.id]);
    sfx('caught'); Music.play('victory');
    await G.say(nm, ['Te has ganado esto.']);
    await G.say('', ['¡Has conseguido la ' + g.medal + '! (' + medals().length + ' de 8)']);
    if (g.reward) { Game.addItem(g.reward[0], g.reward[1]); sfx('coin'); await G.say(nm, ['Y llévate ' + g.reward[1] + 'x ' + ITEMS[g.reward[0]].n + '. Te hará falta.']); }
    // tras el ultimo gimnasio: tu legendario te espera en su tierra (se une o se captura antes de la Liga)
    if (g.id === 'psiquico' && typeof myF === 'function' && !Game.save.team.concat(Game.save.reserve || []).some(e => e.species === myF().legend)) {
      const sp = myF().legend, nm = SPECIES[sp].names[2];
      const donde = sp === 'leg_luz' ? 'la cornisa del Santuario del Alba, al norte de Aldea Albor' : 'el claro del Soto Umbrío, al norte de Aldea Velo';
      await G.say('LÍDER SIBILA', ['Una cosa más. Esta noche he visto algo... y no era un sueño.', nm + ' te espera en ' + donde + '.', 'Ve a buscarlo antes de la Liga. Ahora ya has recorrido el camino entero.']);
    }
    if (medals().length >= 8) await G.say('', ['¡Tienes las 8 medallas! El Camino del Laurel, al oeste de Concordia, ya está abierto para ti: lleva a Ciudad Corona y a la Liga de Equia.']);
    Game.write(true); Music.play(World.map.music);
  },
};
// mapas de los gimnasios y puertas de entrada
for (const g of GYMS) {
  const mid = 'gym_' + g.id;
  MAPS[mid] = {
    name: 'Gimnasio ' + EL_INFO[g.type].n, theme: g.theme, music: 'gimnasio', bg: g.bg, indoor: true,
    rows: gymRows(g),
    doors: [{ x: 6, y: 15, to: g.host, tx: g.door[0], ty: g.door[1] + 1, dir: 'down' }],
    npcs: [
      { id: 'lider', x: 6, y: 2, dir: 'down', img: g.leader, name: g.title.toUpperCase(), talk: async () => Gyms.leader(g) },
      { id: 'a2', x: 3, y: 6, dir: 'right', img: g.apr[1][0], name: g.apr[1][1].toUpperCase(), trainer: { flag: 'gym_' + g.id + '_a2', name: g.apr[1][1], sight: 4, money: Math.round(g.money / 4),
        team: () => team(g.apr[1][2]), intro: '¡Para llegar a ' + g.title + ' primero tienes que pasar por mí!', defeat: '¡Uf! Eres fuerte.', after: g.title + ' te espera al fondo. No te confíes.' } },
      { id: 'a1', x: 10, y: 12, dir: 'left', img: g.apr[0][0], name: g.apr[0][1].toUpperCase(), trainer: { flag: 'gym_' + g.id + '_a1', name: g.apr[0][1], sight: 5, money: Math.round(g.money / 4),
        team: () => team(g.apr[0][2]), intro: '¡Alto! Ningún aspirante pasa sin luchar.', defeat: 'Vale, vale... pasa.', after: 'Mira bien los tipos antes de luchar.' } },
      { id: 'guia', x: 8, y: 14, dir: 'left', img: 'tecnica', name: 'GUÍA DEL GIMNASIO', talk: async () => G.say('GUÍA DEL GIMNASIO', Gyms.tip(g)) },
    ],
  };
  // puerta en el mapa del pueblo
  const host = MAPS[g.host];
  host.doors = host.doors || [];
  let d = host.doors.find(o => o.x === g.door[0] && o.y === g.door[1]);
  if (!d) { d = { x: g.door[0], y: g.door[1] }; host.doors.push(d); }
  delete d.locked; delete d.run; delete d.shop;
  Object.assign(d, { to: mid, tx: 6, ty: 14, dir: 'up', cond: g.cond });
  Object.defineProperty(d, 'closed', { configurable: true, enumerable: true, get: () => g.closed || 'Está cerrado.' });
}
// la Liga (Ciudad Corona) solo se alcanza con las 8 medallas: el Camino del Laurel lo vigila Voltan (js/liga.js)// el objetivo del menu tambien habla de las medallas
(function () {
  const base = storyHint;
  window.STORY_HINT_BASE = base;
  storyHint = function () {
    const h = base();
    if (ST() < 10) return h;
    const next = GYMS.find(g => !hasMedal(g.id));
    return h + (next ? '  Medallas: ' + medals().length + '/8. Próximo gimnasio: ' + EL_INFO[next.type].n + ' (' + next.where + ').' : '  ¡Tienes las 8 medallas!');
  };
})();
// pantalla de medallas (menu de pausa)
function drawMedal(c, g, cx, cy, got) {
  const star = (r1, r2, n, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); c.fill(); };
  if (!got) { star(17, 13, 8, '#241e34'); star(14, 11, 8, '#352d4a'); Font.center(c, '?', cx, cy - 4, '#5a5070'); return; }
  const T = tones(g.col);
  star(18, 14, 8, '#5a4410'); star(17, 13, 8, '#d4af37'); star(14, 11, 8, T[1]); star(10, 8, 8, T[2]);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(cx - 7, cy - 9, 3, 2);
  c.drawImage(Icons.el(g.type), cx - 4, cy - 4);
}
class MedalScene {
  constructor() { this.t = 0; this.i = 0; }
  update(dt) {
    this.t += dt;
    if (Input.btn('b') || Input.btn('menu') || Input.btn('a') || Input.mouse.click) { sfx('ok'); Scenes.pop(); return; }
    if (Input.btn('left')) this.i = (this.i + 7) % 8; if (Input.btn('right')) this.i = (this.i + 1) % 8;
    if (Input.btn('up') || Input.btn('down')) this.i = (this.i + 4) % 8;
  }
  draw(c) {
    drawBgPattern(c);
    drawBox(c, 6, 6, W - 12, 26);
    Font.draw(c, 'MEDALLAS DE GIMNASIO', 16, 15, COL.hi, COL.shadow);
    Font.right(c, medals().length + ' / 8', W - 16, 15, COL.text, COL.shadow);
    drawBox(c, 6, 36, W - 12, 150);
    GYMS.forEach((g, k) => {
      const cx = 40 + (k % 4) * 112, cy = 70 + Math.floor(k / 4) * 70, got = hasMedal(g.id);
      if (k === this.i) { c.fillStyle = 'rgba(255,209,102,0.15)'; c.fillRect(cx - 32, cy - 26, 104, 62); }
      drawMedal(c, g, cx, cy, got);
      Font.draw(c, got ? g.medal.replace('Medalla ', '') : '???', cx + 24, cy - 10, got ? COL.hi : COL.dim, COL.shadow);
      Font.draw(c, EL_INFO[g.type].n, cx + 24, cy + 2, got ? EL_INFO[g.type].c : COL.dim);
      Font.draw(c, 'Nv ' + g.team[0][1] + '-' + g.team[g.team.length - 1][1], cx + 24, cy + 14, COL.dim);
    });
    const g = GYMS[this.i];
    drawBox(c, 6, 190, W - 12, 74);
    Font.draw(c, g.medal + ' · ' + g.title, 16, 199, COL.hi, COL.shadow);
    Font.draw(c, 'Dónde: ' + g.where, 16, 213, COL.text);
    Font.draw(c, hasMedal(g.id) ? '¡Conseguida!' : 'Ecos de tipo ' + EL_INFO[g.type].n + ' de nivel ' + g.team[0][1] + ' a ' + g.team[g.team.length - 1][1] + '.', 16, 227, hasMedal(g.id) ? COL.good : COL.dim);
    Font.draw(c, medals().length >= 8 ? 'Tienes las 8: la Liga de Equia te espera en Ciudad Corona.' : 'Con las 8 medallas se abre el Camino del Laurel, hacia la Liga.', 16, 243, COL.accent);
  }
}
