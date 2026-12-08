'use strict';
// [niveles reescalados a la curva 2]
// =====================================================================
//  Mapas e historia de Equia
//  Guion: MODO HISTORIA EQUIA.pdf (capitulo 1) + EQUIA-Historia-con-captura-CORREGIDA.pdf (capitulos 2-8)
//  Version 3: prologo jugable, lideres desde el principio, tu eco en la historia, mas decisiones,
//  rescate jugable, el otro bando con caras distintas, tareas con ecos y puerto que cambia con la crecida.
// =====================================================================
const PAL = {
  alba: { hair: '#e6e6ee', shirt: '#f4f1de', pants: '#4d9de0', skin: '#f2c29b' },
  kai: { hair: '#d94f3d', shirt: '#2b2d42', pants: '#4a4a5a', skin: '#f2c29b' },
  hiedra: { hair: '#3bb273', shirt: '#9be564', pants: '#5a3a22', skin: '#f6d3b3' },
  ignar: { hair: '#ff8c42', shirt: '#e84a5f', pants: '#3a2a22', skin: '#a86b3c' },
  marea: { hair: '#4d9de0', shirt: '#2ec4b6', pants: '#f4f1de', skin: '#f2c29b' },
  voltan: { hair: '#ffd166', shirt: '#2b2d42', pants: '#ffd166', skin: '#d9a066' },
  aldeano: { hair: '#6b3e1f', shirt: '#3bb273', pants: '#5a3a22' },
  aldeana: { hair: '#c98b3c', shirt: '#f78fb3', pants: '#3a5bd9' },
  viejo: { hair: '#e6e6ee', shirt: '#8d6e63', pants: '#4a4a5a', skin: '#d9a066' },
  nino: { hair: '#2b1d14', shirt: '#ffd166', pants: '#3a5bd9' },
  nina: { hair: '#6b3e1f', shirt: '#e84a5f', pants: '#8d6e63', skin: '#f2c29b' },
  nina2: { hair: '#2b1d14', shirt: '#f4f1de', pants: '#4d9de0', skin: '#d9a066' },
  damian: { hair: '#2b1d14', shirt: '#5a6fb0', pants: '#3a2a22', skin: '#a86b3c' },
  explorador: { hair: '#6b3e1f', shirt: '#8d6e63', pants: '#3a5a2a' },
  flor: { hair: '#f78fb3', shirt: '#f4f1de', pants: '#c264d9' },
  pesca: { hair: '#f0d57a', shirt: '#4d9de0', pants: '#f4f1de' },
  alpinista: { hair: '#6b3e1f', shirt: '#e84a5f', pants: '#2f3a5c' },
  // personajes del guion (Cora y Lena tienen sprites propios en sprites/npc; los demas se dibujan con el generador)
  cora: { hair: '#e6e6ee', shirt: '#ffd166', pants: '#8d6e63', skin: '#f2c29b' },   // broche de la Luz
  lena: { hair: '#d8d0e0', shirt: '#7b4ee0', pants: '#4a4a5a', skin: '#e6c8b0' },   // broche de la Sombra
  guardia: { hair: '#2b1d14', shirt: '#3a5bd9', pants: '#2b2d42', skin: '#d9a066' },
  soldado: { hair: '#5a3a22', shirt: '#ffd166', pants: '#f4f1de', skin: '#f2c29b', shoes: '#8a6420' },
  barquero: { hair: '#6b3e1f', shirt: '#2ec4b6', pants: '#3a2a22', skin: '#a86b3c' },
  fantasma: { hair: '#c8d0e0', shirt: '#9aa6bc', pants: '#6e7a90', skin: '#d8dce8' },
  vecina: { hair: '#5a3a22', shirt: '#c98b3c', pants: '#4a4a5a', skin: '#d9a066' },
  residente: { hair: '#e6e6ee', shirt: '#9be564', pants: '#4a4a5a', skin: '#f6d3b3' },
  tecnico: { hair: '#2b1d14', shirt: '#ff8c42', pants: '#2f3a5c', skin: '#f2c29b' },
  presentadora: { hair: '#c264d9', shirt: '#ffd166', pants: '#2b2d42', skin: '#f2c29b' },
};
// equipo de entrenador: [[especie, nivel, etapa opcional], ...]
const team = list => list.map(([sp, lv, st]) => makeEco(sp, lv, RNG(hashStr(sp) + lv), st ? { stage: st } : {}));
function kaiStarter() {
  const mine = Game.save.team.find(e => e.uid === Game.save.starterUid) || Game.save.team[0];
  const opts = ['chispo', 'gotin', 'brotin', 'voltio', 'plumi', 'guijo', 'lumbri', 'anguilin'];
  const myEl = mine ? mine.el : 'FUEGO';
  // Ivo escoge el inicial que tiene ventaja sobre el tuyo
  if (mine && STARTER_SPECIES.includes(mine.species)) return STARTER_SPECIES.find(s => typeMult(SPECIES[s].el, myEl) > 1) || STARTER_SPECIES.find(s => s !== mine.species);
  return opts.find(s => typeMult(SPECIES[s].el, myEl) === 1 && typeMult(myEl, SPECIES[s].el) === 1) || 'chispo';
}
const myF = () => FACTIONS[Game.faction()];
// Ivo, tu companero y rival: lleva tu mismo broche, asi que viste el traje de TU bando (sprites/npc/ivo_luz o ivo_sombra)
// (los ids internos kai_* y las banderas kai1/kai2/kai3 se mantienen para no romper partidas guardadas)
const kaiImg = () => 'ivo_' + Game.faction().toLowerCase();
const rivalF = () => FACTIONS[otherFaction(Game.faction())];
const kaiFEco = i => myF().eco[i];   // Ivo usa ecos de vuestro bando
const CAST = () => myF().cast, RCAST = () => rivalF().cast;
const PROF = () => 'PROF. ' + npcUp(CAST().prof);
const RPROF = () => 'PROF. ' + npcUp(RCAST().prof);
const profLong = () => (CAST().prof === 'iria' ? 'la profesora ' : 'el profesor ') + npcName(CAST().prof);
// ---------------------------------------------------------------- estado de la historia
// Game.save.st: 0 laboratorio · 10 camino al puerto (semanas de entrenamiento) · 20-23 cap.2 · 30-32 cap.3
// 40-41 cap.4 · 50 cap.5 · 60 cap.6 · 70 cap.7 (rescate jugable) · 71 seis dias · 75 umbral · 80-85 cap.8 · 90 fin (Liga)
// Decisiones guardadas: censo, apoyo, regulador, eleccion (y desescombro: banderas rb_*)
const ST = () => (Game.save && Game.save.st) || 0;
const setST = n => { Game.save.st = n; };
const isLuz = () => Game.faction() === 'LUZ';
const RT = (luz, sombra) => isLuz() ? luz : sombra;           // texto segun tu ruta (Luz / Sombra)
const LEG = () => SPECIES[myF().legend].names[2], RLEG = () => SPECIES[rivalF().legend].names[2];
const LID = () => npcName(CAST().leader), RLID = () => npcName(RCAST().leader);
const LUP = () => npcUp(CAST().leader), RLUP = () => npcUp(RCAST().leader);
const ME = () => Game.save.name;
const capi = s => s.charAt(0).toUpperCase() + s.slice(1);
const nar = lines => G.say('', lines);
// tu eco inicial (el que eliges en el laboratorio)
const starterEco = () => Game.save.team.concat(Game.save.reserve || []).find(e => e.uid === Game.save.starterUid) || Game.save.team[0];
const ECO = () => { const e = starterEco(); return e ? ecoName(e) : 'tu eco'; };
function chapterOf(s = ST()) { return s < 10 ? 1 : s < 30 ? 2 : s < 40 ? 3 : s < 50 ? 4 : s < 60 ? 5 : s < 70 ? 6 : s < 80 ? 7 : 8; }
const CHAPTERS = {
  1: ['Introducción al nuevo mundo', 'INICIO · El laboratorio'],
  2: ['Los nombres de la piedra', 'NUDO · El primer viaje · SEMANAS DESPUÉS, DÍA 1'],
  3: ['Una puerta con dos placas', 'NUDO · Convivir con el otro bando · NOCHE DEL DÍA 1'],
  4: ['La prueba del faro', 'NUDO · Lo que se sabía · DÍA 2, MAÑANA'],
  5: ['La orden que firmas', 'NUDO · El despertar · DÍA 2, TARDE'],
  6: ['El minuto que salió bien', 'NUDO · El error de tu equipo · DÍA 2, ANOCHECER'],
  7: ['Lo que cuesta volver', 'DESENLACE · La reparación · NOCHE DEL DÍA 2 AL DÍA 3'],
  '7b': ['La última campana', 'DESENLACE · Combate final y vínculo · SEIS DÍAS DESPUÉS'],
  8: ['Después del agua', 'DESENLACE · Responsabilidad y cierre · UNA SEMANA DESPUÉS'],
  P: ['La última noche', 'PRÓLOGO · HACE CIEN AÑOS'],
};
// rotulo de capitulo a pantalla completa
class ChapterScene {
  constructor(n) { this.n = n; this.t = 0; }
  enter() { sfx('save'); }
  update(dt) { this.t += dt; if (this.t > 4.2 || (this.t > 0.8 && (Input.btn('a') || Input.mouse.click))) Scenes.pop(); }
  draw(c) {
    const [title, sub] = CHAPTERS[this.n];
    c.fillStyle = '#171f2b'; c.fillRect(0, 0, W, H);
    c.globalAlpha = clamp(Math.min(this.t / 0.6, (4.2 - this.t) / 0.5), 0, 1);
    Font.center(c, this.n === 'P' ? 'E Q U I A' : 'E Q U I A   ·   CAPÍTULO ' + String(this.n).replace('b', ''), W / 2, 92, '#ffcc80', COL.shadow);
    Font.center(c, title, W / 2, 112, '#ffffff', COL.shadow, 2);
    Font.center(c, sub, W / 2, 146, '#dedeed', COL.shadow);
    c.fillStyle = '#ffcc80'; c.fillRect(W / 2 - 60, 138, 120, 1);
    c.globalAlpha = 1;
  }
}
const chapterCard = n => Scenes.run(new ChapterScene(n));
// que hacer ahora (profesor, lider y menu de pausa)
function storyHint() {
  const s = ST();
  if (s < 10) return 'Habla con ' + profLong() + ' en el laboratorio.';
  if (s < 20) return (typeof nMed === 'function' && nMed() >= 4) ? 'Ha llegado el día del homenaje del armisticio. Ve a Puerto Ceniza (norte del Bosque Susurro), al monumento de la plaza.' : 'Faltan unas semanas para el homenaje del armisticio. Entrena por la región y consigue las medallas de Robledal, Albor, Velo y Cauce (Las Cuatro Tierras, al este de la Ruta Musgo). Con cuatro medallas llegará el día del homenaje en Puerto Ceniza.';
  if (s === 20) return 'Ve al Archivo común de Puerto Ceniza, al este de la plaza.';
  if (s === 21) return RT('Haz el censo de los almacenes en las Galerías del Dique (salida sureste del puerto).', 'Recorre las salidas "cerradas" de las Galerías del Dique (salida sureste del puerto).');
  if (s === 22) return 'Vuelve al Archivo común y cuenta lo que has encontrado.';
  if (s === 23) return 'Cruza el puente de servicio (el del este del río) para llevar la lista a la otra orilla.';
  if (s === 30) return 'Ve al comedor del puerto, en la otra orilla.';
  if (s === 31) return RT('Acompaña a Lena a buscar a las tres familias de la Cuenca Baja (al oeste de la otra orilla).', 'Ayuda a Cora a ensayar la salida en la casa de cuidados de la Cuenca Baja (al oeste de la otra orilla).');
  if (s === 32) return 'Vuelve al comedor del puerto.';
  if (s < 50) return 'Ve al Archivo común.';
  if (s < 70) return 'Ve al faro viejo: sal del puerto por el camino del este, hacia el cabo.';
  if (s === 70) return RT('Guía a los vecinos de la mano. Sigue la pared en la niebla: la salida lateral está a la izquierda. No olvides a ' + ECO() + '.', 'Sigue la cuerda de Cora. Los vados que aparecen y desaparecen no llevan a ninguna parte. No olvides a ' + ECO() + '.');
  if (s < 75) return 'El cordón del santuario se levanta en seis días. Ayuda a desescombrar el puerto, consigue las medallas de Cala Brisa, Forja Brasa y Villa Escarcha, y habla con Ivo en el patio del faro cuando tengas siete.';
  if (s < 80) return 'Vuelve al santuario del faro.';
  if (s < 90) return 'Ve al comedor del puerto.';
  if (typeof Game !== 'undefined' && Game.flag('liga_ivo')) return 'Eres campeón de Equia. Puedes retar otra vez a los altos mandos en Ciudad Corona, y el legendario del otro bando espera en su tierra.';
  return 'La Liga de Equia está en Ciudad Corona, en la meseta del centro. Se llega por el Camino del Laurel, que sale de Concordia hacia el oeste: solo se pasa con las 8 medallas.';
}
// NPC del reparto con sprite propio
const castNpc = (id, x, y, dir, who, talk, extra = {}) => {
  const W = () => typeof who === 'function' ? who() : who;
  const o = { id, x, y, dir, get img() { return W(); }, get name() { return npcUp(W()); }, talk };
  return Object.defineProperties(o, Object.getOwnPropertyDescriptors(extra)); // conserva los getters
};
// ---------------------------------------------------------------- el otro bando: cada uno con su motivo
// (la variante depende de tu bando: si eres Luz, te enfrentas a gente de la Sombra, y al reves)
const RIVAL_LINES = {
  rf1: { intro: () => RT('Mi abuelo pasó veinte años siguiendo la senda que otros le marcaban. No quiero eso para mis hijos.', 'A mi abuela la salvó una ruta de la Luz. Sin esa senda yo no estaría aquí.'),
    after: () => RT('Si despertáis a Aurevía, ¿quién decide qué camino es el bueno?', 'Si despertáis a Umbroscén, ¿quién guiará a quien no sabe por dónde ir?') },
  g1: { intro: () => RT('Me llamo como mi tía abuela. Murió en una ruta "segura" de la Luz.', 'Mi padre se perdió en una crecida eligiendo su propio camino.'),
    after: () => RT('No te odio. Odio que alguien elija por mí.', 'No te odio. Me da miedo que la gente se pierda.') },
  rf2: { intro: () => 'Mis ecos no son soldados. Pero hoy me toca defender una idea.', after: () => 'Cuando acabe todo esto, me gustaría venir a este bosque sin broche.' },
  g3: { intro: () => RT('Los mapas oficiales los dibujó la Luz. Por eso faltan salidas. Demuéstrame que no eres como ellos.', 'Hacemos el censo para que nadie se quede fuera. ¡Y tú vienes a deshacerlo!'),
    after: () => RT('Al fondo hay familias que ningún censo cuenta. Míralo con tus ojos.', 'Al fondo hay familias que no salen en nuestro censo. Eso... no lo sabía.') },
  rf4: { intro: () => RT('Es de noche y el agua sube. Si vienes a imponernos una ruta, primero pasa por mí.', 'Es de noche y el agua sube. Si vienes a abrir mil caminos, primero pasa por mí.'),
    after: () => 'Perdona. Esta noche todos estamos asustados. Ayuda a quien puedas.' },
  fa2: { intro: () => 'Me ordenaron vigilar la puerta. No me ordenaron odiarte. Pero no pasarás sin luchar.', after: () => 'Ojalá tengáis razón. De verdad.' },
  fa3: { intro: () => 'He leído los cuadernos. Una sola señal ya ganó una guerra... y perdió a medio puerto.', after: () => 'Si lo despertáis, dejadlo en el patio. Prométemelo.' },
  fa4: { intro: () => 'Mi capitán me pidió que no te hiciera daño. Solo que te retrasara.', after: () => 'Ve. Pero acuérdate de lo que dicen los cuadernos.' },
  g4: { intro: () => 'Estos seis días he cargado sacos con gente de tu bando. Ahora quiero un combate de verdad. Sin rencor.', after: () => 'Bien luchado. Mañana seguimos con los sacos.' },
  rf5: { intro: () => 'Entreno para que, la próxima vez, nadie tenga que despertar a nadie.', after: () => 'Cuídate en la audiencia.' },
};
// entrenador del bando contrario
// rank: 'Recluta' -> explorador/a, 'Agente' -> tecnica/ingeniero, 'Teniente' -> capitan/a del equipo rival
function rivalTrainer(id, x, y, dir, flag, lv, extra, rank = 'Recluta', money = 300) {
  const role = { Recluta: 'explorer', Agente: 'tech', Teniente: 'captain' }[rank] || 'explorer';
  const who = () => RCAST()[role], L = RIVAL_LINES[id] || {};
  return {
    id, x, y, dir, get pal() { return rivalF().pal; }, get img() { return who(); }, get name() { return npcUp(who()); },
    trainer: {
      flag, money, get name() { return NPC_INFO[who()].r + ' ' + npcName(who()); },
      team: () => team([[rivalF().eco[role === 'captain' ? 1 : 0], lv], [extra, lv + 1]]),
      get intro() { return 'Soy ' + npcName(who()) + ', ' + NPC_INFO[who()].r.toLowerCase() + ' ' + rivalF().dela + '. ' + (L.intro ? L.intro() : '¡No vamos a dejar que despertéis a ' + LEG() + '!'); },
      get defeat() { return isLuz() ? 'Tu luz brilla más de lo que pensaba...' : 'Tu sombra es más profunda de lo que pensaba...'; },
      get after() { return L.after ? L.after() : RT('Si despertáis a Aurevía, nadie podrá salirse de su senda.', 'Si despertáis a Umbroscén, nadie encontrará a nadie.'); },
    },
  };
}
// aliado de tu bando (role: 'explorer' | 'captain' ...)
function allyNpc(id, x, y, dir, lines, role = 'explorer') {
  return castNpc(id, x, y, dir, () => CAST()[role], async n => G.say(n.def.name, typeof lines === 'function' ? lines() : lines), { get pal() { return myF().pal; } });
}
// gente del otro bando que ayuda en la evacuacion (no combaten)
function rivalHelper(id, x, y, dir, role, lines, cond) {
  return castNpc(id, x, y, dir, () => RCAST()[role], async n => G.say(n.def.name, typeof lines === 'function' ? lines() : lines), { cond, get pal() { return rivalF().pal; } });
}
// NPC dibujado con el generador (sin ilustracion)
const palNpc = (id, x, y, dir, pal, name, talk, extra = {}) => Object.defineProperties({ id, x, y, dir, pal, name, talk }, Object.getOwnPropertyDescriptors(extra));
// legendario visible en el santuario (sp = especie)
const legendNpc = (id, x, y, sp, cond) => ({ id, x, y, kind: 'legend', sp, cond });
// escombros que tus ecos pueden apartar (recompensa y cuenta para el acta)
const rubble = (id, x, y, reward, cond) => ({ id, x, y, kind: 'rubble', reward, cond: () => !Game.flag('rb_' + id) && (!cond || cond()) });

const MAPS = {};
// ---------------------------------------------------------------- PROLOGO (hace cien anos): la ultima noche de la guerra
// Se juega antes de crear la partida. Alma (bisabuela de Cora y Lena, abuela de Reme) huye con sus hijas Mila y Nora.
const proGirls = () => World.followers.filter(f => f.name === 'MILA' || f.name === 'NORA').length;
const proObj = (id, x, y, icon, talk) => ({ id, x, y, kind: 'obj', icon, talk, cond: () => !Game.flag(id) });
MAPS.pro_casa = {
  name: 'Casa de Alma, hace cien años', theme: 'lab', music: 'prologo', bg: 'grass', indoor: true, noMenu: true,
  rows: [
    'YYYYYYYYYYYY',
    'YKKYYKYYYKKY',
    'YllllllllllY',
    'YltlllllltlY',
    'YllllllllllY',
    'YllllllllllY',
    'YllllllllllY',
    'YllllllllllY',
    'YYYYYDYYYYYY',
  ],
  doors: [{ x: 5, y: 8, to: 'prologo', tx: 6, ty: 15, dir: 'down', cond: () => Game.flag('pro_damian') && Game.flag('pro_llave') && proGirls() === 2,
    get closed() { return !Game.flag('pro_damian') ? 'Primero habla con Damián.' : !Game.flag('pro_llave') ? 'No te vas sin la llave de casa. Está en la pared de la izquierda.' : 'No te vas sin las niñas. Dales la mano.'; } }],
  npcs: [
    palNpc('damian', 6, 4, 'down', PAL.damian, 'DAMIÁN', async () => Story.proDamian(), { cond: () => !Game.flag('pro_damian') }),
    proObj('pro_llave', 2, 2, 'llave', async () => Story.proLlave()),
    proObj('pro_bolsa', 9, 2, 'bolsa', async () => Story.proBolsa()),
    palNpc('mila', 3, 6, 'right', PAL.nina, 'MILA', async () => Story.proHija('MILA', PAL.nina), { cond: () => !World.followers.some(f => f.name === 'MILA') }),
    palNpc('nora', 8, 6, 'left', PAL.nina2, 'NORA', async () => Story.proHija('NORA', PAL.nina2), { cond: () => !World.followers.some(f => f.name === 'NORA') && !Game.flag('pro_nora_huye') }),
  ],
};
MAPS.prologo = {
  name: 'La orilla, hace cien años', theme: 'noche', music: 'prologo', bg: 'grass', noMenu: true,
  rows: [
    '##############################',
    '#.aa...................&&&...#',
    '#.AA........#........r.^^^...#',
    '#.AA...RRRRR.....RRRRR..^..#.#',
    '#.AA...RRRRR.....RRRRR..^....#',
    '#....#.HwDwH.....HwDwH..^....#',
    '#........_..............^....#',
    '#.#......_....^^^^^^^^^^^....#',
    '#........_....^.............##',
    '#..___________^.#.....#......#',
    '#...f.......#.^..............#',
    '#........r....^____________..#',
    '#...RRRRR.RRR.^....RRRR..._..#',
    '#...RRRRR.RRR.^....RRRR..._..#',
    '#...HwDwH.HDH.^....HDHH..._#.#',
    '#.#...^^^^^^^^^...r.....f._..#',
    '#.......f......#.........._..#',
    '#ssssssssssssssssssssssssssss#',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~',
    '##############################',
  ],
  doors: [{ x: 6, y: 14, locked: 'Has cerrado la puerta con llave. La llave va en tu bolsillo.' }, { x: 11, y: 14, locked: 'La casa de los vecinos. Se fueron en el primer carro.' }, { x: 9, y: 5, locked: 'Nadie responde.' }, { x: 19, y: 5, locked: 'Una casa vacía. Han dejado la puerta mal cerrada.' }, { x: 20, y: 14, locked: 'Dentro se oye llorar a alguien.' }],
  dyn: [{ x: 24, y: 3, tile: 'x', cond: () => Game.flag('pro_cerrado') }, { x: 24, y: 4, tile: 'x', cond: () => Game.flag('pro_cerrado') }],
  triggers: [
    // franja que cruza todo el pueblo: Nora se suelta pase por donde pase la jugadora
    { x: 1, y: 10, w: 28, h: 2, cond: () => !Game.flag('pro_nora_huye'), run: () => Story.proNoraHuye() },
    { x: 24, y: 5, w: 1, h: 1, cond: () => !Game.flag('pro_ficha'), run: () => Story.proControl() },
    { x: 23, y: 2, w: 3, h: 1, cond: () => Game.flag('pro_ficha') && !Game.flag('pro_cerrado'), run: () => Story.prologoCarro() },
  ],
  npcs: [
    palNpc('sold1', 15, 14, 'left', PAL.soldado, 'SOLDADO', async () => G.say('SOLDADO', ['Seguid la línea dorada hasta el control. Es la ruta segura: Aurevía la calcula para que muera la menor gente posible.', '¿Las callejas apagadas? Si la senda no las enseña, por algo será. No os salgáis.'])),
    palNpc('sold2', 25, 5, 'left', PAL.soldado, 'SOLDADO', async () => Story.proControl()),
    palNpc('anciano', 3, 9, 'right', PAL.viejo, 'ANCIANO', async () => G.say('ANCIANO', ['Los de la Luz despertaron a Aurevía. Los de la Sombra, a Umbroscén. Los dos, a través del mismo faro.', 'Aurevía enseña un solo camino: el que menos vidas cuesta. Umbroscén enseña todos los que se dejan atrás.', 'Llevan once años imponiéndose el uno al otro. Con tanta luz dorada, ya ni veo la calle por la que vine.', 'Me quedo aquí. Que la senda me olvide.'])),
    palNpc('vecina_s', 20, 10, 'down', PAL.vecina, 'VECINA', async () => G.say('VECINA', ['Yo no sigo esa senda. Umbroscén me enseña otro vado río abajo: por ahí se fue mi marido.', '¿El tuyo también? Entonces quizá se encuentren.', 'Si la Luz cierra el paso esta noche, no volveremos a ver la otra orilla en años.'])),
    { id: 'pro_eco', x: 26, y: 13, dir: 'up', kind: 'eco', eco: () => Story._ecolin || (Story._ecolin = makeEco('ecolin', 4, RNG(7))), cond: () => Game.flag('pro_nora_huye') && !Game.flag('pro_eco'), talk: async () => Story.proEco() },
    palNpc('nora_r', 26, 16, 'up', PAL.nina2, 'NORA', async () => Story.proNora(), { cond: () => Game.flag('pro_nora_huye') && !World.followers.some(f => f.name === 'NORA') }),
  ],
  onEnter: async () => { if (!Game.flag('pro_fuera')) await Story.proFuera(); },
};
// ---------------------------------------------------------------- PUEBLO BROTE
MAPS.pueblo = {
  name: 'Pueblo Brote', theme: 'verde', music: 'town', bg: 'grass', town: true,
  rows: [
    '###############==###############',
    '#..f...........==...........f..#',
    '#..RRRRRRRRR...==....RRRRRR....#',
    '#..RRRRRRRRR...==....RRRRRR....#',
    '#..HwwHDHwwH...==....HwHDwH....#',
    '#......=.......==.......=......#',
    '#..==========================..#',
    '#...........S.==...............#',
    '#..f..........==...........f...#',
    '#...........========...........#',
    '#...........===F====...........#',
    '#...........========...........#',
    '#..............=...............#',
    '#...RRRRR......=......RRRRR....#',
    '#...RRRRR......=......RRRRR....#',
    '#...HwDwH......=......HwDwH....#',
    '#.....=........=........=......#',
    '#.....===================......#',
    '#..f.....................f.....#',
    '################################',
  ],
  doors: [
    { x: 7, y: 4, to: 'lab', tx: 7, ty: 7, dir: 'up' },
    { x: 24, y: 4, shop: 'pueblo' },
    { x: 6, y: 15, locked: 'Es la casa de Ivo. Está cerrada.' },
    { x: 24, y: 15, locked: 'Una casa tranquila. Nadie responde.' },
  ],
  warps: [{ x: 15, y: 0, to: 'ruta', tx: 15, ty: 35, dir: 'up' }, { x: 16, y: 0, to: 'ruta', tx: 16, ty: 35, dir: 'up' }],
  signs: [{ x: 12, y: 7, text: 'PUEBLO BROTE. Norte: Ruta Musgo, Aldea Robledal, Bosque Susurro y Puerto Ceniza.' }],
  fountains: [{ x: 15, y: 10 }],
  npcs: [
    { id: 'kai_p', x: 15, y: 2, dir: 'down', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 10 && ST() < 20 && !Game.flag('kai_left'), talk: async () => {
      await G.say('IVO', ['Hasta el homenaje quedan unas semanas. Yo me voy a entrenar al Bosque Susurro.', '¡Cuando nos veamos en el puerto, te habré pasado!']);
      Game.setFlag('kai_left');
    } },
    { id: 'v1', x: 9, y: 8, dir: 'down', img: 'lola', wander: true, name: 'LOLA', talk: async () => G.say('LOLA', ['¿Sabías que cada eco evoluciona a su propio nivel? Unos antes, otros mucho más tarde.', 'Al evolucionar ganan mucha fuerza... ¡y más puntos de forja!']) },
    { id: 'v2', x: 20, y: 12, dir: 'left', img: 'tomas', name: 'TOMÁS', talk: async () => G.say('TOMÁS', ST() >= 80 ? ['Fui farero en Puerto Ceniza muchos años.', 'Me han contado que los dos legendarios han vuelto a dormirse bajo el faro. Esta vez, sin una guerra. Ya puedo morirme tranquilo... pero no tengo prisa.', 'Bebe de la fuente si tu equipo está cansado.']
      : ST() >= 60 ? ['Fui farero en Puerto Ceniza muchos años y nunca oí nada bajo el faro.', 'Dicen que ahora uno de los legendarios está despierto. En el puerto se ven destellos sobre el faro por la noche.', 'Bebe de la fuente si tu equipo está cansado.']
      : ['Fui farero en Puerto Ceniza muchos años. Hoy el faro viejo solo guía barcos.', 'Dicen que debajo duermen los dos legendarios desde el armisticio. Y los ecos lo notan: cerca del faro, se ponen nerviosos.', 'Bebe de la fuente si tu equipo está cansado.']) },
    { id: 'v3', x: 26, y: 8, dir: 'down', img: 'nico', wander: true, name: 'NICO', talk: async () => G.say('NICO', ['¡En la hierba alta salen ecos salvajes!', 'Debilítalos primero y luego lánzales una Esfera Eco desde la MOCHILA.']) },
    allyNpc('ally_p', 20, 9, 'down', () => ['¡Bienvenido ' + myF().ala + '!', ST() < 20 ? LID() + ' te espera en Puerto Ceniza para el homenaje.' : ST() < 71 ? 'Nos llegan noticias del puerto: el dique y la evacuación. ' + LID() + ' está allí, ayudando.' : ST() < 90 ? 'Dicen que el agua llegó a la plaza del puerto. Por suerte, estáis todos bien.' : LID() + ' ha vuelto a pasar por aquí. Dice que, después de la audiencia, las dos orillas hablan más que nunca.', RT('Los de la Sombra no quieren que despertemos a Aurevía. Pero no son malos: tienen miedo a otra cosa.', 'Los de la Luz no quieren que despertemos a Umbroscén. Pero no son malos: tienen miedo a otra cosa.')]),
    { id: 'v4', x: 4, y: 11, dir: 'right', img: 'leo', name: 'LEO', talk: async () => G.say('LEO', ['Cada poder tiene sus PP: los usos que le quedan. Los más fuertes tienen muy pocos.', 'Cada eco lleva como mucho 4 poderes. Los PP se recuperan al curarte en una fuente o con un Tónico.', 'Si se queda sin PP en todos, atacará con un simple GOLPE.']) },
  ],
  onEnter: async () => {},
};

// ---------------------------------------------------------------- LABORATORIO
MAPS.lab = {
  get name() { return 'Laboratorio de ' + npcName(CAST().prof); }, theme: 'lab', music: 'town', bg: 'grass', town: true, indoor: true,
  rows: [
    'YYYYYYYYYYYYYY',
    'YKKYYYMMYYYKKY',
    'YllllllllllllY',
    'YlltllllllltlY',
    'YllllllllllllY',
    'YllllllllllllY',
    'YltllllllllllY',
    'YllllllllllllY',
    'YYYYYYYDYYYYYY',
  ],
  doors: [{ x: 7, y: 8, to: 'pueblo', tx: 7, ty: 5, dir: 'down' }],
  npcs: [
    { id: 'alba', x: 7, y: 2, dir: 'down', pal: PAL.alba, get img() { return CAST().prof; }, get name() { return PROF(); }, cond: () => ST() < 20, talk: async () => {
      if (!Game.flag('intro_done')) return;
      const r = await G.ask(PROF(), ['¿Necesitas algo? Puedo curar a tus ecos o abrir la Reserva.'], ['Curar equipo', 'Reserva de ecos', 'Consejo', 'Nada']);
      if (r === 0) { Game.healAll(); sfx('heal'); await G.say(PROF(), ['¡Listo! Tus ecos están como nuevos.']); }
      if (r === 1) await Scenes.run(new ReserveScene());
      if (r === 2) await G.say(PROF(), [storyHint(), 'Recuerda: puedes cambiar los poderes de tus ecos en la FORJA del menú (tecla X / Esc).']);
    } },
    { id: 'kai_lab', x: 5, y: 4, dir: 'right', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => !Game.flag('kai1') },
    castNpc('lider_lab', 10, 6, 'left', () => CAST().leader, async () => G.say(LUP(), [storyHint()]), { cond: () => !Game.flag('intro_done') && Game.flag('lider_lab'), get pal() { return myF().leaderPal; } }),
    { id: 'ayud', x: 11, y: 5, dir: 'left', get img() { return CAST().helper; }, get name() { return npcUp(CAST().helper); }, cond: () => Game.flag('intro_done'), talk: async n => {
      const r = await G.ask(n.def.name, [ST() >= 20 ? capi(profLong()) + ' está trabajando en Puerto Ceniza. ¿Te curo el equipo?' : '¿Te curo el equipo?'], ['Sí, por favor', 'No, gracias']);
      if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: 'lab', x: 7, y: 4 }; await G.say(n.def.name, ['¡Listo!', 'En la FORJA del menú puedes elegir los poderes de tus ecos. Los de nivel 3 se desbloquean al evolucionar.']); }
    } },
  ],
  onEnter: async () => { if (!Game.flag('intro_done')) await Story.cap1(); },
};

// ---------------------------------------------------------------- RUTA MUSGO
MAPS.ruta = {
  name: 'Ruta Musgo', theme: 'verde', music: 'route', bg: 'grass',
  rows: [
    '###############==###############',
    '#.....,,,,,,...==....,,,,,,,...#',
    '#....,,,,,,,...==...,,,,,,,,...#',
    '#....,,,,,,....==....,,,,,,....#',
    '#..............==..............#',
    '#.f..####......==......####..f.#',
    '#....####......==......####....#',
    '#..............===========.....#',
    '#.........................==...#',
    '#...,,,,,,,,..............==...#',
    '#...,,,,,,,,......~~~~~...==...#',
    '#...,,,,,,,,.....~~~~~~~..==...#',
    '#...,,,,,,,,.....~~~~~~~..==...#',
    '#................~~~~~~~..==...#',
    '#..f.............~~~~~...==....#',
    '#.........................==...#',
    '#....######...............==...#',
    '#....######..,,,,,,,,,,,,,==...#',
    '#..........,,,,,,,,,,,,,,,==...#',
    '#..........,,,,,,,,,,,,,,,==...#',
    '#.........................==...#',
    '#..=========================...#',
    '#..==..........................#',
    '#..==...,,,,,,,,,..............#',
    '#..==...,,,,,,,,,......####....#',
    '#..==...,,,,,,,,,......####....#',
    '#..==..........................#',
    '#..==============..............#',
    '#..............==..............#',
    '#.f............==.....,,,,,,,..#',
    '#..............==.....,,,,,,,..#',
    '#....,,,,,,....==.....,,,,,,,..#',
    '#....,,,,,,....==..............#',
    '#..............==..............#',
    '#............S.==..............#',
    '#.f............==...........f..#',
    '###############==###############',
  ],
  warps: [
    { x: 15, y: 36, to: 'pueblo', tx: 15, ty: 1, dir: 'down' }, { x: 16, y: 36, to: 'pueblo', tx: 16, ty: 1, dir: 'down' },
    { x: 15, y: 0, to: 'bosque', tx: 17, ty: 28, dir: 'up' }, { x: 16, y: 0, to: 'bosque', tx: 17, ty: 28, dir: 'up' },
  ],
  signs: [{ x: 13, y: 34, text: 'RUTA MUSGO. Norte: Bosque Susurro y Puerto Ceniza. ¡Cuidado con la hierba alta!' }],
  encounters: { rate: 0.12, list: [['brotin', 2, 6, 3], ['plumi', 2, 6, 3], ['musguin', 3, 6, 3], ['miguelo', 2, 6, 3], ['bellotin', 3, 6, 2], ['brisin', 3, 6, 2], ['voltio', 4, 7, 1], ['lumi', 4, 7, 1], ['vilanejo', 2, 6, 2], ['grillon', 3, 6, 2], ['alborico', 3, 7, 1], ['briseta', 2, 6, 2], ['lanubin', 3, 6, 2], ['picantejo', 3, 7, 2], ['candili', 4, 7, 1], ['kakapo', 3, 7, 2]] },
  npcs: [
    { id: 'teo', x: 9, y: 22, dir: 'left', pal: PAL.explorador, name: 'EXPLORADOR HUGO', trainer: { flag: 'r_t1', name: 'Explorador Hugo', team: () => team([['plumi', 4], ['brotin', 5]]), money: 120,
      intro: '¡Eh! ¡Tú! Llevo toda la mañana buscando rivales.', defeat: '¡Uf! Tu eco es increíble.', after: 'Los ecos de tipo Viento son rapidísimos. Cuidado con ellos.' } },
    { id: 'flor', x: 24, y: 15, dir: 'right', pal: PAL.flor, name: 'FLORISTA ROSA', trainer: { flag: 'r_t2', name: 'Florista Rosa', team: () => team([['musguin', 5], ['lumi', 6]]), money: 150,
      get intro() { return ST() < 20 ? 'Llevaré flores al monumento del puerto el día del homenaje. ¿Un combate antes?' : 'Llevé flores al monumento el día del homenaje. Ahora las cultivo para el puerto. ¿Un combate?'; }, defeat: 'Mis flores se han marchitado...', after: 'El Fuego quema la Planta, pero la Planta ahoga al Agua y rompe la Tierra.' } },
    rivalTrainer('rf1', 13, 4, 'right', 'rf1', 6, 'brisin', 'Recluta', 180),
    { id: 'it_r1', x: 5, y: 1, kind: 'item', item: 'pocion', n: 2, flag: 'it_r1' },
    { id: 'it_r2', x: 28, y: 29, kind: 'item', item: 'esfera', n: 3, flag: 'it_r2' },
    { id: 'rv1', x: 18, y: 27, dir: 'down', img: 'biel', name: 'BIEL', talk: async () => G.say('BIEL', ST() < 20 ? ['Este año se cumplen cien años del armisticio.', 'Dicen que dentro de unas semanas, en Puerto Ceniza, van a leer juntos los nombres de los muertos de los dos bandos. Ya era hora.']
      : ST() < 71 ? ['¿Estuviste en el homenaje? Dicen que leyeron juntos los nombres... y que justo después cedió el Puente Bajo.', 'Ahora en el puerto solo se habla del dique.']
      : ['Me han contado lo de la crecida del puerto. Aquí, en la ruta, solo llegó la lluvia.', 'Cien años esperando para leer juntos los nombres... y lo que de verdad nos juntó fue el agua.']) },
  ],
};

// ---------------------------------------------------------------- BOSQUE SUSURRO
MAPS.bosque = {
  name: 'Bosque Susurro', theme: 'bosque', music: 'forest', bg: 'forest',
  rows: [
    'TTTTTTTTTTTTTTTTT=TTTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTT=TTTTTTTTTTTTTTTT',
    'TTTTTTTTTT.......=......TTTTTTTTTT',
    'TTTTTTTTT...f..........f..TTTTTTTT',
    'TTTTTTTT..f..............fTTTTTTTT',
    'TTTTTTTT.....................TTTTT',
    'TTTTTTTTT.f..............f..TTTTTT',
    'TTTTTTTTTTT......==......TTTTTTTTT',
    'TTTTTTTTTTTTT....==....TTTTTTTTTTT',
    'TTTTTTTTTTTTTT...==...TTTTTTTTTTTT',
    'TT,,,,,,TTTTTT...==...TTTT,,,,,,TT',
    'TT,,,,,,,,.......==.....,,,,,,,,TT',
    'TT,,,,,,,,.......==.....,,,,,,,,TT',
    'TT,,,,,,,,TTTTTT.==.TTTT,,,,,,,,TT',
    'TTTTTTTTTTTTTTTT.==.TTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTT.==.TTTTTTTTTTTTTT',
    'TTTTT,,,,,,,,,,,,==,,,,,,,,,,TTTTT',
    'TTTT,,,,,,,,,,,,,==,,,,,,,,,,,TTTT',
    'TTTT,,,,,TTTTT,,,==,,,TTTTT,,,TTTT',
    'TTTT,,,,,TTTTT...==...TTTTT,,,TTTT',
    'TTTT.....TTTTT...==...TTTTT...TTTT',
    'TTTT.............==...........TTTT',
    'TTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTT',
    'TTTTTTTTTTTTT,,,,==,,,,TTTTTTTTTTT',
    'TTTTTTTTTT,,,,,,,==,,,,,,,TTTTTTTT',
    'TTTTTTTTTT,,,,,,,==,,,,,,,TTTTTTTT',
    'TTTTTTTTTTTTT....==....TTTTTTTTTTT',
    'TTTTTTTTTTTTTTTT.==.TTTTTTTTTTTTTT',
    'TTTTTTTTTTTTTTTTT==TTTTTTTTTTTTTTT',
  ],
  warps: [
    { x: 17, y: 29, to: 'ruta', tx: 15, ty: 1, dir: 'down' }, { x: 18, y: 29, to: 'ruta', tx: 16, ty: 1, dir: 'down' },
    { x: 17, y: 0, to: 'villa', tx: 20, ty: 32, dir: 'up' },
  ],
  encounters: { rate: 0.13, list: [['brotin', 5, 15, 3], ['musguin', 5, 15, 3], ['murci', 6, 15, 3], ['miguelo', 6, 15, 2], ['bellotin', 6, 15, 3], ['brisin', 5, 12, 2], ['sombrin', 8, 17, 1], ['canofidio', 8, 17, 1], ['plumi', 6, 15, 2], ['ninforqui', 5, 15, 2], ['rayuelo', 6, 15, 2], ['hormatiz', 6, 15, 2], ['ecolin', 7, 17, 1], ['hilvan', 6, 15, 2], ['bambulin', 6, 15, 2], ['silbico', 5, 15, 2], ['lembris', 7, 17, 1], ['tiznin', 8, 17, 1]] },
  npcs: [
    { id: 'guarda', x: 12, y: 4, dir: 'down', img: 'elmo', name: 'ELMO', talk: async () => G.say('ELMO', ['Durante la guerra este bosque era la frontera entre las dos orillas.', 'Ahora es solo un bosque. Al norte está Puerto Ceniza.']) },
    rivalTrainer('g1', 21, 17, 'left', 'b_g1', 8, 'murci', 'Recluta', 200),
    rivalTrainer('rf2', 19, 21, 'left', 'rf2', 12, 'musguin', 'Recluta', 260),
    { id: 'it_b1', x: 3, y: 11, kind: 'item', item: 'superpocion', n: 1, flag: 'it_b1' },
    { id: 'it_b2', x: 30, y: 12, kind: 'item', item: 'esfera', n: 3, flag: 'it_b2' },
    { id: 'it_b3', x: 5, y: 20, kind: 'item', item: 'remedio', n: 2, flag: 'it_b3' },
    { id: 'cr_b', x: 12, y: 6, kind: 'crystal' },
  ],
};

// ---------------------------------------------------------------- PUERTO CENIZA (id 'villa')
// norte del rio = la otra orilla (comedor, Cuenca Baja, Risco Alto); sur = tu orilla (almacenes, archivo, plaza, faro)
// El mapa cambia: antes de la crecida, inundado (capitulo 7) y en obras (capitulo 8 en adelante)
const PUERTO_ROWS = { normal: [
    '####################=###################',
    '#...................=..................#',
    '#..PPPPPPP..f.......=...PPPPPP..PPPPP.f#',
    '#..PPPPPPP.......f..=...PPPPPP..PPPPP..#',
    '#..HwHDHwH..........=...HwDwHH..HwDwH..#',
    '#.....=.............=.....=.......=....#',
    '======================================.#',
    '#................=..=..=............=..#',
    '#.f............F.=..=..=......f.....=..#',
    '#ssssssssssssssssBssssppssssssssssssBss#',
    '~~~~~~~~~~~~~~~~~B~~V~pp~V~~~~~~~~~~B~~~',
    '~~~~~~V~~~~~~~~~~B~~~~~~~~~~~~V~~~~~B~~~',
    '~~~~~~~~~~V~~~~~~B~~~~~~~~~~~~~~~~~~B~~~',
    '~~~~~~~~~~~~~~~~~B~~V~pp~V~~~~~~~~~~B~~~',
    '#ssssssssssssssssBssssppssssssssssssBss#',
    '#.GGGGGG.GGGGGG..=....=.RRRRRRR.RRRRR..#',
    '#.GGGGGG.GGGGGG..=....=.RRRRRRR.RRRRR..#',
    '#.WWDWWW.WWWDWW..=....=.HwHDHwH.HwDwH..#',
    '#.=====================================#',
    '#...=....RRRRR...=............=........#',
    '#...=....RRRRR...=======.............aa#',
    '#.ff.....HwDwH...=======.............AA#',
    '#................===F===.........f...AA#',
    '#................=======.............AA#',
    '#............f...=======.............AA#',
    '#..................S=..................#',
    '#...................====U===============',
    '#.GGGGGGG...........=.=====............#',
    '#.GGGGGGG...........=..f......f........#',
    '#.HwHDHwH...........=..................#',
    '#....===================================',
    '#...........f.......=..................#',
    '#...................=..............f...#',
    '####################=###################',
  ], inundado: [
    '####################=###################',
    '#...................=..................#',
    '#..PPPPPPP..f.......=...PPPPPP..PPPPP.f#',
    '#..PPPPPPP.......f..=...PPPPPP..PPPPP..#',
    '#..HwHDHwH..........=...HwDwHH..HwDwH..#',
    '#.....=.............=.....=.......=....#',
    '======================================.#',
    '#................=..=..=............=..#',
    '#.f............F.=..=..=......f.....=..#',
    '#ssssssssssssssssBssssppssssssssssssBss#',
    '~~~~~~~~~~~~~~~~~B~~~~pp~~~~~~~~~~~~B~~~',
    '~~~~~~~~~~~~~~~~~B~~~~~~~~~~~~~~~~~~B~~~',
    '~~~~~~~~~~~~~~~~~B~~~~~~~~~~~~~~~~~~B~~~',
    '~~~~~~~~~~~~~~~~~B~~~~pp~~~~~~~~~~~~B~~~',
    '#ssssssssssssssssBssssppssssssssssssBss#',
    '#~~~~~~~~~~~~~~~s=....=.RRRRRRR.RRRRR..#',
    '#~~q~~~~~~q~~~~~s=....=.RRRRRRR.RRRRR..#',
    '#~~~~q~~~~~~q~~~s=....=.HwHDHwH.HwDwH..#',
    '#~~~~~~~~~~~~~~~s======================#',
    '#~~~~~q~~~~~~~~~s=............=........#',
    '#~~~~~~~~~~~~q~~s~s=====.............aa#',
    '#~~~~~~~~~q~~~~~s~s=====.............AA#',
    '#~~~~~~~~~~~~~~~s~s=F===.........f...AA#',
    '#................ss=====.............AA#',
    '#............f...ss=====.............AA#',
    '#..................S=..................#',
    '#...................====U===============',
    '#.GGGGGGG...........=.=====............#',
    '#.GGGGGGG...........=..f......f........#',
    '#.HwHDHwH...........=..................#',
    '#....===================================',
    '#...........f.......=..................#',
    '#...................=..............f...#',
    '####################=###################',
  ], obras: [
    '####################=###################',
    '#...................=..................#',
    '#..PPPPPPP..f.......=...PPPPPP..PPPPP.f#',
    '#..PPPPPPP.......f..=...PPPPPP..PPPPP..#',
    '#..HwHDHwH..........=...HwDwHH..HwDwH..#',
    '#.....=.............=.....=.......=....#',
    '======================================.#',
    '#................=..=..=............=..#',
    '#.f............F.=..=..=......f.....=..#',
    '#ssssssssssssssssBssssppssssssssssssBss#',
    '~~~~~~~~~~~~~~~~~B~~V~pp~V~~~~~~~~~~B~~~',
    '~~~~~~V~~~~~~~~~~B~~~~~~~~~~~~V~~~~~B~~~',
    '~~~~~~~~~~V~~~~~~B~~~~~~~~~~~~~~~~~~B~~~',
    '~~~~~~~~~~~~~~~~~B~~V~pp~V~~~~~~~~~~B~~~',
    '#ssssssssssssssssBssssppssssssssssssBss#',
    '#.JJJJJJ.JJJJJJ..=....=.RRRRRRR.RRRRR..#',
    '#.JJJJJJ.JJJJJJ..=....=.RRRRRRR.RRRRR..#',
    '#.JJJJJJ.JJJJJJ..=....=.HwHDHwH.HwDwH..#',
    '#.=====================================#',
    '#...=....JJJJJ...=............=........#',
    '#...=....JJJJJ...=======.............aa#',
    '#........JJJJJ...=======.............AA#',
    '#.x.x.x.x.x.x.x..===F===.........f...AA#',
    '#................=======.............AA#',
    '#............f...=======.............AA#',
    '#..................S=..................#',
    '#...................====U===============',
    '#.GGGGGGG...........=.=====............#',
    '#.GGGGGGG...........=..f......f........#',
    '#.HwHDHwH...........=..................#',
    '#....===================================',
    '#...........f.......=..................#',
    '#...................=..............f...#',
    '####################=###################',
  ] };
MAPS.villa = {
  name: 'Puerto Ceniza', theme: 'ceniza', music: 'puerto', bg: 'grass', town: true,
  get rows() { return ST() < 71 ? PUERTO_ROWS.normal : ST() < 85 ? PUERTO_ROWS.inundado : PUERTO_ROWS.obras; },
  doors: [
    { x: 6, y: 4, to: 'comedor', tx: 7, ty: 8, dir: 'up', cond: () => ST() >= 30, closed: 'El comedor del puerto. A estas horas está cerrado.' },
    { x: 26, y: 4, locked: 'La oficina del puerto. Dentro hay mapas de la cuenca y gente discutiendo a gritos.' },
    { x: 34, y: 4, locked: 'Una casa de la otra orilla. Por la ventana se ve una familia haciendo maletas.' },
    { x: 4, y: 17, locked: 'Almacén del puerto: sacos, redes, barriles... y una manta en un rincón.' },
    { x: 12, y: 17, locked: 'Almacén del puerto. En la puerta pone "MERCANCÍA". Dentro se oye a un bebé.' },
    { x: 11, y: 21, locked: 'Una casa vieja junto al río. La cerradura es antigua: necesita una llave grande.' },
    { x: 27, y: 17, to: 'archivo', tx: 7, ty: 8, dir: 'up', cond: () => ST() >= 20, closed: 'El Archivo común: aquí se guardan los papeles de los dos bandos desde el armisticio. Está cerrado.' },
    { x: 34, y: 17, shop: 'villa' },
    { x: 5, y: 29, locked: 'El viejo estadio del puerto, para exhibiciones. La crecida lo dejó tocado. La Liga de Equia de verdad está en Ciudad Corona, en la meseta del centro.' },
  ],
  fountains: [{ x: 20, y: 22 }, { x: 15, y: 8 }],
  warps: [
    { x: 20, y: 33, to: 'bosque', tx: 17, ty: 1, dir: 'down' },
    { x: 20, y: 0, to: 'pico', tx: 15, ty: 29, dir: 'up' },
    { x: 0, y: 6, to: 'lago', tx: 34, ty: 12, dir: 'left' },
    { x: 39, y: 26, to: 'patio', tx: 10, ty: 14, dir: 'up' },
    { x: 39, y: 30, to: 'cueva', tx: 1, ty: 12, dir: 'right' },
  ],
  signs: [{ x: 19, y: 25, text: 'PUERTO CENIZA. Este: el cabo del faro viejo y el monumento. Sureste: Galerías del Dique. Al otro lado del río: comedor y Cuenca Baja.' }],
  // el Puente Bajo cede en el homenaje; el puente de servicio, al cruzarlo en el capitulo 2
  dyn: [10, 11, 12, 13].map(y => ({ x: 17, y, tile: '~', cond: () => ST() >= 20 })).concat([10, 11, 12, 13].map(y => ({ x: 36, y, tile: '~', cond: () => ST() >= 30 }))),
  triggers: [{ x: 36, y: 9, w: 1, h: 1, cond: () => ST() === 23, run: () => Story.puenteServicio() }],
  npcs: [
    { id: 'reme', x: 23, y: 27, dir: 'up', img: 'reme', name: 'REME', talk: async () => Story.reme() },
    { id: 'kai_h', x: 25, y: 27, dir: 'up', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 10 && ST() < 21, talk: async () => G.say('IVO', [storyHint()]) },
    // antes del homenaje (las semanas de entrenamiento): todavia se ensaya; el dia del homenaje es una escena aparte
    palNpc('guardia', 25, 25, 'down', PAL.guardia, 'GUARDIA', async () => G.say('GUARDIA', ['Dentro de unas semanas se leerán aquí los nombres de las dos listas, por primera vez juntas.', 'Hasta entonces vigilo el monumento: nadie puede escribir en la piedra.']), { cond: () => ST() < 20 }),
    castNpc('rl_h', 22, 25, 'down', () => RCAST().leader, async () => G.say(RLUP(), ['Ensayamos la lectura del homenaje. Todavía faltan días.', 'Leer nombres es fácil. Lo difícil es leerlos sin mirar de reojo a la otra orilla.']), { cond: () => ST() < 20, get pal() { return rivalF().leaderPal; } }),
    // barcas entre las dos orillas
    palNpc('barca_s', 23, 14, 'up', PAL.barquero, 'BARQUERO', async () => Story.barca('n')),
    palNpc('barca_n', 23, 9, 'down', PAL.barquero, 'BARQUERA', async () => Story.barca('s')),
    // salidas cerradas hasta su momento
    palNpc('bl_cuenca', 1, 6, 'right', PAL.guardia, 'GUARDIA', async () => G.say('GUARDIA', ['La Cuenca Baja está cerrada: el agua ha subido mucho.', 'Solo pasan los equipos de evacuación.']), { cond: () => ST() < 31 }),
    palNpc('bl_galeria', 38, 30, 'left', PAL.tecnico, 'TÉCNICA', async () => G.say('TÉCNICA', ['Las Galerías del Dique solo se abren con permiso del Archivo común.']), { cond: () => ST() < 21 }),
    palNpc('bl_risco', 20, 1, 'down', PAL.guardia, 'GUARDIA', async () => G.say('GUARDIA', ['El camino al Risco Alto está cortado por los desprendimientos.', 'Lo despejarán cuando pase la crecida.']), { cond: () => ST() < 71 }),
    palNpc('bl_cabo', 38, 26, 'left', PAL.guardia, 'GUARDIA', async () => G.say('GUARDIA', ['El cabo del faro está acordonado desde el armisticio.']), { cond: () => ST() < 50 }),
    // tu lider en el puerto
    { id: 'leader', x: 22, y: 19, dir: 'down', get pal() { return myF().leaderPal; }, get img() { return CAST().leader; }, get name() { return LUP(); }, cond: () => ST() >= 20 && ST() < 50, talk: async n => Story.leader(n) },
    allyNpc('ally_v', 24, 21, 'left', () => ['Somos ' + myF().la + '. ' + myF().motto, storyHint()], 'captain'),
    // gente del otro bando que ayuda en la evacuacion
    rivalHelper('rh_p1', 31, 7, 'left', 'field', () => ['Hoy no hay bandos: hay barcas.', 'Si ves a alguien sin sitio, mándalo a la barquera.'], () => ST() >= 40 && ST() < 80),
    rivalHelper('rh_p2', 19, 19, 'left', 'helper', () => ST() < 85 ? ['Estoy sacando mantas de los almacenes. ¿Me ayudas a buscar a quien falte?'] : ['Hemos levantado los andamios juntos. Los de tu bando cargan más que yo.'], () => ST() >= 40),
    // desescombro tras la crecida (cuenta para el acta)
    rubble('p1', 16, 19, 'superpocion', () => ST() >= 71 && ST() < 85),
    rubble('p2', 18, 23, 'tonico', () => ST() >= 71 && ST() < 85),
    rubble('p3', 16, 15, 'revivir', () => ST() >= 71 && ST() < 85),
    // Cora y Lena despues de la audiencia
    palNpc('cora_p', 22, 27, 'right', PAL.cora, 'CORA', async () => G.say('CORA', ['La ficha del carro y la llave, juntas en la misma placa.', 'Quién lo iba a decir.']), { img: 'cora', cond: () => ST() >= 90 }),
    palNpc('lena_p', 26, 26, 'left', PAL.lena, 'LENA', async () => G.say('LENA', ['El dique ya está en obras.', 'Cuando terminen, quiero una puerta nueva para mi llave.']), { img: 'lena', cond: () => ST() >= 90 }),
    // vecinos
    { id: 'vv1', x: 26, y: 20, dir: 'down', img: 'mar', wander: true, name: 'MAR', talk: async () => G.say('MAR', ST() < 20 ? ['¡Dentro de unas semanas es el homenaje! Mi abuelo va a leer un nombre en voz alta. Lleva días ensayando.'] : ST() < 50 ? ['Dicen que el dique de la guerra tiene una grieta. Mi madre ya ha hecho las maletas.'] : ST() < 85 ? ['El agua se llevó media plaza. Pero estamos todos.'] : ['Mira los andamios: dentro de un año habrá casas nuevas donde estaban los almacenes.']) },
    { id: 'vv3', x: 24, y: 23, dir: 'down', img: 'vera', name: 'VERA', talk: async () => G.say('VERA', ['¡Puedes llevar hasta 6 ecos en tu equipo!', 'Los demás se van a la Reserva. Puedes cambiarlos junto a la fuente.']) },
    { id: 'vv4', x: 9, y: 27, dir: 'down', get img() { return CAST().field; }, get name() { return npcUp(CAST().field); }, talk: async () => G.say(npcUp(CAST().field), ['¿Has probado la TORRE DEL ÉTER? Solo tienes un intento al día.', 'Se entra desde el menú principal del juego.']) },
    { id: 'vn1', x: 12, y: 3, dir: 'down', img: 'aixa', name: 'AIXA', cond: () => ST() >= 30, talk: async () => G.say('AIXA', ST() < 80 ? ['En esta orilla también hay gente que no sale en ningún papel.'] : ['Ahora cada barrio puede pedir una ruta guiada. Lo pidió una vecina del comedor.']) },
  ],
  onEnter: async () => { if (ST() >= 10 && ST() < 20) await Story.homenaje(); },
};

// ---------------------------------------------------------------- PATIO DEL FARO (cabo este del puerto)
MAPS.patio = {
  name: 'Patio del faro', theme: 'faro', music: 'faro', bg: 'fortress',
  rows: [
    'XXXXXXXXXXXXXXXXXXXXXX',
    'XOOOOOOOOaaaaOOOOOOOOX',
    'XOOOOOOOOAAAAOOOOOOOOX',
    'XOOeOOOOOAAAAOOOOOeOOX',
    'XOOOOOOOOAAAAOOOOOOOOX',
    'XOOOOOOOOAAAAOOOOOOOOX',
    'XOOOOOOOOADDAOOOOOOOOX',
    'XOOOOOOOOOmmOOOOOOOOOX',
    'XOOOOOOOOOmmOOOOOOOOOX',
    'XOOOOtOOOOmmOOOOtOOOOX',
    'XOOeOOOOOOmmOOOOOOeOOX',
    'XOOOOOOOOOmmOOOOOOOOOX',
    'XOOSOOOOOOmmOOOOOOOOOX',
    'XOOOOOOOOOmmOOOOOOOOOX',
    'XOOOOOOOOOmmOOOOOOOOOX',
    'XXXXXXXXXXmmXXXXXXXXXX',
  ],
  warps: [{ x: 10, y: 15, to: 'villa', tx: 38, ty: 26, dir: 'left' }, { x: 11, y: 15, to: 'villa', tx: 38, ty: 26, dir: 'left' }],
  doors: [{ x: 10, y: 6, run: () => Story.faroDoor() }, { x: 11, y: 6, run: () => Story.faroDoor() }],
  signs: [{ x: 3, y: 12, text: 'PATIO DEL FARO. Aquí se hizo la prueba de los cuadernos: una sola señal, limitada a este patio.' }],
  npcs: [
    { id: 'kai_f', x: 9, y: 8, dir: 'down', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 71 && ST() < 80, talk: async () => Story.faroDoor() },
    rivalHelper('rh_f', 15, 11, 'left', 'captain', () => ST() < 70 ? ['No voy a pelear contigo aquí fuera.', 'Pero dentro, mi gente tiene órdenes de no dejaros pasar.'] : ['Ayer me tocó sacar gente del agua. Hoy me toca pensar.'], () => ST() >= 50 && ST() < 80),
  ],
};
// ---------------------------------------------------------------- FARO VIEJO por dentro (id 'fortaleza')
// santuario: campana de Aurevia (5,2) y de Umbroscen (14,2); el regulador en el centro (9-10,1)
MAPS.fortaleza = {
  name: 'Faro viejo', theme: 'faro', music: 'faro', bg: 'fortress',
  rows: [
    'XXXXXXXXXXXXXXXXXXXX',
    'XXXXeOOOOMMOOOOeXXXX',
    'XXXXOQOOOOOOOOQOXXXX',
    'XXXXOOOOOOOOOOOOXXXX',
    'XXXXeOOOOOOOOOOeXXXX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XX~~~~~~~OO~~~~~~~XX',
    'XX~~~~~~~OO~~~~~~~XX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XOOOOOOOOOOOOOOOOOOX',
    'XeOOOOOOOOOOOOOOOOeX',
    'XOOOOOOOOOOOOOOOOOOX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XXXXXOOOOOOOOOOXXXXX',
    'XXXXXOttOOOOttOXXXXX',
    'XXXXXOOOOOOOOOOXXXXX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XOOOOOOOOOOOOOOOOOOX',
    'XeOOOOOOOOOOOOOOOOeX',
    'XOOOOOOOOOOOOOOOOOOX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XXXXXXXXXOOXXXXXXXXX',
    'XXXXXXXXXOOXXXXXXXXX',
  ],
  warps: [{ x: 9, y: 23, to: 'patio', tx: 10, ty: 7, dir: 'down' }, { x: 10, y: 23, to: 'patio', tx: 11, ty: 7, dir: 'down' }],
  npcs: [
    rivalTrainer('fa2', 3, 19, 'right', 'f_t2', 38, 'cuarzin', 'Agente', 950),
    rivalTrainer('fa3', 16, 11, 'left', 'f_t3', 39, 'brumhoc', 'Agente', 980),
    rivalTrainer('fa4', 6, 14, 'right', 'f_t4', 40, 'anillur', 'Teniente', 1100),
    { id: 'cr_f', x: 17, y: 19, kind: 'crystal' },
    // en el santuario
    castNpc('ml_f', 8, 4, 'up', () => CAST().leader, async () => G.say(LUP(), ['...']), { cond: () => ST() >= 50 && ST() < 71, get pal() { return myF().leaderPal; } }),
    castNpc('rl_f', 11, 4, 'up', () => RCAST().leader, async () => G.say(RLUP(), ['...']), { cond: () => ST() >= 50 && ST() < 71, get pal() { return rivalF().leaderPal; } }),
    castNpc('rl_u', 10, 4, 'down', () => RCAST().leader, async () => G.say(RLUP(), ['...']), { cond: () => ST() === 75 && !Game.flag('umbral_won'), get pal() { return rivalF().leaderPal; } }),
    { id: 'kai_r', x: 8, y: 2, dir: 'right', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 50 && ST() < 80, talk: async () => G.say('IVO', [ST() < 71 ? 'Yo llevo la cuenta de las barcas.' : 'Los badajos están a salvo conmigo.']) },
    legendNpc('leg_l', 5, 3, 'leg_luz', () => Game.flag('show_leg_luz')),
    legendNpc('leg_s', 14, 3, 'leg_sombra', () => Game.flag('show_leg_sombra')),
  ],
  triggers: [
    { x: 9, y: 6, w: 2, h: 1, cond: () => ST() === 50, run: () => Story.cap5() },
    { x: 9, y: 5, w: 2, h: 2, cond: () => ST() === 75 && !Game.flag('umbral_won'), run: () => Story.umbral() },
  ],
};

// ---------------------------------------------------------------- RESCATE (capitulo 7, jugable)
// Luz: la senda de Aurevia solo ensena la avenida; las calles laterales estan en la niebla (con muros escondidos)
// Sombra: vados que aparecen y desaparecen; la cuerda de Cora es el unico camino real
const RESCATE_ROWS = { luz: [
    '~~~~~~~~~~~BB~~~~~~~~~~~',
    '~~~~~~~~~~~BB~~~~~~~~~~~',
    '#GGGGGGGGGG==GGGGGGGGGG#',
    '#GGGGGGGGGG==GGGGGGGGGG#',
    '#WWWWWWWWWW==WWWWWWWWWW#',
    'ZZZzzzzzzzz==zzzzzzzzzz#',
    '#zZzzzzzzzz==zzzzzzzzzz#',
    '#GZZGGGGGGG==GGGGGGGZGG#',
    '#GZGGGGGGGG==ZZZZZZZZxG#',
    '#ZZZWWWWWWW==WWWWWWWZWW#',
    '#zZzzzzzzzz==zzzzzzzzzz#',
    '#zZzzZzzZzz==zzzzzzzzzz#',
    '#GZZZZZZZZZ==GGGGGGGGGG#',
    '#GGGGZGGGGG==GGGGGGGGGG#',
    '#WWWWWWWWWW==WWWWWWWWWW#',
    '#zzzzzzzzzz==zzzzzzzzzz#',
    '#zzzzzzzzzz==zzzzzzzzzz#',
    '########################',
  ], sombra: [
    '########################',
    '#......................#',
    '#......................#',
    '#..........y...........#',
    '#~~~~~~~~~~b~~~~~~~~~~~#',
    '#~~~~~~~~~~bbbbb~~~~~~~#',
    '#~~~~~~~~~~~~~~b~~~~~~~#',
    '#~~~~~~~~~~~~~~b~~~~~~~#',
    '#~~~~~~bbbbbbbbb~~~~~~~#',
    '#~~ss~~b~~~~~~~~~~~ss~~#',
    '#~~~s~~b~~~~~~~~~~~s~~~#',
    '#~~~s~~bbbbb~~~~~~~s~~~#',
    '#~~~s~~~~~~b~~~~ss~s~~~#',
    '#ssssssssssysssssssssss#',
    '#ssssssssssssssssssssss#',
    '#ssssssssssssssssssssss#',
    '#ssssssssssssssssssssss#',
    '########################',
  ] };
const resc = id => Game.flag('rs_' + id);
const RESC_NEED = () => isLuz() ? ['v1', 'v2', 'v3', 'nino', 'eco'] : ['r1', 'r2', 'r3', 'eco'];
function rescNpc(id, x, y, dir, pal, name, lines, img) {
  return palNpc('rs_' + id, x, y, dir, pal, name, async () => Story.rescueJoin(id, name, pal, lines, img), { img, cond: () => ST() === 70 && !resc(id) && (id.startsWith('v') || id === 'nino' ? isLuz() : !isLuz()) });
}
MAPS.rescate = {
  get name() { return isLuz() ? 'La avenida, en la niebla' : 'La plaza inundada'; }, theme: 'noche', music: 'rescate', bg: 'water',
  get rows() { return isLuz() ? RESCATE_ROWS.luz : RESCATE_ROWS.sombra; },
  npcs: [
    // ruta Luz
    palNpc('lena_r', 12, 15, 'up', PAL.lena, 'LENA', async () => G.say('LENA', ['Dadles la mano. El que la tenga, que se la dé al de al lado.', 'Y tú, sigue la pared con la otra mano. La salida lateral está a la izquierda, aunque la senda diga que no.']), { img: 'lena', cond: () => ST() === 70 && isLuz() }),
    rescNpc('v1', 11, 11, 'up', PAL.vecina, 'VECINA', ['¡No veo la calle! Solo veo el puente... ¿por dónde?'], null),
    rescNpc('v2', 12, 8, 'up', PAL.aldeano, 'VECINO', ['Quiero volver atrás y no encuentro la esquina. Está ahí, lo sé.'], null),
    rescNpc('v3', 11, 4, 'up', PAL.residente, 'ABUELO', ['La fila no avanza. Y el agua sube.'], null),
    rescNpc('nino', 20, 7, 'left', PAL.nino, 'NIÑO', ['¡Oigo a mi madre! ¡Pero no sé por dónde ir!'], null),
    palNpc('madre', 0, 5, 'right', PAL.aldeana, 'MADRE', async () => Story.rescueGoal(), { cond: () => ST() === 70 && isLuz() }),
    // ruta Sombra
    palNpc('cora_r', 12, 14, 'up', PAL.cora, 'CORA', async () => G.say('CORA', ['¡Agarraos a la cuerda! ¡No la soltéis aunque veáis otro camino!', 'Los vados que se abren y se cierran no llevan a ninguna parte. La cuerda sí.']), { img: 'cora', cond: () => ST() === 70 && !isLuz() }),
    rescNpc('r1', 9, 14, 'up', PAL.residente, 'RESIDENTE', ['Veo tres vados... no, cuatro. ¿Cuál es el de verdad?'], null),
    rescNpc('r2', 14, 15, 'up', PAL.vecina, 'VECINA', ['El barquero me hace señas a la izquierda. Y también a la derecha.'], null),
    rescNpc('r3', 6, 15, 'up', PAL.viejo, 'ANCIANO', ['Dime por cuál vas tú. No quiero hacer este tramo solo.'], null),
    palNpc('gh1', 3, 9, 'down', PAL.fantasma, 'BARQUERO', async () => Story.ghost(1), { cond: () => ST() === 70 && !isLuz() && !Game.flag('gh1') }),
    palNpc('gh2', 20, 9, 'down', PAL.fantasma, 'BARQUERO', async () => Story.ghost(2), { cond: () => ST() === 70 && !isLuz() && !Game.flag('gh2') }),
    palNpc('gh3', 17, 12, 'down', PAL.fantasma, 'BARQUERO', async () => Story.ghost(3), { cond: () => ST() === 70 && !isLuz() && !Game.flag('gh3') }),
    palNpc('barq_r', 11, 2, 'down', PAL.barquero, 'BARQUERO', async () => Story.rescueGoal(), { cond: () => ST() === 70 && !isLuz() }),
    // tu eco, perdido en la senal
    { id: 'rs_eco', get x() { return isLuz() ? 2 : 15; }, get y() { return isLuz() ? 9 : 6; }, dir: 'down', kind: 'eco', eco: () => starterEco(), cond: () => ST() === 70 && !resc('eco'), talk: async () => Story.rescueEco() },
  ],
};

// ---------------------------------------------------------------- COMEDOR DEL PUERTO (otra orilla)
MAPS.comedor = {
  name: 'Comedor del Puerto', theme: 'lab', music: 'interior', bg: 'grass', town: true, indoor: true,
  rows: [
    'YYYYYYYYYYYYYYYY',
    'YKKYYYYYYYYYYKKY',
    'YllllllllllllllY',
    'YlttlllttllltllY',
    'YllllllllllllllY',
    'YlttlllttllltllY',
    'YllllllllllllllY',
    'YllllllllllllllY',
    'YllllllllllllllY',
    'YYYYYYYDYYYYYYYY',
  ],
  doors: [{ x: 7, y: 9, to: 'villa', tx: 6, ty: 5, dir: 'down' }],
  npcs: [
    palNpc('cora', 5, 4, 'down', PAL.cora, 'CORA', async () => Story.comedorCharla('cora'), { img: 'cora', cond: () => ST() >= 30 }),
    palNpc('lena', 10, 4, 'down', PAL.lena, 'LENA', async () => Story.comedorCharla('lena'), { img: 'lena', cond: () => ST() >= 30 }),
  ],
  onEnter: async () => {
    if (ST() === 30) await Story.comedor();
    else if (ST() === 32) await Story.noche();
    else if (ST() === 80) await Story.audiencia();
  },
};

// ---------------------------------------------------------------- ARCHIVO COMUN (tu orilla)
MAPS.archivo = {
  name: 'Archivo común', theme: 'lab', music: 'interior', bg: 'grass', town: true, indoor: true,
  rows: [
    'YYYYYYYYYYYYYYYY',
    'YKKKKYYMMYYKKKKY',
    'YllllllllllllllY',
    'YlltllllllllltlY',
    'YllllllllllllllY',
    'YKKllllttllllKKY',
    'YllllllllllllllY',
    'YllllllllllllllY',
    'YllllllllllllllY',
    'YYYYYYYDYYYYYYYY',
  ],
  doors: [{ x: 7, y: 9, to: 'villa', tx: 27, ty: 18, dir: 'down' }],
  npcs: [
    { id: 'prof_a', x: 5, y: 4, dir: 'down', get img() { return CAST().prof; }, get name() { return PROF(); }, cond: () => ST() >= 20, talk: async () => Story.profArchivo() },
    { id: 'rprof_a', x: 10, y: 4, dir: 'down', get img() { return RCAST().prof; }, get name() { return RPROF(); }, cond: () => ST() >= 40 && ST() < 50, talk: async () => G.say(RPROF(), ['Los cuadernos ya no son secretos. Que los lea quien quiera.']) },
    { id: 'kai_a', x: 8, y: 6, dir: 'up', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => ST() >= 40 && ST() < 50, talk: async () => G.say('IVO', [Game.save.apoyo === false ? 'Gracias por ponerte de mi lado. Aunque no haya servido de nada.' : 'Sigo pensando que no hace falta el faro.', '...Pero no me voy a ir.']) },
  ],
  onEnter: async () => { if (ST() === 40) await Story.archivo(); },
};

// ---------------------------------------------------------------- GALERIAS DEL DIQUE (id 'cueva'): piedra gris y canales de agua
MAPS.cueva = {
  name: 'Galerías del Dique', theme: 'dique', music: 'cave', bg: 'cave',
  rows: [
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCccccccCCCCCCCCCcccccCCCC',
    'CCCCCCCCCccc~cccccCCCCCcc*ccccCCCC',
    'CCCCCccccc~~~ccccccccccccccccccCCC',
    'CCCCccccc~~~~~cccccCCccccccccccCCC',
    'CCCccccccc~~~cccccCCCCcccrcccccCCC',
    'CCcccccccccccccccCCCCCCcccccccccCC',
    'CCccc*ccccccccccCCCCCCCcccccc*ccCC',
    'CCcccccccrccccccccccccccccccccccCC',
    'CCCCccccccccccccccccccccccc~~~ccCC',
    'CCCCCCcccccCCCCCCCccccccc~~~~~ccCC',
    'CCCCCCcccccCCCCCCCccccccccc~~cccCC',
    'ccccccccccccCCCCCCccccccccccccccCC',
    'CCCCcccccccCCCCCCCcccc*cccccccccCC',
    'CCCCCcccccccccccccccccccccccrcccCC',
    'CCCCCCCCCccccccccc~~~~ccccccccccCC',
    'CCCCCCCCCCCcccccc~~~~~~cccccccccCC',
    'CCCCCCCCCCCCCccccc~~~~cccc*cccccCC',
    'CCCCCCCCCCCCCCcccccccccccccccccCCC',
    'CCCCCCCCCCCCCCCCCCCCccccccccccCCCC',
    'CCCCCCCCCCCCCCCCCCCCCccccccccCCCCC',
    'CCCCCCCCCCCCCCCCCCCCC*cccccc*CCCCC',
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
  ],
  warps: [{ x: 0, y: 12, to: 'villa', tx: 38, ty: 30, dir: 'left' }],
  encounters: { rate: 0.1, any: true, list: [['chispo', 14, 23, 3], ['guijo', 14, 23, 3], ['lumbri', 14, 23, 2], ['cuarzin', 15, 23, 2], ['murci', 14, 23, 2], ['dunario', 14, 23, 2], ['barrotin', 14, 23, 3], ['brujulo', 14, 23, 2], ['velisco', 19, 24, 1], ['lumbrelo', 19, 24, 1], ['gravin', 14, 23, 2], ['chispico', 14, 23, 2], ['pedreguin', 14, 23, 2], ['tiznince', 15, 23, 1], ['gotin', 14, 23, 2], ['pozuga', 15, 23, 1], ['chisquir', 14, 23, 2], ['granujo', 14, 23, 2], ['datilo', 14, 23, 2], ['solenodonte', 14, 23, 2], ['olm', 15, 24, 2], ['gorgona', 17, 24, 1]] },
  npcs: [
    { id: 'kai2', x: 5, y: 12, dir: 'left', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => !Game.flag('kai2') && ST() >= 21, trainer: { music: 'rival', flag: 'kai2', name: 'Ivo', boss: true, sight: 4,
      team: () => { const s = kaiStarter(); return team([['plumi', 34], ['lumbri', 34], [kaiFEco(0), 35], [s, 37]]); }, money: 600, diff: 2,
      get intro() { return RT('¿Tú también vienes a contar? A ver quién cuenta mejor... ¡con un combate!', '¿Tú también vienes a buscar salidas? A ver quién encuentra antes la suya... ¡con un combate!') + ' Que llevemos el mismo broche no significa que te vaya a dejar ganar.'; },
      defeat: '¡Otra vez! Así me gusta: si algún día tengo que confiar en alguien de nuestro bando, que sea en ti.', after: 'Ve tú al fondo de la galería. Yo vigilo la entrada.' } },
    { id: 'min1', x: 25, y: 8, dir: 'left', pal: PAL.tecnico, name: 'TÉCNICO RAÚL', trainer: { flag: 'c_t1', name: 'Técnico Raúl', team: () => team([['guijo', 34], ['cuarzin', 35]]), money: 900,
      intro: 'Revisamos los cimientos del dique. ¡Un combate para despejarnos!', defeat: '¡Me has dejado más agrietado que el dique!', after: 'La grieta es más grande de lo que dicen. Tres días, como mucho.' } },
    rivalTrainer('g3', 22, 14, 'up', 'c_t2', 35, 'lumbri', 'Recluta', 420),
    { id: 'it_c1', x: 3, y: 7, kind: 'item', item: 'superpocion', n: 2, flag: 'it_c1' },
    { id: 'it_c2', x: 28, y: 2, kind: 'item', item: 'superesfera', n: 3, flag: 'it_c2' },
    { id: 'it_c3', x: 30, y: 14, kind: 'item', item: 'revivir', n: 1, flag: 'it_c3' },
    { id: 'cr_c', x: 21, y: 18, kind: 'crystal' },
    rubble('c1', 13, 7, 'superesfera'),
    palNpc('familias', 25, 20, 'up', PAL.vecina, 'VECINA', async () => Story.galerias(), { cond: () => ST() >= 21 }),
    palNpc('fam_b', 23, 19, 'right', PAL.aldeano, 'VECINO', async () => G.say('VECINO', ['Mis hijos duermen detrás de esos sacos. En los papeles, esto es un almacén de redes.']), { cond: () => ST() >= 21 }),
    palNpc('fam_c', 27, 19, 'left', PAL.nino, 'NIÑO', async () => G.say('NIÑO', ['¿Tú también vienes a contar cajas?']), { cond: () => ST() >= 21 }),
  ],
};

// ---------------------------------------------------------------- CUENCA BAJA (id 'lago')
MAPS.lago = {
  name: 'Cuenca Baja', theme: 'lago', music: 'cuenca', bg: 'water',
  rows: [
    '####################################',
    '#..RRRRR.....RRRRR.....RRRRR.......#',
    '#..RRRRR.....RRRRR.....RRRRR.......#',
    '#..HwDwH.....HwDwH.....HwDwH.......#',
    '#.================================.#',
    '#........f..........f............=.#',
    '#,,,,ssssssssssssssssssssssssss..=.#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s....#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s....#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s....#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s....#',
    '#....s~~~~~~~~~~~~~~~~~~~~~~~~s....#',
    '======bbbbbbbbbbbbbbbbbbbbbbbb======',
    '#....s~~~~~~~~~~~~~~~~~~~~~~~~s..=.#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s,,=.#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s,,=.#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s,,=.#',
    '#,,,,s~~~~~~~~~~~~~~~~~~~~~~~~s,,=.#',
    '#,,,,ssssssssssssssssssssssssss,,=.#',
    '#,,,,........RRRRRRRRR...,,,,,,,,=.#',
    '#.,,,,,,,,...RRRRRRRRR...,,,,,,..=.#',
    '#.,,,,,,,,...HwHwDwHwH...........=.#',
    '#.,,,,,,,,========================.#',
    '#..................................#',
    '####################################',
  ],
  warps: [{ x: 35, y: 12, to: 'villa', tx: 1, ty: 6, dir: 'right' }],
  doors: [
    { x: 5, y: 3, run: () => Story.familia(0) }, { x: 15, y: 3, run: () => Story.familia(1) }, { x: 25, y: 3, run: () => Story.familia(2) },
    { x: 17, y: 21, run: () => Story.cuidados() },
  ],
  encounters: { rate: 0.13, list: [['gotin', 19, 28, 3], ['anguilin', 19, 28, 3], ['anforisco', 19, 28, 3], ['guijutrin', 19, 28, 3], ['salpico', 19, 28, 3], ['tintajo', 19, 28, 2], ['plumi', 19, 26, 2], ['brisin', 19, 28, 2], ['lumi', 21, 28, 1], ['ajoloto', 19, 28, 2], ['pozuga', 19, 28, 2], ['tinterete', 19, 28, 2], ['fosfin', 21, 28, 1], ['perlafoca', 21, 28, 1], ['voltin', 19, 28, 2], ['nivilla', 21, 28, 1], ['desman', 19, 28, 2], ['limulo', 19, 28, 2], ['glaucus', 21, 28, 1], ['sifonoforo', 21, 28, 1], ['kelpie', 23, 28, 1], ['hipocampo', 23, 28, 1]] },
  npcs: [
    palNpc('lena_c', 32, 11, 'left', PAL.lena, 'LENA', async () => G.say('LENA', ['Tres familias que no salen en el censo. Las casas del norte.', 'Si llamo yo, abrirán.']), { img: 'lena', cond: () => ST() === 31 && isLuz() }),
    palNpc('cora_c', 32, 11, 'left', PAL.cora, 'CORA', async () => G.say('CORA', ['La casa de cuidados es la grande del sur.', 'Hoy solo ensayamos. Mañana será de verdad.']), { img: 'cora', cond: () => ST() === 31 && !isLuz() }),
    rivalHelper('rh_c', 20, 5, 'down', 'helper', () => ['Llevo mantas a la casa de cuidados. ¿Vienes de la otra orilla? Bienvenido.', 'Esta noche da igual el broche.'], () => ST() >= 30 && ST() < 71),
    { id: 'pes1', x: 31, y: 2, dir: 'down', pal: PAL.pesca, name: 'PESCADORA LUZ', trainer: { flag: 'l_t1', name: 'Pescadora Luz', team: () => team([['gotin', 35], ['anguilin', 36]]), money: 1000,
      intro: 'Con la crecida no pican los peces... ¡pero pican mis ecos!', defeat: 'Me has dejado sin cebo...', after: 'El Rayo es muy eficaz contra el Agua. Tenlo en cuenta aquí abajo.' } },
    { id: 'pes2', x: 8, y: 21, dir: 'right', pal: PAL.marea, name: 'NADADOR LEO', trainer: { flag: 'l_t2', name: 'Nadador Leo', team: () => team([['plumi', 36], ['gotin', 37]]), money: 1050,
      intro: '¡Llevo todo el día sacando gente del agua! ¿Me ganas?', defeat: '¡Glub! ¡Me hundo!', after: 'La pasarela es el único camino seco que queda.' } },
    rivalTrainer('rf4', 33, 8, 'down', 'rf4', 37, 'anguilin', 'Agente', 560),
    rubble('l1', 2, 22, 'ultraesfera'),
    rubble('l2', 32, 19, 'maxipocion'),
    { id: 'it_l1', x: 1, y: 23, kind: 'item', item: 'superesfera', n: 3, flag: 'it_l1' },
    { id: 'it_l2', x: 33, y: 23, kind: 'item', item: 'tonico', n: 2, flag: 'it_l2' },
    { id: 'cr_l', x: 31, y: 10, kind: 'crystal' },
  ],
};

// ---------------------------------------------------------------- RISCO ALTO (id 'pico'): para los seis dias
MAPS.pico = {
  name: 'Risco Alto', theme: 'pico', music: 'risco', bg: 'mountain',
  rows: [
    'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCmmmCCCCCCCCCCCCCC',
    'CCCCCCCCCCmmmmmmmmmCCCCCCCCCCC',
    'CCCCCCCCCmmmmmmmmmmmCCCCCCCCCC',
    'CCCCCCCCCmm*mmmmm*mmCCCCCCCCCC',
    'CCCCCCCCCCmmmmmmmmmCCCCCCCCCCC',
    'CCCCCCCCCCCCmmmmmCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCmmmCCCCCCCCCCCCCC',
    'CCCCCmmmmmmmmmmmCCCCCCCCCCCCCC',
    'CCCCm,,,,,mmmmCCCCCCCCCCCCCCCC',
    'CCCCm,,,,,mCCCCCCCCCCCCCCCCCCC',
    'CCCCmmmmmmmCCCCCCCCCCCCCCCCCCC',
    'CCCCCmmmmmmmmmmmmmmmmmmmmCCCCC',
    'CCCCCCCCCCCCCCCCrmmmmmmmmCCCCC',
    'CCCCCCCCCCCCCCCCCmm,,,,,mCCCCC',
    'CCCCCCCCCCCCCCCCCmm,,,,,mCCCCC',
    'CCCCCCCCCCCCCCCCCmmmmmmmmCCCCC',
    'CCCCCCmmmmmmmmmmmmmmmmCCCCCCCC',
    'CCCCCCmCCCCCCCCCCCCCCCCCCCCCCC',
    'CCCCCmmmCCCCCCCCCCCCCCCCCCCCCC',
    'CCCTmm,,mmTCCCCCCCCCCCCCCCCCCC',
    'CCCmmm,,,mmmmmmmmmmmmmCCCCCCCC',
    'CCCTm,,,,mmmmmmmmmmmmmCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCCmmmCCCCCCCC',
    'CCCCCCCCCCCCCCCCCCrmmmCCCCCCCC',
    'CCCCCCCCCCCCCCmmmmmmmmCCCCCCCC',
    'CCCCCCCCCCCCCCmmCCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCmmmmCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCmmmmmCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCmmmCCCCCCCCCCCCC',
    'CCCCCCCCCCCCCCCmCCCCCCCCCCCCCC',
  ],
  warps: [{ x: 15, y: 30, to: 'villa', tx: 20, ty: 1, dir: 'down' }],
  encounters: { rate: 0.12, list: [['voltio', 40, 57, 3], ['zumbi', 40, 57, 3], ['cuarzin', 40, 57, 2], ['dunario', 40, 57, 2], ['plumi', 40, 57, 2], ['guijo', 40, 57, 2], ['ojisa', 40, 57, 3], ['copalpin', 40, 57, 3], ['canofidio', 44, 59, 1], ['albor', 47, 59, 1], ['nivo', 47, 59, 1], ['cabrihielo', 40, 57, 2], ['anillur', 40, 57, 2], ['brumhoc', 40, 57, 1], ['vitrolin', 40, 57, 1], ['vitralin', 42, 57, 1], ['lanubin', 40, 57, 2], ['briseta', 40, 57, 2], ['nivilla', 44, 59, 1], ['secretario', 40, 57, 2], ['sleipnir', 44, 59, 1], ['garuda', 44, 59, 1]] },
  npcs: [
    { id: 'alp1', x: 20, y: 21, dir: 'left', pal: PAL.alpinista, name: 'ALPINISTA ROCÍO', trainer: { flag: 'p_t1', name: 'Alpinista Rocío', team: () => team([['guijo', 47], ['cuarzin', 49]]), money: 700,
      intro: 'Desde aquí arriba se ve todo lo que se llevó el agua. ¿Un combate?', defeat: '¡Me has dejado sin aliento!', after: 'Dicen que en el santuario del faro siguen desmontando el regulador.' } },
    rivalTrainer('g4', 5, 19, 'right', 'p_t2', 51, 'zumbi', 'Agente', 720),   // a un lado del paso estrecho (antes lo tapaba en (6,19) aun despues de vencerla)
    { id: 'kai3', x: 14, y: 8, dir: 'down', pal: PAL.kai, get img() { return kaiImg(); }, name: 'IVO', cond: () => !Game.flag('kai3') && ST() >= 71, trainer: { music: 'rival', flag: 'kai3', name: 'Ivo', boss: true, sight: 3,
      team: () => { const s = kaiStarter(); return team([['lumbri', 51], ['plumi', 51], ['copalpin', 51], [kaiFEco(1), 51], [s, 54]]); }, money: 1200, diff: 2,
      intro: 'Seis días de espera... ¿entrenamos? Cuando todo esto pase, quiero ver hasta dónde llegamos los dos.', defeat: 'Increíble... La próxima vez que nos veamos no será un entrenamiento, compañero de broche.', after: 'Cuando quieras, te espero en el patio del faro.' } },
    rivalTrainer('rf5', 22, 13, 'left', 'rf5', 54, 'zumbi', 'Teniente', 800),
    { id: 'it_p1', x: 5, y: 9, kind: 'item', item: 'ultraesfera', n: 2, flag: 'it_p1' },
    { id: 'it_p2', x: 23, y: 14, kind: 'item', item: 'maxipocion', n: 1, flag: 'it_p2' },
    { id: 'it_p3', x: 8, y: 22, kind: 'item', item: 'revivir', n: 2, flag: 'it_p3' },
    { id: 'cr_p', x: 15, y: 6, kind: 'crystal' },
  ],
};

// (la Liga ya no esta en Puerto Ceniza: Palacio de la Liga en Ciudad Corona, ver js/liga.js)
// =====================================================================
//  Guion
// =====================================================================
const Story = {
  // ------------------------------------------------ PROLOGO · hace cien anos (se juega antes de crear la partida)
  runPrologue() {
    return new Promise(res => {
      Game.newSave('Alma', { hair: '#3a2418', shirt: '#8d6e63', skin: '#d9a066' });
      Game.save.faction = 'LUZ'; Game.save.hero = null; Game.save.st = -1;
      const perla = makeEco('gotin', 7, RNG(47)); perla.nick = 'Perla';
      Game.save.team = [perla]; Game.save.starterUid = perla.uid;
      Story._prologueDone = res; Story._ecolin = null;
      Scenes.push(World);
      World.load('pro_casa', 5, 6, 'up');
      World.setFollowers([{ eco: perla, name: 'PERLA' }]);
      World.runScript(() => Story.proCasa());
    });
  },
  async proCasa() {
    await chapterCard('P');
    await nar(['Hace cien años.', 'La guerra entre la Luz y la Sombra dura ya once años. Nadie recuerda bien cómo empezó.', 'Esta noche, la Orden de la Luz evacúa la orilla del río.']);
    await G.say('DAMIÁN', ['Alma... mi hermano no ha vuelto del vado. Voy a buscarlo.', 'Id vosotras al carro con las niñas. Os alcanzo antes de que salga.']);
    await nar(['Habla con Damián antes de que se vaya.']);
  },
  async proDamian() {
    await G.say('ALMA', ['El carro no espera, Damián.']);
    await G.say('DAMIÁN', ['Por eso mismo. Si no estoy, subid igual.', 'Prométemelo.']);
    const r = await G.ask('ALMA', '¿Qué le dices?', ['«Te lo prometo»', '«Vuelve pronto»']);
    Game.setFlag('pro_promesa', r === 0);
    await G.say('DAMIÁN', [r === 0 ? 'Gracias. Os veo en el carro.' : 'Volveré. Siempre vuelvo.']);
    // Damian sale andando por la puerta (antes se esfumaba de golpe)
    if (typeof Actores !== 'undefined') await Actores.marcharNpc(World.npcs.find(n => n.def.name === 'DAMIÁN')); else sfx('door');
    Game.setFlag('pro_damian'); World.refreshNpcs();
    await nar(['Damián sale a la noche, río abajo.', 'Coge la llave de casa, la bolsa si quieres... y da la mano a las niñas.']);
  },
  async proLlave() {
    await nar(['La llave de casa. Grande, de hierro, pesa en la mano.']);
    await G.say('ALMA', ['Cuando todo esto acabe, volveremos. Esta llave abrirá la puerta.']);
    sfx('coin'); Game.setFlag('pro_llave'); World.refreshNpcs();
  },
  async proBolsa() {
    await nar(['Pan, una manta y dos Pociones para Perla.']);
    Game.addItem('pocion', 2); sfx('coin'); Game.setFlag('pro_bolsa'); World.refreshNpcs();
  },
  async proHija(name, pal) {
    await G.say(name, name === 'MILA' ? ['¿Papá vuelve?', '...Vale. Te doy la mano.'] : ['¡Yo quiero llevar la llave!', '...Bueno. Pero no me sueltes.']);
    await nar(['Le das la mano.']);
    World.addFollower({ pal, name }); World.refreshNpcs();
  },
  async proFuera() {
    Game.setFlag('pro_fuera');
    await nar(['Cierras la puerta con llave. Te la guardas en el bolsillo.']);
    sfx('flash'); Shake.start(4, 1);
    await Scenes.run(new ChoqueLegendarios());
    await nar(['Al otro lado de la bahía, sobre el faro, chocan dos luces: una dorada y otra violeta.', 'Cada vez que una empuja, la otra empuja más fuerte. Y la tierra tiembla.']);
    await G.say('MILA', ['Mamá, el suelo brilla.']);
    await G.say('ALMA', ['Es la senda de Aurevía. La Orden la enciende desde el faro: dicen que marca el camino con menos muertos.', 'Seguidla hasta el control y no os soltéis.']);
  },
  async proNoraHuye() {
    Game.setFlag('pro_nora_huye');
    sfx('flash'); Shake.start(3, 0.6);
    await G.say('NORA', ['¡Mamá! ¡Por ahí hay un camino violeta! ¡Va al río!', '¡A lo mejor está papá!']);
    const fN = World.followers.find(f => f.name === 'NORA');
    World.followers = World.followers.filter(f => f.name !== 'NORA');
    if (fN && typeof Actores !== 'undefined') Actores.correr(fN.img || 'nora', fN.x, fN.y, 'right', 8);   // se la ve echar a correr hacia el este
    await nar(['Nora se suelta de tu mano y echa a correr por la calleja apagada, hacia el este.']);
    await G.say('MILA', ['¡Nora!']);
    World.refreshNpcs();
  },
  async proEco() {
    await nar(['Un Ecolín, asustado por las luces del faro, te corta el paso. Bufa, con las alas erizadas.', 'Los ecos notan las señales de los legendarios antes que nadie.']);
    await G.say('ALMA', ['Perla, ayúdame. Sin hacerle daño, si puedes.']);
    await nar(['(En combate: elige LUCHAR y luego un poder.)']);
    const res = await World.battle({ kind: 'trainer', enemy: { name: 'Ecolín asustado', team: [Story._ecolin || makeEco('ecolin', 4, RNG(7))], diff: 0, intro: '¡El Ecolín asustado no te deja pasar!' }, noBlackout: true, music: 'battle' });
    Game.healAll();
    await nar([res.win ? 'El Ecolín se calma, sacude las alas y se aleja hacia el bosque.' : 'Perla se retira... pero el Ecolín, aún más asustado, huye hacia el bosque.']);
    Game.setFlag('pro_eco'); World.refreshNpcs();
    Music.play('prologo');
  },
  async proNora() {
    await G.say('NORA', ['Estaba aquí... el camino violeta. Ahora no lo veo.', 'Papá no está.']);
    await nar(['Le coges la mano. Está helada.']);
    await G.say('ALMA', ['No me sueltes más. Pase lo que pase, la mano no se suelta.']);
    World.addFollower({ pal: PAL.nina2, name: 'NORA' }); World.refreshNpcs();
    await nar(['Vuelve a la senda dorada y síguela hasta el control.']);
  },
  async proControl() {
    if (Game.flag('pro_ficha')) return G.say('SOLDADO', ['Al carro, rápido. Sale ya.']);
    if (proGirls() < 2) {
      await G.say('SOLDADO', [World.followers.some(f => f.name === 'MILA') ? '¿Y la otra niña? Sin ella no te puedo dar ficha.' : '¿Vas sola? Las fichas son por familia.']);
      const p = World.player; if (p.y === 5 && p.x === 24) { p.y = 6; p.py = 6 * TS; }
      return;
    }
    await G.say('SOLDADO', ['Una mujer y dos niñas. Ficha del carro número 47.', 'No la perdáis: sin ficha no se sube.']);
    sfx('coin'); await nar(['Te dan una ficha de madera con un 47 grabado.']);
    Game.setFlag('pro_ficha');
  },
  async prologoCarro() {
    World.player.dir = 'up';
    await G.say('SOLDADO', ['¡Ficha 47! ¡Subid ya, es el último!']);
    await nar(['Miras hacia el río. Ni rastro de Damián.']);
    const r = await G.ask('ALMA', '¿Qué haces?', ['Subir al carro con las niñas', 'Esperar a Damián']);
    if (r === 1) {
      await G.say('SOLDADO', ['¡No hay tiempo! ¡O subís o cerramos con vosotras fuera!']);
      await G.say('MILA', ['Mamá...']);
      await nar(Game.flag('pro_promesa') ? ['Se lo prometiste.'] : ['Las niñas te tiran de la mano.']);
    }
    await nar(['Subes con tus hijas al carro.']);
    sfx('door'); Game.setFlag('pro_cerrado'); World.refreshDyn(); Shake.start(2, 0.4);
    await nar(['Detrás del carro, los soldados de la Luz cierran el paso para que nadie más vuelva al cauce.']);
    await G.say('VOZ LEJANA', ['¡Alma! ¡Esperadme! ¡Ya voy!']);
    await G.say('NORA', ['¡Mamá! ¡Es papá!']);
    await nar(['El carro arranca. La voz se pierde entre el ruido del agua.', 'Damián nunca volvió.']);
    Music.play('triste');
    await wait(0.6);
    await nar(['Esa misma noche, en el faro, los dos legendarios se agotaron de tanto empujar.', 'Los dos fareros soltaron los mandos a la vez. Aurevía y Umbroscén se durmieron juntos, y la guerra terminó sin un ganador.', 'Con el armisticio llegaron los puentes cerrados y las dos orillas. Las familias partidas siguieron partidas.']);
    await nar(['Años después, con los puentes aún cerrados, Alma intentó cruzar de vuelta a su casa con la llave en el bolsillo. No llegó.', 'Mila guardó la ficha del carro. Nora, la llave.', 'Cien años después, alguien todavía las guarda.']);
    await fadeSwap(async () => { World.setFollowers([]); Scenes.pop(); }, 1.5);
    const done = Story._prologueDone; Story._prologueDone = null; Game.save = null;
    if (done) done();
  },
  // ------------------------------------------------ CAPITULO 1 · Introduccion al nuevo mundo
  async cap1() {
    const p = World.player;
    await wait(0.4);
    await chapterCard(1);
    await G.say(PROF(), ['¡Ah, ' + ME() + '! Llegas justo a tiempo.', 'Soy ' + profLong() + '. Hoy vas a elegir tu primer eco.',
      'Los ecos viven en todo Equia. Algunos aceptan acompañarte; otros prefieren su libertad. Y todos notan cosas que nosotros no.',
      'Hace cien años, dos ecos legendarios, Aurevía y Umbroscén, quisieron imponer sus valores el uno sobre el otro. La guerra terminó sin ganador... y ellos siguen dormidos.']);
    await G.say('IVO', ['¡Eh! ¡Yo llegué primero! Mi eco ya está listo, ¡ja!']);
    await G.say(PROF(), ['Paciencia, Ivo.']);
    await G.say('IVO', ['¿' + capi(myF().la) + '? ¡Yo también! Mira: el mismo broche.', 'Así que desde hoy somos compañeros... y rivales. ¡No pienso quedarme atrás!']);
    await G.say(PROF(), ['En mi laboratorio cuido de tres ecos muy especiales: ' + STARTER_SPECIES.map(s => SPECIES[s].names[0]).join(', ').replace(/, ([^,]*)$/, ' y $1') + '.', 'Elige uno como compañero. Será el primero de muchos.']);
    const eco = await Scenes.run(new StarterScene());
    Game.save.team = [eco]; Game.save.starterUid = eco.uid;
    Game.markCaught(eco);
    sfx('caught');
    await G.say(PROF(), ['¡Precioso! ' + ecoName(eco) + ' te ha cogido cariño enseguida.', 'Fíjate: te huele la mano. Los ecos reconocen a los suyos por el tacto antes que por la voz.']);
    const ks = kaiStarter();
    await G.say('IVO', ['¡Pues yo me quedo con ' + SPECIES[ks].names[0] + '! Es de ' + elsText(speciesEls(ks, 1)) + '... ¡tengo ventaja!', '¡Vamos a comprobarlo ahora mismo!']);
    World.npcById('kai_lab').dir = 'right'; p.dir = 'left';
    const res = await World.battle({ kind: 'trainer', enemy: { name: 'Ivo', pal: PAL.kai, portrait: kaiImg(), team: team([[ks, 5]]), diff: 0, intro: '¡Ivo te desafía a tu primer combate!', defeat: '¡Nooo! ¡Ha sido suerte!' }, noBlackout: true, music: 'rival' });
    Game.healAll();
    if (res.win) await G.say('IVO', ['Vale, vale... Has ganado esta vez. ¡Pero la próxima será diferente!']);
    else await G.say('IVO', ['¡Ja! ¡Te gané! Bueno... tu eco también es fuerte. Un poco.']);
    // Ivo sale del laboratorio andando (te espera fuera, en el pueblo)
    if (typeof Actores !== 'undefined') await Actores.marcharNpc(World.npcById('kai_lab'));
    Game.setFlag('kai1');
    // tu lider llega al laboratorio
    Game.setFlag('lider_lab'); World.refreshNpcs(); sfx('door');
    await G.say(LUP(), ['Así que estos son los nuevos. Soy ' + LID() + ', ' + (isLuz() ? 'líder de la Orden de la Luz.' : 'líder del Clan de la Sombra.')]);
    await G.say(LUP(), RT(
      ['Queremos que nadie vuelva a perder a un ser querido por un peligro que se podía prever.', 'Aurevía puede iluminar la senda en la que menos vidas se pierden. Algún día, el faro del puerto la mostrará a toda la región.', 'El Clan de la Sombra teme que esa senda se imponga a quien quiera abandonarla. Tienen parte de razón. Por eso hay que hacerlo bien.'],
      ['Queremos que cada persona pueda decidir su futuro, incluso si se equivoca.', 'Umbroscén puede revelar los caminos que quedaron en sombra cuando se eligió uno. Algún día, nadie tendrá que conformarse con una sola salida.', 'La Orden de la Luz teme que, sin una senda común, la gente se pierda. Tienen parte de razón. Por eso hay que hacerlo bien.']));
    await G.say(LUP(), ['Dentro de unas semanas se cumplen cien años del armisticio. Por primera vez, los dos bandos leerán juntos los nombres de sus muertos en el monumento del faro de Puerto Ceniza.',
      'Reme, la narradora del pueblo, ya ha ido hacia allí. Entrena por el camino: la Ruta Musgo y el Bosque Susurro llevan al puerto. Te espero en el homenaje.']);
    await G.say(PROF(), ['Toma esto: 15 Esferas Eco y 3 Pociones.', 'Un consejo: un eco con la vida a tope casi nunca se deja atrapar. Debilítalo hasta que su barra esté en amarillo o, mejor, en rojo.', 'Recuerda: puedes llevar hasta 6 ecos en el equipo. El resto irá a la Reserva.']);
    Game.addItem('esfera', 15); Game.addItem('pocion', 3); sfx('coin'); Game.save.bolas15 = true;
    Toast.show('Recibiste 15 Esferas Eco y 3 Pociones', COL.hi);
    Game.setFlag('intro_done'); World.refreshNpcs();
    setST(10);
    Game.save.lastHeal = { map: 'lab', x: 7, y: 4 };
    Game.write();
  },
  // ------------------------------------------------ CAPITULO 2 · Los nombres de la piedra
  async homenaje() {
    await wait(0.3);
    await chapterCard(2);
    await G.say('IVO', ['¡Por fin! Ya ha empezado. ¡Vamos al monumento!']);
    await fadeSwap(async () => { World.load('villa', 24, 28, 'up'); }, 2);
    Music.play('triste');
    await nar(['Frente al monumento del faro se reúnen vecinos de las dos orillas. Unos llevan el broche de la Luz; otros, el de la Sombra.']);
    await G.say(LUP(), ['Leemos ahora los nombres ' + myF().dela + '.']);
    await G.say(RLUP(), ['Y ahora, los ' + rivalF().dela + '.']);
    await nar(['Los dos líderes se turnan. Cada nombre suena distinto en cada boca.']);
    await G.say(RLUP(), RT(['Tú eres la nueva promesa de Aurelio. Te diré algo que él no te dirá:', 'si alguna vez tengo que apagar ese faro para que nadie quede atrapado en una sola senda, lo apagaré. Aunque haya gente que la pida.'],
      ['Tú eres la nueva promesa de Vesna. Te diré algo que ella no te dirá:', 'si alguna vez tengo que mostrar una senda a todos para que nadie se pierda, lo haré. Aunque haya quien quiera abandonarla.']));
    await G.say('REME', ['Cien años... y es la primera vez que leemos juntos.']);
    await nar(['Reme saca un lápiz. Tacha el nombre de una mujer de la lista de la Luz y lo escribe también en la de la Sombra.', 'Un guardia le sujeta la muñeca.']);
    await G.say('GUARDIA', ['¡Señora! No se puede escribir en la piedra.']);
    await G.say('REME', ['Era mi abuela. Nació en vuestra orilla, se casó en la suya y murió intentando volver a casa.', 'A ver en qué mitad de la piedra os cabe eso.']);
    await nar(['Nadie responde. El guardia la suelta despacio.', ECO() + ' tiembla y mira fijamente hacia el faro, como si oyera algo debajo.']);
    await G.say('REME', ['Los ecos oyen cosas que nosotros no. Hazle caso.']);
    Shake.start(5, 1.2); sfx('boom');
    await wait(0.4);
    setST(20); World.refreshDyn(); World.refreshNpcs();
    await nar(['Un crujido recorre el puerto. ¡Ha cedido un apoyo del Puente Bajo!', 'Nadie muere, pero el último transbordador queda atrapado al otro lado.']);
    await nar(['Los técnicos del puerto inspeccionan los cimientos: la crecida ha abierto una grieta en el dique de la guerra.',
      'Quedan tres días antes de la marea más alta. Se puede evacuar la cuenca a tiempo... si los dos bandos acuerdan un itinerario y comparten los barcos.']);
    await G.say('IVO', ['Y ya están discutiendo sobre los legendarios, claro...', capi(profLong()) + ' nos llama al Archivo común, al este de la plaza. ¡Vamos!']);
    await G.say('REME', ['Id vosotros. Yo me quedo un rato con ella.']);
    Music.play(World.map.music);
    Game.save.lastHeal = { map: 'villa', x: 20, y: 23 };
    Game.write();
  },
  async reme() {
    const s = ST();
    if (s < 20) return G.say('REME', ['He venido antes de tiempo: el homenaje es dentro de unas semanas.', 'Cien años... y será la primera vez que leamos juntos. Quiero estar aquí cuando pase.']);
    if (s < 80) return G.say('REME', ['Mi abuela intentó volver a su casa cuando los puentes aún estaban cerrados.', 'Cada vez que alguien cierra un paso, alguien se queda al otro lado.']);
    return G.say('REME', ['Dejad sitio en la placa.', 'Siempre viene otra familia.']);
  },
  async profArchivo() {
    const s = ST();
    if (s === 20) return Story.encargo();
    if (s === 22) return Story.volverEncargo();
    const r = await G.ask(PROF(), ['¿Necesitas algo?'], ['Curar equipo', 'Reserva de ecos', 'Consejo', 'Nada']);
    if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: 'archivo', x: 7, y: 7 }; await G.say(PROF(), ['Tus ecos están listos.']); }
    if (r === 1) await Scenes.run(new ReserveScene());
    if (r === 2) await G.say(PROF(), [storyHint()]);
  },
  async encargo() {
    await G.say(PROF(), RT(
      ['Necesitamos saber cuánta gente hay que evacuar. Te encargo un censo.', 'Con él calcularemos qué ruta salvaría más vidas.', 'Empieza por las Galerías del Dique, al sureste del puerto: allí están los almacenes viejos.'],
      ['El mapa oficial da por cerradas varias salidas de la cuenca. No me lo creo.', 'Recorre las Galerías del Dique, al sureste del puerto, y comprueba qué salidas siguen abiertas.']));
    await G.say('IVO', ['Yo también voy... ¡pero no pienses que te voy a dejar ir delante!']);
    setST(21); World.refreshNpcs(); Game.write(true);
  },
  async galerias() {
    if (ST() !== 21) return G.say('VECINA', [ST() < 50 ? 'Gracias por apuntarnos. Por fin existimos en algún papel.' : 'El agua se llevó los almacenes. Nos sacaron a tiempo.']);
    await nar(['Al fondo de la galería, entre cajas y sacos, hay luz. Y voces.']);
    await G.say('VECINA', ['¿Vienes del puerto? Aquí vivimos seis familias desde la última crecida.', 'En los papeles esto son almacenes. Nadie viene a contarnos: el censo solo cuenta mercancía.']);
    await nar(RT(['Miras tu censo. En la columna de "almacenes" pone: sacos de grano, redes, barriles. Ni una sola persona.'],
      ['La salida que el mapa da por cerrada está abierta... y la usa gente que el mapa no cuenta.']));
    const c = await G.ask('', 'Solo cabe una lista en la primera barca. ¿A quién pones primero?', ['A las familias con niños', 'A los mayores y enfermos', 'Por orden de llegada']);
    Game.save.censo = ['ninos', 'mayores', 'orden'][c];
    await G.say('VECINA', [['Los críos primero. Bien. Pero no te olvides de los demás.', 'Los mayores primero... Mi madre te lo agradecerá. Yo esperaré.', 'Por orden. Es justo. Aunque lo justo no siempre es lo que salva.'][c]]);
    setST(22); Game.write(true);
    await nar(['Vuelve al Archivo común y cuéntaselo a ' + profLong() + '.']);
  },
  async volverEncargo() {
    await G.say(PROF(), ['¿Familias viviendo en los almacenes?', RT('Desde el otro laboratorio, Nadir ha encontrado lo mismo: salidas "cerradas" que la gente sigue usando.', 'Iria acaba de llegar a lo mismo con su censo: ni una persona en los almacenes, según los papeles.'), 'El mismo problema, visto desde extremos opuestos.']);
    await G.say('IVO', ['Si no están en la lista, no estarán en ninguna ruta.']);
    await G.say(PROF(), ['Hay que llevar esta lista a la oficina del puerto de la otra orilla.', 'El Puente Bajo está cortado: cruza por el puente de servicio, el del este del río.', 'Ivo, tú quédate a ayudar con los heridos del puente.']);
    setST(23); Game.write(true);
  },
  async puenteServicio() {
    Shake.start(4, 0.8); sfx('boom');
    await nar(['Detrás de ti, una junta del puente de servicio cede con un chasquido.']);
    setST(30); World.refreshDyn();
    World.player.dir = 'down';
    await G.say('IVO', ['¡' + ME() + '! ¿Estás bien?', 'Yo me quedo en esta orilla con los heridos. ¡Busca ayuda ahí y espera al amanecer!'], { lejos: true });   // te grita desde el otro lado del puente roto
    await chapterCard(3);
    await nar(['Cae la noche. Para conseguir ayuda en esta orilla, tendrás que ir al comedor del puerto.']);
    Game.save.lastHeal = { map: 'villa', x: 15, y: 7 }; Game.write(true);
  },
  // ------------------------------------------------ CAPITULO 3 · Una puerta con dos placas
  async comedor() {
    await nar(['En la entrada del comedor hay una caja llena de insignias. Para que te ayuden, debes dejar la tuya.', 'Dejas tu insignia en la caja. Dentro huele a sopa.', 'Dos hermanas mayores discuten junto a la olla.']);
    await G.say('CORA', ['¡El cucharón lo tenía yo!']);
    await G.say('LENA', ['¡Lo dejaste en el fregadero, como siempre!']);
    sfx('encounter');
    await nar(['Por los altavoces llega el aviso: "Evacuación de la cuenca. Repito: evacuación de la cuenca".', 'Las dos se ponen en pie a la vez. Solo entonces lo ves: Cora lleva el broche de la Luz. Lena, el de la Sombra.']);
    await G.say('CORA', ['Hace cien años, nuestra bisabuela siguió una ruta de Aurevía. Salió con sus dos hijas en el último carro.', 'Su marido estaba río abajo buscando a su hermano. Los soldados de la Luz cerraron el paso detrás del carro. Él nunca volvió.']);
    await G.say('LENA', ['Años después del armisticio, con los puentes aún cerrados, ella murió intentando cruzar de vuelta a aquella casa.']);
    await G.say('CORA', ['Yo guardo la ficha del carro que salvó a las niñas.']);
    await G.say('LENA', ['Y yo, la llave de la casa a la que todos intentaban volver. Está junto a los almacenes de tu orilla. Aún vivo en ella.']);
    await nar(['Les cuentas lo que ha pasado en el monumento.']);
    await G.say('LENA', ['¿Reme? Es prima de nuestra madre.', 'Esa mujer de la piedra era su abuela. Y nuestra bisabuela. Se llamaba Alma.']);
    if (isLuz()) await G.say('LENA', ['Faltan tres familias en el censo de la Cuenca Baja, al oeste de esta orilla.', 'Solo abrirán si llamo yo. Acompáñame.']);
    else await G.say('CORA', ['En la Cuenca Baja, al oeste de esta orilla, hay una casa de cuidados.', 'Mañana hay que sacar a todos de allí y aún no saben por dónde. Ayúdame a ensayar la salida.']);
    setST(31); World.refreshNpcs(); Game.write(true);
  },
  async comedorCharla(who) {
    const s = ST(), name = who === 'cora' ? 'CORA' : 'LENA';
    if (s >= 31 && s < 80) {
      const r = await G.ask(name, ['¿Quieres descansar un rato? Hay sopa y mantas para tus ecos.'], ['Descansar', 'No, gracias']);
      if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: 'comedor', x: 7, y: 7 }; Game.write(true); await G.say(name, ['Come algo. Nadie sale de aquí con hambre.']); }
      return;
    }
    if (s >= 80) return G.say(name, who === 'cora' ? ['Mi ficha y su llave. Nunca habían estado tan cerca.'] : ['Mi llave todavía gira. Lo que falta es la puerta.']);
  },
  async familia(i) {
    const NOMBRES = [['Marta', 'Marta y sus nietos'], ['Joan y Dolo', 'Joan y Dolo, con su perro'], ['los Pardo', 'los cinco Pardo']];
    if (!(ST() === 31 && isLuz())) return G.say('', ['Una casa con las ventanas cerradas. Nadie responde.']);
    if (Game.flag('fam' + i)) return G.say('', ['Esta familia ya está en la lista.']);
    await nar(['Llamas a la puerta. Nadie abre.']);
    await G.say('LENA', ['¡' + NOMBRES[i][0] + '! ¡Soy Lena, la de la llave! Abre, que viene el agua.']);
    sfx('door');
    await nar(['La puerta se abre. Salen ' + NOMBRES[i][1] + '. Apuntas sus nombres en el censo.']);
    Game.setFlag('fam' + i);
    if ([0, 1, 2].every(k => Game.flag('fam' + k))) {
      await G.say('LENA', ['Las tres. Ahora sí están en la lista.', 'Volvamos al comedor.']);
      setST(32); World.refreshNpcs();
    }
    Game.write(true);
  },
  async cuidados() {
    if (!(ST() === 31 && !isLuz())) return G.say('', [ST() >= 50 ? 'La casa de cuidados está vacía. Todos salieron a tiempo.' : 'La casa de cuidados de la Cuenca Baja. Hay luz en las ventanas.']);
    await nar(['Dentro, Cora reúne a los residentes junto a la puerta.']);
    await G.say('CORA', ['Mañana saldremos todos juntos. Hoy solo ensayamos.']);
    await G.ask('', 'Les explicas las cuatro salidas posibles. ¿Por cuál empiezas?', ['El vado del norte', 'La pasarela', 'El camino alto', 'El puerto']);
    await G.say('RESIDENTE', ['No necesito cuatro caminos.', 'Dime por cuál vas tú. No quiero hacer este tramo solo.']);
    await nar(['Le das la mano. Hacéis el tramo juntos, despacio, hasta la pasarela. ' + ECO() + ' camina a vuestro lado sin apartarse.']);
    await G.say('CORA', ['Mañana haremos lo mismo. Volvamos al comedor.']);
    setST(32); World.refreshNpcs(); Game.write(true);
  },
  async noche() {
    await nar(['Pasas la noche en el comedor, entre mantas prestadas. Cora y Lena se turnan para vigilar la radio.', ECO() + ' duerme pegado a ti, inquieto, con las orejas hacia el faro.']);
    Game.healAll();
    await nar(['Al amanecer, alguien golpea la ventana.']);
    await G.say('IVO', ['¡' + ME() + '! He venido en una barca del otro equipo. Nos la han dejado sin preguntar nada.', 'El Archivo común ha abierto los legajos de la guerra. Nos esperan allí.']);
    await fadeSwap(async () => { World.load('villa', 22, 15, 'down'); }, 2);
    setST(40);
    await chapterCard(4);
    await G.say('IVO', ['Vamos al Archivo. Desde hoy el puerto deja cruzar en barca entre las dos orillas.']);
    Game.save.lastHeal = { map: 'villa', x: 20, y: 23 }; Game.write();
  },
  // ------------------------------------------------ CAPITULO 4 · La prueba del faro
  async archivo() {
    Music.play('faro');
    await nar(['Sobre la mesa del Archivo común hay dos cuadernos abiertos, firmados el último día de la guerra.']);
    await G.say('PROF. IRIA', ['Este es el sello de la Luz. Auténtico.']);
    await G.say('PROF. NADIR', ['Y esta es la copia de la Sombra. También.']);
    await G.say(PROF(), ['Los legajos se guardan sellados desde el armisticio. Solo se abren con el permiso de los dos laboratorios... o ante una emergencia declarada en la cuenca.', 'La grieta del dique ha activado ese permiso. Y dentro están los compases de las campanas.', 'Sin ellos, nadie ha podido despertar a los ecos en cien años.']);
    await G.say(RPROF(), ['Los legendarios perciben las decisiones de personas y criaturas. Por eso vuestros ecos están tan nerviosos estos días.', 'Aurevía ilumina el camino con menos muertes entre los que Umbroscén mantiene abiertos.', 'Umbroscén revela las alternativas descartadas. Y el pulso de Aurevía permite conservar una referencia común entre todas ellas.']);
    await G.say(PROF(), ['Hace un siglo, los dos bandos forzaron a los ecos a imponerse uno sobre otro a través del faro.', 'Agotados, los legendarios se retiraron juntos al sueño cuando los dos fareros soltaron los mandos. Así acabó la guerra.', 'El daño a las familias sobrevivió a la tregua.']);
    await nar(['LAS REGLAS DEL FARO, según los cuadernos:',
      '1. El faro amplifica la señal de cada eco. Cada campana tiene un mando, y quien lo sostiene es su farero. Un regulador fija hasta dónde llega la señal.',
      '2. Lo que la señal ya ha tocado no se suelta al reducir el alcance. Mientras el eco siga despierto, quien la sintió sigue bajo su efecto.',
      '3. Un eco despierto solo se calma al oír el pulso de su contraparte. Cuando los dos se oyen, el equilibrio recorre el mismo rastro que dejó la primera señal.',
      '4. Para dormirlos, con los pulsos acompasados, los dos fareros sueltan los mandos a la vez.',
      '5. Las señales cambian los caminos que se perciben, pero no el tacto: una mano o una cuerda siguen siendo las mismas para todos.']);
    await G.say(RPROF(), ['Hay una prueba: una sola señal, limitada al patio del faro. Funcionó.', 'Aun cuando dos testigos discrepaban sobre lo que veían, los dos pudieron seguir la misma cuerda.', 'Nunca probaron qué pasaría con un eco despierto conectado a toda la cuenca.']);
    await G.say('IVO', ['Entonces hagamos una evacuación normal. Sin faro.']);
    await nar(['La evacuación ordinaria se pone en marcha: Cora prepara el convoy, Lena recorre los almacenes y el puerto abre las barcas.']);
    await G.say(LUP(), [RT('Prepararemos también el despertar de Aurevía, por si el dique cede antes de tiempo.', 'Prepararemos también el despertar de Umbroscén, por si el dique cede antes de tiempo.'), ME() + ', ¿estás conmigo?']);
    const a = await G.ask('', '¿Apoyas preparar el despertar?', ['Apoyarlo', 'Oponerme, como Ivo']);
    Game.save.apoyo = a === 0;
    if (a === 0) {
      await G.say(LUP(), ['Gracias. Llevarás el compás.']);
      await G.say('IVO', ['No estoy de acuerdo.', '...Pero no me voy. Alguien tendrá que contar las barcas.']);
    } else {
      await G.say('IVO', ['Gracias. No me apetecía ser el único.']);
      await G.say(LUP(), ['Lo apunto. Y lo respeto.', 'Pero lo prepararemos igual. Y te necesito con el compás: eres quien mejor lo ha leído.']);
      await nar(['Ivo se queda. Tú también.']);
    }
    await nar([capi(rivalF().la) + ' acepta colaborar en la evacuación... y se niega a poner en marcha el faro.']);
    setST(41); Game.write(true);
    await chapterCard(5);
    Shake.start(5, 1.5); sfx('boom');
    await nar(['El agua entra por la grieta antes de la pleamar.', 'Aún quedan vecinos en los almacenes, y un convoy de personas dependientes espera en la plaza. No hay barcos para los dos grupos a la vez.']);
    await G.say(LUP(), [RT('Nos vemos en el faro. Despertaremos a Aurevía para guiar el convoy por terreno firme y liberar las barcas para los almacenes.', 'Nos vemos en el faro. Despertaremos a Umbroscén para encontrar vados hacia los almacenes y dejar las barcas al convoy.'), 'Yo sostendré el mando. Tú llevarás el compás.']);
    setST(50); World.refreshNpcs(); Game.write(true);
    await nar(['El faro viejo está en el cabo, al este del puerto. ' + capi(rivalF().la) + ' vigila la entrada.']);
  },
  // ------------------------------------------------ puerta del faro (en el patio)
  async faroDoor() {
    const s = ST();
    if (s < 50) return G.say('', ['La puerta del faro está cerrada con un cordón desde el armisticio.']);
    if (s < 71 || (s >= 75 && s < 80)) { sfx('door'); World.warp('fortaleza', 9, 22, 'up'); return; }
    if (s < 75) {
      const r = await G.ask('IVO', ['El cordón del santuario sigue puesto. Se levantará dentro de seis días.', '¿Esperamos?'], ['Esperar seis días', 'Todavía no']);
      if (r !== 0) return G.say('IVO', ['Vale. Si quieres entrenar, ve a Cala Brisa, a la Forja Brasa o al Risco Alto. Y en el puerto aún quedan escombros que apartar.']);
      await chapterCard('7b');
      setST(75); Game.write(true);
      await fadeSwap(async () => { World.load('fortaleza', 9, 6, 'up'); }, 2);
      await Story.umbral();
      return;
    }
    return G.say('', ['El faro vuelve a servir de baliza para los barcos. Las campanas, sin badajos, quedan en silencio.']);
  },
  // ------------------------------------------------ CAPITULOS 5 y 6 (en el santuario)
  async cap5() {
    World.player.dir = 'up';
    const L = LUP(), RL = RLUP(), luzRival = RCAST().leader === 'aurelio';
    await nar(['En el santuario, bajo el faro, descansa la pareja. Dos campanas, un mando para cada una... y en el centro, el regulador.', ECO() + ' se pega a tus piernas. Tiembla.']);
    if (isLuz()) {
      await nar(['Vesna se interpone ante el regulador.']);
      await G.say(RL, ['Sé lo que pasó la última vez que alguien cerró una puerta detrás de un carro.', 'No te estoy pidiendo que apagues el faro. Te estoy pidiendo que lo dejes en el patio.']);
    } else {
      await nar(['Aurelio te corta el paso al regulador.']);
      await G.say(RL, ['Si los guías se separan en mitad de la crecida, nadie encontrará a nadie.', 'No voy a dejar que abras ese alcance.']);
    }
    let convinced = false;
    if (!Game.save.regulador) {
      const m = await G.ask('', '¿Qué haces?', ['Luchar', 'Intentar convencer']);
      if (m === 1) {
        const opts = RT(['«Lo dejaremos en el patio primero. Te lo prometo.»', '«Aurevía sabe lo que hace.»', '«Esto no es asunto tuyo.»'], ['«Seguiremos la cuerda del ensayo. Nadie se soltará.»', '«Cada uno encontrará su camino.»', '«Esto no es asunto tuyo.»']);
        const arg = await G.ask('', '¿Qué le dices?', opts);
        if (arg === 0) {
          convinced = true;
          await G.say(RL, RT(['...El patio. Te tomo la palabra, ' + ME() + '.', 'Si sale mal, no será por no haberlo dicho.'], ['...La cuerda. Te tomo la palabra, ' + ME() + '.', 'Si sale mal, no será por no haberlo dicho.']));
          await nar([RLID() + ' se aparta del regulador.']);
        } else await G.say(RL, ['Eso es justo lo que me da miedo.', 'Entonces tendrás que pasar por encima de mí.']);
      }
      Game.save.regulador = convinced ? 'convencido' : 'combate'; Game.write(true);
    } else convinced = Game.save.regulador === 'convencido';
    if (!convinced) {
      const T = luzRival ? [['lumi', 39], ['salpico', 39], ['ojisa', 39], ['copalpin', 39], ['brisin', 40], ['lumbrelo', 43]] : [['murci', 40], ['sombrin', 40], ['musguin', 39], ['canofidio', 39], ['tintajo', 40], ['velisco', 44]];
      const res = await World.battle({ kind: 'boss', enemy: { name: RLID(), pal: rivalF().leaderPal, portrait: RCAST().leader, team: team(T), diff: 2,
        intro: '¡' + RLID() + ', líder ' + rivalF().dela + ', defiende el regulador!', defeat: luzRival ? 'Entonces... que la luz de Aurevía no se vuelva una jaula.' : 'Entonces... que nadie se quede solo en su camino.', money: 3500 }, music: 'boss', bg: 'fortress' });
      if (!res.win) return;
    }
    Music.play('epica');
    await G.say(L, ['Ahora. Yo sostengo el mando. Marca tú el compás.']);
    await nar(['Tocas la campana con el compás del archivo.']);
    sfx('evolve'); Shake.start(3, 1.5);
    Game.setFlag('show_' + myF().legend); setST(51); World.refreshNpcs();
    await wait(0.8);
    await nar(['La campana vibra. ' + LEG() + ' abre los ojos.', ECO() + ' suelta un gemido largo, como si le doliera la luz.']);
    await nar(RT(['El primer tramo funciona: la senda de Aurevía guía al convoy por terreno firme y las barcas quedan libres para los almacenes.', 'Entonces un desprendimiento corta la ruta más adelante.'],
      ['El primer tramo funciona: Umbroscén revela un vado y salen las primeras familias.', 'Entonces llega por radio que hay más gente río arriba.']));
    await G.say(L, ['Hay que ampliar la señal a toda la cuenca.']);
    if (convinced) await G.say(RL, [RT('¡' + ME() + '! Me prometiste el patio.', '¡' + ME() + '! Me prometiste la cuerda.')]);
    await nar([LID() + ' pone la mano en el regulador y te mira.']);
    const c = await G.ask('', '¿Qué le dices?', ['«Hazlo»', RT('«Espera, falta gente en el recuento»', '«Espera, no sabemos qué pasa a esa escala»')]);
    Game.save.eleccion = c === 1 ? 'espera' : 'hazlo';
    if (c === 1) await nar([LID() + ' duda un segundo. ' + RT('Por la radio llega que el convoy está atrapado.', 'Por la radio llegan más nombres río arriba.'), 'Amplía igualmente la señal a toda la cuenca.']);
    else await nar([LID() + ' asiente y gira el regulador hasta el final.']);
    await nar(['Una campana vibra. A su lado, la otra sigue inmóvil.']);
    setST(60); Game.write(true);
    // ---- capitulo 6
    await chapterCard(6);
    Music.play('triste');
    if (isLuz()) await nar(['Durante un minuto todo sale bien. Cada persona que ve la senda escoge el mismo paso elevado.', 'Sin Umbroscén, los caminos que dejan de tomarse desaparecen de la percepción de Aurevía. El legendario calcula sobre un conjunto cada vez menor, hasta que solo queda el puente.', 'Incluso quienes quieren retroceder dejan de reconocer la entrada a las calles laterales. La fila se detiene.', 'Al otro lado de una verja abierta, un niño oye a su madre y es incapaz de encontrar por dónde llegar a ella.']);
    else await nar(['Durante un minuto todo sale bien. Cada guía ve el vado que podría abrirse si tomara una decisión distinta.', 'Sin la referencia de Aurevía, esas alternativas se superponen. Cora ve al primer barquero atracar a su izquierda; el barquero la ve esperar a la derecha.', 'Los dos avanzan, convencidos de acercarse, y el agua empieza a pasar entre ellos.', 'Los caminos siguen ahí. Lo que se pierde es la posibilidad de señalar el mismo a otra persona.']);
    await nar(['¡' + ECO() + ' se suelta de tu lado! Corre escaleras arriba hacia la cuenca y no responde a tu voz.']);
    await nar(['El equipo devuelve el regulador al patio en cuanto lo comprende. La expansión se detiene...', '...pero, como avisaban los cuadernos, quienes ya sintieron la señal siguen dentro de ella mientras el eco esté despierto. Y el eco responde al miedo de los que buscan salida.']);
    if (convinced) await G.say(RL, ['Te creí.']);
    if (isLuz()) { await nar(['Aurelio se quita el broche y habla por la radio.']); await G.say(L, ['Me avisasteis de que el recuento no incluía los almacenes. Di la orden igual.', 'La senda solo enseñaba a quienes ya estaban en la fila.']); }
    else { await nar(['Vesna abre su canal de radio.']); await G.say(L, ['Les prometí que podrían elegir. Ni siquiera pueden encontrarse.', 'Yo abrí el alcance.']); }
    await G.say('IVO', ['Aquí Ivo, desde el faro. Seguimos dentro: ' + LID() + ', ' + RLID() + ', ' + ME() + ' y yo.', 'Lo que ha pasado tiene nombres. Estos son los nuestros.']);
    setST(70); Game.write(true);
    // ---- capitulo 7: el rescate se juega
    await chapterCard(7);
    await nar(['La salida nace de lo que aprendiste en la otra orilla... y de la última regla de los cuadernos: el tacto no cambia.']);
    await Story.startRescue();
  },
  // ------------------------------------------------ CAPITULO 7 · rescate jugable
  async startRescue() {
    ['v1', 'v2', 'v3', 'nino', 'eco', 'r1', 'r2', 'r3'].forEach(k => Game.setFlag('rs_' + k, false));
    [1, 2, 3].forEach(k => Game.setFlag('gh' + k, false));
    World.setFollowers([]);
    await fadeSwap(async () => { World.load('rescate', isLuz() ? 11 : 11, isLuz() ? 16 : 13, 'up'); World.setFollowers([]); }, 2);
    if (isLuz()) await G.say('LENA', ['¡Dadme la mano! ¡Y el de al lado, que le dé la suya!', ME() + ', no te fíes de lo que ves: la senda solo te enseña el puente. Las calles siguen ahí, en la niebla.', 'Coge a los que están en la fila, busca al niño de la verja (a la derecha) y sal por la calle lateral de la izquierda. Su madre espera allí.']);
    else await G.say('CORA', ['¡Agarraos a la cuerda! ¡No la soltéis aunque veáis otro camino!', ME() + ', lleva a los residentes contigo por la cuerda hasta el barquero del muelle.', 'Si ves un vado que se abre de golpe, desconfía.']);
    await nar(['Y en algún lugar, ahí fuera, está ' + ECO() + '.']);
  },
  async rescueJoin(id, name, pal, lines, img) {
    await G.say(name, lines);
    await nar(['Le das la mano. Se agarra fuerte.']);
    Game.setFlag('rs_' + id); World.addFollower({ pal, img, name });
    World.refreshNpcs();
  },
  async rescueEco() {
    const e = starterEco();
    await nar([ECO() + ' está agazapado, temblando. No te reconoce por la voz.', 'Le pones la mano en la cabeza, como el primer día en el laboratorio.']);
    sfx('heal');
    await nar(['...Te huele la mano. Te reconoce.', ECO() + ' vuelve contigo.']);
    Game.setFlag('rs_eco'); if (e) World.addFollower({ eco: e, name: ECO() });
    World.refreshNpcs();
  },
  async ghost(i) {
    sfx('whoosh');
    await nar(['Te acercas al barquero... y se desvanece. Era otro camino: uno de los que no se tomaron.']);
    Game.setFlag('gh' + i); World.refreshNpcs();
    if (World.followers.length) await G.say('RESIDENTE', ['¡Volvamos a la cuerda!']);
  },
  async rescueGoal() {
    const missing = RESC_NEED().filter(k => !resc(k));
    if (missing.length) {
      if (isLuz()) return G.say('MADRE', [missing.includes('nino') ? '¡Mi niño! ¿Lo has visto? Estaba junto a la verja, a la derecha de la avenida...' : 'Aún falta gente en la fila. ¡Y tu eco! ¿Dónde está tu eco?']);
      return G.say('BARQUERO', [missing.includes('eco') ? '¿Y tu eco? No me iré sin él.' : 'Aún quedan residentes en la plaza. Tráelos por la cuerda.']);
    }
    if (isLuz()) { await nar(['La cadena de manos llega a la salida lateral.', 'El niño suelta tu mano y corre. La cadena termina en la de su madre.']); await G.say('MADRE', ['Gracias. Gracias...']); }
    else { await nar(['El barquero tiende la mano al primero de la cuerda. Uno a uno, suben todos.', 'Vuelve a haber un punto de encuentro que todos pueden tocar.']); await G.say('BARQUERO', ['Todos dentro. ¡Vamos!']); }
    await nar(['Los dos grupos llegan a terreno alto con tiempo para una última travesía.']);
    await Story.segundaCampana();
  },
  async segundaCampana() {
    const RL = RLUP();
    World.setFollowers([]);
    await fadeSwap(async () => { World.load('fortaleza', 9, 4, 'up'); }, 2);
    Music.play('epica');
    await G.say('IVO', ['Yo me quedo con el regulador, bloqueado en el patio. No hace falta más.', 'Si los dos ecos se oyen, el equilibrio viajará por el rastro de la primera señal.']);
    await nar(['Conduces a ' + RLID() + ' hasta la segunda campana. Ahora es su farero.']);
    await G.say(RL, ['He traído mi compás del archivo.', Game.save.regulador === 'convencido' ? 'Te creí una vez. Te creeré otra. Marca tú el ritmo.' : 'Marca tú el ritmo. Yo me ajusto al tuyo.']);
    sfx('evolve'); Shake.start(3, 1.2);
    Game.setFlag('show_' + rivalF().legend); World.refreshNpcs();
    await wait(0.8);
    await nar([RLEG() + ' abre los ojos. Los dos ecos se oyen.', 'Marcas el ritmo para las dos campanas. Tu antiguo adversario escucha... y se ajusta al tuyo.', 'Mientras los dos ecos se oyen, los vecinos recuperan la orientación y las alternativas.']);
    await G.say('IVO', ['...Aviso del último barquero. Todos fuera.', '¡Ahora!']);
    await nar(['Los dos fareros, ' + LID() + ' y ' + RLID() + ', sueltan los mandos a la vez.', 'Los pulsos se apagan y los dos legendarios se duermen.']);
    Game.setFlag('show_leg_luz', false); Game.setFlag('show_leg_sombra', false);
    setST(71); Game.save.lastHeal = { map: 'villa', x: 20, y: 23 }; Game.write(true);
    await fadeSwap(async () => { World.load('villa', 24, 28, 'up'); }, 3);
    Music.play('triste');
    await nar(['Al salir el sol, el puerto ya no es el mismo.', 'La crecida se ha llevado los almacenes, parte de la plaza... y la casa de la llave de Lena.', 'Nadie quedaba dentro.']);
    await G.say('IVO', ['Hay que desmontar el regulador. Hasta que la última pieza no salga del faro, el santuario quedará acordonado: seis días.', 'Aprovechemos para ayudar a desescombrar... y para entrenar. Dicen que el temporal también ha golpeado Cala Brisa, y que la Caldera Roja ruge más que nunca.', 'Cuando quieras, búscame en el patio del faro.']);
    Music.play(World.map.music);
  },
  // ------------------------------------------------ tareas con ecos: apartar escombros
  async rubble(n) {
    const d = n.def, team = Game.save.team.filter(e => e.hp > 0);
    if (!team.length) return G.say('', ['Tus ecos están demasiado cansados para mover escombros.']);
    const pick = team.slice().sort((a, b) => calcStats(b).atk - calcStats(a).atk)[0], els = ecoEls(pick), nm = ecoName(pick);
    const how = els.some(t => ['TIERRA', 'ACERO', 'ARENA', 'DRAGON'].includes(t)) ? nm + ' empuja los cascotes como si fueran ramitas.'
      : els.some(t => ['AGUA', 'HIELO'].includes(t)) ? nm + ' arrastra el barro con agua hasta despejar el paso.'
      : els.some(t => ['VIENTO', 'VOLADOR'].includes(t)) ? nm + ' levanta los cascotes ligeros con ráfagas de aire.'
      : els.some(t => ['FUEGO', 'RAYO', 'LUZ'].includes(t)) ? nm + ' seca el barro y abre una grieta entre las piedras.'
      : nm + ' aparta las piedras una a una, con paciencia.';
    const r = await G.ask('', 'Un montón de escombros bloquea el paso. ¿Pedir ayuda a ' + nm + '?', ['Sí', 'No']);
    if (r !== 0) return;
    sfx('fx_TIERRA'); Shake.start(2, 0.3);
    await nar([how]);
    Game.setFlag('rb_' + d.id); World.refreshNpcs();
    if (d.reward) { Game.addItem(d.reward); sfx('coin'); await nar(['Debajo había ' + ITEMS[d.reward].n + '. ¡Te lo quedas!']); }
    Game.write(true);
  },
  // ------------------------------------------------ CAPITULO 7 (cont.) · La ultima campana
  async umbral() {
    World.player.dir = 'up';
    const RL = RLUP(), luzRival = RCAST().leader === 'aurelio';
    Music.play('epica');
    if (!Game.flag('umbral_met')) {
      await nar(['Seis días después, la víspera de la audiencia, se levanta el cordón del santuario.']);
      await G.say(RL, ['Sellemos la puerta con los dos ecos dentro.', 'Que nadie pueda volver a usarlos.']);
      await nar(['Tú quieres dejarles una salida.']);
      await G.say('IVO', ['Mientras discutís, me llevo los badajos de las campanas.', 'Sin ellos, nadie podrá volver a obligarles a despertar.']);
      Game.setFlag('show_leg_luz'); Game.setFlag('show_leg_sombra'); World.refreshNpcs();
      await wait(0.6);
      await nar(['Desde dentro se oyen dos pasos distintos. Los ecos han descansado y se acercan por voluntad propia.', 'Se detienen en el umbral... y no cruzan. ' + ECO() + ' se adelanta un paso y los mira sin miedo.']);
      Game.setFlag('umbral_met'); Game.write(true);
    }
    await G.say(RL, ['Si abrimos, mañana vendrán otros con nuestros broches.', 'Enséñame cómo vas a proteger esta puerta.']);
    // ajustado por simulacion: ~25% de victorias de la IA llegando al nivel 40
    const T = luzRival ? [['lumi', 58], ['alborico', 58], ['vitrolin', 58], ['perlafoca', 59], ['albor', 60], ['lumbrelo', 63, 3]] : [['sombrin', 59], ['tiznince', 59], ['ecolin', 59], ['fosfin', 60], ['canofidio', 61], ['velisco', 64, 3]];
    const res = await World.battle({ kind: 'final', enemy: { name: RLID(), pal: rivalF().leaderPal, portrait: RCAST().leader, team: team(T), diff: 2,
      intro: 'Ante el umbral, ' + RLID() + ' te desafía. Los dos ecos miran en silencio.', defeat: '...Así protegerías la puerta. Con alguien a cada lado.', money: 5000 }, music: 'legendario', bg: 'fortress' });
    if (!res.win) return;
    Game.setFlag('umbral_won'); World.refreshNpcs(); Game.write(true);
    await nar(RT(['Durante el combate, Umbroscén te mostraba pasos que no veías... y Aurevía te devolvía la referencia.'], ['Durante el combate, Aurevía señalaba dónde estabas... y Umbroscén te enseñaba un segundo paso.']));
    await nar([RLID() + ' llama a ' + RLEG() + ' y le abre paso. ' + RLEG() + ' se marcha por la verja.']);
    Game.setFlag('show_' + rivalF().legend, false); World.refreshNpcs();
    await G.say('IVO', ['La verja está abierta del todo. ' + LEG() + ' puede irse si quiere.']);
    await Story.legend();
  },
  // hablar con el legendario (o justo despues del combate final)
  // En el umbral tu legendario todavia no se une: se va a su tierra y te espera hasta que ganes la ultima medalla.
  // Entonces (antes de la Liga) puedes ir a buscarlo: ofrecerle la mano o pedirle un combate (js/region_luzsombra.js).
  async legend() {
    if (!(ST() === 75 && Game.flag('umbral_won'))) return;
    const f = myF();
    await nar(RT(['Aurevía ilumina el camino hasta tu mano... y se detiene a un paso.'], ['Umbroscén recorre las dos salidas... y se detiene a un paso de ti.']));
    await nar([LEG() + ' te mira largo rato. Ha visto tu valor ante el umbral.', 'Pero todavía no. Quiere ver hasta dónde llegas.', LEG() + ' cruza la verja, hacia ' + (f.legend === 'leg_luz' ? 'el Santuario del Alba' : 'el Soto Umbrío') + '.']);
    await G.say('IVO', ['¿Lo has visto? No se ha ido de ti: te está esperando.', 'Mi abuela decía que los guías eligen a quien ha recorrido el camino entero.', 'Gana la última medalla y ve a buscarlo. Yo... tengo algo pendiente. Ya nos veremos.']);
    Game.setFlag('show_' + f.legend, false); Game.setFlag('leg_espera'); World.refreshNpcs();
    setST(80); Game.write();
    await chapterCard(8);
    await fadeSwap(async () => { World.load('comedor', 7, 7, 'up'); }, 2);
    await Story.audiencia();
  },
  // ------------------------------------------------ CAPITULO 8 · Despues del agua
  async audiencia() {
    const RL = RLUP(), s = Game.save;
    Music.play('triste');
    await nar(['Una semana después de la crecida se celebra la audiencia en el comedor.']);
    await G.say(LUP(), ['Entrego el registro completo de la orden.', 'Dejo el mando operativo mientras la asamblea investiga.']);
    await nar(['Te toca declarar.']);
    const yo = [];
    yo.push({ ninos: 'En el censo apunté primero a las familias con niños.', mayores: 'En el censo apunté primero a los mayores y enfermos.', orden: 'En el censo apunté a todos por orden de llegada.' }[s.censo] || 'Hice el censo de los almacenes.');
    yo.push(s.apoyo === false ? 'Me opuse a preparar el despertar. Y aun así llevé el compás.' : 'Apoyé preparar el despertar.');
    if (s.regulador === 'convencido') yo.push('Convencí a ' + RLID() + ' de que se apartara del regulador con una promesa que no se cumplió.');
    yo.push(s.eleccion === 'espera' ? 'Pedí que esperara. Y después seguí marcando el ritmo.' : 'Llevaba el compás de la primera campana. Yo le dije que lo hiciera.');
    await G.say(ME().toUpperCase(), yo);
    await G.say('IVO', ['Quiero que conste también el minuto en que funcionó.', 'Si lo borramos, será demasiado fácil decir que nadie sensato habría aceptado.']);
    await G.say(RL, RT(['Tardé en entregar a Iria la lista de refugios. Tenía miedo de que los cerraseis.'], ['Dejé los almacenes fuera de los primeros turnos. Me fié del censo.']).concat(s.regulador === 'convencido' ? ['Y me aparté del regulador porque creí una promesa. No me arrepiento de haberla creído.'] : ['Peleamos en el regulador. Ojalá hubiéramos hablado antes.']));
    await nar(['Lena ha pasado la semana durmiendo en el comedor. Su casa ya no está.']);
    await G.say('LENA', ['Cuando hagáis el acta, poned que mi llave todavía gira.', 'Lo que falta es la puerta.']);
    await G.say('CORA', ['Pido que cada barrio pueda solicitar una ruta guiada.']);
    await G.say('LENA', ['Y que quien necesite otra salida tenga un guía, una barca y un nombre en la lista.']);
    await nar(['Las dos reglas entran en el nuevo acuerdo del puerto.', 'El primer gasto se destina a alojar a las familias y a reparar el dique.', 'Los laboratorios publican los cuadernos y el registro de la crisis. El faro vuelve a servir de baliza para los barcos.', 'Las campanas, sin badajos, quedan en silencio.']);
    setST(85); Game.write(true);
    await fadeSwap(async () => { World.load('villa', 24, 28, 'up'); }, 2);
    await Story.placa();
  },
  async placa() {
    const s = Game.save;
    Music.play('triste');
    await nar(['Junto al monumento, Cora y Lena graban los dos apellidos de su bisabuela, Alma —la abuela de Reme—, en una sola placa.']);
    await G.say('CORA', ['El de la orilla de la Luz va primero.']);
    await G.say('LENA', ['¿Por qué? Ella nació en la nuestra.']);
    await nar(['Reme las mira discutir sobre cuál debe ir primero. Esta vez nadie intenta detenerlas.']);
    await G.say('REME', ['Dejad sitio.', 'Mañana viene otra familia.']);
    // el acta del puerto: lo que hiciste
    const acta = ['EN EL ACTA DEL PUERTO CONSTA:'];
    acta.push({ ninos: 'Que en el primer censo, ' + ME() + ' apuntó antes a las familias con niños.', mayores: 'Que en el primer censo, ' + ME() + ' apuntó antes a los mayores y enfermos.', orden: 'Que en el primer censo, ' + ME() + ' apuntó a todos por orden de llegada.' }[s.censo] || 'Que ' + ME() + ' hizo el censo de los almacenes.');
    acta.push(s.apoyo === false ? 'Que se opuso a preparar el despertar, y aun así no abandonó su puesto.' : 'Que apoyó preparar el despertar y llevó el compás.');
    acta.push(s.regulador === 'convencido' ? 'Que convenció a ' + RLID() + ' con una promesa que su equipo no cumplió.' : 'Que luchó contra ' + RLID() + ' junto al regulador.');
    acta.push(s.eleccion === 'espera' ? 'Que pidió esperar antes de ampliar la señal.' : 'Que dijo «hazlo».');
    const rb = ['p1', 'p2', 'p3', 'c1', 'l1', 'l2'].filter(k => Game.flag('rb_' + k)).length;
    acta.push(rb ? 'Que sus ecos apartaron ' + rb + ' montones de escombros.' : 'Que el desescombro del puerto lo hicieron otros.');
    acta.push('Y que guio a los vecinos de la mano, en la niebla, hasta terreno alto. Con ' + ECO() + ' a su lado.');
    await nar(acta);
    setST(90); Game.write();
    await Scenes.run(new CreditsScene());
    await nar(['Has completado la historia de EQUIA.', 'La Liga de Equia te espera en Ciudad Corona, en la meseta del centro de la región. El Camino del Laurel sale de Concordia hacia el oeste; solo se pasa con las 8 medallas de gimnasio.', 'Dicen que hay un campeón nuevo. Nadie sabe quién es.', 'La Torre del Éter y el modo Online te esperan cada día.']);
    World.refreshNpcs();
    Music.play(World.map.music);
  },
  // ------------------------------------------------ servicios
  async barca(to) {
    const s = ST(), who = to === 'n' ? 'BARQUERO' : 'BARQUERA';
    if (s < 20) return G.say(who, ['Estas barcas traerán a la gente de la otra costa para el homenaje.', 'Hasta entonces no hacen falta: para cruzar el río tienes el Puente Bajo.']);
    if (s < 40) return G.say(who, [s >= 30 && to === 's' ? 'Hasta el amanecer no sale ninguna barca. Órdenes del puerto.' : 'El puerto todavía no ha abierto las barcas. Están todas reservadas para la evacuación.']);
    const r = await G.ask(who, '¿Cruzamos a ' + (to === 'n' ? 'la otra orilla' : 'tu orilla') + '?', ['Sí', 'No']);
    if (r !== 0) return;
    sfx('door');
    await fadeSwap(async () => { if (to === 'n') World.load('villa', 23, 8, 'up'); else World.load('villa', 22, 15, 'down'); }, 3);
  },
  async leader(n) {
    const r = await G.ask(LUP(), ['¿Qué necesitas, ' + ME() + '?'], ['Curar equipo', 'Qué hacer ahora', 'Nada']);
    if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: 'villa', x: 22, y: 20 }; await G.say(LUP(), ['Tus ecos están listos para luchar.']); }
    if (r === 1) await G.say(LUP(), [storyHint()]);
  },
  // (la Liga: js/liga.js)
};
