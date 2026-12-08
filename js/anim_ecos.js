'use strict';
// =====================================================================
//  MOVIMIENTO DE LOS ECOS AL ATACAR
//  Cada eco tiene su forma de atacar, segun su cuerpo, su tipo y un toque propio por especie:
//   - embestida (se echa atras y carga en linea recta, con estela)
//   - salto (se agazapa y cae encima en arco)
//   - picado (voladores: sube y se lanza en diagonal)
//   - rodar (los redondos: gira sobre si mismo mientras avanza)
//   - teletransporte (Sombra y Psiquico: se desvanece y aparece junto al rival)
//   - serpenteo (serpientes y flotantes: avanza ondulando)
//   - pisoton (los pesados: salta alto y aplasta)
//  Los ataques a distancia: se yergue cargando energia (temblando y brillando), suelta el ataque con
//  un retroceso y se recoloca. Las mejoras: brinco con giro y pulso. Al recibir un golpe, retrocede.
//  Los ecos con animacion propia (sprites.json) la reproducen mientras atacan.
//  Todo ocurre dentro del mismo tiempo de siempre: el combate no se alarga.
// =====================================================================
const EcoMove = {
  style(m) {
    const sp = SPECIES[m.ref.species] || {}, b = sp.parts && sp.parts.body, els = m.els || [], h = hashStr(m.ref.species || 'x');
    if (b === 'ave' || els.includes('VOLADOR')) return 'picado';
    if (b === 'bola') return 'rodar';
    if (b === 'serpiente' || b === 'flotante') return els.includes('SOMBRA') || els.includes('PSIQUICO') ? 'teletransporte' : 'serpenteo';
    if (els[0] === 'SOMBRA' || els[0] === 'PSIQUICO') return 'teletransporte';
    if (['TIERRA', 'ACERO', 'ARENA'].includes(els[0])) return h % 2 ? 'pisoton' : 'embestida';
    if (['PLANTA', 'BICHO', 'AGUA', 'HIELO'].includes(els[0])) return h % 3 === 0 ? 'embestida' : 'salto';
    return ['embestida', 'salto', 'embestida'][h % 3];
  },
  amp(m) { return 0.85 + (hashStr((m.ref.species || 'x') + 'a') % 30) / 100; },
};
const EZ = { o: k => 1 - (1 - k) * (1 - k), i: k => k * k, io: k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, back: k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2) };
// pose en el instante k (0..1 del evento de ataque). vx, vy: vector hasta el rival
function poseAtaque(style, kind, k, vx, vy, amp, spin) {
  const p = { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, alpha: 1, glow: 0, trail: false, shake: 0 };
  const seg = (a, b) => clamp((k - a) / (b - a), 0, 1);
  if (kind === 'contacto') {
    const reach = 0.58 * amp, w = seg(0, 0.22), d = seg(0.22, 0.4), r = seg(0.5, 0.9);
    const out = d * (1 - r);                                    // 0 en casa, 1 junto al rival
    const back = (1 - d) * Math.sin(w * Math.PI / 2);            // se echa hacia atras antes de salir
    p.dx = vx * reach * EZ.o(out) - Math.sign(vx) * 8 * back; p.dy = vy * reach * EZ.o(out);
    p.trail = d > 0 && d < 1;
    if (style === 'embestida') { p.sx = 1 - 0.08 * back + 0.16 * (d > 0 && d < 1 ? 1 : 0); p.sy = 1 + 0.06 * back - 0.1 * (d > 0 && d < 1 ? 1 : 0); p.rot = -0.12 * back + 0.14 * out * (1 - r); }
    if (style === 'salto') { p.sy = 1 - 0.18 * back + 0.12 * Math.sin(d * Math.PI); p.sx = 1 + 0.14 * back - 0.06 * Math.sin(d * Math.PI); p.dy -= Math.sin(d * Math.PI) * 34 * amp; if (d >= 1 && k < 0.5) { p.sy = 0.84; p.sx = 1.14; } p.rot = 0.2 * Math.sin(d * Math.PI); }
    if (style === 'picado') { p.dy -= 26 * amp * Math.sin(w * Math.PI / 2) * (1 - d) ; p.rot = -0.25 * back + 0.45 * Math.sin(d * Math.PI) ; p.sx = 1 + 0.1 * Math.sin(d * Math.PI); p.sy = 1 - 0.08 * Math.sin(d * Math.PI); p.dy += Math.sin(k * 40) * 1.5 * (1 - d); }
    if (style === 'rodar') { p.rot = (d * (1 - r * 0.0)) * Math.PI * 2 * spin + (r > 0 ? -r * Math.PI * 2 * spin * 0 : 0); p.dy -= Math.abs(Math.sin(d * Math.PI * 2)) * 10; p.sx = 1 + 0.12 * back; p.sy = 1 - 0.12 * back; }
    if (style === 'teletransporte') { p.alpha = k < 0.2 ? 1 - seg(0.05, 0.2) : k < 0.3 ? seg(0.2, 0.3) : k < 0.55 ? 1 : k < 0.65 ? 1 - seg(0.55, 0.65) : seg(0.65, 0.8); p.sx = p.alpha < 1 ? 0.4 + 0.6 * p.alpha : 1; p.sy = p.alpha < 1 ? 1.3 - 0.3 * p.alpha : 1;
      const there = k >= 0.2 && k < 0.6; p.dx = there ? vx * reach : 0; p.dy = there ? vy * reach : 0; p.trail = false; if (k > 0.3 && k < 0.45) p.rot = 0.18 * Math.sin((k - 0.3) / 0.15 * Math.PI); }
    if (style === 'serpenteo') { p.dy += Math.sin(k * Math.PI * 6) * 6 * (1 - r); p.rot = Math.sin(k * Math.PI * 6) * 0.12; p.sx = 1 + 0.08 * Math.sin(k * Math.PI * 6 + 1); }
    if (style === 'pisoton') { const up = Math.sin(d * Math.PI); p.dy -= up * 50 * amp; p.sy = d >= 1 && k < 0.52 ? 0.78 : 1 - 0.16 * back + 0.08 * up; p.sx = d >= 1 && k < 0.52 ? 1.2 : 1 + 0.12 * back; p.shake = d >= 1 && k < 0.5 ? 3 : 0; }
  } else if (kind === 'distancia') {
    const c = seg(0, 0.32), rel = seg(0.32, 0.46), st = seg(0.46, 1);
    const flyer = style === 'picado' || style === 'serpenteo' || style === 'teletransporte';
    p.sy = 1 + 0.1 * c * (1 - rel) - 0.1 * rel * (1 - st) + 0.04 * Math.sin(st * Math.PI * 3) * (1 - st);
    p.sx = 1 - 0.05 * c * (1 - rel) + 0.12 * rel * (1 - st);
    p.dy = -(flyer ? 14 : 5) * c * (1 - st) + (flyer ? Math.sin(k * 30) * 2 : 0);
    p.dx = -Math.sign(vx) * 12 * rel * (1 - st);                // retroceso al soltar el ataque
    p.rot = -0.1 * c * (1 - rel) * Math.sign(vx) + 0.12 * rel * (1 - st) * Math.sign(vx);
    p.glow = c * (1 - st); p.shake = c < 1 ? 1.5 * c : 0;
    if (style === 'rodar') { p.sx *= 1 + 0.15 * c * (1 - rel); p.sy *= 1 + 0.15 * c * (1 - rel); }
    if (style === 'teletransporte') p.alpha = 0.6 + 0.4 * Math.cos(c * Math.PI * 4) * (1 - rel);
  } else {   // mejoras, curas y estados
    const hop = Math.abs(Math.sin(k * Math.PI * 2));
    p.dy = -hop * 12; p.sx = 1 + 0.08 * Math.sin(k * Math.PI * 4); p.sy = 1 - 0.06 * Math.sin(k * Math.PI * 4);
    p.rot = style === 'rodar' || style === 'picado' ? Math.sin(k * Math.PI) * 0.4 : Math.sin(k * Math.PI * 2) * 0.12; p.glow = Math.sin(k * Math.PI);
  }
  return p;
}
(function () {
  const P = BattleScene.prototype;
  // el impacto de los ataques de contacto llega cuando el eco toca al rival
  P.drawMon = function (c, s) {
    if (s === this.foe && this.mfx) this.mfx.drawBack(c);
    const v = this.view[s];
    const anim = v.anim, cur = this.cur;
    if (!v.shown && !(anim === 'faint' || anim === 'return')) return;
    const m = this.eng.sides[s].mons[v.idx];
    const p = this.monPos(s), o = this.monPos(1 - s);
    let x = p.x, y = p.y, sc = 2, alpha = 1, white = v.white || (v.flash > 0 && Math.floor(v.flash * 20) % 2 === 0), k = this.t / Math.max(0.01, this.dur);
    const dir = s === this.me ? 1 : -1;
    const spr = EcoGen.sprite(m.ref);
    let frame = null, pose = null, mv = null;
    if (anim === 'send') { const e = easeOutBack(Math.min(1, this.t / 0.3)); sc = 2 * Math.max(0.05, e); white = this.t < 0.22; if (spr.frames) frame = animFrame(spr, Math.max(0, this.t - 0.12)); }
    if (anim === 'return') { sc = 2 * Math.max(0.05, 1 - k); white = true; }
    if (anim === 'faint') { y += k * 40; alpha = 1 - k; }
    // ataque: pose segun el estilo del eco y la forma del ataque
    if ((anim === 'lunge' || anim === 'charge') && cur && cur.t === 'use' && cur.side === s) {
      mv = MOVES[cur.move] || null;
      const kind = !mv || !mv.p ? 'apoyo' : moveCat(mv) === 'fis' ? 'contacto' : 'distancia';
      const style = EcoMove.style(m), amp = EcoMove.amp(m);
      pose = poseAtaque(style, kind, k, o.x - p.x, o.y - p.y, amp, 1 + (hashStr(m.ref.species || '') % 2));
      if (pose.trail) { v.trail = v.trail || []; v.trail.push({ x: x + pose.dx, y: y + pose.dy, rot: pose.rot, sx: pose.sx, sy: pose.sy, t: 0 }); }
      if (spr.frames && spr.total) frame = animFrame(spr, this.t % Math.max(0.2, spr.total / 1000));
    }
    if (v.trail) { for (const g of v.trail) g.t += 1 / 60; v.trail = v.trail.filter(g => g.t < 0.16).slice(-5); }
    // al recibir un golpe: retrocede y se inclina
    let hx = 0, hrot = 0;
    if (v.flash > 0 && !(cur && cur.t === 'use' && cur.side === s)) { const f = Math.min(1, v.flash / 0.5); hx = -dir * 9 * f; hrot = -dir * 0.14 * f; x += Math.sin(G.time * 80) * 2 * f; }
    sc *= (v.scale != null ? v.scale : 1);
    const bob = 0;
    const w = ECO_N * sc;
    // en reposo: respira, se balancea y los que vuelan suben y bajan (js/vida_ecos.js)
    const idle = !anim && !pose && typeof Vida !== 'undefined', tv = G.time + s * 1.7;
    const RV = idle ? Vida.reposo(m, tv, EcoMove.style(m)) : null;
    const P0 = pose || (RV ? { dx: 0, dy: RV.dy, sx: RV.sx, sy: RV.sy, rot: RV.rot, alpha: 1, glow: 0, shake: 0 } : { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, alpha: 1, glow: 0, shake: 0 });
    const px = x + P0.dx + hx + (P0.shake ? (Math.random() - 0.5) * P0.shake * 2 : 0), py = y + P0.dy;
    const sombraK = RV && RV.vuela ? 0.78 + 0.1 * Math.sin(tv * 2) : 1;   // la sombra se encoge cuando sube
    drawShadow(c, x + P0.dx * 0.9 + hx, p.y + 2 + Math.max(0, P0.dy * 0.05), 26 * Math.min(1, sc / 2) * (P0.dy < -6 && !RV ? 0.75 : 1) * sombraK);
    // brillo del tipo mientras carga
    if (P0.glow > 0 && mv && typeof mfxGlow === 'function') { c.save(); c.globalCompositeOperation = 'lighter'; mfxGlow(c, px, py - 30, 36 + 18 * P0.glow, EL_INFO[mv.el].c, 0.55 * P0.glow); c.restore(); }
    const drawAt = (ax, ay, sx, sy, rot, a, wh) => {
      c.save();
      if (anim === 'faint') { c.beginPath(); c.rect(0, 0, W, p.y + 4); c.clip(); }
      c.globalAlpha = a;
      c.translate(ax, ay); c.rotate(rot * dir); c.scale(sx, sy); c.translate(-ax, -ay);
      const dx = Math.round(ax - w / 2), dy = Math.round(ay - w + 6 * (sc / 2) - bob);
      const r = ecoRect(spr, dx, dy, w);
      if (spr.image) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; }
      if (s === this.me) { c.translate(r.x + r.w / 2, 0); c.scale(-1, 1); c.translate(-(r.x + r.w / 2), 0); }
      // con relieve 2.5D (luz que se mueve) y, en reposo, ondulando
      if (typeof Vida !== 'undefined') Vida.dibujar(c, ecoImg(spr, { white: wh, frame }), Math.round(r.x), Math.round(r.y), r.w, { lit: spr.image && !wh, flip: s === this.me, idle: idle && !wh, t: tv, ondula: RV ? RV.ondula : 0 });
      else c.drawImage(ecoImg(spr, { white: wh, frame }), Math.round(r.x), Math.round(r.y), r.w, r.w);
      c.restore();
    };
    // estela de la embestida
    if (v.trail && v.trail.length) v.trail.forEach((g, i) => drawAt(g.x, g.y, g.sx, g.sy, g.rot, 0.12 + i * 0.05, true));
    drawAt(px, py, P0.sx, P0.sy, P0.rot + hrot, alpha * P0.alpha, white);
  };
  // sincroniza el golpe de las animaciones de ataque con la llegada del eco
  const spawn = P.spawnFX;
  P.spawnFX = function (e) { spawn.call(this, e); if (this.mfx && this.mfx.contact) this.mfx.tImp = 0.3; };
})();
