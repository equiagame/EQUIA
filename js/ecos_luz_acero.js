'use strict';
// =====================================================================
//  ECOS NUEVOS DE LUZ Y ACERO (EQUIA-Luz-Acero-3-etapas.pdf)
//  25 familias de 3 etapas (9 de Luz y 16 de Acero) con las estadisticas del PDF tal cual, sus niveles
//  de evolucion, una habilidad propia en CADA etapa, ataques por nivel y sprites animados
//  (sprites/<id>_<etapa>_<fotograma>.png en sprites.json).
//  No se han anadido (por diseno): Chisparin, Hojitoz y Cantorin.
// =====================================================================
(function () {
  const S = (a, b, c) => ST_(a, b, c);
  // id: [nombres, tipo, tipo2 por etapa, estadisticas x3, evolucion, partes (dibujo de respaldo y estilo de ataque), rasgos]
  const FAM = {
    // ------------------------------------------------ LUZ
    copelia: { names: ['Copelia', 'Estelaria', 'Noctiflora'], el: 'LUZ', evo: [20, 39], body: 'flotante', c: ['#e8509a', '#ffd166'],
      st: S([56, 36, 48, 49, 67, 32], [76, 49, 65, 67, 92, 44], [97, 63, 83, 85, 117, 56]), ls: 'luz_def' },
    ampolin: { names: ['Ampolín', 'Lentauro', 'Fresnelio'], el: 'LUZ', evo: [21, 40], body: 'bola', c: ['#d9a441', '#f4f1de'],
      st: S([45, 56, 38, 53, 42, 69], [62, 76, 52, 72, 57, 94], [79, 97, 66, 92, 73, 119]), ls: 'luz_mix' },
    mielun: { names: ['Mielún', 'Colabrazo', 'Solmiel'], el: 'LUZ', evo: [18, 41], body: 'bestia', c: ['#c8742a', '#ffd166'],
      st: S([76, 52, 47, 40, 57, 35], [92, 68, 71, 50, 77, 50], [122, 81, 89, 61, 91, 61]), ls: 'luz_tank' },
    puntazul: { names: ['Puntazul', 'Fotodonte', 'Cerúleas'], el: 'LUZ', evo: [21, 34], body: 'serpiente', c: ['#1d2a4a', '#5ee0ff'],
      st: S([44, 73, 47, 33, 40, 52], [59, 98, 70, 56, 63, 79], [72, 122, 82, 65, 76, 97]), ls: 'luz_fis' },
    dedaluz: { names: ['Dedaluz', 'Largapaso', 'Jacanaria'], el: 'LUZ', evo: [24, 41], body: 'ave', c: ['#a8673a', '#f4f1de'],
      st: S([40, 38, 40, 64, 52, 52], [63, 47, 58, 97, 71, 77], [75, 61, 75, 118, 90, 98]), ls: 'luz_esp' },
    salpetin: { names: ['Salpetín', 'Vinculuz', 'Salpacoro'], el: 'LUZ', evo: [17, 34], body: 'flotante', c: ['#c9b8ff', '#ff9a5a'],
      st: S([52, 57, 72, 36, 49, 37], [81, 74, 93, 50, 71, 52], [97, 92, 117, 59, 87, 62]), ls: 'luz_tank' },
    alevuela: { names: ['Alevuela', 'Brincavía', 'Aliscoral'], el: 'LUZ', evo: [23, 34], body: 'ave', c: ['#3fb7a8', '#f78fb3'],
      st: S([45, 54, 37, 47, 45, 67], [59, 77, 52, 68, 59, 99], [76, 99, 60, 85, 75, 123]), ls: 'luz_fis' },
    limicota: { names: ['Limicota', 'Vainadormida', 'Colacometas'], el: 'LUZ', evo: [16, 41], body: 'flotante', c: ['#9be564', '#f0e08a'],
      st: S([66, 40, 47, 38, 48, 37], [100, 59, 66, 56, 61, 54], [123, 78, 87, 69, 84, 62]), ls: 'luz_def' },
    malurin: { names: ['Malurín', 'Rehilete', 'Azurcanto'], el: 'LUZ', evo: [19, 34], body: 'ave', c: ['#3a5bd9', '#8d6e63'],
      st: S([52, 67, 46, 29, 46, 50], [65, 89, 60, 44, 53, 68], [87, 117, 77, 51, 72, 84]), ls: 'luz_fis' },
    // ------------------------------------------------ ACERO
    aguijin: { names: ['Aguijín', 'Trípodez', 'Flechacosta'], el: 'ACERO', evo: [23, 34], body: 'bestia', c: ['#d8403a', '#3a5bd9'],
      st: S([50, 55, 37, 47, 40, 66], [62, 77, 46, 63, 60, 90], [78, 100, 65, 79, 72, 117]), ls: 'ac_fis' },
    hocimiel: { names: ['Hocimiel', 'Rayapúa', 'Espinardor'], el: 'ACERO', evo: [16, 41], body: 'bola', c: ['#5a3a24', '#e8dcc0'],
      st: S([65, 50, 51, 41, 52, 34], [100, 68, 73, 57, 65, 43], [120, 82, 94, 69, 83, 58]), ls: 'ac_def' },
    cofrillo: { names: ['Cofrillo', 'Motacuadro', 'Arrecúbico'], el: 'ACERO', evo: [19, 34], body: 'serpiente', c: ['#f2c230', '#2ec4b6'],
      st: S([45, 65, 49, 40, 47, 54], [73, 88, 62, 42, 63, 68], [87, 115, 84, 60, 77, 86]), ls: 'ac_fis' },
    pepitinta: { names: ['Pepitinta', 'Rubipunto', 'Histioluz'], el: 'ACERO', evo: [22, 41], body: 'flotante', c: ['#d9506a', '#9be564'],
      st: S([43, 34, 47, 71, 53, 56], [59, 36, 54, 93, 62, 68], [70, 50, 74, 122, 82, 90]), ls: 'ac_esp' },
    kentrito: { names: ['Kentrito', 'Lomahoja', 'Kentrazal'], el: 'ACERO', evo: [15, 34], body: 'bestia', c: ['#6fb04a', '#e8907a'],
      st: S([50, 58, 74, 31, 53, 29], [73, 72, 101, 46, 63, 40], [94, 93, 121, 58, 82, 49]), ls: 'ac_def' },
    miraboc: { names: ['Miraboc', 'Peñascoz', 'Miotraguán'], el: 'ACERO', evo: [18, 41], body: 'bestia', c: ['#f0e8dc', '#7a6a50'],
      st: S([53, 28, 50, 48, 73, 37], [71, 44, 71, 70, 97, 55], [96, 54, 83, 92, 118, 66]), ls: 'ac_esp' },
    azulejoz: { names: ['Azulejoz', 'Polvazul', 'Entimarca'], el: 'ACERO', el2: [null, 'NORMAL', null], evo: [21, 34], body: 'bestia', c: ['#2b4fd0', '#3bb273'],
      st: S([45, 54, 35, 52, 41, 65], [56, 69, 40, 67, 62, 93], [75, 86, 56, 81, 77, 114]), ls: 'ac_fis' },
    abanicoz: { names: ['Abanicoz', 'Peineta', 'Coronirreal'], el: 'ACERO', evo: [17, 34], body: 'ave', c: ['#d8502a', '#f4c890'],
      st: S([48, 63, 45, 37, 42, 52], [72, 87, 65, 51, 50, 68], [86, 115, 77, 59, 70, 86]), ls: 'ac_fis' },
    nivipata: { names: ['Nivipata', 'Mudapluma', 'Cotablanco'], el: 'ACERO', evo: [23, 34], body: 'ave', c: ['#e8e8ee', '#8a7a68'],
      st: S([50, 52, 72, 43, 51, 27], [67, 70, 98, 55, 78, 36], [89, 94, 131, 66, 92, 48]), ls: 'ac_def' },
    mantilla: { names: ['Mantilla', 'Desplegón', 'Velamanta'], el: 'ACERO', el2: [null, null, 'BICHO'], evo: [16, 41], body: 'flotante', c: ['#7b3fa0', '#d8405a'],
      st: S([61, 36, 46, 50, 77, 35], [79, 42, 62, 73, 104, 37], [100, 57, 85, 94, 130, 53]), ls: 'ac_esp', extra: [[44, 'zumbido'], [48, 'plaga'], [53, 'danza_aleteo']] },
    chaplin: { names: ['Chaplín', 'Palaplana', 'Chaparralón'], el: 'ACERO', evo: [19, 34], body: 'bestia', c: ['#e8743a', '#3fa08a'],
      st: S([45, 59, 31, 49, 41, 72], [57, 75, 52, 68, 59, 95], [69, 100, 60, 86, 69, 117]), ls: 'ac_fis' },
    felparin: { names: ['Felparín', 'Frontacero', 'Elasmonte'], el: 'ACERO', evo: [22, 41], body: 'bestia', c: ['#7a3a24', '#e8dcc0'],
      st: S([71, 44, 61, 39, 51, 35], [100, 66, 79, 58, 72, 41], [122, 83, 99, 70, 96, 56]), ls: 'ac_def' },
    yelmito: { names: ['Yelmito', 'Loriguín', 'Catafral'], el: 'ACERO', evo: [15, 34], body: 'erguido', c: ['#7a8aaa', '#ffd166'],
      st: S([43, 75, 45, 29, 45, 56], [62, 96, 67, 44, 53, 78], [78, 125, 86, 57, 70, 96]), ls: 'ac_fis' },
    ganchito: { names: ['Ganchito', 'Tiznala', 'Pesquetal'], el: 'ACERO', evo: [18, 41], body: 'ave', c: ['#2b2630', '#c8323a'],
      st: S([50, 33, 48, 72, 53, 54], [63, 50, 66, 100, 66, 82], [82, 66, 77, 121, 82, 97]), ls: 'ac_esp' },
    sulfurin: { names: ['Sulfurín', 'Grebarroja', 'Escamagma'], el: 'ACERO', evo: [21, 34], body: 'bestia', c: ['#c8282a', '#2b2630'],
      st: S([63, 54, 65, 36, 53, 39], [83, 65, 92, 56, 74, 53], [100, 85, 120, 66, 90, 62]), ls: 'ac_def' },
    tintagota: { names: ['Tintagota', 'Loboplia', 'Velaparda'], el: 'ACERO', evo: [24, 41], body: 'serpiente', c: ['#7b2a7a', '#f4c8e0'],
      st: S([58, 39, 37, 50, 76, 37], [68, 44, 59, 66, 97, 41], [91, 60, 70, 90, 122, 55]), ls: 'ac_esp' },
  };
  // ---------------------------------------------------------------- ataques por nivel (segun su papel)
  const LS = {
    luz_fis: [[1, 'zarpazo'], [1, 'puno_fulgor'], [5, 'centelleo'], [7, 'mirada_fija'], [9, 'doble_golpe'], [13, 'deslumbrar'], [15, 'destello'], [17, 'halo'], [19, 'lanza_luz'], [23, 'tajo_certero'], [27, 'bendicion'], [31, 'haz'], [32, 'espada_alba'], [35, 'embestida'], [37, 'foco'], [42, 'rayo_reflejo'], [47, 'aura'], [52, 'estampida'], [59, 'danza_espada']],
    luz_esp: [[1, 'rapidez'], [1, 'centelleo'], [5, 'destello'], [7, 'mirada_fija'], [9, 'puno_fulgor'], [13, 'deslumbrar'], [15, 'haz'], [17, 'halo'], [19, 'rayo_reflejo'], [23, 'lanza_luz'], [27, 'bendicion'], [31, 'amanecer'], [32, 'juicio'], [35, 'grito_atronador'], [37, 'supernova'], [42, 'coro_celeste'], [47, 'aura'], [52, 'foco']],
    luz_mix: [[1, 'rapidez'], [1, 'centelleo'], [5, 'puno_fulgor'], [7, 'mirada_fija'], [9, 'destello'], [13, 'deslumbrar'], [15, 'lanza_luz'], [17, 'halo'], [19, 'haz'], [23, 'tajo_certero'], [27, 'rayo_reflejo'], [31, 'bendicion'], [32, 'espada_alba'], [35, 'foco'], [37, 'juicio'], [42, 'supernova'], [47, 'aura'], [52, 'danza_espada'], [59, 'coro_celeste']],
    luz_def: [[1, 'doble_golpe'], [1, 'centelleo'], [5, 'halo'], [7, 'coraza'], [9, 'destello'], [13, 'deslumbrar'], [15, 'puno_fulgor'], [17, 'amanecer'], [19, 'haz'], [23, 'bendicion'], [27, 'rayo_reflejo'], [31, 'reposo'], [32, 'juicio'], [35, 'grito_atronador'], [37, 'aura'], [42, 'coro_celeste'], [47, 'supernova'], [52, 'foco']],
    luz_tank: [[1, 'zarpazo'], [1, 'puno_fulgor'], [5, 'coraza'], [7, 'rugido'], [9, 'centelleo'], [13, 'halo'], [15, 'destello'], [17, 'lanza_luz'], [19, 'amanecer'], [23, 'embestida'], [27, 'bendicion'], [31, 'reposo'], [32, 'espada_alba'], [35, 'haz'], [37, 'aura'], [42, 'estampida'], [47, 'coro_celeste'], [52, 'golpe_final']],
    ac_fis: [[1, 'zarpazo'], [1, 'golpe_bala'], [5, 'garra_metal'], [7, 'chirrido'], [9, 'doble_golpe'], [13, 'defensa_ferrea'], [15, 'tajo_certero'], [17, 'cabeza_hierro'], [19, 'pulimento'], [23, 'embestida'], [27, 'engranaje'], [31, 'cola_ferrea'], [32, 'puno_meteoro'], [35, 'foco'], [37, 'martillo_forjado'], [42, 'estampida'], [47, 'danza_espada'], [52, 'golpe_final']],
    ac_esp: [[1, 'rapidez'], [1, 'destello_metal'], [5, 'chirrido'], [7, 'mirada_fija'], [9, 'golpe_bala'], [13, 'defensa_ferrea'], [15, 'espejo_pulido'], [17, 'pulimento'], [19, 'grito_atronador'], [23, 'engranaje'], [27, 'foco'], [31, 'reposo'], [32, 'foco_resplandor'], [37, 'haz_acero'], [42, 'blindaje'], [47, 'cabeza_hierro']],
    ac_def: [[1, 'doble_golpe'], [1, 'golpe_bala'], [5, 'defensa_ferrea'], [7, 'coraza'], [9, 'garra_metal'], [13, 'chirrido'], [15, 'destello_metal'], [17, 'cabeza_hierro'], [19, 'reposo'], [23, 'cola_ferrea'], [27, 'engranaje'], [31, 'espejo_pulido'], [32, 'blindaje'], [35, 'embestida'], [37, 'puno_meteoro'], [42, 'haz_acero'], [47, 'estampida'], [52, 'martillo_forjado']],
  };
  // ---------------------------------------------------------------- una habilidad por etapa
  // on: cuando salta · fx: que hace · max: veces por combate (2 = hasta dos, como mucho una por turno)
  const R = (n, on, fx, max = 1) => ({ n, on, fx, max });
  const RAS = {
    copelia: ['Corona tentacular', R(0, 'superRecibido', { buff: ['fis', 1.25] }), R(0, 'critCausado', { stat: 'sdf' }), R(0, 'cuarto', { heal: 0.18 })],
    ampolin: [null, { n: 'Vidrio colector', custom: 1, d: '1er golpe de Luz recibido: mitad de daño y sube su At. Esp.' },
      { n: 'Anillos de Fresnel', custom: 1, d: 'Su primer ataque de Luz al entrar no falla.' },
      { n: 'Haz de recalada', custom: 1, d: 'Si cayó un aliado, su 1er ataque especial al entrar +30%.' }],
    mielun: ['Cola prensil', R(0, 'superRecibido', { pp: 3 }), R(0, 'critCausado', { seguro: 1 }), R(0, 'cuarto', { foe: 'atk' })],
    puntazul: ['Fotóforo abisal', R(0, 'superRecibido', { limpia: 1 }), R(0, 'critCausado', { buff: ['LUZ', 1.3] }), R(0, 'cuarto', { foe: 'def' })],
    dedaluz: ['Paso de nenúfar', R(0, 'critCausado', { cure: 1 }), R(0, 'cuarto', { stat: 'atk' }), R(0, 'aciertaTipo', { foe: 'spa' })],
    salpetin: ['Cadena pelágica', R(0, 'critCausado', { escudo: ['fis', 0.65] }), R(0, 'cuarto', { stat: 'def' }), R(0, 'aciertaTipo', { foe: 'sdf' })],
    alevuela: ['Vuelo rasante', R(0, 'cuarto', { buff: ['fis', 1.25] }), R(0, 'aciertaTipo', { stat: 'sdf' }), R(0, 'finTurnoMenos', { heal: 0.18 })],
    limicota: ['Ocelos de cometa', R(0, 'cuarto', { buff: ['esp', 1.25] }), R(0, 'aciertaTipo', { stat: 'spd' }), R(0, 'finTurnoMenos', { pp: 3 })],
    malurin: ['Canto de cobalto', R(0, 'cuarto', { seguro: 1 }), R(0, 'aciertaTipo', { foe: 'atk' }), R(0, 'finTurnoMenos', { limpia: 1 })],
    aguijin: ['Patas de aguja', R(0, 'danoEsp', { stat: 'sdf' }, 2), R(0, 'apoyo', { heal: 0.18 }, 2), R(0, 'tresTurnos', { buff: ['esp', 1.25] }, 2)],
    hocimiel: ['Manto de púas', R(0, 'danoEsp', { stat: 'spd' }, 2), R(0, 'danoFis', { stat: 'spd' }), R(0, 'tresTurnos', { seguro: 1 }, 2)],
    cofrillo: ['Placa moteada', R(0, 'danoEsp', { foe: 'atk' }, 2), R(0, 'danoFis', { foe: 'atk' }), R(0, 'danoEsp', { limpia: 1 })],
    pepitinta: ['Ojo desigual', R(0, 'aciertaEsp', { buff: ['ACERO', 1.3] }), R(0, 'tresTurnos', { cure: 1 }, 2), R(0, 'sustituto', { stat: 'atk' }, 2)],
    kentrito: ['Espinas de cola', R(0, 'apoyo', { foe: 'spa' }, 2), R(0, 'danoEsp', { foe: 'spa' }), R(0, 'sustituto', { stat: 'def' }, 2)],
    miraboc: ['Testuz insular', R(0, 'apoyo', { foe: 'sdf' }, 2), R(0, 'tresTurnos', { escudo: ['esp', 0.65] }, 2), R(0, 'apoyo', { escudo: ['esp', 0.65] })],
    azulejoz: ['Escama iridiscente', R(0, 'tresTurnos', { foe: 'spd' }, 2), R(0, 'sustituto', { buff: ['fis', 1.25] }, 2), R(0, 'rivalCambia', { stat: 'sdf' }, 2)],
    abanicoz: ['Corona desplegable', R(0, 'tresTurnos', { pp: 3 }, 2), R(0, 'apoyo', { pp: 3 }), R(0, 'tresTurnos', { seguro: 1 })],
    nivipata: ['Muda de invierno', R(0, 'sustituto', { cure: 1 }, 2), R(0, 'tresTurnos', { cure: 1 }), R(0, 'superRecibido', { foe: 'spa' }, 2)],
    mantilla: ['Membrana de escape', R(0, 'sustituto', { escudo: ['fis', 0.65] }, 2), R(0, 'tresTurnos', { escudo: ['fis', 0.65] }), R(0, 'sustituto', { stat: 'def' })],
    chaplin: ['Antena de pala', R(0, 'rivalCambia', { escudo: ['esp', 0.65] }, 2), R(0, 'superRecibido', { stat: 'spa' }, 2), R(0, 'critCausado', { foe: 'spd' }, 2)],
    felparin: ['Cuerno frontal', R(0, 'rivalCambia', { buff: ['fis', 1.25] }, 2), R(0, 'sustituto', { buff: ['fis', 1.25] }), R(0, 'critCausado', { heal: 0.18 }, 2)],
    yelmito: [null, { n: 'Visera baja', custom: 1, d: 'El primer crítico que recibe le hace la mitad.' },
      { n: 'Anillo de malla', custom: 1, d: 'Tras un golpe físico, el siguiente le hace -30% (1 vez).' },
      { n: 'Armadura vacía', custom: 1, d: 'Con todos sus PS aguanta con 1 PS un golpe mortal (1 vez).' }],
    ganchito: ['Pico ganchudo', R(0, 'superRecibido', { seguro: 1 }, 2), R(0, 'critCausado', { foe: 'atk' }, 2), R(0, 'cuarto', { limpia: 1 }, 2)],
    sulfurin: ['Grebas volcánicas', R(0, 'superRecibido', { buff: ['ACERO', 1.3] }, 2), R(0, 'rivalCambia', { buff: ['ACERO', 1.3] }), R(0, 'cuarto', { cure: 1 }, 2)],
    tintagota: ['Lóbulo nadador', R(0, 'superRecibido', { stat: 'atk' }, 2), R(0, 'rivalCambia', { stat: 'atk' }), R(0, 'superRecibido', { foe: 'spa' })],
  };
  // textos cortos: caben en dos lineas en la ficha del eco y en la Ecopedia
  const TRIG = { superRecibido: 'Si le dan muy eficaz', critCausado: 'Al dar un crítico', cuarto: 'Con 1/4 de PS o menos',
    aciertaTipo: 'Al acertar un ataque de su tipo', aciertaEsp: 'Tras dar un ataque especial', danoEsp: 'Si recibe daño especial', danoFis: 'Si recibe daño físico',
    apoyo: 'Tras un poder de apoyo', tresTurnos: 'Cada 3 turnos', sustituto: 'Si entra tras caer un aliado', rivalCambia: 'Si el rival cambia',
    finTurnoMenos: 'Si va por detrás en vida' };
  const SN = { atk: 'Ataque', def: 'Defensa', spa: 'At. Esp.', sdf: 'Def. Esp.', spd: 'Velocidad' };
  const BK = { fis: 'su próximo golpe físico', esp: 'su próximo ataque especial', LUZ: 'su próximo ataque de Luz', ACERO: 'su próximo ataque de Acero', DRAGON: 'su próximo ataque de Dragón', NORMAL: 'su próximo ataque Normal' };
  const BKC = { fis: 'próximo golpe físico', esp: 'próximo ataque especial', LUZ: 'próximo ataque de Luz', ACERO: 'próximo ataque de Acero', DRAGON: 'próximo ataque de Dragón', NORMAL: 'próximo ataque Normal' };
  function fxText(fx) {
    if (fx.stat) return 'sube su ' + SN[fx.stat];
    if (fx.foe) return 'baja ' + { atk: 'el Ataque', def: 'la Defensa', spa: 'el At. Esp.', sdf: 'la Def. Esp.', spd: 'la Velocidad' }[fx.foe] + ' rival';
    if (fx.heal) return 'cura un ' + Math.round(fx.heal * 100) + '% de PS';
    if (fx.cure) return 'se cura el estado';
    if (fx.pp) return '+' + fx.pp + ' PP a su último ataque';
    if (fx.limpia) return 'quita sus bajadas de defensa';
    if (fx.seguro) return 'su próximo ataque no falla';
    if (fx.buff) return BKC[fx.buff[0]] + ' +' + Math.round((fx.buff[1] - 1) * 100) + '%';
    if (fx.escudo) return 'próximo golpe ' + (fx.escudo[0] === 'fis' ? 'físico' : 'especial') + ' recibido -' + Math.round((1 - fx.escudo[1]) * 100) + '%';
    return '';
  }
  const DEF = {};   // id de rasgo -> definicion
  window.ECOS_LUZ_ACERO = Object.keys(FAM);
  // registra familias de 3 etapas con una habilidad por etapa (tambien lo usan otros archivos: js/ecos_dragon_normal.js)
  function registrar(FAM, LS, RAS) {
  for (const [id, f] of Object.entries(FAM)) {
    const r = RAS[id], traits = [];
    for (let i = 1; i <= 3; i++) {
      const tid = id + '_r' + i, t = r[i];
      const n = t.custom ? t.n : r[0];
      const d = t.custom ? t.d : TRIG[t.on] + ', ' + fxText(t.fx) + (t.max > 1 ? ' (2 veces).' : ' (1 vez).');
      TRAITS[tid] = { n, d }; DEF[tid] = t; traits.push(tid);
    }
    SPECIES[id] = { names: f.names, el: f.el, el2: f.el2, sprite: id, parts: P_(f.body, 'ninguno', 'ninguna', 'grandes', 'vientre', f.c[0], f.c[1]),
      base: f.st[0], stats: f.st, trait: traits[0], traits, rate: 0.4 };
    if (!f.el2) delete SPECIES[id].el2;
    EVO_BY_SPECIES[id] = f.evo;
    LEARNSET[id] = LS[f.ls].concat(f.extra || []).sort((a, b) => a[0] - b[0]);
  }
  // en la Ecopedia, despues de los ecos normales (antes de los pseudolegendarios)
  const k = SPECIES_ORDER.indexOf('velisco');
  SPECIES_ORDER.splice(k < 0 ? SPECIES_ORDER.length : k, 0, ...Object.keys(FAM));
  }
  registrar(FAM, LS, RAS);
  window.registrarEcos = registrar;

  // ---------------------------------------------------------------- rasgo segun la etapa
  window.speciesTrait = (sid, stage) => { const s = SPECIES[sid]; return s && s.traits ? s.traits[clamp(stage || 1, 1, 3) - 1] : s ? s.trait : null; };
  window.traitOf = e => (e && e.species && SPECIES[e.species] && SPECIES[e.species].traits ? speciesTrait(e.species, e.stage) : e.trait);
  const mk = makeEco;
  makeEco = function (sid, ...a) { const e = mk(sid, ...a); if (SPECIES[sid].traits) e.trait = traitOf(e); return e; };

  // ---------------------------------------------------------------- motor de las habilidades
  const P = BattleEngine.prototype;
  function fire(eng, m, trig, ev) {
    if (!m || m.fainted) return;
    const t = DEF[m.trait]; if (!t || t.custom || t.on !== trig) return;
    m.ab.re = m.ab.re || { n: 0, turn: -1 };
    if (m.ab.re.n >= t.max || (t.max > 1 && m.ab.re.turn === eng.turn)) return;
    if (!aplicar(eng, m, t.fx, ev, TRAITS[m.trait].n)) return;
    m.ab.re.n++; m.ab.re.turn = eng.turn;
  }
  function aplicar(eng, m, fx, ev, nombre) {
    const say = s => ev.push({ t: 'text', s }), L = eng.label(m), head = '¡' + nombre + ' de ' + L + '!';
    const foe = eng.act(1 - m.side);
    if (fx.stat) { if (m.stages[fx.stat] >= 3) return false; say(head); eng.stat(m, { [fx.stat]: 1 }, ev); return true; }
    if (fx.foe) { if (!foe || foe.fainted || foe.stages[fx.foe] <= -3) return false; say(head); eng.stat(foe, { [fx.foe]: -1 }, ev); return true; }
    if (fx.heal) { if (m.hp >= m.maxhp) return false; say(head); m.hp = Math.min(m.maxhp, m.hp + Math.max(1, Math.floor(m.maxhp * fx.heal))); ev.push({ t: 'heal', side: m.side }); ev.push({ t: 'hp', side: m.side, hp: m.hp, max: m.maxhp }); say(L + ' recuperó salud.'); return true; }
    if (fx.cure) { if (!m.status) return false; say(head); m.status = null; m.sleep = 0; ev.push({ t: 'status', side: m.side, st: null }); say(L + ' se curó de su estado.'); return true; }
    if (fx.pp) { const id = m.lastMove; if (!id || !MOVES[id] || !MOVES[id].pp || m.pp[id] == null || m.pp[id] >= maxPP(m.ref, id)) return false; say(head); m.pp[id] = Math.min(maxPP(m.ref, id), m.pp[id] + fx.pp); say(L + ' recuperó PP de ' + MOVES[id].n + '.'); return true; }
    if (fx.limpia) { if (m.stages.def >= 0 && m.stages.sdf >= 0) return false; say(head); m.stages.def = Math.max(0, m.stages.def); m.stages.sdf = Math.max(0, m.stages.sdf); say('Las defensas de ' + L + ' vuelven a la normalidad.'); return true; }
    if (fx.seguro) { if (m.ab.seguro) return false; say(head); m.ab.seguro = true; say('Su próximo ataque no fallará.'); return true; }
    if (fx.buff) { say(head); m.ab.buff = { k: fx.buff[0], m: fx.buff[1] }; say(BK[fx.buff[0]].replace(/^su/, 'Su') + ' será más fuerte.'); return true; }
    if (fx.escudo) { say(head); m.ab.escudo = { k: fx.escudo[0], m: fx.escudo[1] }; say(L + ' se prepara para el próximo golpe ' + (fx.escudo[0] === 'fis' ? 'físico.' : 'especial.')); return true; }
    return false;
  }
  // el ataque nunca falla (lo consulta doMove antes de la tirada de precision)
  window.rasgoSeguro = function (me, mv) {
    if (!me.ab) return false;
    if (me.trait === 'ampolin_r2' && me.ab.fresnel && mv.el === 'LUZ') { me.ab.fresnel = 0; return true; }
    if (me.ab.seguro && mv.p > 0) { me.ab.seguro = false; return true; }
    return false;
  };
  // dano: refuerzos y escudos (solo se gastan en el golpe de verdad, no en los calculos de la IA)
  const cd = P.calcDamage;
  P.calcDamage = function (me, foe, mv, rng) {
    const real = !rng, r = cd.call(this, me, foe, mv, rng), sp = moveCat(mv) === 'esp';
    let k = 1;
    const b = me.ab && me.ab.buff;
    if (b && ((b.k === 'fis' && !sp) || (b.k === 'esp' && sp) || b.k === mv.el)) { k *= b.m; if (real) me.ab.buff = null; }
    const e = foe.ab && foe.ab.escudo;
    if (e && ((e.k === 'fis' && !sp) || (e.k === 'esp' && sp))) { k *= e.m; if (real) foe.ab.escudo = null; }
    if (foe.trait === 'ampolin_r1' && mv.el === 'LUZ' && foe.ab && !foe.ab.vidrio) { k *= 0.5; if (real) { foe.ab.vidrio = 1; foe.ab.vidrioPend = 1; } }
    if (real && r.crit && foe.trait === 'yelmito_r1' && !foe.ab.visera) { k *= 0.5; foe.ab.visera = 1; foe.ab.viseraPend = 1; }
    if (k !== 1) r.dmg = Math.max(1, Math.floor(r.dmg * k));
    if (real && foe.trait === 'yelmito_r3' && !foe.ab.armadura && foe.hp === foe.maxhp && foe.maxhp > 1 && r.dmg >= foe.hp) { r.dmg = foe.hp - 1; foe.ab.armadura = 1; foe.ab.armPend = 1; }
    return r;
  };
  // despues de cada ataque: que ha pasado (golpes, criticos, eficacia...) y que habilidades saltan
  const dm = P.doMove;
  P.doMove = function (s, id, ev) {
    const me = this.act(s), foe = this.act(1 - s), i0 = ev.length;
    dm.call(this, s, id, ev);
    if (me.lastTurn !== this.turn) return;   // no llego a actuar (dormido, paralizado...)
    const mv = MOVES[me.lastMove]; if (!mv) return;
    const nuevos = ev.slice(i0), say = t => ev.push({ t: 'text', s: t });
    const hits = nuevos.filter(e => e.t === 'hit' && !e.small && e.side === 1 - s), dealt = hits.reduce((a, e) => a + (e.dmg || 0), 0);
    const failed = nuevos.some(e => e.t === 'text' && e.s === '¡Pero falló!'), sp = moveCat(mv) === 'esp';
    // avisos de las habilidades especiales del defensor
    if (foe.ab && foe.ab.vidrioPend) { foe.ab.vidrioPend = 0; say('¡El Vidrio colector de ' + this.label(foe) + ' recoge la luz!'); if (!foe.fainted) this.stat(foe, { spa: 1 }, ev); }
    // estos dos se cuentan justo despues del golpe (antes del retroceso o de otros efectos)
    const trasGolpe = txt => { let j = ev.findIndex((e, k) => k >= i0 && e.t === 'hit' && !e.small && e.side === 1 - s); if (j < 0) return say(txt); if (ev[j + 1] && ev[j + 1].t === 'hp') j++; while (ev[j + 1] && ev[j + 1].t === 'text' && /crítico|eficaz|Golpeó|Apenas/.test(ev[j + 1].s)) j++; ev.splice(j + 1, 0, { t: 'text', s: txt }); };
    if (foe.ab && foe.ab.viseraPend) { foe.ab.viseraPend = 0; trasGolpe('¡La Visera baja de ' + this.label(foe) + ' amortiguó el crítico!'); }
    if (foe.ab && foe.ab.armPend) { foe.ab.armPend = 0; trasGolpe('¡La Armadura vacía de ' + this.label(foe) + ' aguanta en pie con 1 PS!'); }
    // atacante
    if (dealt > 0 && hits.some(e => e.crit)) fire(this, me, 'critCausado', ev);
    if (!failed && mv.el === me.els[0] && (dealt > 0 || mv.p === 0)) fire(this, me, 'aciertaTipo', ev);
    if (dealt > 0 && sp) fire(this, me, 'aciertaEsp', ev);
    if (mv.p === 0 && !failed) fire(this, me, 'apoyo', ev);
    // defensor
    if (dealt > 0 && !foe.fainted) {
      if (hits.some(e => e.eff > 1)) fire(this, foe, 'superRecibido', ev);
      fire(this, foe, sp ? 'danoEsp' : 'danoFis', ev);
      if (foe.hp <= foe.maxhp / 4) fire(this, foe, 'cuarto', ev);
      if (!sp && foe.trait === 'yelmito_r2' && !foe.ab.malla) { foe.ab.malla = 1; foe.ab.escudo = { k: 'fis', m: 0.7 }; say('¡El Anillo de malla de ' + this.label(foe) + ' se ajusta! El próximo golpe físico le hará menos.'); }
    }
  };
  // al entrar: contador de turnos en el campo y habilidades de entrada
  const en = P.entry;
  P.entry = function (s) {
    const ev = en.call(this, s), m = this.act(s);
    if (!m || m.fainted) return ev;
    m.campo = 0;
    if (m.trait === 'ampolin_r2') m.ab.fresnel = 1;
    if (m.trait === 'ampolin_r3' && this.sides[s].mons.some(o => o !== m && o.fainted)) { m.ab.buff = { k: 'esp', m: 1.3 }; ev.push({ t: 'text', s: '¡El Haz de recalada de ' + this.label(m) + ' brilla por su aliado caído!' }); }
    return ev;
  };
  // cambios: entrar tras caer un aliado / el rival cambia de eco
  const ds = P.doSwitch;
  P.doSwitch = function (s, to, ev, voluntary) {
    const old = this.act(s), caido = old && old.fainted;
    ds.call(this, s, to, ev, voluntary);
    if (caido) fire(this, this.act(s), 'sustituto', ev);
    if (voluntary && !caido) fire(this, this.act(1 - s), 'rivalCambia', ev);
  };
  // fin de turno: 3 turnos seguidos en el campo y "menos vida que el rival"
  const rs = P.resolve;
  P.resolve = function (actions) {
    const ev = rs.call(this, actions);
    if (this.over) return ev;
    for (let s = 0; s < 2; s++) {
      const m = this.act(s); if (!m || m.fainted) continue;
      m.campo = (m.campo || 0) + 1;
      if (m.campo % 3 === 0) fire(this, m, 'tresTurnos', ev);
      const o = this.act(1 - s);
      if (o && !o.fainted && m.hp / m.maxhp < o.hp / o.maxhp) fire(this, m, 'finTurnoMenos', ev);
    }
    return ev;
  };
  // el rasgo de cada eco es el de su etapa (cambia al evolucionar)
  const mm = P.makeMon;
  P.makeMon = function (e, side, lv) { const m = mm.call(this, e, side, lv); const t = traitOf(e); if (t && t !== m.trait) { m.trait = t; e.trait = t; } return m; };
})();
