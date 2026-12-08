'use strict';
// =====================================================================
//  REPARTO DE ECOS POR ZONA (mapas que ya existian). Cada zona tiene los suyos segun habitat, tipo y momento:
//  - Ruta Musgo: los mas comunes y algun Viento/Volador/Fuego para el Gimnasio Bicho.
//  - Bosque Susurro: Planta, Bicho y los primeros Sombra (para el Gimnasio Luz).
//  - Galerias del Dique: Tierra, Acero y cuevas. Cuenca Baja: Agua.
//  - Risco Alto: Rayo, Viento y montana. Los raros (Luz y Sombra puros, costa, nieve, desierto, volcan)
//    viven en sus zonas nuevas, y los mas especiales son encuentros unicos (ecoEspecial).
//  Los legendarios nunca aparecen como ecos salvajes.
// =====================================================================
MAPS.ruta.encounters.list = [['plumi', 2, 6, 3], ['brotin', 2, 6, 3], ['miguelo', 2, 6, 3], ['brisin', 3, 6, 2], ['briseta', 2, 6, 2], ['grillon', 3, 6, 2], ['vilanejo', 2, 6, 2], ['picantejo', 3, 7, 1], ['voltio', 4, 7, 1], ['lanubin', 3, 6, 1]];
MAPS.bosque.encounters.list = [['musguin', 5, 13, 3], ['murci', 6, 13, 3], ['ninforqui', 5, 13, 2], ['rayuelo', 6, 13, 2], ['hilvan', 6, 13, 2], ['bambulin', 6, 13, 2], ['silbico', 5, 13, 2], ['bellotin', 6, 13, 2], ['sombrin', 8, 15, 1], ['tiznin', 8, 15, 1], ['ecolin', 8, 15, 1], ['canofidio', 9, 15, 1], ['lembris', 8, 15, 1]];
MAPS.cueva.encounters.list = [['chispo', 32, 37, 3], ['guijo', 32, 37, 3], ['cuarzin', 32, 37, 2], ['barrotin', 32, 37, 2], ['brujulo', 32, 37, 2], ['gravin', 32, 37, 2], ['solenodonte', 32, 37, 2], ['gotin', 32, 37, 2], ['pozuga', 33, 37, 1], ['tiznince', 33, 38, 1], ['velisco', 35, 39, 1], ['lumbrelo', 35, 39, 1]];
MAPS.lago.encounters.list = [['gotin', 33, 38, 3], ['anguilin', 33, 38, 3], ['anforisco', 33, 38, 3], ['guijutrin', 33, 38, 2], ['salpico', 33, 38, 2], ['tintajo', 33, 38, 2], ['ajoloto', 33, 38, 2], ['pozuga', 33, 38, 2], ['voltin', 33, 38, 2], ['desman', 33, 38, 2], ['tinterete', 33, 38, 2], ['fosfin', 35, 39, 1]];
MAPS.pico.encounters.list = [['voltio', 46, 52, 3], ['zumbi', 46, 52, 3], ['ojisa', 46, 52, 3], ['copalpin', 46, 52, 3], ['cuarzin', 46, 52, 2], ['guijo', 46, 52, 2], ['cabrihielo', 46, 52, 2], ['anillur', 46, 52, 2], ['lanubin', 46, 52, 2], ['canofidio', 48, 53, 1], ['albor', 49, 54, 1], ['nivo', 49, 54, 1]];
// Las Cuatro Tierras: los raros de cada tierra se van a sus santuarios y rutas (Alba, Soto, Dunas, Caldera)
TIERRAS_ENC.L = [['candili', 3], ['vitralin', 2], ['lumi', 3], ['alborico', 2], ['vitrolin', 2], ['grillon', 1], ['okapi', 2], ['perlafoca', 1]];
TIERRAS_ENC.S = [['hilvan', 3], ['tiznin', 2], ['sombrin', 2], ['ecolin', 2], ['murci', 2], ['binturong', 2], ['potoo', 2], ['tiznince', 1], ['brumhoc', 1]];
TIERRAS_ENC.A = [['granujo', 3], ['datilo', 2], ['dunario', 2], ['pedreguin', 2], ['brujulo', 2], ['lumbri', 3], ['saiga', 2]];
TIERRAS_ENC.F = [['lembris', 3], ['chisquir', 3], ['picantejo', 2], ['chispico', 2], ['barrotin', 2], ['hormatiz', 1], ['chispo', 1]];
// ---------------------------------------------------------------- ecos de Luz y Acero (js/ecos_luz_acero.js)
//  Luz: donde quedo la luz (Albor y el Alba), en el bosque y la costa bioluminiscente; Acero: cuevas, ruinas de la
//  guerra, la Caldera donde se fundieron las armas, el mar y la montana.
MAPS.ruta.encounters.list.push(['limicota', 2, 6, 2], ['malurin', 3, 6, 1], ['abanicoz', 3, 6, 1]);
MAPS.bosque.encounters.list.push(['mielun', 6, 13, 2], ['abanicoz', 6, 13, 2], ['azulejoz', 7, 13, 1], ['limicota', 6, 13, 1]);
MAPS.cueva.encounters.list.push(['hocimiel', 32, 37, 2], ['yelmito', 33, 37, 1], ['kentrito', 32, 37, 1]);
MAPS.lago.encounters.list.push(['dedaluz', 33, 38, 2], ['chaplin', 33, 38, 2], ['tintagota', 33, 38, 1]);
MAPS.pico.encounters.list.push(['ganchito', 46, 52, 2], ['miraboc', 46, 52, 2]);
TIERRAS_ENC.L.push(['malurin', 2], ['ampolin', 1], ['dedaluz', 1]);
TIERRAS_ENC.F.push(['sulfurin', 2], ['yelmito', 1]);
TIERRAS_ENC.A.push(['kentrito', 1]);
// ---------------------------------------------------------------- ecos de Dragon y Normal (js/ecos_dragon_normal.js)
//  Normal: los primeros caminos y prados (Musguito, Silbita, Foseta); Dragon, mas raros y en sitios de altura,
//  volcan, desierto y agua profunda (Sierpita, Calderinix, Muesquin, Morulin).
MAPS.ruta.encounters.list.push(['musguito', 2, 6, 3], ['silbita', 3, 6, 2], ['foseta', 3, 6, 1]);
MAPS.bosque.encounters.list.push(['foseta', 6, 13, 2], ['musguito', 6, 12, 1]);
MAPS.cueva.encounters.list.push(['calderinix', 33, 37, 1]);
MAPS.lago.encounters.list.push(['morulin', 34, 38, 1]);
MAPS.pico.encounters.list.push(['sierpita', 47, 52, 2]);
TIERRAS_ENC.F.push(['calderinix', 1]);
TIERRAS_ENC.A.push(['muesquin', 1], ['silbita', 1]);
