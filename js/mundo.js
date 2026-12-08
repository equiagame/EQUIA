'use strict';
// =====================================================================
//  Todo el mundo exterior con el render de Las Cuatro Tierras (js/biomas.js):
//  suelo procedural con los colores de cada zona, arboles / hierba / casas del usuario recoloreados
//  y los objetos especiales (faro, barcas, vallas...) dibujados encima con su tile de siempre.
//  Las casas se ajustan al tamano del sprite (5 casillas de ancho, o 7 / 3 en las muy grandes / pequenas),
//  centradas en su puerta: la puerta no se mueve, asi que ninguna entrada cambia de sitio.
// =====================================================================
const MUNDO_RENDER = ['pueblo', 'ruta', 'bosque', 'villa', 'lago', 'pico', 'prologo', 'rescate', 'patio', 'cueva'];
function ajustarCasas(rows) {
  const R = rows.map(r => r.split('')), h = R.length, w = R[0].length, seen = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const rc = R[y][x];   // R = tejado normal, P = tejado de la otra orilla (azul)
    if ((rc !== 'R' && rc !== 'P') || seen.has(x + ',' + y)) continue;
    let x1 = x; while (x1 + 1 < w && R[y][x1 + 1] === rc) x1++;
    let y1 = y; while (y1 + 1 < h && R[y1 + 1].slice(x, x1 + 1).every(c => c === rc)) y1++;
    let yw = y1; while (yw + 1 < h && R[yw + 1].slice(x, x1 + 1).every(c => 'HwD'.includes(c))) yw++;
    for (let yy = y; yy <= y1; yy++) for (let xx = x; xx <= x1; xx++) seen.add(xx + ',' + yy);
    if (yw === y1) continue;
    const bw = x1 - x + 1, fw = bw >= 7 ? 7 : bw >= 5 ? 5 : 3;
    const dx = R[yw].slice(x, x1 + 1).indexOf('D'), door = dx >= 0 ? x + dx : x + Math.floor(bw / 2);
    const nx = clamp(door - Math.floor(fw / 2), x, x1 - fw + 1);
    for (let yy = y; yy <= yw; yy++) for (let xx = x; xx <= x1; xx++) {
      if (xx >= nx && xx < nx + fw) R[yy][xx] = yy <= y1 ? rc : (xx === door && yy === yw ? 'D' : 'H');
      else R[yy][xx] = '.';
    }
  }
  return R.map(r => r.join(''));
}
(function () {
  for (const id of MUNDO_RENDER.concat(Object.keys(MAPS).filter(k => MAPS[k].mundo && !MUNDO_RENDER.includes(k)))) {
    const m = MAPS[id]; if (!m) continue;
    m.render = 'biomas';
    const d = Object.getOwnPropertyDescriptor(m, 'rows');
    if (d && d.get) {   // Puerto Ceniza cambia de filas con la historia
      const get = d.get, cache = new Map();
      Object.defineProperty(m, 'rows', { configurable: true, get() { const r = get.call(this); if (!cache.has(r)) cache.set(r, ajustarCasas(r)); return cache.get(r); } });
    } else m.rows = ajustarCasas(m.rows);
  }
})();
