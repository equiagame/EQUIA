'use strict';
// =====================================================================
//  Render 2D avanzado de mapas por biomas (Las Cuatro Tierras)
//  - Suelo procedural pixel a pixel (pradera, musgo, arena, basalto) con bordes organicos
//  - Caminos de piedra con juntas, orillas, agua y lava animadas
//  - Objetos de los PNG del usuario (sprites/biomas) ordenados en profundidad, con sombras y viento
//  - Luz ambiental por bioma, focos de luz, niebla, rayos de sol y particulas
// =====================================================================
const BIOMA_INFO = {
  L: { id: 'luz', name: 'Prado del Alba', music: 'luz', bg: 'luz', amb: [255, 247, 228] },
  S: { id: 'sombra', name: 'Bosque Umbrío', music: 'sombra', bg: 'sombra', amb: [150, 132, 205] },
  A: { id: 'arena', name: 'Dunas del Cauce Seco', music: 'desierto', bg: 'desierto', amb: [255, 238, 210] },
  F: { id: 'fuego', name: 'Campos de Brasa', music: 'volcan', bg: 'volcan', amb: [212, 176, 170] },
  C: { id: 'cruce', name: 'Cruce de las Cuatro Tierras', music: 'cruce', bg: 'grass', amb: [250, 246, 240] },
};
const BIO_KEYS = ['L', 'S', 'A', 'F', 'C'];
// paletas (oscuro -> claro)
const BPAL = {
  L: { g: [[146, 124, 50], [172, 148, 60], [196, 172, 76], [218, 194, 98], [234, 214, 126], [246, 232, 166]],
    patch: [[118, 120, 44], [140, 140, 52], [160, 158, 62]],
    path: [[228, 220, 200], [238, 232, 216], [214, 204, 182], [246, 242, 230]], gap: [172, 156, 126], bank: [112, 96, 40],
    water: [[124, 214, 222], [74, 172, 204], [44, 124, 172], [26, 92, 140]], foam: [250, 246, 210] },
  S: { g: [[24, 19, 40], [32, 25, 53], [41, 32, 66], [51, 41, 80], [63, 51, 96], [78, 64, 114]],
    patch: [[38, 30, 72], [48, 38, 88], [60, 46, 104]],
    path: [[74, 70, 98], [86, 82, 112], [64, 60, 86], [98, 94, 124]], gap: [34, 30, 52], bank: [16, 12, 30],
    water: [[76, 86, 160], [48, 52, 118], [30, 30, 78], [18, 18, 52]], foam: [150, 220, 255] },
  A: { g: [[194, 152, 94], [208, 168, 110], [220, 184, 126], [231, 199, 143], [240, 213, 163], [248, 228, 188]],
    patch: [[160, 156, 78], [178, 172, 90], [196, 186, 104]],
    path: [[216, 178, 122], [206, 166, 110], [228, 192, 138], [198, 158, 102]], gap: [158, 118, 72], bank: [170, 130, 80],
    water: [[96, 222, 212], [54, 182, 202], [32, 134, 172], [20, 98, 140]], foam: [236, 255, 250] },
  F: { g: [[30, 22, 22], [40, 29, 28], [51, 37, 34], [63, 46, 40], [77, 56, 48], [92, 67, 56]],
    patch: [[66, 30, 22], [82, 36, 24], [98, 44, 28]],
    path: [[94, 86, 84], [106, 98, 94], [84, 76, 74], [118, 110, 104]], gap: [38, 30, 28], bank: [24, 16, 14] },
  C: { g: [[150, 146, 164], [168, 164, 182], [184, 180, 196], [198, 194, 210]],
    path: [[176, 172, 190], [190, 186, 204], [162, 158, 178], [204, 200, 216]], gap: [106, 102, 124] },
};
// cristales de colores en el borde de la fuente del cruce (x, y dentro del sprite, color): Luz, Sombra, Arena, Fuego
const MON_GEMS = [[8, 62, [255, 214, 90]], [80, 62, [190, 120, 255]], [20, 80, [240, 180, 100]], [68, 80, [255, 90, 50]]];
const BRASA_COLS = [[255, 226, 130], [255, 170, 70], [255, 110, 36], [230, 60, 20]];
const LAVA_PAL = [[110, 18, 10], [168, 36, 12], [222, 74, 18], [252, 128, 36], [255, 190, 80], [255, 236, 160]];

// ------------------------------------------------------------------ ruido
function bHash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function bNoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = bHash(xi, yi, s), b = bHash(xi + 1, yi, s), c = bHash(xi, yi + 1, s), d = bHash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function bFbm(x, y, s, oct) { let t = 0, amp = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { t += bNoise(x * f, y * f, s + i * 31) * amp; n += amp; amp *= 0.5; f *= 2.03; } return t / n; }
// campo de ruido a baja resolucion (cada STEP px) con lectura bilineal
function bField(pw, ph, step, scale, seed, oct) {
  const fw = Math.ceil(pw / step) + 2, fh = Math.ceil(ph / step) + 2, a = new Float32Array(fw * fh);
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) a[y * fw + x] = bFbm(x * step * scale, y * step * scale, seed, oct);
  return { a, fw, step, get(px, py) {
    const fx = px / step, fy = py / step, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, i = y0 * fw + x0;
    const A = a[i], B = a[i + 1], C = a[i + fw], D = a[i + fw + 1];
    return (A + (B - A) * tx) * (1 - ty) + (C + (D - C) * tx) * ty;
  } };
}
// distancia (chaflan 3-4) a las celdas marcadas; devuelve px aproximados
function bDist(mask, w, h, maxd) {
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = mask[i] ? 0 : INF;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let v = d[i]; if (v === 0) continue;
    if (x > 0) v = Math.min(v, d[i - 1] + 1); if (y > 0) { v = Math.min(v, d[i - w] + 1); if (x > 0) v = Math.min(v, d[i - w - 1] + 1.414); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1.414); }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; let v = d[i]; if (v === 0) continue;
    if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1.414); if (x > 0) v = Math.min(v, d[i + w - 1] + 1.414); }
    d[i] = Math.min(v, maxd);
  }
  return d;
}
const bMix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const bShade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const hexRgb = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

// ------------------------------------------------------------------ recursos
const BIOMA_SPRITES = ['arbol', 'arbol_s', 'casa', 'elemento', 'elemento_s', 'hierba'];
// el resto del mundo: arboles, hierba y casas del usuario con los colores de cada tema (sprites/biomas/<tema>_<obj>.png)
const THEME_SPRITES = ['verde', 'bosque', 'lago', 'ceniza', 'noche', 'pico'];
const THEME_OBJS = ['arbol', 'arbol_s', 'arbol_xs', 'arbol2', 'arbol2_s', 'arbol2_xs', 'hierba', 'casa', 'casa_l', 'casa_xs'];
// como se ve cada tema con el render nuevo (suelo, luz ambiental, efectos y particulas)
const MUNDO_TEMAS = {
  verde: { style: 'pradera', amb: [255, 255, 255], parts: [['hoja', 0.05, [96, 170, 80]], ['mota', 0.05, [255, 252, 220]]], flowers: [[252, 252, 244], [255, 150, 180], [255, 236, 120], [160, 190, 255]] },
  bosque: { style: 'pradera', amb: [222, 238, 220], fx: { rays: [220, 255, 180] }, parts: [['luciernaga', 0.1, [[210, 255, 150], [255, 240, 160]]], ['hoja', 0.06, [70, 140, 70]]], flowerRate: 0.04, vignette: 0.45 },
  lago: { style: 'pradera', amb: [244, 252, 255], parts: [['hoja', 0.04, [90, 170, 120]]], flowers: [[252, 252, 244], [190, 220, 255], [255, 236, 120]] },
  ceniza: { style: 'pradera', amb: [255, 246, 232], parts: [['hoja', 0.05, [210, 150, 60]]], flowers: [[252, 240, 220], [255, 200, 120], [255, 150, 150]] },
  noche: { style: 'pradera', amb: [128, 140, 196], parts: [['luciernaga', 0.12, [255, 226, 140]]], flowerRate: 0.05, windowLight: 0.9, vignette: 0.55, shadow: 0.2 },
  pico: { style: 'grava', ground: 'd', amb: [238, 242, 252], parts: [['arena', 0.35, [236, 240, 250]]], edge: 'C' },
  dique: { style: 'cueva', ground: 'c', amb: [156, 168, 196], parts: [['mota', 0.08, [200, 220, 235]]], vignette: 0.55, edge: 'C' },
  faro: { style: 'grava', ground: 'd', amb: [255, 248, 238], parts: [['arena', 0.12, [245, 240, 232]]] },
};
const HOUSE_DOOR_PX = { luz: 45.5, sombra: 48, arena: 57.5, fuego: 45 };
const HOUSE_DOOR_COL = { luz: 2, sombra: 2, arena: 3, fuego: 2 };
// luces de las casas (px dentro del sprite): ventanas y chimeneas
const HOUSE_FX = {
  luz: { win: [[16, 58], [74, 58], [45, 26]], col: [255, 214, 130], smoke: [[75, 2]] },
  sombra: { win: [[19, 58], [71, 58], [45, 31]], col: [226, 150, 255], smoke: [[78, 2], [21, 4]] },
  arena: { win: [[33, 52], [56, 26], [68, 50]], col: [255, 196, 110], smoke: [] },
  fuego: { win: [[27, 53], [63, 53], [45, 30]], col: [255, 150, 60], smoke: [[17, 2], [77, 2]] },
};
const Biomas = {
  img: {}, flip: {}, sil: {}, glow: {}, cache: {}, cur: null, parts: [], rustle: {}, lastBio: null,
  init() {
    const load = id => { const im = new Image(); im.onload = () => { this.img[id] = im; this._n = (this._n || 0) + 1; }; im.src = 'sprites/biomas/' + id + '.png'; };
    for (const b of ['luz', 'sombra', 'arena', 'fuego']) for (const k of BIOMA_SPRITES) load(b + '_' + k);
    for (const t of THEME_SPRITES) for (const k of THEME_OBJS) load(t + '_' + k);
  },
  ready() { return (this._n || 0) >= 24 + THEME_SPRITES.length * THEME_OBJS.length; },
  // prepara el mapa actual cuando las imagenes ya estan cargadas (false = aun no)
  ensure(Wd) {
    if (this.cur && this.curId === Wd.mapId) return true;
    if (!this.ready()) return false;
    this.prepare(Wd.mapId, Wd.map); this.curId = Wd.mapId; this.parts = [];
    this.lastBio = this.bioAt(Wd.player.x, Wd.player.y);
    return true;
  },
  flipped(id) {
    if (this.flip[id]) return this.flip[id];
    const im = this.img[id], [c, x] = makeCanvas(im.width, im.height);
    x.translate(im.width, 0); x.scale(-1, 1); x.drawImage(im, 0, 0);
    return (this.flip[id] = c);
  },
  silhouette(src) {
    const [c, x] = makeCanvas(src.width, src.height);
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, src.width, src.height);
    return c;
  },
  glowSprite(col, r) {
    const key = col.join(',') + '|' + r; if (this.glow[key]) return this.glow[key];
    const [c, x] = makeCanvas(r * 2, r * 2), g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(' + col.join(',') + ',1)'); g.addColorStop(0.35, 'rgba(' + col.join(',') + ',0.45)'); g.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2);
    return (this.glow[key] = c);
  },
  // ------------------------------------------------------------------ construccion (una vez por mapa)
  // D (descriptor): { w, h, rows, bio (filas con la clave del material de cada casilla), mats {clave: material}, props, monument?, overlay (Set), zones }
  prepare(mapId, map) {
    const D = map.biomeData ? this.tierrasDesc(map) : this.genericDesc(map);
    const ck = mapId + '|' + D.sig;
    if (this.cache[ck]) { this.cur = this.cache[ck]; return; }
    const t0 = performance.now();
    const w = D.w, h = D.h, PW = w * TS, PH = h * TS;
    const rows = D.rows, bio = D.bio, MK = Object.keys(D.mats), MATS = MK.map(k => D.mats[k]), MI = {};
    MK.forEach((k, i) => MI[k] = i);
    const tileAt = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? (D.edge || '#') : rows[y][x];
    const bioAt = (x, y) => bio[clamp(y, 0, h - 1)][clamp(x, 0, w - 1)];
    // campos de ruido
    const N1 = bField(PW, PH, 4, 1 / 52, 11, 4), N2 = bField(PW, PH, 2, 1 / 14, 23, 3);
    const JX = bField(PW, PH, 4, 1 / 40, 37, 3), JY = bField(PW, PH, 4, 1 / 40, 41, 3);
    const FX = bField(PW, PH, 2, 1 / 11, 53, 2), FY = bField(PW, PH, 2, 1 / 11, 59, 2);
    const plaza = D.monument ? { cx: D.monument[0] * TS + 40, cy: D.monument[1] * TS + 8 } : null;
    // campos suaves por casilla (0/1) leidos con interpolacion bilineal: bordes redondeados, sin escalones
    const tf = fn => { const a = new Float32Array((w + 2) * (h + 2)); for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) a[(y + 1) * (w + 2) + x + 1] = fn(tileAt(x, y)) ? 1 : 0; return a; };
    const sampleT = (a, px, py) => {
      const fx = px / TS - 0.5 + 1, fy = py / TS - 0.5 + 1, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, W2 = w + 2;
      if (x0 < 0 || y0 < 0 || x0 >= W2 - 1 || y0 >= h + 1) return 0;
      const i = y0 * W2 + x0, A = a[i], B = a[i + 1], C = a[i + W2], E = a[i + W2 + 1];
      return (A + (B - A) * tx) * (1 - ty) + (C + (E - C) * tx) * ty;
    };
    const CL = D.cls;
    const TP = tf(t => CL.path.includes(t)), TW = tf(t => CL.water.includes(t)), TL = tf(t => t === 'L'), TG = tf(t => t === ','), TC = tf(t => CL.cliff.includes(t));
    const isTree = t => t === '#' || t === 'T';
    // ---- pase 1: material y clase de cada pixel
    // cls: 0 suelo 1 camino 2 agua 3 lava 4 hierba 5 puente de lava 6 roca (acantilado) 7 plaza
    const N = PW * PH, bmap = new Uint8Array(N), cls = new Uint8Array(N), under = new Uint8Array(N);
    const singleMat = MK.length === 1;
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
      const i = py * PW + px;
      const pr = plaza ? Math.hypot(px - plaza.cx, (py - plaza.cy) * 1.15) : 1e9;
      let b;
      if (pr < 4.55 * TS) b = MI.C;
      else if (singleMat) b = 0;
      else {
        const jx = (JX.get(px, py) - 0.5) * 26 + (bHash(px, py, 3) - 0.5) * 3, jy = (JY.get(px, py) - 0.5) * 26 + (bHash(px, py, 5) - 0.5) * 3;
        b = MI[bioAt(Math.floor((px + jx) / TS), Math.floor((py + jy) / TS))];
        if (plaza && b === MI.C) b = MI[py < plaza.cy ? (px < plaza.cx ? 'L' : 'S') : (px < plaza.cx ? 'A' : 'F')];   // fuera del circulo: el cuadrante que toque
      }
      bmap[i] = b;
      const fx = (FX.get(px, py) - 0.5) * 9, fy = (FY.get(px, py) - 0.5) * 9, sx = px + fx, sy = py + fy;
      const t0c = tileAt(Math.floor(px / TS), Math.floor(py / TS));
      let k = 0;
      if (pr < 4.55 * TS) k = 7;
      else if (t0c === 'b' && D.lavaBridges) k = 5;
      else if (sampleT(TC, sx, sy) > 0.5) k = 6;
      else if (sampleT(TW, sx, sy) > 0.5) k = 2;
      else if (sampleT(TL, sx, sy) > 0.5) k = 3;
      else if (sampleT(TP, sx, sy) > 0.47) k = 1;
      else if (sampleT(TG, sx, sy) > 0.42) k = 4;
      cls[i] = k;
      if (isTree(t0c)) under[i] = 1;
    }
    // ---- distancias (orillas, brillo de la lava, profundidad, bordes de roca)
    const isW = new Uint8Array(N), isL = new Uint8Array(N), notW = new Uint8Array(N), notL = new Uint8Array(N), isP = new Uint8Array(N), isC = new Uint8Array(N);
    for (let i = 0; i < N; i++) { isW[i] = cls[i] === 2; notW[i] = !isW[i]; isL[i] = cls[i] === 3; notL[i] = !isL[i]; isP[i] = cls[i] === 1 || cls[i] === 5 || cls[i] === 7; isC[i] = cls[i] === 6; }
    const dW = bDist(isW, PW, PH, 8), dL = bDist(isL, PW, PH, 40), inW = bDist(notW, PW, PH, 24), inL = bDist(notL, PW, PH, 12), dP = bDist(isP, PW, PH, 4), dC = bDist(isC, PW, PH, 6);
    // altura de la pared de roca: pixeles de roca que quedan por debajo (para dibujar la cara del acantilado)
    const below = new Uint8Array(N);
    for (let px = 0; px < PW; px++) for (let py = PH - 1; py >= 0; py--) { const i = py * PW + px; below[i] = isC[i] ? (py < PH - 1 ? Math.min(255, below[i + PW] + 1) : 255) : 0; }
    // ---- pase 2: color
    const [gc, gx] = makeCanvas(PW, PH), id = gx.createImageData(PW, PH), out = id.data;
    const pick = (pal, v) => pal[clamp(Math.floor(v), 0, pal.length - 1)];
    const worley = (px, py, cs, seed) => {
      const cx = Math.floor(px / cs), cy = Math.floor(py / cs); let d1 = 1e9, d2 = 1e9, idc = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const X = cx + ox, Y = cy + oy, sx = (X + 0.15 + bHash(X, Y, seed) * 0.7) * cs, sy = (Y + 0.15 + bHash(X, Y, seed + 1) * 0.7) * cs;
        const d = (px - sx) * (px - sx) + (py - sy) * (py - sy);
        if (d < d1) { d2 = d1; d1 = d; idc = bHash(X, Y, seed + 2); } else if (d < d2) d2 = d;
      }
      return [Math.sqrt(d2) - Math.sqrt(d1), idc];
    };
    const ground = (P, px, py, n1, n2, r) => {
      const g = P.g, st = P.style;
      if (st === 'pradera') {
        let v = n1 * 4.4 + (n2 - 0.5) * 2.2 + (r - 0.5) * 0.9;
        if (bHash(px, py >> 1, 7) < 0.07) v -= 1.2;
        if (bHash(px, (py + 1) >> 1, 7) < 0.07) v += 0.8;
        return pick(g, v + 0.6);
      }
      if (st === 'musgo') {
        let col = pick(g, n1 * 4.2 + (n2 - 0.5) * 2 + (r - 0.5) * 0.8 + 0.4);
        if (N2.get(px * 0.5 + 300, py * 0.5) > 0.64) col = bMix(col, [40, 70, 92], 0.55);
        if (r < 0.0035) col = r < 0.0017 ? [190, 150, 255] : [130, 236, 255];
        return col;
      }
      if (st === 'arena') {
        const rip = Math.sin((px * 0.55 + py * 0.95) / 2.6 + n1 * 14 + n2 * 3);
        let v = n1 * 3.6 + 1.2 + (r - 0.5) * 0.7;
        if (rip > 0.8) v -= 1.1; else if (rip < -0.85) v += 0.9;
        return r < 0.008 ? bShade(g[1], 0.72) : pick(g, v);
      }
      if (st === 'basalto') {
        let col = pick(g, n1 * 4 + (n2 - 0.5) * 2.4 + (r - 0.5) * 1.1 + 0.3);
        const rid = 1 - Math.abs(2 * N2.get(px * 1.3 + 500, py * 1.3) - 1), zone = N1.get(px * 0.8 + 900, py * 0.8);
        if (zone > 0.55 && rid > 0.96) col = rid > 0.988 ? [255, 206, 110] : [236, 104, 34];
        else if (zone > 0.5 && rid > 0.92) col = [92, 38, 24];
        if (r < 0.012) col = [104, 92, 90];
        return col;
      }
      if (st === 'grava' || st === 'cueva') {
        let v = n1 * 3.6 + (n2 - 0.5) * 2.6 + (r - 0.5) * 1.2 + 0.8;
        let col = pick(g, v);
        const [dd] = worley(px, py, st === 'cueva' ? 11 : 6, 300);
        if (dd < 0.9 && bHash(px >> 2, py >> 2, 8) < 0.5) col = bShade(col, 0.82);   // grietas y piedrecitas
        if (r < 0.01) col = bShade(g[4], 1.08);
        return col;
      }
      return pick(g, n1 * 3 + 0.5);
    };
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
      const i = py * PW + px, b = bmap[i], P = MATS[b], k = cls[i];
      const n1 = N1.get(px, py), n2 = N2.get(px, py), r = bHash(px, py, 9);
      let col;
      if (k === 7) {
        // plaza del cruce: anillos de losas con incrustaciones de color hacia cada tierra
        const PC = D.mats.C, ang = Math.atan2((py - plaza.cy) * 1.15, px - plaza.cx), pr = Math.hypot(px - plaza.cx, (py - plaza.cy) * 1.15);
        const ring = Math.floor(pr / 9), segs = 6 + ring * 4, seg = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * segs + ring * 0.5);
        const edge = (pr % 9) < 1 || (((ang + Math.PI) / (Math.PI * 2)) * segs + ring * 0.5) % 1 < 0.06 * (1 + 4 / (pr + 1));
        col = edge ? PC.gap : pick(PC.path, bHash(ring, seg, 77) * 4);
        if (pr > 4.55 * TS - 3) col = bShade(PC.gap, 0.9);
        const q = Math.abs((((ang % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) - Math.PI / 4);
        if (q < 0.05 && pr > 30 && pr < 4.55 * TS - 6) col = [[240, 200, 90], [160, 110, 230], [230, 90, 50], [222, 170, 100]][ang < -Math.PI / 2 ? 0 : ang < 0 ? 1 : ang < Math.PI / 2 ? 2 : 3];
        if (!edge && r < 0.04) col = bShade(col, 1.06);
      } else if (k === 1 || k === 5) {
        const [dd, ic] = worley(px, py, P.cell || 8, 100 + b);
        col = dd < 1.1 ? P.gap : pick(P.path, ic * 4);
        if (dd >= 1.1 && dd < 2) col = bMix(col, P.gap, 0.25);
        if (P.style === 'arena' && n2 > 0.62) col = bMix(col, P.g[4], 0.6);
        if (P.style === 'musgo' && dd < 2 && bHash(px >> 1, py >> 1, 4) < 0.25) col = [44, 56, 74];
        if (P.style === 'basalto' && r < 0.01) col = [255, 140, 50];
        if (P.style === 'pradera' && dd < 2 && bHash(px >> 1, py >> 1, 4) < 0.12) col = P.patch ? P.patch[1] : col;   // hierbajos entre las piedras
        if (k === 1) {
          const nb = j => cls[j] === 1 || cls[j] === 5 || cls[j] === 7;
          const up = py > 0 && !nb(i - PW), dn = py < PH - 1 && !nb(i + PW), lf = px > 0 && !nb(i - 1), rt = px < PW - 1 && !nb(i + 1);
          if (up) col = bShade(col, 0.62); else if (py > 1 && !nb(i - 2 * PW)) col = bShade(col, 0.82);
          if (lf || rt) col = bShade(col, 0.8);
          if (dn) col = bMix(col, [255, 255, 255], 0.12);
        }
      } else if (k === 2) {
        const dp = inW[i], W4 = P.water;
        col = dp < 2 ? W4[0] : dp < 6 ? W4[1] : dp < 12 ? W4[2] : W4[3];
        if (dp >= 2 && dp < 6 && n2 < 0.35) col = W4[2];
      } else if (k === 3) {
        col = [80, 20, 10];
      } else if (k === 6) {
        // acantilado: estratos de roca, borde de arriba con luz y cara frontal en sombra
        // bloques de roca (celdas) con grietas entre ellos y luz desde arriba a la izquierda
        const R4 = P.rock, [dd, ic] = worley(px, py * 1.3, 13, 500), [dd2] = worley(px + 1.5, py * 1.3 + 2, 13, 500);
        col = pick(R4, ic * 2.4 + n1 * 1.2 + (r - 0.5) * 0.5 + 0.5);
        if (dd2 > dd + 0.6) col = bMix(col, [255, 255, 255], 0.16); else if (dd2 < dd - 0.6) col = bShade(col, 0.84);   // relieve de cada bloque
        if (dd < 1.3) col = bShade(col, 0.55);                                                                         // grieta entre bloques
        else if (dd < 2.2) col = bShade(col, 0.82);
        const fb = below[i];
        if (fb < 12) { col = bShade(col, 0.6 + fb * 0.025); if (bHash(px >> 1, py >> 3, 17) < 0.25) col = bShade(col, 0.82); }   // cara del acantilado
        const topEdge = py > 0 && !isC[i - PW], top2 = py > 1 && !isC[i - 2 * PW];
        if (topEdge) col = bMix(col, [255, 255, 255], 0.35); else if (top2) col = bMix(col, [255, 255, 255], 0.15);
        if ((px > 0 && !isC[i - 1]) || (px < PW - 1 && !isC[i + 1])) col = bShade(col, 0.7);
        if (fb === 1) col = bShade(col, 0.45);
      } else {
        col = ground(P, px, py, n1, n2, r);
        if (k === 4 && P.patch) col = bMix(col, pick(P.patch, n2 * 3 + (r - 0.5)), 0.7);
        if (dP[i] > 0 && dP[i] < 1.5 && k !== 4) col = bShade(col, 0.9);
        if (under[i]) col = bShade(col, 0.8);                                   // suelo del bosque, a la sombra
        if (dC[i] > 0 && dC[i] < 5 && py > 4 && isC[i - 4 * PW]) col = bShade(col, 0.72 + dC[i] * 0.05);   // sombra al pie de la roca
      }
      if (k !== 2 && k !== 6 && k !== 7 && dW[i] < 3.2) { const bank = P.bank || [120, 100, 60]; col = dW[i] < 1.6 ? bank : bMix(col, bank, 0.5); }
      if (k !== 3) {
        const d = dL[i];
        if (d < 2.5) col = bHash(px, py, 13) < 0.2 ? [255, 120, 40] : [28, 16, 14];
        else if (d < 26) { const f = Math.pow(1 - d / 26, 2); col = bMix(col, [255, 108, 38], 0.3 * f); }
      }
      out[i * 4] = col[0]; out[i * 4 + 1] = col[1]; out[i * 4 + 2] = col[2]; out[i * 4 + 3] = 255;
    }
    // detalles sueltos: flores, setas brillantes, piedras, ascuas
    const dot = (x, y, c) => { if (x < 0 || y < 0 || x >= PW || y >= PH) return; const j = (y * PW + x) * 4; out[j] = c[0]; out[j + 1] = c[1]; out[j + 2] = c[2]; };
    for (let cy = 0; cy < PH; cy += 7) for (let cx = 0; cx < PW; cx += 7) {
      const x = cx + Math.floor(bHash(cx, cy, 61) * 6), y = cy + Math.floor(bHash(cx, cy, 67) * 6), i = y * PW + x;
      if (x >= PW || y >= PH || cls[i] !== 0 || under[i]) continue;
      const P = MATS[bmap[i]], st = P.style, fl = tileAt(Math.floor(x / TS), Math.floor(y / TS)) === 'f';
      const q = bHash(cx, cy, 71) * (fl ? 0.25 : 1);
      if (st === 'pradera' && q < (P.flowerRate || 0.09)) { const F = P.flowers || [[252, 252, 244], [255, 236, 160]], pc = F[Math.floor(bHash(cx, cy, 73) * F.length)]; dot(x - 1, y, pc); dot(x + 1, y, pc); dot(x, y - 1, pc); dot(x, y + 1, pc); dot(x, y, [240, 170, 40]); }
      else if (st === 'pradera' && q < (P.flowerRate || 0.09) + 0.04) dot(x, y, bMix(P.g[5], [255, 255, 255], 0.5));
      else if (st === 'musgo' && q < 0.05) { dot(x, y, [210, 170, 255]); dot(x, y + 1, [90, 60, 140]); dot(x - 1, y, [120, 80, 190]); dot(x + 1, y, [120, 80, 190]); }
      else if (st === 'musgo' && q < 0.09) { dot(x, y, [70, 110, 120]); dot(x + 1, y, [56, 90, 104]); }
      else if (st === 'arena' && q < 0.05) { dot(x, y, [168, 132, 88]); dot(x + 1, y, [140, 108, 70]); dot(x, y - 1, [236, 214, 176]); }
      else if (st === 'arena' && q < 0.08) { dot(x, y, [130, 150, 70]); dot(x, y - 1, [150, 170, 80]); dot(x + 1, y - 2, [150, 170, 80]); }
      else if (st === 'basalto' && q < 0.06) { dot(x, y, [255, 150, 60]); dot(x + 1, y, [140, 50, 24]); }
      else if (st === 'basalto' && q < 0.1) { dot(x, y, [120, 104, 100]); dot(x + 1, y, [92, 80, 78]); }
      else if ((st === 'grava' || st === 'cueva') && q < 0.08) { dot(x, y, bShade(P.g[1], 0.8)); dot(x + 1, y, bShade(P.g[0], 0.9)); dot(x, y - 1, bMix(P.g[5], [255, 255, 255], 0.3)); }
    }
    gx.putImageData(id, 0, 0);
    // ---- objetos (props) con su posicion en pixeles
    const props = [];
    const FOOT = { arbol: 3, arbol_s: 1, elemento: 2, elemento_s: 1 };
    for (const pr of D.props) {
      const o = Array.isArray(pr) ? { key: pr[0], x: pr[1], y: pr[2], flip: pr[3] } : pr;
      const key = o.key, b = key.split('_')[0], kind = o.kind || key.slice(key.indexOf('_') + 1);
      const im = this.img[key]; if (!im) continue;
      let ax, left;
      if (kind === 'casa' && o.fw) { ax = (o.x + o.fw / 2) * TS; left = Math.round(ax - im.width / 2); }
      else if (kind === 'casa') { const dc = o.x + HOUSE_DOOR_COL[b]; left = Math.round(dc * TS + 8 - HOUSE_DOOR_PX[b]); ax = left + im.width / 2; }
      else { const fw = o.fw || FOOT[kind] || 1; ax = (o.x + fw / 2) * TS + (o.dx || 0); left = Math.round(ax - im.width / 2); }
      const base = (o.y + 1) * TS - (kind === 'casa' ? 0 : 1) + (o.dy || 0);
      const tk = kind.replace(/^arbol2/, 'arbol');
      props.push({ key, b, kind: tk, x: o.x, y: o.y, flip: !!o.flip && tk !== 'casa', left, top: base - im.height, w: im.width, h: im.height, ax, base, sort: o.y * TS + 8,
        phase: bHash(o.x, o.y, 5) * 6.28, sway: tk === 'arbol' ? 1.7 : tk === 'arbol_s' ? 1.3 : 0, fx: o.fx });
    }
    if (D.monument) {
      const mon = this.monument();
      props.push({ key: 'monumento', kind: 'monumento', canvas: mon, left: plaza.cx - mon.width / 2, top: (D.monument[1] + 1) * TS + 2 - mon.height, w: mon.width, h: mon.height,
        ax: plaza.cx, base: (D.monument[1] + 1) * TS + 2, sort: D.monument[1] * TS + 8, sway: 0 });
    }
    for (const s of map.signs || []) if (!s.sinPoste) props.push({ key: 'cartel', kind: 'cartel', canvas: this.signSprite(D.mats[bioAt(s.x, s.y)].sign || 'X'), left: s.x * TS, top: s.y * TS - 4, w: 16, h: 20, ax: s.x * TS + 8, base: (s.y + 1) * TS, sort: s.y * TS + 8, sway: 0 });
    // gimnasios: su propio edificio (templo con el color y el emblema de su tipo) en lugar de la casa
    if (typeof GYMS !== 'undefined') for (const g of GYMS) {
      if (g.host !== mapId) continue;
      const [dx, dy] = g.door, p = props.find(q => q.kind === 'casa' && q.y === dy && dx * TS + 8 >= q.left && dx * TS + 8 <= q.left + q.w);
      if (!p) continue;
      const cv = this.gymBuilding(g);
      Object.assign(p, { canvas: cv, key: 'gym_' + g.id, gym: g, flip: false, w: cv.width, h: cv.height, left: dx * TS + 8 - cv.width / 2, top: p.base - cv.height, ax: dx * TS + 8 });
    }
    // hierba alta: dos matas por casilla, desplazadas al azar (campo espeso, sin filas)
    const tufts = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rows[y][x] === ',') {
      const key = D.mats[bioAt(x, y)].tuft, im = this.img[key];
      if (!im) continue;
      const spots = [[4 + bHash(x, y, 83) * 4, 9 + bHash(x, y, 84) * 2], [10 + bHash(x, y, 85) * 4, 16 + bHash(x, y, 86) * 1.5]];
      for (let s = 0; s < 2; s++) {
        const [ox, oy] = spots[s];
        tufts.push({ kind: 'mata', key, x, y, flip: bHash(x * 2 + s, y, 81) < 0.5, left: Math.round(x * TS + ox - im.width / 2), top: Math.round(y * TS + oy - im.height + 1), w: im.width, h: im.height,
          sort: y * TS + 8.2 + s * 0.01, phase: x * 0.7 + y * 0.45 + s, sway: 1 });
      }
    }
    // ---- sombras proyectadas (siluetas aplastadas hacia abajo a la derecha) y oclusion en la base
    const [sc, sx] = makeCanvas(PW, PH);
    for (const p of props) {
      const src = p.canvas || (p.flip ? this.flipped(p.key) : this.img[p.key]); if (!src) continue;
      const sil = this.sil[p.key + (p.flip ? 'f' : '')] || (this.sil[p.key + (p.flip ? 'f' : '')] = this.silhouette(src));
      const sy = p.kind === 'casa' ? -0.2 : p.kind.startsWith('arbol') ? -0.3 : -0.32;
      sx.setTransform(1, 0, -0.62, sy, p.ax, p.base - 1);
      sx.drawImage(sil, -p.w / 2, -p.h);
      sx.setTransform(1, 0, 0, 1, 0, 0);
      const rx = p.kind === 'casa' ? p.w * 0.48 : p.kind === 'arbol' ? 18 : p.kind === 'monumento' ? 26 : 10;
      sx.globalAlpha = 0.9; sx.beginPath(); sx.ellipse(p.ax, p.base - 2, rx, rx * 0.28, 0, 0, Math.PI * 2); sx.fillStyle = '#000'; sx.fill(); sx.globalAlpha = 1;
    }
    gx.globalAlpha = D.shadow || 0.3; gx.drawImage(sc, 0, 0); gx.globalAlpha = 1;
    // ---- capas animadas: mascaras de agua y lava
    const mk = (fn) => { const [c, x] = makeCanvas(PW, PH), d = x.createImageData(PW, PH); for (let i = 0; i < N; i++) { const v = fn(i); if (v) { d.data[i * 4] = v[0]; d.data[i * 4 + 1] = v[1]; d.data[i * 4 + 2] = v[2]; d.data[i * 4 + 3] = v[3] == null ? 255 : v[3]; } } x.putImageData(d, 0, 0); return c; };
    const hasW = isW.some(v => v), hasL = isL.some(v => v);
    const waterMask = hasW ? mk(i => cls[i] === 2 ? [255, 255, 255] : null) : null;
    const foam = hasW ? mk(i => cls[i] === 2 && inW[i] < 1.5 ? (MATS[bmap[i]].foam || [255, 255, 255]).concat(255) : null) : null;
    const lavaMask = hasL ? mk(i => cls[i] === 3 ? [255, 255, 255] : null) : null;
    const lavaEdge = hasL ? mk(i => cls[i] === 3 && inL[i] < 2.2 ? [50, 14, 8, 230] : null) : null;
    const lavaDepth = hasL ? mk(i => cls[i] === 3 ? [255, 210, 120, Math.min(255, inL[i] * 30)] : null) : null;
    // ---- luz ambiental y mascaras de efectos a baja resolucion (una muestra por casilla)
    const [amb, ax2] = makeCanvas(w, h), ad = ax2.createImageData(w, h);
    const fxMask = {};
    for (const f of ['rays', 'fog', 'heat']) if (MATS.some(m => m.fx && m.fx[f])) { const [mc, mx] = makeCanvas(w, h); fxMask[f] = { c: mc, x: mx, d: mx.createImageData(w, h) }; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const m = D.mats[bio[y][x]], a = m.amb, j = (y * w + x) * 4;
      ad.data[j] = a[0]; ad.data[j + 1] = a[1]; ad.data[j + 2] = a[2]; ad.data[j + 3] = 255;
      for (const f in fxMask) if (m.fx && m.fx[f]) { const d = fxMask[f].d.data; d[j] = d[j + 1] = d[j + 2] = d[j + 3] = 255; }
    }
    ax2.putImageData(ad, 0, 0);
    for (const f in fxMask) fxMask[f].x.putImageData(fxMask[f].d, 0, 0);
    const fxCol = {}; for (const m of MATS) if (m.fx) for (const f in m.fx) fxCol[f] = m.fx[f];
    // ---- focos de luz
    const lights = [];
    for (const p of props) {
      if (p.kind.startsWith('elemento')) {
        const big = p.kind === 'elemento', cy = p.base - p.h * 0.45;
        if (p.b === 'luz') lights.push({ x: p.ax, y: cy, col: [255, 240, 190], r: big ? 38 : 26, a: 0.55, f: 0.6 });
        if (p.b === 'sombra') { lights.push({ x: p.ax, y: cy, col: [176, 110, 255], r: big ? 44 : 30, a: 0.75, f: 1.1 }); lights.push({ x: p.ax, y: cy + 4, col: [110, 230, 255], r: big ? 18 : 12, a: 0.5, f: 1.7 }); }
        if (p.b === 'fuego') lights.push({ x: p.ax, y: cy + 4, col: [255, 110, 30], r: big ? 34 : 24, a: 0.6, f: 2.2 });
      }
      if (p.gym) {   // braseros y emblema del gimnasio
        const col = hexRgb(p.gym.col);
        lights.push({ x: p.left + 10, y: p.top + 74, col, r: 26, a: 0.6, f: 2 }, { x: p.left + p.w - 10, y: p.top + 74, col, r: 26, a: 0.6, f: 2.3 }, { x: p.ax, y: p.top + 26, col, r: 22, a: 0.45, f: 0.8 });
      } else if (p.kind === 'casa') {
        const F = HOUSE_FX[p.b] || HOUSE_FX.luz, k = HOUSE_FX[p.b] ? 1 : p.w / 91;
        for (const [wx, wy] of F.win) lights.push({ x: p.left + wx * k, y: p.top + wy * k, col: F.col, r: Math.round(16 * Math.max(0.7, k)), a: D.windowLight || 0.55, f: 0.9 });
      }
      if (p.kind === 'monumento') {
        lights.push({ x: p.ax, y: p.top + 12, col: [255, 236, 200], r: 30, a: 0.32, f: 0.6 });
        MON_GEMS.forEach(([gx2, gy, c]) => lights.push({ x: p.left + gx2, y: p.top + gy, col: c, r: 20, a: 0.45, f: 0.9 + gx2 * 0.01 }));
        lights.push({ x: p.ax, y: p.base - 14, col: [150, 210, 255], r: 40, a: 0.22, f: 0.5 });
      }
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = rows[y][x], m = D.mats[bio[y][x]];
      if (t === 'L' && (x + y * 3) % 4 === 0) lights.push({ x: x * TS + 8, y: y * TS + 8, col: [255, 96, 24], r: 30, a: 0.3, f: 1.4 + bHash(x, y, 1) });
      if (t === '~' && m.glowWater && (x * 7 + y * 3) % 5 === 0) lights.push({ x: x * TS + 8, y: y * TS + 8, col: m.glowWater, r: 22, a: 0.3, f: 0.7 });
      if (t === '*') lights.push({ x: x * TS + 8, y: y * TS + 8, col: D.crystal || [127, 224, 255], r: 30, a: 0.5, f: 0.8 + bHash(x, y, 2) });
      if (t === 'a') lights.push({ x: x * TS + 8, y: y * TS + 6, col: [255, 230, 140], r: 46, a: 0.6, f: 0.5 });
      if (t === 'F') lights.push({ x: x * TS + 8, y: y * TS + 8, col: [150, 210, 255], r: 26, a: 0.3, f: 0.6 });
      if (t === '^' && (x + y) % 2 === 0) lights.push({ x: x * TS + 8, y: y * TS + 8, col: [255, 214, 110], r: 20, a: 0.35, f: 1 });
      if (t === 'e') lights.push({ x: x * TS + 8, y: y * TS + 6, col: [190, 150, 255], r: 24, a: 0.4, f: 1.3 });
    }
    const tex = this.animTextures();
    const [vg, vx] = makeCanvas(W, H), gr = vx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,' + (D.vignette != null ? D.vignette : 0.38) + ')'); vx.fillStyle = gr; vx.fillRect(0, 0, W, H);
    const [fxc] = makeCanvas(W, H);
    this.cur = this.cache[ck] = { D, w, h, PW, PH, bio, ground: gc, waterMask, foam, lavaMask, lavaEdge, lavaDepth, amb, fxMask, fxCol, props, tufts, lights, tex, vignette: vg, fx: fxc,
      overlay: D.overlay, atlas: D.overlay ? this.bareAtlas(D.theme) : null };
    console.log('Biomas: ' + mapId + ' preparado en', Math.round(performance.now() - t0), 'ms');
  },
  // descriptor de Las Cuatro Tierras (cuatro materiales + la plaza del cruce)
  tierrasDesc(map) {
    if (this._td) return this._td;
    const T = map.biomeData;
    const mk = (k, extra) => Object.assign({ g: BPAL[k].g, patch: BPAL[k].patch, path: BPAL[k].path, gap: BPAL[k].gap, bank: BPAL[k].bank, water: BPAL[k].water || BPAL.A.water,
      foam: BPAL[k].foam, amb: BIOMA_INFO[k].amb, sign: k, rock: [[70, 64, 72], [96, 88, 98], [124, 116, 126], [150, 142, 152]] }, extra);
    const mats = {
      L: mk('L', { style: 'pradera', cell: 7, fx: { rays: [255, 240, 180] }, parts: [['mota', 0.35, [255, 240, 170]], ['hoja', 0.04, [240, 190, 60]]], tuft: 'luz_hierba', burst: [232, 200, 90] }),
      S: mk('S', { style: 'musgo', cell: 9, fx: { fog: [120, 96, 190] }, glowWater: [90, 200, 255], parts: [['luciernaga', 0.3, [[200, 150, 255], [120, 236, 255]]], ['hoja', 0.04, [170, 90, 230]]], tuft: 'sombra_hierba', burst: [170, 110, 230] }),
      A: mk('A', { style: 'arena', cell: 8, parts: [['arena', 0.5, [246, 226, 186]]], tuft: 'arena_hierba', burst: [170, 170, 90] }),
      F: mk('F', { style: 'basalto', cell: 8, fx: { heat: [255, 80, 20] }, parts: [['ceniza', 0.3, [120, 108, 106]]], tuft: 'fuego_hierba', burst: [220, 90, 40] }),
      C: mk('C', { style: 'plaza', cell: 7, tuft: 'luz_hierba' }),
    };
    return (this._td = { w: T.w, h: T.h, rows: T.rows, bio: T.bio, mats, props: T.props, monument: T.monument, cls: { path: '=DbM', water: '~', cliff: '' },
      lavaBridges: true, zones: true, sig: 'T', theme: 'verde', overlay: null });
  },
  // descriptor de cualquier otro mapa exterior: un material con los colores de su tema (+ arena de playa)
  genericDesc(map) {
    const rows = map.rows, h = rows.length, w = Math.max(...rows.map(r => r.length));
    const R = rows.map(r => r.padEnd(w, r[r.length - 1] || ' '));
    const sig = R.join('').length + ':' + R.join('').split('').reduce((a, c, i) => (a * 31 + c.charCodeAt(0) * (i % 7 + 1)) | 0, 7);
    const theme = map.theme, T = THEMES[theme] || THEMES.verde, cfg = MUNDO_TEMAS[theme] || MUNDO_TEMAS.verde;
    const hx = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const six = (a, b, c) => [bShade(a, 0.82), a, bMix(a, b, 0.5), b, bMix(b, c, 0.5), c];
    const src = cfg.ground === 'd' ? [T.d0, T.d1, T.d2] : cfg.ground === 'c' ? [T.c0, T.c1, T.c2] : [T.g0, T.g1, T.g2];
    const g = six(...src.map(hx));
    const stone = T.stone ? T.stone.floor.map(hx) : null;
    const tk = THEME_SPRITES.includes(theme) ? theme : 'verde';
    const base = {
      style: cfg.style, g, patch: [hx(T.t0), hx(T.t1), hx(T.t2)],
      path: stone || [hx(T.d1), bMix(hx(T.d1), hx(T.d2), 0.5), hx(T.d0), hx(T.d2)], gap: bShade(stone ? stone[2] : hx(T.d0), 0.7),
      water: [hx(T.w2), hx(T.w1), bMix(hx(T.w0), hx(T.w1), 0.5), hx(T.w0)], foam: bMix(hx(T.w2), [255, 255, 255], 0.5), bank: bShade(g[1], 0.7),
      rock: [bShade(hx(T.r0), 0.75), hx(T.r0), hx(T.r1), hx(T.r2)], amb: cfg.amb, fx: cfg.fx, parts: cfg.parts, flowers: cfg.flowers, flowerRate: cfg.flowerRate,
      tuft: tk + '_hierba', burst: hx(T.t1), sign: 'X', cell: 8,
    };
    const sand = Object.assign({}, base, { style: 'arena', g: BPAL.A.g.map(c => bMix(c, [255, 255, 255], 0.12)), patch: BPAL.A.patch, bank: BPAL.A.bank, parts: [] });
    const hasSand = R.some(r => r.includes('s'));
    const bio = R.map(r => hasSand ? r.replace(/./g, c => c === 's' ? '1' : '0') : '0'.repeat(w));
    // casas: bloques de tejado (R) con su fila de pared (H, w, D) debajo
    const houseT = new Uint8Array(w * h), props = [], seen = new Set();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const rc = R[y][x];
      if ((rc !== 'R' && rc !== 'P') || seen.has(x + ',' + y)) continue;
      let x1 = x; while (x1 + 1 < w && R[y][x1 + 1] === rc) x1++;
      let y1 = y; while (y1 + 1 < h && R[y1 + 1].slice(x, x1 + 1).split('').every(c => c === rc)) y1++;
      let yw = y1; while (yw + 1 < h && /^[HwD]+$/.test(R[yw + 1].slice(x, x1 + 1))) yw++;
      for (let yy = y; yy <= y1; yy++) for (let xx = x; xx <= x1; xx++) seen.add(xx + ',' + yy);
      if (yw === y1) continue;
      for (let yy = y; yy <= yw; yy++) for (let xx = x; xx <= x1; xx++) houseT[yy * w + xx] = 1;
      const fw = x1 - x + 1;
      props.push({ key: (rc === 'P' ? 'lago' : tk) + (fw >= 7 ? '_casa_l' : fw <= 3 ? '_casa_xs' : '_casa'), kind: 'casa', x, y: yw, fw });   // la otra orilla: tejado azul
    }
    // arboles: uno por casilla en los bordes del bosque; dentro, uno de cada dos (las copas se solapan)
    const tree = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (R[y][x] === '#' || R[y][x] === 'T');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!tree(x, y)) continue;
      const edge = !tree(x - 1, y) || !tree(x + 1, y) || !tree(x, y - 1) || !tree(x, y + 1), hsh = bHash(x, y, 91);
      // tamano segun lo que hay al norte: junto a un camino o claro, arbol bajo (solo pisa una casilla); detras, mediano; dentro, grande
      const open1 = y > 0 && !tree(x, y - 1), open2 = y > 1 && !tree(x, y - 2), open3 = y > 2 && !tree(x, y - 3);
      const size = open1 ? '_xs' : open2 ? '_s' : open3 ? '_s' : '';
      if (!edge && !open2 && !open3 && hsh > 0.55) continue;               // dentro del bosque basta con la mitad (las copas se solapan)
      const pine = R[y][x] === 'T' ? hsh < 0.8 : hsh < 0.18;
      props.push({ key: tk + (pine ? '_arbol2' : '_arbol') + size, kind: (pine ? 'arbol2' : 'arbol') + (size === '_xs' ? '_s' : size), x, y, fw: 1,
        dx: Math.round((bHash(x, y, 93) - 0.5) * (edge ? 6 : 12)), dy: Math.round(bHash(x, y, 95) * 3), flip: bHash(x, y, 97) < 0.5 });
    }
    // casillas que se siguen dibujando con su tile (objetos especiales), sin su fondo cuadrado
    const HANDLED = new Set('.,=~LCcmsfk#TS'.split(''));
    const ov = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = R[y][x];
      if (c === '^' || c === '_') ov[y * w + x] = 1;
      else if ('RPHwD'.includes(c)) ov[y * w + x] = houseT[y * w + x] ? 0 : 1;
      else if (c === 'O') ov[y * w + x] = 0;
      else if (!HANDLED.has(c)) ov[y * w + x] = 1;
    }
    return { w, h, rows: R, bio, mats: hasSand ? { '0': base, '1': sand } : { '0': base }, props, monument: null,
      cls: { path: '=D^_O', water: '~bBV', cliff: 'C' }, lavaBridges: false, zones: false, sig, theme,
      overlay: { grid: ov, handled: HANDLED }, crystal: T.crystal ? hx(T.crystal) : null, windowLight: cfg.windowLight, vignette: cfg.vignette, shadow: cfg.shadow, edge: cfg.edge };
  },
  // tiles antiguos para los objetos especiales, sin su fondo (hierba, agua, camino) para que se fundan con el suelo nuevo
  bareAtlas(theme) {
    this._bare = this._bare || {};
    if (this._bare[theme]) return this._bare[theme];
    const at = Tiles.build(theme), th = THEMES[theme] || THEMES.verde;
    const bg = [th.g0, th.g1, th.g2, th.w0, th.w1, th.w2, th.d0, th.d1, th.d2, th.c1].filter(Boolean).map(s => s.toLowerCase());
    const key = new Set(bg.map(s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)].join(',')));
    const out = Object.assign({}, at);
    for (const ch of 'xSrUJa^_&yFbBVq*') {
      if (!at[ch]) continue;
      out[ch] = at[ch].map(cv => {
        const [c, x] = makeCanvas(TS, TS); x.drawImage(cv, 0, 0);
        const d = x.getImageData(0, 0, TS, TS);
        for (let i = 0; i < d.data.length; i += 4) if (key.has(d.data[i] + ',' + d.data[i + 1] + ',' + d.data[i + 2])) d.data[i + 3] = 0;
        x.putImageData(d, 0, 0); return c;
      });
    }
    return (this._bare[theme] = out);
  },
  // texturas que se desplazan: brillos del agua y vetas de la lava (64x64, repetibles)
  animTextures() {
    if (this._tex) return this._tex;
    const S = 64;
    const mkT = fn => { const [c, x] = makeCanvas(S, S), d = x.createImageData(S, S); for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) { const v = fn(X, y), j = (y * S + X) * 4; if (v) { d.data[j] = v[0]; d.data[j + 1] = v[1]; d.data[j + 2] = v[2]; d.data[j + 3] = v[3]; } } x.putImageData(d, 0, 0); return c; };
    const per = (x, y, s, f) => { // ruido periodico en 64
      const a = x / S * Math.PI * 2, b = y / S * Math.PI * 2;
      return bFbm(Math.cos(a) * f + 10, Math.sin(a) * f + Math.cos(b) * f * 0.7 + 10, s, 3) * 0.5 + bFbm(Math.sin(b) * f + 20, Math.cos(b) * f + Math.sin(a) * f * 0.7, s + 7, 3) * 0.5;
    };
    // agua: rayitas cortas de luz (reflejos) que se desplazan, y destellos sueltos
    const dashes = (seed, n, a) => { const set = new Map(); const r = RNG(seed); for (let i = 0; i < n; i++) { const X = r.int(S), Y = r.int(S), L = 2 + r.int(4); for (let k = 0; k < L; k++) set.set(((X + k) % S) + ',' + Y, k === 0 || k === L - 1 ? a * 0.5 : a); } return set; };
    const d1 = dashes(3, 34, 120), d2 = dashes(9, 22, 90);
    const wave1 = mkT((x, y) => d1.has(x + ',' + y) ? [255, 255, 255, Math.round(d1.get(x + ',' + y))] : null);
    const wave2 = mkT((x, y) => d2.has(x + ',' + y) ? [255, 255, 255, Math.round(d2.get(x + ',' + y))] : null);
    const lava1 = mkT((x, y) => { const n = per(x, y, 21, 1.6); const k = clamp(Math.floor(n * 7 - 1.8), 0, 5); return LAVA_PAL[k].concat(255); });
    const lava2 = mkT((x, y) => { const n = 1 - Math.abs(2 * per(x, y, 33, 1.3) - 1); return n > 0.88 ? [255, 236, 150, Math.round((n - 0.88) / 0.12 * 220)] : null; });
    const crust = mkT((x, y) => { const n = per(x, y, 45, 1.1); return n > 0.56 ? [40, 16, 10, Math.round(clamp((n - 0.56) * 1100, 0, 245))] : null; });
    return (this._tex = { wave1, wave2, lava1, lava2, crust });
  },
  // Fuente del Cruce: pila de piedra, obelisco con runas y la gema de las cuatro tierras (88x92)
  monument() {
    if (this._mon) return this._mon;
    const [c, x] = makeCanvas(88, 92);
    x.imageSmoothingEnabled = false;
    const px = (X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
    const rect = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    const ell = (cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); };
    // pila: pared de piedra con grosor, borde y agua
    ell(44, 82, 43, 9.5, '#2a2638'); ell(44, 79, 43, 11, '#5a5470'); ell(44, 77, 43, 12, '#6e6a86');
    for (let a = 0.15; a < Math.PI - 0.1; a += 0.21) { const X = 44 + Math.cos(a) * 42, Y = 77 + Math.sin(a) * 11.5; rect(Math.round(X), Math.round(Y) - 1, 1, 4, '#4a4460'); }
    ell(44, 73, 42, 12, '#8a86a0'); ell(44, 72.5, 41, 11.4, '#b8b4ca'); ell(44, 73, 38, 10, '#d4d0e2');
    ell(44, 74, 35, 8.6, '#4a4462'); ell(44, 75, 34, 7.8, '#24548a'); ell(44, 75, 31, 6.6, '#2f6fae'); ell(44, 74.5, 26, 5, '#3f86c4');
    ell(36, 73, 9, 1.4, '#8ccaf0'); ell(55, 77, 6, 1, '#6aaee0');
    // plinto en el centro del agua
    rect(31, 58, 26, 18, '#3e3a52'); rect(32, 58, 24, 16, '#8a86a0'); rect(32, 58, 24, 2, '#d4d0e2'); rect(32, 66, 24, 1, '#6e6a86');
    rect(33, 74, 22, 2, '#2f6fae');
    // obelisco (se estrecha hacia arriba)
    for (let y = 18; y < 58; y++) {
      const k = (y - 18) / 40, hw = Math.round(5 + k * 2.5);
      rect(44 - hw - 1, y, hw * 2 + 2, 1, '#3e3a52'); rect(44 - hw, y, hw * 2, 1, '#a4a0b8'); rect(44 - hw, y, Math.max(2, Math.round(hw * 0.7)), 1, '#c8c4d8'); rect(44 + hw - 2, y, 2, 1, '#7e7a94');
    }
    rect(36, 54, 16, 4, '#5a5470'); rect(36, 54, 16, 1, '#c8c4d8');
    rect(38, 18, 12, 3, '#5a5470'); rect(38, 18, 12, 1, '#e0dcec');
    // runas de las cuatro tierras
    [['#f2c84a', 26], ['#a874ff', 33], ['#e0a060', 40], ['#ff6a3a', 47]].forEach(([col, y]) => { rect(42, y, 4, 1, col); rect(43, y + 1, 2, 2, col); px(42, y + 3, col); px(45, y + 3, col); });
    // caños de agua (cabezas de piedra) a los lados
    [[36, 44], [51, 44]].forEach(([X, Y]) => { rect(X - 1, Y - 1, 4, 4, '#4a4460'); rect(X, Y, 2, 2, '#9a96b0'); px(X + 1, Y + 1, '#2f6fae'); });
    // gema de las cuatro tierras
    const tri = (pts, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.closePath(); x.fill(); };
    const G0 = [44, 1], GL = [35, 10], GR = [53, 10], GB = [44, 18], GC = [44, 10];
    tri([G0, GC, GL], '#ffd166'); tri([G0, GR, GC], '#a874ff'); tri([GL, GC, GB], '#e8b070'); tri([GC, GR, GB], '#ff5a36');
    tri([G0, [44, 6], [39, 9]], '#fff2b0'); tri([G0, [49, 9], [44, 6]], '#d4b8ff');
    x.strokeStyle = '#2b2440'; x.lineWidth = 1; x.beginPath(); x.moveTo(44.5, 0.5); x.lineTo(53.5, 10.5); x.lineTo(44.5, 18.5); x.lineTo(34.5, 10.5); x.closePath(); x.stroke();
    px(41, 5, '#ffffff'); px(42, 4, '#ffffff'); px(40, 6, '#fff6c0');
    // cristales de colores sobre el borde
    for (const [X, Y, col] of MON_GEMS) {
      const T = tones('#' + col.map(v => v.toString(16).padStart(2, '0')).join(''));
      rect(X - 2, Y - 7, 4, 8, T.outline); rect(X - 1, Y - 9, 2, 2, T.outline);
      rect(X - 1, Y - 8, 2, 8, T[2]); rect(X - 1, Y - 6, 1, 5, T[3]); rect(X, Y - 6, 1, 6, T[1]);
      rect(X - 3, Y, 6, 1, '#3e3a52');
    }
    return (this._mon = c);
  },
  // edificio de gimnasio (104x100): escalinata, columnas, puerta en arco, vidrieras y fronton con el emblema del tipo
  gymBuilding(g) {
    this._gyms = this._gyms || {};
    if (this._gyms[g.id]) return this._gyms[g.id];
    const Wd = 104, Hd = 100, [c, x] = makeCanvas(Wd, Hd), T = tones(g.col);
    const r = (X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
    const S = ['#4a4458', '#7e7890', '#aaa4ba', '#d6d0e0', '#f0ecf6'];   // piedra
    // escalinata y zocalo
    r(4, 84, 96, 9, S[0]); r(5, 84, 94, 7, S[1]); r(5, 84, 94, 2, S[3]);
    for (let i = 0; i < 3; i++) { r(36 - i * 3, 92 + i * 2 + 1, 32 + i * 6, 3, S[0]); r(37 - i * 3, 92 + i * 2 + 1, 30 + i * 6, 2, S[2 + (i % 2)]); }
    // muro de la sala
    r(10, 44, 84, 40, S[1]); r(11, 45, 82, 39, S[3]); r(11, 45, 82, 2, S[4]);
    for (let y = 50; y < 84; y += 6) r(11, y, 82, 1, S[2]);
    // vidrieras del color del tipo
    for (const wx of [22, 74]) {
      r(wx - 1, 52, 10, 24, S[0]); r(wx, 53, 8, 22, T[1]); r(wx, 53, 8, 4, T[3]); r(wx + 3, 53, 2, 22, S[0]); r(wx, 63, 8, 1, S[0]);
      x.fillStyle = 'rgba(255,255,255,0.5)'; x.fillRect(wx + 1, 57, 1, 5);
    }
    // columnas
    for (const px of [13, 33, 63, 83]) { r(px, 46, 9, 38, S[0]); r(px + 1, 46, 7, 38, S[3]); r(px + 1, 46, 2, 38, S[4]); r(px + 6, 46, 2, 38, S[2]); r(px - 1, 44, 11, 3, S[1]); r(px - 1, 82, 11, 3, S[1]); }
    // puerta en arco
    x.fillStyle = S[0]; x.beginPath(); x.moveTo(39, 84); x.lineTo(39, 66); x.arc(52, 66, 13, Math.PI, 0); x.lineTo(65, 84); x.closePath(); x.fill();
    x.fillStyle = T[0]; x.beginPath(); x.moveTo(41, 84); x.lineTo(41, 66); x.arc(52, 66, 11, Math.PI, 0); x.lineTo(63, 84); x.closePath(); x.fill();
    x.fillStyle = '#5a3a22'; x.beginPath(); x.moveTo(43, 84); x.lineTo(43, 67); x.arc(52, 67, 9, Math.PI, 0); x.lineTo(61, 84); x.closePath(); x.fill();
    r(51, 58, 2, 26, '#3a2414'); for (let y = 64; y < 84; y += 5) r(43, y, 18, 1, '#4a2e1a');
    r(48, 72, 2, 2, '#ffd166'); r(54, 72, 2, 2, '#ffd166');
    // friso con el nombre
    r(6, 34, 92, 12, '#d4af37'); r(7, 35, 90, 10, '#2a2238'); r(7, 35, 90, 1, T[2]);
    Font.center(x, 'GIMNASIO', 52, 37, '#ffd166');
    // fronton
    poly([[2, 37], [102, 37], [52, 8]], '#2a2238');
    poly([[6, 35], [98, 35], [52, 11]], T[0]);
    poly([[12, 33], [92, 33], [52, 15]], T[1]);
    x.strokeStyle = '#d4af37'; x.lineWidth = 1; x.beginPath(); x.moveTo(6.5, 35.5); x.lineTo(52, 11); x.lineTo(97.5, 35.5); x.stroke();
    // emblema del tipo
    x.fillStyle = '#5a4410'; x.beginPath(); x.arc(52, 25, 9.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#d4af37'; x.beginPath(); x.arc(52, 25, 8.5, 0, Math.PI * 2); x.fill();
    x.fillStyle = T[2]; x.beginPath(); x.arc(52, 25, 6.5, 0, Math.PI * 2); x.fill();
    x.imageSmoothingEnabled = false; x.drawImage(Icons.el(g.type), 46, 19, 12, 12);
    // braseros
    for (const bx of [8, 96]) {
      r(bx - 4, 72, 9, 4, S[0]); r(bx - 3, 72, 7, 3, S[2]); r(bx - 1, 76, 3, 8, S[0]);
      poly([[bx - 3, 72], [bx + 4, 72], [bx + 1, 63]], T[2]); poly([[bx - 1, 72], [bx + 3, 72], [bx + 1, 66]], T[3]);
    }
    // estandartes
    for (const sx of [3, 95]) { r(sx, 45, 6, 22, '#2a2238'); r(sx + 1, 45, 4, 20, T[1]); poly([[sx + 1, 65], [sx + 5, 65], [sx + 3, 69]], T[1]); r(sx + 2, 50, 2, 2, '#d4af37'); }
    return (this._gyms[g.id] = c);
  },
  signSprite(b) {
    this._signs = this._signs || {};
    if (this._signs[b]) return this._signs[b];
    const [c, x] = makeCanvas(16, 20);
    const wood = { X: ['#4a2e18', '#8a5530', '#c99a5e'], L: ['#8a6a3a', '#c9a060', '#e6c88a'], S: ['#2a2238', '#4a3e62', '#6a5a8a'], A: ['#7a5430', '#b07a48', '#d8a870'], F: ['#2a1a18', '#5a3a30', '#7a5244'], C: ['#4a4458', '#8a86a0', '#b4b0c8'] }[b] || ['#5a3a22', '#8a5530', '#c99a5e'];
    x.fillStyle = '#00000050'; x.fillRect(3, 18, 11, 2);
    x.fillStyle = wood[0]; x.fillRect(7, 9, 3, 10); x.fillStyle = wood[1]; x.fillRect(8, 9, 1, 10);
    x.fillStyle = wood[0]; x.fillRect(1, 1, 15, 10); x.fillStyle = wood[1]; x.fillRect(2, 2, 13, 8); x.fillStyle = wood[2]; x.fillRect(2, 2, 13, 1);
    x.fillStyle = wood[0]; x.fillRect(4, 4, 8, 1); x.fillRect(4, 6, 6, 1); x.fillRect(4, 8, 7, 1);
    return (this._signs[b] = c);
  },
  // ------------------------------------------------------------------ por fotograma
  bioAt(x, y) { const C = this.cur; if (!C) return 'C'; return C.bio[clamp(y, 0, C.h - 1)][clamp(x, 0, C.w - 1)]; },
  update(dt, Wd) {
    const C = this.cur; if (!C) return;
    const p = Wd.player, t = G.time, cam = Wd.cam;
    // cambio de bioma: cartel y musica
    const b = this.bioAt(p.x, p.y), M = C.D.mats;
    if (C.D.zones && b !== this.lastBio) {
      const first = this.lastBio == null; this.lastBio = b;
      const info = BIOMA_INFO[b];
      if (!first) Wd.banner = { t: 0, text: info.name };
      if (info.music && !Wd.busy) Music.play(Wd.map.music || info.music);
    }
    // al entrar o salir de una aldea cambia la musica (cada aldea tiene la suya)
    if (C.D.zones && !Wd.busy && Scenes.top() === Wd) {
      const mus = Wd.map.music;
      if (mus && mus !== this.zonaMus) {
        const first = this.zonaMus == null; this.zonaMus = mus;
        if (!first && Music.curName !== mus) Music.play(mus);
        const al = !first && typeof TIERRAS_ALDEAS !== 'undefined' && TIERRAS_ALDEAS.find(a => a[4] === mus);
        if (al) Wd.banner = { t: 0, text: al[5] };   // cartel con el nombre de la aldea al entrar
      }
    }
    // la hierba se agita al pisarla
    if (p.moving && Wd.tileAt(p.tx, p.ty) === ',') { const k = p.tx + ',' + p.ty; if (!this.rustle[k] || t - this.rustle[k] > 0.4) { this.rustle[k] = t; this.burst(p.tx * TS + 8, p.ty * TS + 12, (M[this.bioAt(p.tx, p.ty)] || {}).burst); } }
    // particulas del ambiente
    const P = this.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i]; q.t += dt; if (q.t >= q.life) { P.splice(i, 1); continue; }
      if (q.type === 'luciernaga') { q.vx += (Math.random() - 0.5) * 30 * dt; q.vy += (Math.random() - 0.5) * 30 * dt; q.vx *= 0.98; q.vy *= 0.98; }
      if (q.type === 'mota' || q.type === 'brasa') q.vx = Math.sin(q.t * 2 + q.ph) * (q.type === 'brasa' ? 8 : 5);
      if (q.type === 'hoja') { q.vx = Math.sin(q.t * 2.4 + q.ph) * 12 + 4; }
      if (q.type === 'humo') q.vx = 4 + Math.sin(q.t + q.ph) * 3;
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.g || 0) * dt;
    }
    if (P.length < 240) {
      for (let n = 0; n < 4; n++) {
        const x = cam.x - 20 + Math.random() * (W + 40), y = cam.y - 20 + Math.random() * (H + 40);
        const tb = this.bioAt(Math.floor(x / TS), Math.floor(y / TS)), m = M[tb] || {}, tx = Math.floor(x / TS), ty = Math.floor(y / TS);
        for (const [type, prob, col0] of m.parts || []) {
          if (Math.random() >= prob) continue;
          const col = Array.isArray(col0[0]) ? col0[Math.floor(Math.random() * col0.length)] : col0, ph = Math.random() * 6;
          if (type === 'mota') P.push({ type, x, y, vx: 0, vy: -6 - Math.random() * 8, life: 3 + Math.random() * 3, t: 0, ph, col });
          else if (type === 'hoja') P.push({ type, x, y: y - 40, vx: 4, vy: 11 + Math.random() * 3, life: 4, t: 0, ph, col });
          else if (type === 'luciernaga') P.push({ type, x, y, vx: 0, vy: 0, life: 4 + Math.random() * 4, t: 0, ph, col });
          else if (type === 'arena') P.push({ type, x: x - 60, y, vx: 70 + Math.random() * 50, vy: 4 + Math.random() * 6, life: 1.2 + Math.random(), t: 0, col, len: 2 + Math.floor(Math.random() * 4) });
          else if (type === 'ceniza') P.push({ type, x, y: y - 30, vx: 6, vy: 10 + Math.random() * 8, life: 3, t: 0, col });
          break;
        }
        const r = Math.random();
        if (Wd.tileAt(tx, ty) === 'L' && r < 0.9) P.push({ type: 'brasa', x, y, vx: 0, vy: -18 - Math.random() * 22, life: 1.2 + Math.random() * 1.8, t: 0, ph: Math.random() * 6, col: [255, 170, 60] });
        if (Wd.tileAt(tx, ty) === '~' && r < 0.25) P.push({ type: 'chispa', x, y, vx: 0, vy: 0, life: 0.5, t: 0, col: [255, 255, 255] });
      }
      // chorros de la fuente del cruce
      const mon = C.props.find(q => q.kind === 'monumento');
      if (mon && mon.left < cam.x + W && mon.left + mon.w > cam.x && mon.top < cam.y + H && mon.base > cam.y) for (const s of [-1, 1]) {
        if (Math.random() < 0.7) P.push({ type: 'gota', x: mon.left + 44 + s * 8, y: mon.top + 45, vx: s * (10 + Math.random() * 7), vy: -8 - Math.random() * 6, g: 170, life: 0.5, t: 0, col: [200, 236, 255] });
      }
      // humo de las chimeneas
      if (Math.random() < dt * 6) for (const pr of C.props) if (pr.kind === 'casa' && !pr.gym && pr.left < cam.x + W + 40 && pr.left + pr.w > cam.x - 40 && pr.top < cam.y + H + 40 && pr.base > cam.y - 40) {
        const HF = HOUSE_FX[pr.b] || HOUSE_FX.luz, hk = HOUSE_FX[pr.b] ? 1 : pr.w / 91;
        for (const [sx0, sy0] of HF.smoke) if (Math.random() < 0.5) P.push({ type: 'humo', x: pr.left + sx0 * hk, y: pr.top + sy0 * hk, vx: 4, vy: -10 - Math.random() * 6, life: 2.6, t: 0, ph: Math.random() * 6, col: pr.b === 'fuego' ? [90, 80, 80] : [200, 196, 206], r0: 2 });
      }
    }
  },
  burst(x, y, col0) {
    const col = col0 || [200, 200, 200];
    for (let i = 0; i < 5; i++) this.parts.push({ type: 'brizna', x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, g: 120, life: 0.5, t: 0, col });
  },
  // suelo + agua + lava (antes de las entidades)
  ground(c, Wd) {
    const C = this.cur, cam = Wd.cam, t = G.time;
    c.drawImage(C.ground, cam.x, cam.y, W, H, 0, 0, W, H);
    const fx = C.fx, f = fx.getContext('2d');
    if (C.waterMask) this.drawWater(c, C, cam, t, f);
    if (C.lavaMask) this.drawLava(c, C, cam, t, f);
    if (C.D.lavaBridges) this.drawLavaBridges(c, Wd, cam);
    // objetos especiales con su tile de siempre (faro, barcas, vallas, puentes...), sin fondo
    if (C.overlay) {
      const at = C.atlas, D = C.D, ov = D.overlay;
      const x0 = Math.max(0, Math.floor(cam.x / TS)), y0 = Math.max(0, Math.floor(cam.y / TS)), x1 = Math.min(C.w - 1, Math.floor((cam.x + W) / TS)), y1 = Math.min(C.h - 1, Math.floor((cam.y + H) / TS));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const ch = Wd.tiles[y][x];
        if (!(ov.grid[y * C.w + x] || (ch !== D.rows[y][x] && !ov.handled.has(ch)))) continue;
        const arr = at[ch]; if (!arr) continue;
        const img = ANIM_TILES[ch] > 1 ? arr[((Math.floor(t * 3) % arr.length) + arr.length) % arr.length] : arr[(x * 7 + y * 13 + (x * y) % 5) % arr.length];
        if (img) c.drawImage(img, x * TS - cam.x, y * TS - cam.y);
      }
    }
  },
  drawWater(c, C, cam, t, f) {
    f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, H);
    f.globalAlpha = 1;
    const pat1 = f.createPattern(C.tex.wave1, 'repeat'), pat2 = f.createPattern(C.tex.wave2, 'repeat');
    f.save(); f.translate(-((cam.x + t * 6) % 64) - 64, -((cam.y + t * 2.5) % 64) - 64); f.fillStyle = pat1; f.fillRect(0, 0, W + 128, H + 128); f.restore();
    f.save(); f.translate(-((cam.x - t * 4) % 64 + 64) % 64 - 64, -((cam.y + t * 4) % 64) - 64); f.globalAlpha = 0.8; f.fillStyle = pat2; f.fillRect(0, 0, W + 128, H + 128); f.restore();
    f.globalAlpha = 0.55 + Math.sin(t * 2.2) * 0.25; f.drawImage(C.foam, cam.x, cam.y, W, H, 0, 0, W, H); f.globalAlpha = 1;
    f.globalCompositeOperation = 'destination-in'; f.drawImage(C.waterMask, cam.x, cam.y, W, H, 0, 0, W, H);
    f.globalCompositeOperation = 'source-over';
    c.drawImage(C.fx, 0, 0);
  },
  drawLava(c, C, cam, t, f) {
    f.clearRect(0, 0, W, H);
    const l1 = f.createPattern(C.tex.lava1, 'repeat'), l2 = f.createPattern(C.tex.lava2, 'repeat'), cr = f.createPattern(C.tex.crust, 'repeat');
    f.save(); f.translate(-((cam.x + t * 3) % 64) - 64, -((cam.y - t * 9) % 64 + 64) % 64 - 64); f.fillStyle = l1; f.fillRect(0, 0, W + 128, H + 128); f.restore();
    f.save(); f.translate(-((cam.x - t * 5) % 64 + 64) % 64 - 64, -((cam.y - t * 14) % 64 + 64) % 64 - 64); f.globalAlpha = 0.75 + Math.sin(t * 3) * 0.2; f.fillStyle = l2; f.fillRect(0, 0, W + 128, H + 128); f.restore();
    f.globalAlpha = 0.5; f.drawImage(C.lavaDepth, cam.x, cam.y, W, H, 0, 0, W, H); f.globalAlpha = 1;
    f.save(); f.translate(-((cam.x + t * 2) % 64) - 64, -((cam.y - t * 6) % 64 + 64) % 64 - 64); f.fillStyle = cr; f.fillRect(0, 0, W + 128, H + 128); f.restore();
    f.drawImage(C.lavaEdge, cam.x, cam.y, W, H, 0, 0, W, H);
    f.globalCompositeOperation = 'destination-in'; f.drawImage(C.lavaMask, cam.x, cam.y, W, H, 0, 0, W, H);
    f.globalCompositeOperation = 'source-over';
    c.drawImage(C.fx, 0, 0);
  },
  drawLavaBridges(c, Wd, cam) {
    for (let y = Math.floor(cam.y / TS); y <= Math.floor((cam.y + H) / TS); y++) for (let x = Math.floor(cam.x / TS); x <= Math.floor((cam.x + W) / TS); x++) {
      if (Wd.tileAt(x, y) !== 'b') continue;
      const dx = x * TS - cam.x, dy = y * TS - cam.y, horiz = Wd.tileAt(x - 1, y) === 'b' || Wd.tileAt(x + 1, y) === 'b' || Wd.tileAt(x - 1, y) === '=' || Wd.tileAt(x + 1, y) === '=';
      c.fillStyle = '#1e1414'; c.fillRect(dx, dy, 16, 16);
      c.fillStyle = '#5a5250'; c.fillRect(dx, dy + 1, 16, 14);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#6e6662' : '#7c7470'; if (horiz) c.fillRect(dx + i * 4, dy + 2, 4, 12); else c.fillRect(dx + 1, dy + i * 4, 14, 4); }
      c.fillStyle = '#3a3230'; if (horiz) { for (let i = 0; i < 16; i += 4) c.fillRect(dx + i, dy + 2, 1, 12); c.fillRect(dx, dy, 16, 2); c.fillRect(dx, dy + 14, 16, 2); } else { for (let i = 0; i < 16; i += 4) c.fillRect(dx + 1, dy + i, 14, 1); c.fillRect(dx, dy, 2, 16); c.fillRect(dx + 14, dy, 2, 16); }
      c.fillStyle = '#9a928c'; if (horiz) c.fillRect(dx, dy + 2, 16, 1); else c.fillRect(dx + 2, dy, 1, 16);
    }
  },
  // dibujo de un objeto con viento (por franjas horizontales)
  drawProp(c, p, cam) {
    const t = G.time;
    const src = p.canvas || (p.flip ? this.flipped(p.key) : this.img[p.key]); if (!src) return;
    const L = Math.round(p.left - cam.x), T = Math.round(p.top - cam.y);
    let amp = p.sway;
    if (p.kind === 'mata') { const rt = this.rustle[p.x + ',' + p.y]; amp = 1 + (rt != null ? Math.max(0, 3 * (1 - (t - rt) * 1.6)) : 0); }
    if (p.kind === 'monumento') {
      c.drawImage(src, L, T);
      c.strokeStyle = '#cdeeff'; c.lineWidth = 1;
      for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1, r = 5 + k * 25; c.globalAlpha = 0.45 * (1 - k); c.beginPath(); c.ellipse(L + 44, T + 75, r, r * 0.24, 0, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1; return;
    }
    // un arbol (o una casa) que tapa al jugador por detras se vuelve semitransparente
    const pl = World.player, ppx = pl.px - cam.x, ppy = pl.py - cam.y;
    const hides = (p.kind.startsWith('arbol') || p.kind === 'casa') && p.base > pl.py + 17 && ppx + 14 > L && ppx + 2 < L + p.w && ppy + 14 > T && ppy - 14 < T + p.h - 6;
    if (hides) c.globalAlpha = 0.5;
    if (!amp) { c.drawImage(src, L, T); c.globalAlpha = 1; return; }
    const sp = p.kind === 'mata' ? 2.2 : 1.25, ph = p.phase || 0, wind = Math.sin(t * sp + ph) + 0.35 * Math.sin(t * sp * 2.3 + ph * 1.7);
    let y = 0;
    while (y < p.h) {
      const k = 1 - y / p.h, off = Math.round(wind * amp * k * k);
      let y2 = y + 1;
      while (y2 < p.h && Math.round(wind * amp * (1 - y2 / p.h) * (1 - y2 / p.h)) === off) y2++;
      c.drawImage(src, 0, y, p.w, y2 - y, L + off, T + y, p.w, y2 - y);
      y = y2;
    }
    c.globalAlpha = 1;
  },
  // anade los objetos visibles a la lista de entidades ordenadas por profundidad
  entities(ents, Wd) {
    const C = this.cur, cam = Wd.cam;
    const vis = p => p.left < cam.x + W + 8 && p.left + p.w > cam.x - 8 && p.top < cam.y + H + 8 && p.top + p.h > cam.y - 8;
    for (const p of C.props) if (vis(p)) ents.push({ y: p.sort - 8, draw: c => this.drawProp(c, p, cam) });
    for (const p of C.tufts) if (vis(p)) ents.push({ y: p.sort - 8, draw: c => this.drawProp(c, p, cam) });
  },
  // despues de las entidades: particulas, luz ambiental, niebla, rayos, focos y vineta
  post(c, Wd) {
    const C = this.cur, cam = Wd.cam, t = G.time;
    // particulas normales (se tinen con la luz ambiental)
    for (const q of this.parts) {
      if (q.type === 'luciernaga' || q.type === 'brasa' || q.type === 'mota' || q.type === 'chispa') continue;
      const a = 1 - q.t / q.life, x = Math.round(q.x - cam.x), y = Math.round(q.y - cam.y);
      if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
      c.fillStyle = 'rgb(' + q.col.join(',') + ')';
      if (q.type === 'humo') { c.globalAlpha = 0.35 * a; const r = Math.round(q.r0 + q.t * 2.2); c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 0.25 * a; c.fillRect(x - r - 1, y - r + 1, r * 2 + 2, r * 2 - 2); }
      else if (q.type === 'arena') { c.globalAlpha = 0.55 * Math.min(1, a * 2); c.fillRect(x, y, q.len, 1); }
      else if (q.type === 'hoja') { c.globalAlpha = Math.min(1, a * 2); c.fillRect(x, y, 2, 1); c.fillRect(x + (Math.sin(q.t * 6) > 0 ? 1 : 0), y + 1, 1, 1); }
      else { c.globalAlpha = Math.min(1, a * 2); c.fillRect(x, y, 1, 1); }
    }
    c.globalAlpha = 1;
    const smooth = c.imageSmoothingEnabled;
    c.imageSmoothingEnabled = true;
    // luz ambiental de cada tierra (multiplicar, con transiciones suaves)
    c.globalCompositeOperation = 'multiply';
    c.drawImage(C.amb, cam.x / TS - 0.5, cam.y / TS - 0.5, W / TS, H / TS, 0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    const f = C.fx.getContext('2d'), FM = C.fxMask, maskIn = m => { f.globalCompositeOperation = 'destination-in'; f.drawImage(m.c, cam.x / TS - 0.5, cam.y / TS - 0.5, W / TS, H / TS, 0, 0, W, H); f.globalCompositeOperation = 'source-over'; };
    // niebla (bosque umbrio)
    if (FM.fog) {
      f.clearRect(0, 0, W, H);
      if (!this._fog) this._fog = this.fogTexture();
      const fp = f.createPattern(this._fog, 'repeat');
      f.save(); f.translate(-((cam.x * 0.9 + t * 7) % 128) - 128, -((cam.y * 0.9 + t * 2) % 128) - 128); f.fillStyle = fp; f.fillRect(0, 0, W + 256, H + 256); f.restore();
      maskIn(FM.fog); c.globalAlpha = 0.5; c.drawImage(C.fx, 0, 0); c.globalAlpha = 1;
    }
    // rayos de sol entre los arboles
    if (FM.rays) {
      f.clearRect(0, 0, W, H); const rc = C.fxCol.rays.join(',');
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 97 + t * 9 - cam.x * 0.6) % (W + 200) + W + 200) % (W + 200) - 100, wdt = 18 + (i * 13) % 26;
        const g = f.createLinearGradient(bx, 0, bx + wdt, 0); const al = 0.16 + 0.08 * Math.sin(t * 0.7 + i);
        g.addColorStop(0, 'rgba(' + rc + ',0)'); g.addColorStop(0.5, 'rgba(' + rc + ',' + al.toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + rc + ',0)');
        f.fillStyle = g; f.beginPath(); f.moveTo(bx, -10); f.lineTo(bx + wdt, -10); f.lineTo(bx + wdt - 120, H + 10); f.lineTo(bx - 120, H + 10); f.closePath(); f.fill();
      }
      maskIn(FM.rays); c.globalCompositeOperation = 'lighter'; c.drawImage(C.fx, 0, 0);
    }
    c.globalCompositeOperation = 'lighter';
    // calor sobre la tierra de fuego
    if (FM.heat) {
      f.clearRect(0, 0, W, H); f.fillStyle = 'rgba(' + C.fxCol.heat.join(',') + ',' + (0.025 + 0.015 * Math.sin(t * 1.7)).toFixed(3) + ')'; f.fillRect(0, 0, W, H);
      maskIn(FM.heat); c.drawImage(C.fx, 0, 0);
    }
    // focos de luz
    for (const L of C.lights) {
      const x = L.x - cam.x, y = L.y - cam.y; if (x < -L.r || y < -L.r || x > W + L.r || y > H + L.r) continue;
      const fl = 1 + Math.sin(t * 2.3 * L.f + L.x * 0.13) * 0.12 + Math.sin(t * 5.1 * L.f + L.y) * 0.05;
      c.globalAlpha = clamp(L.a * fl, 0, 1); const g = this.glowSprite(L.col, L.r); c.drawImage(g, Math.round(x - L.r), Math.round(y - L.r));
    }
    // particulas que brillan
    for (const q of this.parts) {
      if (!(q.type === 'luciernaga' || q.type === 'brasa' || q.type === 'mota' || q.type === 'chispa')) continue;
      const a = q.t / q.life, x = q.x - cam.x, y = q.y - cam.y; if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
      let al = q.type === 'luciernaga' ? Math.max(0, Math.sin(q.t * 2.5 + q.ph)) * Math.min(1, (1 - a) * 3) : q.type === 'chispa' ? Math.sin(a * Math.PI) : Math.min(1, (1 - a) * 2) * (q.type === 'mota' ? 0.6 + 0.4 * Math.sin(q.t * 5 + q.ph) : 1);
      if (al <= 0.02) continue;
      const col = q.type === 'brasa' ? BRASA_COLS[clamp(Math.floor(a * 4), 0, 3) | 0] : q.col;
      if (!col) continue;
      c.globalAlpha = al * 0.5; c.drawImage(this.glowSprite(col, 5), Math.round(x - 5), Math.round(y - 5));
      c.globalAlpha = al; c.fillStyle = 'rgb(' + col.join(',') + ')'; c.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.drawImage(C.vignette, 0, 0);
    c.imageSmoothingEnabled = smooth;
  },
  fogTexture() {
    const S = 128, [c, x] = makeCanvas(S, S), d = x.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) {
      const a = X / S * Math.PI * 2, b = y / S * Math.PI * 2;
      const n = bFbm(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4 + Math.cos(b) * 1.1, 91, 4) * 0.5 + bFbm(Math.sin(b) * 1.4 + 9, Math.cos(b) * 1.4 + Math.sin(a), 97, 4) * 0.5;
      const v = clamp((n - 0.45) * 3.2, 0, 1), j = (y * S + X) * 4;
      d.data[j] = 120; d.data[j + 1] = 96; d.data[j + 2] = 190; d.data[j + 3] = Math.round(v * 150);
    }
    x.putImageData(d, 0, 0); return c;
  },
};
Biomas.init();
