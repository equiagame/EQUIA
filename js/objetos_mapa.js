'use strict';
// Objetos repartidos por el mapa (se recogen una sola vez). [x, y, objeto, cantidad]
const OBJETOS_MAPA = {
  pueblo: [[2, 1, 'pocion', 2], [27, 15, 'esfera', 3]],
  ruta: [[24, 1, 'pocion', 2], [5, 18, 'remedio', 1], [27, 25, 'esfera', 2]],
  bosque: [[22, 2, 'superpocion', 1], [5, 16, 'tonico', 1], [21, 24, 'esfera', 3]],
  villa: [[16, 9, 'superpocion', 2], [36, 24, 'remedio', 2], [9, 29, 'superesfera', 2]],
  lago: [[10, 18, 'superpocion', 2], [33, 1, 'tonico', 2], [2, 3, 'revivir', 1]],
  cueva: [[30, 9, 'remedio', 2], [4, 4, 'superesfera', 2], [17, 18, 'tonico', 1]],
  pico: [[16, 22, 'ultraesfera', 2], [10, 2, 'maxipocion', 1], [23, 12, 'tonico', 2]],
  tierras: [[24, 10, 'superpocion', 2], [57, 42, 'revivir', 1], [5, 28, 'ultraesfera', 1], [57, 4, 'remedio', 3], [29, 37, 'tonico', 2], [43, 20, 'maxipocion', 1]],
  patio: [[11, 9, 'revivir', 1]],
};
for (const id in OBJETOS_MAPA) OBJETOS_MAPA[id].forEach(([x, y, item, n], i) => {
  MAPS[id].npcs = MAPS[id].npcs || [];
  MAPS[id].npcs.push({ id: 'ix_' + id + '_' + i, x, y, kind: 'item', item, n, flag: 'ix_' + id + '_' + i });
});
