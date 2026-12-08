'use strict';
// =====================================================================
//  BASE DE LA REGION AMPLIADA
//  - MB: constructor de mapas por coordenadas (bordes, casas, caminos, manchas), para que filas y puertas cuadren.
//  - Biomas nuevos para el render del mundo: costa, nieve, ciudad, ruinas, brasa, alba y umbrio
//    (arboles, hierba y casas recoloreados del arte del usuario en sprites/biomas/<tema>_*).
//  - entrenador(): entrenadores con equipo fijo (y objetos equipados en los mas avanzados).
// =====================================================================
function MB(w, h, fill = '.') {
  const g = Array.from({ length: h }, () => Array(w).fill(fill));
  const B = {
    w, h, g,
    get(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? g[y][x] : null; },
    set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; return B; },
    rect(x, y, ww, hh, c) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) B.set(x + i, y + j, c); return B; },
    fillIf(x, y, ww, hh, from, c) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) if (from.includes(B.get(x + i, y + j))) B.set(x + i, y + j, c); return B; },
    border(c = '#', t = 1) { B.rect(0, 0, w, t, c); B.rect(0, h - t, w, t, c); B.rect(0, 0, t, h, c); B.rect(w - t, 0, t, h, c); return B; },
    hline(x1, x2, y, c = '=') { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) B.set(x, y, c); return B; },
    vline(x, y1, y2, c = '=') { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) B.set(x, y, c); return B; },
    // casa: tejado (roof) de 'rows' filas y fila de pared con ventanas y puerta; devuelve [xPuerta, yPuerta]
    house(x, y, ww, opt = {}) {
      const rows = opt.rows || 2, roof = opt.roof || 'R', dx = opt.door != null ? opt.door : Math.floor(ww / 2);
      B.rect(x, y, ww, rows, roof);
      for (let i = 0; i < ww; i++) B.set(x + i, y + rows, i === dx ? 'D' : (i === 0 || i === ww - 1) ? 'H' : (i % 2 ? 'w' : 'H'));
      return [x + dx, y + rows];
    },
    blob(cx, cy, rx, ry, c, only) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.3) + (y * y) / (ry * ry + 0.3) <= 1 && (!only || only.includes(B.get(cx + x, cy + y)))) B.set(cx + x, cy + y, c); return B; },
    scatter(x, y, ww, hh, c, dens, seed, only = '.') { const r = RNG(seed); for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) if (r() < dens && only.includes(B.get(x + i, y + j))) B.set(x + i, y + j, c); return B; },
    rows() { return g.map(r => r.join('')); },
  };
  return B;
}
// paletas rapidas para gente dibujada con el generador
const PJ = (hair, shirt, pants, skin = '#f2c29b') => ({ hair, shirt, pants, skin });
// equipo con objetos: [especie, nivel, opciones] (opciones: numero = etapa, texto = objeto, {stage, item})
function equipo(list) {
  return list.map(([sp, lv, o]) => {
    const op = typeof o === 'number' ? { stage: o } : typeof o === 'string' ? { item: o } : (o || {});
    const e = makeEco(sp, lv, RNG(hashStr(sp) + lv), op.stage ? { stage: op.stage } : {});
    if (op.item) e.item = op.item;
    return e;
  });
}
// entrenador con equipo fijo (look = paleta o id de sprite)
function entrenador(id, x, y, dir, look, title, list, money, intro, defeat, after, sight = 4, extra = {}) {
  const o = { id, x, y, dir, name: title.toUpperCase(), trainer: { flag: 'tr_' + id, name: title, sight, money, intro, defeat, after, team: () => equipo(typeof list === 'function' ? list() : list) } };
  if (typeof look === 'string') o.img = look; else o.pal = look;
  return Object.defineProperties(o, Object.getOwnPropertyDescriptors(extra));
}
const objeto = (id, x, y, item, n = 1, hidden = false) => ({ id: 'it_' + id, x, y, kind: 'item', item, n, flag: 'it_' + id, hidden });
const cristal = (id, x, y) => ({ id: 'cr_' + id, x, y, kind: 'crystal' });
// salidas: lista de casillas de borde que llevan a otro mapa
const salida = (pts, to, tx, ty, dir, cond) => pts.map(([x, y], i) => ({ x, y, to, tx: Array.isArray(tx) ? tx[i] : tx, ty: Array.isArray(ty) ? ty[i] : ty, dir, cond }));
// ---------------------------------------------------------------- biomas nuevos
Object.assign(THEMES, {
  costa: { g0: '#8aa860', g1: '#9cba6c', g2: '#b8d088', t0: '#5a8a40', t1: '#6a9a48', t2: '#8ab860', tr0: '#3a8a5a', tr1: '#4aa070', tr2: '#7ac090', p0: '#2f6a4a', p1: '#3a8a5a', p2: '#5aa878',
    d0: '#d0b880', d1: '#e2cc98', d2: '#f2e2b8', w0: '#1f7aa8', w1: '#2fa0c8', w2: '#9fe0f0', r0: '#8a8070', r1: '#a89e8a', r2: '#c8bea8', c0: '#6a6050', c1: '#7a7060', c2: '#8e8472', roof: '#2ec4b6', wall: '#f0e8d8', door: '#4d6fb0' },
  nieve: { g0: '#d0dce8', g1: '#e2eaf4', g2: '#f4f8fe', t0: '#9cb0c2', t1: '#b0c4d4', t2: '#cad8e6', tr0: '#b8c8da', tr1: '#d0dcea', tr2: '#eef4fa', p0: '#5a7a8a', p1: '#6a8a9a', p2: '#8aaaba',
    d0: '#9aa4b2', d1: '#b0b8c6', d2: '#c8d0dc', w0: '#3a6a9a', w1: '#5a8abc', w2: '#bfe0f6', r0: '#7a8494', r1: '#98a2b2', r2: '#c0c8d4', c0: '#5a6474', c1: '#6a7484', c2: '#7a8494', roof: '#3a5bd9', wall: '#e8e4dc', door: '#5a3a22', crystal: '#bfeaff' },
  ciudad: { g0: '#4a8a4a', g1: '#5a9a52', g2: '#7ab868', t0: '#2f6a35', t1: '#3e8443', t2: '#5ca85a', tr0: '#2d6a3a', tr1: '#3f8a48', tr2: '#6cb463', p0: '#2a5b3a', p1: '#3a7a48', p2: '#5a9860',
    d0: '#86898f', d1: '#9ca0a8', d2: '#b6bac2', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff', r0: '#7a7684', r1: '#9a96a6', r2: '#c4c0ce', c0: '#5a5266', c1: '#6a6276', c2: '#857c92', roof: '#5a6a84', wall: '#e0d8cc', door: '#3a2a22' },
  ruinas: { g0: '#9a9458', g1: '#aaa466', g2: '#c4be82', t0: '#7a7438', t1: '#8a8444', t2: '#a8a25a', tr0: '#5a6a3a', tr1: '#7a8a48', tr2: '#9aaa62', p0: '#4a5a32', p1: '#5a6a3a', p2: '#7a8a52',
    d0: '#b09060', d1: '#c6a676', d2: '#dcc092', w0: '#2a74a4', w1: '#3f96c8', w2: '#9fd8f0', r0: '#8a7a5a', r1: '#a8966e', r2: '#c8b48a', c0: '#6a5a42', c1: '#7a6a50', c2: '#8e7c60', roof: '#a0703a', wall: '#d8c098', door: '#5a3a22', crystal: '#ffd166',
    stone: { floor: ['#c4ae86', '#d8c49c', '#9a8662', '#ccb892'], wall: ['#9a8a6a', '#6e624a', '#b8a888', '#ffd166'] } },
  brasa: { g0: '#463a36', g1: '#56483f', g2: '#6a5a50', t0: '#6a3a2a', t1: '#7a4430', t2: '#9a5a3a', tr0: '#5a3a2a', tr1: '#7a4a32', tr2: '#9a6a4a', p0: '#3a2a22', p1: '#4a3a2a', p2: '#6a4a3a',
    d0: '#6e625e', d1: '#82766e', d2: '#968a80', w0: '#5a2a1a', w1: '#7a3a22', w2: '#c2541f', r0: '#3a3030', r1: '#5a4a46', r2: '#7a6a62', c0: '#3a2e2c', c1: '#4a3c38', c2: '#5a4a46', roof: '#3a2a2a', wall: '#8a726c', door: '#2a1a14', crystal: '#ff8c42' },
  alba: { g0: '#cdbd62', g1: '#ddce7c', g2: '#f0e6a6', t0: '#b09838', t1: '#c2aa48', t2: '#dcc464', tr0: '#d8b040', tr1: '#e8c050', tr2: '#fff0a0', p0: '#a08a30', p1: '#b8a040', p2: '#d8c060',
    d0: '#e6dcbc', d1: '#f2eada', d2: '#fffaf0', w0: '#4a9ad8', w1: '#6ab8f0', w2: '#c8ecff', r0: '#b8ac8a', r1: '#d0c4a2', r2: '#ece2c4', c0: '#9a906e', c1: '#b0a684', c2: '#c8be9a', roof: '#f4f1de', wall: '#fff4d6', door: '#c9a24a', crystal: '#ffd166' },
  umbrio: { g0: '#2a2640', g1: '#363050', g2: '#463e62', t0: '#3a2e5a', t1: '#4a3a6e', t2: '#5e4a86', tr0: '#5a3a9a', tr1: '#7a4ec0', tr2: '#a07ae0', p0: '#2a2244', p1: '#3a2e5a', p2: '#4a3e72',
    d0: '#46405a', d1: '#56506a', d2: '#6a6480', w0: '#1a2a4a', w1: '#2a3e6a', w2: '#5a7ab0', r0: '#3a3448', r1: '#544c66', r2: '#6e6684', c0: '#2a2438', c1: '#3a3448', c2: '#4a4458', roof: '#4a3e62', wall: '#6a5e7e', door: '#2a1e3a', crystal: '#a874ff' },
});
// (Biomas.init ya se ejecuto al cargar biomas.js: las imagenes de los temas nuevos se cargan aqui)
['costa', 'nieve', 'ciudad', 'ruinas', 'brasa', 'alba', 'umbrio'].forEach(t => {
  if (THEME_SPRITES.includes(t)) return;
  THEME_SPRITES.push(t);
  for (const k of THEME_OBJS) { const id = t + '_' + k, im = new Image(); im.onload = () => { Biomas.img[id] = im; Biomas._n = (Biomas._n || 0) + 1; }; im.src = 'sprites/biomas/' + id + '.png'; }
});
Object.assign(MUNDO_TEMAS, {
  costa: { style: 'pradera', amb: [255, 252, 244], parts: [['mota', 0.06, [255, 255, 255]], ['hoja', 0.03, [120, 180, 120]]], flowers: [[252, 252, 244], [255, 236, 120], [190, 220, 255]], flowerRate: 0.06 },
  nieve: { style: 'grava', amb: [236, 242, 255], parts: [['arena', 0.45, [250, 252, 255]]], flowerRate: 0, vignette: 0.32 },
  ciudad: { style: 'pradera', amb: [255, 250, 244], parts: [['hoja', 0.03, [96, 170, 80]]], flowers: [[255, 150, 180], [255, 236, 120], [252, 252, 244]], windowLight: 0.4 },
  ruinas: { style: 'grava', ground: 'g', amb: [255, 244, 222], parts: [['arena', 0.18, [236, 214, 160]]], edge: 'C' },
  brasa: { style: 'basalto', amb: [255, 214, 196], fx: { heat: [255, 80, 20] }, parts: [['ceniza', 0.35, [120, 108, 106]]], vignette: 0.5, edge: 'C' },
  alba: { style: 'pradera', amb: [255, 248, 224], fx: { rays: [255, 240, 180] }, parts: [['mota', 0.32, [255, 240, 170]], ['hoja', 0.03, [240, 190, 60]]], flowers: [[255, 252, 240], [255, 226, 120]] },
  umbrio: { style: 'musgo', amb: [150, 140, 200], fx: { fog: [120, 96, 190] }, parts: [['luciernaga', 0.25, [[200, 150, 255], [120, 236, 255]]]], flowerRate: 0.02, vignette: 0.6, windowLight: 0.9 },
});
