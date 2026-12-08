'use strict';
// =====================================================================
//  MAPA DE EQUIA ilustrado + VOLAR a cualquier zona que ya hayas visitado.
//  El fondo (mar, costa, rios, biomas, montanas, bosques, desierto, volcan...) se pinta una vez a doble
//  resolucion y se guarda; encima van las nubes de lo que no conoces, los caminos, los iconos de cada lugar,
//  las medallas, tu posicion y el objetivo. A la derecha, la lista de destinos para volar.
// =====================================================================
(function () {
  const MW = 312, MH = 270, K = 2;                      // zona del mapa (coordenadas del juego) y su resolucion
  const SX = x => 8 + x * 0.8, SY = y => y;            // de las coordenadas de REGION a la pantalla
  const LAB = { villa: 'b' };                           // etiquetas que van debajo (la del puerto tapaba el faro)
  // ---------------------------------------------------------------- ruido
  const hsh = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  function vn(x, y, s = 0) { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const a = hsh(xi, yi, s), b = hsh(xi + 1, yi, s), c = hsh(xi, yi + 1, s), d = hsh(xi + 1, yi + 1, s);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; }
  const fbm = (x, y, s = 0) => vn(x, y, s) * 0.55 + vn(x * 2.1, y * 2.1, s + 7) * 0.3 + vn(x * 4.3, y * 4.3, s + 13) * 0.15;
  // ---------------------------------------------------------------- geografia (en coordenadas de pantalla del mapa)
  const COSTA = [[58, 270], [42, 252], [32, 228], [24, 204], [18, 182], [24, 164], [14, 146], [8, 122], [14, 100], [30, 86], [44, 70], [58, 50], [80, 30], [108, 16], [150, 11], [200, 9], [250, 11], [288, 17], [305, 30], [307, 72], [300, 102], [306, 142], [307, 182], [303, 222], [306, 270]];
  function dentro(px, py, pol) { let ins = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
  const LAGO = { x: 68, y: 121, rx: 13, ry: 8 };
  const RIOS = [[[112, 60], [106, 84], [103, 104], [101, 122], [92, 125], [80, 122]], [[56, 122], [44, 127], [30, 130], [10, 131]],
    [[176, 34], [200, 40], [226, 48], [252, 58], [276, 72], [296, 84], [310, 90]]];
  const CAUCE = [[204, 176], [196, 200], [190, 222], [186, 250], [182, 270]];
  // bioma de cada lugar (y algunos puntos extra para dar forma a las montanas, el desierto...)
  const BIO = { pueblo: 'prado', ruta: 'prado', robledal: 'prado', bosque: 'bosque', villa: 'prado', lago: 'humedal', salitre: 'playa', cala: 'playa', gruta: 'roca',
    patio: 'roca', cueva: 'roca', pico: 'monte', paso: 'nieve', refugio: 'nieve', ladera: 'nieve', escarcha: 'nieve', deshielo: 'prado2', concordia: 'prado2',
    tierras: 'prado', alba: 'luz', soto: 'sombra', canon: 'desierto', piedrahonda: 'desierto', ruinas: 'desierto', crater: 'volcan',
    laurel: 'roca', corona: 'prado2' };
  const EXTRA = [[150, 70, 'nieve'], [182, 60, 'monte'], [140, 96, 'monte'], [60, 96, 'bosque'], [80, 160, 'bosque'], [150, 190, 'prado'], [56, 200, 'bosque'], [150, 240, 'prado'],
    [240, 100, 'prado2'], [210, 110, 'luz'], [276, 112, 'sombra'], [290, 160, 'sombra'], [240, 230, 'desierto'], [290, 240, 'desierto'], [296, 200, 'volcan'], [280, 26, 'nieve'], [230, 16, 'nieve'], [120, 30, 'nieve'], [86, 60, 'monte'], [40, 110, 'roca']];
  const COLB = { prado: [121, 184, 90], prado2: [136, 192, 104], bosque: [62, 134, 70], humedal: [92, 164, 120], playa: [226, 210, 152], roca: [146, 140, 124], monte: [124, 140, 96],
    nieve: [232, 240, 246], luz: [228, 210, 122], sombra: [90, 74, 120], desierto: [226, 194, 122], volcan: [122, 60, 44] };
  let anchors = null;
  const ancla = () => anchors || (anchors = Object.entries(BIO).filter(([k]) => REGION.nodes[k]).map(([k, b]) => [SX(REGION.nodes[k].x), SY(REGION.nodes[k].y), b]).concat(EXTRA));
  function bioma(u, v) {
    const jx = (fbm(u / 22, v / 22, 3) - 0.5) * 34, jy = (fbm(u / 22, v / 22, 9) - 0.5) * 34;
    let best = null, bd = 1e9; for (const [x, y, b] of ancla()) { const d = (x - u - jx) ** 2 + (y - v - jy) ** 2; if (d < bd) { bd = d; best = b; } }
    return best;
  }
  const tierra = (u, v) => dentro(u + (fbm(u / 18, v / 18, 21) - 0.5) * 16, v + (fbm(u / 18, v / 18, 27) - 0.5) * 16, COSTA);
  // ---------------------------------------------------------------- fondo pintado (se hace una vez)
  let fondo = null;
  function pintarFondo() {
    const [cv, c] = makeCanvas(MW * K, MH * K);
    const img = c.createImageData(MW * K, MH * K), d = img.data;
    const PW = MW * K, PH = MH * K, land = new Uint8Array(PW * PH);
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) land[py * PW + px] = tierra(px / K, py / K) ? 1 : 0;
    // distancia de cada pixel de agua a la costa (una sola pasada en anchura)
    const dist = new Uint16Array(PW * PH).fill(999), q = new Int32Array(PW * PH); let qh = 0, qt = 0;
    for (let i = 0; i < PW * PH; i++) if (land[i]) { dist[i] = 0; q[qt++] = i; }
    while (qh < qt) { const i = q[qh++], d0 = dist[i]; if (d0 >= 16) continue; const x = i % PW;
      for (const j of [x > 0 ? i - 1 : -1, x < PW - 1 ? i + 1 : -1, i - PW, i + PW]) if (j >= 0 && j < PW * PH && dist[j] > d0 + 1) { dist[j] = d0 + 1; q[qt++] = j; } }
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
      const u = px / K, v = py / K, i = (py * PW + px) * 4; let r, g, b;
      if (!land[py * PW + px]) {
        const n = fbm(u / 30, v / 30, 41), dd = dist[py * PW + px], shallow = dd <= 14, foam = dd <= 3;
        r = 28 + n * 18; g = 74 + n * 26; b = 120 + n * 22;
        if (shallow) { r += 18; g += 40; b += 26; }
        if (foam) { r = 206; g = 232; b = 238; }
        if (!shallow && Math.sin(u * 0.9 + Math.sin(v * 0.35) * 2.2) > 0.94 && hsh(px >> 3, py >> 2, 5) > 0.55) { r += 34; g += 40; b += 36; }   // olas
      } else {
        const bio = bioma(u, v), base = COLB[bio], n = fbm(u / 9, v / 9, 51), n2 = fbm(u / 3, v / 3, 61);
        // relieve: luz desde arriba a la izquierda a partir del ruido
        const e0 = fbm(u / 14, v / 14, 71), ex = fbm((u + 1) / 14, v / 14, 71) - e0, ey = fbm(u / 14, (v + 1) / 14, 71) - e0;
        const relieve = (bio === 'monte' || bio === 'nieve' || bio === 'roca' || bio === 'volcan') ? (-ex - ey) * 260 : (-ex - ey) * 90;
        const k = 0.86 + n * 0.22 + (n2 - 0.5) * 0.08 + relieve * 0.01;
        r = base[0] * k; g = base[1] * k; b = base[2] * k;
        if (py + 1 < PH && !land[(py + 1) * PW + px]) { r *= 0.8; g *= 0.8; b *= 0.8; }   // borde de la costa
        if (bio === 'luz') { const s = hsh(px, py, 9); if (s > 0.996) { r = g = 255; b = 230; } }
      }
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    c.save(); c.scale(K, K); c.imageSmoothingEnabled = true; c.lineCap = 'round'; c.lineJoin = 'round';
    // lago y rios
    c.fillStyle = '#cfe8f0'; c.beginPath(); c.ellipse(LAGO.x, LAGO.y, LAGO.rx + 1.5, LAGO.ry + 1.5, 0, 0, 7); c.fill();
    c.fillStyle = '#3f8fb8'; c.beginPath(); c.ellipse(LAGO.x, LAGO.y, LAGO.rx, LAGO.ry, 0, 0, 7); c.fill();
    c.fillStyle = '#5aaad0'; c.beginPath(); c.ellipse(LAGO.x - 3, LAGO.y - 2, LAGO.rx * 0.6, LAGO.ry * 0.5, 0, 0, 7); c.fill();
    const linea = (pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    for (const R of RIOS) { linea(R, 3.2, '#2a5f8a'); linea(R, 2, '#4f9fd0'); linea(R, 0.7, '#9fd4ef'); }
    c.setLineDash([2, 2]); linea(CAUCE, 1.6, '#b08a50'); c.setLineDash([]);
    // decoracion por bioma (rejilla con algo de azar)
    const deco = [];
    for (let v = 6; v < MH - 4; v += 7) for (let u = 6; u < MW - 4; u += 7) {
      const x = u + (hsh(u, v, 1) - 0.5) * 6, y = v + (hsh(u, v, 2) - 0.5) * 6;
      if (!tierra(x, y) || !tierra(x, y + 4)) continue;
      const nearNode = Object.values(REGION.nodes).some(nd => Math.abs(SX(nd.x) - x) < 9 && Math.abs(SY(nd.y) - y) < 9);
      if (nearNode) continue;
      if ((x - LAGO.x) ** 2 / (LAGO.rx + 4) ** 2 + (y - LAGO.y) ** 2 / (LAGO.ry + 4) ** 2 < 1) continue;
      deco.push([x, y, bioma(x, y), hsh(u, v, 3)]);
    }
    deco.sort((a, b) => a[1] - b[1]);
    for (const [x, y, bio, s] of deco) {
      if (bio === 'bosque' || (bio === 'prado' && s > 0.78) || (bio === 'humedal' && s > 0.6)) arbol(c, x, y, s, '#2f6a3a', '#4f9a52');
      else if (bio === 'sombra') { arbol(c, x, y, s, '#3a2c58', '#6a50a0'); if (s > 0.7) { c.fillStyle = '#b8f0ff'; c.fillRect(x + 2, y + 1, 1, 1); } }
      else if (bio === 'monte' && s > 0.25) monte(c, x, y, s, false);
      else if (bio === 'nieve' && s > 0.2) monte(c, x, y, s, true);
      else if (bio === 'desierto' && s > 0.45) duna(c, x, y, s);
      else if (bio === 'volcan' && s > 0.55) { c.fillStyle = '#3a1a14'; c.fillRect(x - 1, y, 3, 1); c.fillStyle = '#ff7a2a'; c.fillRect(x, y - 1, 1, 1); }
      else if (bio === 'luz' && s > 0.5) { c.fillStyle = 'rgba(255,250,210,0.9)'; c.fillRect(x, y - 2, 1, 5); c.fillRect(x - 2, y, 5, 1); }
      else if (bio === 'playa' && s > 0.7) { c.fillStyle = '#4f8a3a'; c.fillRect(x, y - 3, 1, 4); c.fillStyle = '#3f9a4a'; c.fillRect(x - 2, y - 4, 5, 1); }
      else if ((bio === 'prado' || bio === 'prado2') && s > 0.55) { c.fillStyle = 'rgba(40,90,40,0.5)'; c.fillRect(x, y, 1, 2); c.fillRect(x + 2, y + 1, 1, 1); }
    }
    // hitos del paisaje
    volcan(c, SX(REGION.nodes.crater.x) + 8, SY(REGION.nodes.crater.y) - 4);
    faro(c, SX(REGION.nodes.patio.x) + 9, SY(REGION.nodes.patio.y) - 2);
    // brillo del Alba y niebla del Soto
    let gr = c.createRadialGradient(SX(222), 140, 2, SX(222), 140, 34); gr.addColorStop(0, 'rgba(255,240,170,0.55)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = gr; c.fillRect(SX(222) - 40, 100, 80, 80);
    gr = c.createRadialGradient(SX(304), 140, 2, SX(304), 140, 36); gr.addColorStop(0, 'rgba(60,40,100,0.45)'); gr.addColorStop(1, 'rgba(60,40,100,0)'); c.fillStyle = gr; c.fillRect(SX(304) - 40, 100, 80, 80);
    // rosa de los vientos y un barco
    rosa(c, 24, 30, 15);
    barco(c, 22, 210); barco(c, 300, 260, true);
    c.restore();
    return cv;
  }
  function arbol(c, x, y, s, osc, cla) {
    c.fillStyle = '#4a3020'; c.fillRect(x - 0.5, y, 1, 2);
    c.fillStyle = osc; c.beginPath(); c.arc(x, y - 1.5, 2.6 + s * 0.8, 0, 7); c.fill();
    c.fillStyle = cla; c.beginPath(); c.arc(x - 0.8, y - 2.4, 1.3 + s * 0.5, 0, 7); c.fill();
  }
  function monte(c, x, y, s, nieve) {
    const h = 6 + s * 6, w = 5 + s * 4;
    c.fillStyle = nieve ? '#9aa8b8' : '#7a7a6a'; c.beginPath(); c.moveTo(x - w, y + 2); c.lineTo(x, y + 2 - h); c.lineTo(x + w, y + 2); c.closePath(); c.fill();
    c.fillStyle = nieve ? '#c8d4e0' : '#a09a84'; c.beginPath(); c.moveTo(x - w, y + 2); c.lineTo(x, y + 2 - h); c.lineTo(x + 0.5, y + 2); c.closePath(); c.fill();
    if (nieve || s > 0.75) { c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x - w * 0.38, y + 2 - h * 0.62); c.lineTo(x, y + 2 - h); c.lineTo(x + w * 0.38, y + 2 - h * 0.62); c.lineTo(x + w * 0.12, y + 2 - h * 0.55); c.lineTo(x - w * 0.1, y + 2 - h * 0.66); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(30,30,40,0.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x - w, y + 2); c.lineTo(x, y + 2 - h); c.lineTo(x + w, y + 2); c.stroke();
  }
  function duna(c, x, y, s) { c.strokeStyle = 'rgba(160,110,50,0.7)'; c.lineWidth = 0.8; c.beginPath(); c.arc(x, y + 3, 3 + s * 2, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  function volcan(c, x, y) {
    c.fillStyle = '#4a2418'; c.beginPath(); c.moveTo(x - 13, y + 8); c.lineTo(x - 4, y - 7); c.lineTo(x + 4, y - 7); c.lineTo(x + 13, y + 8); c.closePath(); c.fill();
    c.fillStyle = '#6a3424'; c.beginPath(); c.moveTo(x - 13, y + 8); c.lineTo(x - 4, y - 7); c.lineTo(x, y - 7); c.lineTo(x - 2, y + 8); c.closePath(); c.fill();
    c.fillStyle = '#ff6a1a'; c.fillRect(x - 4, y - 8, 8, 2); c.fillStyle = '#ffd04a'; c.fillRect(x - 2, y - 8, 4, 1);
    c.strokeStyle = '#ff7a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y - 6); c.lineTo(x + 5, y + 1); c.lineTo(x + 4, y + 7); c.stroke();
    c.fillStyle = 'rgba(80,70,70,0.55)'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + 2 + k * 2.5, y - 12 - k * 4, 2.5 + k, 0, 7); c.fill(); }
  }
  function faro(c, x, y) {
    c.fillStyle = 'rgba(255,240,160,0.35)'; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 26, y - 18); c.lineTo(x + 26, y - 2); c.closePath(); c.fill();
    c.fillStyle = '#f4f1de'; c.fillRect(x - 2, y - 8, 4, 10); c.fillStyle = '#c8402a'; c.fillRect(x - 2, y - 5, 4, 2); c.fillRect(x - 2, y - 1, 4, 2);
    c.fillStyle = '#ffd166'; c.fillRect(x - 1.5, y - 11, 3, 3); c.fillStyle = '#3a2a30'; c.fillRect(x - 2.5, y - 12, 5, 1);
  }
  function rosa(c, x, y, r) {
    c.fillStyle = 'rgba(240,230,200,0.85)'; c.beginPath(); c.arc(x, y, r * 0.55, 0, 7); c.fill();
    c.strokeStyle = '#6a5030'; c.lineWidth = 0.6; c.beginPath(); c.arc(x, y, r * 0.55, 0, 7); c.stroke();
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 - Math.PI / 2, L = k % 2 ? r * 0.6 : r, ax = Math.cos(a), ay = Math.sin(a), bx = -ay, by = ax, w = k % 2 ? 1.6 : 2.6;
      c.fillStyle = k === 0 ? '#c8402a' : k % 2 ? '#a08860' : '#3a2a20'; c.beginPath(); c.moveTo(x + ax * L, y + ay * L); c.lineTo(x + bx * w, y + by * w); c.lineTo(x - bx * w, y - by * w); c.closePath(); c.fill();
    }
    c.fillStyle = '#f4f1de'; c.font = 'bold 6px monospace'; c.textAlign = 'center'; c.fillText('N', x, y - r - 1.5);
  }
  function barco(c, x, y, flip) {
    const f = flip ? -1 : 1;
    c.fillStyle = '#5a3a24'; c.beginPath(); c.moveTo(x - 5 * f, y); c.lineTo(x + 5 * f, y); c.lineTo(x + 3 * f, y + 2.5); c.lineTo(x - 3 * f, y + 2.5); c.closePath(); c.fill();
    c.fillStyle = '#f4f1de'; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 4 * f, y - 1); c.lineTo(x, y - 1); c.closePath(); c.fill();
    c.fillStyle = '#3a2a20'; c.fillRect(x - 0.3, y - 8, 0.8, 8);
  }
  // ---------------------------------------------------------------- iconos de los lugares
  function icono(c, k, nd, X, Y, v) {
    const t = nd.t, gris = !v;
    const col = (a, b) => gris ? b : a;
    c.save();
    if (t === 'ciudad') {
      c.fillStyle = '#1b1424'; c.fillRect(X - 8, Y - 7, 16, 13);
      c.fillStyle = col('#e8dcc0', '#7a7488'); c.fillRect(X - 7, Y - 3, 14, 8);
      c.fillStyle = col('#c8603a', '#5a5468'); c.fillRect(X - 7, Y - 6, 4, 3); c.fillRect(X + 3, Y - 6, 4, 3); c.fillRect(X - 2, Y - 9, 4, 6);
      c.fillStyle = col('#3a5bd9', '#4a4458'); c.fillRect(X - 1, Y + 1, 2, 4);
      c.fillStyle = col('#ffd166', '#6a6478'); c.fillRect(X - 5, Y - 1, 1, 1); c.fillRect(X + 4, Y - 1, 1, 1);
    } else if (t === 'pueblo') {
      c.fillStyle = '#1b1424'; c.beginPath(); c.moveTo(X - 7, Y - 1); c.lineTo(X, Y - 8); c.lineTo(X + 7, Y - 1); c.lineTo(X + 6, Y + 5); c.lineTo(X - 6, Y + 5); c.closePath(); c.fill();
      c.fillStyle = col('#f0e4c8', '#7a7488'); c.fillRect(X - 5, Y - 1, 10, 5);
      c.fillStyle = col('#d0503a', '#5a5468'); c.beginPath(); c.moveTo(X - 6, Y - 1); c.lineTo(X, Y - 7); c.lineTo(X + 6, Y - 1); c.closePath(); c.fill();
      c.fillStyle = col('#6a3a24', '#4a4458'); c.fillRect(X - 1, Y + 1, 2, 3);
    } else if (t === 'region') {
      c.fillStyle = '#1b1424'; c.beginPath(); c.arc(X, Y, 7, 0, 7); c.fill();
      c.fillStyle = col('#7cf29a', '#5a5468'); c.beginPath(); c.arc(X, Y, 6, 0, 7); c.fill();
      c.fillStyle = col('#ffd166', '#6a6478'); c.fillRect(X - 6, Y - 0.5, 12, 1); c.fillRect(X - 0.5, Y - 6, 1, 12);
      c.fillStyle = col('#5ee0ff', '#7a7488'); c.beginPath(); c.arc(X, Y, 2, 0, 7); c.fill();
    } else if (t === 'cueva') {
      c.fillStyle = '#1b1424'; c.beginPath(); c.arc(X, Y + 2, 6, Math.PI, 0); c.lineTo(X + 6, Y + 4); c.lineTo(X - 6, Y + 4); c.closePath(); c.fill();
      c.fillStyle = col('#8a7a6a', '#5a5468'); c.beginPath(); c.arc(X, Y + 2, 5, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = '#120c18'; c.beginPath(); c.arc(X, Y + 3, 2.6, Math.PI, 0); c.closePath(); c.fill();
    } else if (t === 'liga') {   // el palacio de la Liga: cupula dorada y corona
      c.fillStyle = '#1b1424'; c.fillRect(X - 10, Y - 6, 20, 12); c.beginPath(); c.arc(X, Y - 6, 7, Math.PI, 0); c.fill();
      c.fillStyle = col('#f4eedd', '#7a7488'); c.fillRect(X - 9, Y - 4, 18, 9);
      c.fillStyle = col('#ffd166', '#6a6478'); c.beginPath(); c.arc(X, Y - 5, 5.5, Math.PI, 0); c.fill(); c.fillRect(X - 9, Y - 5, 18, 1.5);
      c.fillStyle = col('#c8a040', '#5a5468'); for (const px of [-7, -4, 4, 7]) c.fillRect(X + px - 0.5, Y - 3, 1.2, 7);
      c.fillStyle = col('#9a1626', '#4a4458'); c.fillRect(X - 1.5, Y + 1, 3, 4);
      if (!gris) { c.fillStyle = '#ffd166'; c.beginPath(); c.moveTo(X - 3, Y - 12); c.lineTo(X - 3, Y - 15); c.lineTo(X - 1.5, Y - 13.5); c.lineTo(X, Y - 16); c.lineTo(X + 1.5, Y - 13.5); c.lineTo(X + 3, Y - 15); c.lineTo(X + 3, Y - 12); c.closePath(); c.fill(); }
    } else if (t === 'mazmorra') {
      c.fillStyle = '#1b1424'; c.fillRect(X - 5, Y - 7, 10, 12);
      c.fillStyle = col('#a874ff', '#5a5468'); c.fillRect(X - 4, Y - 6, 8, 10);
      c.fillStyle = '#1b1424'; c.fillRect(X - 4, Y - 7, 2, 2); c.fillRect(X - 1, Y - 7, 2, 2); c.fillRect(X + 2, Y - 7, 2, 2); c.fillRect(X - 1, Y, 2, 4);
    } else {   // ruta
      c.fillStyle = '#1b1424'; c.beginPath(); c.arc(X, Y, 3.6, 0, 7); c.fill();
      c.fillStyle = col('#f4e4b8', '#6a6478'); c.beginPath(); c.arc(X, Y, 2.6, 0, 7); c.fill();
    }
    if (gris) { Font.center(c, '?', X, Y - 3, '#d8d0e8'); }
    c.restore();
  }
  // ---------------------------------------------------------------- donde se aterriza en cada zona
  function llegada(k) {
    const t = TRAVEL.find(o => o.map === k); if (t) return { x: t.x, y: t.y };
    for (const m of Object.values(MAPS)) for (const w of (m.warps || []).concat(m.doors || [])) if (w.to === k && w.tx != null && (!w.cond || w.cond())) return { x: w.tx, y: w.ty };
    return null;
  }
  const puedeVolar = () => Game.save && Game.save.st >= 10 && !(World.map && World.map.noMenu) && !(World.map && World.map.indoor && !(typeof INTERIORS !== 'undefined' && INTERIORS[World.mapId]));
  // ---------------------------------------------------------------- escena
  window.MapScene = MapScene = class {
    constructor() {
      this.t = 0; this.cur = nodeOf(World.mapId);
      if (!fondo) fondo = pintarFondo();
      const V = sx().visited;
      this.dest = Object.keys(REGION.nodes).filter(k => V[k] && MAPS[k] && llegada(k));
      this.i = Math.max(0, this.dest.indexOf(this.cur)); this.top = 0;
      this.niebla = this.pintarNiebla();
    }
    seen(k) { const N = REGION.nodes, V = sx().visited, nd = N[k]; if (nd.secret && !V[k]) return false; return V[k] || REGION.links.some(([a, b]) => (a === k && V[b]) || (b === k && V[a])); }
    pintarNiebla() {
      const [cv, c] = makeCanvas(MW * K, MH * K), N = REGION.nodes, ks = Object.keys(N);
      c.scale(K, K); c.imageSmoothingEnabled = true;
      for (let v = 0; v < MH; v += 5) for (let u = 0; u < MW; u += 5) {
        let best = null, bd = 1e9; for (const k of ks) { const d = (SX(N[k].x) - u) ** 2 + (SY(N[k].y) - v) ** 2; if (d < bd) { bd = d; best = k; } }
        if (this.seen(best) || bd > 9000) continue;
        const s = hsh(u, v, 77);
        c.fillStyle = 'rgba(236,238,246,' + (0.55 + s * 0.3) + ')'; c.beginPath(); c.arc(u + (s - 0.5) * 3, v, 4.5 + s * 3, 0, 7); c.fill();
        c.fillStyle = 'rgba(200,206,222,0.35)'; c.beginPath(); c.arc(u + 2, v + 2, 3 + s * 2, 0, 7); c.fill();
      }
      return cv;
    }
    update(dt) {
      this.t += dt;
      if (this.busy) return;
      if (Input.btn('b') || Input.btn('menu')) { sfx('back'); Scenes.pop(); return; }
      const n = this.dest.length;
      if (n) {
        if (Input.rep('down')) { this.i = (this.i + 1) % n; sfx('cursor'); }
        if (Input.rep('up')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
        if (Input.btn('a')) return this.volar(this.dest[this.i]);
        if (Input.mouse.click) {
          const mx = Input.mouse.x, my = Input.mouse.y;
          // clic en la lista o en un lugar del mapa
          for (let r = 0; r < 9; r++) { const k = this.top + r; if (k < n && Input.hit(322, 120 + r * 12 - 2, 148, 12)) { if (this.i === k) return this.volar(this.dest[k]); this.i = k; sfx('cursor'); return; } }
          let best = -1, bd = 120; this.dest.forEach((k, j) => { const nd = REGION.nodes[k], d = (SX(nd.x) - mx) ** 2 + (SY(nd.y) - my) ** 2; if (d < bd) { bd = d; best = j; } });
          if (best >= 0) { if (this.i === best) return this.volar(this.dest[best]); this.i = best; sfx('cursor'); }
        }
      }
      this.top = clamp(this.top, this.i - 8, this.i);
    }
    async volar(k) {
      this.busy = true;
      const nd = REGION.nodes[k];
      if (!puedeVolar()) { sfx('error'); Toast.show(Game.save.st < 10 ? 'Todavía no puedes volar' : 'Sal al exterior para volar', COL.bad); this.busy = false; return; }
      if (k === this.cur) { Toast.show('Ya estás aquí', COL.dim); this.busy = false; return; }
      const r = await G.ask('', '¿Volar a ' + nd.n + '?', ['Volar', 'No']);
      if (r !== 0) { this.busy = false; return; }
      const a = llegada(k);
      Scenes.pop();
      await Scenes.run(new VueloScene(nd.n));
      World.warp(k, a.x, a.y, 'down');
      this.busy = false;
    }
    draw(c) {
      c.fillStyle = '#120c1e'; c.fillRect(0, 0, W, H);
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(fondo, 0, 0, MW, MH);
      // nubes de lo que aun no conoces (se mueven un poco)
      c.globalAlpha = 0.95; c.drawImage(this.niebla, Math.sin(this.t * 0.5) * 1.5, 0, MW, MH); c.globalAlpha = 1;
      c.restore();
      const N = REGION.nodes, V = sx().visited, tg = mainTarget(), tn = tg ? nodeOf(tg.map) : null;
      // caminos
      c.save(); c.lineCap = 'round';
      for (const [a, b] of REGION.links) {
        if (!this.seen(a) || !this.seen(b)) continue;
        const x1 = SX(N[a].x), y1 = SY(N[a].y), x2 = SX(N[b].x), y2 = SY(N[b].y), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, L = Math.hypot(x2 - x1, y2 - y1) || 1, o = (hsh(N[a].x, N[b].y, 4) - 0.5) * L * 0.25;
        const cx = mx - (y2 - y1) / L * o, cy = my + (x2 - x1) / L * o, ok = V[a] && V[b];
        c.strokeStyle = 'rgba(40,24,16,0.65)'; c.lineWidth = 3; c.setLineDash([]); c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke();
        c.strokeStyle = ok ? '#f0d8a0' : '#9a9080'; c.lineWidth = 1.6; c.setLineDash(ok ? [] : [2, 2]); c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(cx, cy, x2, y2); c.stroke();
      }
      c.setLineDash([]); c.restore();
      // lugares
      const sel = this.dest[this.i];
      for (const [k, nd] of Object.entries(N)) {
        if (!this.seen(k)) continue;
        const X = SX(nd.x), Y = SY(nd.y), v = V[k];
        icono(c, k, nd, X, Y, v);
        if (typeof GYMS !== 'undefined' && v) { const gy = GYMS.find(g => nodeOf(g.host) === k); if (gy) { c.fillStyle = '#1b1424'; c.beginPath(); c.arc(X + 8, Y - 7, 3.6, 0, 7); c.fill(); c.fillStyle = hasMedal(gy.id) ? gy.col : '#4a4458'; c.beginPath(); c.arc(X + 8, Y - 7, 2.6, 0, 7); c.fill(); } }
      }
      // etiquetas: pueblos, ciudades, la zona central, donde estas, el objetivo y el destino elegido
      for (const [k, nd] of Object.entries(N)) {
        if (!this.seen(k) || !V[k]) continue;
        const big = nd.t === 'pueblo' || nd.t === 'ciudad' || nd.t === 'region' || nd.t === 'liga';
        if (!(big || k === this.cur || k === tn || k === sel)) continue;
        const X = SX(nd.x), Y = SY(nd.y), lab = nd.n, lw = Font.width(lab), pos = LAB[k] || nd.lab;
        let lx = pos === 'l' || X + 10 + lw > MW - 4 ? X - 10 - lw : X + 10, ly = Y - 4;
        if (pos === 'b') { lx = clamp(X - lw / 2, 4, MW - 4 - lw); ly = Y + 9; }
        c.fillStyle = k === sel ? 'rgba(255,140,66,0.85)' : 'rgba(18,12,30,0.62)'; c.fillRect(lx - 2, ly - 2, lw + 4, 10);
        Font.draw(c, lab, lx, ly, '#ffffff');
      }
      // destino elegido, objetivo y tu posicion
      if (sel && N[sel]) { const X = SX(N[sel].x), Y = SY(N[sel].y), p = 1 + Math.sin(this.t * 8) * 0.5; c.strokeStyle = '#ff8c42'; c.lineWidth = 1.5; c.strokeRect(X - 10 - p, Y - 10 - p, 20 + p * 2, 20 + p * 2); }
      if (tn && N[tn]) { const X = SX(N[tn].x), Y = SY(N[tn].y) - 12 - Math.abs(Math.sin(this.t * 4)) * 3; c.fillStyle = '#1b1424'; c.beginPath(); c.moveTo(X, Y + 5); c.lineTo(X - 5, Y - 3); c.lineTo(X + 5, Y - 3); c.closePath(); c.fill(); c.fillStyle = '#ffd166'; c.beginPath(); c.moveTo(X, Y + 3); c.lineTo(X - 3.5, Y - 2); c.lineTo(X + 3.5, Y - 2); c.closePath(); c.fill(); }
      if (this.cur && N[this.cur]) {
        const X = SX(N[this.cur].x), Y = SY(N[this.cur].y), k2 = (this.t * 1.5) % 1;
        c.strokeStyle = 'rgba(94,224,255,' + (1 - k2) + ')'; c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, 6 + k2 * 10, 0, 7); c.stroke();
        c.fillStyle = '#1b1424'; c.beginPath(); c.arc(X, Y - 11, 4.5, 0, 7); c.fill(); c.fillStyle = '#5ee0ff'; c.beginPath(); c.arc(X, Y - 11, 3.4, 0, 7); c.fill();
        c.fillStyle = '#1b1424'; c.beginPath(); c.moveTo(X - 2.5, Y - 8); c.lineTo(X + 2.5, Y - 8); c.lineTo(X, Y - 4); c.closePath(); c.fill();
        Font.center(c, 'TÚ', X, Y - 14, '#1b1424');
      }
      marco(c);
      this.panel(c, N, V, tg, tn);
    }
    panel(c, N, V, tg, tn) {
      drawBox(c, 318, 6, 156, 258, 'gold');
      Font.draw(c, 'MAPA DE EQUIA', 328, 14, COL.hi, COL.shadow);
      Font.draw(c, 'Estás en:', 328, 28, COL.dim); Font.wrap(this.cur ? N[this.cur].n : World.map.name, 136).slice(0, 1).forEach(l => Font.draw(c, l, 328, 38, '#5ee0ff'));
      if (tg) { Font.draw(c, 'Objetivo:', 328, 52, COL.dim); Font.wrap(tg.n, 136).slice(0, 2).forEach((l, i) => Font.draw(c, l, 328, 62 + i * 10, '#ffd166')); }
      Font.draw(c, 'Visitados: ' + Object.keys(N).filter(k => V[k]).length + '/' + Object.keys(N).length, 328, 88, COL.dim);
      Font.draw(c, 'VOLAR A', 328, 104, COL.accent, COL.shadow);
      if (!this.dest.length) { Font.wrap('Visita zonas para poder volar a ellas.', 136).forEach((l, i) => Font.draw(c, l, 328, 120 + i * 10, COL.dim)); return; }
      for (let r = 0; r < 9; r++) {
        const k = this.top + r; if (k >= this.dest.length) break;
        const id = this.dest[k], nd = N[id], y = 120 + r * 12, s = k === this.i;
        if (s) { c.fillStyle = 'rgba(255,140,66,0.3)'; c.fillRect(322, y - 3, 148, 12); }
        icono(c, id, nd, 330, y + 3, true);
        Font.draw(c, Font.fit(nd.n, 120), 340, y, s ? COL.hi : id === this.cur ? '#5ee0ff' : COL.text, s ? COL.shadow : null);
      }
      if (this.top > 0) Font.right(c, '▲', 468, 108, COL.dim);
      if (this.top + 9 < this.dest.length) Font.right(c, '▼', 468, 226, COL.dim);
      Font.draw(c, puedeVolar() ? 'A: volar   B: salir' : 'Sal al exterior para volar', 328, 242, puedeVolar() ? COL.dim : '#ffb347');
      Font.draw(c, 'Clic: elegir / volar', 328, 252, COL.dim);
    }
  };
  // marco decorado del mapa
  function marco(c) {
    c.save();
    c.strokeStyle = '#2a1a10'; c.lineWidth = 4; c.strokeRect(2, 2, MW - 4, MH - 4);
    c.strokeStyle = '#c8a060'; c.lineWidth = 2; c.strokeRect(2, 2, MW - 4, MH - 4);
    c.strokeStyle = '#6a4a28'; c.lineWidth = 0.8; c.strokeRect(5, 5, MW - 10, MH - 10);
    for (const [x, y] of [[3, 3], [MW - 3, 3], [3, MH - 3], [MW - 3, MH - 3]]) {
      c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.fillStyle = '#e8c070'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); c.fillStyle = '#c8402a'; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill();
    }
    c.restore();
  }
  // ---------------------------------------------------------------- el vuelo (transicion corta)
  class VueloScene {
    constructor(dest) { this.dest = dest; this.t = 0; this.lead = Game.save.team.find(e => e.hp > 0) || Game.save.team[0]; sfx('whoosh'); }
    update(dt) { this.t += dt; if (this.t > 1.5) Scenes.pop(); }
    draw(c) {
      const t = this.t, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a6ab8'); g.addColorStop(1, '#a8d4f0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 14; k++) { const s = hsh(k, 3, 8), x = ((s * 900 - t * (180 + s * 220)) % (W + 120) + W + 120) % (W + 120) - 60, y = 20 + hsh(k, 4, 8) * 220, r = 10 + s * 18;
        c.fillStyle = 'rgba(255,255,255,' + (0.55 + s * 0.35) + ')'; c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r * 0.9, y + 3, r * 0.75, 0, 7); c.arc(x - r * 0.8, y + 4, r * 0.6, 0, 7); c.fill(); }
      if (this.lead) drawEcoFit(c, this.lead, W / 2 - 40 + Math.sin(t * 3) * 6, H / 2 - 44 + Math.sin(t * 5) * 5, 80, 70);
      const a = Math.min(1, t * 3, (1.5 - t) * 3); c.globalAlpha = Math.max(0, a);
      drawBox(c, W / 2 - 110, H - 46, 220, 26, 'gold'); Font.center(c, 'Volando a ' + this.dest + '...', W / 2, H - 37, COL.hi, COL.shadow);
      c.globalAlpha = 1;
      const f = t < 0.25 ? 1 - t / 0.25 : t > 1.25 ? (t - 1.25) / 0.25 : 0; if (f > 0) { c.fillStyle = 'rgba(0,0,0,' + f + ')'; c.fillRect(0, 0, W, H); }
    }
  }
  window.VueloScene = VueloScene;
  MapScene.llegada = llegada;   // (para comprobar los puntos de aterrizaje)
})();
