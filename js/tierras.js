'use strict';
// [niveles reescalados a la curva 2]
// =====================================================================
//  LAS CUATRO TIERRAS (zona opcional al este de la Ruta Musgo)
//  Cuatro biomas que dejo la guerra: el Prado del Alba (Luz), el Bosque Umbrio (Sombra),
//  las Dunas del Cauce Seco (Arena) y los Campos de Brasa (Fuego), unidos por un cruce con una fuente.
//  El suelo, la luz y los efectos los dibuja js/biomas.js; la colision y los objetos salen de js/tierras_data.js.
//  Los ecos salvajes y los entrenadores suben de nivel con la historia, asi que se puede visitar en cualquier momento.
// =====================================================================
const tierrasLv = () => Math.max(5, (typeof progLv === 'function' ? progLv() : 10) - 1);   // sigue tus medallas: se visita antes del homenaje
const TIERRAS_ENC = {
  L: [['candili', 3], ['vitralin', 2], ['lumi', 2], ['alborico', 2], ['vitrolin', 2], ['grillon', 1], ['perlafoca', 1], ['okapi', 3], ['garuda', 1], ['sifonoforo', 1]],
  S: [['hilvan', 3], ['tiznin', 2], ['sombrin', 2], ['ecolin', 2], ['murci', 2], ['tiznince', 1], ['brumhoc', 1], ['fosfin', 1], ['binturong', 3], ['potoo', 2], ['kelpie', 1]],
  A: [['granujo', 3], ['datilo', 2], ['dunario', 2], ['pedreguin', 2], ['brujulo', 2], ['lumbri', 2], ['briseta', 1], ['saiga', 3], ['esfinge', 1]],
  F: [['lembris', 3], ['chisquir', 2], ['picantejo', 3], ['chispico', 2], ['barrotin', 2], ['hormatiz', 1], ['chispo', 1], ['jirafa', 2], ['secretario', 2], ['quimera', 1]],
};
// casas de reposo: curan y guardan el punto de regreso
const tierrasRest = (who, lines, x, y) => async () => {
  await G.say(who, lines);
  Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: 'tierras', x, y: y + 1 }; Game.write(true);
  await G.say('', ['Tus ecos descansan junto al fuego. ¡Se han recuperado por completo!']);
};
// entrenador de las Cuatro Tierras (el nivel se calcula al empezar el combate)
const tierrasTrainer = (id, x, y, dir, pal, title, list, money, intro, defeat, after, sight = 3) => ({
  id, x, y, dir, pal, name: title.toUpperCase(),
  trainer: { flag: 't4_' + id, name: title, sight, money, intro, defeat, after,
    team: () => { const L = tierrasLv(); return team(list.map(([sp, d], i) => [sp, L + d])); } },
});
// filas con los carteles (casillas solidas)
const TIERRAS_SIGNS = [
  { x: 6, y: 25, text: 'LAS CUATRO TIERRAS. Oeste: Ruta Musgo. Al centro, la Fuente del Cruce cura a tus ecos.' },
  { x: 29, y: 22, text: 'FUENTE DEL CRUCE. "Aquí se encontraron, sin armas, gente de las cuatro tierras el día del armisticio."' },
  { x: 11, y: 11, text: 'ALDEA ALBOR. La luz no se apaga nunca del todo. Se ruega cerrar las cortinas al pasar.' },
  { x: 50, y: 11, text: 'ALDEA VELO. Aquí nadie pregunta de dónde vienes.' },
  { x: 17, y: 33, text: 'ALDEA CAUCE. Aquí había un río. Lo esperamos.' },
  { x: 46, y: 37, text: 'FORJA BRASA. Fundimos espadas viejas. Hacemos campanas y arados.' },
];
const tierrasRows = () => {
  const r = TIERRAS_DATA.rows.map(s => s.split(''));
  for (const s of TIERRAS_SIGNS) r[s.y][s.x] = 'S';
  return r.map(a => a.join(''));
};
const T_MON = TIERRAS_DATA.monument;
// aldeas de Las Cuatro Tierras: [x0, x1, y0, y1, musica]
const TIERRAS_ALDEAS = [[5, 18, 5, 20, 'albor', 'Aldea Albor'], [43, 62, 6, 22, 'velo', 'Aldea Velo'], [9, 28, 30, 44, 'cauce', 'Aldea Cauce'], [43, 61, 31, 44, 'forja', 'Forja Brasa']];
MAPS.tierras = {
  name: 'Las Cuatro Tierras', theme: 'verde', render: 'biomas', biomeData: TIERRAS_DATA,
  get bg() { const p = World.player; return p ? BIOMA_INFO[Biomas.bioAt(p.x, p.y)].bg : 'grass'; },
  get music() {
    const p = World.player;
    // cada aldea tiene su propia musica; fuera de ellas suena la de su tierra
    const a = p && TIERRAS_ALDEAS.find(a => p.x >= a[0] && p.x <= a[1] && p.y >= a[2] && p.y <= a[3]);
    if (a) return a[4];
    const b = p && TIERRAS_DATA.bio[p.y] ? TIERRAS_DATA.bio[p.y][p.x] : 'C'; return BIOMA_INFO[b].music;
  },
  rows: tierrasRows(),
  encounters: { rate: 0.12, list: TIERRAS_ENC.L.map(([s, w]) => [s, 5, 9, w]) },
  encFor(x, y) {
    const b = TIERRAS_DATA.bio[y][x], L = tierrasLv();
    return (TIERRAS_ENC[b] || TIERRAS_ENC.L).map(([s, w]) => [s, L, L + 4, w]);
  },
  warps: [{ x: 0, y: 23, to: 'ruta', tx: 30, ty: 8, dir: 'left' }, { x: 0, y: 24, to: 'ruta', tx: 30, ty: 9, dir: 'left' }],
  signs: TIERRAS_SIGNS,
  fountains: [0, 1, 2, 3, 4].flatMap(i => [0, 1, 2].map(j => ({ x: T_MON[0] + i, y: T_MON[1] - j }))),
  doors: [
    // Aldea Albor (Luz)
    { x: 8, y: 10, locked: 'Las cortinas están echadas. Dentro alguien duerme de día: es la única forma de dormir aquí.' },
    { x: 15, y: 8, run: tierrasRest('HERMANA CELIA', ['Bienvenido a la posada del Alba. Aquí la luz no deja dormir, pero los ecos descansan igual.', 'Siéntate. Te traigo agua del manantial.'], 15, 8) },
    { x: 9, y: 18, shop: 'tierras' },
    // Aldea Velo (Sombra)
    { x: 53, y: 9, shop: 'tierras' },
    { x: 59, y: 15, locked: 'Una nota en la puerta: "Vuelvo cuando me acuerde de quién era".' },
    { x: 46, y: 20, run: tierrasRest('ANCIANA RUTH', ['Pasa, pasa. En Velo nadie pregunta, pero todos invitan a sopa.', 'Tus ecos tiemblan. Es la niebla: aquí se queda el miedo de la guerra.'], 46, 20) },
    // Aldea Cauce (Arena)
    { x: 12, y: 39, run: tierrasRest('AGUADORA NEMA', ['El agua del oasis es lo único que nos queda del río.', 'Bebed despacio. Hay para todos si nadie la guarda solo para sí.'], 12, 39) },
    { x: 19, y: 42, locked: 'Una casa vacía. En la puerta hay una marca a la altura de un niño, y otra más alta, de años después.' },
    { x: 25, y: 38, shop: 'tierras' },
    // Forja Brasa (Fuego)
    { x: 52, y: 41, locked: 'Dentro suena un martillo. Alguien está convirtiendo una espada en una campana.' },
    { x: 58, y: 37, shop: 'tierras' },
    { x: 49, y: 34, run: tierrasRest('HERRERO OSMUND', ['Entra, que fuera quema. Aquí templamos el metal... y a los ecos cansados.', 'Mi padre forjó armas para los dos bandos. Yo le pregunté una vez para cuál trabajaba. Me dijo: "Para el que pague".'], 49, 34) },
  ],
  npcs: [
    // --- el cruce
    palNpc('oria', 28, 25, 'right', { hair: '#e6e6ee', shirt: '#4d9de0', pants: '#5a3a22', skin: '#d9a066' }, 'CARTÓGRAFA ORIA', async () => G.say('CARTÓGRAFA ORIA', [
      'Las Cuatro Tierras. Antes de la guerra esto era un valle cualquiera: prados, un río, un monte dormido.',
      'Once años de golpes de luz y sombra lo cambiaron. Al noroeste la luz de Aurevía nunca se fue. Al noreste se quedó la sombra de Umbroscén.',
      'Al suroeste el río se secó cuando lo desviaron para el dique. Y al sureste el volcán despertó con tanto temblor.',
      'Cada tierra tiene sus ecos: en la hierba alta de cada una salen los que viven allí, y se hacen más fuertes a medida que avanza tu viaje.',
      'La fuente del centro cura a tus ecos. Es lo único que hicieron juntos los cuatro pueblos.'])),
    // --- Prado del Alba (Luz)
    palNpc('albor1', 5, 12, 'down', PAL.residente, 'VECINO DE ALBOR', async () => G.say('VECINO DE ALBOR', ['Aquí no hay noche. Los niños no saben lo que es ver estrellas.', 'Mi madre dice que es un regalo de Aurevía. Yo creo que es una herida que no cierra.']), { wander: true }),
    tierrasTrainer('luz1', 21, 11, 'down', { hair: '#f0d57a', shirt: '#f4f1de', pants: '#ffd166', skin: '#f2c29b' }, 'Guardiana Irene', [['candili', 1], ['lumi', 2]], 400,
      'La luz de este prado lleva cien años encendida. Yo la guardo. ¿Tú qué guardas?', '...La luz que guía también ciega.', 'Si alguna vez se apaga, no sabré qué hacer. Por eso me da miedo que se apague.'),
    tierrasTrainer('luz2', 4, 16, 'right', PAL.explorador, 'Peregrino Tadeo', [['vitralin', 1], ['alborico', 1], ['candili', 2]], 450,
      'Vine siguiendo la senda dorada desde el puerto. Nadie me dijo que se acababa aquí.', 'Vaya... también se acaba mi racha.', 'Quizá el camino no era para llegar a ningún sitio. Quizá era para andarlo.'),
    { id: 't4_it1', x: 25, y: 4, kind: 'item', item: 'superpocion', n: 2, flag: 't4_it1' },
    // --- Bosque Umbrio (Sombra)
    palNpc('velo1', 55, 11, 'left', { hair: '#2b2d42', shirt: '#6d4fb0', pants: '#2b2d42', skin: '#e6c8b0' }, 'VECINA DE VELO', async () => G.say('VECINA DE VELO', ['Vine aquí para que nadie supiera quién fui en la guerra.', 'Lo malo de esconderse es que al final tampoco te encuentras tú.'])),
    tierrasTrainer('som1', 37, 15, 'left', { hair: '#2b2d42', shirt: '#4a3e62', pants: '#1b1424', skin: '#d8d0e0' }, 'Errante Selma', [['hilvan', 1], ['murci', 1], ['tiznin', 2]], 450,
      'En el Bosque Umbrío nadie te pregunta de dónde vienes. Así que no me lo preguntes tú.', 'Me has encontrado... y eso que me escondo bien.', 'Olvidar no es lo mismo que curarse. Lo estoy aprendiendo despacio.'),
    tierrasTrainer('som2', 56, 19, 'right', { hair: '#c264d9', shirt: '#2b2d42', pants: '#3a2a5a', skin: '#e6c8b0' }, 'Cazadora Nuria', [['ecolin', 1], ['tiznin', 1], ['sombrin', 2]], 480,
      'Las setas brillan donde cayó la sombra de Umbroscén. Mis ecos crecieron a su luz.', 'Tus ecos ven bien en la oscuridad.', 'La sombra no es mala. Es donde descansa lo que la luz cansa.'),
    { id: 't4_it2', x: 60, y: 8, kind: 'item', item: 'superesfera', n: 3, flag: 't4_it2' },
    // --- Dunas del Cauce Seco (Arena)
    palNpc('cauce1', 8, 41, 'up', { hair: '#2b1d14', shirt: '#2ec4b6', pants: '#c98b3c', skin: '#a86b3c' }, 'NIÑO DE CAUCE', async () => G.say('NIÑO DE CAUCE', ['Mi abuelo dice que aquí había peces. ¡Peces! ¿Te lo crees?', 'Cuando abran el dique, el río volverá. Eso dice. Lleva diciéndolo cuarenta años.'])),
    tierrasTrainer('are1', 23, 31, 'left', { hair: '#6b3e1f', shirt: '#e0b87a', pants: '#8d6e63', skin: '#a86b3c' }, 'Aguador Hamid', [['granujo', 1], ['dunario', 2]], 450,
      'Este desierto era un río. Lo desviaron para llenar el dique, en la guerra. Mi abuelo pescaba justo donde pisas.', '¡Seco como el cauce!', 'Algún día el agua volverá. O iremos nosotros a buscarla.'),
    tierrasTrainer('are2', 4, 40, 'up', { hair: '#f0d57a', shirt: '#c98b3c', pants: '#f4f1de', skin: '#d9a066' }, 'Nómada Zaida', [['datilo', 1], ['pedreguin', 1], ['granujo', 2]], 480,
      'La arena se lo lleva todo: huellas, nombres, rencores. Por eso me gusta.', 'Hasta la arena se queda quieta a veces.', 'Mis padres eran de bandos distintos. La arena no lo sabe. Por eso vivo aquí.'),
    { id: 't4_it3', x: 17, y: 45, kind: 'item', item: 'revivir', n: 1, flag: 't4_it3' },
    // --- Campos de Brasa (Fuego)
    palNpc('brasa1', 54, 44, 'left', PAL.tecnico, 'APRENDIZ DE LA FORJA', async () => G.say('APRENDIZ DE LA FORJA', ['El maestro dice que el metal recuerda para qué lo hicieron.', 'Por eso lo calentamos tanto: para que se le olvide.'])),
    tierrasTrainer('fue1', 33, 31, 'right', { hair: '#d94f3d', shirt: '#5a3a30', pants: '#2a1a18', skin: '#a86b3c' }, 'Herrera Valen', [['chisquir', 1], ['picantejo', 2]], 480,
      'En esta forja se hicieron espadas para los dos bandos. Hoy fundimos las que quedan.', '¡Me has templado bien!', 'Lo que se forjó para la guerra también puede servir para otra cosa. Las campanas del faro salieron de aquí.'),
    tierrasTrainer('fue2', 60, 32, 'left', { hair: '#2b1d14', shirt: '#e84a5f', pants: '#3a2a22', skin: '#d9a066' }, 'Vigía Ruy', [['lembris', 1], ['chispico', 1], ['picantejo', 2]], 500,
      'El volcán despertó con los temblores de la guerra. Desde entonces vigilo que la lava no llegue a la aldea.', 'Uf... me has dejado frío.', 'Nadie empezó esto queriendo quemar un valle. Pero se quemó.'),
    { id: 't4_it4', x: 61, y: 26, kind: 'item', item: 'tonico', n: 2, flag: 't4_it4' },
  ],
};
// la Ruta Musgo se abre al este: camino hacia las Cuatro Tierras
(function () {
  const r = MAPS.ruta.rows.map(s => s.split(''));
  for (const y of [8, 9]) for (let x = 28; x <= 31; x++) r[y][x] = '=';
  r[7][29] = 'S';
  MAPS.ruta.rows = r.map(a => a.join(''));
  MAPS.ruta.warps.push({ x: 31, y: 8, to: 'tierras', tx: 1, ty: 23, dir: 'right' }, { x: 31, y: 9, to: 'tierras', tx: 1, ty: 24, dir: 'right' });
  MAPS.ruta.signs.push({ x: 29, y: 7, text: 'ESTE: LAS CUATRO TIERRAS. Luz, Sombra, Arena y Fuego. Los ecos de allí se hacen fuertes a la par que tú.' });
})();
