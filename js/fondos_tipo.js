'use strict';
// =====================================================================
//  FONDOS POR TIPO detras de cada eco (menu Equipo, Reserva, DATOS, mochila...)
//  Cada tipo tiene su escena: llamas para Fuego, olas y burbujas para Agua, hojas para Planta, rayos para
//  Rayo, escamas para Dragon, copos para Hielo, sol para Luz, luna y estrellas para Sombra... Con dos tipos,
//  el segundo entra en diagonal. Se pinta una vez por tamano (a la resolucion de pantalla) y se guarda.
// =====================================================================
const FondosTipo = {
  cache: {},
  hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; },
  mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); },
  css(c, a = 1) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; },
  // colores de cada tipo: [fondo oscuro, medio, motivo, brillo]
  pal(el) {
    const I = EL_INFO[el] || EL_INFO.NORMAL, c = this.hex(I.c), d = this.hex(I.d), k = [12, 10, 22];
    return { deep: this.mix(d, k, 0.55), mid: this.mix(d, c, 0.25), mot: c, glow: this.mix(c, [255, 255, 255], 0.45) };
  },
  // motivo de cada tipo, en un rectangulo de w x h (coordenadas locales)
  motivo(x, el, w, h, P, rnd) {
    const M = P.mot, L = P.glow, A = (a) => this.css(M, a), B = (a) => this.css(L, a);
    x.lineCap = 'round'; x.lineJoin = 'round';
    const n = Math.max(3, Math.round(w * h / 260));
    switch (el) {
      case 'FUEGO':
        for (let i = 0; i < 6; i++) {
          const fx = (i + 0.5) * w / 6 + (rnd() - 0.5) * 4, fh = h * (0.35 + rnd() * 0.35), fw = w / 6 * 0.9;
          x.fillStyle = A(0.35); x.beginPath(); x.moveTo(fx - fw / 2, h); x.quadraticCurveTo(fx - fw * 0.6, h - fh * 0.5, fx, h - fh); x.quadraticCurveTo(fx + fw * 0.6, h - fh * 0.5, fx + fw / 2, h); x.fill();
          x.fillStyle = B(0.28); x.beginPath(); x.moveTo(fx - fw / 4, h); x.quadraticCurveTo(fx - fw * 0.3, h - fh * 0.3, fx, h - fh * 0.6); x.quadraticCurveTo(fx + fw * 0.3, h - fh * 0.3, fx + fw / 4, h); x.fill();
        }
        for (let i = 0; i < n; i++) { x.fillStyle = B(0.5); x.fillRect(rnd() * w, rnd() * h * 0.6, 1, 1); }
        break;
      case 'AGUA':
        x.lineWidth = 1;
        for (let k = 0; k < 4; k++) { const yy = h * (0.35 + k * 0.17); x.strokeStyle = A(0.3 - k * 0.04); x.beginPath(); for (let u = 0; u <= w; u += 2) x.lineTo(u, yy + Math.sin(u * 0.35 + k * 1.7) * 2); x.stroke(); }
        for (let i = 0; i < n; i++) { x.strokeStyle = B(0.45); x.beginPath(); x.arc(rnd() * w, rnd() * h * 0.7, 0.8 + rnd() * 1.8, 0, 7); x.stroke(); }
        break;
      case 'PLANTA':
        for (let i = 0; i < n + 2; i++) {
          const lx = rnd() * w, ly = rnd() * h, s = 3 + rnd() * 4, a = rnd() * 6.3;
          x.save(); x.translate(lx, ly); x.rotate(a); x.fillStyle = A(0.32); x.beginPath(); x.ellipse(0, 0, s, s * 0.45, 0, 0, 7); x.fill();
          x.strokeStyle = B(0.35); x.lineWidth = 0.5; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke(); x.restore();
        }
        x.strokeStyle = A(0.3); x.lineWidth = 1; for (let i = 0; i < 3; i++) { const sx = rnd() * w; x.beginPath(); x.moveTo(sx, h); x.quadraticCurveTo(sx + 6, h * 0.6, sx - 2, h * 0.3); x.stroke(); }
        break;
      case 'RAYO':
        x.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
          let bx = (i + 0.5) * w / 3 + (rnd() - 0.5) * 6, by = 0; x.strokeStyle = A(0.45); x.beginPath(); x.moveTo(bx, by);
          while (by < h) { bx += (rnd() - 0.5) * 9; by += 4 + rnd() * 5; x.lineTo(bx, by); } x.stroke();
        }
        for (let i = 0; i < n; i++) { x.fillStyle = B(0.55); const px = rnd() * w, py = rnd() * h; x.fillRect(px, py, 1, 1); x.fillRect(px - 1, py, 3, 0.5); }
        break;
      case 'DRAGON':
        x.lineWidth = 0.8;
        for (let yy = 0, r = 0; yy < h + 6; yy += 5, r++) for (let u = (r % 2) * 4; u < w + 8; u += 8) { x.strokeStyle = A(0.3); x.beginPath(); x.arc(u, yy, 4, 0.15, Math.PI - 0.15); x.stroke(); }
        x.fillStyle = B(0.3); for (let i = 0; i < n / 2; i++) x.fillRect(rnd() * w, rnd() * h, 1, 1);
        break;
      case 'TIERRA':
        for (let k = 0; k < 4; k++) { const yy = h * (0.45 + k * 0.15); x.fillStyle = A(0.14 + k * 0.05); x.beginPath(); x.moveTo(0, yy); for (let u = 0; u <= w; u += 4) x.lineTo(u, yy + Math.sin(u * 0.2 + k) * 1.5); x.lineTo(w, h); x.lineTo(0, h); x.fill(); }
        for (let i = 0; i < n; i++) { x.fillStyle = B(0.35); x.beginPath(); x.ellipse(rnd() * w, h * 0.5 + rnd() * h * 0.5, 1 + rnd() * 1.5, 0.8 + rnd(), 0, 0, 7); x.fill(); }
        break;
      case 'ARENA':
        x.lineWidth = 0.8;
        for (let k = 0; k < 5; k++) { const yy = h * (0.25 + k * 0.16); x.strokeStyle = A(0.28); x.beginPath(); for (let u = 0; u <= w; u += 2) x.lineTo(u, yy + Math.sin(u * 0.12 + k * 2) * 3); x.stroke(); }
        for (let i = 0; i < n * 2; i++) { x.fillStyle = B(0.35); x.fillRect(rnd() * w, rnd() * h, 0.8, 0.8); }
        break;
      case 'BICHO': {
        const r = 4, dx = r * 1.73;
        x.strokeStyle = A(0.3); x.lineWidth = 0.7;
        for (let yy = 0, row = 0; yy < h + r; yy += r * 1.5, row++) for (let u = (row % 2) * dx / 2; u < w + dx; u += dx) {
          x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(u + Math.cos(a) * r, yy + Math.sin(a) * r); } x.closePath(); x.stroke();
        }
        x.fillStyle = B(0.4); for (let i = 0; i < n / 2; i++) x.fillRect(rnd() * w, rnd() * h, 1, 1);
        break;
      }
      case 'PSIQUICO':
        x.lineWidth = 0.8;
        for (let k = 1; k < 7; k++) { x.strokeStyle = A(0.32 - k * 0.035); x.beginPath(); x.arc(w * 0.5, h * 0.45, k * Math.max(w, h) * 0.09, 0, 7); x.stroke(); }
        for (let i = 0; i < n; i++) { const a = rnd() * 6.3, d = rnd() * w * 0.5; x.fillStyle = B(0.45); x.fillRect(w / 2 + Math.cos(a) * d, h * 0.45 + Math.sin(a) * d, 1, 1); }
        break;
      case 'HIELO':
        x.lineWidth = 0.7;
        for (let i = 0; i < Math.max(3, n / 2); i++) {
          const cx = rnd() * w, cy = rnd() * h, s = 2 + rnd() * 3; x.strokeStyle = B(0.45);
          for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; x.beginPath(); x.moveTo(cx - Math.cos(a) * s, cy - Math.sin(a) * s); x.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s); x.stroke(); }
        }
        x.fillStyle = A(0.22); x.beginPath(); x.moveTo(0, h); for (let u = 0; u <= w; u += 5) x.lineTo(u, h - 4 - (u % 10 ? 0 : 5) - rnd() * 3); x.lineTo(w, h); x.fill();
        break;
      case 'VOLADOR':
        for (let i = 0; i < 3; i++) { const cx = rnd() * w, cy = h * (0.2 + rnd() * 0.5); x.fillStyle = B(0.22); for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cx + k * 4 - 4, cy + (k === 1 ? -2 : 0), 3 + (k === 1 ? 1.5 : 0), 0, 7); x.fill(); } }
        for (let i = 0; i < 3; i++) { const fx = rnd() * w, fy = rnd() * h; x.save(); x.translate(fx, fy); x.rotate(rnd() * 6.3); x.strokeStyle = A(0.4); x.lineWidth = 0.7; x.beginPath(); x.moveTo(-4, 0); x.lineTo(4, 0); for (let k = -3; k < 4; k += 1.5) { x.moveTo(k, 0); x.lineTo(k + 1, -1.8); } x.stroke(); x.restore(); }
        break;
      case 'LUZ':
        for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875); x.fillStyle = B(0.13); x.beginPath(); x.moveTo(w / 2, -4); x.lineTo(w / 2 + Math.cos(a) * h * 1.6 - 2, -4 + Math.sin(a) * h * 1.6); x.lineTo(w / 2 + Math.cos(a) * h * 1.6 + 2, -4 + Math.sin(a) * h * 1.6); x.fill(); }
        for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h; x.fillStyle = B(0.6); x.fillRect(px - 1, py, 3, 0.6); x.fillRect(px, py - 1, 0.6, 3); }
        break;
      case 'SOMBRA':
        for (let i = 0; i < n + 3; i++) { x.fillStyle = B(0.2 + rnd() * 0.5); x.fillRect(rnd() * w, rnd() * h * 0.75, 0.8, 0.8); }
        x.fillStyle = B(0.5); x.beginPath(); x.arc(w * 0.75, h * 0.25, Math.min(w, h) * 0.14, 0, 7); x.fill();
        x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(w * 0.75 + Math.min(w, h) * 0.07, h * 0.25 - Math.min(w, h) * 0.04, Math.min(w, h) * 0.13, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over';
        x.fillStyle = A(0.18); x.fillRect(0, h * 0.8, w, h * 0.2);
        break;
      case 'VIENTO':
        x.lineWidth = 0.9;
        for (let i = 0; i < 4; i++) { const yy = h * (0.15 + i * 0.22), sx = rnd() * w * 0.3; x.strokeStyle = A(0.35); x.beginPath(); x.moveTo(sx, yy); x.bezierCurveTo(sx + w * 0.3, yy - 4, sx + w * 0.5, yy + 4, sx + w * 0.7, yy); x.arc(sx + w * 0.7, yy - 2.5, 2.5, Math.PI / 2, -Math.PI, true); x.stroke(); }
        break;
      case 'ACERO':
        x.strokeStyle = A(0.3); x.lineWidth = 0.6;
        for (let yy = 6; yy < h; yy += 9) { x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
        for (let u = 8; u < w; u += 12) { x.beginPath(); x.moveTo(u, 0); x.lineTo(u, h); x.stroke(); }
        x.fillStyle = B(0.45); for (let yy = 6; yy < h; yy += 9) for (let u = 8; u < w; u += 12) x.fillRect(u - 0.8, yy - 0.8, 1.6, 1.6);
        x.fillStyle = B(0.12); x.beginPath(); x.moveTo(w * 0.2, 0); x.lineTo(w * 0.45, 0); x.lineTo(w * 0.15, h); x.lineTo(-w * 0.1, h); x.fill();
        break;
      default:   // NORMAL
        for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h, s = 1 + rnd() * 1.5; x.fillStyle = A(0.3); x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? s * 0.45 : s; x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); } x.fill(); }
        x.strokeStyle = A(0.15); x.lineWidth = 0.6; for (let u = -h; u < w; u += 6) { x.beginPath(); x.moveTo(u, h); x.lineTo(u + h, 0); x.stroke(); }
    }
  },
  // panel de un tipo (o dos) de w x h, guardado a la resolucion de pantalla
  panel(els, w, h) {
    const K = (typeof SS !== 'undefined' ? SS : 2), key = els.join('/') + ':' + w + 'x' + h + '@' + K;
    if (this.cache[key]) return this.cache[key];
    const [cv, x] = makeCanvas(Math.ceil(w * K), Math.ceil(h * K));
    x.scale(K, K); x.imageSmoothingEnabled = true;
    const rnd = RNG(hashStr(key)), P = this.pal(els[0]), Q = els[1] ? this.pal(els[1]) : null;
    // fondo
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, this.css(P.deep)); g.addColorStop(0.65, this.css(P.mid)); g.addColorStop(1, this.css(this.mix(P.mid, P.deep, 0.4)));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    this.motivo(x, els[0], w, h, P, rnd);
    // segundo tipo: entra en diagonal por la derecha
    if (Q) {
      const [c2, x2] = makeCanvas(Math.ceil(w * K), Math.ceil(h * K)); x2.scale(K, K); x2.imageSmoothingEnabled = true;
      const g2 = x2.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, this.css(Q.deep)); g2.addColorStop(1, this.css(Q.mid));
      x2.fillStyle = g2; x2.fillRect(0, 0, w, h); this.motivo(x2, els[1], w, h, Q, rnd);
      x2.globalCompositeOperation = 'destination-in';
      const gm = x2.createLinearGradient(w * 0.35, 0, w * 0.85, h * 0.5); gm.addColorStop(0, 'rgba(0,0,0,0)'); gm.addColorStop(0.45, 'rgba(0,0,0,0.85)'); gm.addColorStop(1, 'rgba(0,0,0,1)');
      x2.fillStyle = gm; x2.fillRect(0, 0, w, h);
      x.drawImage(c2, 0, 0, w, h);
    }
    // pedestal de luz bajo el eco
    const pg = x.createRadialGradient(w / 2, h * 0.92, 0, w / 2, h * 0.92, w * 0.55);
    pg.addColorStop(0, this.css(P.glow, 0.55)); pg.addColorStop(0.5, this.css(P.glow, 0.15)); pg.addColorStop(1, this.css(P.glow, 0));
    x.fillStyle = pg; x.fillRect(0, h * 0.6, w, h * 0.4);
    x.fillStyle = this.css([0, 0, 0], 0.25); x.beginPath(); x.ellipse(w / 2, h * 0.93, w * 0.3, Math.max(1.5, h * 0.05), 0, 0, 7); x.fill();
    // vineta y marco fino
    const vg = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
    x.strokeStyle = this.css(P.glow, 0.55); x.lineWidth = 0.8; x.strokeRect(0.5, 0.5, w - 1, h - 1);
    x.strokeStyle = this.css([0, 0, 0], 0.6); x.lineWidth = 0.5; x.strokeRect(1.4, 1.4, w - 2.8, h - 2.8);
    return (this.cache[key] = cv);
  },
  // tinte suave para el resto de la tarjeta (de izquierda a derecha)
  tinte(c, els, x, y, w, h) {
    const P = this.pal(els[0]), g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, this.css(P.mot, 0.2)); g.addColorStop(0.6, this.css(P.mot, 0.06)); g.addColorStop(1, this.css(P.mot, 0));
    c.fillStyle = g; c.fillRect(x, y, w, h);
  },
};
// dibuja el fondo del tipo del eco (con un brillo que pasa despacio)
function drawFondoTipo(c, e, x, y, w, h) {
  const els = (typeof ecoEls === 'function' ? ecoEls(e) : [e.el]).filter(Boolean);
  if (!els.length) return;
  c.save();
  c.imageSmoothingEnabled = true;
  c.drawImage(FondosTipo.panel(els.slice(0, 2), w, h), x, y, w, h);
  // destellos que suben despacio
  const P = FondosTipo.pal(els[0]), t = G.time || 0, seed = (e.uid ? hashStr(String(e.uid)) : 7) % 97;
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.25 + i / 3 + seed * 0.013) % 1), px = x + w * (0.15 + ((i * 37 + seed) % 70) / 100), py = y + h * (0.9 - ph * 0.8);
    c.globalAlpha = Math.sin(ph * Math.PI) * 0.7; c.fillStyle = FondosTipo.css(P.glow); c.fillRect(Math.round(px * 2) / 2, Math.round(py * 2) / 2, 1, 1);
  }
  c.restore();
}
