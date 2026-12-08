'use strict';
// =====================================================================
//  Datos: elementos, poderes, rasgos, partes, especies, objetos
// =====================================================================
const GAME_NAME = 'EQUIA';
// Tabla oficial de los 15 tipos (TABLA TIPOS OFICIAL.pdf): fila = ataque, columna = defensor.
// '2' = doble de dano, '1' = neutro, 'h' = mitad de dano. El orden de las columnas es el de TYPES.
const TYPES = ['ARENA', 'FUEGO', 'AGUA', 'RAYO', 'PLANTA', 'DRAGON', 'TIERRA', 'BICHO', 'PSIQUICO', 'HIELO', 'VOLADOR', 'LUZ', 'SOMBRA', 'VIENTO', 'ACERO'];
const TYPE_ROWS = {
  ARENA: '12h2h11111h11h1',
  FUEGO: '1hh12h1212111h2',
  AGUA: '22h1hh211111111',
  RAYO: 'h12h11h11121121',
  PLANTA: '2h21h12h11h1111',
  DRAGON: '11111211111111h',
  TIERRA: '1212h11h11h11h2',
  BICHO: '1h11211121h121h',
  PSIQUICO: '11111111h111h11',
  HIELO: '2hh122211h2112h',
  VOLADOR: '111h21121111111',
  LUZ: '1111h111121h21h',
  SOMBRA: '1111111h2112h11',
  VIENTO: '221h111111111hh',
  ACERO: '1hhh1111121211h',
};
const ELEMENTS = TYPES;
const EL_INFO = {
  ARENA: { n: 'Arena', c: '#e8c872', d: '#8a6a24' },
  FUEGO: { n: 'Fuego', c: '#ff6b35', d: '#9a2d12' },
  AGUA: { n: 'Agua', c: '#3fa7ff', d: '#1a4f9c' },
  RAYO: { n: 'Rayo', c: '#ffd23f', d: '#9b7a10' },
  PLANTA: { n: 'Planta', c: '#5fd35f', d: '#22722b' },
  DRAGON: { n: 'Dragón', c: '#e03a5a', d: '#7a1428' },
  TIERRA: { n: 'Tierra', c: '#b07a48', d: '#5a3a1c' },
  BICHO: { n: 'Bicho', c: '#a8c838', d: '#55691a' },
  PSIQUICO: { n: 'Psíquico', c: '#ff6fae', d: '#952a5c' },
  HIELO: { n: 'Hielo', c: '#a8e4ff', d: '#3c7ea0' },
  VOLADOR: { n: 'Volador', c: '#b4a8ff', d: '#5248a0' },
  LUZ: { n: 'Luz', c: '#fff1a0', d: '#b39a2c' },
  SOMBRA: { n: 'Sombra', c: '#9a5cff', d: '#45207f' },
  VIENTO: { n: 'Viento', c: '#9ef0e8', d: '#3a8f8a' },
  ACERO: { n: 'Acero', c: '#b8c4d0', d: '#56636f' },
  NORMAL: { n: 'Normal', c: '#d8d8d8', d: '#6c6c6c' },
};
// tipos antiguos de partidas guardadas
const OLD_TYPES = { ROCA: 'TIERRA' };
EL_INFO.ROCA = EL_INFO.TIERRA;
const _TYPE_IDX = {}; TYPES.forEach((t, i) => { _TYPE_IDX[t] = i; });
function typeMult(atk, def) {
  atk = OLD_TYPES[atk] || atk; def = OLD_TYPES[def] || def;
  const row = TYPE_ROWS[atk], i = _TYPE_IDX[def];
  if (!row || i === undefined) return 1;       // NORMAL o tipo desconocido: neutro
  const ch = row[i];
  return ch === '2' ? 2 : ch === 'h' ? 0.5 : 1;
}
// multiplicador contra un defensor con uno o dos tipos (se multiplican: x4, x2, x1, x0,5, x0,25)
function typeMultAll(atk, defs) {
  if (!Array.isArray(defs)) return typeMult(atk, defs);
  let m = 1; for (const d of defs) m *= typeMult(atk, d); return m;
}
// tipos de una especie en una etapa (1-3): [principal] o [principal, secundario]
function speciesEls(spId, stage) {
  const S = SPECIES[spId]; if (!S) return null;
  const a = [S.el];
  const t2 = Array.isArray(S.el2) ? S.el2[(stage || 1) - 1] : S.el2;
  if (t2 && t2 !== S.el) a.push(t2);
  return a;
}
// tipos de un eco (los de su especie si la tiene)
function ecoEls(e) {
  const a = e && e.species ? speciesEls(e.species, e.stage) : null;
  if (a) return a;
  const el = OLD_TYPES[e.el] || e.el;
  return e.el2 && e.el2 !== el ? [el, e.el2] : [el];
}
// nombre de los tipos para textos: 'Fuego y Tierra'
function elsText(els) { return (Array.isArray(els) ? els : [els]).map(t => EL_INFO[t].n).join(' y '); }
// inmunidad a estados (los dos tipos cuentan)
const STATUS_IMMUNE = { QUE: 'FUEGO', PAR: 'RAYO', ENV: 'SOMBRA', SUE: 'PSIQUICO' };
const STATUS_IMMUNE2 = { QUE: ['FUEGO'], PAR: ['RAYO', 'TIERRA'], ENV: ['SOMBRA', 'ACERO'], SUE: ['PSIQUICO', 'LUZ'] };
function statusImmune(st, els) { const L = STATUS_IMMUNE2[st] || []; return (Array.isArray(els) ? els : [els]).some(t => L.includes(t)); }
const STATUS_INFO = {
  QUE: { n: 'QUEMADO', s: 'QUE', c: '#ff6b35' }, ENV: { n: 'ENVENENADO', s: 'ENV', c: '#b05cff' },
  PAR: { n: 'PARALIZADO', s: 'PAR', c: '#ffd23f' }, SUE: { n: 'DORMIDO', s: 'SUE', c: '#8fa3c8' },
};

// ------------------------------------------------------------ poderes
// p: potencia, acc: precision, t: nivel (1-3), fx: efectos. Los PP se calculan solos (ver moveBasePP).
const MOVES = {
  golpe: { n: 'Golpe', el: 'NORMAL', cat: 'fis', p: 40, acc: 100, t: 0, d: 'Ataque básico. No tiene PP: siempre se puede usar.' },
  zarpazo: { n: 'Zarpazo', el: 'NORMAL', cat: 'fis', p: 55, acc: 95, t: 1, fx: { crit: 1 }, d: 'Alta probabilidad de crítico.' },
  rapidez: { n: 'Ataque Veloz', el: 'NORMAL', cat: 'fis', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Siempre ataca primero.' },
  rugido: { n: 'Rugido', el: 'NORMAL', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { atk: -1 } }, d: 'Baja el ataque rival.' },
  coraza: { n: 'Coraza', el: 'NORMAL', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { def: 1 } }, d: 'Sube tu defensa.' },
  foco: { n: 'Concentración', el: 'NORMAL', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { atk: 2 } }, d: 'Sube mucho tu ataque.' },
  embestida: { n: 'Embestida', el: 'NORMAL', cat: 'fis', p: 90, acc: 90, t: 2, fx: { recoil: 0.25 }, d: 'Fuerte, pero te daña un poco.' },
  reposo: { n: 'Reposo', el: 'NORMAL', cat: 'est', p: 0, acc: 100, t: 2, fx: { heal: 0.45, cure: 1 }, d: 'Recupera PS y cura estados.' },
  golpe_final: { n: 'Golpe Final', el: 'NORMAL', cat: 'fis', p: 120, acc: 90, t: 3, fx: { recoil: 0.33 }, d: 'Devastador. Mucho retroceso.' },

  brasa: { n: 'Brasa', el: 'FUEGO', cat: 'esp', p: 45, acc: 100, t: 1, fx: { QUE: 0.1 }, d: 'Puede quemar.' },
  fuego_fatuo: { n: 'Fuego Fatuo', el: 'FUEGO', cat: 'est', p: 0, acc: 85, t: 1, fx: { QUE: 1 }, d: 'Quema al rival.' },
  llamarada: { n: 'Llamarada', el: 'FUEGO', cat: 'esp', p: 70, acc: 100, t: 2, fx: { QUE: 0.2 }, d: 'Llamas que pueden quemar.' },
  danza_ignea: { n: 'Danza Ígnea', el: 'FUEGO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { atk: 1, spd: 1 } }, d: 'Sube ataque y velocidad.' },
  infierno: { n: 'Infierno', el: 'FUEGO', cat: 'esp', p: 105, acc: 85, t: 3, fx: { QUE: 0.3 }, d: 'Fuego devastador.' },
  volcan: { n: 'Puño Volcán', el: 'FUEGO', cat: 'fis', p: 85, acc: 100, t: 3, fx: { QUE: 0.15 }, d: 'Golpe ardiente y certero.' },

  burbuja: { n: 'Burbuja', el: 'AGUA', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { spd: -1 }, fc: 0.2 }, d: 'Puede bajar la velocidad.' },
  chorro: { n: 'Chorro Veloz', el: 'AGUA', cat: 'fis', p: 45, acc: 100, t: 1, fx: { prio: 1 }, d: 'Siempre ataca primero.' },
  hidrochorro: { n: 'Hidrochorro', el: 'AGUA', cat: 'esp', p: 70, acc: 100, t: 2, d: 'Potente chorro de agua.' },
  coraza_agua: { n: 'Coraza Marina', el: 'AGUA', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { def: 2 } }, d: 'Sube mucho la defensa.' },
  maremoto: { n: 'Maremoto', el: 'AGUA', cat: 'esp', p: 105, acc: 85, t: 3, d: 'Una ola gigantesca.' },
  lluvia: { n: 'Lluvia Sanadora', el: 'AGUA', cat: 'est', p: 0, acc: 100, t: 3, fx: { heal: 0.5 }, d: 'Recupera la mitad de PS.' },

  hoja: { n: 'Hoja Afilada', el: 'PLANTA', cat: 'fis', p: 45, acc: 100, t: 1, fx: { crit: 1 }, d: 'Alta probabilidad de crítico.' },
  esporas: { n: 'Esporas', el: 'PLANTA', cat: 'est', p: 0, acc: 75, t: 1, fx: { SUE: 1 }, d: 'Duerme al rival.' },
  latigo: { n: 'Látigo Cepa', el: 'PLANTA', cat: 'fis', p: 70, acc: 100, t: 2, d: 'Azota con lianas.' },
  drenaje: { n: 'Drenadoras', el: 'PLANTA', cat: 'esp', p: 60, acc: 100, t: 2, fx: { drain: 0.5 }, d: 'Absorbe la mitad del daño.' },
  floral: { n: 'Tormenta Floral', el: 'PLANTA', cat: 'esp', p: 105, acc: 85, t: 3, d: 'Un huracán de pétalos.' },
  fotosintesis: { n: 'Fotosíntesis', el: 'PLANTA', cat: 'est', p: 0, acc: 100, t: 3, fx: { heal: 0.5 }, d: 'Recupera la mitad de PS.' },

  chispa: { n: 'Chispazo', el: 'RAYO', cat: 'esp', p: 45, acc: 100, t: 1, fx: { PAR: 0.1 }, d: 'Puede paralizar.' },
  onda: { n: 'Onda Voltio', el: 'RAYO', cat: 'est', p: 0, acc: 90, t: 1, fx: { PAR: 1 }, d: 'Paraliza al rival.' },
  rayo: { n: 'Rayo', el: 'RAYO', cat: 'esp', p: 70, acc: 100, t: 2, fx: { PAR: 0.15 }, d: 'Descarga eléctrica.' },
  sobrecarga: { n: 'Sobrecarga', el: 'RAYO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spd: 2 } }, d: 'Sube mucho la velocidad.' },
  trueno: { n: 'Trueno', el: 'RAYO', cat: 'esp', p: 110, acc: 75, t: 3, fx: { PAR: 0.3 }, d: 'Enorme, pero impreciso.' },
  relampago: { n: 'Relámpago', el: 'RAYO', cat: 'fis', p: 70, acc: 100, t: 3, fx: { prio: 1 }, d: 'Fuerte y siempre primero.' },

  lanzarrocas: { n: 'Lanzarrocas', el: 'TIERRA', cat: 'fis', p: 50, acc: 95, t: 1, d: 'Lanza piedras.' },
  endurecer: { n: 'Endurecer', el: 'TIERRA', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { def: 1 } }, d: 'Sube tu defensa.' },
  rompecoraza: { n: 'Rompecoraza', el: 'TIERRA', cat: 'fis', p: 60, acc: 100, t: 2, fx: { foe: { def: -1 }, fc: 0.5 }, d: 'Puede bajar la defensa rival.' },
  avalancha: { n: 'Avalancha', el: 'TIERRA', cat: 'fis', p: 75, acc: 90, t: 2, d: 'Rocas desde lo alto.' },
  terremoto: { n: 'Terremoto', el: 'TIERRA', cat: 'fis', p: 100, acc: 90, t: 3, d: 'Sacude el suelo entero.' },
  fortaleza: { n: 'Fortaleza', el: 'TIERRA', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { def: 2, atk: 1 } }, d: 'Sube defensa y ataque.' },

  bofeton_arena: { n: 'Bofetón Arena', el: 'ARENA', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { spd: -1 }, fc: 0.2 }, d: 'Puede bajar la velocidad.' },
  arena_ciega: { n: 'Arena Ciega', el: 'ARENA', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { atk: -1, spd: -1 } }, d: 'Baja ataque y velocidad.' },
  duna_cortante: { n: 'Duna Cortante', el: 'ARENA', cat: 'fis', p: 70, acc: 95, t: 2, fx: { crit: 1 }, d: 'Corte de arena. Crítico fácil.' },
  reloj_arena: { n: 'Reloj de Arena', el: 'ARENA', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { def: 1, spd: 1 } }, d: 'Sube defensa y velocidad.' },
  simun: { n: 'Simún', el: 'ARENA', cat: 'esp', p: 105, acc: 85, t: 3, fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Tormenta de arena abrasadora.' },
  arenas_movedizas: { n: 'Arenas Movedizas', el: 'ARENA', cat: 'esp', p: 60, acc: 100, t: 3, fx: { drain: 0.5 }, d: 'Atrapa al rival y absorbe energía.' },

  dragoaliento: { n: 'Dragoaliento', el: 'DRAGON', cat: 'esp', p: 50, acc: 100, t: 1, fx: { PAR: 0.1 }, d: 'Puede paralizar.' },
  rugido_draco: { n: 'Rugido Draco', el: 'DRAGON', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { atk: -1, def: -1 } }, d: 'Baja ataque y defensa rival.' },
  garra_dragon: { n: 'Garra Dragón', el: 'DRAGON', cat: 'fis', p: 75, acc: 100, t: 2, d: 'Zarpazo de escamas.' },
  danza_dragon: { n: 'Danza Dragón', el: 'DRAGON', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { atk: 1, spd: 1 } }, d: 'Sube ataque y velocidad.' },
  cometa_draco: { n: 'Cometa Draco', el: 'DRAGON', cat: 'esp', p: 115, acc: 85, t: 3, fx: { self: { spa: -2 } }, d: 'Brutal, pero baja mucho tu ataque especial.' },
  enfado: { n: 'Enfado', el: 'DRAGON', cat: 'fis', p: 90, acc: 100, t: 3, fx: { recoil: 0.15 }, d: 'Furia dracónica. Algo de retroceso.' },

  picotazo_bicho: { n: 'Picadura', el: 'BICHO', cat: 'fis', p: 45, acc: 100, t: 1, fx: { ENV: 0.1 }, d: 'Puede envenenar.' },
  disparo_seda: { n: 'Disparo Seda', el: 'BICHO', cat: 'est', p: 0, acc: 95, t: 1, fx: { foe: { spd: -2 } }, d: 'Baja mucho la velocidad.' },
  tijera_x: { n: 'Tijera X', el: 'BICHO', cat: 'fis', p: 70, acc: 100, t: 2, fx: { crit: 1 }, d: 'Corte cruzado. Crítico fácil.' },
  enjambre: { n: 'Enjambre', el: 'BICHO', cat: 'fis', p: 20, acc: 95, t: 2, fx: { hits: [2, 5] }, d: 'Golpea de 2 a 5 veces.' },
  zumbido: { n: 'Zumbido', el: 'BICHO', cat: 'esp', p: 100, acc: 90, t: 3, fx: { foe: { sdf: -1 }, fc: 0.2 }, d: 'Vibración ensordecedora.' },
  danza_aleteo: { n: 'Danza Aleteo', el: 'BICHO', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { atk: 1, def: 1, spd: 1 } }, d: 'Sube ataque, defensa y velocidad.' },

  confusion: { n: 'Confusión', el: 'PSIQUICO', cat: 'esp', p: 50, acc: 100, t: 1, fx: { foe: { spd: -1 }, fc: 0.15 }, d: 'Golpe mental.' },
  hipnosis: { n: 'Hipnosis', el: 'PSIQUICO', cat: 'est', p: 0, acc: 75, t: 1, fx: { SUE: 1 }, d: 'Duerme al rival.' },
  psicorrayo: { n: 'Psicorrayo', el: 'PSIQUICO', cat: 'esp', p: 70, acc: 100, t: 2, fx: { foe: { spa: -1 }, fc: 0.2 }, d: 'Puede bajar el ataque especial.' },
  meditacion: { n: 'Meditación', el: 'PSIQUICO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spa: 1, sdf: 1 } }, d: 'Sube ataque especial y defensa especial.' },
  psiquico: { n: 'Psíquico', el: 'PSIQUICO', cat: 'esp', p: 105, acc: 90, t: 3, fx: { foe: { sdf: -1 }, fc: 0.2 }, d: 'Poder mental devastador.' },
  premonicion: { n: 'Premonición', el: 'PSIQUICO', cat: 'esp', p: 80, acc: 100, t: 3, fx: { prio: 1 }, d: 'Lo ve venir: siempre primero.' },

  nieve_polvo: { n: 'Nieve Polvo', el: 'HIELO', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { spd: -1 }, fc: 0.2 }, d: 'Puede bajar la velocidad.' },
  canto_helado: { n: 'Canto Helado', el: 'HIELO', cat: 'fis', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Siempre ataca primero.' },
  rayo_hielo: { n: 'Rayo Hielo', el: 'HIELO', cat: 'esp', p: 70, acc: 100, t: 2, fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Congela poco a poco.' },
  neblina: { n: 'Neblina Gélida', el: 'HIELO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { sdf: 2 } }, d: 'Sube mucho la defensa especial.' },
  ventisca: { n: 'Ventisca', el: 'HIELO', cat: 'esp', p: 110, acc: 75, t: 3, fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Enorme, pero imprecisa.' },
  colmillo_hielo: { n: 'Colmillo Hielo', el: 'HIELO', cat: 'fis', p: 85, acc: 95, t: 3, fx: { crit: 1 }, d: 'Mordisco helado. Crítico fácil.' },

  picotazo: { n: 'Picotazo', el: 'VOLADOR', cat: 'fis', p: 45, acc: 100, t: 1, fx: { crit: 1 }, d: 'Alta probabilidad de crítico.' },
  remolino_alas: { n: 'Remolino Alado', el: 'VOLADOR', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { def: -1, spd: -1 } }, d: 'Baja defensa y velocidad.' },
  aire_afilado: { n: 'Golpe Aéreo', el: 'VOLADOR', cat: 'fis', p: 65, acc: 100, t: 2, fx: { prio: 1 }, d: 'Rápido: siempre primero.' },
  respiro: { n: 'Respiro', el: 'VOLADOR', cat: 'est', p: 0, acc: 100, t: 2, fx: { heal: 0.4 }, d: 'Se posa y recupera PS.' },
  ave_brava: { n: 'Ave Brava', el: 'VOLADOR', cat: 'fis', p: 120, acc: 90, t: 3, fx: { recoil: 0.3 }, d: 'Devastadora. Mucho retroceso.' },

  garra_metal: { n: 'Garra Metal', el: 'ACERO', cat: 'fis', p: 50, acc: 95, t: 1, d: 'Zarpazo de metal.' },
  defensa_ferrea: { n: 'Defensa Férrea', el: 'ACERO', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { def: 2 } }, d: 'Sube mucho la defensa.' },
  cabeza_hierro: { n: 'Cabeza de Hierro', el: 'ACERO', cat: 'fis', p: 75, acc: 100, t: 2, d: 'Cabezazo metálico.' },
  pulimento: { n: 'Pulimento', el: 'ACERO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spd: 2 } }, d: 'Sube mucho la velocidad.' },
  foco_resplandor: { n: 'Cañón Acero', el: 'ACERO', cat: 'esp', p: 100, acc: 95, t: 3, fx: { foe: { sdf: -1 }, fc: 0.2 }, d: 'Proyectil de acero pulido.' },
  puno_meteoro: { n: 'Puño Meteoro', el: 'ACERO', cat: 'fis', p: 90, acc: 90, t: 3, fx: { crit: 1 }, d: 'Puñetazo celeste. Crítico fácil.' },

  rafaga: { n: 'Ráfaga', el: 'VIENTO', cat: 'esp', p: 45, acc: 100, t: 1, d: 'Golpe de viento.' },
  viento_afin: { n: 'Viento Afín', el: 'VIENTO', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { spd: 2 } }, d: 'Sube mucho la velocidad.' },
  tajo: { n: 'Tajo Aéreo', el: 'VIENTO', cat: 'esp', p: 70, acc: 95, t: 2, fx: { crit: 1 }, d: 'Corte de aire. Crítico fácil.' },
  ciclon: { n: 'Ciclón', el: 'VIENTO', cat: 'esp', p: 20, acc: 95, t: 2, fx: { hits: [2, 5] }, d: 'Golpea de 2 a 5 veces.' },
  pluma: { n: 'Danza Pluma', el: 'VIENTO', cat: 'est', p: 0, acc: 100, t: 2, fx: { foe: { atk: -2 } }, d: 'Baja mucho el ataque rival.' },
  huracan: { n: 'Huracán', el: 'VIENTO', cat: 'esp', p: 105, acc: 80, t: 3, d: 'Un tornado imparable.' },
  picado: { n: 'Vuelo Picado', el: 'VOLADOR', cat: 'fis', p: 90, acc: 100, t: 3, fx: { recoil: 0.2 }, d: 'Caída en picado.' },

  mordisco: { n: 'Mordisco', el: 'SOMBRA', cat: 'fis', p: 50, acc: 100, t: 1, d: 'Muerde con malicia.' },
  toxina: { n: 'Toxina Umbría', el: 'SOMBRA', cat: 'est', p: 0, acc: 90, t: 1, fx: { ENV: 1 }, d: 'Envenena al rival.' },
  garra: { n: 'Garra Umbría', el: 'SOMBRA', cat: 'fis', p: 70, acc: 100, t: 2, fx: { crit: 1 }, d: 'Crítico fácil.' },
  vampiro: { n: 'Vampiro', el: 'SOMBRA', cat: 'fis', p: 60, acc: 100, t: 2, fx: { drain: 0.5 }, d: 'Absorbe la mitad del daño.' },
  pesadilla: { n: 'Pesadilla', el: 'SOMBRA', cat: 'est', p: 0, acc: 80, t: 2, fx: { SUE: 1 }, d: 'Duerme al rival.' },
  eclipse: { n: 'Eclipse', el: 'SOMBRA', cat: 'esp', p: 105, acc: 85, t: 3, fx: { foe: { sdf: -1 }, fc: 0.2 }, d: 'Oscuridad total.' },
  maldicion: { n: 'Maldición', el: 'SOMBRA', cat: 'est', p: 0, acc: 100, t: 3, fx: { foe: { atk: -1, def: -1, spd: -1 } }, d: 'Debilita todo al rival.' },

  destello: { n: 'Destello', el: 'LUZ', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { spa: -1 }, fc: 0.2 }, d: 'Puede bajar el ataque especial.' },
  deslumbrar: { n: 'Deslumbrar', el: 'LUZ', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { atk: -1, spd: -1 } }, d: 'Baja ataque y velocidad.' },
  haz: { n: 'Haz de Luz', el: 'LUZ', cat: 'esp', p: 70, acc: 100, t: 2, d: 'Rayo de luz pura.' },
  bendicion: { n: 'Bendición', el: 'LUZ', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spa: 1, sdf: 1 } }, d: 'Sube ataque especial y defensa especial.' },
  juicio: { n: 'Juicio Celeste', el: 'LUZ', cat: 'esp', p: 105, acc: 85, t: 3, d: 'Luz desde el cielo.' },
  aura: { n: 'Aura Curativa', el: 'LUZ', cat: 'est', p: 0, acc: 100, t: 3, fx: { heal: 0.5, cure: 1 }, d: 'Cura PS y estados.' },
  // ---- 140 ataques nuevos: como minimo 15 por tipo ----
  garra_ascua: { n: 'Garra Ascua', el: 'FUEGO', cat: 'fis', p: 50, acc: 100, t: 1, fx: { QUE: 0.1 }, d: 'Zarpazo candente. Puede quemar.' },
  humareda: { n: 'Humareda', el: 'FUEGO', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { atk: -1 } }, d: 'El humo nubla al rival: baja su ataque.' },
  pavesa: { n: 'Pavesa', el: 'FUEGO', cat: 'esp', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Una chispa rapidísima: siempre primero.' },
  colmillo_igneo: { n: 'Colmillo Ígneo', el: 'FUEGO', cat: 'fis', p: 70, acc: 95, t: 2, fx: { QUE: 0.2 }, d: 'Mordisco en llamas. Puede quemar.' },
  rueda_brasas: { n: 'Rueda de Brasas', el: 'FUEGO', cat: 'fis', p: 65, acc: 100, t: 2, fx: { self: { spd: 1 } }, d: 'Rueda envuelta en fuego. Sube tu velocidad.' },
  fragua_interior: { n: 'Fragua Interior', el: 'FUEGO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { atk: 1, spa: 1 } }, d: 'Aviva su fuego: sube ataque y at. esp.' },
  erupcion: { n: 'Erupción', el: 'FUEGO', cat: 'esp', p: 115, acc: 85, t: 3, fx: { self: { spa: -1 } }, d: 'Lava a presión. Baja un poco tu at. esp.' },
  llama_azul: { n: 'Llama Azul', el: 'FUEGO', cat: 'esp', p: 90, acc: 100, t: 3, fx: { QUE: 0.3 }, d: 'Fuego tan caliente que se vuelve azul.' },
  lluvia_ascuas: { n: 'Lluvia de Ascuas', el: 'FUEGO', cat: 'fis', p: 25, acc: 95, t: 3, fx: { hits: [2, 5] }, d: 'Golpea de 2 a 5 veces con ascuas.' },
  golpe_ola: { n: 'Golpe de Ola', el: 'AGUA', cat: 'fis', p: 50, acc: 100, t: 1, d: 'Embiste con la fuerza de una ola.' },
  bruma_salada: { n: 'Bruma Salada', el: 'AGUA', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { atk: -1 } }, d: 'La bruma entorpece: baja el ataque rival.' },
  gota_a_gota: { n: 'Gota a Gota', el: 'AGUA', cat: 'esp', p: 20, acc: 95, t: 1, fx: { hits: [2, 5] }, d: 'Golpea de 2 a 5 veces.' },
  cascada: { n: 'Cascada', el: 'AGUA', cat: 'fis', p: 80, acc: 100, t: 2, fx: { foe: { spd: -1 }, fc: 0.2 }, d: 'Cae con fuerza de río. Puede bajar la velocidad.' },
  remolino: { n: 'Remolino', el: 'AGUA', cat: 'esp', p: 60, acc: 100, t: 2, fx: { foe: { spd: -1 }, fc: 0.5 }, d: 'Atrapa al rival en un remolino.' },
  pulso_marino: { n: 'Pulso Marino', el: 'AGUA', cat: 'esp', p: 75, acc: 100, t: 2, fx: { PAR: 0.1 }, d: 'Onda de agua. Puede paralizar.' },
  gran_ola: { n: 'Gran Ola', el: 'AGUA', cat: 'fis', p: 110, acc: 85, t: 3, d: 'Una ola gigante que lo arrasa todo.' },
  hidrocanon: { n: 'Hidrocañón', el: 'AGUA', cat: 'esp', p: 120, acc: 80, t: 3, fx: { self: { spa: -1 } }, d: 'Chorro descomunal. Baja tu at. esp.' },
  corriente_profunda: { n: 'Corriente Profunda', el: 'AGUA', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { def: 1, sdf: 1 }, heal: 0.25 }, d: 'Se repliega al fondo: sube sus defensas y recupera PS.' },
  semilla_bala: { n: 'Semilla Bala', el: 'PLANTA', cat: 'fis', p: 20, acc: 100, t: 1, fx: { hits: [2, 5] }, d: 'Dispara semillas de 2 a 5 veces.' },
  polvo_urticante: { n: 'Polvo Urticante', el: 'PLANTA', cat: 'est', p: 0, acc: 85, t: 1, fx: { PAR: 1 }, d: 'Polvo que paraliza al rival.' },
  brote_raudo: { n: 'Brote Raudo', el: 'PLANTA', cat: 'fis', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Brota del suelo: siempre primero.' },
  hoja_magica: { n: 'Hoja Mágica', el: 'PLANTA', cat: 'esp', p: 65, acc: 100, t: 2, fx: { crit: 1 }, d: 'Hojas que buscan su blanco. Crítico fácil.' },
  raiz_ancla: { n: 'Raíz Ancla', el: 'PLANTA', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { def: 1, sdf: 1 } }, d: 'Echa raíces: sube sus defensas.' },
  mazo_roble: { n: 'Mazo de Roble', el: 'PLANTA', cat: 'fis', p: 80, acc: 100, t: 2, fx: { recoil: 0.2 }, d: 'Golpe de madera maciza. Algo de retroceso.' },
  furia_bosque: { n: 'Furia del Bosque', el: 'PLANTA', cat: 'fis', p: 110, acc: 90, t: 3, d: 'El bosque entero golpea con él.' },
  rayo_savia: { n: 'Rayo de Savia', el: 'PLANTA', cat: 'esp', p: 120, acc: 90, t: 3, fx: { self: { spa: -1 } }, d: 'Concentra savia y luz. Baja tu at. esp.' },
  jardin_vivo: { n: 'Jardín Vivo', el: 'PLANTA', cat: 'est', p: 0, acc: 100, t: 3, fx: { heal: 0.4, cure: 1 }, d: 'Florece: recupera PS y se cura de estados.' },
  descarga_leve: { n: 'Descarga Leve', el: 'RAYO', cat: 'esp', p: 40, acc: 100, t: 1, fx: { PAR: 0.2 }, d: 'Calambre. Puede paralizar.' },
  puno_trueno: { n: 'Puño Trueno', el: 'RAYO', cat: 'fis', p: 55, acc: 100, t: 1, fx: { PAR: 0.1 }, d: 'Puñetazo eléctrico. Puede paralizar.' },
  imantar: { n: 'Imantar', el: 'RAYO', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { spd: -1 } }, d: 'Imanta al rival: baja su velocidad.' },
  placaje_electrico: { n: 'Placaje Eléctrico', el: 'RAYO', cat: 'fis', p: 80, acc: 100, t: 2, fx: { recoil: 0.25 }, d: 'Choca cargado de electricidad. Retroceso.' },
  esfera_voltio: { n: 'Esfera Voltio', el: 'RAYO', cat: 'esp', p: 75, acc: 95, t: 2, fx: { PAR: 0.15 }, d: 'Bola de energía. Puede paralizar.' },
  carga: { n: 'Carga', el: 'RAYO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spa: 1, sdf: 1 } }, d: 'Acumula energía: sube at. esp. y def. esp.' },
  tormenta_electrica: { n: 'Tormenta Eléctrica', el: 'RAYO', cat: 'esp', p: 95, acc: 90, t: 3, fx: { PAR: 0.3 }, d: 'Cielo de rayos. Puede paralizar.' },
  centella: { n: 'Centella', el: 'RAYO', cat: 'fis', p: 80, acc: 100, t: 3, fx: { prio: 1 }, d: 'Rapidísimo como un rayo: siempre primero.' },
  dinamo: { n: 'Dínamo', el: 'RAYO', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { spd: 2, spa: 1 } }, d: 'Gira sin parar: sube mucho la velocidad y el at. esp.' },
  bofeton_lodo: { n: 'Bofetón Lodo', el: 'TIERRA', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { spd: -1 }, fc: 0.2 }, d: 'Barro a la cara. Puede bajar la velocidad.' },
  fango: { n: 'Fango', el: 'TIERRA', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { spd: -1 } }, d: 'Lanza barro: baja la velocidad rival.' },
  pisoton: { n: 'Pisotón', el: 'TIERRA', cat: 'fis', p: 55, acc: 100, t: 1, fx: { foe: { def: -1 }, fc: 0.2 }, d: 'Pisa con fuerza. Puede bajar la defensa.' },
  tierra_viva: { n: 'Tierra Viva', el: 'TIERRA', cat: 'esp', p: 80, acc: 100, t: 2, fx: { foe: { sdf: -1 }, fc: 0.1 }, d: 'El suelo estalla bajo el rival.' },
  roca_afilada: { n: 'Roca Afilada', el: 'TIERRA', cat: 'fis', p: 75, acc: 90, t: 2, fx: { crit: 1 }, d: 'Rocas puntiagudas. Crítico fácil.' },
  excavar: { n: 'Excavar', el: 'TIERRA', cat: 'fis', p: 70, acc: 100, t: 2, fx: { self: { def: 1 } }, d: 'Se esconde bajo tierra y golpea. Sube su defensa.' },
  fisura: { n: 'Fisura', el: 'TIERRA', cat: 'fis', p: 120, acc: 80, t: 3, d: 'Abre el suelo bajo el rival.' },
  pulso_telurico: { n: 'Pulso Telúrico', el: 'TIERRA', cat: 'esp', p: 100, acc: 90, t: 3, fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Onda sísmica. Puede bajar la velocidad.' },
  muralla_piedra: { n: 'Muralla de Piedra', el: 'TIERRA', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { def: 2, sdf: 1 } }, d: 'Levanta un muro: sube mucho la defensa.' },
  polvareda: { n: 'Polvareda', el: 'ARENA', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { spa: -1 } }, d: 'Nube de polvo: baja el at. esp. rival.' },
  garra_arena: { n: 'Garra de Arena', el: 'ARENA', cat: 'fis', p: 45, acc: 100, t: 1, fx: { crit: 1 }, d: 'Zarpazo áspero. Crítico fácil.' },
  grano_veloz: { n: 'Grano Veloz', el: 'ARENA', cat: 'fis', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Un grano de arena a toda velocidad: siempre primero.' },
  torbellino_arena: { n: 'Torbellino de Arena', el: 'ARENA', cat: 'esp', p: 20, acc: 95, t: 2, fx: { hits: [2, 5] }, d: 'Golpea de 2 a 5 veces.' },
  cuarzo: { n: 'Cristal de Cuarzo', el: 'ARENA', cat: 'fis', p: 75, acc: 95, t: 2, fx: { foe: { def: -1 }, fc: 0.2 }, d: 'Cristal afilado. Puede bajar la defensa.' },
  espejismo: { n: 'Espejismo', el: 'ARENA', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spd: 1 }, foe: { spa: -1 } }, d: 'Confunde con espejismos: sube su velocidad y baja el at. esp. rival.' },
  tormenta_desierto: { n: 'Tormenta del Desierto', el: 'ARENA', cat: 'esp', p: 110, acc: 80, t: 3, fx: { foe: { atk: -1 }, fc: 0.2 }, d: 'Arena por todas partes.' },
  sepultar: { n: 'Sepultar', el: 'ARENA', cat: 'fis', p: 100, acc: 90, t: 3, fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Entierra al rival en arena.' },
  oasis: { n: 'Oasis', el: 'ARENA', cat: 'est', p: 0, acc: 100, t: 3, fx: { heal: 0.5 }, d: 'Encuentra agua: recupera la mitad de sus PS.' },
  patada_ventosa: { n: 'Patada Ventosa', el: 'VIENTO', cat: 'fis', p: 50, acc: 100, t: 1, d: 'Patada envuelta en viento.' },
  silbido: { n: 'Silbido', el: 'VIENTO', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { def: -1 } }, d: 'Silbido agudo: baja la defensa rival.' },
  corriente_veloz: { n: 'Corriente Veloz', el: 'VIENTO', cat: 'esp', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Una corriente rápida: siempre primero.' },
  vendaval: { n: 'Vendaval', el: 'VIENTO', cat: 'esp', p: 75, acc: 95, t: 2, fx: { foe: { atk: -1 }, fc: 0.2 }, d: 'Viento fortísimo. Puede bajar el ataque.' },
  garra_viento: { n: 'Garra de Viento', el: 'VIENTO', cat: 'fis', p: 70, acc: 100, t: 2, fx: { crit: 1 }, d: 'Corte de aire. Crítico fácil.' },
  calma_chicha: { n: 'Calma Chicha', el: 'VIENTO', cat: 'est', p: 0, acc: 100, t: 2, fx: { heal: 0.4 }, d: 'El viento para y respira: recupera PS.' },
  tornado: { n: 'Tornado', el: 'VIENTO', cat: 'fis', p: 110, acc: 85, t: 3, d: 'Un tornado que lo levanta todo.' },
  ojo_huracan: { n: 'Ojo del Huracán', el: 'VIENTO', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { spd: 1, spa: 1, sdf: 1 } }, d: 'En calma en el centro: sube velocidad, at. esp. y def. esp.' },
  torre_viento: { n: 'Torre de Viento', el: 'VIENTO', cat: 'esp', p: 90, acc: 100, t: 3, fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Columna de viento. Puede bajar la velocidad.' },
  ataque_ala: { n: 'Ataque Ala', el: 'VOLADOR', cat: 'fis', p: 55, acc: 100, t: 1, d: 'Golpea con las alas abiertas.' },
  plumaje: { n: 'Plumaje', el: 'VOLADOR', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { def: 1 } }, d: 'Ahueca las plumas: sube su defensa.' },
  corriente_termica: { n: 'Corriente Térmica', el: 'VOLADOR', cat: 'esp', p: 45, acc: 100, t: 1, d: 'Lanza aire caliente.' },
  garra_rapaz: { n: 'Garra Rapaz', el: 'VOLADOR', cat: 'fis', p: 75, acc: 100, t: 2, fx: { crit: 1 }, d: 'Caza desde el cielo. Crítico fácil.' },
  graznido: { n: 'Graznido', el: 'VOLADOR', cat: 'est', p: 0, acc: 100, t: 2, fx: { foe: { atk: -1, spa: -1 } }, d: 'Asusta al rival: baja su ataque y at. esp.' },
  aire_cortante: { n: 'Aire Cortante', el: 'VOLADOR', cat: 'esp', p: 75, acc: 95, t: 2, d: 'Cuchillas de aire.' },
  ala_tormenta: { n: 'Ala de Tormenta', el: 'VOLADOR', cat: 'esp', p: 105, acc: 85, t: 3, d: 'Aletazo que levanta una tormenta.' },
  picotazo_doble: { n: 'Picotazo Doble', el: 'VOLADOR', cat: 'fis', p: 25, acc: 100, t: 2, fx: { hits: [2, 3] }, d: 'Pica de 2 a 3 veces.' },
  ascenso: { n: 'Ascenso', el: 'VOLADOR', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { atk: 1, spd: 2 } }, d: 'Sube muy alto: más ataque y mucha más velocidad.' },
  aliento_gelido: { n: 'Aliento Gélido', el: 'HIELO', cat: 'esp', p: 50, acc: 95, t: 1, fx: { crit: 1 }, d: 'Soplo helado. Crítico fácil.' },
  escarcha: { n: 'Escarcha', el: 'HIELO', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { spd: -1 } }, d: 'Cubre el suelo de escarcha: baja la velocidad.' },
  puno_hielo: { n: 'Puño Hielo', el: 'HIELO', cat: 'fis', p: 55, acc: 100, t: 1, fx: { foe: { spd: -1 }, fc: 0.1 }, d: 'Puñetazo helado.' },
  carambano: { n: 'Carámbano', el: 'HIELO', cat: 'fis', p: 20, acc: 100, t: 2, fx: { hits: [2, 5] }, d: 'Lanza carámbanos de 2 a 5 veces.' },
  viento_hielo: { n: 'Viento Hielo', el: 'HIELO', cat: 'esp', p: 55, acc: 95, t: 2, fx: { foe: { spd: -1 } }, d: 'Siempre baja la velocidad rival.' },
  armadura_gelida: { n: 'Armadura Gélida', el: 'HIELO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { def: 1, sdf: 1 } }, d: 'Se cubre de hielo: sube sus defensas.' },
  glaciar: { n: 'Glaciar', el: 'HIELO', cat: 'fis', p: 110, acc: 85, t: 3, d: 'Una masa de hielo cae sobre el rival.' },
  aurora_boreal: { n: 'Aurora Boreal', el: 'HIELO', cat: 'esp', p: 90, acc: 100, t: 3, fx: { foe: { spa: -1 }, fc: 0.3 }, d: 'Luces del norte. Puede bajar el at. esp.' },
  era_glacial: { n: 'Era Glacial', el: 'HIELO', cat: 'est', p: 0, acc: 90, t: 3, fx: { foe: { spd: -2, atk: -1 } }, d: 'Lo congela todo: baja mucho la velocidad y el ataque.' },
  pinza: { n: 'Pinza', el: 'BICHO', cat: 'fis', p: 50, acc: 100, t: 1, d: 'Atrapa con sus pinzas.' },
  escamas_brillo: { n: 'Escamas Brillantes', el: 'BICHO', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { spa: -1 }, fc: 0.2 }, d: 'Polvo de escamas. Puede bajar el at. esp.' },
  tela_pegajosa: { n: 'Tela Pegajosa', el: 'BICHO', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { spd: -1, atk: -1 } }, d: 'Enreda al rival: baja velocidad y ataque.' },
  rueda_caparazon: { n: 'Rueda Caparazón', el: 'BICHO', cat: 'fis', p: 70, acc: 100, t: 2, fx: { self: { def: 1 } }, d: 'Rueda dentro de su caparazón. Sube su defensa.' },
  aguijon_toxico: { n: 'Aguijón Tóxico', el: 'BICHO', cat: 'fis', p: 60, acc: 100, t: 2, fx: { ENV: 0.3 }, d: 'Pica con veneno. Puede envenenar.' },
  vuelo_zumbon: { n: 'Vuelo Zumbón', el: 'BICHO', cat: 'fis', p: 60, acc: 100, t: 2, fx: { prio: 1 }, d: 'Zumba y golpea: siempre primero.' },
  megacuerno: { n: 'Megacuerno', el: 'BICHO', cat: 'fis', p: 115, acc: 85, t: 3, d: 'Embiste con su cuerno gigante.' },
  plaga: { n: 'Plaga', el: 'BICHO', cat: 'esp', p: 90, acc: 100, t: 3, fx: { ENV: 0.3 }, d: 'Una nube de insectos. Puede envenenar.' },
  metamorfosis: { n: 'Metamorfosis', el: 'BICHO', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { spa: 1, sdf: 1, spd: 1 } }, d: 'Cambia de piel: sube at. esp., def. esp. y velocidad.' },
  puno_mental: { n: 'Puño Mental', el: 'PSIQUICO', cat: 'fis', p: 50, acc: 100, t: 1, d: 'Golpe guiado por la mente.' },
  telequinesis: { n: 'Telequinesis', el: 'PSIQUICO', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { def: -1 } }, d: 'Mueve al rival con la mente: baja su defensa.' },
  onda_mental: { n: 'Onda Mental', el: 'PSIQUICO', cat: 'esp', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Pensamiento veloz: siempre primero.' },
  cabezazo_sereno: { n: 'Cabezazo Sereno', el: 'PSIQUICO', cat: 'fis', p: 80, acc: 90, t: 2, fx: { crit: 1 }, d: 'Cabezazo concentrado. Crítico fácil.' },
  espejo_mental: { n: 'Espejo Mental', el: 'PSIQUICO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { sdf: 2 } }, d: 'Refleja los ataques: sube mucho la def. esp.' },
  pulso_onirico: { n: 'Pulso Onírico', el: 'PSIQUICO', cat: 'esp', p: 75, acc: 100, t: 2, fx: { SUE: 0.1 }, d: 'Onda de sueño. Puede dormir.' },
  psicocorte: { n: 'Psicocorte', el: 'PSIQUICO', cat: 'fis', p: 100, acc: 95, t: 3, fx: { crit: 1 }, d: 'Cuchilla psíquica. Crítico fácil.' },
  paradoja: { n: 'Paradoja', el: 'PSIQUICO', cat: 'esp', p: 90, acc: 100, t: 3, fx: { drain: 0.4 }, d: 'Roba energía del rival.' },
  trance: { n: 'Trance', el: 'PSIQUICO', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { spa: 2 }, heal: 0.2 }, d: 'Entra en trance: sube mucho el at. esp. y se cura un poco.' },
  coletazo: { n: 'Coletazo', el: 'DRAGON', cat: 'fis', p: 50, acc: 100, t: 1, fx: { foe: { def: -1 }, fc: 0.2 }, d: 'Golpe de cola. Puede bajar la defensa.' },
  escamas_duras: { n: 'Escamas Duras', el: 'DRAGON', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { def: 1 } }, d: 'Endurece las escamas: sube la defensa.' },
  llama_draco: { n: 'Llama Draco', el: 'DRAGON', cat: 'esp', p: 55, acc: 95, t: 1, d: 'Pequeña llama de dragón.' },
  pulso_dragon: { n: 'Pulso Dragón', el: 'DRAGON', cat: 'esp', p: 80, acc: 100, t: 2, d: 'Onda de energía dracónica.' },
  colmillo_draco: { n: 'Colmillo Draco', el: 'DRAGON', cat: 'fis', p: 70, acc: 100, t: 2, fx: { crit: 1 }, d: 'Mordisco de dragón. Crítico fácil.' },
  aliento_ancestral: { n: 'Aliento Ancestral', el: 'DRAGON', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spa: 1, spd: 1 } }, d: 'Respira como sus antepasados: sube at. esp. y velocidad.' },
  cola_cometa: { n: 'Cola Cometa', el: 'DRAGON', cat: 'fis', p: 100, acc: 90, t: 3, fx: { foe: { def: -1 }, fc: 0.3 }, d: 'Cola ardiente como un cometa.' },
  rugido_primigenio: { n: 'Rugido Primigenio', el: 'DRAGON', cat: 'esp', p: 100, acc: 90, t: 3, fx: { foe: { atk: -1 }, fc: 0.3 }, d: 'Un rugido de otra era.' },
  despertar_draco: { n: 'Despertar Draco', el: 'DRAGON', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { atk: 1, spa: 1, spd: 1 } }, d: 'Despierta su sangre: sube ataque, at. esp. y velocidad.' },
  golpe_bala: { n: 'Golpe Bala', el: 'ACERO', cat: 'fis', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Puñetazo de metal: siempre primero.' },
  chirrido: { n: 'Chirrido Metálico', el: 'ACERO', cat: 'est', p: 0, acc: 85, t: 1, fx: { foe: { sdf: -2 } }, d: 'Ruido horrible: baja mucho la def. esp.' },
  destello_metal: { n: 'Destello Metálico', el: 'ACERO', cat: 'esp', p: 50, acc: 100, t: 1, d: 'Brillo de metal pulido.' },
  cola_ferrea: { n: 'Cola Férrea', el: 'ACERO', cat: 'fis', p: 85, acc: 80, t: 2, fx: { foe: { def: -1 }, fc: 0.3 }, d: 'Cola de hierro. Puede bajar la defensa.' },
  espejo_pulido: { n: 'Espejo Pulido', el: 'ACERO', cat: 'esp', p: 70, acc: 95, t: 2, fx: { foe: { spa: -1 }, fc: 0.2 }, d: 'Devuelve la luz. Puede bajar el at. esp.' },
  engranaje: { n: 'Engranaje', el: 'ACERO', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { atk: 1, spd: 1 } }, d: 'Engrasa sus piezas: sube ataque y velocidad.' },
  martillo_forjado: { n: 'Martillo Forjado', el: 'ACERO', cat: 'fis', p: 120, acc: 85, t: 3, fx: { self: { spd: -1 } }, d: 'Golpe brutal. Baja tu velocidad.' },
  haz_acero: { n: 'Haz de Acero', el: 'ACERO', cat: 'esp', p: 110, acc: 90, t: 3, fx: { recoil: 0.2 }, d: 'Rayo de metal fundido. Retroceso.' },
  blindaje: { n: 'Blindaje', el: 'ACERO', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { def: 1, sdf: 1 }, heal: 0.25 }, d: 'Se repara: sube sus defensas y recupera PS.' },
  sombra_fugaz: { n: 'Sombra Fugaz', el: 'SOMBRA', cat: 'fis', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Ataca desde la sombra: siempre primero.' },
  susurro_umbrio: { n: 'Susurro Umbrío', el: 'SOMBRA', cat: 'esp', p: 45, acc: 100, t: 1, fx: { foe: { sdf: -1 }, fc: 0.2 }, d: 'Susurro inquietante. Puede bajar la def. esp.' },
  pulso_umbrio: { n: 'Pulso Umbrío', el: 'SOMBRA', cat: 'esp', p: 75, acc: 100, t: 2, d: 'Onda de oscuridad.' },
  golpe_bajo: { n: 'Golpe Bajo', el: 'SOMBRA', cat: 'fis', p: 75, acc: 100, t: 2, d: 'Un golpe a traición.' },
  velo_noche: { n: 'Velo de Noche', el: 'SOMBRA', cat: 'est', p: 0, acc: 100, t: 2, fx: { self: { spd: 1, sdf: 1 } }, d: 'Se envuelve en la noche: sube velocidad y def. esp.' },
  abismo: { n: 'Abismo', el: 'SOMBRA', cat: 'fis', p: 110, acc: 85, t: 3, d: 'Arrastra al rival a la oscuridad.' },
  devorasuenos: { n: 'Devorasueños', el: 'SOMBRA', cat: 'esp', p: 100, acc: 95, t: 3, fx: { drain: 0.5 }, d: 'Se alimenta de los sueños: absorbe la mitad.' },
  danza_sombria: { n: 'Danza Sombría', el: 'SOMBRA', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { atk: 2, spd: 1 } }, d: 'Baile de sombras: sube mucho el ataque y la velocidad.' },
  puno_fulgor: { n: 'Puño Fulgor', el: 'LUZ', cat: 'fis', p: 50, acc: 100, t: 1, d: 'Puñetazo envuelto en luz.' },
  centelleo: { n: 'Centelleo', el: 'LUZ', cat: 'esp', p: 40, acc: 100, t: 1, fx: { prio: 1 }, d: 'Un destello veloz: siempre primero.' },
  halo: { n: 'Halo Protector', el: 'LUZ', cat: 'est', p: 0, acc: 100, t: 1, fx: { self: { def: 1 } }, d: 'Un halo le rodea: sube la defensa.' },
  lanza_luz: { n: 'Lanza de Luz', el: 'LUZ', cat: 'fis', p: 75, acc: 100, t: 2, fx: { crit: 1 }, d: 'Lanza luminosa. Crítico fácil.' },
  rayo_reflejo: { n: 'Rayo Reflejo', el: 'LUZ', cat: 'esp', p: 75, acc: 95, t: 2, d: 'La luz rebota y golpea.' },
  amanecer: { n: 'Amanecer', el: 'LUZ', cat: 'est', p: 0, acc: 100, t: 2, fx: { heal: 0.4 }, d: 'Le llega la luz del alba: recupera PS.' },
  supernova: { n: 'Supernova', el: 'LUZ', cat: 'esp', p: 120, acc: 85, t: 3, fx: { self: { spa: -1 } }, d: 'Explosión de luz. Baja tu at. esp.' },
  espada_alba: { n: 'Espada del Alba', el: 'LUZ', cat: 'fis', p: 100, acc: 95, t: 3, fx: { crit: 1 }, d: 'Tajo de luz dorada. Crítico fácil.' },
  coro_celeste: { n: 'Coro Celeste', el: 'LUZ', cat: 'est', p: 0, acc: 100, t: 3, fx: { foe: { atk: -1, spa: -1 } }, d: 'Canto de luz: baja ataque y at. esp. rivales.' },
  doble_golpe: { n: 'Doble Golpe', el: 'NORMAL', cat: 'fis', p: 25, acc: 100, t: 1, fx: { hits: [2, 2] }, d: 'Golpea dos veces.' },
  mirada_fija: { n: 'Mirada Fija', el: 'NORMAL', cat: 'est', p: 0, acc: 100, t: 1, fx: { foe: { def: -1 } }, d: 'Intimida: baja la defensa rival.' },
  grito_atronador: { n: 'Grito Atronador', el: 'NORMAL', cat: 'esp', p: 80, acc: 100, t: 2, d: 'Un grito que hace temblar el aire.' },
  tajo_certero: { n: 'Tajo Certero', el: 'NORMAL', cat: 'fis', p: 70, acc: 100, t: 2, fx: { crit: 1 }, d: 'Corte preciso. Crítico fácil.' },
  estampida: { n: 'Estampida', el: 'NORMAL', cat: 'fis', p: 100, acc: 95, t: 3, fx: { recoil: 0.2 }, d: 'Carga sin frenos. Retroceso.' },
  danza_espada: { n: 'Danza Espada', el: 'NORMAL', cat: 'est', p: 0, acc: 100, t: 3, fx: { self: { atk: 2 } }, d: 'Afila su ataque: sube mucho el ataque.' },
  // ---- ataques propios (solo los aprende su especie) ----
  placa_ignea: { n: 'Placa Ígnea', el: 'FUEGO', cat: 'fis', p: 95, acc: 100, t: 3, firma: 'ini1', fx: { QUE: 0.2, self: { def: 1 } }, d: 'Propio de Piroplaca. Embiste con su coraza al rojo vivo. Puede quemar y sube tu defensa.' },
  marea_ancestral: { n: 'Marea Ancestral', el: 'AGUA', cat: 'esp', p: 100, acc: 95, t: 3, firma: 'ini2', fx: { self: { sdf: 1 }, foe: { spd: -1 }, fc: 0.3 }, d: 'Propio de Marearca. La marea de los mares antiguos. Sube tu def. esp. y puede bajar la velocidad.' },
  raiz_madre: { n: 'Raíz Madre', el: 'PLANTA', cat: 'fis', p: 95, acc: 100, t: 3, firma: 'ini3', fx: { drain: 0.4 }, d: 'Propio de Pomarraíz. Raíces que golpean y le devuelven la vida: absorbe un 40%.' },
  mirada_basilisco: { n: 'Mirada Basilisco', el: 'SOMBRA', cat: 'fis', p: 100, acc: 95, t: 3, firma: 'velisco', fx: { foe: { spd: -2 }, fc: 0.4 }, d: 'Propio de Velisco. Su mirada petrifica: puede bajar mucho la velocidad rival.' },
  senda_dorada: { n: 'Senda Dorada', el: 'LUZ', cat: 'esp', p: 140, acc: 100, t: 3, firma: 'leg_luz', fx: { self: { spa: -1 } }, d: 'Propio de Aurevía. Traza con luz el único camino posible: un rayo enorme que nunca falla. Baja un poco tu at. esp.' },
  mil_caminos: { n: 'Mil Caminos', el: 'SOMBRA', cat: 'fis', p: 140, acc: 100, t: 3, firma: 'leg_sombra', fx: { self: { def: -1 } }, d: 'Propio de Umbroscén. Ataca desde todos los caminos que quedaron en sombra: nunca falla. Baja un poco tu defensa.' },
  linterna_errante: { n: 'Linterna Errante', el: 'LUZ', cat: 'esp', p: 90, acc: 100, t: 3, firma: 'candili', fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Propio de Farolince. Su farol deslumbra y desorienta. Puede bajar la velocidad.' },
  tinta_voraz: { n: 'Tinta Voraz', el: 'SOMBRA', cat: 'fis', p: 85, acc: 100, t: 3, firma: 'tiznin', fx: { drain: 0.3 }, d: 'Propio de Loborrón. Muerde y se bebe la tinta del rival: absorbe un 30%.' },
  anillos_hoguera: { n: 'Anillos de Hoguera', el: 'FUEGO', cat: 'esp', p: 30, acc: 90, t: 3, firma: 'lembris', fx: { hits: [3, 3], QUE: 0.1 }, d: 'Propio de Ignimaki. Su cola anillada lanza tres aros de fuego. Puede quemar.' },
  martillo_fragua: { n: 'Martillo de Fragua', el: 'FUEGO', cat: 'fis', p: 95, acc: 95, t: 3, firma: 'chisquir', fx: { foe: { def: -1 }, fc: 0.3 }, d: 'Propio de Fraguardo. Golpe de yunque al rojo. Puede bajar la defensa.' },
  estela_cometa: { n: 'Estela de Cometa', el: 'VIENTO', cat: 'esp', p: 75, acc: 100, t: 3, firma: 'briseta', fx: { prio: 1 }, d: 'Propio de Rayavela. Cruza el cielo como un cometa: siempre ataca primero.' },
  peso_piramide: { n: 'Peso de la Pirámide', el: 'ARENA', cat: 'fis', p: 90, acc: 100, t: 3, firma: 'datilo', fx: { self: { def: 1 } }, d: 'Propio de Dunámide. Se deja caer con todo su peso. Sube tu defensa.' },
  anguila_voltaica: { n: 'Anguila Voltaica', el: 'RAYO', cat: 'esp', p: 85, acc: 100, t: 3, firma: 'voltin', fx: { drain: 0.25 }, d: 'Propio de Dinanguila. La descarga le recarga: absorbe un 25%.' },
  katana_bambu: { n: 'Katana de Bambú', el: 'PLANTA', cat: 'fis', p: 90, acc: 100, t: 3, firma: 'bambulin', fx: { crit: 1 }, d: 'Propio de Forjambú. Un tajo limpio con su espada de bambú. Crítico fácil.' },
  oraculo_helado: { n: 'Oráculo Helado', el: 'PSIQUICO', cat: 'esp', p: 90, acc: 100, t: 3, firma: 'nivilla', fx: { foe: { sdf: -1 }, fc: 0.3 }, d: 'Propio de Oraculusa. Ve el futuro y golpea donde duele. Puede bajar la def. esp.' },
  ojo_tormenta: { n: 'Ojo de la Tormenta', el: 'VIENTO', cat: 'esp', p: 90, acc: 100, t: 3, firma: 'ojisa', fx: { PAR: 0.2 }, d: 'Propio de Tormentóclope. Su ojo desata viento y rayos. Puede paralizar.' },
  triple_dentellada: { n: 'Triple Dentellada', el: 'SOMBRA', cat: 'fis', p: 30, acc: 95, t: 3, firma: 'canofidio', fx: { hits: [3, 3] }, d: 'Propio de Hidráberus. Muerde con sus tres cabezas: golpea 3 veces.' },
  resaca_fenix: { n: 'Resaca Fénix', el: 'AGUA', cat: 'esp', p: 85, acc: 100, t: 3, firma: 'anguilin', fx: { self: { spa: 1 } }, d: 'Propio de Fénix de Resaca. Renace en la ola. Sube tu at. esp.' },
  siega_floral: { n: 'Siega Floral', el: 'BICHO', cat: 'fis', p: 85, acc: 100, t: 3, firma: 'ninforqui', fx: { self: { spd: 1 } }, d: 'Propio de Orquimantis. Corta con sus guadañas de pétalo. Sube tu velocidad.' },
  taladro_abismal: { n: 'Taladro Abismal', el: 'TIERRA', cat: 'fis', p: 85, acc: 100, t: 3, firma: 'gravin', fx: { foe: { def: -1 } }, d: 'Propio de Taladrarca. Perfora hasta el fondo: siempre baja la defensa rival.' },
  cornada_glaciar: { n: 'Cornada Glaciar', el: 'HIELO', cat: 'fis', p: 90, acc: 100, t: 3, firma: 'cabrihielo', fx: { foe: { spd: -1 }, fc: 0.3 }, d: 'Propio de Ibérgano. Embiste con sus cuernos de hielo. Puede bajar la velocidad.' },
  corona_solar: { n: 'Corona Solar', el: 'LUZ', cat: 'fis', p: 90, acc: 100, t: 3, firma: 'garuda', fx: { QUE: 0.2 }, d: 'Propio de Garudalto. Su corona arde como el sol al amanecer. Puede quemar.' },
  fauces_caldera: { n: 'Fauces de Caldera', el: 'FUEGO', cat: 'fis', p: 90, acc: 100, t: 3, firma: 'quimera', fx: { QUE: 0.2 }, d: 'Propio de Quimérgnea. Las tres cabezas muerden a la vez. Puede quemar.' },
  dosel_luz: { n: 'Dosel de Luz', el: 'PLANTA', cat: 'esp', p: 85, acc: 100, t: 3, firma: 'okapi', fx: { drain: 0.3 }, d: 'Propio de Doselapi. Su copa filtra la luz y le cura: absorbe un 30%.' },
  prisma_boreal: { n: 'Prisma Boreal', el: 'LUZ', cat: 'esp', p: 100, acc: 100, t: 3, firma: 'lumbrelo', fx: { crit: 1, foe: { spd: -1 }, fc: 0.3 }, d: 'Propio de Lumbrelo. Luz helada que corta como un cristal. Crítico fácil y puede bajar la velocidad.' },
};
for (const id in MOVES) MOVES[id].id = id;
// ------------------------------------------------------------ PP (usos de cada poder)
// Se calculan solos segun el poder: cuanto mejor es el ataque (potencia, precision, efectos extra),
// menos PP tiene. Los de estado tienen mas PP cuanto mas flojo es su efecto.
// Golpe no tiene PP: siempre se puede usar.
function moveBasePP(m) {
  if (m.id === 'golpe') return 0;
  const fx = m.fx || {};
  if (m.p === 0) {
    let sc = 0;
    for (const k of ['self', 'foe']) if (fx[k]) for (const st in fx[k]) sc += Math.abs(fx[k][st]);
    if (fx.heal) sc += 3;
    if (fx.cure) sc += 1;
    if (fx.SUE) sc += 3;
    for (const st of ['QUE', 'PAR', 'ENV']) if (fx[st]) sc += 2;
    return sc <= 1 ? 20 : sc <= 2 ? 15 : sc <= 3 ? 10 : 5;
  }
  const hits = fx.hits ? (fx.hits[0] + fx.hits[1]) / 2 : 1;
  let v = m.p * hits * m.acc / 100;
  if (fx.prio) v += 15;
  if (fx.crit) v += 8;
  if (fx.drain) v += m.p * fx.drain * 0.5;
  for (const st of ['QUE', 'PAR', 'ENV', 'SUE']) if (fx[st]) v += fx[st] * 40;
  if (fx.foe) v += 20 * (fx.fc || 1);
  if (fx.self) for (const st in fx.self) v += fx.self[st] * 10;
  if (fx.recoil) v -= m.p * fx.recoil * 0.5;
  return v < 50 ? 25 : v < 65 ? 20 : v < 80 ? 15 : v < 92 ? 10 : 5;
}
for (const id in MOVES) if (MOVES[id].pp == null) MOVES[id].pp = moveBasePP(MOVES[id]);
// PP maximos de un poder para un eco (el rasgo Energico da +50%)
function maxPP(e, id) {
  const m = MOVES[id]; if (!m || !m.pp) return 0;
  return e && e.trait === 'energico' ? Math.ceil(m.pp * 1.5) : m.pp;
}
// PP que le quedan a un eco en un poder (si no hay dato, los tiene todos)
function ecoPP(e, id) {
  const mx = maxPP(e, id);
  const v = e.pp && e.pp[id];
  return v == null ? mx : Math.max(0, Math.min(mx, v));
}
// recupera PP: sin n, todos; con n, n de cada poder
function restorePP(e, n) {
  if (!n) { e.pp = {}; return; }
  e.pp = e.pp || {}; for (const id of e.moves) e.pp[id] = Math.min(maxPP(e, id), ecoPP(e, id) + n);
}
const FORGE_BUDGET = [6, 9, 11];
const TIER_COST = [0, 1, 2, 3];
const MAX_MOVES = 4;

// ------------------------------------------------------------ rasgos
const TRAITS = {
  piel_dura: { n: 'Piel Dura', d: 'Recibe un 15% menos de daño.' },
  furia: { n: 'Furia', d: '+30% de daño con menos de 1/3 de PS.' },
  veloz: { n: 'Veloz', d: '+15% de velocidad.' },
  regenera: { n: 'Regeneración', d: 'Recupera 1/16 de PS cada turno.' },
  certero: { n: 'Certero', d: 'El doble de golpes críticos.' },
  energico: { n: 'Enérgico', d: 'Sus poderes tienen un 50% más de PP.' },
  espinas: { n: 'Espinas', d: 'Quien te ataca recibe 1/8 del daño.' },
  elemental: { n: 'Afinidad', d: 'Sus poderes de su elemento pegan +20%.' },
  // habilidades de las 20 familias nuevas (cada una de su familia)
  filtro_polvo: { n: 'Filtro de polvo', d: 'En las dunas, al entrar sube un nivel su Def. Esp.' },
  paso_moteado: { n: 'Paso moteado', d: 'El primer ataque de Luz que recibe le cura 1/4 de PS.' },
  cola_prensil: { n: 'Cola prensil', d: 'Al primer golpe físico que recibe, baja la Velocidad del atacante.' },
  hocico_sonda: { n: 'Hocico sonda', d: 'Sus ataques de Tierra nunca fallan.' },
  margen_blando: { n: 'Margen blando', d: 'Recibe un 25% menos de daño de los ataques de Tierra.' },
  paso_marcial: { n: 'Paso marcial', d: 'Si debilita con un golpe físico, sube su Velocidad.' },
  rama_quieta: { n: 'Rama quieta', d: 'Si acaba el turno sin atacar, recupera 1/16 de PS.' },
  manto_musgo: { n: 'Manto de musgo', d: 'Los ataques que absorben vida le curan un 25% más.' },
  pulso_cueva: { n: 'Pulso de cueva', d: 'Al entrar, revela el ataque más potente del rival.' },
  ceratas_frias: { n: 'Ceratas frías', d: 'Una vez, quien le da un golpe físico pierde un nivel de Ataque.' },
  coraza_antigua: { n: 'Coraza antigua', d: 'Con todos sus PS, el primer golpe le hace un 30% menos.' },
  colonia_viva: { n: 'Colonia viva', d: 'La primera vez que se retira, recupera 1/8 de PS.' },
  cuello_bisagra: { n: 'Cuello bisagra', d: 'Golpes físicos +20% contra quien ya actuó ese turno.' },
  ala_alba: { n: 'Ala del alba', d: 'Al entrar, se libra de la parálisis.' },
  crin_junco: { n: 'Crin de junco', d: 'Su primer ataque de Agua al entrar baja la Velocidad rival.' },
  mirada_petrea: { n: 'Mirada pétrea', d: 'Una vez, tras recibir un golpe especial, sube su Defensa.' },
  marea_alta: { n: 'Marea alta', d: 'Ataques de Agua +20% si tiene más de la mitad de PS.' },
  enigma: { n: 'Enigma', d: 'Si el rival repite ataque dos turnos, pierde At. Esp. (una vez).' },
  ocho_huellas: { n: 'Ocho huellas', d: 'Al entrar por primera vez con todos sus PS, sube su Velocidad.' },
  tres_alientos: { n: 'Tres alientos', d: 'Ataque de tipo distinto al anterior: +15% de daño.' },
};

// ------------------------------------------------------------ partes (forja)
const PARTS = {
  body: [['bola', 'Bola'], ['bestia', 'Bestia'], ['erguido', 'Erguido'], ['serpiente', 'Serpiente'], ['ave', 'Ave'], ['flotante', 'Espectro']],
  head: [['puntiagudas', 'Picudas'], ['redondas', 'Redondas'], ['largas', 'Conejo'], ['cuernos', 'Cuernos'], ['antenas', 'Antenas'], ['cresta', 'Cresta'], ['ninguno', 'Nada']],
  tail: [['ninguna', 'Sin cola'], ['zigzag', 'Rayo'], ['llama', 'Llama'], ['hoja', 'Hoja'], ['esponjosa', 'Esponjosa'], ['pinchos', 'Pinchos'], ['aleta', 'Aleta']],
  eyes: [['grandes', 'Grandes'], ['fieros', 'Fieros'], ['felices', 'Felices'], ['brillantes', 'Brillantes'], ['ciclope', 'Cíclope'], ['dormilones', 'Dormilones']],
  pattern: [['liso', 'Liso'], ['vientre', 'Vientre'], ['manchas', 'Manchas'], ['rayas', 'Rayas'], ['mascara', 'Máscara']],
};
const PALETTE = ['#e84a5f', '#ff8c42', '#ffd166', '#9be564', '#3bb273', '#2ec4b6', '#4d9de0', '#3a5bd9',
  '#7b4ee0', '#c264d9', '#f78fb3', '#f4f1de', '#a8a29e', '#6d6875', '#8d6e63', '#2b2d42'];

// ------------------------------------------------------------ especies
// Niveles de poder (suma de estadisticas base en etapa 1; al evolucionar x1.25 y x1.5):
//   normales ~260  <  iniciales 290  <  pseudolegendarios 305  <  legendarios 350 (siempre en etapa final)
// Los sprites salen de los PDF del bestiario (sprites/<id>_<etapa>_<fotograma>.png + sprites.json).
// "forms: 2" = linea de solo dos formas (al Nv 30 se fortalece sin cambiar de aspecto).
// "only" = solo se puede encontrar si eres de ese bando.
const P_ = (body, head, tail, eyes, pattern, c1, c2) => ({ body, head, tail, eyes, pattern, c1, c2 }); // dibujo de respaldo
// Estadisticas base OFICIALES (PIXELIA-161-estadisticas-minimo-485.pdf), una lista por etapa:
//   [PS, Ataque, Defensa, At. Esp., Def. Esp., Velocidad]. No se tocan: el juego las usa tal cual.
//   Lineas de 2 formas: la forma final ocupa la etapa 3. Legendarios: la misma en las 3.
const B_ = ([hp, atk, def, spa, sdf, spd]) => ({ hp, atk, def, spa, sdf, spd });
const ST_ = (...a) => a.map(B_);
const SPECIES = {
  // ---- normales ----
  brotin: { names: ['Carricrán', 'Junzanca', 'Garzacopa'], el: 'PLANTA', el2: [null, 'VOLADOR', 'VOLADOR'], sprite: 'brotin', parts: P_('ave', 'cresta', 'hoja', 'grandes', 'vientre', '#8d6e63', '#9be564'), base: B_([50, 67, 37, 42, 58, 75]), stats: ST_([50, 67, 37, 42, 58, 75], [63, 86, 45, 51, 72, 96], [76, 105, 53, 60, 87, 116]), trait: 'regenera', rate: 0.45 },
  musguin: { names: ['Ranubín', 'Shinobatra', 'Shinobatra'], forms: 2, el: 'PLANTA', el2: [null, 'SOMBRA', 'SOMBRA'], sprite: 'musguin', parts: P_('bola', 'antenas', 'ninguna', 'fieros', 'manchas', '#3bb273', '#9be564'), base: B_([39, 67, 32, 44, 38, 84]), stats: ST_([39, 67, 32, 44, 38, 84], [62, 111, 49, 69, 58, 142], [62, 111, 49, 69, 58, 142]), trait: 'certero', rate: 0.5 },
  chispo: { names: ['Larvasa', 'Mudascua', 'Cantascoria'], el: 'BICHO', el2: [null, 'FUEGO', 'FUEGO'], sprite: 'chispo', parts: P_('bola', 'antenas', 'ninguna', 'fieros', 'rayas', '#e84a5f', '#2b2d42'), base: B_([34, 47, 34, 49, 31, 37]), stats: ST_([34, 47, 34, 49, 31, 37], [48, 67, 48, 70, 44, 53], [73, 102, 73, 106, 65, 78]), trait: 'furia', rate: 0.45 },
  lumbri: { names: ['Granijón', 'Cribacrán', 'Vitrescoria'], el: 'ARENA', el2: [null, null, 'FUEGO'], sprite: 'lumbri', parts: P_('bestia', 'cuernos', 'pinchos', 'fieros', 'vientre', '#e8d49a', '#e84a5f'), base: B_([48, 69, 61, 31, 35, 39]), stats: ST_([48, 69, 61, 31, 35, 39], [68, 99, 87, 44, 50, 56], [90, 131, 115, 56, 65, 68]), trait: 'energico', rate: 0.45 },
  gotin: { names: ['Gotulina', 'Agujálida', 'Candelhielo'], el: 'AGUA', el2: [null, 'HIELO', 'HIELO'], sprite: 'gotin', parts: P_('flotante', 'antenas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#f4f1de'), base: B_([34, 23, 27, 59, 45, 50]), stats: ST_([34, 23, 27, 59, 45, 50], [52, 36, 40, 94, 68, 80], [69, 48, 53, 128, 92, 109]), trait: 'piel_dura', rate: 0.45 },
  anguilin: { names: ['Gotelín', 'Albatinta', 'Fénix de Resaca'], el: 'AGUA', el2: [null, 'VOLADOR', 'VOLADOR'], sprite: 'anguilin', parts: P_('ave', 'cresta', 'aleta', 'grandes', 'vientre', '#3a5bd9', '#f4f1de'), base: B_([50, 36, 41, 75, 57, 53]), stats: ST_([50, 36, 41, 75, 57, 53], [70, 51, 57, 107, 81, 77], [92, 64, 74, 142, 105, 98]), trait: 'certero', rate: 0.4 },
  anforisco: { names: ['Anforisco', 'Búcaro', 'Aljibacón'], el: 'AGUA', sprite: 'anforisco', parts: P_('bola', 'antenas', 'pinchos', 'grandes', 'manchas', '#2ec4b6', '#e8d49a'), base: B_([58, 32, 54, 58, 47, 20]), stats: ST_([58, 32, 54, 58, 47, 20], [82, 46, 77, 83, 67, 29], [107, 60, 101, 109, 88, 38]), trait: 'piel_dura', rate: 0.45 },
  zumbi: { names: ['Chispón', 'Cintavolt', 'Morayón'], el: 'RAYO', el2: 'AGUA', sprite: 'zumbi', parts: P_('serpiente', 'cresta', 'zigzag', 'fieros', 'rayas', '#9be564', '#2b2d42'), base: B_([57, 87, 46, 62, 49, 91]), stats: ST_([57, 87, 46, 62, 49, 91], [66, 102, 52, 70, 56, 106], [74, 117, 59, 77, 62, 120]), trait: 'energico', rate: 0.45 },
  voltio: { names: ['Triscayo', 'Voltliebre', 'Tronatimbal'], el: 'RAYO', sprite: 'voltio', parts: P_('bestia', 'largas', 'zigzag', 'fieros', 'vientre', '#6d6875', '#ffd166'), base: B_([37, 47, 30, 56, 33, 71]), stats: ST_([37, 47, 30, 56, 33, 71], [53, 66, 43, 80, 48, 101], [67, 85, 55, 106, 61, 134]), trait: 'veloz', rate: 0.4 },
  guijo: { names: ['Cencerrón', 'Peñacorno', 'Yacampán'], el: 'TIERRA', sprite: 'guijo', parts: P_('bestia', 'cuernos', 'esponjosa', 'felices', 'vientre', '#e0b87a', '#8d6e63'), base: B_([78, 88, 92, 30, 50, 29]), stats: ST_([78, 88, 92, 30, 50, 29], [94, 107, 112, 34, 58, 32], [111, 126, 131, 38, 67, 35]), trait: 'piel_dura', rate: 0.45 },
  cuarzin: { names: ['Gecuarzo', 'Prismeco', 'Geodóculo'], el: 'TIERRA', el2: [null, 'PSIQUICO', 'PSIQUICO'], sprite: 'cuarzin', parts: P_('bestia', 'cresta', 'pinchos', 'brillantes', 'manchas', '#c264d9', '#f4f1de'), base: B_([44, 23, 62, 68, 58, 19]), stats: ST_([44, 23, 62, 68, 58, 19], [63, 33, 88, 96, 83, 28], [83, 43, 115, 126, 109, 37]), trait: 'espinas', rate: 0.4 },
  dunario: { names: ['Dunario', 'Arenisco', 'Cronoesfinge'], el: 'ARENA', sprite: 'dunario', parts: P_('bestia', 'largas', 'esponjosa', 'grandes', 'vientre', '#e8d49a', '#f4f1de'), base: B_([46, 42, 57, 64, 57, 30]), stats: ST_([46, 42, 57, 64, 57, 30], [66, 59, 81, 91, 81, 42], [84, 73, 103, 122, 109, 55]), trait: 'certero', rate: 0.4 },
  miguelo: { names: ['Miguelo', 'Canrobleda', 'Canrobleda'], forms: 2, el: 'TIERRA', el2: [null, 'PLANTA', 'PLANTA'], sprite: 'miguelo', parts: P_('bestia', 'redondas', 'esponjosa', 'felices', 'vientre', '#c98b3c', '#f4f1de'), base: B_([54, 53, 57, 24, 37, 37]), stats: ST_([54, 53, 57, 24, 37, 37], [101, 104, 111, 44, 69, 66], [101, 104, 111, 44, 69, 66]), trait: 'veloz', rate: 0.5 },
  plumi: { names: ['Gaviete', 'Corsalcón', 'Corsalcón'], forms: 2, el: 'VOLADOR', el2: [null, 'AGUA', 'AGUA'], sprite: 'plumi', parts: P_('ave', 'cresta', 'ninguna', 'fieros', 'vientre', '#8d6e63', '#f4f1de'), base: B_([49, 74, 43, 31, 36, 74]), stats: ST_([49, 74, 43, 31, 36, 74], [80, 124, 71, 45, 54, 121], [80, 124, 71, 45, 54, 121]), trait: 'veloz', rate: 0.5 },
  brisin: { names: ['Velavela', 'Brotavela', 'Galeomanta'], el: 'VIENTO', sprite: 'brisin', parts: P_('flotante', 'ninguno', 'aleta', 'felices', 'vientre', '#2ec4b6', '#f4f1de'), base: B_([35, 31, 28, 48, 42, 63]), stats: ST_([35, 31, 28, 48, 42, 63], [49, 44, 39, 68, 60, 89], [71, 61, 54, 99, 86, 132]), trait: 'regenera', rate: 0.5 },
  sombrin: { names: ['Telumbrón', 'Bifazul', 'Telónima'], el: 'SOMBRA', sprite: 'sombrin', parts: P_('flotante', 'antenas', 'ninguna', 'brillantes', 'mascara', '#5b2a86', '#2b2d42'), base: B_([52, 34, 41, 86, 65, 74]), stats: ST_([52, 34, 41, 86, 65, 74], [64, 40, 49, 106, 79, 92], [75, 45, 57, 125, 93, 109]), trait: 'certero', rate: 0.35 },
  murci: { names: ['Hiluna', 'Crisáluna', 'Velaluna'], el: 'BICHO', el2: 'PSIQUICO', sprite: 'murci', parts: P_('ave', 'antenas', 'ninguna', 'grandes', 'vientre', '#c9b8ff', '#5b2a86'), base: B_([31, 26, 26, 43, 42, 50]), stats: ST_([31, 26, 26, 43, 42, 50], [45, 37, 37, 62, 60, 71], [67, 50, 52, 102, 98, 122]), trait: 'furia', rate: 0.5 },
  lumi: { names: ['Vitraluz', 'Prismólitro', 'Rosalumbre'], el: 'LUZ', sprite: 'lumi', parts: P_('ave', 'antenas', 'ninguna', 'brillantes', 'rayas', '#ffd166', '#c264d9'), base: B_([43, 25, 40, 56, 67, 32]), stats: ST_([43, 25, 40, 56, 67, 32], [62, 34, 56, 80, 97, 45], [82, 44, 73, 104, 127, 58]), trait: 'elemental', rate: 0.35 },
  // ---- nuevas (PIXELIA-Aventura-62-bestias.pdf) ----
  ojisa: { names: ['Ojisa', 'Vendóculo', 'Tormentóclope'], el: 'VIENTO', el2: [null, 'RAYO', 'RAYO'], sprite: 'ojisa', parts: P_('flotante', 'ninguno', 'ninguna', 'ciclope', 'liso', '#c0c0c0', '#4d9de0'), base: B_([46, 48, 44, 75, 41, 54]), stats: ST_([46, 48, 44, 75, 41, 54], [65, 69, 63, 107, 58, 77], [83, 88, 78, 143, 75, 103]), trait: 'certero', rate: 0.45 },
  canofidio: { names: ['Canofidio', 'Bicéfiro', 'Hidráberus'], el: 'SOMBRA', el2: [null, 'DRAGON', 'DRAGON'], sprite: 'canofidio', parts: P_('bestia', 'puntiagudas', 'pinchos', 'fieros', 'mascara', '#2b2d42', '#3bb273'), base: B_([57, 75, 48, 49, 39, 43]), stats: ST_([57, 75, 48, 49, 39, 43], [81, 108, 69, 70, 56, 62], [106, 142, 88, 91, 69, 82]), trait: 'furia', rate: 0.35 },
  guijutrin: { names: ['Guijutrín', 'Remutria', 'Azudria'], el: 'AGUA', el2: [null, null, 'TIERRA'], sprite: 'guijutrin', parts: P_('bestia', 'redondas', 'esponjosa', 'felices', 'vientre', '#8d6e63', '#f4f1de'), base: B_([50, 42, 50, 23, 31, 35]), stats: ST_([50, 42, 50, 23, 31, 35], [71, 60, 71, 33, 45, 50], [111, 91, 109, 45, 65, 76]), trait: 'regenera', rate: 0.45 },
  brujulo: { names: ['Brújulo', 'Ferrocola', 'Nautimán'], el: 'ARENA', el2: [null, 'ACERO', 'ACERO'], sprite: 'brujulo', parts: P_('bola', 'antenas', 'pinchos', 'grandes', 'rayas', '#8d6e63', '#c0c0c0'), base: B_([48, 44, 63, 51, 45, 28]), stats: ST_([48, 44, 63, 51, 45, 28], [68, 63, 90, 73, 64, 40], [90, 83, 116, 102, 82, 46]), trait: 'piel_dura', rate: 0.45 },
  bellotin: { names: ['Bellotín', 'Corcaza', 'Alcorciervo'], el: 'BICHO', el2: [null, 'PLANTA', 'PLANTA'], sprite: 'bellotin', parts: P_('bola', 'cuernos', 'ninguna', 'felices', 'manchas', '#c98b3c', '#3bb273'), base: B_([50, 57, 57, 32, 43, 46]), stats: ST_([50, 57, 57, 32, 43, 46], [71, 81, 81, 46, 61, 66], [98, 106, 102, 59, 78, 83]), trait: 'espinas', rate: 0.45 },
  salpico: { names: ['Salpico', 'Salzanca', 'Rosalina'], el: 'AGUA', el2: [null, null, 'HIELO'], sprite: 'salpico', parts: P_('ave', 'cresta', 'ninguna', 'grandes', 'vientre', '#f78fb3', '#f4f1de'), base: B_([35, 28, 31, 46, 52, 35]), stats: ST_([35, 28, 31, 46, 52, 35], [50, 39, 44, 65, 74, 51], [77, 59, 65, 97, 120, 76]), trait: 'veloz', rate: 0.45 },
  copalpin: { names: ['Copalpín', 'Cumulana', 'Tempalpaca'], el: 'VIENTO', el2: [null, 'RAYO', 'RAYO'], sprite: 'copalpin', parts: P_('bestia', 'largas', 'esponjosa', 'felices', 'vientre', '#f4f1de', '#4d9de0'), base: B_([44, 35, 34, 55, 55, 43]), stats: ST_([44, 35, 34, 55, 55, 43], [62, 50, 49, 79, 78, 62], [80, 66, 62, 103, 107, 75]), trait: 'energico', rate: 0.45 },
  tintajo: { names: ['Tintajo', 'Pergamín', 'Cartosepia'], el: 'AGUA', el2: [null, 'PSIQUICO', 'PSIQUICO'], sprite: 'tintajo', parts: P_('flotante', 'antenas', 'aleta', 'grandes', 'rayas', '#7b4ee0', '#f4f1de'), base: B_([41, 26, 34, 65, 51, 38]), stats: ST_([41, 26, 34, 65, 51, 38], [58, 38, 49, 92, 73, 55], [81, 50, 66, 133, 102, 76]), trait: 'certero', rate: 0.45 },
  barrotin: { names: ['Barrotín', 'Tejabufo', 'Calderapo'], el: 'TIERRA', el2: [null, 'FUEGO', 'FUEGO'], sprite: 'barrotin', parts: P_('bola', 'redondas', 'ninguna', 'dormilones', 'manchas', '#c2541f', '#e8d49a'), base: B_([54, 41, 50, 57, 36, 21]), stats: ST_([54, 41, 50, 57, 36, 21], [77, 59, 72, 82, 51, 30], [107, 76, 98, 121, 68, 39]), trait: 'piel_dura', rate: 0.45 },
  // ---- nuevas (PIXELIA-Aventura-122-bestias.pdf) ----
  ecolin: { names: ['Ecolín', 'Sonoreja', 'Noctisón'], el: 'SOMBRA', el2: [null, 'VOLADOR', 'VOLADOR'], sprite: 'ecolin', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#5b2a86', '#2b2d42'), base: B_([31, 27, 25, 47, 35, 65]), stats: ST_([31, 27, 25, 47, 35, 65], [45, 39, 35, 67, 50, 93], [69, 56, 50, 101, 72, 148]), trait: 'veloz', rate: 0.45 },
  gravin: { names: ['Gravín', 'Cobretopo', 'Taladrarca'], el: 'TIERRA', el2: [null, 'ACERO', 'ACERO'], sprite: 'gravin', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#8d6e63', '#e0b87a'), base: B_([50, 68, 67, 22, 35, 26]), stats: ST_([50, 68, 67, 22, 35, 26], [72, 98, 95, 32, 49, 37], [95, 131, 127, 39, 61, 44]), trait: 'piel_dura', rate: 0.45 },
  ajoloto: { names: ['Ajoloto', 'Nenúfaro', 'Lotolméc'], el: 'AGUA', el2: [null, 'PLANTA', 'PLANTA'], sprite: 'ajoloto', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#f4f1de'), base: B_([55, 30, 40, 53, 58, 27]), stats: ST_([55, 30, 40, 53, 58, 27], [78, 43, 58, 75, 83, 39], [103, 54, 75, 99, 112, 46]), trait: 'regenera', rate: 0.45 },
  ninforqui: { names: ['Ninforquí', 'Petalfilo', 'Orquimantis'], el: 'BICHO', el2: [null, 'PLANTA', 'PLANTA'], sprite: 'ninforqui', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#9be564', '#2b2d42'), base: B_([34, 65, 31, 26, 34, 58]), stats: ST_([34, 65, 31, 26, 34, 58], [48, 93, 44, 37, 49, 83], [69, 137, 62, 47, 68, 121]), trait: 'certero', rate: 0.45 },
  chispico: { names: ['Chispico', 'Horquillama', 'Milascua'], el: 'FUEGO', el2: [null, 'VOLADOR', 'VOLADOR'], sprite: 'chispico', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#ff8c42', '#ffd166'), base: B_([33, 40, 28, 51, 33, 60]), stats: ST_([33, 40, 28, 51, 33, 60], [48, 58, 41, 73, 47, 85], [66, 81, 56, 106, 68, 126]), trait: 'furia', rate: 0.45 },
  cabrihielo: { names: ['Cabrihielo', 'Triscarcha', 'Ibérgano'], el: 'HIELO', el2: [null, null, 'TIERRA'], sprite: 'cabrihielo', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#a8e4ff', '#f4f1de'), base: B_([49, 58, 54, 26, 44, 44]), stats: ST_([49, 58, 54, 26, 44, 44], [70, 82, 77, 38, 62, 63], [89, 107, 103, 48, 79, 84]), trait: 'piel_dura', rate: 0.45 },
  vitrolin: { names: ['Vitrolín', 'Prismababa', 'Vitracasa'], el: 'LUZ', el2: [null, null, 'PLANTA'], sprite: 'vitrolin', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#ffd166', '#f4f1de'), base: B_([44, 17, 65, 41, 62, 12]), stats: ST_([44, 17, 65, 41, 62, 12], [63, 24, 92, 59, 88, 18], [91, 33, 142, 84, 131, 20]), trait: 'espinas', rate: 0.45 },
  rayuelo: { names: ['Rayuelo', 'Espinajo', 'Zarbatán'], el: 'PLANTA', el2: [null, null, 'TIERRA'], sprite: 'rayuelo', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#3bb273', '#9be564'), base: B_([54, 69, 49, 24, 30, 34]), stats: ST_([54, 69, 49, 24, 30, 34], [77, 98, 70, 34, 43, 48], [107, 140, 95, 45, 57, 65]), trait: 'furia', rate: 0.45 },
  fosfin: { names: ['Fosfín', 'Cadenaluz', 'Farabismo'], el: 'AGUA', el2: [null, 'SOMBRA', 'SOMBRA'], sprite: 'fosfin', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#f4f1de'), base: B_([63, 30, 31, 68, 46, 22]), stats: ST_([63, 30, 31, 68, 46, 22], [90, 43, 44, 97, 66, 32], [133, 54, 58, 136, 91, 38]), trait: 'elemental', rate: 0.45 },
  pedreguin: { names: ['Pedregüín', 'Buitriza', 'Dunabuitre'], el: 'ARENA', el2: [null, 'VOLADOR', 'VOLADOR'], sprite: 'pedreguin', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#e8c872', '#8a6a24'), base: B_([39, 47, 39, 28, 36, 45]), stats: ST_([39, 47, 39, 28, 36, 45], [55, 67, 55, 40, 51, 65], [83, 101, 82, 59, 76, 96]), trait: 'certero', rate: 0.45 },
  grillon: { names: ['Grillín', 'Arcoélitro', 'Grillivario'], el: 'BICHO', el2: [null, null, 'PSIQUICO'], sprite: 'grillon', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#9be564', '#2b2d42'), base: B_([27, 24, 21, 48, 34, 53]), stats: ST_([27, 24, 21, 48, 34, 53], [38, 34, 31, 68, 49, 75], [62, 53, 46, 113, 80, 131]), trait: 'energico', rate: 0.45 },
  brumhoc: { names: ['Brumhoc', 'Hipnotapir', 'Onirápir'], el: 'PSIQUICO', el2: [null, null, 'SOMBRA'], sprite: 'brumhoc', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#f78fb3', '#7b4ee0'), base: B_([59, 26, 39, 62, 62, 23]), stats: ST_([59, 26, 39, 62, 62, 23], [84, 37, 56, 88, 89, 33], [111, 47, 72, 115, 119, 39]), trait: 'regenera', rate: 0.45 },
  perlafoca: { names: ['Perlafoca', 'Cintalba', 'Auroroca'], el: 'HIELO', el2: [null, null, 'LUZ'], sprite: 'perlafoca', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#a8e4ff', '#f4f1de'), base: B_([52, 29, 42, 56, 61, 38]), stats: ST_([52, 29, 42, 56, 61, 38], [75, 42, 59, 79, 86, 54], [98, 51, 77, 103, 116, 69]), trait: 'elemental', rate: 0.45 },
  tinterete: { names: ['Tinterete', 'Plumibis', 'Caligrafín'], el: 'VOLADOR', el2: [null, 'PSIQUICO', 'PSIQUICO'], sprite: 'tinterete', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#c0c0c0', '#f4f1de'), base: B_([33, 24, 29, 56, 48, 52]), stats: ST_([33, 24, 29, 56, 48, 52], [47, 35, 41, 80, 69, 74], [67, 47, 57, 116, 101, 113]), trait: 'certero', rate: 0.45 },
  hormatiz: { names: ['Hormatiz', 'Cobrera', 'Yunquimadre'], el: 'BICHO', el2: [null, 'FUEGO', 'FUEGO'], sprite: 'hormatiz', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#9be564', '#2b2d42'), base: B_([60, 64, 74, 28, 40, 14]), stats: ST_([60, 64, 74, 28, 40, 14], [85, 91, 106, 40, 58, 20], [112, 119, 145, 47, 74, 22]), trait: 'furia', rate: 0.45 },
  anillur: { names: ['Anillur', 'Bobinur', 'Magnetémur'], el: 'RAYO', el2: [null, null, 'ACERO'], sprite: 'anillur', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#ffd166', '#2b2d42'), base: B_([39, 50, 34, 46, 35, 67]), stats: ST_([39, 50, 34, 46, 35, 67], [55, 72, 48, 66, 50, 96], [72, 91, 61, 87, 63, 128]), trait: 'energico', rate: 0.45 },
  vilanejo: { names: ['Vilanejo', 'Púavilán', 'Vuelerizo'], el: 'PLANTA', el2: [null, null, 'VIENTO'], sprite: 'vilanejo', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#3bb273', '#9be564'), base: B_([30, 35, 32, 30, 28, 59]), stats: ST_([30, 35, 32, 30, 28, 59], [42, 50, 46, 43, 40, 83], [68, 83, 73, 62, 58, 144]), trait: 'espinas', rate: 0.45 },
  pozuga: { names: ['Pozuga', 'Anemonuga', 'Mareatolón'], el: 'AGUA', el2: [null, null, 'TIERRA'], sprite: 'pozuga', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#f4f1de'), base: B_([66, 39, 78, 39, 50, 14]), stats: ST_([66, 39, 78, 39, 50, 14], [94, 56, 112, 55, 72, 19], [124, 70, 151, 73, 94, 19]), trait: 'piel_dura', rate: 0.45 },
  alborico: { names: ['Alborico', 'Gallalbor', 'Heliogallo'], el: 'LUZ', el2: [null, null, 'FUEGO'], sprite: 'alborico', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#ffd166', '#f4f1de'), base: B_([42, 56, 37, 51, 34, 48]), stats: ST_([42, 56, 37, 51, 34, 48], [59, 80, 53, 72, 49, 68], [78, 107, 67, 94, 61, 89]), trait: 'veloz', rate: 0.45 },
  tiznince: { names: ['Tiznince', 'Umbrince', 'Obsilince'], el: 'SOMBRA', el2: [null, 'TIERRA', 'TIERRA'], sprite: 'tiznince', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#5b2a86', '#2b2d42'), base: B_([44, 72, 42, 28, 36, 68]), stats: ST_([44, 72, 42, 28, 36, 68], [63, 102, 60, 40, 52, 96], [84, 135, 75, 49, 67, 127]), trait: 'veloz', rate: 0.45 },
  // ---- nuevas (EQUIA-Bestiario-Lemur.pdf) ----
  // El PDF no trae numeros: estadisticas hechas a mano (el usuario dio el visto bueno) con el mismo reparto
  // por etapa que sus oficiales (etapa 1 = 43-54 %, etapa 2 = 66-77 % de la final) y totales finales de 486 a 555.
  candili: { names: ['Candilí', 'Mechapín', 'Farolince'], el: 'LUZ', sprite: 'candili', parts: P_('bestia', 'puntiagudas', 'esponjosa', 'grandes', 'vientre', '#f2c98a', '#ffd166'), base: B_([35, 29, 30, 56, 40, 59]), stats: ST_([35, 29, 30, 56, 40, 59], [52, 43, 44, 83, 59, 87], [70, 58, 60, 112, 80, 118]), trait: 'veloz', rate: 0.45 },
  vitralin: { names: ['Vitralín', 'Rosalaria', 'Cervitral'], el: 'LUZ', sprite: 'vitralin', parts: P_('bestia', 'cuernos', 'ninguna', 'grandes', 'manchas', '#bfe3d0', '#c264d9'), base: B_([49, 29, 47, 55, 66, 34]), stats: ST_([49, 29, 47, 55, 66, 34], [70, 42, 67, 79, 94, 49], [92, 55, 88, 104, 124, 65]), trait: 'piel_dura', rate: 0.45 },
  hilvan: { names: ['Hilván', 'Zurcapa', 'Mantélago'], el: 'SOMBRA', sprite: 'hilvan', parts: P_('bestia', 'redondas', 'esponjosa', 'fieros', 'mascara', '#2b2d42', '#7b4ee0'), base: B_([34, 49, 31, 42, 37, 60]), stats: ST_([34, 49, 31, 42, 37, 60], [50, 73, 46, 62, 55, 88], [68, 98, 62, 84, 74, 119]), trait: 'certero', rate: 0.45 },
  tiznin: { names: ['Tiznín', 'Velatinta', 'Loborrón'], el: 'SOMBRA', sprite: 'tiznin', parts: P_('bestia', 'puntiagudas', 'esponjosa', 'fieros', 'manchas', '#6d6875', '#c2185b'), base: B_([44, 65, 36, 28, 34, 62]), stats: ST_([44, 65, 36, 28, 34, 62], [63, 94, 52, 40, 50, 90], [84, 126, 70, 54, 66, 120]), trait: 'furia', rate: 0.45 },
  lembris: { names: ['Lembris', 'Ascualem', 'Ignimaki'], el: 'FUEGO', sprite: 'lembris', parts: P_('bestia', 'redondas', 'llama', 'grandes', 'rayas', '#8d8d8d', '#ff8c42'), base: B_([37, 39, 32, 59, 38, 57]), stats: ST_([37, 39, 32, 59, 38, 57], [54, 57, 46, 87, 56, 84], [72, 76, 62, 116, 74, 112]), trait: 'elemental', rate: 0.45 },
  chisquir: { names: ['Chisquir', 'Ascuardo', 'Fraguardo'], el: 'FUEGO', sprite: 'chisquir', parts: P_('bestia', 'puntiagudas', 'esponjosa', 'fieros', 'vientre', '#c2541f', '#e8d49a'), base: B_([53, 65, 64, 29, 43, 35]), stats: ST_([53, 65, 64, 29, 43, 35], [75, 92, 91, 42, 62, 50], [98, 120, 118, 54, 80, 65]), trait: 'piel_dura', rate: 0.45 },
  picantejo: { names: ['Picantejo', 'Guindallo', 'Capsardón'], el: 'FUEGO', sprite: 'picantejo', parts: P_('bestia', 'cresta', 'llama', 'fieros', 'vientre', '#ff8c42', '#e84a5f'), base: B_([35, 58, 32, 46, 30, 44]), stats: ST_([35, 58, 32, 46, 30, 44], [52, 86, 47, 68, 44, 65], [70, 116, 64, 92, 60, 88]), trait: 'furia', rate: 0.45 },
  briseta: { names: ['Briseta', 'Cometín', 'Rayavela'], el: 'VIENTO', sprite: 'briseta', parts: P_('flotante', 'ninguno', 'aleta', 'grandes', 'vientre', '#a8e4ff', '#f4f1de'), base: B_([27, 31, 26, 46, 31, 67]), stats: ST_([27, 31, 26, 46, 31, 67], [41, 47, 40, 70, 47, 101], [58, 66, 56, 98, 66, 142]), trait: 'veloz', rate: 0.45 },
  silbico: { names: ['Silbico', 'Ocarivo', 'Sonacresta'], el: 'VIENTO', sprite: 'silbico', parts: P_('ave', 'cresta', 'esponjosa', 'grandes', 'manchas', '#2ec4b6', '#e8d49a'), base: B_([41, 32, 38, 59, 53, 44]), stats: ST_([41, 32, 38, 59, 53, 44], [58, 46, 56, 86, 76, 64], [78, 62, 74, 114, 102, 85]), trait: 'certero', rate: 0.45 },
  lanubin: { names: ['Lanubín', 'Vellalto', 'Carnerube'], el: 'VIENTO', sprite: 'lanubin', parts: P_('bestia', 'cuernos', 'esponjosa', 'felices', 'liso', '#f4f1de', '#c9b8ff'), base: B_([64, 50, 56, 36, 52, 27]), stats: ST_([64, 50, 56, 36, 52, 27], [91, 71, 80, 51, 74, 38], [118, 92, 104, 66, 96, 49]), trait: 'energico', rate: 0.45 },
  granujo: { names: ['Granujo', 'Dunabro', 'Tamizonte'], el: 'ARENA', sprite: 'granujo', parts: P_('bestia', 'cuernos', 'pinchos', 'fieros', 'rayas', '#c9a36a', '#8d6e63'), base: B_([47, 57, 62, 25, 36, 35]), stats: ST_([47, 57, 62, 25, 36, 35], [69, 82, 90, 36, 52, 51], [92, 110, 120, 48, 70, 68]), trait: 'espinas', rate: 0.45 },
  datilo: { names: ['Dátilo', 'Dromuna', 'Dunámide'], el: 'ARENA', sprite: 'datilo', parts: P_('bestia', 'largas', 'esponjosa', 'felices', 'vientre', '#e8d49a', '#c98b3c'), base: B_([64, 48, 67, 39, 55, 22]), stats: ST_([64, 48, 67, 39, 55, 22], [90, 67, 94, 55, 78, 31], [118, 88, 124, 72, 102, 41]), trait: 'regenera', rate: 0.45 },
  voltin: { names: ['Voltín', 'Chisparpa', 'Dinanguila'], el: 'AGUA', el2: 'RAYO', sprite: 'voltin', parts: P_('serpiente', 'antenas', 'zigzag', 'brillantes', 'rayas', '#3a5bd9', '#ffd166'), base: B_([42, 47, 36, 61, 40, 49]), stats: ST_([42, 47, 36, 61, 40, 49], [60, 68, 52, 88, 58, 71], [84, 94, 72, 122, 80, 98]), trait: 'energico', rate: 0.45 },
  bambulin: { names: ['Bambulín', 'Remachoso', 'Forjambú'], el: 'PLANTA', el2: 'ACERO', sprite: 'bambulin', parts: P_('bestia', 'redondas', 'esponjosa', 'grandes', 'mascara', '#c2541f', '#3bb273'), base: B_([51, 68, 63, 29, 45, 30]), stats: ST_([51, 68, 63, 29, 45, 30], [72, 96, 90, 40, 64, 42], [96, 128, 120, 54, 86, 56]), trait: 'espinas', rate: 0.45 },
  nivilla: { names: ['Nivilla', 'Prismelia', 'Oraculusa'], el: 'HIELO', el2: 'PSIQUICO', sprite: 'nivilla', parts: P_('flotante', 'antenas', 'ninguna', 'brillantes', 'liso', '#c9b8ff', '#a8e4ff'), base: B_([36, 20, 34, 57, 52, 41]), stats: ST_([36, 20, 34, 57, 52, 41], [55, 30, 51, 87, 79, 63], [84, 46, 78, 132, 120, 95]), trait: 'elemental', rate: 0.45 },
  // ---- nuevas (EQUIA-20-familias-estadisticas.pdf): estadisticas, niveles y habilidad OFICIALES del usuario ----
  saiga: { names: ['Narizca', 'Saigreda', 'Siroga'], el: 'ARENA', el2: 'VIENTO', sprite: 'saiga', hab: 'Dunas de Azahar', desc: 'El hocico rastreador da paso a cuernos huecos. En la etapa final, sus varillas sostienen un abanico que desvía la arena.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#e8d49a', '#a8e4ff'), base: B_([47, 49, 33, 40, 51, 71]), stats: ST_([47, 49, 33, 40, 51, 71], [65, 81, 49, 52, 68, 88], [82, 96, 66, 70, 90, 106]), trait: 'filtro_polvo', rate: 0.45 },
  okapi: { names: ['Listín', 'Ocafolio', 'Doselapi'], el: 'PLANTA', el2: 'LUZ', sprite: 'okapi', hab: 'Bosque de Villa Albor', desc: 'Las rayas de las patas identifican a la familia. Una hoja se convierte en espaldera y después en una copa con raíces colgantes.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#3bb273', '#ffd166'), base: B_([50, 44, 43, 49, 60, 41]), stats: ST_([50, 44, 43, 49, 60, 41], [75, 62, 70, 71, 83, 39], [95, 78, 84, 92, 102, 54]), trait: 'paso_moteado', rate: 0.45 },
  binturong: { names: ['Bintín', 'Ramurón', 'Nocturong'], el: 'SOMBRA', el2: 'PLANTA', sprite: 'binturong', hab: 'Copas de Soto Umbrío', desc: 'La cría se abraza a su cola. Después aprende a colgarse de ella y termina usándola como una extremidad de apoyo.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#5b2a86', '#3bb273'), base: B_([61, 48, 52, 30, 54, 37]), stats: ST_([61, 48, 52, 30, 54, 37], [77, 78, 69, 44, 74, 49], [100, 95, 92, 60, 94, 55]), trait: 'cola_prensil', rate: 0.45 },
  solenodonte: { names: ['Hocidón', 'Solengrieta', 'Ferródonte'], el: 'TIERRA', el2: 'ACERO', sprite: 'solenodonte', hab: 'Galerías del dique', desc: 'Las patas cortas de la cría se unen como una pala al excavar. El adulto se incorpora para trabajar con dos grandes garras metálicas.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#8d6e63', '#c0c0c0'), base: B_([45, 57, 51, 30, 41, 60]), stats: ST_([45, 57, 51, 30, 41, 60], [62, 90, 83, 36, 53, 67], [79, 112, 98, 52, 72, 84]), trait: 'hocico_sonda', rate: 0.45 },
  desman: { names: ['Desmita', 'Cauchón', 'Riberdes'], el: 'AGUA', el2: 'TIERRA', sprite: 'desman', hab: 'Acequias del puerto', desc: 'Los pies palmeados impulsan a la cría. La cola adquiere forma de timón y los antebrazos adultos se despliegan como remos.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#8d6e63'), base: B_([47, 43, 51, 46, 42, 57]), stats: ST_([47, 43, 51, 46, 42, 57], [68, 62, 67, 70, 56, 73], [88, 84, 89, 85, 73, 82]), trait: 'margen_blando', rate: 0.45 },
  secretario: { names: ['Plumajez', 'Zancalfe', 'Mariscala'], el: 'VOLADOR', el2: 'ACERO', sprite: 'secretario', hab: 'Llanos del vigía', desc: 'El polluelo pasa de descansar sobre los pies a correr sobre zancas. La etapa final desarrolla una capa de plumas y grebas.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#c9b8ff', '#c0c0c0'), base: B_([47, 56, 46, 31, 41, 67]), stats: ST_([47, 56, 46, 31, 41, 67], [56, 93, 58, 40, 53, 100], [75, 113, 78, 55, 69, 117]), trait: 'paso_marcial', rate: 0.45 },
  potoo: { names: ['Troncú', 'Estacú', 'Nictocón'], el: 'SOMBRA', el2: 'VOLADOR', sprite: 'potoo', hab: 'Linderos de Soto Umbrío', desc: 'El polluelo imita un nudo de madera. La fase intermedia imita una rama rota y la adulta extiende sus alas como una copa hueca.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#5b2a86', '#c9b8ff'), base: B_([55, 32, 49, 52, 61, 32]), stats: ST_([55, 32, 49, 52, 61, 32], [74, 46, 69, 78, 80, 44], [92, 62, 79, 103, 97, 62]), trait: 'rama_quieta', rate: 0.45 },
  kakapo: { names: ['Musgapo', 'Kaporama', 'Frondapo'], el: 'PLANTA', el2: 'TIERRA', sprite: 'kakapo', hab: 'Huertas del valle', desc: 'Del plumón brota musgo. La espalda de la segunda fase recoge semillas y la última sostiene un jardín de helechos.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#3bb273', '#8d6e63'), base: B_([64, 41, 53, 45, 48, 33]), stats: ST_([64, 41, 53, 45, 48, 33], [90, 60, 85, 59, 71, 28], [112, 79, 104, 76, 87, 40]), trait: 'manto_musgo', rate: 0.45 },
  olm: { names: ['Olmilo', 'Grutolm', 'Velolm'], el: 'AGUA', el2: 'PSIQUICO', sprite: 'olm', hab: 'Gruta del agua quieta', desc: 'La larva navega con branquias pequeñas. El cuerpo se alarga y las branquias maduras forman un disco sensorial.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#f78fb3'), base: B_([44, 25, 35, 66, 62, 50]), stats: ST_([44, 25, 35, 66, 62, 50], [64, 37, 53, 92, 85, 60], [84, 50, 69, 112, 110, 70]), trait: 'pulso_cueva', rate: 0.45 },
  glaucus: { names: ['Glaucín', 'Cerazul', 'Pelaglau'], el: 'AGUA', el2: 'HIELO', sprite: 'glaucus', hab: 'Bajío de cristal', desc: 'Los apéndices de la cría dibujan una estrella. La segunda fase adopta forma de flecha y la final despliega seis ramas de hielo.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#a8e4ff'), base: B_([36, 32, 37, 70, 48, 62]), stats: ST_([36, 32, 37, 70, 48, 62], [52, 54, 51, 95, 67, 80], [69, 62, 69, 120, 88, 95]), trait: 'ceratas_frias', rate: 0.45 },
  limulo: { names: ['Límulo', 'Bronzulmo', 'Bastilimo'], el: 'AGUA', el2: 'ACERO', sprite: 'limulo', hab: 'Playa del armisticio', desc: 'El disco de la cría se convierte en escudo triangular. El adulto abre placas laterales bajo una coraza escalonada.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#c0c0c0'), base: B_([54, 48, 76, 30, 46, 28]), stats: ST_([54, 48, 76, 30, 46, 28], [81, 73, 110, 38, 61, 27], [102, 93, 131, 53, 80, 35]), trait: 'coraza_antigua', rate: 0.45 },
  sifonoforo: { names: ['Sifonín', 'Velacol', 'Coralonia'], el: 'AGUA', el2: 'LUZ', sprite: 'sifonoforo', hab: 'Mar abierto del faro', desc: 'Una campana inicial se divide en módulos que nadan en fila. La colonia madura se organiza alrededor de un flotador central.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#ffd166'), base: B_([52, 22, 34, 66, 61, 49]), stats: ST_([52, 22, 34, 66, 61, 49], [74, 36, 52, 90, 84, 58], [98, 42, 68, 111, 111, 68]), trait: 'colonia_viva', rate: 0.45 },
  jirafa: { names: ['Cuellín', 'Bisagón', 'Grujirafa'], el: 'BICHO', el2: 'ACERO', sprite: 'jirafa', hab: 'Talleres del bosque', desc: 'La larva carece de élitros. Al madurar aparecen las alas rojas y un cuello articulado que el adulto despliega como una grúa.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#9be564', '#c0c0c0'), base: B_([52, 56, 58, 24, 46, 44]), stats: ST_([52, 56, 58, 24, 46, 44], [60, 86, 74, 34, 59, 74], [80, 108, 99, 46, 75, 83]), trait: 'cuello_bisagra', rate: 0.45 },
  garuda: { names: ['Garuní', 'Aureala', 'Garudalto'], el: 'LUZ', el2: 'VOLADOR', sprite: 'garuda', hab: 'Cornisa del amanecer', desc: 'El polluelo adquiere una postura erguida. El guardián adulto despliega abanicos de plumas alrededor de su corona solar.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#ffd166', '#c9b8ff'), base: B_([51, 58, 45, 44, 43, 56]), stats: ST_([51, 58, 45, 44, 43, 56], [66, 97, 56, 63, 51, 79], [83, 115, 75, 81, 70, 97]), trait: 'ala_alba', rate: 0.3 },
  kelpie: { names: ['Juncalín', 'Crincharco', 'Kelpinar'], el: 'AGUA', el2: 'SOMBRA', sprite: 'kelpie', hab: 'Estuario de las barcas', desc: 'La crin del potro retiene agua. Después le brotan juncos y la última fase arrastra una estela con forma de corriente.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#5b2a86'), base: B_([48, 55, 40, 49, 45, 56]), stats: ST_([48, 55, 40, 49, 45, 56], [66, 87, 57, 75, 59, 66], [86, 106, 77, 92, 78, 78]), trait: 'crin_junco', rate: 0.3 },
  gorgona: { names: ['Ofidia', 'Serpivela', 'Gorgálida'], el: 'PSIQUICO', el2: 'TIERRA', sprite: 'gorgona', hab: 'Galería de estatuas', desc: 'La cría se enrosca en una máscara. La capucha intermedia da origen a las serpientes que rodean el rostro de la gorgona.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#f78fb3', '#8d6e63'), base: B_([44, 36, 57, 59, 48, 45]), stats: ST_([44, 36, 57, 59, 48, 45], [65, 54, 88, 84, 66, 43], [85, 66, 107, 110, 80, 58]), trait: 'mirada_petrea', rate: 0.3 },
  hipocampo: { names: ['Hipoleta', 'Coralcrín', 'Hipocoral'], el: 'AGUA', el2: 'DRAGON', sprite: 'hipocampo', hab: 'Arrecife de los pilotos', desc: 'La silueta vertical de la cría cambia cuando le crecen las patas delanteras. El adulto se alza sobre una gran cola con aletas.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#4d9de0', '#7b4ee0'), base: B_([47, 40, 47, 63, 50, 50]), stats: ST_([47, 40, 47, 63, 50, 50], [69, 67, 63, 87, 67, 59], [88, 80, 83, 111, 89, 70]), trait: 'marea_alta', rate: 0.3 },
  esfinge: { names: ['Enigat', 'Acertara', 'Esfíngora'], el: 'ARENA', el2: 'PSIQUICO', sprite: 'esfinge', hab: 'Archivo de las dunas', desc: 'El cachorro conserva una máscara rota. Las tablillas de su lomo dan paso al arco de alas de la esfinge.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#e8d49a', '#f78fb3'), base: B_([52, 47, 49, 58, 49, 38]), stats: ST_([52, 47, 49, 58, 49, 38], [72, 59, 80, 82, 77, 37], [91, 79, 95, 108, 92, 50]), trait: 'enigma', rate: 0.3 },
  sleipnir: { names: ['Potrocho', 'Octogalo', 'Sleipnival'], el: 'HIELO', el2: 'VIENTO', sprite: 'sleipnir', hab: 'Paso de la escarcha', desc: 'Las marcas dobles de las pezuñas anticipan las nuevas patas. El adulto galopa con cuatro pares y una crin de escarcha.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#a8e4ff', '#a8e4ff'), base: B_([50, 51, 41, 36, 42, 77]), stats: ST_([50, 51, 41, 36, 42, 77], [64, 80, 53, 54, 59, 104], [85, 99, 72, 69, 77, 121]), trait: 'ocho_huellas', rate: 0.3 },
  quimera: { names: ['Quimerín', 'Trifauce', 'Quimérgnea'], el: 'FUEGO', el2: 'DRAGON', sprite: 'quimera', hab: 'Cráter de Caldera Roja', desc: 'Primero domina la forma de cachorro. El segundo estadio desarrolla los rasgos caprinos y la cola madura adquiere su propia cabeza.', parts: P_('bestia', 'redondas', 'ninguna', 'grandes', 'vientre', '#ff8c42', '#7b4ee0'), base: B_([52, 66, 43, 53, 39, 47]), stats: ST_([52, 66, 43, 53, 39, 47], [74, 91, 63, 76, 54, 57], [91, 108, 79, 104, 72, 72]), trait: 'tres_alientos', rate: 0.3 },
  // ---- pseudolegendarios (raros) ----
  velisco: { names: ['Velisco', 'Criptasaur', 'Basiluto'], el: 'SOMBRA', el2: [null, 'TIERRA', 'TIERRA'], sprite: 'velisco', pseudo: true, only: 'LUZ', parts: P_('serpiente', 'cuernos', 'pinchos', 'fieros', 'mascara', '#2b2d42', '#f4f1de'), base: B_([63, 78, 72, 30, 44, 37]), stats: ST_([63, 78, 72, 30, 44, 37], [89, 112, 104, 42, 62, 52], [119, 152, 143, 47, 77, 62]), trait: 'furia', rate: 0.18 },
  lumbrelo: { names: ['Lumbrelo', 'Vitrábice', 'Arcatrón'], el: 'LUZ', el2: [null, 'HIELO', 'HIELO'], sprite: 'lumbrelo', pseudo: true, only: 'SOMBRA', parts: P_('bestia', 'cuernos', 'esponjosa', 'grandes', 'vientre', '#f4f1de', '#ffd166'), base: B_([51, 34, 45, 76, 73, 46]), stats: ST_([51, 34, 45, 76, 73, 46], [72, 46, 60, 112, 107, 65], [93, 57, 76, 149, 141, 84]), trait: 'elemental', rate: 0.18 },
  albor: { names: ['Potrón', 'Astrolauro', 'Sagitarco'], el: 'PSIQUICO', el2: 'ACERO', sprite: 'albor', pseudo: true, parts: P_('bestia', 'largas', 'esponjosa', 'grandes', 'vientre', '#f4f1de', '#4d9de0'), base: B_([66, 94, 59, 57, 56, 84]), stats: ST_([66, 94, 59, 57, 56, 84], [75, 111, 66, 63, 63, 100], [93, 142, 82, 77, 78, 128]), trait: 'certero', rate: 0.18 },   // forma final: 600 (peticion del usuario)
  nivo: { names: ['Nivó', 'Lincófilo', 'Grifalud'], el: 'HIELO', el2: 'VOLADOR', sprite: 'nivo', pseudo: true, parts: P_('ave', 'puntiagudas', 'esponjosa', 'fieros', 'vientre', '#f4f1de', '#e0b87a'), base: B_([39, 55, 37, 47, 57, 61]), stats: ST_([39, 55, 37, 47, 57, 61], [56, 79, 52, 67, 82, 87], [80, 111, 74, 95, 116, 124]), trait: 'veloz', rate: 0.18 },   // forma final: 600 (peticion del usuario)
  // ---- antiguos (sin uso en la historia) ----
  nulox: { names: ['Nulito', 'Nulón', 'Nulox'], el: 'SOMBRA', parts: P_('flotante', 'cuernos', 'pinchos', 'ciclope', 'mascara', '#2b2d42', '#e84a5f'), base: { hp: 80, atk: 85, def: 75, spa: 85, sdf: 75, spd: 75 }, trait: 'furia', rate: 0.05, special: true },
};
// iniciales (no aparecen en estado salvaje). Usan sprites/inicial1..3.png si existen.
SPECIES.ini1 = { names: ['Ascuaña', 'Tejascua', 'Piroplaca'], el: 'FUEGO', el2: [null, null, 'TIERRA'], sprite: 'inicial1', starter: true,
  desc: 'Un pangolín que guarda una brasa en el pecho. Cuanto más se emociona, más calienta.',
  parts: { body: 'bestia', head: 'puntiagudas', tail: 'llama', eyes: 'grandes', pattern: 'vientre', c1: '#ff8c42', c2: '#ffd166' },
  base: B_([56, 62, 70, 39, 40, 23]), stats: ST_([56, 62, 70, 39, 40, 23], [81, 91, 101, 57, 56, 34], [110, 140, 145, 65, 76, 39]), trait: 'furia', rate: 0.45 };
SPECIES.ini2 = { names: ['Nácaro', 'Rízamar', 'Marearca'], el: 'AGUA', el2: [null, null, 'DRAGON'], sprite: 'inicial2', starter: true,
  desc: 'Un dragoncito de nácar que nada entre corales. Es tímido, pero muy leal.',
  parts: { body: 'erguido', head: 'redondas', tail: 'aleta', eyes: 'grandes', pattern: 'vientre', c1: '#4d9de0', c2: '#f4f1de' },
  base: B_([45, 55, 46, 63, 47, 34]), stats: ST_([45, 55, 46, 63, 47, 34], [65, 80, 66, 91, 68, 50], [86, 108, 90, 136, 93, 62]), trait: 'piel_dura', rate: 0.45 };
SPECIES.ini3 = { names: ['Brotajo', 'Zarzón', 'Pomarraíz'], el: 'PLANTA', el2: [null, null, 'TIERRA'], sprite: 'inicial3', starter: true,
  desc: 'Un tejón con un brote en la cabeza. Le encanta tomar el sol y escarbar.',
  parts: { body: 'bestia', head: 'largas', tail: 'hoja', eyes: 'felices', pattern: 'manchas', c1: '#3bb273', c2: '#9be564' },
  base: B_([68, 51, 59, 39, 50, 23]), stats: ST_([68, 51, 59, 39, 50, 23], [98, 75, 85, 57, 71, 34], [140, 95, 110, 65, 130, 35]), trait: 'regenera', rate: 0.45 };
const STARTER_SPECIES = ['ini1', 'ini2', 'ini3'];
// colores para personalizar (null = original)
const COLOR_CHOICES = PALETTE.concat(['#b8001f', '#ff4fa3', '#00a86b', '#0b6e99', '#5b2a86', '#c0c0c0', '#ffffff', '#1a1a2e', '#d4af37', '#7fffd4', '#ff9e9e', '#9e7bff']);

// legendarios de cada bando (se capturan al final de la historia)
SPECIES.leg_luz = { names: ['Aurevía', 'Aurevía', 'Aurevía'], el: 'LUZ', sprite: 'legendario_luz', legend: true, special: true,
  parts: { body: 'ave', head: 'cresta', tail: 'esponjosa', eyes: 'brillantes', pattern: 'vientre', c1: '#ffd166', c2: '#f4f1de' },
  base: B_([107, 55, 82, 166, 143, 127]), stats: ST_([107, 55, 82, 166, 143, 127], [107, 55, 82, 166, 143, 127], [107, 55, 82, 166, 143, 127]), trait: 'elemental', rate: 0.14 };
SPECIES.leg_sombra = { names: ['Umbroscén', 'Umbroscén', 'Umbroscén'], el: 'SOMBRA', sprite: 'legendario_sombra', legend: true, special: true,
  parts: { body: 'bestia', head: 'cuernos', tail: 'pinchos', eyes: 'brillantes', pattern: 'mascara', c1: '#3a2a5a', c2: '#c264d9' },
  base: B_([113, 165, 91, 62, 98, 151]), stats: ST_([113, 165, 91, 62, 98, 151], [113, 165, 91, 62, 98, 151], [113, 165, 91, 62, 98, 151]), trait: 'certero', rate: 0.14 };
const SPECIES_ORDER = ['ini1', 'ini2', 'ini3', 'brotin', 'musguin', 'bellotin', 'chispo', 'lumbri', 'barrotin', 'gotin', 'anguilin', 'anforisco', 'guijutrin', 'salpico', 'tintajo',
  'zumbi', 'voltio', 'copalpin', 'guijo', 'cuarzin', 'dunario', 'miguelo', 'brujulo', 'plumi', 'brisin', 'ojisa', 'sombrin', 'murci', 'canofidio', 'lumi',
  'ecolin', 'gravin', 'ajoloto', 'ninforqui', 'chispico', 'cabrihielo', 'vitrolin', 'rayuelo', 'fosfin', 'pedreguin', 'grillon', 'brumhoc', 'perlafoca', 'tinterete', 'hormatiz', 'anillur', 'vilanejo', 'pozuga', 'alborico', 'tiznince',
  'candili', 'vitralin', 'hilvan', 'tiznin', 'lembris', 'chisquir', 'picantejo', 'briseta', 'silbico', 'lanubin', 'granujo', 'datilo', 'voltin', 'bambulin', 'nivilla',
  'saiga', 'okapi', 'binturong', 'solenodonte', 'desman', 'secretario', 'potoo', 'kakapo', 'olm', 'glaucus', 'limulo', 'sifonoforo', 'jirafa', 'garuda', 'kelpie', 'gorgona', 'hipocampo', 'esfinge', 'sleipnir', 'quimera',
  'velisco', 'lumbrelo', 'albor', 'nivo', 'leg_luz', 'leg_sombra'];
// ------------------------------------------------------------ bandos
const FACTIONS = {
  LUZ: { n: 'Orden de la Luz', s: 'Luz', leader: 'Capitana Aurora', col: '#ffd166', dark: '#8a5a10', legend: 'leg_luz',
    pal: { hair: '#f0d57a', shirt: '#f4f1de', pants: '#ffd166', skin: '#f2c29b', shoes: '#b08a2a' },
    leaderPal: { hair: '#ffd166', shirt: '#ffffff', pants: '#c98b3c', skin: '#f6d3b3', shoes: '#b08a2a' },
    eco: ['lumi', 'albor'], motto: 'Que nadie vuelva a perder a un ser querido por un peligro que se podía prever.',
    desc: 'Quieren despertar a Aurevía para que el antiguo faro muestre a toda la región la senda en la que menos vidas se pierden.' },
  SOMBRA: { n: 'Clan de la Sombra', s: 'Sombra', leader: 'Maestro Noctis', col: '#9a5cff', dark: '#3a1f6a', legend: 'leg_sombra',
    pal: { hair: '#2b2d42', shirt: '#6d4fb0', pants: '#2b2d42', skin: '#e6c8b0', shoes: '#1b1424' },
    leaderPal: { hair: '#c264d9', shirt: '#2b2d42', pants: '#1b1424', skin: '#d8d0e0', shoes: '#7b4ee0' },
    eco: ['sombrin', 'canofidio'], motto: 'Que cada persona pueda decidir su futuro, incluso si se equivoca.',
    desc: 'Quieren despertar a Umbroscén para que los caminos que quedaron en sombra sigan siendo posibles.' },
};
const otherFaction = f => f === 'LUZ' ? 'SOMBRA' : 'LUZ';

// ------------------------------------------------------------ reparto de NPC (PIXELIA-Reparto-NPC.pdf)
// sprites/npc/<id>/mapa.png (64x64) + ilustracion.png
const NPC_INFO = {
  elmo: { n: 'Elmo', r: 'Caballero de la dehesa' }, aixa: { n: 'Aixa', r: 'Caballera del puerto' },
  lola: { n: 'Lola', r: 'Abuela hortelana' }, reme: { n: 'Reme', r: 'Abuela narradora' },
  tomas: { n: 'Tomás', r: 'Abuelo farero' }, biel: { n: 'Biel', r: 'Abuelo carpintero' },
  nico: { n: 'Nico', r: 'Niño de los recados' }, vera: { n: 'Vera', r: 'Niña de la cometa' },
  leo: { n: 'Leo', r: 'Niño dibujante' }, mar: { n: 'Mar', r: 'Niña jardinera' },
  nadir: { n: 'Nadir', r: 'Profesor del laboratorio' }, nil: { n: 'Nil', r: 'Ayudante de análisis' }, uma: { n: 'Uma', r: 'Ayudante de campo' },
  iria: { n: 'Iria', r: 'Profesora del laboratorio' }, sol: { n: 'Sol', r: 'Ayudante de óptica' }, teo: { n: 'Teo', r: 'Ayudante de campo' },
  aurelio: { n: 'Aurelio', r: 'Líder' }, elara: { n: 'Elara', r: 'Capitana' }, daro: { n: 'Daro', r: 'Explorador' }, ines: { n: 'Inés', r: 'Técnica de lentes' },
  vesna: { n: 'Vesna', r: 'Líder' }, kael: { n: 'Kael', r: 'Capitán' }, nera: { n: 'Nera', r: 'Exploradora' }, bruno: { n: 'Bruno', r: 'Ingeniero' },
  // Ivo, tu companero y rival (PIXELIA-Rival.pdf): un traje por bando, con 4 direcciones, caminata y sprite de cuerpo entero
  cora: { n: 'Cora', r: 'Vecina del comedor (broche de la Luz)', dirs: true }, lena: { n: 'Lena', r: 'Vecina del comedor (broche de la Sombra)', dirs: true },
  ivo_luz: { n: 'Ivo', r: 'Compañero y rival (Orden de la Luz)', dirs: true, body: true }, ivo_sombra: { n: 'Ivo', r: 'Compañero y rival (Clan de la Sombra)', dirs: true, body: true },
};
FACTIONS.LUZ.cast = { prof: 'iria', helper: 'sol', field: 'teo', leader: 'aurelio', captain: 'elara', explorer: 'daro', tech: 'ines' };
FACTIONS.SOMBRA.cast = { prof: 'nadir', helper: 'nil', field: 'uma', leader: 'vesna', captain: 'kael', explorer: 'nera', tech: 'bruno' };
FACTIONS.LUZ.leader = 'Aurelio'; FACTIONS.SOMBRA.leader = 'Vesna';
// nombre con articulo correcto (la Orden / el Clan)
Object.assign(FACTIONS.LUZ, { la: 'la Orden de la Luz', ala: 'a la Orden de la Luz', dela: 'de la Orden de la Luz' });
Object.assign(FACTIONS.SOMBRA, { la: 'el Clan de la Sombra', ala: 'al Clan de la Sombra', dela: 'del Clan de la Sombra' });
const npcName = id => NPC_INFO[id].n;
const npcUp = id => NPC_INFO[id].n.toUpperCase();

// ------------------------------------------------------------ sprites en imagen
// Archivos opcionales en la carpeta sprites/ (ver LEEME.txt). Si existen, sustituyen al dibujo generado.
// ids que se buscan como archivos sueltos (sprites/<id>.png). Los del manifiesto sprites.json no necesitan estar aqui.
const SPRITE_IDS = [];

// ------------------------------------------------------------ objetos
const ITEMS = {
  esfera: { n: 'Esfera Eco', price: 100, d: 'Captura ecos salvajes.', catch: 1 },
  superesfera: { n: 'Superesfera', price: 300, d: 'Captura mejor que la normal.', catch: 1.6 },
  ultraesfera: { n: 'Ultraesfera', price: 700, d: 'La mejor esfera de captura.', catch: 2.5 },
  pocion: { n: 'Poción', price: 80, d: 'Recupera 30 PS.', heal: 30 },
  superpocion: { n: 'Superpoción', price: 250, d: 'Recupera 80 PS.', heal: 80 },
  maxipocion: { n: 'Maxipoción', price: 600, d: 'Recupera todos los PS.', heal: 9999 },
  remedio: { n: 'Remedio', price: 100, d: 'Cura cualquier estado.', cure: 1 },
  tonico: { n: 'Tónico', price: 150, d: 'Recupera 10 PP de cada poder.', pp: 10 },
  revivir: { n: 'Revivir', price: 500, d: 'Reanima un eco con media vida.', revive: 0.5 },
};
const ITEM_ORDER = ['pocion', 'superpocion', 'maxipocion', 'remedio', 'tonico', 'revivir', 'esfera', 'superesfera', 'ultraesfera'];

// ------------------------------------------------------------ formulas
const STAGE_MULT = [1, 1.25, 1.5];
// Niveles de evolucion por especie (los de los PDF del bestiario). Los que el PDF no indica usan:
//   iniciales 16/36 · normales 18/36 · pseudolegendarios 32/55.
// Lineas de 2 formas: una sola evolucion directa a su forma final.
const EVO_LEVEL = [18, 36];
const EVO_BY_SPECIES = {
  ini1: [16, 36], ini2: [16, 36], ini3: [16, 36],
  anguilin: [18, 36], miguelo: [24, 24], musguin: [28, 28], plumi: [30, 30],
  velisco: [32, 55], lumbrelo: [32, 55], albor: [32, 55], nivo: [32, 55],
  ojisa: [19, 39], canofidio: [23, 44], guijutrin: [16, 34], brujulo: [18, 36], bellotin: [16, 34],
  salpico: [18, 36], copalpin: [20, 38], tintajo: [17, 35], barrotin: [19, 37],
  ecolin: [18, 37], gravin: [19, 38], ajoloto: [16, 34], ninforqui: [17, 35], chispico: [18, 36], cabrihielo: [20, 40], vitrolin: [17, 36],
  rayuelo: [18, 37], fosfin: [22, 42], pedreguin: [19, 39], grillon: [16, 35], brumhoc: [21, 41], perlafoca: [20, 39], tinterete: [18, 37],
  hormatiz: [15, 34], anillur: [20, 40], vilanejo: [16, 34], pozuga: [21, 42], alborico: [17, 36], tiznince: [22, 43],
  candili: [17, 36], vitralin: [19, 38], hilvan: [18, 37], tiznin: [20, 39], lembris: [18, 36], chisquir: [19, 38], picantejo: [17, 35], briseta: [16, 35], silbico: [18, 37], lanubin: [20, 40], granujo: [19, 38], datilo: [21, 41], voltin: [20, 40], bambulin: [18, 38], nivilla: [22, 42],
  saiga: [18, 38], okapi: [21, 42], binturong: [19, 39], solenodonte: [16, 36], desman: [17, 37], secretario: [22, 43], potoo: [18, 38], kakapo: [20, 41], olm: [23, 44], glaucus: [19, 40], limulo: [20, 42], sifonoforo: [22, 45], jirafa: [15, 35], garuda: [25, 48], kelpie: [23, 46], gorgona: [24, 47], hipocampo: [23, 45], esfinge: [24, 46], sleipnir: [26, 49], quimera: [26, 48],
};
const MAX_LEVEL = 100;
const TEAM_MAX = 6;   // ecos que se pueden llevar en el equipo (el resto va a la Reserva)
function evoLevels(sp) { return (sp && EVO_BY_SPECIES[sp]) || (sp ? EVO_LEVEL : [14, 30]); }
// etapa que corresponde a un nivel para una especie (sp = id de especie; null = eco antiguo sin especie)
function stageForLevel(lv, sp) { const L = evoLevels(sp); return lv >= L[1] ? 3 : lv >= L[0] ? 2 : 1; }
// texto de la proxima evolucion de un eco
function nextEvoText(e) {
  const S = e.species && SPECIES[e.species];
  if (S && S.legend) return 'No evoluciona';
  if (e.stage >= 3 || (S && S.forms === 2 && e.stage >= 2)) return 'Forma final';
  return 'Evoluciona al Nv ' + evoLevels(e.species)[e.stage - 1];
}
function xpTotal(lv) { return Math.floor(0.8 * lv * lv * lv); }
// estadisticas base de un eco: las oficiales de su especie y etapa (sin multiplicadores)
function ecoBase(e) {
  const S = e && e.species && SPECIES[e.species];
  return S && S.stats ? S.stats[clamp(e.stage || 1, 1, 3) - 1] : e.base;
}
function calcStats(e, lvOverride) {
  const S = e.species && SPECIES[e.species];
  const L = lvOverride || e.level, m = S && S.stats ? 1 : STAGE_MULT[e.stage - 1], b = ecoBase(e);
  return {
    hp: Math.floor(b.hp * m * 2 * L / 100) + L + 10,
    atk: Math.floor(b.atk * m * 2 * L / 100) + 5,
    def: Math.floor(b.def * m * 2 * L / 100) + 5,
    spa: Math.floor((b.spa != null ? b.spa : b.atk) * m * 2 * L / 100) + 5,
    sdf: Math.floor((b.sdf != null ? b.sdf : b.def) * m * 2 * L / 100) + 5,
    spd: Math.floor(b.spd * m * 2 * L / 100) + 5,
  };
}
// estadisticas: clave interna, nombre corto y nombre largo (con articulo para los textos de combate)
const STATS = [
  { k: 'hp', s: 'PS', n: 'PS' }, { k: 'atk', s: 'ATAQUE', n: 'ataque', art: 'El' }, { k: 'def', s: 'DEFENSA', n: 'defensa', art: 'La' },
  { k: 'spa', s: 'AT. ESP.', n: 'ataque especial', art: 'El' }, { k: 'sdf', s: 'DEF. ESP.', n: 'defensa especial', art: 'La' },
  { k: 'spd', s: 'VELOCIDAD', n: 'velocidad', art: 'La' },
];
const STAT_BY = {}; STATS.forEach(s => { STAT_BY[s.k] = s; });
// categoria de un poder: fisico (Ataque contra Defensa), especial (At. Esp. contra Def. Esp.) o estado
const CAT_INFO = { fis: { n: 'Físico', c: '#ff8c5a' }, esp: { n: 'Especial', c: '#8fb4ff' }, est: { n: 'Estado', c: '#c8c8c8' } };
function moveCat(m) { return m.cat || (m.p > 0 ? 'fis' : 'est'); }
function ecoName(e) { return e.nick || (e.species && SPECIES[e.species] ? SPECIES[e.species].names[e.stage - 1] : 'Eco'); }
function moveAllowed(e, id) {
  const m = MOVES[id]; if (!m || m.t === 0) return false;
  if (m.el !== 'NORMAL' && !ecoEls(e).includes(m.el)) return false;
  if (m.t === 3 && e.stage < 2) return false;
  return true;
}
function forgeCost(moves) { return moves.reduce((s, id) => s + TIER_COST[MOVES[id].t], 0); }
function forgeBudget(e) { return FORGE_BUDGET[e.stage - 1]; }

// ataques aprendidos por nivel (LEARNSET en js/aprendizaje.js)
function learnedMoves(sid, level) {
  const L = typeof LEARNSET !== 'undefined' && LEARNSET[sid];
  return L ? L.filter(([lv]) => lv <= level).map(([, id]) => id).filter(id => MOVES[id]) : null;
}
function movesLearnedAt(sid, level) {
  const L = typeof LEARNSET !== 'undefined' && LEARNSET[sid];
  return L ? L.filter(([lv]) => lv === level).map(([, id]) => id).filter(id => MOVES[id]) : [];
}
// los 4 ataques de un eco salvaje o de entrenador: los ultimos que ha aprendido (3 de ataque y 1 de estado si puede)
function learnMoves(sid, level, stage) {
  const l = learnedMoves(sid, level); if (!l || !l.length) return null;
  const ok = l.filter(id => MOVES[id].t !== 3 || stage >= 2), atk = [], sta = [];
  for (let i = ok.length - 1; i >= 0; i--) { const id = ok[i]; if (MOVES[id].p > 0) { if (atk.length < 3) atk.push(id); } else if (sta.length < 1) sta.push(id); }
  const res = atk.concat(sta);
  for (let i = ok.length - 1; i >= 0 && res.length < 4; i--) if (!res.includes(ok[i])) res.push(ok[i]);
  return res.slice(0, 4);
}
// poderes automaticos (solo para ecos sin lista de aprendizaje)
function autoMoves(els, level, stage, rng) {
  rng = rng || R;
  if (!Array.isArray(els)) els = [els];
  els = els.map(t => OLD_TYPES[t] || t);
  const ok = m => (m.t === 1) || (m.t === 2 && level >= 10) || (m.t === 3 && stage >= 2 && level >= 22);
  const pool = Object.values(MOVES).filter(m => m.t > 0 && ok(m));
  const atkOf = t => pool.filter(m => m.el === t && m.p > 0).sort((a, b) => b.t - a.t || b.p - a.p);
  const elAtk = atkOf(els[0]);
  const elSta = pool.filter(m => els.includes(m.el) && m.p === 0);
  const norm = pool.filter(m => m.el === 'NORMAL');
  const res = [];
  const add = m => { if (m && !res.includes(m.id) && res.length < 4) res.push(m.id); };
  add(elAtk[0]);
  if (els[1]) add(atkOf(els[1])[0]);
  else if (elAtk.length > 1) add(elAtk[Math.min(elAtk.length - 1, 1 + rng.int(Math.max(1, elAtk.length - 1)))]);
  if (elSta.length && rng() < 0.75) add(elSta[rng.int(elSta.length)]);
  const nAtk = norm.filter(m => m.p > 0);
  add(nAtk[rng.int(nAtk.length)]);
  while (res.length < 4) { const m = pool[rng.int(pool.length)]; if (els.includes(m.el) || m.el === 'NORMAL') add(m); }
  return res;
}

let _uidN = 0;
function makeEco(speciesId, level, rng, opts = {}) {
  const sp = SPECIES[speciesId];
  const stage = opts.stage || (sp.legend ? 3 : stageForLevel(level, speciesId));
  const e = {
    uid: 'e' + Date.now().toString(36) + (_uidN++).toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    species: speciesId, nick: null, el: sp.el, parts: Object.assign({}, sp.parts), base: Object.assign({}, sp.base),
    stage, level, xp: xpTotal(level), status: null, trait: sp.trait,
    moves: opts.moves || learnMoves(speciesId, level, stage) || autoMoves(speciesEls(speciesId, stage), level, stage, rng),
  };
  e.hp = calcStats(e).hp;
  return e;
}
function healEco(e) { e.hp = calcStats(e).hp; e.status = null; e.pp = {}; }
