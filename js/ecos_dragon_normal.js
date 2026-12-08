'use strict';
// =====================================================================
//  ECOS NUEVOS DE DRAGON Y NORMAL (EQUIA-7-lineas-Dragon-Normal.pdf)
//  7 familias de 3 etapas (4 de Dragon y 3 de Normal). El PDF trae el arte con su animacion
//  (reposo, preparacion, accion); las estadisticas, niveles de evolucion, habilidades y ataques
//  son nuevos, en la misma escala que el resto (etapa 1 ~295, etapa 2 ~405, etapa 3 ~510).
//  Usa el registro de js/ecos_luz_acero.js: una habilidad distinta en cada etapa.
// =====================================================================
(function () {
  const S = (a, b, c) => ST_(a, b, c);
  // [PS, Ataque, Defensa, At. Esp., Def. Esp., Velocidad]
  const FAM = {
    // ------------------------------------------------ DRAGON
    sierpita: { names: ['Sierpita', 'Velacinta', 'Dracorbita'], el: 'DRAGON', evo: [22, 40], body: 'serpiente', c: ['#c8485a', '#f4e1c8'],
      st: S([44, 40, 38, 62, 48, 68], [58, 52, 50, 84, 64, 98], [74, 64, 62, 112, 80, 122]), ls: 'dr_esp' },
    calderinix: { names: ['Calderínix', 'Resongón', 'Bramacráter'], el: 'DRAGON', evo: [18, 40], body: 'bestia', c: ['#e0a92a', '#2e8a7a'],
      st: S([62, 64, 60, 34, 46, 32], [86, 90, 80, 46, 62, 44], [104, 122, 98, 58, 74, 58]), ls: 'dr_fis' },
    muesquin: { names: ['Muesquín', 'Astilargo', 'Velastil'], el: 'DRAGON', evo: [20, 36], body: 'bestia', c: ['#f0ece0', '#2a40b0'],
      st: S([42, 62, 38, 40, 40, 74], [56, 88, 50, 54, 52, 104], [70, 116, 62, 66, 66, 128]), ls: 'dr_fis' },
    morulin: { names: ['Morulín', 'Nudocoral', 'Atoldraco'], el: 'DRAGON', evo: [21, 42], body: 'serpiente', c: ['#9a6ac8', '#f4a090'],
      st: S([60, 38, 58, 52, 62, 30], [84, 50, 80, 70, 86, 40], [104, 62, 100, 92, 110, 52]), ls: 'dr_def' },
    // ------------------------------------------------ NORMAL
    musguito: { names: ['Musguito', 'Costalín', 'Talezón'], el: 'NORMAL', evo: [16, 34], body: 'bola', c: ['#c8603a', '#f0c890'],
      st: S([70, 52, 48, 32, 46, 40], [104, 70, 66, 42, 62, 52], [132, 88, 82, 52, 78, 66]), ls: 'no_tank' },
    silbita: { names: ['Silbita', 'Correcala', 'Abanarda'], el: 'NORMAL', evo: [18, 36], body: 'ave', c: ['#e8dcc0', '#9a6a3a'],
      st: S([48, 50, 42, 44, 46, 62], [64, 70, 56, 60, 62, 88], [80, 90, 70, 78, 80, 110]), ls: 'no_veloz' },
    foseta: { names: ['Foseta', 'Rastrelia', 'Surcavia'], el: 'NORMAL', evo: [17, 35], body: 'bestia', c: ['#b8784a', '#5a2a3a'],
      st: S([44, 58, 38, 34, 40, 76], [58, 82, 50, 44, 52, 108], [72, 108, 62, 54, 66, 136]), ls: 'no_veloz' },
  };
  const LS = {
    dr_esp: [[1, 'rapidez'], [1, 'dragoaliento'], [5, 'mirada_fija'], [9, 'llama_draco'], [13, 'escamas_duras'], [15, 'coletazo'], [17, 'aliento_ancestral'], [21, 'pulso_dragon'], [25, 'rugido_draco'], [29, 'tajo_certero'], [32, 'rugido_primigenio'], [35, 'grito_atronador'], [37, 'foco'], [41, 'cometa_draco'], [46, 'despertar_draco'], [52, 'reposo']],
    dr_fis: [[1, 'zarpazo'], [1, 'coletazo'], [5, 'rugido'], [9, 'doble_golpe'], [13, 'escamas_duras'], [15, 'dragoaliento'], [17, 'colmillo_draco'], [21, 'garra_dragon'], [25, 'danza_dragon'], [29, 'tajo_certero'], [32, 'cola_cometa'], [35, 'embestida'], [37, 'enfado'], [41, 'despertar_draco'], [46, 'estampida'], [52, 'golpe_final']],
    dr_def: [[1, 'doble_golpe'], [1, 'llama_draco'], [5, 'escamas_duras'], [7, 'coraza'], [9, 'dragoaliento'], [13, 'rugido_draco'], [15, 'coletazo'], [19, 'pulso_dragon'], [23, 'aliento_ancestral'], [27, 'reposo'], [31, 'garra_dragon'], [32, 'rugido_primigenio'], [35, 'grito_atronador'], [37, 'despertar_draco'], [42, 'cometa_draco'], [47, 'foco']],
    no_tank: [[1, 'zarpazo'], [1, 'coraza'], [5, 'rugido'], [7, 'mirada_fija'], [9, 'doble_golpe'], [13, 'rapidez'], [17, 'reposo'], [21, 'tajo_certero'], [25, 'foco'], [29, 'grito_atronador'], [32, 'embestida'], [37, 'danza_espada'], [42, 'estampida'], [47, 'golpe_final']],
    no_veloz: [[1, 'rapidez'], [1, 'mirada_fija'], [5, 'doble_golpe'], [9, 'zarpazo'], [13, 'rugido'], [17, 'foco'], [21, 'tajo_certero'], [25, 'grito_atronador'], [29, 'coraza'], [32, 'embestida'], [35, 'reposo'], [37, 'danza_espada'], [42, 'estampida'], [47, 'golpe_final']],
  };
  // una habilidad por etapa: R(cuando, efecto, veces por combate)
  const R = (on, fx, max = 1) => ({ on, fx, max });
  const RAS = {
    sierpita: ['Cinta al viento', R('aciertaTipo', { stat: 'spd' }), R('rivalCambia', { buff: ['esp', 1.25] }, 2), R('tresTurnos', { buff: ['DRAGON', 1.3] }, 2)],
    calderinix: ['Cráter dormido', R('danoFis', { stat: 'def' }, 2), R('cuarto', { buff: ['fis', 1.25] }), R('superRecibido', { stat: 'atk' }, 2)],
    muesquin: ['Vela de astil', R('critCausado', { stat: 'spd' }), R('aciertaTipo', { foe: 'def' }), R('critCausado', { buff: ['DRAGON', 1.3] }, 2)],
    morulin: ['Arrecife vivo', R('tresTurnos', { heal: 0.18 }, 2), R('danoEsp', { stat: 'sdf' }, 2), R('danoFis', { foe: 'atk' }, 2)],
    musguito: ['Carrillos llenos', R('cuarto', { heal: 0.18 }), R('apoyo', { heal: 0.18 }, 2), R('superRecibido', { stat: 'def' }, 2)],
    silbita: ['Cortejo de plumas', R('apoyo', { stat: 'spd' }, 2), R('aciertaTipo', { foe: 'atk' }), R('rivalCambia', { escudo: ['fis', 0.65] }, 2)],
    foseta: ['Rastro veloz', R('critCausado', { seguro: 1 }), R('finTurnoMenos', { stat: 'spd' }), R('aciertaTipo', { buff: ['fis', 1.25] }, 2)],
  };
  registrarEcos(FAM, LS, RAS);
  window.ECOS_DRAGON_NORMAL = Object.keys(FAM);
})();
