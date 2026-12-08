'use strict';
// =====================================================================
//  MISIONES, DIARIO Y MAPA DE LA REGION
//  - Misiones: principal (historia + gimnasio que toca) y secundarias (opcionales, con recompensa).
//    Estado en Game.save.quests: { id: 'on' | 'done' }.
//  - Diario: documentos de la guerra leidos (Game.save.docs), objetos clave (Game.save.keys) y huevos.
//  - Mapa: esquema de EQUIA con lo que has visitado, el objetivo marcado y viaje rapido (Pase de la diligencia).
//  - Ayudas para los habitantes: regalos unicos (se guardan), maestros de movimientos, intercambios,
//    ecos especiales (encuentros unicos) y documentos para leer.
// =====================================================================
function sx() { const s = Game.save; s.quests = s.quests || {}; s.docs = s.docs || []; s.keys = s.keys || {}; s.visited = s.visited || {}; s.eggs = s.eggs || []; return s; }
// ---------------------------------------------------------------- objetos nuevos (equipables y especiales)
Object.assign(ITEMS, {
  cinta_fuerza: { n: 'Cinta Fuerza', price: 2500, d: 'Equipada: +1 Ataque al salir al combate.', stat: 'atk', hold: true, ico: ['cinta', '#e84a5f'] },
  gafas_foco: { n: 'Gafas Foco', price: 2500, d: 'Equipadas: +1 At. Esp. al salir al combate.', stat: 'spa', hold: true, ico: ['gafas', '#4d9de0'] },
  coraza_roble: { n: 'Coraza de Roble', price: 2500, d: 'Equipada: +1 Defensa al salir al combate.', stat: 'def', hold: true, ico: ['escudo', '#8a5530'] },
  velo_seda: { n: 'Velo de Seda', price: 2500, d: 'Equipado: +1 Def. Esp. al salir al combate.', stat: 'sdf', hold: true, ico: ['velo', '#c9b8ff'] },
  pluma_veloz: { n: 'Pluma Veloz', price: 2500, d: 'Equipada: +1 Velocidad al salir al combate.', stat: 'spd', hold: true, ico: ['pluma', '#3fd1a0'] },
  colgante_alba: { n: 'Colgante del Alba', price: 0, d: 'Equipado: los ataques de Luz hacen un 20% más.', boost: 'LUZ', hold: true, ico: ['colgante', '#ffd166'] },
  colgante_umbra: { n: 'Colgante de Umbra', price: 0, d: 'Equipado: los ataques de Sombra hacen un 20% más.', boost: 'SOMBRA', hold: true, ico: ['colgante', '#9a5cff'] },
  carbon_forja: { n: 'Carbón de Forja', price: 0, d: 'Equipado: los ataques de Fuego hacen un 20% más.', boost: 'FUEGO', hold: true, ico: ['piedra', '#ff8c42'] },
  escama_marea: { n: 'Escama de Marea', price: 0, d: 'Equipada: los ataques de Agua hacen un 20% más.', boost: 'AGUA', hold: true, ico: ['piedra', '#3fa7ff'] },
  semilla_roble: { n: 'Semilla de Roble', price: 0, d: 'Equipada: los ataques de Planta hacen un 20% más.', boost: 'PLANTA', hold: true, ico: ['piedra', '#5fbf55'] },
  baya_aguante: { n: 'Baya Aguante', price: 1200, d: 'Equipada: con la vida al máximo, aguanta un golpe que lo debilitaría (1 uso).', aguante: true, hold: true, ico: ['baya', '#c2412f'] },
  fruta_eco: { n: 'Fruta Eco', price: 0, d: 'Sube un nivel a un eco. Úsala desde la MOCHILA.', levelup: 1, ico: ['baya', '#9be564'] },
});
ITEM_ORDER.push('fruta_eco', 'baya_aguante', 'cinta_fuerza', 'gafas_foco', 'coraza_roble', 'velo_seda', 'pluma_veloz', 'colgante_alba', 'colgante_umbra', 'carbon_forja', 'escama_marea', 'semilla_roble');
(function () {   // iconos de los objetos nuevos
  const base = Icons.item.bind(Icons);
  Icons.item = function (id) {
    const it = ITEMS[id]; if (!it || !it.ico || this.cache[id]) return base(id);
    const [c, x] = makeCanvas(12, 12), [sh, col] = it.ico, T = tones(col), o = '#1b1424';
    const R = (X, Y, w, h, cc) => { x.fillStyle = cc; x.fillRect(X, Y, w, h); };
    if (sh === 'cinta') { R(1, 4, 10, 4, o); R(2, 5, 8, 2, T[2]); R(4, 7, 2, 4, o); R(7, 7, 2, 4, o); R(4, 8, 1, 2, T[1]); R(8, 8, 1, 2, T[1]); }
    else if (sh === 'gafas') { R(0, 4, 12, 5, o); R(1, 5, 4, 3, T[2]); R(7, 5, 4, 3, T[2]); R(2, 5, 1, 1, '#fff'); R(8, 5, 1, 1, '#fff'); }
    else if (sh === 'escudo') { R(2, 1, 8, 9, o); R(3, 2, 6, 7, T[2]); R(5, 10, 2, 1, o); R(5, 3, 2, 5, T[0]); }
    else if (sh === 'velo') { R(2, 1, 8, 10, o); R(3, 2, 6, 8, T[2]); R(3, 4, 6, 1, T[3]); R(3, 7, 6, 1, T[1]); }
    else if (sh === 'pluma') { R(5, 0, 3, 10, o); R(6, 1, 1, 8, T[2]); R(4, 2, 1, 5, T[1]); R(8, 2, 1, 5, T[1]); R(6, 9, 1, 3, '#8a5530'); }
    else if (sh === 'colgante') { R(3, 0, 6, 1, '#d4af37'); R(2, 1, 1, 4, '#d4af37'); R(9, 1, 1, 4, '#d4af37'); R(3, 5, 6, 6, o); R(4, 6, 4, 4, T[2]); R(5, 7, 1, 1, '#fff'); }
    else if (sh === 'baya') { R(3, 3, 7, 8, o); R(4, 4, 5, 6, T[2]); R(5, 5, 2, 1, '#fff'); R(6, 0, 2, 3, '#3f9a48'); }
    else { R(2, 2, 8, 8, o); R(3, 3, 6, 6, T[2]); R(4, 4, 2, 2, T[3]); }
    this.cache[id] = c; return c;
  };
})();
// ---------------------------------------------------------------- objetos clave
const KEY_ITEMS = {
  pase: { n: 'Pase de la diligencia', d: 'Viaje rápido a los pueblos que ya conoces desde el menú MAPA.' },
  sello_sala: { n: 'Sello de la sala honda', d: 'Abre la sala sellada de las Ruinas de Piedrahonda.' },
  linterna: { n: 'Linterna de Velo', d: 'Su luz violeta enseña los senderos del Soto Umbrío.' },
  cuerda: { n: 'Cuerda de cordada', d: 'Para bajar por la grieta de la Ladera Helada.' },
  permiso_cala: { n: 'Permiso de amarre', d: 'Los marineros de Cala Brisa te dejan subir a sus botes.' },
  carta_elio: { n: 'Carta sin entregar', d: 'Una carta de hace cien años para la familia de Ada, en Cala Brisa.' },
  insignia_concordia: { n: 'Insignia del Consejo', d: 'Te abre la sala de archivos de la Biblioteca de Concordia.' },
};
const Keys = {
  has: id => !!sx().keys[id],
  give(id) { if (this.has(id)) return; sx().keys[id] = 1; sfx('caught'); Toast.show('Objeto clave: ' + KEY_ITEMS[id].n, COL.hi); Game.write(true); },
  take(id) { delete sx().keys[id]; },
};
// ---------------------------------------------------------------- documentos
const Docs = {
  has: id => sx().docs.includes(id),
  async read(id) {
    const d = DOCS[id]; if (!d) return;
    sfx('ok');
    await G.say('', ['«' + d.t + '»'].concat(d.txt));
    if (!this.has(id)) { sx().docs.push(id); Toast.show('Guardado en el DIARIO (' + sx().docs.length + '/' + Object.keys(DOCS).length + ')', COL.hi); Game.write(true); }
  },
};
const docObj = (id, x, y, cond) => ({ id: 'doc_' + id, x, y, kind: 'obj', icon: DOCS[id].icon, talk: async () => Docs.read(id), cond });
// ---------------------------------------------------------------- huevos
const Eggs = {
  give(sp, steps, from) { sx().eggs.push({ sp, steps, from }); sfx('caught'); Toast.show('¡Has recibido un Huevo de Eco!', COL.hi); Game.write(true); },
  step() {
    const s = Game.save; if (!s || !s.eggs || !s.eggs.length) return;
    for (const e of s.eggs) e.steps--;
    const ready = s.eggs.find(e => e.steps <= 0);
    if (ready && !World.busy) {
      s.eggs.splice(s.eggs.indexOf(ready), 1);
      World.runScript(async () => {
        await G.say('', ['¡Oh! El huevo se está moviendo...', '...', '...']);
        const e = makeEco(ready.sp, 5); Game.markSeen(e.species); Game.markCaught(e); sfx('caught');
        const where = Game.addEco(e);
        await G.say('', ['¡Ha nacido ' + ecoName(e) + '!', where === 'team' ? 'Se ha unido a tu equipo.' : 'Tu equipo está lleno: ha ido a la Reserva.']);
        Game.write(true);
      });
    }
  },
};
// ---------------------------------------------------------------- recompensas
async function darRecompensa(r, who) {
  if (!r) return;
  const lines = [];
  for (const [id, n] of r.items || []) { Game.addItem(id, n); lines.push('¡Has recibido ' + (n > 1 ? n + 'x ' : '') + ITEMS[id].n + '!'); }
  if (r.money) { Game.save.money += r.money; lines.push('¡Has recibido ' + r.money + ' monedas!'); }
  if (lines.length) { sfx('coin'); await G.say('', lines); }
  if (r.key) Keys.give(r.key);
  if (r.doc) await Docs.read(r.doc);
  if (r.egg) Eggs.give(r.egg[0], r.egg[1], who);
  if (r.teach) await enseñarMovimiento(r.teach, who);
  Game.write(true);
}
// enseñar un movimiento especial (lo apunta en la Forja del eco)
async function enseñarMovimiento(mid, who) {
  const m = MOVES[mid]; if (!m) return false;
  const ok = Game.save.team.filter(e => ecoEls(e).includes(m.el) || m.el === 'NORMAL');
  if (!ok.length) { await G.say(who || '', ['Ninguno de tus ecos puede aprender ' + m.n + ' (hace falta uno de tipo ' + EL_INFO[m.el].n + ').', 'Vuelve cuando tengas uno en el equipo.']); return false; }
  const i = await Scenes.run(new PickEcoScene('¿Quién aprende ' + m.n + '?', ok));
  if (i == null) return false;
  const e = ok[i]; e.taught = e.taught || [];
  if (!e.taught.includes(mid)) e.taught.push(mid);
  let put = false; if (!e.moves.includes(mid) && e.moves.length < MAX_MOVES) { e.moves.push(mid); put = true; }
  sfx('levelup');
  await G.say('', ['¡' + ecoName(e) + ' ha aprendido ' + m.n + '!', put ? 'Ya lo lleva puesto.' : 'Puedes ponérselo en la FORJA cuando quieras.']);
  Game.write(true); return true;
}
// ---------------------------------------------------------------- misiones
const QUESTS = {};
const defQuest = (id, q) => { QUESTS[id] = Object.assign({ id, cat: 'side' }, q); };
const Quest = {
  st: id => sx().quests[id] || null,
  on(id) { return this.st(id) === 'on'; }, done(id) { return this.st(id) === 'done'; },
  start(id) { if (this.st(id)) return; sx().quests[id] = 'on'; sfx('save'); Toast.show('Nueva misión: ' + QUESTS[id].t, COL.hi); Game.write(true); },
  async finish(id) {
    if (this.done(id)) return; sx().quests[id] = 'done'; const q = QUESTS[id];
    Music.play('victory', { restart: true }); sfx('caught');
    await G.say('', ['MISIÓN COMPLETADA: ' + q.t]);
    await darRecompensa(q.reward);
    Music.play(World.map.music); Game.write(true);
  },
  stepIdx(id) { const q = QUESTS[id]; const i = (q.steps || []).findIndex(s => !s.done()); return i < 0 ? (q.steps || []).length : i; },
};
// ---------------------------------------------------------------- ayudas para los habitantes
// regalo unico: o = { flag, lines, need, needLines, give: {items, money, key, doc, egg, teach}, after }
function regaloNpc(name, look, o, extra = {}) {
  const npc = vecino(name, look, [], extra);
  npc.talk = async () => {
    const say = l => G.say(name, typeof l === 'function' ? l() : l);
    if (Game.flag(o.flag)) return say(o.after || ['¿Qué tal te va?']);
    if (o.need && !o.need()) return say(o.needLines || ['...']);
    if (o.lines) await say(o.lines);
    Game.setFlag(o.flag); await darRecompensa(o.give, name);
    if (o.then) await say(o.then);
  };
  return npc;
}
const tieneTipo = t => Game.save.team.some(e => ecoEls(e).includes(t));
const tieneEspecie = sp => Game.save.team.some(e => e.species === sp);
// intercambio con un NPC: quiere una especie y da otra (una sola vez)
function trueque(name, look, o, extra = {}) {
  const npc = vecino(name, look, [], extra);
  npc.talk = async () => {
    if (Game.flag(o.flag)) return G.say(name, o.after);
    const want = SPECIES[o.want].names[0], give = SPECIES[o.give].names[0];
    await G.say(name, o.lines || ['Busco un ' + want + '. Te lo cambio por mi ' + give + '.']);
    const mine = Game.save.team.filter(e => e.species === o.want && e.uid !== Game.save.starterUid);
    if (!mine.length) return G.say(name, ['Si consigues un ' + want + ', ven a verme. Suelen vivir en ' + o.hint + '.']);
    const r = await G.ask(name, '¿Me cambias tu ' + ecoName(mine[0]) + ' (Nv ' + mine[0].level + ') por mi ' + give + '?', ['Sí', 'No']);
    if (r !== 0) return G.say(name, ['Lo entiendo. Cuesta separarse de un eco.']);
    const out = mine[0]; Game.save.team.splice(Game.save.team.indexOf(out), 1);
    const e = makeEco(o.give, out.level); e.nick = o.nick || null; if (o.item) e.item = o.item;
    Game.markSeen(e.species); Game.markCaught(e); Game.addEco(e); Game.setFlag(o.flag); sfx('caught');
    await G.say('', ['¡Has intercambiado a ' + ecoName(out) + ' por ' + ecoName(e) + '!']);
    await G.say(name, o.thanks || ['¡Cuídalo mucho!']); Game.write(true);
  };
  return npc;
}
// eco especial: encuentro unico en un lugar concreto (se puede capturar)
function ecoEspecial(id, x, y, sp, lv, lines, cond) {
  let e = null;
  const view = () => e || (e = makeEco(sp, typeof lv === 'function' ? lv() : lv, RNG(hashStr(id))));
  return { id: 'se_' + id, x, y, dir: 'down', kind: 'eco', eco: view, cond: () => !Game.flag('se_' + id) && (!cond || cond()),
    talk: async () => {
      sfx('encounter'); await G.say('', typeof lines === 'function' ? lines() : lines);
      const ec = makeEco(sp, typeof lv === 'function' ? lv() : lv, RNG(hashStr(id) + 1));
      const res = await World.battle({ kind: 'wild', enemyEco: ec, music: 'boss' });
      if (res.win || res.caught) { Game.setFlag('se_' + id); Game.write(true); }
      else if (res.ran) await G.say('', ['El eco sigue ahí, observándote.']);
    } };
}
// nivel esperado segun lo que llevas (zonas opcionales que se pueden visitar en cualquier orden)
function progLv() {
  const m = nMed(), s = ST();
  const byM = [s < 10 ? 5 : 9, 16, 23, 30, 37, 44, 51, 58, 64][m];
  return Math.max(byM, s >= 90 ? 64 : s >= 80 ? 60 : s >= 71 ? 40 : s >= 50 ? 33 : s >= 30 ? 24 : s >= 20 ? 16 : 5);
}
const encProg = (list, d = 4) => list.map(([sp, w, off = 0]) => [sp, progLv() + off - 2, progLv() + off + d - 2, w]);
// ---------------------------------------------------------------- objetivo principal (historia + gimnasio)
function mainTarget() {
  const s = ST(), g = typeof GYMS !== 'undefined' ? GYMS.find(x => !hasMedal(x.id)) : null;
  const gymT = g ? { map: g.host, x: g.door[0], y: g.door[1], n: 'Gimnasio ' + EL_INFO[g.type].n } : null;
  if (s < 10) return { map: 'lab', x: 7, y: 2, n: 'Laboratorio' };
  // tras la ultima medalla: tu legendario te espera en su tierra (antes de la Liga)
  if (s >= 80 && typeof hasMedal === 'function' && hasMedal('psiquico') && !Game.save.team.concat(Game.save.reserve || []).some(e => e.species === myF().legend))
    return myF().legend === 'leg_luz' ? { map: 'alba', x: 27, y: 2, n: 'Aurevía (Santuario del Alba)' } : { map: 'soto', x: 7, y: 16, n: 'Umbroscén (Soto Umbrío)' };
  if (s < 20) return nMed() < 4 && g ? gymT : { map: 'villa', x: 22, y: 24, n: 'Monumento de Puerto Ceniza' };
  if (s === 20 || s === 22) return { map: 'villa', x: 27, y: 17, n: 'Archivo común' };
  if (s === 21) return { map: 'villa', x: 39, y: 30, n: 'Galerías del Dique' };
  if (s === 23) return { map: 'villa', x: 36, y: 9, n: 'Puente de servicio' };
  if (s === 30 || s === 32) return { map: 'villa', x: 6, y: 4, n: 'Comedor del puerto' };
  if (s === 31) return { map: 'villa', x: 0, y: 6, n: 'Cuenca Baja' };
  if (s < 50) return { map: 'villa', x: 27, y: 17, n: 'Archivo común' };
  if (s < 70) return { map: 'villa', x: 39, y: 26, n: 'Faro viejo' };
  if (s < 75 && nMed() < 7) return gymT;
  if (s < 75) return { map: 'patio', x: 9, y: 8, n: 'Patio del faro (Ivo)' };
  if (s < 80) return { map: 'patio', x: 10, y: 3, n: 'Santuario del faro' };
  if (s < 90) return { map: 'villa', x: 6, y: 4, n: 'Comedor del puerto' };
  if (g) return gymT;
  // tras las 8 medallas: el Camino del Laurel (oeste de Concordia) y la Liga de Equia en Ciudad Corona
  const V = sx().visited;
  if (!Game.flag('liga_ivo')) return V.corona ? { map: 'corona', x: 21, y: 10, n: 'Palacio de la Liga (Ciudad Corona)' } : { map: 'concordia', x: 0, y: 32, n: 'Camino del Laurel (oeste de Concordia)' };
  const otro = rivalF().legend;
  if (!Game.save.team.concat(Game.save.reserve || []).some(e => e.species === otro)) return otro === 'leg_luz' ? { map: 'alba', x: 27, y: 2, n: 'Aurevía (Santuario del Alba)' } : { map: 'soto', x: 7, y: 16, n: 'Umbroscén (Soto Umbrío)' };
  return { map: 'corona', x: 21, y: 10, n: 'Palacio de la Liga (revancha)' };
}
// ---------------------------------------------------------------- mapa de la region
// nodos (x, y en pantalla), con el mapa al que pertenecen y sus conexiones
const REGION = {
  nodes: {
    pueblo: { n: 'Pueblo Brote', x: 118, y: 236, t: 'pueblo' }, ruta: { n: 'Ruta Musgo', x: 118, y: 212, t: 'ruta' }, robledal: { n: 'Aldea Robledal', x: 118, y: 186, t: 'pueblo' },
    bosque: { n: 'Bosque Susurro', x: 118, y: 160, t: 'ruta' }, villa: { n: 'Puerto Ceniza', x: 118, y: 128, t: 'ciudad' }, lago: { n: 'Cuenca Baja', x: 78, y: 120, t: 'ruta' },
    salitre: { n: 'Ruta Salitre', x: 46, y: 134, t: 'ruta' }, cala: { n: 'Cala Brisa', x: 30, y: 164, t: 'pueblo' }, gruta: { n: 'Gruta del agua quieta', x: 20, y: 112, t: 'cueva', secret: true },
    patio: { n: 'Faro viejo', x: 164, y: 124, t: 'mazmorra' }, cueva: { n: 'Galerías del Dique', x: 158, y: 150, t: 'cueva' },
    pico: { n: 'Risco Alto', x: 118, y: 94, t: 'ruta' }, paso: { n: 'Paso de la Escarcha', x: 118, y: 62, t: 'ruta' }, refugio: { n: 'Refugio Cumbre', x: 146, y: 40, t: 'pueblo' },
    ladera: { n: 'Ladera Helada', x: 190, y: 32, t: 'ruta' }, escarcha: { n: 'Villa Escarcha', x: 236, y: 30, t: 'pueblo' }, deshielo: { n: 'Ruta del Deshielo', x: 282, y: 46, t: 'ruta' },
    concordia: { n: 'Ciudad Concordia', x: 330, y: 64, t: 'ciudad' },
    tierras: { n: 'Las Cuatro Tierras', x: 262, y: 196, t: 'region', lab: 'b' }, alba: { n: 'Santuario del Alba', x: 222, y: 140, t: 'mazmorra', lab: 'l' }, soto: { n: 'Soto Umbrío', x: 304, y: 140, t: 'ruta' },
    canon: { n: 'Dunas de Azahar', x: 214, y: 246, t: 'ruta' }, piedrahonda: { n: 'Piedrahonda', x: 266, y: 254, t: 'pueblo' }, ruinas: { n: 'Ruinas del primer faro', x: 318, y: 252, t: 'mazmorra' },
    crater: { n: 'Caldera Roja', x: 352, y: 212, t: 'mazmorra' },
  },
  links: [['pueblo', 'ruta'], ['ruta', 'robledal'], ['robledal', 'bosque'], ['bosque', 'villa'], ['villa', 'lago'], ['lago', 'salitre'], ['salitre', 'cala'], ['salitre', 'gruta'], ['villa', 'patio'], ['villa', 'cueva'],
    ['villa', 'pico'], ['pico', 'paso'], ['paso', 'refugio'], ['refugio', 'ladera'], ['ladera', 'escarcha'], ['escarcha', 'deshielo'], ['deshielo', 'concordia'],
    ['ruta', 'tierras'], ['tierras', 'alba'], ['tierras', 'soto'], ['tierras', 'canon'], ['canon', 'piedrahonda'], ['piedrahonda', 'ruinas'], ['tierras', 'crater'], ['soto', 'concordia']],
};
// viaje rapido: pueblos con punto de descanso (el mapa y la casilla donde apareces)
const TRAVEL = [
  { id: 'pueblo', n: 'Pueblo Brote', map: 'pueblo', x: 15, y: 12 },
  { id: 'villa', n: 'Puerto Ceniza', map: 'villa', x: 20, y: 24 },
  { id: 'tierras', n: 'Fuente del Cruce', map: 'tierras', x: 31, y: 25 },
];
// a que nodo pertenece un mapa (interiores y plantas, gimnasios, mapas de historia)
function nodeOf(id) {
  if (!id) return null;
  if (REGION.nodes[id]) return id;
  if (typeof INTERIORS !== 'undefined' && INTERIORS[id.replace(/_p\d+$/, '')]) return nodeOf(INTERIORS[id.replace(/_p\d+$/, '')].host);
  if (id.startsWith('gym_') && typeof GYM_BY !== 'undefined' && GYM_BY[id.slice(4)]) return nodeOf(GYM_BY[id.slice(4)].host);
  const extra = { lab: 'pueblo', comedor: 'villa', archivo: 'villa', liga: 'corona', liga_m1: 'corona', liga_m2: 'corona', liga_m3: 'corona', liga_m4: 'corona', liga_campeon: 'corona', liga_fama: 'corona', laurel_gruta: 'laurel',
    fortaleza: 'patio', rescate: 'villa', ruinas_p1: 'ruinas', pro_casa: null, prologo: null };
  return extra[id] !== undefined ? extra[id] : null;
}
// ---------------------------------------------------------------- dificultad (OPCIONES, por partida)
const DIFICULTAD = [
  { n: 'Fácil', d: 'Fácil: rivales 4 niveles por debajo, +50% de experiencia y capturas algo más fáciles.', lv: -4, xp: 1.5, catch: 1.2 },
  { n: 'Normal', d: 'Normal: la curva de niveles de la aventura.', lv: 0, xp: 1, catch: 1 },
  { n: 'Difícil', d: 'Difícil: rivales 3 niveles por encima, más listos, con objetos y capturas algo más difíciles.', lv: 3, xp: 1, ai: 2, items: true, catch: 0.9 },
];
const difIdx = () => (Game.save && Game.save.dif != null ? Game.save.dif : 1);
const difXp = () => DIFICULTAD[difIdx()].xp;
