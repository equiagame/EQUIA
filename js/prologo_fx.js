'use strict';
// =====================================================================
//  PROLOGO: AUREVIA Y UMBROSCEN LUCHANDO SOBRE EL FARO
//  - Animaciones propias de los dos legendarios (sprites/legendarios/*.png, generadas a partir de las tres
//    poses del arte del usuario): Aurevia aletea, se echa atras para cargar, cae en picado y retrocede al
//    recibir un golpe; Umbroscen respira con la cola y el anillo balanceandose, se agazapa, salta, ruge
//    y retrocede.
//  - ChoqueLegendarios: escena al salir de casa de Alma. Se atacan por turnos (picado de luz, salto de sombra),
//    se lanzan rayos que chocan en el aire y acaban con un choque enorme sobre el faro.
//  - Durante todo el prologo la lucha sigue al fondo, al otro lado de la bahia, con las mismas animaciones.
// =====================================================================
const GOLD = [255, 214, 110], VIOL = [168, 110, 255];
const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
function glowAt(c, x, y, r, col, a) {
  r = Math.max(1, r);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.35, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
// rayo quebrado (un relampago de luz o de sombra)
function zigzag(c, x1, y1, x2, y2, col, w, seed) {
  const r = RNG(seed), n = 7;
  c.strokeStyle = rgba(col, 0.9); c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1);
  for (let i = 1; i < n; i++) { const k = i / n; c.lineTo(x1 + (x2 - x1) * k + (r() - 0.5) * 14, y1 + (y2 - y1) * k + (r() - 0.5) * 14); }
  c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = Math.max(1, w - 2); c.stroke();
}
// ---------------------------------------------------------------- animaciones de los legendarios
const LEGANIM = {
  S: 192, img: {}, tint: {},
  frames: {
    aurevia: ['vuelo0', 'vuelo1', 'vuelo2', 'vuelo3', 'vuelo4', 'vuelo5', 'vuelo6', 'vuelo7', 'carga0', 'carga1', 'ataque0', 'ataque1', 'golpe', 'pie'],
    umbroscen: ['idle0', 'idle1', 'idle2', 'idle3', 'idle4', 'idle5', 'idle6', 'idle7', 'carga0', 'carga1', 'ataque0', 'ataque1', 'rugido', 'golpe'],
  },
  init() { for (const k of Object.keys(this.frames)) { const im = new Image(); im.onload = () => this.img[k] = im; im.src = 'sprites/legendarios/' + k + '.png'; } },
  // silueta de un color (golpe en blanco, estelas doradas o violetas)
  silhouette(who, i, col) {
    const key = who + i + col; if (this.tint[key]) return this.tint[key];
    const [c, x] = makeCanvas(this.S, this.S);
    x.drawImage(this.img[who], i * this.S, 0, this.S, this.S, 0, 0, this.S, this.S);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, this.S, this.S);
    return (this.tint[key] = c);
  },
  // dibuja un fotograma con los pies en (x, y). El arte mira a la izquierda: flip = mirar a la derecha
  draw(c, who, name, x, y, s, flip, o = {}) {
    const im = this.img[who]; if (!im) return false;
    const i = Math.max(0, this.frames[who].indexOf(name)), S = this.S;
    c.save(); c.translate(Math.round(x), Math.round(y)); if (flip) c.scale(-1, 1);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    if (o.col) { c.globalCompositeOperation = o.lighter ? 'lighter' : 'source-over'; c.drawImage(this.silhouette(who, i, o.col), -S / 2 * s, -176 * s, S * s, S * s); }
    else c.drawImage(im, i * S, 0, S, S, -S / 2 * s, -176 * s, S * s, S * s);
    if (o.white) { c.globalAlpha = o.white; c.drawImage(this.silhouette(who, i, '#ffffff'), -S / 2 * s, -176 * s, S * s, S * s); }
    c.restore(); return true;
  },
  loop(who, t, fps = 10) { const base = who === 'aurevia' ? 'vuelo' : 'idle'; return base + (Math.floor(t * fps) % 8); },
};
LEGANIM.init();
const easeIn = k => k * k, easeO = k => 1 - (1 - k) * (1 - k);
// ---------------------------------------------------------------- la escena
class ChoqueLegendarios {
  constructor() {
    this.t = 0; this.sparks = []; this.rings = []; this.flash = 0; this.flashCol = GOLD; this.done = {};
    this.trail = { aurevia: [], umbroscen: [] };
    this.stars = Array.from({ length: 70 }, (_, i) => [(i * 97) % W, (i * 53) % 150, (i % 3) + 1]);
  }
  enter() { Music.play('epica', { restart: true }); sfx('whoosh'); }
  impact(x, y, dom, big) {
    this.flash = big ? 1.6 : 1; this.flashCol = big ? [255, 255, 255] : dom; Shake.start(big ? 9 : 5, big ? 1 : 0.45); sfx('boom'); sfx('flash');
    this.rings.push({ x, y, r: 6, a: 1, col: dom }, { x, y, r: 2, a: 0.8, col: dom === GOLD ? VIOL : GOLD });
    for (let i = 0; i < (big ? 90 : 46); i++) { const ang = Math.random() * Math.PI * 2, sp = 40 + Math.random() * (big ? 220 : 150), col = i % 2 ? GOLD : VIOL;
      this.sparks.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 20, life: 0.6 + Math.random() * 0.8, t: 0, col }); }
  }
  once(key, fn) { if (!this.done[key]) { this.done[key] = 1; fn(); } }
  // ---- coreografia: estado de cada legendario en el instante T
  state(T) {
    const HA = { x: 124, y: 132 }, HU = { x: 360, y: 140 };       // posiciones de reposo (pies)
    const a = { x: HA.x, y: HA.y + Math.sin(T * 3) * 5, f: LEGANIM.loop('aurevia', T, 11), white: 0, dash: false };
    const u = { x: HU.x, y: HU.y + Math.sin(T * 2.2) * 3, f: LEGANIM.loop('umbroscen', T, 8), white: 0, dash: false };
    const appear = clamp((T - 0.3) / 1.2, 0, 1);
    a.x -= (1 - appear) * 120; u.x += (1 - appear) * 120;
    const ex = [[1.6, 'a'], [3.8, 'u'], [6.0, 'a']];
    let beam = null;
    for (const [t0, who] of ex) {
      const k = T - t0; if (k < 0 || k >= 2.2) continue;
      const X = who === 'a' ? a : u, Y = who === 'a' ? u : a, dir = who === 'a' ? 1 : -1, H = who === 'a' ? HA : HU, HY = who === 'a' ? HU : HA;
      const contact = { x: HY.x - dir * 66, y: HY.y - 6 };
      if (k < 0.45) { X.f = (who === 'a' ? 'carga' : 'carga') + (Math.floor(k * 10) % 2); X.charge = k / 0.45; if (who === 'a') X.y -= k * 18; }
      else if (k < 0.75) { const q = easeIn((k - 0.45) / 0.3); X.x = lerp(H.x, contact.x, q); X.y = lerp(H.y - (who === 'a' ? 8 : 0), contact.y - (who === 'a' ? 0 : 14 * Math.sin(q * Math.PI)), q); X.f = q < 0.5 ? 'ataque0' : 'ataque1'; X.dash = true; Y.f = who === 'a' ? 'carga0' : 'carga1'; }
      else if (k < 1.15) { const q = (k - 0.75) / 0.4; X.x = contact.x - dir * 10 * q; X.y = contact.y; X.f = 'ataque1'; Y.f = 'golpe'; Y.x = HY.x + dir * 34 * easeO(Math.min(1, q * 2)); Y.white = Math.max(0, 1 - q * 4); X.hit = { x: contact.x + dir * 34, y: contact.y - 40, dom: who === 'a' ? GOLD : VIOL, key: 'h' + t0 }; }
      else if (k < 1.6) { const q = easeO((k - 1.15) / 0.45); X.x = lerp(contact.x - dir * 10, H.x, q); Y.x = lerp(HY.x + dir * 34, HY.x, q); Y.f = q < 0.5 ? 'golpe' : Y.f; }
      else { const q = (k - 1.6) / 0.6; Y.f = who === 'a' ? 'rugido' : 'carga1'; X.f = who === 'a' ? 'carga1' : 'carga0'; beam = { q, push: who === 'a' ? -1 : 1 }; }   // el que ha recibido contesta con un rayo
    }
    // choque final: los dos a la vez hacia el centro
    if (T >= 8.2) {
      const k = T - 8.2, C = { x: 242, y: 132 };
      if (k < 0.4) { a.f = 'carga' + (Math.floor(k * 10) % 2); u.f = 'carga' + (Math.floor(k * 10) % 2); a.charge = u.charge = k / 0.4; }
      else if (k < 0.65) { const q = easeIn((k - 0.4) / 0.25); a.x = lerp(HA.x, C.x - 54, q); u.x = lerp(HU.x, C.x + 54, q); a.y = lerp(HA.y, C.y, q); u.y = lerp(HU.y, C.y + 6, q); a.f = 'ataque1'; u.f = 'ataque0'; a.dash = u.dash = true; }
      else { const q = Math.min(1, (k - 0.65) / 0.6); a.x = C.x - 54 - 70 * easeO(q); u.x = C.x + 54 + 70 * easeO(q); a.y = C.y; u.y = C.y + 6; a.f = 'golpe'; u.f = 'golpe'; a.white = u.white = Math.max(0, 1 - q * 2); a.big = { x: C.x, y: C.y - 44 }; }
    }
    return { a, u, appear, beam };
  }
  update(dt) {
    dt = clamp(dt || 0, 0, 0.05);
    this.t += dt;
    const st = this.state(this.t);
    for (const X of [st.a, st.u]) if (X.hit) this.once(X.hit.key, () => this.impact(X.hit.x, X.hit.y, X.hit.dom));
    if (st.a.big) this.once('final', () => { this.impact(st.a.big.x, st.a.big.y, GOLD, true); this.impact(st.a.big.x, st.a.big.y, VIOL); this.flash = 1.6; this.flashCol = [255, 255, 255]; });
    // estelas durante las embestidas
    for (const [who, X] of [['aurevia', st.a], ['umbroscen', st.u]]) {
      const tr = this.trail[who];
      if (X.dash) tr.push({ x: X.x, y: X.y, f: X.f, life: 0.3 }); for (const p of tr) p.life -= dt; this.trail[who] = tr.filter(p => p.life > 0).slice(-8);
    }
    this.flash = Math.max(0, this.flash - dt * 2.6);
    for (const s of this.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; s.vx *= 0.985; }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    for (const r of this.rings) { r.r += dt * 170; r.a -= dt * 1.4; }
    this.rings = this.rings.filter(r => r.a > 0);
    if (this.t > 10.4 || (this.t > 2 && (Input.btn('a') || Input.btn('b') || Input.mouse.click))) { Scenes.pop(); Music.play('prologo'); }
  }
  draw(c) {
    const T = this.t, st = this.state(T), { a, u } = st, fl = this.flash, fc = this.flashCol, S = 0.66;
    c.save(); c.translate(Math.round(Shake.x), Math.round(Shake.y));
    // cielo
    const sky = c.createLinearGradient(0, 0, 0, 170);
    sky.addColorStop(0, '#0b0a1c'); sky.addColorStop(1, '#1d2246'); c.fillStyle = sky; c.fillRect(-10, -10, W + 20, H + 20);
    for (const [x, y, s] of this.stars) { c.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(T * 2 + x)) + ')'; c.fillRect(x, y, s > 2 ? 2 : 1, s > 2 ? 2 : 1); }
    glowAt(c, a.x, a.y - 50, 150, GOLD, 0.22 * st.appear + 0.08);
    glowAt(c, u.x, u.y - 50, 150, VIOL, 0.22 * st.appear + 0.08);
    // la otra orilla y el faro
    c.fillStyle = '#0d0f1e'; c.beginPath(); c.moveTo(-10, 182); for (let x = 0; x <= W + 10; x += 20) c.lineTo(x, 178 - Math.sin(x * 0.03) * 5 - (Math.abs(x - W / 2) < 70 ? 10 : 0)); c.lineTo(W + 10, 200); c.lineTo(-10, 200); c.fill();
    c.fillStyle = '#151830'; c.fillRect(W / 2 - 7, 140, 14, 42); c.fillRect(W / 2 - 10, 134, 20, 8);
    const lamp = Math.floor(T * 6) % 2 ? GOLD : VIOL; glowAt(c, W / 2, 137, 22, lamp, 0.9); c.fillStyle = rgba(lamp, 1); c.fillRect(W / 2 - 4, 135, 8, 5);
    // el mar
    const sea = c.createLinearGradient(0, 190, 0, H); sea.addColorStop(0, '#16224a'); sea.addColorStop(1, '#0a1026'); c.fillStyle = sea; c.fillRect(-10, 192, W + 20, H);
    for (let i = 0; i < 26; i++) { const y = 196 + (i * 7) % 72, x = ((i * 61 + T * 18 * (i % 2 ? 1 : -1)) % (W + 40)) - 20; c.fillStyle = rgba(i % 2 ? GOLD : VIOL, 0.16 + fl * 0.3); c.fillRect(x, y, 18 + (i % 4) * 6, 1); }
    for (const [X, col] of [[a, GOLD], [u, VIOL]]) for (let y = 196; y < H; y += 3) { const w = 26 + (y - 196) * 0.6, off = Math.sin(y * 0.7 + T * 9) * 5; c.fillStyle = rgba(col, 0.1 * (1 - (y - 196) / (H - 196))); c.fillRect(X.x - w / 2 + off, y, w, 1); }
    // nube de sombra bajo Umbroscen (no vuela: camina sobre su propia niebla)
    if (st.appear > 0) { c.globalAlpha = st.appear; for (let i = 0; i < 5; i++) glowAt(c, u.x - 40 + i * 20, u.y + 2 + Math.sin(T * 3 + i) * 2, 26, [70, 40, 120], 0.55); c.globalAlpha = 1; }
    // rayo de respuesta (el que recibio el golpe contesta y los rayos chocan en el aire)
    if (st.beam) {
      const mid = lerp(a.x + 50, u.x - 50, 0.5 + st.beam.push * 0.18 * Math.sin(st.beam.q * Math.PI));
      c.globalCompositeOperation = 'lighter';
      zigzag(c, a.x + 22, a.y - 70, mid, 96, GOLD, 4, Math.floor(T * 20));
      zigzag(c, u.x - 40, u.y - 62, mid, 96, VIOL, 4, Math.floor(T * 20) + 7);
      glowAt(c, mid, 96, 40, Math.floor(T * 8) % 2 ? GOLD : VIOL, 0.75);
      if (Math.floor(T * 5) % 2 === 0) zigzag(c, mid, 100, mid + Math.sin(T * 9) * 50, 196, Math.floor(T * 2) % 2 ? GOLD : VIOL, 2, Math.floor(T * 30));
      c.globalCompositeOperation = 'source-over';
      this.once('beam' + Math.floor(T / 2.2), () => { sfx('flash'); Shake.start(2, 0.3); });
    }
    // energia que se acumula al cargar
    for (const [X, col] of [[a, GOLD], [u, VIOL]]) if (X.charge) { c.globalCompositeOperation = 'lighter'; glowAt(c, X.x, X.y - 60, 30 + X.charge * 40, col, 0.5 + X.charge * 0.3); for (let i = 0; i < 6; i++) { const ang = T * 6 + i, r = 50 * (1 - X.charge) + 10; c.fillStyle = rgba(col, 0.9); c.fillRect(X.x + Math.cos(ang) * r, X.y - 60 + Math.sin(ang) * r, 2, 2); } c.globalCompositeOperation = 'source-over'; }
    // estelas y legendarios
    if (st.appear > 0) {
      for (const p of this.trail.aurevia) LEGANIM.draw(c, 'aurevia', p.f, p.x, p.y, S, true, { col: '#ffd166', alpha: p.life * 1.4, lighter: true });
      for (const p of this.trail.umbroscen) LEGANIM.draw(c, 'umbroscen', p.f, p.x, p.y, S, false, { col: '#a874ff', alpha: p.life * 1.4, lighter: true });
      LEGANIM.draw(c, 'umbroscen', u.f, u.x, u.y, S, false, { alpha: st.appear, white: u.white });
      LEGANIM.draw(c, 'aurevia', a.f, a.x, a.y, S, true, { alpha: st.appear, white: a.white });
    }
    // ondas de choque y chispas
    for (const r of this.rings) { c.strokeStyle = rgba(r.col, r.a); c.lineWidth = 3; c.beginPath(); c.ellipse(r.x, r.y, Math.max(1, r.r), Math.max(1, r.r * 0.6), 0, 0, Math.PI * 2); c.stroke(); }
    c.globalCompositeOperation = 'lighter';
    for (const s of this.sparks) { const k = 1 - s.t / s.life; c.fillStyle = rgba(s.col, k); c.fillRect(s.x, s.y, 2, 2); }
    if (fl > 0) glowAt(c, W / 2, 100, 80 + fl * 140, fc, Math.min(0.9, fl * 0.6));
    c.globalCompositeOperation = 'source-over';
    if (fl > 0) { c.fillStyle = rgba(fc, Math.min(0.4, fl * 0.25)); c.fillRect(-10, -10, W + 20, H + 20); }
    c.restore();
    // titulos
    if (T > 1.2 && T < 9.8) { const k = clamp(Math.min((T - 1.2) / 0.6, (9.8 - T) / 0.6), 0, 1); c.globalAlpha = k;
      Font.draw(c, 'AUREVÍA', 22, 14, '#ffd166', '#1b1424', 2); Font.right(c, 'UMBROSCÉN', W - 22, 14, '#c9a8ff', '#1b1424', 2);
      Font.center(c, 'Sobre el faro, la última noche de la guerra', W / 2, H - 20, '#dedeed', '#1b1424'); c.globalAlpha = 1; }
    if (T > 9.6) { c.fillStyle = 'rgba(0,0,0,' + clamp((T - 9.6) / 0.8, 0, 1) + ')'; c.fillRect(0, 0, W, H); }
  }
}
// ---------------------------------------------------------------- la lucha sigue al fondo durante el prologo
MAPS.prologo.fx = function (c, Wd) {
  if (Game.flag('pro_cerrado')) return;
  const T = G.time, per = 3.6, ph = T % per, n = Math.floor(T / per), dom = n % 2 ? VIOL : GOLD, ip = (ph - per * 0.82 + per) % per;   // ip: tiempo desde el choque
  const fx = 15 * TS + 8 - Wd.cam.x + Math.sin(T * 0.7) * 30, fy = 23 * TS - Wd.cam.y;
  const k = 0.5 + 0.5 * Math.sin(T * 1.3);
  const g = c.createLinearGradient(0, H, 0, H - 120);
  g.addColorStop(0, rgba(k > 0.5 ? GOLD : VIOL, 0.16)); g.addColorStop(1, rgba(GOLD, 0)); c.fillStyle = g; c.fillRect(0, H - 120, W, 120);
  // siluetas lejanas con sus animaciones: se acercan, se embisten y retroceden
  if (fy < H + 60) {
    const q = ph / per, lunge = q > 0.82 ? 1 - (q - 0.82) / 0.18 : Math.pow(Math.max(0, (q - 0.6) / 0.22), 2), sep = 40 - 30 * lunge;
    const fa = lunge > 0.5 ? 'ataque1' : q > 0.6 ? 'carga' + (Math.floor(T * 10) % 2) : LEGANIM.loop('aurevia', T, 11);
    const fu = lunge > 0.5 ? 'ataque0' : q > 0.6 ? 'carga' + (Math.floor(T * 10) % 2) : LEGANIM.loop('umbroscen', T, 8);
    glowAt(c, fx - sep, fy - 20, 26, GOLD, 0.6); glowAt(c, fx + sep, fy - 16, 26, VIOL, 0.6);
    LEGANIM.draw(c, 'aurevia', ip < 0.3 ? 'golpe' : fa, fx - sep, fy - 4 + Math.sin(T * 3) * 2, 0.2, true, { alpha: 0.9 });
    LEGANIM.draw(c, 'umbroscen', ip < 0.3 ? 'golpe' : fu, fx + sep, fy, 0.2, false, { alpha: 0.9 });
  }
  if (ip < 0.5) {
    const a = 1 - ip / 0.5;
    c.fillStyle = rgba(dom, 0.22 * a); c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    glowAt(c, fx, fy - 20, 90 * a + 20, dom, 0.8 * a);
    if (ip < 0.25) zigzag(c, fx, fy - 22, fx + Math.sin(n * 7) * 50, fy + 30, dom, 2, n);
    c.globalCompositeOperation = 'source-over';
    if (ip < 0.04 && this._lastN !== n) { this._lastN = n; Shake.start(1.5, 0.25); }
  }
};
