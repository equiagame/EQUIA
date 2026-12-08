'use strict';
// =====================================================================
//  Graficos: generador de ecos, personajes, tiles, fondos, iconos
// =====================================================================
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

// --------------------------------------------------------- color
function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbToHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 1); l = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
function rgbToLab(r, g, b) {
  const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const R = lin(r), G2 = lin(g), B = lin(b);
  const X = (R * 0.4124 + G2 * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G2 * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G2 * 0.1192 + B * 0.9505) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const fx = f(X), fy = f(Y), fz = f(Z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
function hueToward(h, target, amt) { let d = ((target - h + 540) % 360) - 180; return h + clamp(d, -amt, amt); }
const _toneCache = {};
function tones(hex) {
  if (_toneCache[hex]) return _toneCache[hex];
  const [h, s, l] = rgbToHsl(...hexToRgb(hex));
  const t = [
    hslToHex(hueToward(h, 250, 14), Math.min(1, s * 1.05 + 0.05), l * 0.62),
    hex,
    hslToHex(hueToward(h, 55, 8), s, Math.min(0.94, l + 0.11)),
    hslToHex(hueToward(h, 55, 12), s * 0.9, Math.min(0.97, l + 0.22)),
  ];
  t.outline = hslToHex(hueToward(h, 260, 25), Math.min(1, s * 0.8 + 0.1), Math.max(0.07, l * 0.28));
  return (_toneCache[hex] = t);
}
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }

// --------------------------------------------------------- generador de ecos
const ECO_N = 48;
const EcoGen = {
  cache: new Map(),
  get(parts, el, stage) {
    const key = JSON.stringify(parts) + el + stage;
    let r = this.cache.get(key);
    if (!r) { r = this.build(parts, el, stage); this.cache.set(key, r); }
    return r;
  },
  sprite(e) {
    const id = e.sprite || (e.species && SPECIES[e.species] && SPECIES[e.species].sprite);
    if (id) { const s = SpriteImg.get(id, e.stage || 1, e.colors); if (s) return s; }
    let P = e.parts;
    if (e.colors && (e.colors.c1 || e.colors.c2 || e.colors.c3)) {
      P = Object.assign({}, P);
      if (e.colors.c1) P.c1 = e.colors.c1; if (e.colors.c2) P.c2 = e.colors.c2; if (e.colors.c3) P.c3 = e.colors.c3;
    }
    return this.get(P, e.el, e.stage);
  },
  build(P, el, stage) {
    const N = ECO_N;
    const lab = new Int8Array(N * N), shd = new Int8Array(N * N), part = new Int8Array(N * N);
    const k = [0.62, 0.82, 1.0][stage - 1];
    const cx = N / 2, gy = N - 3;
    const I = (x, y) => y * N + x;
    const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
    const put = (x, y, l, s, p) => { if (!inb(x, y)) return; const i = I(x, y); lab[i] = l; shd[i] = s; part[i] = p; };
    const shadeOf = (nx, ny) => {
      const r2 = nx * nx + ny * ny, nz = Math.sqrt(Math.max(0, 1 - r2));
      const d = -0.45 * nx - 0.6 * ny + 0.66 * nz;
      return d > 0.84 ? 3 : d > 0.52 ? 2 : d > 0.12 ? 1 : 0;
    };
    // elipse (opcionalmente rotada y espejada)
    const ell = (ex, ey, rx, ry, l, p, o = {}) => {
      const draw = (ccx, rot) => {
        const R = Math.max(rx, ry) + 1, cs = Math.cos(rot), sn = Math.sin(rot);
        for (let y = Math.floor(ey - R); y <= Math.ceil(ey + R); y++) for (let x = Math.floor(ccx - R); x <= Math.ceil(ccx + R); x++) {
          const dx = x + 0.5 - ccx, dy = y + 0.5 - ey;
          const u = (dx * cs + dy * sn) / rx, v = (-dx * sn + dy * cs) / ry;
          if (u * u + v * v <= 1) {
            if (o.only && (!inb(x, y) || !o.only(lab[I(x, y)], part[I(x, y)]))) continue;
            put(x, y, l, o.flat != null ? o.flat : shadeOf(dx / rx, dy / ry), p);
          }
        }
      };
      draw(ex, o.rot || 0);
      if (o.mirror) draw(N - ex, -(o.rot || 0));
    };
    const tri = (pts, l, p, o = {}) => {
      const draw = ps => {
        const xs = ps.map(q => q[0]), ys = ps.map(q => q[1]);
        const [a, b, c] = ps;
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++)
          for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
            const px = x + 0.5, py = y + 0.5;
            const w0 = (b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1]);
            const w1 = (c[0] - b[0]) * (py - b[1]) - (px - b[0]) * (c[1] - b[1]);
            const w2 = (a[0] - c[0]) * (py - c[1]) - (px - c[0]) * (a[1] - c[1]);
            if (area > 0 ? (w0 >= 0 && w1 >= 0 && w2 >= 0) : (w0 <= 0 && w1 <= 0 && w2 <= 0)) put(x, y, l, o.flat != null ? o.flat : 1, p);
          }
      };
      draw(pts);
      if (o.mirror) draw(pts.map(q => [N - q[0], q[1]]));
    };
    const line = (x1, y1, x2, y2, th, l, p, o = {}) => {
      const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2) + 1;
      for (let i = 0; i <= n; i++) { const t = i / n; ell(lerp(x1, x2, t), lerp(y1, y2, t), th, th, l, p, { flat: o.flat != null ? o.flat : 1, mirror: o.mirror }); }
    };
    const dot = (x, y, l, s = 1, p = 6, mirror = false) => { put(Math.floor(x), Math.floor(y), l, s, p); if (mirror) put(N - 1 - Math.floor(x), Math.floor(y), l, s, p); };

    // --- geometria del cuerpo
    const B = P.body;
    let body, head;
    if (B === 'bola') { body = { x: cx, y: gy - 11.5 * k, rx: 13 * k, ry: 11.5 * k }; head = { x: cx, y: gy - 13 * k, rx: 12.5 * k, ry: 11 * k, eyeY: gy - 14 * k }; }
    else if (B === 'bestia') { body = { x: cx, y: gy - 9 * k, rx: 11 * k, ry: 7.5 * k }; head = { x: cx, y: gy - 19.5 * k, rx: 9.5 * k, ry: 8 * k, eyeY: gy - 21 * k }; }
    else if (B === 'erguido') { body = { x: cx, y: gy - 11 * k, rx: 8.5 * k, ry: 9 * k }; head = { x: cx, y: gy - 25.5 * k, rx: 10 * k, ry: 9 * k, eyeY: gy - 26 * k }; }
    else if (B === 'serpiente') { body = { x: cx, y: gy - 5 * k, rx: 13 * k, ry: 5 * k }; head = { x: cx, y: gy - 25 * k, rx: 9 * k, ry: 7.5 * k, eyeY: gy - 26 * k }; }
    else if (B === 'ave') { body = { x: cx, y: gy - 13 * k, rx: 9.5 * k, ry: 10 * k }; head = { x: cx, y: gy - 26.5 * k, rx: 8.5 * k, ry: 7.5 * k, eyeY: gy - 27.5 * k }; }
    else { body = { x: cx, y: gy - 17 * k, rx: 11 * k, ry: 12 * k }; head = { x: cx, y: gy - 19 * k, rx: 11 * k, ry: 12 * k, eyeY: gy - 22 * k }; }

    // --- partes traseras: cola
    const T = P.tail;
    const tb = { x: body.x + body.rx * 0.75, y: body.y + body.ry * 0.15 };
    if (T === 'zigzag') {
      const z = [[0, 0], [5, -3], [2, -7], [8, -11], [5, -14], [11, -19]].map(q => [tb.x + q[0] * k, tb.y + q[1] * k]);
      for (let i = 0; i < z.length - 1; i++) line(z[i][0], z[i][1], z[i + 1][0], z[i + 1][1], 1.6 * k + 0.4, i >= 3 ? 3 : 1, 4);
    } else if (T === 'llama') {
      line(tb.x, tb.y, tb.x + 6 * k, tb.y - 6 * k, 1.8 * k + 0.3, 1, 4);
      ell(tb.x + 8 * k, tb.y - 10 * k, 3.6 * k, 4.6 * k, 3, 4);
      tri([[tb.x + 5 * k, tb.y - 11 * k], [tb.x + 11 * k, tb.y - 11 * k], [tb.x + 9 * k, tb.y - 18 * k]], 3, 4, { flat: 2 });
      ell(tb.x + 8 * k, tb.y - 9.5 * k, 1.8 * k, 2.5 * k, 7, 4, { flat: 1 });
    } else if (T === 'hoja') {
      line(tb.x, tb.y, tb.x + 5 * k, tb.y - 5 * k, 1.2 * k + 0.3, 1, 4);
      ell(tb.x + 8 * k, tb.y - 10 * k, 3.4 * k, 7 * k, 2, 4, { rot: 0.6 });
      line(tb.x + 5 * k, tb.y - 6 * k, tb.x + 11 * k, tb.y - 14 * k, 0.5, 2, 4, { flat: 0 });
    } else if (T === 'esponjosa') {
      ell(tb.x + 5 * k, tb.y - 8 * k, 5 * k, 8 * k, 1, 4, { rot: 0.45 });
      ell(tb.x + 8.5 * k, tb.y - 14 * k, 3.2 * k, 3.6 * k, 2, 4);
    } else if (T === 'pinchos') {
      line(tb.x, tb.y, tb.x + 9 * k, tb.y - 8 * k, 2 * k + 0.3, 1, 4);
      for (let i = 0; i < 3; i++) { const bx = tb.x + (2 + i * 3) * k, by = tb.y - (2 + i * 2.6) * k;
        tri([[bx - 1.5 * k, by - 1 * k], [bx + 1.5 * k, by - 2 * k], [bx - 0.5 * k, by - 6 * k]], 3, 4, { flat: 2 }); }
    } else if (T === 'aleta') {
      tri([[tb.x - 1 * k, tb.y], [tb.x + 11 * k, tb.y - 10 * k], [tb.x + 10 * k, tb.y + 2 * k]], 2, 4);
      tri([[tb.x + 6 * k, tb.y - 3 * k], [tb.x + 11 * k, tb.y - 10 * k], [tb.x + 10 * k, tb.y - 2 * k]], 2, 4, { flat: 2 });
    }
    // --- etapa 3 trasera (alas, capas, halos)
    if (stage === 3) {
      if (el === 'VIENTO' || el === 'LUZ') {
        ell(body.x - body.rx - 6 * k, body.y - body.ry * 0.9, 4.5 * k, 10 * k, el === 'LUZ' ? 7 : 2, 5, { rot: -0.7, mirror: true });
        ell(body.x - body.rx - 3 * k, body.y - body.ry * 0.5, 3.5 * k, 7 * k, el === 'LUZ' ? 7 : 2, 5, { rot: -0.4, mirror: true, flat: 2 });
      }
      if (el === 'SOMBRA') {
        for (let i = 0; i < 3; i++) tri([[body.x - body.rx * 0.4, body.y - body.ry], [body.x - body.rx - 2 * k, body.y - body.ry * 0.4 + i * 5 * k], [body.x - body.rx - 9 * k, body.y - body.ry * 1.2 + i * 6 * k]], 6, 5, { mirror: true, flat: 1 });
      }
    }
    // alas del ave
    if (B === 'ave') ell(body.x - body.rx - 1.5 * k, body.y - 1 * k, 4 * k, 8.5 * k, 1, 3, { rot: 0.45, mirror: true });

    // --- patas traseras / cuerpo / patas delanteras
    if (B === 'bestia') ell(cx - 9 * k, gy - 4 * k, 3.3 * k, 4.5 * k, 1, 3, { mirror: true });
    if (B === 'ave') { line(cx - 3 * k, gy - 5 * k, cx - 3 * k, gy - 0.5, 0.7, 3, 3, { mirror: true }); line(cx - 3 * k, gy - 0.5, cx - 5.5 * k, gy - 0.5, 0.6, 3, 3, { mirror: true }); }
    if (B === 'serpiente') {
      ell(cx, gy - 5 * k, 13 * k, 5 * k, 1, 1);
      ell(cx, gy - 11 * k, 10 * k, 4.6 * k, 1, 1);
      ell(cx, gy - 17.5 * k, 4.8 * k, 6.5 * k, 1, 1);
    } else ell(body.x, body.y, body.rx, body.ry, 1, 1);
    if (B === 'bestia') ell(cx - 4.5 * k, gy - 3.5 * k, 3 * k, 4 * k, 1, 3, { mirror: true });
    if (B === 'erguido') { ell(cx - 4.5 * k, gy - 3.5 * k, 3.6 * k, 4 * k, 1, 3, { mirror: true }); ell(cx - 9.5 * k, gy - 12 * k, 3 * k, 5.5 * k, 1, 3, { mirror: true, rot: 0.25 }); }
    if (B === 'bola') ell(cx - 6.5 * k, gy - 1.5 * k, 4 * k, 2.6 * k, 1, 3, { mirror: true });
    if (B === 'flotante') { [-7.5, 0, 7.5].forEach(dx => ell(cx + dx * k, gy - 6 * k, 3.6 * k, 4.2 * k, 1, 3)); ell(body.x, body.y, body.rx, body.ry, 1, 1); }

    // --- cabeza
    if (B !== 'bola' && B !== 'flotante') ell(head.x, head.y, head.rx, head.ry, 1, 2);
    if (B === 'bestia') ell(cx, head.y + 3.5 * k, 4.6 * k, 3 * k, 2, 2);

    // --- patron (sobre cuerpo y cabeza)
    const Pt = P.pattern;
    const isBodyPx = (l, p) => l === 1 && (p === 1 || p === 2 || p === 3);
    if (Pt === 'vientre') ell(body.x, body.y + body.ry * 0.25, body.rx * 0.62, body.ry * 0.62, 2, 1, { only: (l, p) => l === 1 && p === 1 });
    if (Pt === 'manchas') { const sp = [[-0.5, -0.4, 0.22], [0.45, -0.1, 0.18], [-0.2, 0.35, 0.16], [0.3, 0.5, 0.13], [-0.6, 0.2, 0.12]];
      sp.forEach(s => ell(body.x + s[0] * body.rx, body.y + s[1] * body.ry, body.rx * s[2] + 0.6, body.rx * s[2] + 0.6, 2, 1, { only: (l, p) => l === 1 && (p === 1 || p === 2) }));
      ell(head.x - head.rx * 0.45, head.y - head.ry * 0.45, head.rx * 0.18 + 0.5, head.rx * 0.18 + 0.5, 2, 2, { only: isBodyPx });
    }
    if (Pt === 'rayas') { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = I(x, y);
      if (lab[i] === 1 && (part[i] === 1 || part[i] === 2) && Math.floor((y + (part[i] === 2 ? 1 : 0)) / Math.max(2, Math.round(2.6 * k + 0.6))) % 2 === 0 && Math.abs(x + 0.5 - cx) > 2.2 * k && y < gy - 1) lab[i] = 2; } }
    if (Pt === 'mascara') ell(head.x, head.eyeY, head.rx * 0.78, head.ry * 0.38, 2, 2, { only: isBodyPx });

    // --- rasgos de la cabeza
    const H = P.head, hx = head.x, hy = head.y, hrx = head.rx, hry = head.ry;
    if (H === 'puntiagudas') {
      tri([[hx - hrx * 0.82, hy - hry * 0.35], [hx - hrx * 0.12, hy - hry * 0.92], [hx - hrx * 0.95, hy - hry * 1.85]], 1, 5, { mirror: true });
      tri([[hx - hrx * 0.7, hy - hry * 0.6], [hx - hrx * 0.35, hy - hry * 0.85], [hx - hrx * 0.86, hy - hry * 1.5]], 2, 5, { mirror: true, flat: 1 });
      if (stage >= 2) tri([[hx - hrx * 0.94, hy - hry * 1.55], [hx - hrx * 0.78, hy - hry * 1.55], [hx - hrx * 0.95, hy - hry * 1.88]], 3, 5, { mirror: true, flat: 2 });
    } else if (H === 'redondas') {
      ell(hx - hrx * 0.74, hy - hry * 0.82, 3.8 * k + 0.4, 3.8 * k + 0.4, 1, 5, { mirror: true });
      ell(hx - hrx * 0.74, hy - hry * 0.82, 2 * k + 0.3, 2 * k + 0.3, 2, 5, { mirror: true, flat: 1 });
    } else if (H === 'largas') {
      ell(hx - hrx * 0.5, hy - hry * 1.55, 2.8 * k + 0.3, 7.5 * k, 1, 5, { mirror: true, rot: -0.28 });
      ell(hx - hrx * 0.5, hy - hry * 1.5, 1.3 * k + 0.2, 5.5 * k, 2, 5, { mirror: true, rot: -0.28, flat: 1 });
    } else if (H === 'cuernos') {
      tri([[hx - hrx * 0.62, hy - hry * 0.62], [hx - hrx * 0.22, hy - hry * 0.9], [hx - hrx * 0.95, hy - hry * (stage === 3 ? 2.2 : 1.8)]], 3, 5, { mirror: true });
    } else if (H === 'antenas') {
      line(hx - hrx * 0.28, hy - hry * 0.85, hx - hrx * 0.6, hy - hry * 1.75, 0.55, 1, 5, { mirror: true, flat: 0 });
      ell(hx - hrx * 0.62, hy - hry * 1.8, 1.9 * k + 0.4, 1.9 * k + 0.4, 3, 5, { mirror: true });
    } else if (H === 'cresta') {
      tri([[hx - 2.8 * k, hy - hry * 0.75], [hx + 2.8 * k, hy - hry * 0.75], [hx, hy - hry * 1.75]], 3, 5);
      tri([[hx - 6 * k, hy - hry * 0.55], [hx - 2 * k, hy - hry * 0.85], [hx - 5.5 * k, hy - hry * 1.45]], 3, 5, { mirror: true });
    }
    // --- etapa 3: corona elemental
    if (stage === 3) {
      const top = hy - hry;
      if (el === 'FUEGO') { tri([[hx - 3 * k, top + 2], [hx + 3 * k, top + 2], [hx, top - 7 * k]], 3, 5, { flat: 2 }); tri([[hx - 6 * k, top + 3], [hx - 2 * k, top + 2], [hx - 5 * k, top - 4 * k]], 3, 5, { mirror: true, flat: 2 }); ell(hx, top - 0.5, 1.4, 2, 7, 5, { flat: 1 }); }
      if (el === 'AGUA') { tri([[hx - 2 * k, top + 2], [hx + 2 * k, top + 2], [hx + 1 * k, top - 7 * k]], 2, 5); ell(head.x - head.rx - 1.5 * k, head.y, 2 * k, 4 * k, 2, 5, { mirror: true, rot: 0.4 }); }
      if (el === 'PLANTA') { ell(hx - 3 * k, top - 1.5 * k, 2.2 * k, 4.5 * k, 2, 5, { rot: -0.6, mirror: true }); ell(hx, top - 1, 2 * k, 2 * k, 9, 5, { flat: 1 }); dot(hx - 0.5, top - 1, 7); }
      if (el === 'RAYO') { const z = [[-0.9, -0.3], [-1.15, -0.9], [-0.85, -1.0], [-1.2, -1.75]].map(q => [hx + q[0] * hrx, hy + q[1] * hry]);
        for (let i = 0; i < 3; i++) line(z[i][0], z[i][1], z[i + 1][0], z[i + 1][1], 1.1, 3, 5, { mirror: true, flat: 2 }); }
      if (el === 'ROCA' || el === 'TIERRA' || el === 'ARENA' || el === 'ACERO') { ell(body.x - body.rx * 0.85, body.y - body.ry * 0.75, 4 * k, 3 * k, 3, 5, { mirror: true }); }
      if (el === 'LUZ') { const ry = top - 5 * k; for (let a = 0; a < Math.PI * 2; a += 0.08) dot(hx + Math.cos(a) * 6 * k, ry + Math.sin(a) * 1.8 * k, 7, 1, 5); }
      if (el === 'SOMBRA' || el === 'VIENTO') { tri([[hx - 4 * k, top + 3], [hx - 1.5 * k, top + 1], [hx - 3.5 * k, top - 3 * k]], el === 'SOMBRA' ? 3 : 2, 5, { mirror: true }); }
    }

    // --- cara
    const E = P.eyes, sz = k < 0.7 ? 0 : k < 0.9 ? 1 : 2;
    const exo = Math.max(2.5, hrx * 0.42), ey = head.eyeY;
    const eyeL = cx - exo;
    if (E === 'ciclope') {
      const r = 2.8 + sz * 0.9;
      ell(cx, ey, r, r, 4, 6, { flat: 1 }); ell(cx, ey + 0.4, r * 0.55, r * 0.6, 5, 6, { flat: 1 });
      dot(cx - r * 0.45, ey - r * 0.5, 8);
    } else if (E === 'felices') {
      const w = 1 + sz;
      for (let i = -w; i <= w; i++) dot(eyeL + i, ey - (w - Math.abs(i)) * 0.8, 6, 1, 6, true);
    } else if (E === 'dormilones') {
      for (let i = -1 - sz; i <= 1 + sz; i++) dot(eyeL + i, ey, 6, 1, 6, true);
      dot(eyeL - 1 - sz, ey + 1, 6, 1, 6, true);
    } else {
      const rw = 1.4 + sz * 0.55, rh = 1.8 + sz * 0.6;
      if (E === 'brillantes') { ell(eyeL, ey, rw, rh, 7, 6, { mirror: true, flat: 1 }); dot(eyeL, ey, 8, 1, 6, true); dot(eyeL, ey - 1, 8, 1, 6, true); }
      else {
        ell(eyeL, ey, rw, rh, 4, 6, { mirror: true, flat: 1 });
        // pupila hacia el centro
        const px = eyeL + (sz ? 0.3 : 0.2), py = ey + 0.3;
        ell(px, py, Math.max(0.8, rw * 0.62), Math.max(0.9, rh * 0.62), 5, 6, { mirror: true, flat: 1 });
        dot(eyeL - rw * 0.35, ey - rh * 0.45, 8, 1, 6, true);
        if (E === 'fieros') line(eyeL - rw - 0.8, ey - rh - 1.3, eyeL + rw + 0.4, ey - rh + 0.2, 0.55, 6, 6, { mirror: true, flat: 1 });
      }
    }
    // boca
    const my = Math.floor(ey + 2.5 + sz * 1.2 + (B === 'bestia' ? 1.5 * k : 0));
    if (B === 'ave') tri([[cx - 2.2 * k - 0.5, ey + 1.5], [cx + 2.2 * k + 0.5, ey + 1.5], [cx, ey + 2.5 + 4 * k]], 3, 6, { flat: 2 });
    else {
      dot(cx - 1, my, 6); dot(cx, my, 6);
      if (sz >= 1) { dot(cx - 2, my - 1, 6); dot(cx + 1, my - 1, 6); }
      if (E === 'fieros' || P.head === 'cuernos') { dot(cx - 2, my + (sz >= 1 ? 0 : 1), 8); dot(cx + 1, my + (sz >= 1 ? 0 : 1), 8); }
    }
    if (E === 'felices' || E === 'grandes') { dot(eyeL - 1.5 - sz * 0.5, ey + 2 + sz * 0.7, 9, 1, 6, true); if (sz) dot(eyeL - 0.5 - sz * 0.5, ey + 2 + sz * 0.7, 9, 1, 6, true); }
    // gema elemental en el pecho (etapa 2+)
    if (stage >= 2 && B !== 'serpiente') { const gy2 = body.y - body.ry * 0.25; dot(cx - 1, gy2, 3, 2, 6); dot(cx, gy2, 3, 3, 6); dot(cx - 1, gy2 + 1, 3, 1, 6); dot(cx, gy2 + 1, 3, 2, 6); }

    // --- sombras de contacto: cuerpo bajo la cabeza
    for (let y = 1; y < N; y++) for (let x = 0; x < N; x++) {
      const i = I(x, y), u = I(x, y - 1);
      if (lab[i] && lab[u] && (part[i] === 1 || part[i] === 3) && part[u] === 2 && lab[i] <= 3) shd[i] = 0;
      if (lab[i] && lab[u] && part[i] === 1 && part[u] === 5) shd[i] = Math.min(shd[i], 0);
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = I(x, y); if (!lab[i] || lab[i] > 3) continue;
      // pixeles planos: luz arriba, sombra abajo
      if (y > 0 && !lab[I(x, y - 1)] && shd[i] === 1) shd[i] = 2;
      if (y < N - 1 && !lab[I(x, y + 1)] && shd[i] > 0) shd[i] = Math.max(0, shd[i] - 1);
    }

    // --- color
    const accent = P.c3 || EL_INFO[el].c;
    const T1 = tones(P.c1), T2 = tones(P.c2), T3 = tones(accent);
    const flatCol = { 4: '#f6f4ff', 5: '#1b1424', 6: T1.outline, 7: mixHex(accent, '#ffffff', 0.55), 8: '#ffffff', 9: '#ff8fb1' };
    const colAt = i => { const l = lab[i]; if (l === 1) return T1[shd[i]]; if (l === 2) return T2[shd[i]]; if (l === 3) return T3[shd[i]]; return flatCol[l]; };
    const outAt = i => { const l = lab[i]; return l === 2 ? T2.outline : l === 3 ? T3.outline : T1.outline; };
    const [c, x] = makeCanvas(N, N);
    const img = x.createImageData(N, N);
    const setPx = (px, py, hex, a = 255) => { const [r, g, b] = hexToRgb(hex); const o = (py * N + px) * 4; img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = a; };
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const i = I(xx, y);
      if (lab[i]) { setPx(xx, y, colAt(i)); continue; }
      // contorno
      let ref = -1;
      const nb = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      for (const [dx, dy] of nb) { const X = xx + dx, Y = y + dy; if (inb(X, Y) && lab[I(X, Y)]) { ref = I(X, Y); if (lab[ref] === 1) break; } }
      if (ref >= 0) setPx(xx, y, outAt(ref));
    }
    x.putImageData(img, 0, 0);
    // silueta blanca y negra
    const sil = col => { const [c2, x2] = makeCanvas(N, N); x2.drawImage(c, 0, 0); x2.globalCompositeOperation = 'source-in'; x2.fillStyle = col; x2.fillRect(0, 0, N, N); return c2; };
    return { img: c, white: sil('#ffffff'), black: sil('#140c22'), top: Math.floor(gy - (head.y - head.ry) ) };
  },
};

// --------------------------------------------------------- sprites en imagen (carpeta sprites/)
// 1) sprites/sprites.json (manifiesto): por cada id, etapas con fotogramas animados (celdas de 192x192).
// 2) Archivos sueltos: sprites/<id>.png (etapa 1), <id>_2.png, <id>_3.png.
// Si no hay imagen, se usa el generador procedural.
const IMG_BOOST = 1.35;   // las imagenes se dibujan algo mas grandes que los ecos generados
const SpriteImg = {
  raw: {},   // url -> {cv, w, h} | false
  built: new Map(), man: {},
  init() {
    for (const id of SPRITE_IDS) ['', '_2', '_3'].forEach(s => this.load('sprites/' + id + s + '.png', true));
    // sprites/protagonistas/<sexo>-<bando>/{sur,norte,este,oeste,ilustracion}.png (los primeros: se ven nada mas empezar)
    for (const f of ['luz', 'sombra']) for (const s of ['chico', 'chica'])
      for (const n of ['sur', 'norte', 'este', 'oeste', 'ilustracion']) {
        this.load('sprites/protagonistas/' + s + '-' + f + '/' + n + '.png', false, true);
        // caminata: 4 fotogramas por direccion (caminar_<dir>_1..4.png)
        if (n !== 'ilustracion') for (let k = 1; k <= 4; k++) this.load('sprites/protagonistas/' + s + '-' + f + '/caminar_' + n + '_' + k + '.png', false, true);
      }
    // NPC del reparto: en tu PC se cargan todos ya; en la web, cada uno cuando aparece (npcImage)
    if (!Paquetes.usar) for (const id in NPC_INFO) this.npc(id);
    if (!location.protocol.startsWith('http')) return;
    fetch('sprites/sprites.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(m => {
      if (!m) return;
      this.man = m;
      for (const id in m) m[id].stages.forEach(st => st.frames.forEach(f => this.load('sprites/' + f, false)));
    }).catch(() => { });
  },
  // sprites/npc/<id>/{mapa,ilustracion}.png (+ direcciones y caminata si los tiene)
  npcPedidos: {},
  npc(id, urgente) {
    if (this.npcPedidos[id] || !NPC_INFO[id]) return;
    this.npcPedidos[id] = true;
    const L = n => this.load('sprites/npc/' + id + '/' + n + '.png', false, urgente);
    L('mapa'); L('ilustracion');
    // los que tienen direcciones (el rival): <dir>.png, caminar_<dir>_1..4.png y cuerpo.png
    if (NPC_INFO[id].dirs) {
      if (NPC_INFO[id].body) L('cuerpo');
      for (const n of ['sur', 'norte', 'este', 'oeste']) { L(n); for (let k = 1; k <= 4; k++) L('caminar_' + n + '_' + k); }
    } else for (const n of ['norte', 'este', 'oeste']) L(n);   // vistas generadas a partir del sprite de frente
  },
  load(url, trim, urgente) {
    if (url in this.raw) return;
    this.raw[url] = null;
    Paquetes.imagen(url, im => { this.raw[url] = trim ? this.trim(im) : this.full(im); this.built.clear(); }, () => { this.raw[url] = false; }, urgente);
  },
  // (las imagenes que llegan de un paquete ya son un canvas propio: no hace falta copiarlas)
  full(im) { if (im instanceof HTMLCanvasElement) return { cv: im, w: im.width, h: im.height }; const [c, x] = makeCanvas(im.width, im.height); x.drawImage(im, 0, 0); return { cv: c, w: im.width, h: im.height }; },
  // recorta los bordes transparentes
  trim(im) {
    const [c, x] = makeCanvas(im.width, im.height); x.drawImage(im, 0, 0);
    let x0 = 0, y0 = 0, x1 = im.width - 1, y1 = im.height - 1;
    try {
      const d = x.getImageData(0, 0, im.width, im.height).data;
      const op = (px, py) => d[(py * im.width + px) * 4 + 3] > 10;
      const rowE = y => { for (let i = 0; i < im.width; i++) if (op(i, y)) return false; return true; };
      const colE = xx => { for (let i = 0; i < im.height; i++) if (op(xx, i)) return false; return true; };
      while (y0 < y1 && rowE(y0)) y0++; while (y1 > y0 && rowE(y1)) y1--;
      while (x0 < x1 && colE(x0)) x0++; while (x1 > x0 && colE(x1)) x1--;
    } catch (e) { /* abierto como archivo local: sin recorte */ }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const [t, tx] = makeCanvas(w, h); tx.drawImage(c, x0, y0, w, h, 0, 0, w, h);
    return { cv: t, w, h };
  },
  stageOf(m, stage) { return m.stages[Math.min(stage, m.stages.length) - 1]; },
  source(id, stage) {
    const m = this.man[id];
    if (m) {
      const st = this.stageOf(m, stage), u = 'sprites/' + st.frames[st.frames.length - 1], r = this.raw[u];
      if (!r && Paquetes.estado === 'listo') Paquetes.urgente(u);   // en la web: este eco se pide el primero
      return r || null;
    }
    let st = stage;
    while (st >= 1) { const r = this.raw['sprites/' + id + (st === 1 ? '' : '_' + st) + '.png']; if (r) return r; st--; }
    return null;
  },
  // agrupa los colores en zonas: 0 = primario (el mas abundante), 1 = secundario, 2 = detalles.
  // Con "ref" se reutilizan las zonas de otro fotograma (asi todos los fotogramas se pintan igual).
  analyze(src, ref) {
    const ck = ref ? 'anR' : 'an';
    if (src[ck] !== undefined && (!ref || src.anRefOf === ref)) return src[ck];
    src[ck] = null; if (ref) src.anRefOf = ref;
    let d;
    try { d = src.cv.getContext('2d').getImageData(0, 0, src.w, src.h).data; } catch (e) { return null; }
    const n = src.w * src.h, hsl = new Float32Array(n * 3), lab = new Float32Array(n * 3), pts = [];
    for (let i = 0; i < n; i++) {
      if (d[i * 4 + 3] <= 10) continue;
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
      const [h, s, l] = rgbToHsl(r, g, b);
      hsl[i * 3] = h; hsl[i * 3 + 1] = s; hsl[i * 3 + 2] = l;
      const L = rgbToLab(r, g, b), C = Math.hypot(L[1], L[2]);
      if (L[0] < 16) continue;               // contorno oscuro: no se toca
      if (L[0] > 92 && C < 7) continue;      // brillos blancos (ojos): no se tocan
      lab[i * 3] = L[0]; lab[i * 3 + 1] = L[1]; lab[i * 3 + 2] = L[2];
      pts.push(i);
    }
    if (pts.length < 4) return null;
    const dist = (i, c) => { const dl = lab[i * 3] - c[0], da = lab[i * 3 + 1] - c[1], db = lab[i * 3 + 2] - c[2]; return 0.3 * dl * dl + da * da + db * db; };
    const map = new Int8Array(n).fill(-1);
    let clusters;
    if (ref) {
      clusters = ref.clusters.map(c => ({ lab: c.lab, slot: c.slot }));
      for (const i of pts) { let b = -1, bd = Infinity; clusters.forEach((c, ci) => { if (!c.lab) return; const dd = dist(i, c.lab); if (dd < bd) { bd = dd; b = ci; } }); map[i] = b; }
    } else {
      // k-means en espacio Lab (la luminosidad pesa menos: las sombras de un mismo color van juntas)
      let centers = [[lab[pts[0] * 3], lab[pts[0] * 3 + 1], lab[pts[0] * 3 + 2]]];
      while (centers.length < 5) {
        let bi = -1, bd = -1;
        for (const i of pts) { let m = Infinity; for (const c of centers) m = Math.min(m, dist(i, c)); if (m > bd) { bd = m; bi = i; } }
        if (bd < 120) break;
        centers.push([lab[bi * 3], lab[bi * 3 + 1], lab[bi * 3 + 2]]);
      }
      const asg = new Int8Array(n).fill(-1);
      for (let it = 0; it < 12; it++) {
        const sum = centers.map(() => [0, 0, 0, 0]);
        for (const i of pts) { let b = 0, bd = Infinity; centers.forEach((c, ci) => { const dd = dist(i, c); if (dd < bd) { bd = dd; b = ci; } }); asg[i] = b; const s = sum[b]; s[0] += lab[i * 3]; s[1] += lab[i * 3 + 1]; s[2] += lab[i * 3 + 2]; s[3]++; }
        centers = centers.map((c, ci) => sum[ci][3] ? [sum[ci][0] / sum[ci][3], sum[ci][1] / sum[ci][3], sum[ci][2] / sum[ci][3]] : c);
      }
      // contar y fusionar clusters muy parecidos
      const cl = centers.map((c, ci) => ({ c, count: 0, ids: [ci] }));
      for (const i of pts) cl[asg[i]].count++;
      for (let a = 0; a < cl.length; a++) for (let b = a + 1; b < cl.length; b++) {
        if (!cl[a].count || !cl[b].count) continue;
        const A = cl[a].c, B = cl[b].c, dd = 0.3 * (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2;
        if (dd < 160) { cl[a].ids.push(...cl[b].ids); cl[a].count += cl[b].count; cl[b].count = 0; }
      }
      clusters = cl.filter(x => x.count > 0).sort((a, b) => b.count - a.count);
      for (const i of pts) map[i] = clusters.findIndex(x => x.ids.includes(asg[i]));
      clusters.forEach((c, i) => c.slot = Math.min(2, i));
    }
    // medias de cada cluster (tono circular)
    clusters.forEach(c => { c.h = 0; c.s = 0; c.l = 0; c.x = 0; c.y = 0; c.m = 0; c.L = [0, 0, 0]; });
    for (let i = 0; i < n; i++) {
      const ci = map[i]; if (ci < 0) continue; const c = clusters[ci], h = hsl[i * 3] * Math.PI / 180;
      c.x += Math.cos(h); c.y += Math.sin(h); c.s += hsl[i * 3 + 1]; c.l += hsl[i * 3 + 2]; c.m++;
      c.L[0] += lab[i * 3]; c.L[1] += lab[i * 3 + 1]; c.L[2] += lab[i * 3 + 2];
    }
    clusters.forEach(c => { if (!c.m) return; c.h = (Math.atan2(c.y, c.x) * 180 / Math.PI + 360) % 360; c.s /= c.m; c.l /= c.m; if (!ref) c.lab = c.L.map(v => v / c.m); });
    src[ck] = { map, hsl, clusters };
    return src[ck];
  },
  // colores originales de cada zona (para mostrarlos en el selector)
  slotColors(id, stage) {
    const src = this.source(id, stage); if (!src) return null;
    const an = this.analyze(src); if (!an) return null;
    const out = [null, null, null];
    an.clusters.forEach(c => { if (out[c.slot] == null && c.m) out[c.slot] = hslToHex(c.h, c.s, c.l); });
    return out;
  },
  recolor(src, colors, ref) {
    const key = JSON.stringify(colors) + (ref ? 'r' : '');
    src.rc = src.rc || {};
    if (src.rc[key]) return src.rc[key];
    const an = this.analyze(src, ref); if (!an) return src;
    const [c, x] = makeCanvas(src.w, src.h);
    x.drawImage(src.cv, 0, 0);
    const img = x.getImageData(0, 0, src.w, src.h), d = img.data;
    const T = [colors.c1, colors.c2, colors.c3].map(h => h ? rgbToHsl(...hexToRgb(h)) : null);
    for (let i = 0; i < src.w * src.h; i++) {
      const ci = an.map[i]; if (ci < 0) continue;
      const cl = an.clusters[ci], t = T[cl.slot]; if (!t || !cl.m) continue;
      const h = an.hsl[i * 3], s = an.hsl[i * 3 + 1], l = an.hsl[i * 3 + 2];
      const dh = ((h - cl.h + 540) % 360) - 180;
      const nh = t[0] + dh * 0.6, ns = clamp(t[1] + (s - cl.s) * 0.5, 0, 1), nl = clamp(t[2] + (l - cl.l), 0.05, 0.97);
      const [r, g, b] = hexToRgb(hslToHex(nh, ns, nl));
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b;
    }
    x.putImageData(img, 0, 0);
    return (src.rc[key] = { cv: c, w: src.w, h: src.h });
  },
  sil(cv, col) { const [c2, x2] = makeCanvas(cv.width, cv.height); x2.drawImage(cv, 0, 0); x2.globalCompositeOperation = 'source-in'; x2.fillStyle = col; x2.fillRect(0, 0, cv.width, cv.height); return c2; },
  get(id, stage, colors) {
    const hasCol = colors && (colors.c1 || colors.c2 || colors.c3);
    const key = id + '|' + stage + (hasCol ? JSON.stringify(colors) : '');
    let s = this.built.get(key); if (s) return s;
    const m = this.man[id];
    if (m) {
      // sprite animado del manifiesto (celda completa: conserva el tamano relativo de cada etapa)
      const st = this.stageOf(m, stage);
      const srcs = st.frames.map(f => this.raw['sprites/' + f]);
      if (srcs.some(x => !x)) return null;
      const last = srcs[srcs.length - 1];
      const refAn = hasCol ? this.analyze(last) : null;
      const frames = srcs.map(x0 => {
        const src = hasCol ? this.recolor(x0, colors, x0 === last ? null : refAn) : x0;
        let cv = src.cv;
        // "scale" en el manifiesto: agranda esa etapa desde el punto de anclaje (los pies)
        if (st.scale && st.scale !== 1) {
          const a = m.anchor || [96, 176], k = st.scale;
          const [c2, x2] = makeCanvas(src.w, src.h);
          x2.imageSmoothingEnabled = false;
          x2.drawImage(src.cv, Math.round(a[0] - a[0] * k), Math.round(a[1] - a[1] * k), Math.round(src.w * k), Math.round(src.h * k));
          cv = c2;
        }
        return { img: cv, white: this.sil(cv, '#ffffff'), black: this.sil(cv, '#140c22') };
      });
      const lf = frames[frames.length - 1];
      s = { img: lf.img, white: lf.white, black: lf.black, image: true, cell: true, frames, ms: st.ms, total: st.ms.reduce((a, b) => a + b, 0) };
      this.built.set(key, s);
      return s;
    }
    let src = this.source(id, stage);
    if (!src) return null;
    if (hasCol) src = this.recolor(src, colors);
    // tamano segun la etapa (igual que los ecos generados): crecen al evolucionar
    const fill = [0.66, 0.84, 0.97][stage - 1];
    const side = Math.ceil(Math.max(src.w, src.h) / fill);
    const [c, x] = makeCanvas(side, side);
    const bottom = Math.round(side * (3 / ECO_N));
    x.drawImage(src.cv, Math.round((side - src.w) / 2), side - bottom - src.h);
    s = { img: c, white: this.sil(c, '#ffffff'), black: this.sil(c, '#140c22'), image: true };
    this.built.set(key, s);
    return s;
  },
};
// protagonista: kind = 'heroe' (sprite del mapa, con direccion) o 'retrato' (ilustracion)
const HERO_DIR = { down: 'sur', up: 'norte', left: 'oeste', right: 'este' };
// walk = numero de fotograma de caminata (0..3) o null para la pose de reposo
function heroImage(kind, faction, hero, dir = 'down', walk = null) {
  const base = 'sprites/protagonistas/' + (hero || 'chico') + '-' + (faction || 'LUZ').toLowerCase() + '/';
  const d = HERO_DIR[dir] || 'sur';
  if (kind !== 'retrato' && walk != null) { const w = SpriteImg.raw[base + 'caminar_' + d + '_' + (walk + 1) + '.png']; if (w) return w.cv; }
  const r = SpriteImg.raw[base + (kind === 'retrato' ? 'ilustracion' : d) + '.png'];
  return r ? r.cv : null;
}
// imagen de un NPC del reparto: kind = 'mapa' | 'ilustracion'
// con dir (up/down/left/right) y walk (0..3) usa sus sprites de direccion/caminata si los tiene
function npcImage(id, kind = 'mapa', dir = null, walk = null) {
  if (!id) return null;
  SpriteImg.npc(id, true);   // en la web se pide al aparecer por primera vez
  const base = 'sprites/npc/' + id + '/';
  if (kind === 'mapa' && dir) {
    const d = HERO_DIR[dir] || 'sur';
    const w = walk != null && SpriteImg.raw[base + 'caminar_' + d + '_' + (walk + 1) + '.png']; if (w) return w.cv;
    const s = SpriteImg.raw[base + d + '.png']; if (s) return s.cv;
  }
  const r = SpriteImg.raw[base + kind + '.png']; return r ? r.cv : null;
}
// busca la ilustracion del personaje que habla (por su nombre en los NPC de los mapas)
function portraitFor(speaker) {
  if (!speaker || typeof MAPS === 'undefined') return null;
  for (const id in MAPS) for (const d of MAPS[id].npcs || []) {
    let img; try { img = d.img; } catch (e) { continue; }
    if (img && d.name === speaker) return npcImage(img, 'ilustracion');
  }
  return null;
}
function heroHasWalk(faction, hero) { return !!SpriteImg.raw['sprites/protagonistas/' + (hero || 'chico') + '-' + (faction || 'LUZ').toLowerCase() + '/caminar_sur_1.png']; }
// dibuja el sprite del protagonista con los pies en (fx, fy).
// Celdas de 64x64 con los pies en (32, 61), dibujadas con vecino mas proximo a escala entera o 1/2.
function drawHeroSprite(c, img, fx, fy, opts = {}) {
  const s = opts.scale || 0.5, size = img.width * s;
  c.save();
  c.imageSmoothingEnabled = false;
  c.drawImage(img, Math.round(fx - 32 * s * img.width / 64), Math.round(fy - 61 * s * img.height / 64 - (opts.bob || 0)), size, img.height * s);
  c.restore();
}

// fotograma de la animacion de entrada segun el tiempo transcurrido (null = pose final)
function animFrame(spr, t) {
  if (!spr || !spr.frames || t == null) return null;
  let acc = 0; const ms = t * 1000;
  for (let i = 0; i < spr.frames.length; i++) { acc += spr.ms[i] || 150; if (ms < acc) return i; }
  return null;
}

// --------------------------------------------------------- personajes 16x16
const CHAR_T = {
  d0: ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohkkkkkkho...', '...okkekkekko...', '...okkkkkkkko...',
    '....okkkkkko....', '...osssssssso...', '..osssssssssso..', '..okssssssssko..', '...oppppppppo...', '...opppoopppo...', '...obbo..obbo...', '................'],
  d1: ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohkkkkkkho...', '...okkekkekko...', '...okkkkkkkko...',
    '....okkkkkko....', '...osssssssso...', '..osssssssssso..', '..okssssssssko..', '...oppppppppo...', '...oppo..oppo...', '...obbo...oo....', '................'],
  u0: ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...',
    '....okkkkkko....', '...osssssssso...', '..osssssssssso..', '..okssssssssko..', '...oppppppppo...', '...opppoopppo...', '...obbo..obbo...', '................'],
  u1: ['................', '.....oooooo.....', '....ohhhhhho....', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...', '...ohhhhhhhho...',
    '....okkkkkko....', '...osssssssso...', '..osssssssssso..', '..okssssssssko..', '...oppppppppo...', '...oppo..oppo...', '...obbo...oo....', '................'],
  r0: ['................', '.....ooooo......', '....ohhhhho.....', '...ohhhhhhho....', '...ohhhhhhho....', '...ohhhkkkko....', '...ohhkkkeko....', '...ohkkkkkko....',
    '....okkkkko.....', '....osssssso....', '....osssssso....', '....osskksso....', '....oppppppo....', '....oppppppo....', '....obbo.obbo...', '................'],
  r1: ['................', '.....ooooo......', '....ohhhhho.....', '...ohhhhhhho....', '...ohhhhhhho....', '...ohhhkkkko....', '...ohhkkkeko....', '...ohkkkkkko....',
    '....okkkkko.....', '....osssssso....', '....osssssso....', '....osskksso....', '....oppppppo....', '...oppo..oppo...', '...obbo...obbo..', '................'],
};
const CharGen = {
  cache: new Map(),
  // pal: {hair, shirt, pants, skin, shoes}
  get(pal) {
    const key = JSON.stringify(pal);
    let s = this.cache.get(key); if (s) return s;
    const cols = { o: '#1b1424', h: pal.hair, k: pal.skin || '#f2c29b', e: '#1b1424', s: pal.shirt, p: pal.pants || '#2f3a5c', b: pal.shoes || '#5a3a2a' };
    const mk = (tpl, flip) => {
      const [c, x] = makeCanvas(16, 16);
      for (let y = 0; y < 16; y++) for (let xx = 0; xx < 16; xx++) {
        const ch = tpl[y][flip ? 15 - xx : xx]; if (ch === '.') continue;
        let col = cols[ch];
        // sombreado: derecha / abajo mas oscuro, arriba-izq mas claro
        if (ch !== 'o' && ch !== 'e') {
          const nx = flip ? 15 - (xx + 1) : xx + 1, right = tpl[y][nx];
          if (right === 'o' || right === '.') col = tones(col)[0];
          else if (y > 0 && (tpl[y - 1][flip ? 15 - xx : xx] === 'o')) col = tones(col)[2];
        }
        x.fillStyle = col; x.fillRect(xx, y, 1, 1);
      }
      return c;
    };
    const flipT = t => t; // espejo hecho en mk
    s = {
      down: [mk(CHAR_T.d0), mk(CHAR_T.d1), mk(CHAR_T.d1, true)],
      up: [mk(CHAR_T.u0), mk(CHAR_T.u1), mk(CHAR_T.u1, true)],
      right: [mk(CHAR_T.r0), mk(CHAR_T.r1), mk(CHAR_T.r0)],
      left: [mk(CHAR_T.r0, true), mk(CHAR_T.r1, true), mk(CHAR_T.r0, true)],
    };
    this.cache.set(key, s);
    return s;
  },
};
const HAIR_COLORS = ['#2b1d14', '#6b3e1f', '#c98b3c', '#f0d57a', '#d94f3d', '#3d5bd9', '#e6e6ee', '#9b4fd9', '#2fb37a', '#f78fb3'];
const SHIRT_COLORS = ['#e84a5f', '#ff8c42', '#ffd166', '#3bb273', '#2ec4b6', '#4d9de0', '#7b4ee0', '#f78fb3', '#f4f1de', '#2b2d42'];
const SKIN_COLORS = ['#f6d3b3', '#f2c29b', '#d9a066', '#a86b3c', '#6e4429'];

// --------------------------------------------------------- tiles 16x16
const TS = 16;
const Tiles = {
  atlas: {}, // char -> [canvas,...] (variantes o frames)
  themes: {},
  build(theme) {
    if (this.themes[theme]) return this.themes[theme];
    const th = THEMES[theme] || THEMES.verde;
    const out = {};
    const make = (fn, n = 1) => { const arr = []; for (let v = 0; v < n; v++) { const [c, x] = makeCanvas(TS, TS); fn(x, RNG(hashStr(theme) + v * 977 + 13), v); arr.push(c); } return arr; };
    const px = (x, X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
    const rect = (x, X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
    const grass = (x, r, v) => {
      rect(x, 0, 0, 16, 16, th.g1);
      for (let i = 0; i < 18; i++) px(x, r.int(16), r.int(16), r() < .5 ? th.g2 : th.g0);
      if (v % 2 === 0) for (let i = 0; i < 3; i++) { const X = r.int(14), Y = 2 + r.int(12); px(x, X, Y, th.g2); px(x, X + 1, Y - 1, th.g2); px(x, X + 2, Y, th.g2); }
    };
    out['.'] = make(grass, 4);
    out[','] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, th.g0);
      for (let b = 0; b < 4; b++) for (let a = 0; a < 2; a++) {
        const X = a * 8 + (b % 2) * 4, Y = b * 4 + 4;
        const sw = v ? (a + b) % 2 : 0;
        px(x, X + 1 + sw, Y - 3, th.t2); px(x, X + 1, Y - 2, th.t1); px(x, X + 2, Y - 2, th.t2);
        px(x, X + 3 - sw, Y - 3, th.t2); px(x, X, Y - 1, th.t1); px(x, X + 1, Y - 1, th.t1); px(x, X + 2, Y - 1, th.t1); px(x, X + 3, Y - 1, th.t0);
        px(x, X + 1, Y, th.t0); px(x, X + 2, Y, th.t0);
      }
    }, 2);
    out['f'] = make((x, r, v) => { grass(x, r, 1); const cols = ['#ff6b8b', '#ffd166', '#ffffff', '#8fb3ff'];
      for (let i = 0; i < 4; i++) { const X = 2 + r.int(11), Y = 2 + r.int(11), cc = cols[(i + v) % 4]; px(x, X, Y - 1, cc); px(x, X - 1, Y, cc); px(x, X + 1, Y, cc); px(x, X, Y + 1, cc); px(x, X, Y, '#ffe680'); } }, 2);
    const tree = (x, r, v, c0, c1, c2, trunk) => {
      grass(x, r, 1);
      rect(x, 6, 11, 4, 4, trunk); px(x, 6, 14, tones(trunk)[0]); px(x, 9, 11, tones(trunk)[0]);
      x.fillStyle = '#00000040'; x.fillRect(3, 14, 10, 2);
      const blob = (cx, cy, rr, col) => { for (let y = -rr; y <= rr; y++) for (let xx = -rr; xx <= rr; xx++) if (xx * xx + y * y <= rr * rr + rr * 0.6) px(x, cx + xx, cy + y, col); };
      blob(8, 7, 7, '#1b2a1f'); blob(8, 7, 6, c0); blob(7, 6, 5, c1); blob(6, 5, 3, c2);
      for (let i = 0; i < 6; i++) px(x, 3 + r.int(10), 2 + r.int(9), r() < .5 ? c2 : c0);
    };
    out['#'] = make((x, r, v) => tree(x, r, v, th.tr0, th.tr1, th.tr2, '#6b4226'), 2);
    out['T'] = make((x, r, v) => {
      grass(x, r, 1);
      rect(x, 7, 12, 2, 3, '#5a3a22');
      for (let y = 0; y < 13; y++) { const w = Math.floor((y % 5) * 0.9 + y * 0.35) + 1; for (let xx = -w; xx <= w; xx++) px(x, 8 + xx, y, xx < 0 ? th.p1 : th.p0); }
      for (let y = 1; y < 13; y += 3) px(x, 7, y, th.p2);
    }, 2);
    out['='] = make((x, r) => { rect(x, 0, 0, 16, 16, th.d1); for (let i = 0; i < 16; i++) px(x, r.int(16), r.int(16), r() < .5 ? th.d0 : th.d2); for (let i = 0; i < 2; i++) { const X = r.int(14), Y = r.int(14); px(x, X, Y, th.d0); px(x, X + 1, Y, th.d2); } }, 3);
    out['s'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#e8d49a'); for (let i = 0; i < 20; i++) px(x, r.int(16), r.int(16), r() < .5 ? '#d4bd7c' : '#f5e6b8'); }, 2);
    out['~'] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, th.w1);
      for (let i = 0; i < 4; i++) { const Y = (i * 4 + v) % 16, X = (i * 5 + v * 2) % 16; rect(x, X, Y, 4, 1, th.w2); rect(x, (X + 8) % 16, (Y + 2) % 16, 3, 1, th.w0); }
    }, 4);
    out['L'] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, '#c2301b');
      for (let i = 0; i < 6; i++) { const X = (i * 7 + v * 3) % 16, Y = (i * 5 + v) % 16; rect(x, X, Y, 3, 2, '#ff8c2a'); px(x, X + 1, Y, '#ffe066'); }
    }, 4);
    out['b'] = make(x => { rect(x, 0, 0, 16, 16, th.w1); rect(x, 0, 2, 16, 12, '#a0713f'); for (let i = 0; i < 16; i += 4) { rect(x, i, 2, 1, 12, '#6b4426'); } rect(x, 0, 2, 16, 1, '#c99a5e'); rect(x, 0, 13, 16, 1, '#4a2e18'); });
    out['B'] = make(x => { rect(x, 0, 0, 16, 16, th.w1); rect(x, 2, 0, 12, 16, '#a0713f'); for (let i = 0; i < 16; i += 4) { rect(x, 2, i, 12, 1, '#6b4426'); } rect(x, 2, 0, 1, 16, '#c99a5e'); rect(x, 13, 0, 1, 16, '#4a2e18'); });
    out['r'] = make((x, r) => {
      if (th.floor === 'c') { rect(x, 0, 0, 16, 16, th.c1); } else grass(x, r, 1);
      const blob = (cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) for (let xx = -rx; xx <= rx; xx++) if ((xx * xx) / (rx * rx) + (y * y) / (ry * ry) <= 1) px(x, cx + xx, cy + y, col); };
      x.fillStyle = '#00000035'; x.fillRect(2, 13, 13, 2);
      blob(8, 9, 7, 6, '#2a2430'); blob(8, 9, 6, 5, th.r0); blob(7, 8, 5, 4, th.r1); blob(6, 6, 2, 1, th.r2);
    }, 2);
    out['C'] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, th.r0);
      for (let y = 0; y < 16; y += 4) { rect(x, 0, y, 16, 1, tones(th.r0)[0]); for (let i = 0; i < 2; i++) rect(x, (r.int(4) * 4 + y) % 16, y + 1, 1, 3, tones(th.r0)[0]); }
      for (let i = 0; i < 10; i++) px(x, r.int(16), r.int(16), th.r1);
      rect(x, 0, 0, 16, 1, th.r2);
    }, 3);
    out['c'] = make((x, r) => { rect(x, 0, 0, 16, 16, th.c1); for (let i = 0; i < 14; i++) px(x, r.int(16), r.int(16), r() < .5 ? th.c0 : th.c2); }, 3);
    out['m'] = make((x, r) => { rect(x, 0, 0, 16, 16, th.d1); for (let i = 0; i < 16; i++) px(x, r.int(16), r.int(16), r() < .6 ? th.d0 : th.d2); if (r() < 0.5) { const X = r.int(13), Y = r.int(13); rect(x, X, Y, 3, 2, th.r1); px(x, X, Y, th.r2); } }, 3);
    out['*'] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, th.c1);
      const cc = th.crystal || '#7fe0ff'; const T = tones(cc);
      [[8, 2, 3], [4, 7, 2], [12, 6, 2]].forEach(([X, Y, w], i) => { for (let y = Y; y < 15; y++) { const ww = Math.min(w, Math.floor((y - Y) / 1.5) + 1); rect(x, X - ww, y, ww, 1, T[1]); rect(x, X, y, ww, 1, T[0]); } px(x, X - 1, Y + 2, T[3]); });
    });
    out['R'] = make((x, r, v) => {
      const c0 = th.roof, T = tones(c0);
      rect(x, 0, 0, 16, 16, T[1]);
      for (let y = 0; y < 16; y += 4) { rect(x, 0, y + 3, 16, 1, T[0]); for (let i = (y / 4) % 2 * 4; i < 16; i += 8) rect(x, i, y, 1, 3, T[0]); rect(x, 0, y, 16, 1, T[2]); }
    });
    const wall = (x, r) => { rect(x, 0, 0, 16, 16, th.wall); const T = tones(th.wall); for (let y = 3; y < 16; y += 4) rect(x, 0, y, 16, 1, T[0]); rect(x, 0, 15, 16, 1, '#3a2a22'); };
    out['H'] = make(wall);
    out['w'] = make((x, r) => { wall(x, r); rect(x, 3, 3, 10, 8, '#3a2a22'); rect(x, 4, 4, 8, 6, '#8fd0ff'); rect(x, 4, 4, 3, 2, '#d8f2ff'); rect(x, 7, 4, 1, 6, '#3a2a22'); rect(x, 4, 7, 8, 1, '#3a2a22'); rect(x, 2, 11, 12, 1, tones(th.wall)[2]); });
    out['D'] = make((x, r) => { wall(x, r); rect(x, 3, 2, 10, 14, '#3a2a22'); rect(x, 4, 3, 8, 13, th.door || '#8a5530'); rect(x, 4, 3, 8, 1, tones(th.door || '#8a5530')[2]); px(x, 10, 9, '#ffd166'); rect(x, 7, 3, 1, 13, tones(th.door || '#8a5530')[0]); });
    out['x'] = make((x, r) => { grass(x, r, 1); rect(x, 0, 5, 16, 2, '#c99a5e'); rect(x, 0, 10, 16, 2, '#c99a5e'); rect(x, 0, 7, 16, 1, '#6b4426'); rect(x, 0, 12, 16, 1, '#6b4426'); rect(x, 2, 3, 2, 12, '#e0b87a'); rect(x, 12, 3, 2, 12, '#e0b87a'); rect(x, 3, 3, 1, 12, '#6b4426'); rect(x, 13, 3, 1, 12, '#6b4426'); });
    out['S'] = make((x, r) => { if (th.floor === 'c') rect(x, 0, 0, 16, 16, th.c1); else grass(x, r, 1); rect(x, 7, 9, 2, 6, '#6b4426'); rect(x, 2, 2, 12, 8, '#4a2e18'); rect(x, 3, 3, 10, 6, '#c99a5e'); rect(x, 4, 4, 8, 1, '#8a6a3e'); rect(x, 4, 6, 6, 1, '#8a6a3e'); });
    out['F'] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, th.d1);
      rect(x, 1, 5, 14, 10, '#6e7a8c'); rect(x, 2, 6, 12, 8, '#9aa8bc'); rect(x, 3, 7, 10, 6, '#3fa7ff');
      rect(x, 4, 8 + (v % 2), 3, 1, '#bfe6ff'); rect(x, 9, 10 - (v % 2), 2, 1, '#bfe6ff');
      rect(x, 7, 1, 2, 7, '#9aa8bc'); rect(x, 6, 0 + (v % 2), 4, 2, '#bfe6ff'); px(x, 5, 3 + v % 2, '#bfe6ff'); px(x, 10, 3 + (v + 1) % 2, '#bfe6ff');
    }, 2);
    out['g'] = make((x, r) => { rect(x, 0, 0, 16, 16, th.d1); rect(x, 0, 0, 16, 16, '#3a2450'); for (let i = 1; i < 16; i += 3) rect(x, i, 0, 2, 16, '#8a4fff'); rect(x, 0, 0, 16, 2, '#c9a8ff'); rect(x, 0, 14, 16, 2, '#2a1a3a'); });
    // suelo y muro de piedra: oscuros por defecto; los temas con "stone" (faro) usan piedra clara
    const SF = th.stone ? th.stone.floor : ['#2c2638', '#3a3348', '#211c2b', '#363046'];
    const SW = th.stone ? th.stone.wall : ['#4a4060', '#2a2438', '#6a5f84', '#8a4fff'];
    out['O'] = make((x, r) => { rect(x, 0, 0, 16, 16, SF[0]); rect(x, 0, 0, 16, 1, SF[1]); rect(x, 0, 0, 1, 16, SF[1]); rect(x, 15, 0, 1, 16, SF[2]); rect(x, 0, 15, 16, 1, SF[2]); for (let i = 0; i < 5; i++) px(x, r.int(16), r.int(16), SF[3]); }, 2);
    out['X'] = make((x, r) => { rect(x, 0, 0, 16, 16, SW[0]); for (let y = 0; y < 16; y += 4) { rect(x, 0, y + 3, 16, 1, SW[1]); rect(x, (y / 4) % 2 * 8, y, 1, 3, SW[1]); } rect(x, 0, 0, 16, 1, SW[2]); px(x, 4 + r.int(8), 6, SW[3]); });
    // puerto: tejado de la otra orilla, almacenes, barcas, andamios y ruinas
    out['P'] = make((x, r, v) => {
      const T = tones(th.roof2 || '#4d6fb0');
      rect(x, 0, 0, 16, 16, T[1]);
      for (let y = 0; y < 16; y += 4) { rect(x, 0, y + 3, 16, 1, T[0]); for (let i = (y / 4) % 2 * 4; i < 16; i += 8) rect(x, i, y, 1, 3, T[0]); rect(x, 0, y, 16, 1, T[2]); }
    });
    out['G'] = make(x => { rect(x, 0, 0, 16, 16, '#7a828c'); for (let i = 1; i < 16; i += 3) rect(x, i, 0, 1, 16, '#5a626c'); rect(x, 0, 0, 16, 1, '#a4acb6'); rect(x, 0, 15, 16, 1, '#4a525c'); });
    out['W'] = make(x => { rect(x, 0, 0, 16, 16, '#8a6a48'); for (let i = 0; i < 16; i += 4) rect(x, i, 0, 1, 16, '#5a4430'); rect(x, 0, 15, 16, 1, '#3a2a1a'); rect(x, 0, 0, 16, 1, '#a88a64'); });
    out['V'] = make((x, r, v) => {
      rect(x, 0, 0, 16, 16, th.w1); rect(x, 0, 13, 16, 1, th.w2);
      rect(x, 2, 8, 12, 4, '#8a5530'); rect(x, 1, 7, 14, 1, '#c99a5e'); rect(x, 3, 12, 10, 1, '#4a2e18');
      rect(x, 7, 1, 1, 7, '#5a3a22'); rect(x, 8, 1 + (v % 2), 4, 5, '#f4f1de'); rect(x, 8, 1 + (v % 2), 4, 1, '#ffffff');
    }, 2);
    out['J'] = make((x, r) => { grass(x, r, 1); rect(x, 1, 2, 2, 14, '#b07a48'); rect(x, 13, 2, 2, 14, '#b07a48'); rect(x, 0, 4, 16, 2, '#c99a5e'); rect(x, 0, 10, 16, 2, '#c99a5e'); for (let i = 0; i < 4; i++) px(x, 4 + i * 2, 6 + i, '#8a5530'); });
    out['q'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#9a8a70'); for (let i = 0; i < 14; i++) { const X = r.int(14), Y = r.int(14); rect(x, X, Y, 2 + r.int(2), 2, r() < .5 ? '#6e6658' : '#b0a690'); } rect(x, 2, 9, 10, 2, '#6b4426'); rect(x, 6, 3, 2, 9, '#5a3a22'); });
    // faro alto (linterna) y niebla del rescate (Z: se puede pisar; z: muro escondido en la niebla)
    out['a'] = make((x, r, v) => { rect(x, 0, 0, 16, 16, th.g1); rect(x, 3, 1, 10, 3, '#c2412f'); rect(x, 7, 0, 2, 1, '#8a2a1e'); rect(x, 4, 4, 8, 8, '#3a3a44'); rect(x, 5, 5, 6, 6, v ? '#ffe680' : '#fff4b0'); rect(x, 3, 12, 10, 4, '#ece6da'); rect(x, 3, 12, 10, 1, '#c9c0b0'); }, 2);
    const fog = (x, r, v) => { rect(x, 0, 0, 16, 16, '#1b1e2c'); for (let i = 0; i < 14; i++) px(x, r.int(16), r.int(16), r() < .5 ? '#262a3c' : '#14161f'); for (let i = 0; i < 3; i++) rect(x, r.int(12), r.int(14), 4, 1, '#2e3348'); };
    out['Z'] = make(fog, 3); out['z'] = make(fog, 3);
    // cuerda del rescate (ruta Sombra) sobre tierra y sobre el agua; carro del prologo
    out['y'] = make((x, r) => { rect(x, 0, 0, 16, 16, th.d1); for (let i = 0; i < 10; i++) px(x, r.int(16), r.int(16), th.d0); for (let i = 0; i < 16; i++) px(x, i, 8 + ((i >> 1) % 2), '#e0c890'); });
    // senda de Aurevia (camino dorado que brilla) y callejas apagadas (lo que la senda deja de ensenar)
    out['^'] = make((x, r, v) => { rect(x, 0, 0, 16, 16, th.d1); for (let i = 0; i < 12; i++) px(x, r.int(16), r.int(16), th.d0); rect(x, 6, 0, 4, 16, v ? '#e8c060' : '#f2d27a'); rect(x, 7, 0, 2, 16, v ? '#fff2b0' : '#ffe680'); for (let i = 0; i < 3; i++) px(x, 5 + r.int(6), r.int(16), '#ffffff'); }, 2);
    out['_'] = make((x, r) => { rect(x, 0, 0, 16, 16, tones(th.d1)[0]); for (let i = 0; i < 14; i++) px(x, r.int(16), r.int(16), r() < .5 ? '#2a2a34' : tones(th.d1)[1]); });
    out['&'] = make(x => { rect(x, 0, 0, 16, 16, th.d1); rect(x, 1, 3, 14, 8, '#8a5530'); rect(x, 1, 3, 14, 1, '#c99a5e'); rect(x, 2, 1, 12, 2, '#d8cfb8'); rect(x, 2, 11, 4, 4, '#3a2a1a'); rect(x, 10, 11, 4, 4, '#3a2a1a'); rect(x, 3, 12, 2, 2, '#8a6a48'); rect(x, 11, 12, 2, 2, '#8a6a48'); });
    out['v'] = make((x, r, v) => { rect(x, 0, 0, 16, 16, '#07040c'); for (let i = 0; i < 4; i++) px(x, (i * 5 + v * 3) % 16, (i * 7 + v) % 16, '#4a2a7a'); }, 2);
    out['l'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#d9cbb0'); rect(x, 0, 0, 16, 1, '#c4b493'); rect(x, 0, 0, 1, 16, '#c4b493'); rect(x, 8, 0, 1, 16, '#e8dcc4'); });
    out['Y'] = make(x => { rect(x, 0, 0, 16, 16, '#8fa3b8'); rect(x, 0, 12, 16, 4, '#5f7088'); rect(x, 0, 12, 16, 1, '#c9d6e3'); rect(x, 0, 0, 16, 2, '#6f8198'); });
    out['K'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#5a3a22'); rect(x, 1, 1, 14, 14, '#3a2414'); for (let s = 0; s < 3; s++) { for (let i = 0; i < 6; i++) rect(x, 2 + i * 2, 2 + s * 5, 2, 4, ['#e84a5f', '#4d9de0', '#ffd166', '#3bb273', '#c264d9'][r.int(5)]); rect(x, 1, 6 + s * 5, 14, 1, '#5a3a22'); } });
    out['M'] = make((x, r, v) => { rect(x, 0, 0, 16, 16, '#d9cbb0'); rect(x, 1, 2, 14, 13, '#3d4a66'); rect(x, 2, 3, 12, 6, '#1b1424'); rect(x, 3, 4, 10, 4, v ? '#5fd3ff' : '#9a5cff'); rect(x, 3, 11, 3, 2, '#ff6b35'); rect(x, 7, 11, 3, 2, '#5fd35f'); rect(x, 11, 11, 2, 2, '#ffd23f'); rect(x, 1, 2, 14, 1, '#6c7fa6'); }, 2);
    out['t'] = make(x => { rect(x, 0, 0, 16, 16, '#d9cbb0'); rect(x, 1, 4, 14, 8, '#8a5530'); rect(x, 1, 4, 14, 2, '#b07a48'); rect(x, 2, 12, 2, 3, '#5a3a22'); rect(x, 12, 12, 2, 3, '#5a3a22'); rect(x, 4, 2, 4, 3, '#f4f1de'); rect(x, 9, 3, 3, 2, '#3fa7ff'); });
    out['e'] = make((x, r, v) => { rect(x, 0, 0, 16, 16, SF[0]); rect(x, 3, 10, 10, 5, '#6a5f84'); rect(x, 4, 10, 8, 1, '#9a8fb8'); const cc = ['#ff6b35', '#3fa7ff', '#5fd35f', '#ffd23f'][v % 4]; rect(x, 6, 2, 4, 8, cc); rect(x, 7, 1, 2, 1, cc); rect(x, 7, 3, 1, 4, '#ffffff'); }, 4);
    out['h'] = make(x => { rect(x, 0, 0, 16, 16, th.c1 || '#555'); rect(x, 2, 2, 12, 12, '#120c18'); for (let i = 0; i < 4; i++) rect(x, 3, 3 + i * 3, 10, 1, '#4a3a5a'); });
    out['p'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#a0713f'); for (let y = 0; y < 16; y += 4) { rect(x, 0, y, 16, 1, '#6b4426'); rect(x, (y * 3) % 16, y, 1, 4, '#6b4426'); } });
    out['n'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#eef4ff'); for (let i = 0; i < 12; i++) px(x, r.int(16), r.int(16), r() < .5 ? '#d0dcf0' : '#ffffff'); }, 2);
    // faro viejo (muro blanco con franjas rojas), monumento del armisticio y campanas del santuario
    out['A'] = make((x, r) => { rect(x, 0, 0, 16, 16, '#ece6da'); rect(x, 0, 5, 16, 4, '#c2412f'); rect(x, 0, 5, 16, 1, '#e0705c'); rect(x, 0, 8, 16, 1, '#8a2a1e'); rect(x, 0, 0, 1, 16, '#c9c0b0'); rect(x, 15, 0, 1, 16, '#a89e8c'); for (let i = 0; i < 4; i++) px(x, 2 + r.int(12), 10 + r.int(5), '#d8d0c0'); });
    out['U'] = make((x, r) => { grass(x, r, 1); x.fillStyle = '#00000035'; x.fillRect(2, 13, 13, 2); rect(x, 3, 3, 10, 11, '#6e7480'); rect(x, 4, 2, 8, 1, '#6e7480'); rect(x, 4, 3, 8, 10, '#9aa2ae'); rect(x, 4, 3, 8, 1, '#c4ccd6'); for (let y = 5; y < 12; y += 2) rect(x, 5, y, 6, 1, '#6e7480'); rect(x, 2, 13, 12, 2, '#5a606a'); });
    out['Q'] = make(x => { rect(x, 0, 0, 16, 16, '#2c2638'); rect(x, 7, 0, 2, 3, '#6a5f84'); rect(x, 4, 3, 8, 2, '#c99a3e'); rect(x, 3, 5, 10, 6, '#d9a640'); rect(x, 2, 11, 12, 2, '#b07e2a'); rect(x, 4, 5, 2, 5, '#f2d27a'); rect(x, 7, 13, 2, 2, '#8a6420'); });
    out[' '] = make(x => { rect(x, 0, 0, 16, 16, '#000'); });
    this.themes[theme] = out;
    return out;
  },
};
const SOLID = new Set(['#', 'T', '~', 'L', 'r', 'C', 'H', 'w', 'R', 'x', 'S', 'F', 'g', 'X', 'v', 'Y', 'K', 'M', 't', 'e', '*', ' ', 'k', 'A', 'U', 'Q', 'P', 'G', 'W', 'V', 'J', 'q', 'a', 'z', '&']);
const ANIM_TILES = { '~': 4, 'L': 4, 'F': 2, ',': 1, 'M': 2, 'e': 4, 'v': 2, 'V': 2, 'a': 2, '^': 2 };
const THEMES = {
  // faro viejo: piedra clara y calida (sin restos de la antigua fortaleza)
  faro: { g0: '#b8ae98', g1: '#c9bfa8', g2: '#ddd4c0', t0: '#8a8270', t1: '#9a927e', t2: '#b0a890', tr0: '#7a8a6a', tr1: '#8a9a78', tr2: '#a8b894',
    p0: '#5a6a5a', p1: '#6a7a6a', p2: '#8a9a8a', d0: '#a89e88', d1: '#bfb59e', d2: '#d6cdb8', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff',
    r0: '#8a8270', r1: '#a49a86', r2: '#c4baa6', c0: '#b0a690', c1: '#c9bfa8', c2: '#ddd4c0', floor: 'c', crystal: '#ffd166', roof: '#c2412f', wall: '#ece6da',
    stone: { floor: ['#cfc6b2', '#e2dac8', '#aaa08a', '#d8d0bc'], wall: ['#9a907c', '#6e6656', '#c4baa6', '#ffd166'] } },
  // galerias del dique: piedra gris y canales de agua
  dique: { g0: '#5a6470', g1: '#66707c', g2: '#7a848e', t0: '#4a545e', t1: '#5a646e', t2: '#6a747e', tr0: '#4a545e', tr1: '#5a646e', tr2: '#6a747e',
    p0: '#4a545e', p1: '#5a646e', p2: '#6a747e', d0: '#5a6068', d1: '#6e747c', d2: '#848a92', w0: '#1f5a8a', w1: '#2f78b0', w2: '#8fc4e8',
    r0: '#58626e', r1: '#76808c', r2: '#a4aeb8', c0: '#3e464e', c1: '#4c555e', c2: '#5c6670', floor: 'c', crystal: '#7fe0ff', roof: '#58626e', wall: '#76808c' },
  // noche de hace cien anos (prologo)
  noche: { g0: '#1f3a32', g1: '#26463c', g2: '#30564a', t0: '#163028', t1: '#1d3a30', t2: '#26483c', tr0: '#122a22', tr1: '#1a3a2e', tr2: '#26503e',
    p0: '#122a22', p1: '#1a3a2e', p2: '#26503e', d0: '#4a4436', d1: '#5a5242', d2: '#6e6652', w0: '#0f2a4a', w1: '#18406a', w2: '#4a7aa8',
    r0: '#3a3a44', r1: '#4a4a56', r2: '#6a6a78', c0: '#2a2a32', c1: '#34343e', c2: '#40404c', roof: '#5a3a2a', wall: '#6e6250', door: '#3a2a1a' },
  verde: { g0: '#4fa64a', g1: '#5fbf55', g2: '#7fd96a', t0: '#2f7a35', t1: '#3e9443', t2: '#5cb85a', tr0: '#2d7a3a', tr1: '#3f9a48', tr2: '#6cc463',
    p0: '#2a6b3a', p1: '#3a8a48', p2: '#5aa860', d0: '#b8925c', d1: '#d1ad74', d2: '#e3c591', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff',
    r0: '#7a7684', r1: '#9a96a6', r2: '#c4c0ce', c0: '#5a5266', c1: '#6e667a', c2: '#857c92', roof: '#d9534f', wall: '#f0e2c4', door: '#8a5530' },
  bosque: { g0: '#2f7a3a', g1: '#3a8f44', g2: '#55a85a', t0: '#1f5a2a', t1: '#2a7034', t2: '#3f8f46', tr0: '#1d5a2c', tr1: '#2a7438', tr2: '#4a9a50',
    p0: '#1b4f2c', p1: '#286a38', p2: '#3d8a4a', d0: '#8f7048', d1: '#a8875a', d2: '#c2a274', w0: '#1f5a8a', w1: '#2f78b0', w2: '#8fc4e8',
    r0: '#6a6a70', r1: '#8a8a92', r2: '#b0b0ba', c0: '#4a4a52', c1: '#5a5a64', c2: '#6e6e78', roof: '#7b4ee0', wall: '#e8dcc4' },
  ceniza: { g0: '#8a9a4a', g1: '#9fae58', g2: '#bcc878', t0: '#6a7a30', t1: '#7f8f3c', t2: '#a0ad55', tr0: '#7a6a3a', tr1: '#998648', tr2: '#c4ae64',
    p0: '#6a5a30', p1: '#857240', p2: '#a89058', d0: '#a88a6a', d1: '#c2a684', d2: '#d9c29e', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff',
    r0: '#7a5a4a', r1: '#9a7562', r2: '#c49a82', c0: '#5a4040', c1: '#6e5050', c2: '#856262', roof: '#c2541f', roof2: '#5a6fb0', wall: '#e8d0b0', door: '#5a3a22' },
  cueva: { g0: '#5a4a52', g1: '#6a5862', g2: '#7a6872', t0: '#4a3a42', t1: '#5a4a52', t2: '#6a5a62', tr0: '#4a3a42', tr1: '#5a4a52', tr2: '#6a5a62',
    p0: '#4a3a42', p1: '#5a4a52', p2: '#6a5a62', d0: '#5a3a32', d1: '#6e4a40', d2: '#855a4e', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff',
    r0: '#5c3a34', r1: '#7a4c42', r2: '#a06656', c0: '#3a2a2a', c1: '#4a3434', c2: '#5c4242', floor: 'c', crystal: '#ff8c42', roof: '#5a3a22', wall: '#6e4a40' },
  lago: { g0: '#4fae7a', g1: '#5fc48a', g2: '#85dca6', t0: '#2f8a5a', t1: '#3ea06a', t2: '#5cbf88', tr0: '#2d7a5a', tr1: '#3f9a6a', tr2: '#6cc48e',
    p0: '#2a6b4a', p1: '#3a8a5a', p2: '#5aa878', d0: '#c9b88a', d1: '#e0d0a0', d2: '#efe2bc', w0: '#1f6ab0', w1: '#3fa0e0', w2: '#bfeaff',
    r0: '#7a8a94', r1: '#9aaab4', r2: '#c4d4de', c0: '#5a6a74', c1: '#6e7e88', c2: '#85959e', roof: '#3f86e8', wall: '#f0f0e8' },
  pico: { g0: '#7a8a7a', g1: '#8a9a88', g2: '#a6b4a2', t0: '#5a6a5a', t1: '#6a7a6a', t2: '#8a9a8a', tr0: '#3a5a4a', tr1: '#4a6a5a', tr2: '#6a8a78',
    p0: '#2f4a42', p1: '#3f5a52', p2: '#5a7a6e', d0: '#7a7484', d1: '#8f8999', d2: '#a8a2b2', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff',
    r0: '#5a5468', r1: '#78728a', r2: '#a09ab2', c0: '#4a4458', c1: '#5a5468', c2: '#6e6880', crystal: '#ffd23f', roof: '#5a5468', wall: '#c4c0ce' },
  nula: { g0: '#3a3448', g1: '#443d54', g2: '#524a64', t0: '#2a2438', t1: '#3a3448', t2: '#4a4458', tr0: '#2a2438', tr1: '#3a3448', tr2: '#5a4a74',
    p0: '#2a2438', p1: '#3a3448', p2: '#4a4458', d0: '#3a3448', d1: '#4a4458', d2: '#5a5468', w0: '#2a1a4a', w1: '#3a2a6a', w2: '#8a6ab0',
    r0: '#4a4060', r1: '#5a5070', r2: '#7a6f94', c0: '#2c2638', c1: '#363046', c2: '#423a54', floor: 'c', crystal: '#9a5cff', roof: '#2b2d42', wall: '#4a4060' },
  lab: { g0: '#4fa64a', g1: '#5fbf55', g2: '#7fd96a', t0: '#2f7a35', t1: '#3e9443', t2: '#5cb85a', tr0: '#2d7a3a', tr1: '#3f9a48', tr2: '#6cc463',
    p0: '#2a6b3a', p1: '#3a8a48', p2: '#5aa860', d0: '#b8925c', d1: '#d1ad74', d2: '#e3c591', w0: '#2a64c4', w1: '#3f86e8', w2: '#9fd0ff',
    r0: '#7a7684', r1: '#9a96a6', r2: '#c4c0ce', c0: '#5a5266', c1: '#d9cbb0', c2: '#857c92', floor: 'c', roof: '#d9534f', wall: '#f0e2c4' },
};

// --------------------------------------------------------- fondos de combate
const BattleBG = {
  cache: {},
  get(kind) {
    if (this.cache[kind]) return this.cache[kind];
    const [c, x] = makeCanvas(W, H);
    const cfg = {
      grass: ['#8fd3ff', '#d8f3ff', '#6cc463', '#4fa64a', '#3e8a3a'],
      forest: ['#5aa89a', '#a8e0c8', '#3a8f44', '#2f7a3a', '#1f5a2a'],
      cave: ['#2a1c24', '#4a3036', '#6e4a40', '#5c3a34', '#3a2420'],
      water: ['#7fd0ff', '#e0f6ff', '#5fc48a', '#3fa0e0', '#2a78c0'],
      mountain: ['#6a7a9a', '#b8c4d8', '#8a9a88', '#78728a', '#5a5468'],
      fortress: ['#1a1028', '#3a2450', '#4a4060', '#3a3448', '#2a2438'],
      tower: ['#140c2a', '#4a2a7a', '#6a5f84', '#4a4060', '#2c2638'],
      arena: ['#2a1a4a', '#8a4fff', '#5a5070', '#4a4060', '#3a3448'],
      lab: ['#8fa3b8', '#c9d6e3', '#d9cbb0', '#c4b493', '#a89878'],
      // Las Cuatro Tierras
      luz: ['#ffd98a', '#fff6d8', '#d9c46a', '#c4a84e', '#a88a3a'],
      sombra: ['#1a1230', '#4a3270', '#3d305a', '#2e2449', '#1d1730'],
      desierto: ['#7fc8f0', '#ffe8c0', '#e8cc96', '#d6b277', '#c49a62'],
      volcan: ['#2a0e0a', '#8a2a14', '#4a332e', '#3a2a27', '#241a1a'],
    }[kind] || ['#8fd3ff', '#d8f3ff', '#6cc463', '#4fa64a', '#3e8a3a'];
    const bioBg = { luz: 'luz', sombra: 'sombra', desierto: 'arena', volcan: 'fuego' }[kind];
    const g = x.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, cfg[0]); g.addColorStop(1, cfg[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, 150);
    const r = RNG(hashStr(kind));
    // capas lejanas
    const hills = (base, amp, col, freq, seed) => { x.fillStyle = col; for (let X = 0; X < W; X++) { const y = base + Math.sin(X * freq + seed) * amp + Math.sin(X * freq * 2.7 + seed * 2) * amp * 0.4; x.fillRect(X, Math.floor(y), 1, 200); } };
    if (kind === 'cave' || kind === 'fortress' || kind === 'tower') {
      for (let i = 0; i < 40; i++) { x.fillStyle = r() < 0.5 ? cfg[2] + '60' : cfg[3] + '50'; const X = r.int(W), w = 6 + r.int(20); x.fillRect(X, 0, w, 20 + r.int(60)); }
      if (kind !== 'cave') for (let i = 0; i < 60; i++) { x.fillStyle = '#ffffff' + (20 + r.int(60)).toString(16); x.fillRect(r.int(W), r.int(140), 1, 1); }
    } else {
      for (let i = 0; i < 5; i++) { x.fillStyle = '#ffffffb0'; const X = r.int(W), Y = 15 + r.int(50); for (let j = 0; j < 4; j++) x.fillRect(X + j * 8 - 4, Y - (j % 2) * 4, 22, 7); }
    }
    if (kind === 'sombra' || kind === 'volcan') for (let i = 0; i < 50; i++) { x.fillStyle = kind === 'sombra' ? '#c9a8ff' + (30 + r.int(80)).toString(16) : '#ffb060' + (30 + r.int(60)).toString(16); x.fillRect(r.int(W), r.int(110), 1, 1); }
    if (kind === 'volcan') { x.fillStyle = '#1e1212'; x.beginPath(); x.moveTo(250, 112); x.lineTo(330, 40); x.lineTo(350, 40); x.lineTo(440, 112); x.fill(); x.fillStyle = '#ff6a1a'; x.fillRect(332, 38, 16, 4); x.fillStyle = '#ffb347'; x.fillRect(336, 36, 8, 3); }
    hills(110, 10, cfg[3] + 'aa', 0.02, r() * 10);
    // arboles de su tierra en el horizonte
    if (bioBg) {
      const ok = typeof Biomas !== 'undefined' && Biomas.ready();
      if (ok) {
        const im = Biomas.img[bioBg + '_arbol'], sm = Biomas.img[bioBg + '_arbol_s'];
        for (let i = 0; i < 9; i++) { const t = i % 2 ? sm : im, X = 10 + i * 55 + r.int(20); x.globalAlpha = 0.85; x.drawImage(t, X, 132 - t.height); }
        x.globalAlpha = 1;
      }
    }
    hills(126, 7, cfg[2], 0.035, r() * 10);
    x.fillStyle = cfg[2]; x.fillRect(0, 140, W, H);    for (let i = 0; i < 400; i++) { x.fillStyle = r() < .5 ? cfg[3] : cfg[4]; x.fillRect(r.int(W), 140 + r.int(130), 2, 1); }
    // plataformas
    const plat = (cx, cy, rx, ry) => {
      x.fillStyle = cfg[4]; x.beginPath(); x.ellipse(cx, cy + 3, rx, ry, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = cfg[3]; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = mixHex(cfg[3], '#ffffff', 0.15); x.beginPath(); x.ellipse(cx - 6, cy - 2, rx * 0.8, ry * 0.6, 0, 0, Math.PI * 2); x.fill();
    };
    plat(355, 122, 70, 14); plat(125, 196, 84, 17);
    if (!bioBg || Biomas.ready()) this.cache[kind] = c;   // sin las imagenes aun cargadas no se guarda
    return c;
  },
};

// --------------------------------------------------------- iconos de objetos (12x12)
const Icons = {
  cache: {},
  item(id) {
    if (this.cache[id]) return this.cache[id];
    const [c, x] = makeCanvas(12, 12);
    const px = (X, Y, col) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
    const disk = (cx, cy, rr, col) => { for (let y = -rr; y <= rr; y++) for (let xx = -rr; xx <= rr; xx++) if (xx * xx + y * y <= rr * rr + 0.5) px(cx + xx, cy + y, col); };
    if (id.includes('esfera')) {
      const top = id === 'esfera' ? '#e84a5f' : id === 'superesfera' ? '#3f86e8' : '#2b2d42';
      disk(6, 6, 5, '#1b1424'); disk(6, 6, 4, '#f4f1de');
      for (let y = 1; y < 6; y++) for (let xx = 1; xx < 11; xx++) if ((xx - 6) ** 2 + (y - 6) ** 2 <= 16.5) px(xx, y, top);
      x.fillStyle = '#1b1424'; x.fillRect(1, 6, 10, 1); disk(6, 6, 1, '#1b1424'); px(6, 6, '#fff'); px(4, 3, '#ffffffa0');
      if (id === 'ultraesfera') { px(4, 4, '#ffd23f'); px(8, 4, '#ffd23f'); }
    } else if (id.includes('pocion')) {
      const col = id === 'pocion' ? '#e84a5f' : id === 'superpocion' ? '#c264d9' : '#3fa7ff';
      x.fillStyle = '#1b1424'; x.fillRect(3, 3, 6, 8); x.fillRect(4, 1, 4, 2);
      x.fillStyle = '#d8e8ff'; x.fillRect(4, 4, 4, 6); x.fillStyle = col; x.fillRect(4, 6, 4, 4); x.fillStyle = '#8a5530'; x.fillRect(5, 1, 2, 2); px(4, 4, '#fff');
    } else if (id === 'remedio') {
      x.fillStyle = '#1b1424'; x.fillRect(2, 2, 8, 8); x.fillStyle = '#f4f1de'; x.fillRect(3, 3, 6, 6); x.fillStyle = '#3bb273'; x.fillRect(5, 3, 2, 6); x.fillRect(3, 5, 6, 2);
    } else if (id === 'tonico') {
      x.fillStyle = '#1b1424'; x.fillRect(4, 1, 4, 10); x.fillStyle = '#ffd23f'; x.fillRect(5, 2, 2, 8); px(5, 3, '#fff');
      x.fillStyle = '#ff8c42'; x.fillRect(5, 6, 2, 4);
    } else if (id === 'revivir') {
      x.fillStyle = '#1b1424'; x.fillRect(5, 0, 2, 12); x.fillRect(1, 4, 10, 3); x.fillStyle = '#ffd23f'; x.fillRect(6, 1, 1, 10); x.fillRect(2, 5, 9, 1);
    } else { disk(6, 6, 4, '#ffd166'); }
    this.cache[id] = c;
    return c;
  },
  // icono de elemento 8x8 (gema de color)
  el(elm) {
    const key = 'el' + elm; if (this.cache[key]) return this.cache[key];
    const [c, x] = makeCanvas(8, 8); const T = tones(EL_INFO[elm].c);
    const rows = ['..oooo..', '.o3322o.', 'o332211o', 'o321110o', 'o211100o', 'o111000o', '.o1000o.', '..oooo..'];
    rows.forEach((r, y) => [...r].forEach((ch, xx) => { if (ch === '.') return; x.fillStyle = ch === 'o' ? T.outline : T[+ch]; x.fillRect(xx, y, 1, 1); }));
    this.cache[key] = c; return c;
  },
};

// --------------------------------------------------------- particulas
const Particles = {
  list: [],
  add(p) { this.list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, t: 0, size: 2, col: '#fff', drag: 1, shape: 'sq' }, p)); },
  burst(x, y, n, col, opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = (opts.angle != null ? opts.angle : 0) + (Math.random() - 0.5) * (opts.spread != null ? opts.spread : Math.PI * 2);
      const s = (opts.speed || 60) * (0.4 + Math.random() * 0.8);
      this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: opts.g || 0, life: (opts.life || 0.6) * (0.6 + Math.random() * 0.6),
        size: opts.size || (1 + Math.floor(Math.random() * 3)), col: Array.isArray(col) ? col[Math.floor(Math.random() * col.length)] : col, drag: opts.drag || 0.96, shape: opts.shape || 'sq' });
    }
  },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.t += dt;
      if (p.t >= p.life) { this.list.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt;
    }
  },
  draw(c) {
    for (const p of this.list) {
      const a = 1 - p.t / p.life; c.globalAlpha = Math.min(1, a * 1.5);
      c.fillStyle = p.col; const s = Math.max(1, Math.round(p.size * (p.shape === 'shrink' ? a : 1)));
      c.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    c.globalAlpha = 1;
  },
  clear() { this.list = []; },
};
