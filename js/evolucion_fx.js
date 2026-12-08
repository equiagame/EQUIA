'use strict';
// =====================================================================
//  ANIMACION DE EVOLUCION
//  1) El eco brilla y la energia de su tipo converge en espiral hacia el.
//  2) Se convierte en una silueta de luz que cambia entre su forma vieja y la nueva, cada vez mas deprisa,
//     con haces de luz girando detras, anillos y chispas que suben.
//  3) Estallido: destello blanco, onda de choque y lluvia de chispas.
//  4) Aparece la forma nueva: la luz se va apagando, rebota un poco y brillan destellos a su alrededor.
// =====================================================================
(function () {
  const P = EvolutionScene.prototype;
  const hexRgbE = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const col = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  P.enter = function () { Music.stop(0.2); this.fx = { orbs: [], rings: [], sparks: [], twinkles: [] }; this.swaps = 0; this.lastForm = null; this.run(); };
  P.run = async function () {
    await G.say('', ['¿Qué? ¡' + this.oldName + ' está evolucionando!']);
    Music.play('evolve', { restart: true });
    sfx('evolve');
    this.phase = 1; this.t = 0;                // reune energia
    await wait(1.4);
    this.phase = 2; this.t = 0;                // metamorfosis
    await wait(4.2);
    this.phase = 3; this.t = 0;                // estallido
    this.e.stage = this.newStage; sfx('flash'); sfx('boom'); Shake.start(5, 0.6);
    const C = hexRgbE(EL_INFO[this.e.el].c);
    for (let i = 0; i < 4; i++) this.fx.rings.push({ r: 10 + i * 6, a: 1 - i * 0.15, v: 160 + i * 60, c: i % 2 ? [255, 255, 255] : C });
    for (let i = 0; i < 120; i++) { const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 220; this.fx.sparks.push({ x: W / 2, y: 120, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.8 + Math.random() * 1, t: 0, c: Math.random() < 0.5 ? [255, 255, 255] : C }); }
    const st = calcStats(this.e); this.e.hp = Math.min(st.hp, this.e.hp + Math.floor(st.hp * 0.25));
    await wait(0.5);
    this.phase = 4; this.t = 0;                // revelacion
    sfx('caught');
    await wait(1.6);
    Music.play('victory');
    const nn = ecoName(this.e), oldEls = speciesEls(this.e.species, this.oldStage), newEls = ecoEls(this.e), gained = oldEls ? newEls.filter(t => !oldEls.includes(t)) : [];
    await G.say('', [this.e.species && !this.e.nick ? '¡Enhorabuena! ¡' + this.oldName + ' ha evolucionado a ' + nn + '!' : '¡Enhorabuena! ¡' + this.oldName + ' ha evolucionado a su etapa ' + this.newStage + '!']);
    if (gained.length) { sfx('ok'); await G.say('', ['¡Ahora también es de tipo ' + elsText(gained) + '! Puede aprender sus poderes en la Forja.']); }
    if (this.e.starter) {
      const r = await G.ask('', '¿Quieres darle un nuevo nombre a tu eco?', ['Sí', 'No']);
      if (r === 0) { const n = await G.nameEntry('Nuevo nombre', ecoName(this.e), { preview: (c, x, y) => drawEco(c, this.e, x - 40, y - 40, 1) }); if (n) this.e.nick = n; }
    }
    await G.say('', ['¡' + ecoName(this.e) + ' ahora tiene ' + forgeBudget(this.e) + ' puntos de forja!', this.newStage === 2 ? 'Ya puede aprender poderes de nivel 3 (★★★).' : '¡Ha alcanzado su forma definitiva!']);
    const r = await G.ask('', '¿Abrir la Forja de poderes ahora?', ['Sí', 'Más tarde']);
    if (r === 0) await Scenes.run(new MoveForgeScene(this.e));
    Game.markCaught(this.e);
    Scenes.pop();
  };
  P.update = function (dt) {
    dt = clamp(dt || 0, 0, 0.05);
    this.t += dt; Particles.update(dt);
    const fx = this.fx, C = hexRgbE(EL_INFO[this.e.el].c), cx = W / 2, cy = 120;
    if (this.phase === 1 || this.phase === 2) {
      // energia que entra en espiral
      const n = this.phase === 1 ? 3 : 2;
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; fx.orbs.push({ a, r: 150 + Math.random() * 60, w: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2), c: Math.random() < 0.6 ? C : [255, 255, 255], life: 1 }); }
    }
    for (const o of fx.orbs) { o.a += o.w * dt; o.r -= dt * (120 + (150 - o.r) * 0.8); if (o.r < 6) o.life = 0; }
    fx.orbs = fx.orbs.filter(o => o.life > 0);
    if (this.phase === 2) {
      // cambio de forma, cada vez mas rapido
      const f = 1.6 + this.t * this.t * 1.5, form = Math.floor(this.t * f) % 2;
      if (form !== this.lastForm) { this.lastForm = form; this.swaps++; if (this.swaps % 2 === 0) sfx('buff'); fx.rings.push({ r: 30, a: 0.6, v: 120, c: form ? [255, 255, 255] : C }); }
      if (Math.random() < 0.5) fx.sparks.push({ x: cx + (Math.random() - 0.5) * 140, y: 230, vx: 0, vy: -70 - Math.random() * 90, life: 1.6, t: 0, c: Math.random() < 0.5 ? [255, 255, 255] : C });
    }
    if (this.phase === 4 && Math.random() < 0.35) fx.twinkles.push({ x: cx + (Math.random() - 0.5) * 150, y: cy + (Math.random() - 0.5) * 120, t: 0, life: 0.7 });
    for (const r of fx.rings) { r.r += r.v * dt; r.a -= dt * 0.9; }
    fx.rings = fx.rings.filter(r => r.a > 0);
    for (const s of fx.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.97; s.vy = s.vy * 0.97 + (this.phase >= 3 ? 40 : 0) * dt; }
    fx.sparks = fx.sparks.filter(s => s.t < s.life);
    for (const s of fx.twinkles) s.t += dt;
    fx.twinkles = fx.twinkles.filter(s => s.t < s.life);
  };
  P.draw = function (c) {
    const fx = this.fx || { orbs: [], rings: [], sparks: [], twinkles: [] }, C = hexRgbE(EL_INFO[this.e.el].c), cx = W / 2, cy = 120, by = 196, T = this.t, ph = this.phase;
    SkyFX.draw(c, T, 0.8);
    // la noche se oscurece mientras evoluciona
    const dark = ph === 1 ? Math.min(0.55, T / 1.4 * 0.55) : ph === 2 ? 0.55 : ph === 3 ? 0.4 : ph === 4 ? Math.max(0, 0.4 - T * 0.3) : 0;
    c.fillStyle = 'rgba(6,4,16,' + dark + ')'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(Math.round(Shake.x), Math.round(Shake.y));
    // haces de luz girando detras
    if (ph >= 1 && ph <= 3) {
      const n = 12, rot = T * (ph === 2 ? 0.6 + T * 0.5 : 0.4), len = 260, k = ph === 1 ? T / 1.4 : 1;
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; c.fillStyle = col(i % 2 ? C : [255, 255, 255], 0.07 * k); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - 0.09) * len, cy + Math.sin(a - 0.09) * len); c.lineTo(cx + Math.cos(a + 0.09) * len, cy + Math.sin(a + 0.09) * len); c.closePath(); c.fill(); }
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, 110); g.addColorStop(0, col(C, 0.55 * k)); g.addColorStop(1, col(C, 0)); c.fillStyle = g; c.fillRect(cx - 110, cy - 110, 220, 220);
      c.globalCompositeOperation = 'source-over';
    }
    // sombra en el suelo
    c.fillStyle = '#00000050'; c.beginPath(); c.ellipse(cx, by, 60, 12, 0, 0, Math.PI * 2); c.fill();
    // el eco: normal -> silueta de luz -> cambia de forma -> estalla -> forma nueva
    let stage = this.e.stage, white = 0, scale = 3, alpha = 1;
    if (ph === 1) { white = Math.min(1, T / 1.2); scale = 3 + Math.sin(T * 10) * 0.04; }
    if (ph === 2) { const f = 1.6 + T * T * 1.5, form = Math.floor(T * f) % 2; stage = form ? this.newStage : this.oldStage; white = 1; scale = 3 * (1 + 0.06 * Math.sin(T * f * Math.PI)); }
    if (ph === 3) { stage = this.newStage; white = 1; scale = 3.1; }
    if (ph === 4) { stage = this.newStage; white = Math.max(0, 1 - T / 0.9); scale = 3 * (1 + 0.12 * Math.exp(-T * 4) * Math.cos(T * 18)); }
    const e = { parts: this.e.parts, el: this.e.el, stage, species: this.e.species, colors: this.e.colors, sprite: this.e.sprite };
    const sx = cx - ECO_N * scale / 2, sy = by - ECO_N * scale + 10;
    if (white < 1) drawEco(c, e, sx, sy, scale, { alpha });
    if (white > 0) {
      c.globalCompositeOperation = 'lighter';
      drawEco(c, e, sx - 2, sy - 2, scale * 1.02, { white: true, alpha: white * 0.35 });   // halo
      c.globalCompositeOperation = 'source-over';
      drawEco(c, e, sx, sy, scale, { white: true, alpha: white });
    }
    // energia en espiral, anillos y chispas
    c.globalCompositeOperation = 'lighter';
    for (const o of fx.orbs) { const x = cx + Math.cos(o.a) * o.r, y = cy + Math.sin(o.a) * o.r * 0.8; c.fillStyle = col(o.c, Math.min(1, o.r / 40)); c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = col(o.c, 0.3); c.fillRect(x - 2, y, 5, 1); }
    for (const r of fx.rings) { c.strokeStyle = col(r.c, r.a); c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy + 10, Math.max(1, r.r), Math.max(1, r.r * 0.75), 0, 0, Math.PI * 2); c.stroke(); }
    for (const s of fx.sparks) { const k = 1 - s.t / s.life; c.fillStyle = col(s.c, k); c.fillRect(s.x, s.y, 2, 2); }
    for (const s of fx.twinkles) { const k = Math.sin(s.t / s.life * Math.PI); c.fillStyle = 'rgba(255,255,255,' + k + ')'; c.fillRect(s.x - 3 * k, s.y, 6 * k + 1, 1); c.fillRect(s.x, s.y - 3 * k, 1, 6 * k + 1); }
    c.globalCompositeOperation = 'source-over';
    Particles.draw(c);
    c.restore();
    // destello blanco del estallido
    if (ph === 3 || (ph === 4 && T < 0.4)) { const a = ph === 3 ? Math.max(0, 1 - T * 1.6) : Math.max(0, 0.2 - T * 0.5); c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.fillRect(0, 0, W, H); }
  };
})();
