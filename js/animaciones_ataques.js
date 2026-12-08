'use strict';
// =====================================================================
//  ANIMACIONES DE LOS ATAQUES
//  Cada ataque tiene su animacion segun:
//   - su FORMA (por el nombre y la categoria): rayo, proyectil, golpe, zarpazo, mordisco, lluvia, ola,
//     remolino, pilar (desde el suelo), aura (mejoras), maldicion (estados y bajadas) o curacion;
//   - su TIPO: particulas con forma propia (llamas, gotas, hojas, chispas, esquirlas, rocas, arena,
//     rafagas, plumas, anillos, humo, destellos, enjambre, engranajes, escamas, estrellas) y su color;
//   - su POTENCIA (nivel 1-4): mas particulas, mas grandes, ondas de choque, destellos y temblor;
//   - los ATAQUES UNICOS (firma): fondo oscurecido del color del tipo, sello girando detras del eco,
//     rotulo con el nombre, version gigante de su forma y una nova final.
//  Todo se dibuja a la vez que los eventos de siempre: el combate dura exactamente lo mismo.
// =====================================================================
const MoveAnim = {
  MOTIF: { FUEGO: 'llama', AGUA: 'gota', PLANTA: 'hoja', RAYO: 'chispa', HIELO: 'esquirla', TIERRA: 'roca', ARENA: 'grano', VIENTO: 'linea', VOLADOR: 'pluma',
    PSIQUICO: 'anillo', SOMBRA: 'humo', LUZ: 'destello', BICHO: 'punto', ACERO: 'engranaje', DRAGON: 'escama', NORMAL: 'estrella' },
  FORMS: [
    ['lluvia', /lluvia|meteoro|cometa|ventisca|carámbano|nieve|avalancha|juicio|supernova|estrella|granizo|nova/],
    ['remolino', /remolino|torbellino|tornado|hurac|ciclón|vendaval|ráfaga|torre de viento|tormenta|plaga|enjambre|simún|anillos/],
    ['pilar', /terremoto|fisura|pisotón|tierra viva|telúrico|sepultar|movediza|excavar|raíz|taladro|erupción|géiser|placa|peso|corona|infierno/],
    ['ola', /ola|maremoto|marea|onda|resaca|grito|rugido|zumbido|bruma|dosel|aurora|amanecer|eclipse|mil caminos|senda/],
    ['mordisco', /mordisco|colmillo|dentellada|fauces|vampiro|pinza|devora/],
    ['corte', /garra|tajo|corte|espada|katana|tijera|siega|cortante|afilada|zarpazo|cola|látigo|lanza|cornada/],
    ['rayo', /rayo|haz|cañón|pulso|chorro|hidro|aliento|destello|mirada|reflejo|llama azul|corriente|linterna|oráculo|prisma|psíquico|premonición|paradoja/],
    ['proyectil', /lanzarrocas|semilla|bala|pavesa|esfera|burbuja|brasa|confusión|hoja mágica|escamas brillantes|centelleo|chispazo|descarga|cristal|estela|tinta|anguila/],
  ],
  form(m) {
    if (!m.p) { const fx = m.fx || {}; if (fx.heal || fx.cure) return 'cura'; if (fx.foe || fx.QUE || fx.PAR || fx.ENV || fx.SUE) return 'maldicion'; return 'aura'; }
    const n = m.n.toLowerCase();
    for (const [f, re] of this.FORMS) if (re.test(n)) return f;
    return moveCat(m) === 'fis' ? 'golpe' : 'proyectil';
  },
  tier(m) { return !m.p ? 1 : m.p <= 50 ? 1 : m.p <= 80 ? 2 : m.p <= 105 ? 3 : 4; },
  cols(el) { const T = tones(EL_INFO[el].c); return { d: T[0], m: T[1], l: T[2], x: T[3] || '#ffffff', base: EL_INFO[el].c }; },
};
const rgbOf = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbaH = (h, a) => { const c = rgbOf(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)) + ')'; };
function mfxGlow(c, x, y, r, col, a) {
  r = Math.max(1, r); const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgbaH(col, a)); g.addColorStop(0.4, rgbaH(col, a * 0.4)); g.addColorStop(1, rgbaH(col, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function mfxBolt(c, x1, y1, x2, y2, col, w, seed, jit = 10) {
  const r = RNG(seed); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1);
  for (let i = 1; i < 6; i++) { const k = i / 6; c.lineTo(x1 + (x2 - x1) * k + (r() - 0.5) * jit, y1 + (y2 - y1) * k + (r() - 0.5) * jit); }
  c.lineTo(x2, y2); c.stroke();
}
// particula con la forma de su tipo
function mfxPart(c, p) {
  const k = 1 - p.t / p.life, s = p.size * (p.shrink ? 0.4 + 0.6 * k : 1);
  c.save(); c.globalAlpha = Math.min(1, k * 1.6); c.translate(p.x, p.y); c.rotate(p.rot);
  const C = p.col;
  switch (p.kind) {
    case 'llama': c.fillStyle = C; c.beginPath(); c.moveTo(0, -s * 1.6); c.quadraticCurveTo(s, 0, 0, s); c.quadraticCurveTo(-s, 0, 0, -s * 1.6); c.fill(); c.fillStyle = '#ffe680'; c.fillRect(-s * 0.25, -s * 0.2, s * 0.5, s * 0.6); break;
    case 'gota': c.fillStyle = C; c.beginPath(); c.moveTo(0, -s * 1.4); c.quadraticCurveTo(s, s * 0.3, 0, s); c.quadraticCurveTo(-s, s * 0.3, 0, -s * 1.4); c.fill(); c.fillStyle = '#ffffffb0'; c.fillRect(-s * 0.4, -s * 0.2, s * 0.3, s * 0.3); break;
    case 'hoja': c.fillStyle = C; c.beginPath(); c.ellipse(0, 0, s * 1.4, s * 0.6, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#1f4a1a80'; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 1.3, 0); c.lineTo(s * 1.3, 0); c.stroke(); break;
    case 'chispa': c.strokeStyle = C; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-s, -s); c.lineTo(0, -s * 0.2); c.lineTo(-s * 0.3, s * 0.2); c.lineTo(s, s); c.stroke(); break;
    case 'esquirla': c.fillStyle = C; c.beginPath(); c.moveTo(0, -s * 1.6); c.lineTo(s * 0.6, 0); c.lineTo(0, s * 1.2); c.lineTo(-s * 0.6, 0); c.closePath(); c.fill(); c.fillStyle = '#ffffffc0'; c.fillRect(-1, -s, 1, s); break;
    case 'roca': c.fillStyle = C; c.beginPath(); c.moveTo(-s, -s * 0.6); c.lineTo(-s * 0.2, -s); c.lineTo(s, -s * 0.4); c.lineTo(s * 0.8, s * 0.7); c.lineTo(-s * 0.6, s); c.closePath(); c.fill(); c.fillStyle = '#00000040'; c.fillRect(0, 0, s * 0.7, s * 0.6); break;
    case 'grano': c.fillStyle = C; c.fillRect(-s * 0.5, -s * 0.5, s, s); break;
    case 'linea': c.strokeStyle = C; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, s * 2, -0.4, 1.2); c.stroke(); break;
    case 'pluma': c.fillStyle = C; c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 1.6, 0.3, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#ffffffa0'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -s * 1.5); c.lineTo(0, s * 1.6); c.stroke(); break;
    case 'anillo': c.strokeStyle = C; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, s * (1.6 - k), 0, Math.PI * 2); c.stroke(); break;
    case 'humo': { const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 2); g.addColorStop(0, C); g.addColorStop(1, 'rgba(20,10,40,0)'); c.fillStyle = g; c.fillRect(-s * 2, -s * 2, s * 4, s * 4); break; }
    case 'destello': c.fillStyle = C; c.fillRect(-s * 1.6, -0.6, s * 3.2, 1.2); c.fillRect(-0.6, -s * 1.6, 1.2, s * 3.2); c.fillStyle = '#ffffff'; c.fillRect(-1, -1, 2, 2); break;
    case 'punto': c.fillStyle = C; c.fillRect(-s * 0.5, -s * 0.5, s, s); c.fillStyle = '#ffffff80'; c.fillRect(-s * 0.5 - 1, -s * 0.5 - 1, 1, 1); break;
    case 'engranaje': c.fillStyle = C; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.fillRect(-s * 0.3, -s * 1.3, s * 0.6, s * 0.5); } c.beginPath(); c.arc(0, 0, s, 0, Math.PI * 2); c.fill(); c.fillStyle = '#00000060'; c.beginPath(); c.arc(0, 0, s * 0.35, 0, Math.PI * 2); c.fill(); break;
    case 'escama': c.fillStyle = C; c.beginPath(); c.moveTo(0, -s * 1.2); c.lineTo(s, 0); c.lineTo(0, s * 1.2); c.lineTo(-s, 0); c.closePath(); c.fill(); c.strokeStyle = '#ffffff80'; c.lineWidth = 1; c.stroke(); break;
    default: c.fillStyle = C; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(-0.8, -s * 1.5, 1.6, s * 1.5); } c.fillStyle = '#ffffff'; c.fillRect(-1, -1, 2, 2);
  }
  c.restore();
}
// ---------------------------------------------------------------- la animacion de un ataque
class MoveFX {
  constructor(bs, e) {
    const m = MOVES[e.move] || { n: '', el: e.el, p: 0 };
    this.bs = bs; this.m = m; this.el = e.el; this.side = e.side;
    this.from = bs.monPos(e.side); this.to = bs.monPos(1 - e.side);
    this.form = MoveAnim.form(m); this.tier = MoveAnim.tier(m); this.firma = !!m.firma;
    this.big = this.firma ? 1.6 : 1; this.C = MoveAnim.cols(e.el); this.motif = MoveAnim.MOTIF[e.el] || 'estrella';
    this.self = this.form === 'aura' || this.form === 'cura';
    this.contact = ['golpe', 'corte', 'mordisco'].includes(this.form);
    this.tImp = this.self ? 0.35 : this.contact ? 0.24 : this.form === 'lluvia' ? 0.42 : this.form === 'pilar' ? 0.34 : 0.5;
    this.life = this.firma ? 1.3 : 1.05; this.t = 0; this.parts = []; this.hits = 0; this.impacted = false;
    this.nHits = (m.fx && m.fx.hits) ? m.fx.hits[1] : 1;
    this.rand = RNG(hashStr(m.id || m.n) + Math.floor(Math.random() * 999));
    if (this.firma) { sfx('whoosh'); sfx('flash'); Shake.start(2, 0.3); }
  }
  get tgt() { return this.self ? { x: this.from.x, y: this.from.y - 30 } : { x: this.to.x, y: this.to.y - 30 }; }
  add(o) { if (this.parts.length > 170) return; this.parts.push(Object.assign({ t: 0, life: 0.6, vx: 0, vy: 0, g: 0, size: 2.5, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8, kind: this.motif, col: this.C.l, shrink: true }, o)); }
  burst(x, y, n, sp, extra = {}) {
    const g = { FUEGO: -70, AGUA: 150, TIERRA: 220, ARENA: 120, ACERO: 160, HIELO: 40, PSIQUICO: -30, SOMBRA: -20, LUZ: -30, PLANTA: 60, VOLADOR: 30 }[this.el] || 0;
    const cols = [this.C.m, this.C.l, this.C.x, '#ffffff'];
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (0.4 + Math.random() * 0.8); this.add(Object.assign({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g, life: 0.4 + Math.random() * 0.5, size: (2 + Math.random() * 2) * (0.8 + this.tier * 0.15) * this.big, col: cols[i % 4] }, extra)); }
  }
  impact(x, y, scale = 1) {
    const T = this.tier, n = Math.round((10 + T * 10) * scale * this.big);
    this.burst(x, y, n, 70 + T * 30);
    if (T >= 2 || this.firma) this.rings = (this.rings || []).concat([{ x, y, t: 0, r: 6, col: this.C.l, w: 2 + T * 0.5 }]);
    if (T >= 3 || this.firma) { this.flash = Math.max(this.flash || 0, this.firma ? 0.8 : 0.45); Shake.start(this.firma ? 6 : 3 + T * 0.5, 0.3); }
    if (this.el === 'RAYO') this.bolts = { t: 0, n: 1 + T + (this.firma ? 3 : 0), x, y };
    if (this.el === 'LUZ' || this.firma) this.rays = { t: 0, x, y };
    if (this.el === 'PSIQUICO') for (let i = 0; i < 2 + T; i++) this.rings = (this.rings || []).concat([{ x, y, t: -i * 0.07, r: 4, col: i % 2 ? '#ffffff' : this.C.l, w: 1.5 }]);
    if (this.el === 'HIELO') this.frost = { t: 0, x, y };
    if (this.el === 'SOMBRA') this.dark = 0.5;
  }
  update(dt) {
    const t0 = this.t; this.t += dt; const t = this.t, S = this.from, D = this.tgt, F = this.form, T = this.tier;
    // particulas
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.rot += p.vr * dt; p.vx *= 0.985; }
    this.parts = this.parts.filter(p => p.t < p.life);
    for (const r of this.rings || []) { r.t += dt; if (r.t > 0) r.r += dt * (120 + T * 40) * this.big; }
    if (this.rings) this.rings = this.rings.filter(r => r.t < 0.55);
    if (this.flash) this.flash = Math.max(0, this.flash - dt * 2.4);
    if (this.dark) this.dark = Math.max(0, this.dark - dt * 1.2);
    for (const k of ['bolts', 'rays', 'frost']) if (this[k]) { this[k].t += dt; if (this[k].t > 0.5) this[k] = null; }
    // carga (ataques a distancia): la energia se reune junto al eco
    if (!this.contact && !this.self && t < 0.25) for (let i = 0; i < 1 + T; i++) { const a = Math.random() * 6.28, r = 26 + Math.random() * 16; this.add({ x: S.x + Math.cos(a) * r, y: S.y - 30 + Math.sin(a) * r, vx: -Math.cos(a) * r * 4, vy: -Math.sin(a) * r * 4, life: 0.22, size: 1.8 }); }
    // trayectoria
    if (F === 'proyectil' && t < this.tImp) { const p = this.pathAt(Math.min(1, t / this.tImp)); for (let i = 0; i < 1 + T; i++) this.add({ x: p.x + (Math.random() - 0.5) * 6, y: p.y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.3, size: 2 }); }
    if (F === 'rayo' && t > 0.12 && t < 0.62) for (let i = 0; i < T; i++) { const k = Math.random(); this.add({ x: lerp(S.x, D.x, k), y: lerp(S.y - 30, D.y, k) + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.3, size: 1.8 }); }
    if (F === 'lluvia' && t > 0.1 && t < 0.62 && Math.random() < 0.5 + T * 0.15) { const x = D.x + (Math.random() - 0.5) * 70 * this.big; this.add({ x, y: D.y - 120, vy: 420, vx: 30, life: 0.3, size: 2.5 + T * 0.6, shrink: false, rot: 0.3, vr: 0, onLand: D.y + 20 }); }
    if (F === 'remolino' && t > 0.12 && t < 0.78) for (let i = 0; i < T; i++) { const a = t * 14 + i * 2.1, r = 34 * this.big * (1 - (t - 0.12) * 0.6); this.add({ x: D.x + Math.cos(a) * r, y: D.y + 10 + Math.sin(a) * r * 0.35 - (t - 0.12) * 60, vx: -Math.sin(a) * 80, vy: -40, life: 0.25, size: 2 }); }
    if (F === 'ola' && t > 0.1 && t < this.tImp) { const k = (t - 0.1) / (this.tImp - 0.1), x = lerp(S.x, D.x, k); for (let i = 0; i < 1 + T; i++) this.add({ x: x + (Math.random() - 0.5) * 10, y: lerp(S.y, D.y + 20, k) - Math.random() * 40 * this.big, vx: (D.x - S.x) * 0.6, vy: -30, life: 0.3, size: 2.2 }); }
    if (F === 'pilar' && t > 0.1 && t < this.tImp) for (let i = 0; i < 2; i++) this.add({ x: D.x + (Math.random() - 0.5) * 50, y: D.y + 28, vx: 0, vy: -20, life: 0.3, size: 2, kind: 'grano', col: this.C.d });
    if (F === 'aura' && t < 0.6) for (let i = 0; i < 2 + T; i++) { const a = Math.random() * 6.28; this.add({ x: S.x + Math.cos(a) * 26, y: S.y - 10 + Math.sin(a) * 8, vy: -90 - Math.random() * 60, life: 0.5, size: 2.4 }); }
    if (F === 'cura' && t < 0.6 && Math.random() < 0.7) this.add({ x: S.x + (Math.random() - 0.5) * 50, y: S.y - Math.random() * 50, vy: -50, life: 0.6, size: 2.6, kind: 'destello', col: Math.random() < 0.5 ? '#7cf29a' : '#ffffff' });
    if (F === 'maldicion' && t < 0.65 && Math.random() < 0.8) { const a = Math.random() * 6.28; this.add({ x: D.x + Math.cos(a) * 40, y: D.y + Math.sin(a) * 30, vx: -Math.cos(a) * 70, vy: -Math.sin(a) * 50, life: 0.45, size: 2.4, kind: this.el === 'SOMBRA' ? 'humo' : this.motif }); }
    // lluvia: cada proyectil revienta al tocar el suelo
    for (const p of this.parts) if (p.onLand && p.y >= p.onLand) { p.t = p.life; this.burst(p.x, p.onLand - 6, 4 + this.tier, 60); }
    // impacto (y golpes extra de los ataques de varios golpes)
    if (!this.impacted && t >= this.tImp) { this.impacted = true; this.impact(D.x, D.y, this.self ? 0.6 : 1); }
    if (this.nHits > 1 && this.impacted) { const gap = 0.11, n = Math.min(this.nHits - 1, Math.floor((t - this.tImp) / gap)); while (this.hits < n) { this.hits++; this.impact(D.x + (Math.random() - 0.5) * 24, D.y + (Math.random() - 0.5) * 20, 0.45); } }
    if (F === 'pilar' && t >= this.tImp && t0 < this.tImp + 0.3) for (let i = 0; i < 2 + T; i++) this.add({ x: D.x + (Math.random() - 0.5) * 30 * this.big, y: D.y + 26, vx: (Math.random() - 0.5) * 40, vy: -220 - Math.random() * 120, g: 260, life: 0.6, size: 3 });
    if (this.el === 'FUEGO' && this.impacted && Math.random() < 0.5) this.add({ x: D.x + (Math.random() - 0.5) * 40, y: D.y + 10, vy: -60, life: 0.5, size: 2, kind: 'llama', col: Math.random() < 0.5 ? '#ff8c42' : '#ffd166' });
  }
  pathAt(k) { const S = this.from, D = this.tgt; return { x: lerp(S.x, D.x, k), y: lerp(S.y - 30, D.y, k) - Math.sin(k * Math.PI) * 26 }; }
  // capa de fondo (detras de los ecos): oscurecimiento, sello y aura de los ataques unicos
  drawBack(c) {
    const t = this.t, S = this.from, C = this.C, k = Math.min(1, t / 0.15) * Math.min(1, (this.life - t) / 0.25);
    if (this.firma) {
      c.fillStyle = 'rgba(8,4,20,' + 0.45 * k + ')'; c.fillRect(-10, -10, W + 20, H + 20);
      mfxGlow(c, W / 2, 110, 260, C.base, 0.25 * k);
      // sello girando detras del eco
      c.save(); c.translate(S.x, S.y - 26); c.globalAlpha = k;
      for (let j = 0; j < 2; j++) { c.rotate(t * (j ? -2 : 3)); c.strokeStyle = j ? C.l : C.x; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 44 - j * 10, 0, Math.PI * 2); c.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillStyle = j ? C.l : '#ffffff'; c.fillRect(Math.cos(a) * (44 - j * 10) - 1.5, Math.sin(a) * (44 - j * 10) - 1.5, 3, 3); } }
      c.restore();
    }
    if (this.form === 'aura' || this.form === 'cura') mfxGlow(c, S.x, S.y - 26, 50 + this.tier * 6, this.form === 'cura' ? '#7cf29a' : C.base, 0.45 * k);
    if (this.dark) { c.fillStyle = 'rgba(20,8,40,' + this.dark * 0.5 + ')'; c.fillRect(-10, -10, W + 20, H + 20); }
  }
  // capa de delante (encima de los ecos)
  draw(c) {
    const t = this.t, S = this.from, D = this.tgt, F = this.form, T = this.tier, C = this.C, B = this.big;
    c.save();
    // formas principales
    if (F === 'proyectil' && t < this.tImp) { const p = this.pathAt(Math.min(1, t / this.tImp)), r = (3 + T * 1.6) * B; c.globalCompositeOperation = 'lighter'; mfxGlow(c, p.x, p.y, r * 3, C.base, 0.8); c.globalCompositeOperation = 'source-over'; c.fillStyle = C.l; c.beginPath(); c.arc(p.x, p.y, r, 0, 6.28); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.45, 0, 6.28); c.fill(); }
    if (F === 'rayo' && t > 0.12 && t < 0.68) {
      const k = Math.min(1, (t - 0.12) / 0.12), fade = Math.min(1, (0.68 - t) / 0.15), w = (2 + T * 2.2) * B * fade, ex = lerp(S.x, D.x, k), ey = lerp(S.y - 30, D.y, k);
      c.globalCompositeOperation = 'lighter';
      if (this.el === 'RAYO') { mfxBolt(c, S.x, S.y - 30, ex, ey, C.l, w * 0.8, Math.floor(t * 30), 16); mfxBolt(c, S.x, S.y - 30, ex, ey, '#ffffff', Math.max(1, w * 0.3), Math.floor(t * 30) + 3, 16); }
      else { c.strokeStyle = rgbaH(C.base, 0.55); c.lineWidth = w * 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(S.x, S.y - 30); c.lineTo(ex, ey); c.stroke(); c.strokeStyle = C.l; c.lineWidth = w; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1, w * 0.35); c.stroke();
        if (T >= 3 || this.firma) for (let i = 0; i < 2; i++) { c.strokeStyle = rgbaH(i ? '#ffffff' : C.l, 0.7); c.lineWidth = 1.2; c.beginPath(); for (let j = 0; j <= 20; j++) { const q = j / 20 * k, x = lerp(S.x, D.x, q), y = lerp(S.y - 30, D.y, q) + Math.sin(q * 18 + t * 30 + i * 3.1) * w * 1.3; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } }
      mfxGlow(c, S.x, S.y - 30, 14 + T * 4, C.base, 0.8); mfxGlow(c, ex, ey, 18 + T * 6, C.l, 0.9);
      c.globalCompositeOperation = 'source-over';
    }
    if (F === 'ola' && t > 0.08 && t < this.tImp + 0.2 && this.m.id !== 'senda_dorada' && this.m.id !== 'mil_caminos') { const k = Math.min(1, (t - 0.08) / (this.tImp - 0.08)), x = lerp(S.x, D.x, k), h = (22 + T * 9) * B, a = Math.min(1, (this.tImp + 0.2 - t) / 0.2);
      c.globalAlpha = a; c.fillStyle = rgbaH(C.base, 0.55); c.beginPath(); c.ellipse(x, lerp(S.y, D.y + 22, k) - h * 0.4, 16 * B, h, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = C.x; c.lineWidth = 2; c.beginPath(); c.ellipse(x, lerp(S.y, D.y + 22, k) - h * 0.4, 16 * B, h, 0, -1.4, 1.4); c.stroke(); c.globalAlpha = 1; }
    if (F === 'remolino' && t > 0.12 && t < 0.85) { const a = Math.min(1, (0.85 - t) / 0.2), h = (60 + T * 10) * B; c.globalAlpha = a; c.strokeStyle = C.l; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const y = D.y + 26 - i * h / 6, r = (8 + i * 6) * B; c.beginPath(); c.ellipse(D.x + Math.sin(t * 9 + i) * 4, y, r, r * 0.3, 0, t * 12 + i, t * 12 + i + 4.4); c.stroke(); } c.globalAlpha = 1; }
    if (F === 'pilar') {
      if (t > 0.1 && t < this.tImp) { c.strokeStyle = C.d; c.lineWidth = 2; const k = (t - 0.1) / (this.tImp - 0.1); for (let i = 0; i < 5; i++) { const a = i * 1.26; c.beginPath(); c.moveTo(D.x, D.y + 28); c.lineTo(D.x + Math.cos(a) * 34 * k * B, D.y + 28 + Math.sin(a) * 10 * k); c.stroke(); } }
      if (t >= this.tImp && t < this.tImp + 0.45) { const k = (t - this.tImp) / 0.45, h = (70 + T * 15) * B * Math.sin(Math.min(1, k * 2) * Math.PI / 2) * (1 - Math.max(0, k - 0.6) / 0.4), w = (12 + T * 3) * B;
        c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, D.y + 28 - h, 0, D.y + 28); g.addColorStop(0, rgbaH(C.l, 0)); g.addColorStop(0.3, rgbaH(C.l, 0.8)); g.addColorStop(1, rgbaH(C.x, 0.9)); c.fillStyle = g; c.fillRect(D.x - w / 2, D.y + 28 - h, w, h); c.globalCompositeOperation = 'source-over'; }
    }
    if (F === 'corte' && t >= this.tImp - 0.02 && t < this.tImp + 0.3) { const k = (t - this.tImp + 0.02) / 0.32, n = Math.max(1 + (T >= 3 ? 1 : 0), Math.min(3, this.nHits)) + (this.firma ? 1 : 0);
      for (let i = 0; i < n; i++) { const kk = Math.min(1, k * 2.2 - i * 0.25); if (kk <= 0) continue; const ang = -0.9 + i * 0.6, L = (34 + T * 6) * B; c.strokeStyle = rgbaH('#ffffff', 1 - k); c.lineWidth = 3 + T * 0.5; c.beginPath(); c.moveTo(D.x - Math.cos(ang) * L / 2, D.y - Math.sin(ang) * L / 2); c.lineTo(D.x - Math.cos(ang) * L / 2 + Math.cos(ang) * L * kk, D.y - Math.sin(ang) * L / 2 + Math.sin(ang) * L * kk); c.stroke(); c.strokeStyle = rgbaH(C.l, 1 - k); c.lineWidth = 1.5; c.stroke(); } }
    if (F === 'mordisco' && t > this.tImp - 0.14 && t < this.tImp + 0.25) { const k = Math.min(1, (t - this.tImp + 0.14) / 0.14), gap = (26 - 22 * k) * B, a = Math.min(1, (this.tImp + 0.25 - t) / 0.15);
      c.globalAlpha = a; c.fillStyle = '#ffffff'; for (const sgn of [-1, 1]) for (let i = 0; i < 4; i++) { const x = D.x - 18 * B + i * 12 * B, y = D.y + sgn * gap; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6 * B, y - sgn * 12 * B); c.lineTo(x + 12 * B, y); c.closePath(); c.fill(); } c.globalAlpha = 1; }
    if (F === 'golpe' && t >= this.tImp && t < this.tImp + 0.22) { const k = (t - this.tImp) / 0.22, r = (10 + T * 5) * B * (0.6 + k); c.fillStyle = rgbaH('#ffffff', 1 - k); c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, rr = i % 2 ? r : r * 0.45; c.lineTo(D.x + Math.cos(a) * rr, D.y + Math.sin(a) * rr); } c.closePath(); c.fill(); c.fillStyle = rgbaH(C.l, 1 - k); c.beginPath(); c.arc(D.x, D.y, r * 0.35, 0, 6.28); c.fill(); }
    if (F === 'aura') { const k = Math.min(1, t / 0.6); for (let i = 0; i < 2; i++) { const kk = (k + i * 0.5) % 1; c.strokeStyle = rgbaH(C.l, 1 - kk); c.lineWidth = 2; c.beginPath(); c.ellipse(S.x, S.y - 4 - kk * 50, 28, 8, 0, 0, 6.28); c.stroke(); } }
    if (F === 'maldicion' && t < 0.7) { const k = t / 0.7; c.save(); c.translate(D.x, D.y); c.rotate(-t * 4); c.strokeStyle = rgbaH(this.el === 'SOMBRA' ? '#a874ff' : C.l, 1 - k); c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 40 * (1 - k * 0.6), 0, 6.28); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; c.fillStyle = c.strokeStyle; c.fillRect(Math.cos(a) * 40 * (1 - k * 0.6) - 2, Math.sin(a) * 40 * (1 - k * 0.6) - 2, 4, 4); } c.restore(); }
    if (F === 'cura') { c.fillStyle = rgbaH('#7cf29a', Math.max(0, 1 - t / 0.7)); c.fillRect(S.x - 3, S.y - 70 - t * 20, 6, 18); c.fillRect(S.x - 9, S.y - 64 - t * 20, 18, 6); }
    // los ataques de los legendarios: la senda dorada y los mil caminos
    if (this.m.id === 'senda_dorada' && t > 0.04 && t < this.life - 0.1) {
      const k = Math.min(1, (t - 0.04) / 0.35), a = Math.min(1, (this.life - 0.1 - t) / 0.3), sx = S.x, sy = S.y + 4, dx = D.x, dy = D.y + 30;
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (const [w, col] of [[16, 'rgba(255,200,80,' + 0.35 * a + ')'], [8, 'rgba(255,226,130,' + 0.8 * a + ')'], [3, 'rgba(255,255,255,' + a + ')']]) {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let j = 0; j <= 24; j++) { const q = j / 24 * k, x = lerp(sx, dx, q), y = lerp(sy, dy, q) - Math.sin(q * Math.PI) * 40; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      for (let i = 0; i < 6; i++) { const q = ((t * 1.6 + i / 6) % 1) * k, x = lerp(sx, dx, q), y = lerp(sy, dy, q) - Math.sin(q * Math.PI) * 40; mfxGlow(c, x, y, 10, '#fff2b0', a); }
      if (k >= 1) for (let i = 0; i < 4; i++) { const x = dx - 30 + i * 20, h = 90 * a; const g = c.createLinearGradient(0, dy - h, 0, dy); g.addColorStop(0, 'rgba(255,230,140,0)'); g.addColorStop(1, 'rgba(255,230,140,' + 0.6 * a + ')'); c.fillStyle = g; c.fillRect(x - 3, dy - h, 6, h); }
      c.globalCompositeOperation = 'source-over';
    }
    if (this.m.id === 'mil_caminos' && t > 0.04 && t < this.life - 0.1) {
      const k = Math.min(1, (t - 0.04) / 0.4), a = Math.min(1, (this.life - 0.1 - t) / 0.3), r = RNG(91);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) {
        const c1x = lerp(S.x, D.x, 0.33) + (r() - 0.5) * 220, c1y = lerp(S.y, D.y, 0.33) + (r() - 0.5) * 160, c2x = lerp(S.x, D.x, 0.66) + (r() - 0.5) * 220, c2y = lerp(S.y, D.y, 0.66) + (r() - 0.5) * 160;
        c.strokeStyle = i % 3 ? 'rgba(168,110,255,' + 0.55 * a + ')' : 'rgba(255,255,255,' + 0.6 * a + ')'; c.lineWidth = i % 3 ? 1.5 : 1;
        c.setLineDash([6, 4]); c.lineDashOffset = -t * 60; c.beginPath(); c.moveTo(S.x, S.y - 30);
        for (let j = 1; j <= 16; j++) { const q = j / 16 * k, u = 1 - q, x = u * u * u * S.x + 3 * u * u * q * c1x + 3 * u * q * q * c2x + q * q * q * D.x, y = u * u * u * (S.y - 30) + 3 * u * u * q * c1y + 3 * u * q * q * c2y + q * q * q * D.y; c.lineTo(x, y); }
        c.stroke();
      }
      c.setLineDash([]); mfxGlow(c, S.x, S.y - 30, 40, '#a874ff', 0.6 * a);
      c.globalCompositeOperation = 'source-over';
    }
    // particulas, ondas, rayos de luz, relampagos y escarcha
    c.globalCompositeOperation = 'lighter';
    for (const p of this.parts) mfxPart(c, p);
    for (const r of this.rings || []) if (r.t > 0) { c.strokeStyle = rgbaH(r.col, 1 - r.t / 0.55); c.lineWidth = r.w; c.beginPath(); c.ellipse(r.x, r.y, Math.max(1, r.r), Math.max(1, r.r * 0.7), 0, 0, 6.28); c.stroke(); }
    if (this.rays) { const k = this.rays.t / 0.5; for (let i = 0; i < 10 + (this.firma ? 6 : 0); i++) { const a = i / (10 + (this.firma ? 6 : 0)) * 6.28 + this.rays.t * 2, L = (30 + 60 * k) * B; c.strokeStyle = rgbaH(this.el === 'LUZ' ? '#fff2b0' : C.l, 0.8 * (1 - k)); c.lineWidth = 2; c.beginPath(); c.moveTo(this.rays.x + Math.cos(a) * 10, this.rays.y + Math.sin(a) * 10); c.lineTo(this.rays.x + Math.cos(a) * L, this.rays.y + Math.sin(a) * L); c.stroke(); } }
    if (this.bolts) for (let i = 0; i < this.bolts.n; i++) if (this.bolts.t < 0.25 + i * 0.04) mfxBolt(c, this.bolts.x + (i - this.bolts.n / 2) * 14, this.bolts.y - 110, this.bolts.x + (Math.random() - 0.5) * 20, this.bolts.y, i % 2 ? '#ffffff' : '#fff7a0', 2, i * 7 + Math.floor(this.t * 20));
    if (this.frost) { const k = this.frost.t / 0.5; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; c.fillStyle = rgbaH('#dff6ff', 1 - k); c.save(); c.translate(this.frost.x + Math.cos(a) * 20, this.frost.y + Math.sin(a) * 16); c.rotate(a); c.fillRect(-1, -6, 2, 12); c.restore(); } }
    if (this.firma && this.impacted) { const k = Math.min(1, (t - this.tImp) / 0.5); mfxGlow(c, D.x, D.y, (40 + 140 * k), C.base, 0.8 * (1 - k)); c.strokeStyle = rgbaH('#ffffff', 1 - k); c.lineWidth = 3; c.beginPath(); c.arc(D.x, D.y, 20 + 160 * k, 0, 6.28); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
    if (this.flash) { c.fillStyle = rgbaH(this.firma ? '#ffffff' : C.l, this.flash * 0.35); c.fillRect(-10, -10, W + 20, H + 20); }
    // rotulo de los ataques unicos
    if (this.firma) { const k = Math.min(1, t / 0.18) * Math.min(1, (this.life - t) / 0.2), x = lerp(-120, W / 2, Math.min(1, t / 0.18)); c.globalAlpha = k;
      c.fillStyle = 'rgba(10,6,24,0.75)'; c.fillRect(0, 58, W, 22); c.fillStyle = C.base; c.fillRect(0, 58, W, 1); c.fillRect(0, 79, W, 1);
      Font.center(c, '★ ' + this.m.n.toUpperCase() + ' ★', x, 64, '#ffffff', C.d, 2); c.globalAlpha = 1; }
    c.restore();
  }
}
// ---------------------------------------------------------------- enganche con el combate (mismos tiempos)
(function () {
  const P = BattleScene.prototype;
  P.spawnFX = function (e) { this.mfx = new MoveFX(this, e); this.fx = null; };
  const ne = P.nextEvent;
  P.nextEvent = function () {
    ne.call(this);
    const e = this.cur;
    if (e && e.t === 'use' && !e.self) { const m = MOVES[e.move], v = this.view[e.side]; if (m && v && moveCat(m) !== 'fis') v.anim = 'charge'; }
  };
  const up = P.update;
  P.update = function (dt) { const r = up.call(this, dt); if (this.mfx) { this.mfx.update(Math.min(0.05, Math.max(0, dt))); if (this.mfx.t > this.mfx.life) this.mfx = null; } return r; };
  const dm = P.drawMon;
  P.drawMon = function (c, s) { if (s === this.foe && this.mfx) this.mfx.drawBack(c); return dm.call(this, c, s); };
  const dr = P.draw;
  P.draw = function (c) { this.fx = this.mfx ? { t: 0 } : null; return dr.call(this, c); };
  P.drawFX = function (c) { if (this.mfx) this.mfx.draw(c); };
})();
