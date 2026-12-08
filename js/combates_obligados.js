'use strict';
// =====================================================================
//  COMBATES OBLIGADOS: entrenadores que vigilan un paso. Su zona (obligado: [x, y, ancho, alto]) cruza
//  todo el camino, asi que no se pueden esquivar: al pisarla, el entrenador se acerca y hay que luchar.
//  Si pierdes, vuelves a tu punto de descanso y el guardian sigue esperando.
// =====================================================================
const guardian = (map, id, x, y, dir, look, title, list, money, zone, intro, defeat, after) =>
  MAPS[map].npcs.push(entrenador(id, x, y, dir, look, title, list, money, intro, defeat, after, 1, { obligado: zone }));
guardian('ruta', 'obl_ruta', 20, 19, 'down', PJ('#2b1d14', '#3a5bd9', '#2b2d42'), 'Centinela Bruno', [['brisin', 4], ['plumi', 5]], 200, [1, 20, 30, 1],
  '¡Alto ahí! Nadie cruza la Ruta Musgo sin demostrar que sabe cuidar de su eco.', '¡Vale, vale! Sabes lo que haces.', 'Ya puedes pasar. Y si te cansas, la fuente de Pueblo Brote cura a tus ecos.');
guardian('bosque', 'obl_bosque', 19, 15, 'left', PAL.explorador, 'Guarda del Bosque Lía', [['murci', 10], ['bellotin', 11], ['musguin', 11]], 420, [16, 14, 4, 1],
  'Este sendero es el único que cruza el bosque. Si quieres llegar al puerto, tendrás que pasar por mí.', '¡Pasa, pasa! El bosque es tuyo.', 'Al norte está Puerto Ceniza. Dicen que van a leer los nombres de la guerra.');
guardian('salitre', 'obl_salitre', 23, 24, 'down', PJ('#6b3e1f', '#2ec4b6', '#f4f1de', '#a86b3c'), 'Contramaestre Íñigo', [['anguilin', 35], ['limulo', 35], ['pedreguin', 36, 'pluma_veloz']], 1400, [9, 25, 30, 1],
  '¡Eh, marinero de agua dulce! Para bajar a la cala, primero tienes que ganarte el paso.', '¡Me has dejado sin viento en las velas!', 'Cala Brisa está al sur. Saluda a Céfira de mi parte.');
guardian('canon', 'obl_dunas', 21, 12, 'down', PJ('#f0d57a', '#c98b3c', '#5a3a22', '#a86b3c'), 'Jinete Tarik', [['saiga', 34], ['datilo', 34], ['granujo', 35, 'coraza_roble']], 1300, [1, 13, 34, 1],
  'Las dunas tienen dueño, forastero: la arena. Y yo hablo en su nombre. ¡En guardia!', 'La arena te deja pasar.', 'Piedrahonda está al este. No te pierdas entre las ruinas.');
guardian('crater', 'obl_caldera', 7, 15, 'left', PJ('#d94f3d', '#5a3a30', '#2a1a18', '#a86b3c'), 'Guardiana del Fuego Brasa', [['chisquir', 48], ['barrotin', 48], ['lembris', 49, 'carbon_forja']], 1800, [6, 1, 1, 32],
  'Nadie sube a la Caldera sin pasar la prueba del fuego. ¡Demuestra que aguantas el calor!', 'Aguantas el calor. Sube, pero con cuidado.', 'Fermín está más arriba, al este, junto a la lava.');
guardian('paso', 'obl_paso', 9, 23, 'right', PAL.alpinista, 'Guía de cordada Erik', [['cabrihielo', 51], ['lanubin', 51], ['nivilla', 52, 'baya_aguante']], 2000, [1, 24, 28, 1],
  'Más arriba el paso es peligroso. Solo sube quien me gane: así sé que no tendré que bajarte a cuestas.', 'Subirás bien. Tienes buenas piernas... y buenos ecos.', 'Al norte está el Refugio Cumbre. Allí hay fuego y sopa.');
guardian('ladera', 'obl_ladera', 9, 14, 'left', PJ('#e6e6ee', '#3a5bd9', '#2b2d42'), 'Patrulla de montaña Sara', [['salpico', 53], ['perlafoca', 53], ['glaucus', 54, 'velo_seda']], 2100, [8, 1, 1, 24],
  'La ladera está cerrada por avalanchas. Solo pasa quien demuestre que sabe moverse por el hielo.', 'Te mueves bien. Adelante.', 'Si ves a Ivo, dile que la patrulla le está buscando para darle las gracias.');
guardian('deshielo', 'obl_deshielo', 17, 10, 'right', PJ('#2b1d14', '#3bb273', '#5a3a22'), 'Guardapuentes Olmo', [['kakapo', 58], ['secretario', 58], ['anillur', 59, 'cinta_fuerza']], 2400, [18, 8, 2, 2],
  'Este puente es el único que cruza el río del deshielo. Y yo cobro el peaje en combates.', '¡Peaje pagado con creces!', 'Concordia está al este. Es la ciudad más grande que verás.');
guardian('soto', 'obl_soto', 20, 23, 'left', PJ('#2b2d42', '#4a3e62', '#1b1424', '#d8d0e0'), 'Sombra sin nombre', () => { const L = Math.max(22, progLv()); return [['hilvan', L], ['potoo', L], ['tiznin', L + 1]]; }, 1000, [1, 24, 36, 1],
  'No sé quién soy, pero sé que nadie entra más adentro del Soto sin luchar conmigo.', '...Ahora recuerdo algo. Tenía un hermano.', 'La niebla se queda con lo que olvidas. No te quedes mucho.');
