'use strict';
// =====================================================================
//  MINIMAPA (arriba a la derecha): la zona que te rodea, se desplaza contigo.
//  Marca: tu posicion (parpadea), entrenadores que te esperan (rojo), objetos (amarillo),
//  salidas (blanco) y gimnasios (color de su tipo).
// =====================================================================
const Minimap = {
  cache: {}, BW: 84, BH: 56, S: 2,
  base(Wd) {
    const m = Wd.map, rows = Wd.tiles.map(r => r.join('')), key = Wd.mapId + '|' + rows.join('').length + ':' + rows.join('').split('').reduce((a, c, i) => (a * 31 + c.charCodeAt(0) * (i % 5 + 1)) | 0, 3);
    if (this.cache[key]) return this.cache[key];
    const T = THEMES[m.theme] || THEMES.verde, h = rows.length, w = rows[0].length;
    const [cv, x] = makeCanvas(w, h), d = x.createImageData(w, h);
    const hx = s => s ? [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)] : [90, 90, 90];
    const bio = m.biomeData ? m.biomeData.bio : null;
    const BIO = { L: [214, 190, 100], S: [62, 48, 92], A: [226, 194, 140], F: [70, 48, 42], C: [176, 172, 190] };
    const ground = (xx, yy) => bio ? BIO[bio[yy][xx]] : hx(T.g1);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const ch = rows[yy][xx]; let col;
      if (ch === '#' || ch === 'T') col = bio ? BIO[bio[yy][xx]].map(v => v * 0.55) : hx(T.tr0 || T.g0).map(v => v * 0.8);
      else if (ch === '~' || ch === 'V') col = hx(T.w1);
      else if (ch === 'b' || ch === 'B') col = [160, 120, 80];
      else if (ch === 'L') col = [235, 96, 30];
      else if ('=^_ODM'.includes(ch)) col = bio ? BIO[bio[yy][xx]].map(v => Math.min(255, v * 1.25 + 20)) : hx(T.d2 || T.d1);
      else if ('RPHwk'.includes(ch)) col = hx(T.roof || '#c2541f');
      else if (ch === 'C' || ch === 'X' || ch === 'Y') col = hx(T.r0 || '#666').map(v => v * 0.8);
      else if (ch === ',') col = ground(xx, yy).map(v => v * 0.78);
      else if (ch === 's') col = [232, 206, 150];
      else if (ch === 'm' || ch === 'c') col = hx(T.d1 || T.c1);
      else if (ch === ' ') col = [0, 0, 0];
      else if (SOLID.has(ch)) col = [96, 92, 104];
      else col = ground(xx, yy);
      const j = (yy * w + xx) * 4; d.data[j] = col[0]; d.data[j + 1] = col[1]; d.data[j + 2] = col[2]; d.data[j + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    return (this.cache[key] = { cv, w, h });
  },
  draw(c, Wd) {
    if (!Wd.map || Wd.map.indoor || Wd.map.noMinimap) return;
    const B = this.base(Wd), S = B.w <= 40 && B.h <= 28 ? 3 : 2, BW = this.BW, BH = this.BH;
    const X0 = W - BW - 6, Y0 = 6, p = Wd.player;
    // ventana centrada en el jugador (sin salirse del mapa)
    const vw = BW / S, vh = BH / S;
    const fx = p.px / TS + 0.5, fy = p.py / TS + 0.5;
    const ox = B.w <= vw ? (B.w - vw) / 2 : clamp(fx - vw / 2, 0, B.w - vw), oy = B.h <= vh ? (B.h - vh) / 2 : clamp(fy - vh / 2, 0, B.h - vh);
    c.save();
    c.fillStyle = 'rgba(12,10,22,0.78)'; c.fillRect(X0 - 3, Y0 - 3, BW + 6, BH + 6);
    c.fillStyle = '#d4af37'; c.fillRect(X0 - 3, Y0 - 3, BW + 6, 1); c.fillRect(X0 - 3, Y0 + BH + 2, BW + 6, 1); c.fillRect(X0 - 3, Y0 - 3, 1, BH + 6); c.fillRect(X0 + BW + 2, Y0 - 3, 1, BH + 6);
    c.beginPath(); c.rect(X0, Y0, BW, BH); c.clip();
    c.imageSmoothingEnabled = false;
    c.drawImage(B.cv, X0 - ox * S, Y0 - oy * S, B.w * S, B.h * S);
    const at = (tx, ty) => [Math.round(X0 + (tx + 0.5 - ox) * S), Math.round(Y0 + (ty + 0.5 - oy) * S)];
    const dot = (tx, ty, col, r = 1) => { const [x, y] = at(tx, ty); c.fillStyle = col; c.fillRect(x - r, y - r, r * 2, r * 2); };
    // salidas y puertas
    for (const w of Wd.map.warps || []) dot(w.x, w.y, '#ffffff');
    for (const d of Wd.map.doors || []) if (d.to) dot(d.x, d.y, '#ffffff');
    // gimnasios
    if (typeof GYMS !== 'undefined') for (const g of GYMS) if (g.host === Wd.mapId) { const [x, y] = at(g.door[0], g.door[1] - 1); c.fillStyle = '#1a1424'; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = g.col; c.fillRect(x - 2, y - 2, 4, 4); }
    // objetos y entrenadores
    for (const n of Wd.npcs) {
      if (n.def.kind === 'item') dot(n.x, n.y, '#ffd166');
      else if (n.def.trainer && !Game.flag(n.def.trainer.flag)) dot(n.x, n.y, '#ff4d5e');
    }
    // objetivo de la historia y de tus misiones (estrella discreta que parpadea)
    if (this.extraMarks) for (const mk of this.extraMarks(Wd)) {
      const [x, y] = at(mk.x, mk.y), on = Math.floor(G.time * 2) % 2 === 0;
      c.fillStyle = '#1a1424'; c.fillRect(x - 2, y - 3, 5, 7); c.fillRect(x - 3, y - 2, 7, 5);
      c.fillStyle = on ? mk.col : '#ffffff'; c.fillRect(x - 1, y - 2, 3, 5); c.fillRect(x - 2, y - 1, 5, 3);
    }
    // tu
    const [px, py] = at(p.px / TS, p.py / TS);
    if (Math.floor(G.time * 3) % 2 === 0) { c.fillStyle = '#1a1424'; c.fillRect(px - 2, py - 2, 4, 4); }
    c.fillStyle = '#5ee0ff'; c.fillRect(px - 1, py - 1, 2, 2);
    c.restore();
  },
};
