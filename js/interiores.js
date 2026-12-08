'use strict';
// =====================================================================
//  INTERIORES: todas las casas se pueden visitar.
//  - Muebles nuevos (casillas): 1/2 cama, 3 planta, 4 alfombra (se pisa), 5 silla, 6 cocina, 7 cuadro,
//    8 mostrador, 9 escalera (se pisa), 0 barril, ! vitrina, ? cofre, | columna, $ escritorio, + ventana,
//    - chimenea, j pizarra, u polvo (se pisa), o escombro, E altar, i sillon.
//  - Estilos por bioma (suelo, pared, madera y alfombra): cada pueblo tiene sus casas.
//  - houseInterior(host, x, y, spec): crea el mapa del interior, engancha la puerta del pueblo y
//    reparte muebles con una plantilla segun el tipo de edificio (casa, tienda, centro, biblioteca...).
// =====================================================================
const IN_STYLE = {
  casa: { floor: ['#c8a070', '#b08858', '#dcb888'], wall: ['#e8dcc0', '#b8a888', '#f6eed8'], wood: '#8a5530', rug: '#c2412f', trim: '#7a5a3a' },
  bosque: { floor: ['#a07848', '#86603a', '#b88c58'], wall: ['#9a6a3e', '#6e4a2a', '#b8885a'], wood: '#6b4226', rug: '#3f8a4a', trim: '#4a2e18', logs: true },
  costa: { floor: ['#e0cfa8', '#c8b48a', '#f0e2c0'], wall: ['#dfeaf0', '#a8bccb', '#ffffff'], wood: '#9a7a58', rug: '#2ec4b6', trim: '#4d9de0' },
  nieve: { floor: ['#b89870', '#9a7c58', '#d0b088'], wall: ['#c8d6e6', '#8a9cb4', '#e6eef8'], wood: '#7a5a3a', rug: '#4d7de0', trim: '#5a6a8a' },
  arena: { floor: ['#d8a868', '#c08c50', '#ecc488'], wall: ['#e0b880', '#b08850', '#f2d4a0'], wood: '#8a6440', rug: '#c2541f', trim: '#9a5a2a' },
  fuego: { floor: ['#5a4a48', '#463836', '#6e5c58'], wall: ['#6e5a56', '#4a3a38', '#8a726c'], wood: '#3a2a22', rug: '#e84a2f', trim: '#ff8c42' },
  luz: { floor: ['#f0ead8', '#d8d0bc', '#fffaf0'], wall: ['#fff4d6', '#d8c8a0', '#ffffff'], wood: '#c9a24a', rug: '#ffd166', trim: '#d4af37' },
  sombra: { floor: ['#4a3e5a', '#3a3048', '#5a4e6e'], wall: ['#5a4a6e', '#3a2e4a', '#7a6a90'], wood: '#2e2438', rug: '#7b4ee0', trim: '#a88ae0' },
  ciudad: { floor: ['#c0c4cc', '#9aa0aa', '#d8dce4'], wall: ['#b8c4d0', '#8090a0', '#dce4ec'], wood: '#6a5a4a', rug: '#3a5bd9', trim: '#4a5a6a', checker: true },
  ruina: { floor: ['#b8a078', '#9a845e', '#ccb68e'], wall: ['#9a8a6a', '#6e624a', '#b8a888'], wood: '#6a5438', rug: '#8a4a2a', trim: '#5a4a32', cracks: true },
  puerto: { floor: ['#b08860', '#946e48', '#c8a078'], wall: ['#e8d0b0', '#b89c78', '#f6e6cc'], wood: '#5a3a22', rug: '#5a6fb0', trim: '#7a5a3a' },
  abandonada: { floor: ['#8a7a62', '#6e604c', '#9e8e74'], wall: ['#7a7068', '#5a524c', '#948a80'], wood: '#4a3a2a', rug: '#5a4a3a', trim: '#3a3028', cracks: true },
};
// temas de interior: copian el del laboratorio y anaden el estilo
for (const k of Object.keys(IN_STYLE)) THEMES['in_' + k] = Object.assign({}, THEMES.lab, { inStyle: IN_STYLE[k] });
['1', '2', '3', '5', '6', '7', '8', '0', '!', '?', '|', '$', '+', '-', 'j', 'o', 'E', 'i'].forEach(c => SOLID.add(c));
ANIM_TILES['-'] = 2;
// dibujo de los muebles
(function () {
  const base = Tiles.build.bind(Tiles);
  Tiles.build = function (theme) {
    if (this.themes[theme]) return this.themes[theme];
    const out = base(theme), th = THEMES[theme] || THEMES.verde, S = th.inStyle || IN_STYLE.casa;
    const make = (fn, n = 1) => { const arr = []; for (let v = 0; v < n; v++) { const [c, x] = makeCanvas(TS, TS); fn(x, RNG(hashStr(theme + 'f') + v * 977 + 7), v); arr.push(c); } return arr; };
    const px = (x, X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
    const rect = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    const F = S.floor, Wl = S.wall, WD = tones(S.wood), RG = tones(S.rug);
    const floor = (x, r, v) => {
      if (S.checker) { rect(x, 0, 0, 16, 16, F[0]); rect(x, 0, 0, 8, 8, F[2]); rect(x, 8, 8, 8, 8, F[2]); rect(x, 0, 15, 16, 1, F[1]); return; }
      rect(x, 0, 0, 16, 16, F[0]);
      if (S.logs || !S.cracks) { for (let y = 0; y < 16; y += 4) { rect(x, 0, y, 16, 1, F[1]); rect(x, ((y / 4) * 5 + (v || 0) * 3) % 16, y, 1, 4, F[1]); } rect(x, 0, 1, 16, 1, F[2]); }
      else { rect(x, 0, 0, 16, 1, F[1]); rect(x, 0, 0, 1, 16, F[1]); for (let i = 0; i < 5; i++) px(x, r.int(16), r.int(16), F[2]); if (r() < 0.5) { const X = 2 + r.int(10); for (let k = 0; k < 5; k++) px(x, X + k, 6 + (k % 2), F[1]); } }
    };
    const wall = (x, r) => {
      rect(x, 0, 0, 16, 16, Wl[0]);
      if (S.logs) { for (let y = 0; y < 12; y += 4) { rect(x, 0, y, 16, 3, WD[1]); rect(x, 0, y, 16, 1, WD[2]); rect(x, 0, y + 3, 16, 1, WD[0]); } }
      else { const T = tones(Wl[0]); for (let y = 3; y < 12; y += 4) rect(x, 0, y, 16, 1, T[1]); if (S.cracks) { px(x, 4 + r.int(8), 5, Wl[1]); px(x, 5 + r.int(6), 6, Wl[1]); } }
      rect(x, 0, 11, 16, 1, S.trim); rect(x, 0, 12, 16, 4, Wl[1]); rect(x, 0, 12, 16, 1, Wl[2]); rect(x, 0, 0, 16, 1, Wl[2]);
    };
    if (th.inStyle) {
      out['l'] = make(floor, 3);
      out['Y'] = make(wall, 2);
      // muebles antiguos (mesa, maquina, estanteria) sobre el suelo del estilo
      out['t'] = make((x, r) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(1, 13, 14, 2); rect(x, 1, 4, 14, 8, WD[1]); rect(x, 1, 4, 14, 2, WD[2]); rect(x, 1, 11, 14, 1, WD[0]); rect(x, 2, 12, 2, 3, WD[0]); rect(x, 12, 12, 2, 3, WD[0]); rect(x, 4, 2, 4, 3, '#f4f1de'); rect(x, 9, 3, 3, 2, '#3fa7ff'); });
      const mOld = out['M']; out['M'] = mOld.map((cv, v) => { const [c, x] = makeCanvas(TS, TS); floor(x, RNG(5), 0); x.drawImage(cv, 0, 0); return c; });
    }
    out['1'] = make((x, r) => { floor(x, r, 0); rect(x, 1, 1, 14, 15, WD[0]); rect(x, 2, 2, 12, 14, '#f4f1de'); rect(x, 3, 3, 10, 5, '#ffffff'); rect(x, 3, 7, 10, 1, '#d8d4c4'); rect(x, 2, 10, 12, 6, RG[1]); rect(x, 2, 10, 12, 1, RG[2]); });
    out['2'] = make((x, r) => { floor(x, r, 0); rect(x, 1, 0, 14, 14, WD[0]); rect(x, 2, 0, 12, 12, RG[1]); for (let i = 3; i < 12; i += 3) rect(x, 2, i, 12, 1, RG[0]); rect(x, 1, 13, 14, 2, WD[1]); x.fillStyle = '#00000030'; x.fillRect(1, 15, 14, 1); });
    out['3'] = make((x, r, v) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(4, 14, 9, 2); rect(x, 5, 10, 6, 5, '#a0522d'); rect(x, 5, 10, 6, 1, '#c87a4a'); const g = v ? ['#2f7a3a', '#3f9a48', '#7fd96a'] : ['#3a6a2a', '#5a9a3a', '#9ad06a']; rect(x, 3, 4, 10, 6, g[0]); rect(x, 4, 2, 8, 6, g[1]); rect(x, 6, 1, 4, 3, g[2]); px(x, 4, 5, g[2]); px(x, 11, 6, g[2]); }, 2);
    out['4'] = make((x, r) => { rect(x, 0, 0, 16, 16, RG[1]); rect(x, 0, 0, 16, 1, RG[2]); rect(x, 0, 15, 16, 1, RG[0]); for (let i = 2; i < 16; i += 4) { rect(x, i, 3, 2, 2, RG[2]); rect(x, (i + 2) % 16, 10, 2, 2, RG[0]); } rect(x, 0, 7, 16, 1, RG[2]); });
    out['5'] = make((x, r) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(3, 13, 10, 2); rect(x, 4, 2, 8, 6, WD[1]); rect(x, 4, 2, 8, 1, WD[2]); rect(x, 3, 8, 10, 3, WD[2]); rect(x, 4, 11, 2, 4, WD[0]); rect(x, 10, 11, 2, 4, WD[0]); });
    out['6'] = make((x, r) => { floor(x, r, 0); rect(x, 0, 3, 16, 13, '#7a7a84'); rect(x, 0, 3, 16, 2, '#a8a8b4'); rect(x, 2, 6, 5, 4, '#2a2a30'); rect(x, 9, 6, 5, 4, '#2a2a30'); rect(x, 3, 7, 3, 2, '#e84a2f'); rect(x, 1, 11, 14, 4, WD[1]); px(x, 8, 13, '#ffd166'); rect(x, 10, 1, 4, 3, '#c0c0c8'); });
    out['7'] = make((x, r, v) => { wall(x, r); rect(x, 3, 2, 10, 8, S.trim); rect(x, 4, 3, 8, 6, v ? '#7fb3e0' : '#9be564'); rect(x, 4, 7, 8, 2, v ? '#3f8a4a' : '#2f7a35'); px(x, 9, 4, '#ffd166'); if (v) rect(x, 6, 5, 3, 2, '#e8dcc0'); }, 2);
    out['8'] = make((x, r) => { floor(x, r, 0); rect(x, 0, 2, 16, 14, WD[1]); rect(x, 0, 2, 16, 3, WD[2]); rect(x, 0, 14, 16, 2, WD[0]); for (let i = 3; i < 16; i += 5) rect(x, i, 6, 1, 8, WD[0]); });
    out['9'] = make((x, r) => { floor(x, r, 0); for (let i = 0; i < 4; i++) { rect(x, 1, 1 + i * 4, 14, 3, WD[2 - (i % 2)]); rect(x, 1, 3 + i * 4, 14, 1, WD[0]); } rect(x, 0, 0, 1, 16, WD[0]); rect(x, 15, 0, 1, 16, WD[0]); });
    out['0'] = make((x, r, v) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(2, 14, 12, 2); if (v) { rect(x, 3, 3, 10, 12, WD[1]); rect(x, 3, 3, 10, 1, WD[2]); rect(x, 2, 6, 12, 1, '#5a5a64'); rect(x, 2, 11, 12, 1, '#5a5a64'); } else { rect(x, 2, 4, 12, 11, '#a0713f'); rect(x, 2, 4, 12, 1, '#c99a5e'); rect(x, 2, 9, 12, 1, '#6b4426'); rect(x, 7, 4, 1, 11, '#6b4426'); } }, 2);
    out['!'] = make((x, r, v) => { floor(x, r, 0); rect(x, 1, 9, 14, 7, WD[0]); rect(x, 1, 9, 14, 1, WD[2]); rect(x, 2, 1, 12, 9, '#bfe6ff'); rect(x, 2, 1, 12, 1, '#ffffff'); rect(x, 2, 1, 1, 9, '#ffffff'); const c = ['#d4af37', '#c0c0c8', '#c2412f', '#7fe0ff'][v % 4]; rect(x, 6, 4, 4, 4, c); px(x, 7, 5, '#ffffff'); }, 4);
    out['?'] = make((x, r) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(2, 14, 12, 2); rect(x, 2, 5, 12, 10, '#8a5530'); rect(x, 2, 5, 12, 4, '#a0713f'); rect(x, 2, 8, 12, 1, '#4a2e18'); rect(x, 7, 7, 2, 4, '#ffd166'); rect(x, 2, 5, 1, 10, '#d4af37'); rect(x, 13, 5, 1, 10, '#d4af37'); });
    out['|'] = make((x, r) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(3, 14, 11, 2); rect(x, 4, 0, 8, 16, Wl[2]); rect(x, 4, 0, 2, 16, '#ffffff'); rect(x, 10, 0, 2, 16, Wl[1]); rect(x, 3, 13, 10, 3, Wl[1]); rect(x, 3, 0, 10, 2, Wl[1]); });
    out['$'] = make((x, r, v) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(1, 13, 14, 2); rect(x, 1, 5, 14, 7, WD[1]); rect(x, 1, 5, 14, 2, WD[2]); rect(x, 2, 12, 2, 3, WD[0]); rect(x, 12, 12, 2, 3, WD[0]); rect(x, 3, 3, 5, 3, '#f4f1de'); rect(x, 4, 4, 3, 1, '#8a8a8a'); rect(x, 9, 2, 3, 4, v ? '#c2412f' : '#3a5bd9'); rect(x, 12, 3, 1, 3, '#2b2d42'); }, 2);
    out['+'] = make((x, r) => { wall(x, r); rect(x, 3, 2, 10, 8, S.trim); rect(x, 4, 3, 8, 6, '#9fd0ff'); rect(x, 4, 3, 3, 2, '#e0f4ff'); rect(x, 7, 3, 1, 6, S.trim); rect(x, 4, 6, 8, 1, S.trim); });
    out['-'] = make((x, r, v) => { wall(x, r); rect(x, 2, 3, 12, 10, '#6e6a72'); rect(x, 2, 3, 12, 2, '#9a96a0'); rect(x, 4, 6, 8, 7, '#1b1424'); rect(x, 5, 9 - v, 6, 4 + v, '#e84a2f'); rect(x, 6, 10 - v, 4, 3, '#ffd166'); px(x, 7, 8 - v, '#ffe680'); }, 2);
    out['j'] = make((x, r) => { wall(x, r); rect(x, 1, 2, 14, 9, S.trim); rect(x, 2, 3, 12, 7, '#2f4a3a'); rect(x, 3, 4, 6, 1, '#e8f0e8'); rect(x, 3, 6, 8, 1, '#c8d8c8'); rect(x, 4, 8, 4, 1, '#e8f0e8'); });
    out['u'] = make((x, r) => { floor(x, r, 1); for (let i = 0; i < 10; i++) px(x, r.int(16), r.int(16), '#c8c0b0'); if (r() < 0.4) { rect(x, 0, 0, 4, 1, '#d8d8d8'); px(x, 1, 1, '#d8d8d8'); px(x, 3, 2, '#d8d8d8'); } });
    out['o'] = make((x, r) => { floor(x, r, 1); for (let i = 0; i < 6; i++) { const X = r.int(12), Y = 4 + r.int(9); rect(x, X, Y, 3 + r.int(3), 2, r() < .5 ? WD[0] : '#8a8070'); } rect(x, 3, 6, 9, 2, WD[1]); });
    out['E'] = make((x, r, v) => { floor(x, r, 0); rect(x, 1, 6, 14, 10, '#8a8098'); rect(x, 1, 6, 14, 2, '#b8b0c8'); rect(x, 3, 9, 10, 1, '#6a6078'); rect(x, 6, 1, 4, 5, v ? '#ffe680' : '#fff4b0'); rect(x, 7, 0, 2, 1, '#ffffff'); }, 2);
    out['i'] = make((x, r) => { floor(x, r, 0); x.fillStyle = '#00000030'; x.fillRect(1, 13, 14, 2); rect(x, 1, 3, 14, 10, RG[0]); rect(x, 2, 4, 12, 5, RG[1]); rect(x, 1, 3, 2, 10, RG[2]); rect(x, 13, 3, 2, 10, RG[2]); rect(x, 3, 9, 10, 3, RG[2]); });
    return out;
  };
})();

// ---------------------------------------------------------------- generador
// spec: { name, style, kind: 'casa'|'tienda'|'centro'|'biblioteca'|'museo'|'lab'|'escuela'|'santuario'|'abandonada'|'taller'|'posada'|'intercambio',
//         w, h, npcs: [...], signs: [...], rows (opcional, a mano), music, floors: [spec] (plantas de arriba), onEnter, enterText }
const INTERIORS = {};
function buildInteriorRows(spec, seed) {
  if (spec.rows) return spec.rows.slice();
  const r = RNG(seed), w = spec.w || 11, h = spec.h || 9, k = spec.kind || 'casa';
  const G = []; for (let y = 0; y < h; y++) { const row = []; for (let x = 0; x < w; x++) row.push(y === 0 || y === h - 1 || x === 0 || x === w - 1 ? 'Y' : y === 1 ? 'Y' : 'l'); G.push(row); }
  const dx = spec.doorX != null ? spec.doorX : Math.floor(w / 2);
  G[h - 1][dx] = 'D';
  const free = (x, y) => x > 0 && y > 1 && x < w - 1 && y < h - 1 && G[y][x] === 'l' && !(Math.abs(x - dx) <= 0 && y >= h - 3);
  const put = (x, y, c) => { if (free(x, y)) { G[y][x] = c; return true; } return false; };
  const wallDeco = (x, c) => { if (x > 0 && x < w - 1 && G[1][x] === 'Y') G[1][x] = c; };
  const pick = a => a[r.int(a.length)];
  // pared del fondo: ventanas, cuadros, estanterias, chimenea
  for (let x = 1; x < w - 1; x++) { const q = r(); if (q < 0.18) wallDeco(x, '+'); else if (q < 0.3) wallDeco(x, '7'); }
  const L = 1, R = w - 2, T = 2, B = h - 2;
  if (k === 'casa' || k === 'posada' || k === 'abandonada') {
    const bedLeft = r() < 0.5, bx = bedLeft ? L : R;
    put(bx, T, '1'); put(bx, T + 1, '2');
    if (k === 'posada') { put(bedLeft ? L + 2 : R - 2, T, '1'); put(bedLeft ? L + 2 : R - 2, T + 1, '2'); }
    const kx = bedLeft ? R : L; put(kx, T, '6'); put(kx + (bedLeft ? -1 : 1), T, spec.style === 'nieve' ? '0' : '6');
    if (w >= 11) wallDeco(Math.floor(w / 2) + (bedLeft ? 1 : -1), spec.style === 'nieve' || spec.style === 'bosque' ? '-' : 'K');
    const tx = Math.floor(w / 2) + (r() < 0.5 ? -1 : 1), ty = Math.floor(h / 2);
    put(tx, ty, 't'); put(tx - 1, ty, '5'); put(tx + 1, ty, '5');
    put(L, B, '3'); put(R, B, pick(['3', '0', 'i']));
    if (w >= 12) put(bedLeft ? R : L, T + 2, 'i');
    for (let x = dx - 1; x <= dx + 1; x++) if (G[B][x] === 'l') G[B][x] = '4';
    if (k === 'abandonada') { for (let i = 0; i < 9; i++) { const x = 1 + r.int(w - 2), y = 2 + r.int(h - 3); if (G[y][x] === 'l') G[y][x] = 'u'; } put(1 + r.int(w - 2), 2 + r.int(h - 4), 'o'); put(1 + r.int(w - 2), 2 + r.int(h - 4), 'o'); }
  } else if (k === 'tienda') {
    for (let x = L; x <= R; x++) wallDeco(x, 'K');
    for (let x = L + 1; x <= R - 1; x++) put(x, T + 2, '8');
    put(L, B, '0'); put(R, B, '0'); put(L, T, '0'); put(R, T, '3');
  } else if (k === 'centro') {
    for (let x = L + 2; x <= R - 2; x++) put(x, T + 1, '8');
    put(Math.floor(w / 2) - 1, T, 'M'); put(Math.floor(w / 2) + 1, T, 'M');
    put(L, B, '3'); put(R, B, '3'); put(L, T + 3, 'i'); put(R, T + 3, 'i');
    for (let x = dx - 1; x <= dx + 1; x++) if (G[B][x] === 'l') G[B][x] = '4';
  } else if (k === 'biblioteca') {
    for (let x = L; x <= R; x++) wallDeco(x, 'K');
    for (let y = T + 1; y <= B - 2; y += 2) for (let x = L; x <= R; x++) if (x !== dx && x !== L + 3 && x !== R - 3 && (x < dx - 1 || x > dx + 1)) put(x, y, 'K');
    put(dx - 1, T, '$'); put(dx + 1, T, '$');
  } else if (k === 'museo') {
    for (let x = L; x <= R; x++) if (x % 3 === 0) wallDeco(x, '7');
    for (let x = L + 1; x <= R - 1; x += 2) { put(x, T + 1, '!'); }
    for (let x = L + 1; x <= R - 1; x += 3) put(x, B - 1, '!');
    put(L, T, '|'); put(R, T, '|'); put(L, B, '|'); put(R, B, '|');
  } else if (k === 'lab') {
    for (let x = L; x <= R; x++) if (r() < 0.5) wallDeco(x, 'K');
    put(L, T, 'M'); put(L + 1, T, 'M'); put(R, T, 'M'); put(R - 1, T, '$');
    put(dx - 2, T + 2, 't'); put(dx + 2, T + 2, '$'); put(L, B, '3'); put(R, B, '0');
  } else if (k === 'escuela') {
    for (let x = L + 1; x <= R - 1; x++) wallDeco(x, x === dx || x === dx - 1 || x === dx + 1 ? 'j' : G[1][x]);
    put(dx, T, '$');
    for (let y = T + 2; y <= B - 1; y += 2) for (let x = L + 1; x <= R - 1; x += 2) if (x !== dx) put(x, y, '5');
    put(L, B, '3'); put(R, B, '3');
  } else if (k === 'santuario') {
    for (let x = L; x <= R; x++) wallDeco(x, x === dx ? 'E' : x % 2 ? '7' : 'Y');
    put(dx, T, 'E'); put(L + 1, T + 1, '|'); put(R - 1, T + 1, '|'); put(L + 1, B - 1, '|'); put(R - 1, B - 1, '|');
    for (let y = T + 1; y <= B; y++) if (G[y][dx] === 'l') G[y][dx] = '4';
  } else if (k === 'taller') {
    put(L, T, '0'); put(L + 1, T, '0'); put(R, T, '6'); put(R - 1, T, '$'); put(dx - 2, T + 2, 't'); put(dx + 2, T + 2, '0'); put(L, B, '0'); put(R, B, '?');
    wallDeco(dx, '-');
  } else if (k === 'intercambio') {
    for (let x = L + 1; x <= R - 1; x++) put(x, T + 1, x % 2 ? '8' : 'l');
    put(L, T, 'M'); put(R, T, 'M'); put(L, B, '3'); put(R, B, '3');
  }
  if (spec.stairs) { const [sx, sy] = spec.stairs; G[sy][sx] = '9'; }
  if (spec.extra) for (const [x, y, c] of spec.extra) G[y][x] = c;
  return G.map(rw => rw.join(''));
}
// casillas libres alcanzables desde la puerta (para colocar NPC y objetos)
function interiorFree(rows, taken) {
  const h = rows.length, w = rows[0].length, dx = rows[h - 1].indexOf('D');
  const ok = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && !SOLID.has(rows[y][x]);
  const seen = new Set([dx + ',' + (h - 2)]), q = [[dx, h - 2]], out = [];
  while (q.length) {
    const [x, y] = q.shift(); out.push([x, y]);
    for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay, kk = nx + ',' + ny; if (!seen.has(kk) && ok(nx, ny)) { seen.add(kk); q.push([nx, ny]); } }
  }
  return out.filter(([x, y]) => !(x === dx && y >= h - 3) && !taken.has(x + ',' + y));
}
// reparte NPC y objetos sin tapar pasillos: cada casilla elegida debe dejar todo lo demas alcanzable desde la entrada
function placeInterior(rows, list, idBase, seed, start) {
  const h = rows.length, w = rows[0].length, rr = RNG(seed + 3), taken = new Set();
  const walk = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && !SOLID.has(rows[y][x]) && !taken.has(x + ',' + y);
  const reach = () => { const [sx, sy] = start, seen = new Set([sx + ',' + sy]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.shift(); for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + ax, ny = y + ay, k = nx + ',' + ny; if (!seen.has(k) && walk(nx, ny)) { seen.add(k); q.push([nx, ny]); } } } return seen; };
  const total = () => { let n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (walk(x, y)) n++; return n; };
  const counterNear = (x, y) => [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => rows[y + b] && rows[y + b][x + a] === '8');
  const okSpot = (x, y, fixed) => {
    if (!walk(x, y) || rows[y][x] === '9' || (Math.abs(x - start[0]) + Math.abs(y - start[1]) <= 1)) return false;
    if (!reach().has(x + ',' + y)) { if (fixed && counterNear(x, y)) { taken.add(x + ',' + y); return true; } return false; }   // detras de un mostrador: se habla por encima
    const before = reach().size; taken.add(x + ',' + y); const good = reach().size === before - 1; if (!good) taken.delete(x + ',' + y); return good;
  };
  return list.map((n, i) => {
    const o = Object.defineProperties({}, Object.getOwnPropertyDescriptors(n));
    if (!('id' in o)) o.id = idBase + '_n' + i;
    if (o.x == null || !okSpot(o.x, o.y, true)) {
      const cand = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) cand.push([x, y]);
      for (let k = cand.length - 1; k > 0; k--) { const j = rr.int(k + 1); [cand[k], cand[j]] = [cand[j], cand[k]]; }
      const c = cand.find(([x, y]) => okSpot(x, y)) || [start[0] + 1, start[1]];
      o.x = c[0]; o.y = c[1];
    }
    if (!o.dir) o.dir = 'down';
    return o;
  });
}
// casilla libre junto a unas escaleras (para aparecer al subir o bajar)
function nearFree(rows, x, y) { for (const [ax, ay] of [[0, 1], [-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1]]) { const c = rows[y + ay] && rows[y + ay][x + ax]; if (c && !SOLID.has(c) && c !== '9' && c !== 'D') return [x + ax, y + ay]; } return [x, y + 1]; }
// conecta una puerta del exterior con un interior nuevo
function houseInterior(host, x, y, spec) {
  const id = spec.id || ('in_' + host + '_' + x + '_' + y);
  const seed = hashStr(id);
  const rows = buildInteriorRows(spec, seed);
  const h = rows.length, dx = rows[h - 1].indexOf('D');
  const npcs = placeInterior(rows, spec.npcs || [], id, seed, [dx, h - 2]);
  const map = {
    name: spec.name || 'Casa', theme: 'in_' + (spec.style || 'casa'), music: spec.music || 'interior', bg: spec.bg || 'grass', indoor: true, town: true,
    rows, doors: [{ x: dx, y: h - 1, to: host, tx: x, ty: y + 1, dir: 'down' }],
    npcs, signs: spec.signs || [], warps: [], onEnter: spec.onEnter,
  };
  MAPS[id] = map; INTERIORS[id] = { host, x, y, spec };
  // plantas superiores
  (spec.floors || []).forEach((fs, k) => {
    const fid = id + '_p' + (k + 1);
    const frows = buildInteriorRows(Object.assign({ kind: fs.kind || spec.kind, style: fs.style || spec.style }, fs), hashStr(fid));
    const sx = fs.stairs[0], sy = fs.stairs[1];
    const fr = frows.map(rw => rw.replace('D', 'Y'));
    const arrive = nearFree(fr, sx, sy), below = k === 0 ? spec.stairs : spec.floors[k - 1].up, back = nearFree(k === 0 ? rows : MAPS[id + '_p' + k].rows, below[0], below[1]);
    const fnpcs = placeInterior(fr, fs.npcs || [], fid, hashStr(fid), arrive);
    MAPS[fid] = { name: fs.name || (spec.name + ' (planta ' + (k + 1) + ')'), theme: 'in_' + (fs.style || spec.style || 'casa'), music: spec.music || 'interior', bg: 'grass', indoor: true, town: true,
      rows: fr, doors: [], npcs: fnpcs, signs: fs.signs || [],
      warps: [{ x: sx, y: sy, to: k === 0 ? id : id + '_p' + k, tx: back[0], ty: back[1], dir: 'down' }] };
    const prev = k === 0 ? map : MAPS[id + '_p' + k];
    prev.warps.push({ x: below[0], y: below[1], to: fid, tx: arrive[0], ty: arrive[1], dir: 'down' });
  });
  // puerta del exterior
  const H = MAPS[host]; H.doors = H.doors || [];
  let d = H.doors.find(o => o.x === x && o.y === y);
  if (!d) { d = { x, y }; H.doors.push(d); }
  const story = d.to ? d : null;   // puertas que ya llevan a algun sitio (historia, gimnasios): no se tocan
  if (!story || spec.force) {
    delete d.locked; delete d.shop; delete d.run;
    Object.assign(d, { to: id, tx: dx, ty: h - 2, dir: 'up' });
    if (spec.cond) { d.cond = spec.cond; Object.defineProperty(d, 'closed', { configurable: true, enumerable: true, get: () => typeof spec.closed === 'function' ? spec.closed() : (spec.closed || 'Está cerrado.') }); }
    else { delete d.cond; }
  }
  return id;
}
// --------------------------------------------------------------- ayudas para los habitantes
// texto que cambia con el progreso: lista de [condicion, lineas] (gana la ultima que se cumple)
const nMed = () => (typeof medals === 'function' ? medals().length : 0);
function dlg(...stages) { return () => { let out = stages[0][1]; for (const [c, l] of stages) if (c()) out = l; return typeof out === 'function' ? out() : out; }; }
// vecino que habla (pal = colores del generador o img = sprite propio)
function vecino(name, look, lines, extra = {}) {
  const o = { name, talk: async n => G.say(name, typeof lines === 'function' ? lines() : lines) };
  if (typeof look === 'string') o.img = look; else o.pal = look;
  return Object.defineProperties(o, Object.getOwnPropertyDescriptors(extra));
}
// eco domestico que acompana a alguien
function ecoMascota(sp, lv, lines, extra = {}) {
  const e = makeEco(sp, lv, RNG(hashStr(sp) + lv));
  return Object.defineProperties({ kind: 'eco', eco: () => e, talk: async () => { sfx('ok'); await G.say(ecoName(e).toUpperCase(), typeof lines === 'function' ? lines() : lines); } }, Object.getOwnPropertyDescriptors(extra));
}
// estanteria / objeto que se lee (para colocar en signs: { x, y, text })
const libro = (x, y, titulo, texto) => ({ x, y, text: '«' + titulo + '». ' + texto });
