'use strict';
// =====================================================================
//  PREPARACION ANTES DEL COMBATE (Torre del Eter y modo online)
//  Eliges que ecos llevas (de tu equipo y de la reserva), en que orden y que objeto lleva cada uno.
//  Los objetos se equipan de verdad (salen de la mochila y vuelven al quitarlos), como en el menu Equipo.
//  Devuelve la lista de ecos elegidos (en orden) o null si vuelves atras.
//  o: { titulo, sub, max, min, bloquear(e) -> texto | null, fijo (solo orden y objetos), sel (seleccion inicial), ok }
// =====================================================================
class PrepScene {
  constructor(o = {}) {
    this.o = Object.assign({ max: 6, min: 1, titulo: 'PREPARA TU EQUIPO', ok: '¡AL COMBATE!' }, o);
    this.t = 0; this.i = 0; this.top = 0; this.sub = null; this.aviso = null;
    this.todos = this.o.fijo ? (this.o.sel || []).slice() : Game.save.team.concat(Game.save.reserve || []);
    const ini = this.o.sel || Game.save.team;
    this.sel = ini.filter(e => this.todos.includes(e) && !this.bloq(e)).slice(0, this.o.max);
  }
  bloq(e) { return this.o.bloquear ? this.o.bloquear(e) : null; }
  get n() { return this.todos.length + 2; }        // ecos + COMBATIR + VOLVER
  item(e) { return e.item && ITEMS[e.item] ? ITEMS[e.item].n : null; }
  avisar(s, col) { this.aviso = { s, col: col || COL.bad, t: 2.2 }; }
  update(dt) {
    this.t += dt; if (this.aviso && (this.aviso.t -= dt) <= 0) this.aviso = null;
    if (this.sub) {
      const r = this.sub.update(); if (!r) return;
      const s = this.sub; this.sub = null;
      if (r.type !== 'select') return;
      this.accion(s.eco, r.item);
      return;
    }
    const n = this.n;
    if (Input.rep('down')) { this.i = (this.i + 1) % n; sfx('cursor'); }
    if (Input.rep('up')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
    if (this.i < this.top) this.top = this.i; if (this.i >= this.top + 8) this.top = this.i - 7;
    for (let k = 0; k < 8; k++) { const idx = this.top + k; if (idx < n && Input.clickIn(8, 38 + k * 24, 232, 22)) { this.i = idx; Input.mouse.click = false; this.elegir(); return; } }
    if (Input.btn('a')) this.elegir();
    if (Input.btn('b')) { sfx('back'); Scenes.pop(null); }
  }
  elegir() {
    const L = this.todos.length;
    if (this.i === L) {   // COMBATIR
      if (this.sel.length < this.o.min) { sfx('error'); this.avisar('Elige al menos ' + this.o.min + ' eco' + (this.o.min > 1 ? 's' : '') + '.'); return; }
      sfx('ok'); Game.write(true); Scenes.pop(this.sel.slice()); return;
    }
    if (this.i === L + 1) { sfx('back'); Game.write(true); Scenes.pop(null); return; }
    const e = this.todos[this.i], dentro = this.sel.includes(e), ops = [];
    if (!this.o.fijo) ops.push({ label: dentro ? 'Quitar del combate' : 'Llevar al combate', v: dentro ? 'quitar' : 'poner' });
    ops.push({ label: 'Objeto: ' + (this.item(e) || 'ninguno'), v: 'objeto' });
    if (dentro && this.sel.indexOf(e) > 0) ops.push({ label: 'Subir en el orden', v: 'subir' });
    ops.push({ label: 'Ver datos', v: 'datos' }, { label: 'Volver', v: 'nada' });
    sfx('ok');
    this.sub = new Menu(ops, { x: 120, y: Math.min(38 + (this.i - this.top) * 24 + 12, H - 14 - ops.length * 13), w: 150, rowH: 13 });
    this.sub.eco = e;
  }
  accion(e, it) {
    const v = it.v;
    if (v === 'poner') {
      const b = this.bloq(e); if (b) { sfx('error'); this.avisar(b); return; }
      if (this.sel.length >= this.o.max) { sfx('error'); this.avisar('Ya llevas ' + this.o.max + ' ecos. Quita uno antes.'); return; }
      this.sel.push(e); sfx('ok');
    }
    if (v === 'quitar') { this.sel = this.sel.filter(x => x !== e); sfx('back'); }
    if (v === 'subir') { const k = this.sel.indexOf(e); [this.sel[k - 1], this.sel[k]] = [this.sel[k], this.sel[k - 1]]; sfx('cursor'); }
    if (v === 'datos') Scenes.push(new EcoDataScene(e));
    if (v === 'objeto') {
      const bag = Game.save.items, list = HOLDABLE.filter(id => bag[id] > 0 && ITEMS[id]).map(id => ({ label: ITEMS[id].n + '  x' + bag[id], v: 'equipar', id }));
      if (e.item) list.push({ label: 'Quitar ' + ITEMS[e.item].n, v: 'equipar', id: null });
      if (!list.length) { sfx('error'); this.avisar('No tienes objetos que se puedan equipar.'); return; }
      list.push({ label: 'Volver', v: 'nada' });
      this.sub = new Menu(list, { x: 110, y: Math.max(8, Math.min(60, H - 14 - list.length * 13)), w: 170, rowH: 13 }); this.sub.eco = e;
    }
    if (v === 'equipar') {
      if (e.item) Game.addItem(e.item, 1);
      e.item = it.id || null;
      if (it.id) { Game.save.items[it.id]--; sfx('coin'); } else sfx('back');
    }
  }
  draw(c) {
    drawBgPattern(c);
    Font.draw(c, this.o.titulo, 10, 10, COL.hi, COL.shadow, 2);
    if (this.o.sub) Font.draw(c, this.o.sub, 10, 26, COL.dim);
    // lista de todos tus ecos
    const L = this.todos.length;
    for (let k = 0; k < 8; k++) {
      const idx = this.top + k; if (idx >= this.n) break;
      const y = 38 + k * 24, sel = idx === this.i;
      if (idx >= L) {   // botones
        const ok = idx === L;
        drawBox(c, 8, y, 232, 22, sel ? 'gold' : ok ? 'blue' : 'dark');
        Font.center(c, ok ? this.o.ok : 'VOLVER', 124, y + 7, sel ? COL.hi : ok ? '#ffffff' : COL.text, COL.shadow);
        continue;
      }
      const e = this.todos[idx], pos = this.sel.indexOf(e), b = this.bloq(e);
      drawBox(c, 8, y, 232, 22, sel ? 'gold' : 'dark');
      FondosTipo.tinte(c, ecoEls(e), 10, y + 2, 228, 18);
      drawFondoTipo(c, e, 10, y + 2, 28, 18);
      drawEcoFit(c, e, 11, y + 3, 26, 16, { alpha: b ? 0.4 : 1 });
      Font.draw(c, Font.fit(ecoName(e), 92), 42, y + 7, b ? COL.dim : sel ? COL.hi : COL.text, COL.shadow);
      Font.draw(c, 'Nv' + e.level, 138, y + 7, COL.dim);
      if (e.item) c.drawImage(Icons.item(e.item), 170, y + 3);
      if (pos >= 0) { drawBox(c, 214, y + 3, 22, 16, 'gold'); Font.center(c, String(pos + 1), 225, y + 7, COL.hi, COL.shadow); }
      else if (b) Font.right(c, 'no', 234, y + 7, COL.bad);
    }
    if (this.top > 0) Font.draw(c, '▲', 226, 30, COL.dim);
    if (this.top + 8 < this.n) Font.draw(c, '▼', 226, 232, COL.dim);
    // equipo elegido
    drawBox(c, 246, 34, 228, 196);
    Font.draw(c, 'AL COMBATE (' + this.sel.length + '/' + this.o.max + ')', 256, 42, COL.hi, COL.shadow);
    for (let k = 0; k < this.o.max; k++) {
      const y = 56 + k * 28, e = this.sel[k];
      if (!e) { drawBox(c, 252, y, 216, 26, 'clear'); Font.center(c, '(vacío)', 360, y + 9, COL.dim); continue; }
      drawBox(c, 252, y, 216, 26, 'dark');
      drawFondoTipo(c, e, 254, y + 2, 30, 22); drawEcoFit(c, e, 255, y + 3, 28, 20);
      Font.draw(c, (k + 1) + '. ' + Font.fit(ecoName(e), 96), 288, y + 4, COL.text, COL.shadow);
      drawElIcons(c, ecoEls(e), 288, y + 14);
      Font.right(c, this.item(e) ? Font.fit(this.item(e), 92) : 'sin objeto', 464, y + 14, this.item(e) ? '#ffd166' : COL.dim);
    }
    Font.wrap(this.o.pie || 'A: elegir · B: volver. Los objetos se equipan y vuelven a la mochila al quitarlos.', 460).forEach((l, i) => Font.draw(c, l, 10, 238 + i * 10, COL.dim));
    if (this.aviso) { const w = Font.width(this.aviso.s) + 20; drawBox(c, W / 2 - w / 2, 120, w, 22, 'gold'); Font.center(c, this.aviso.s, W / 2, 127, this.aviso.col, COL.shadow); }
    if (this.sub) this.sub.draw(c);
  }
}
// datos de un eco para enviarlos al servidor (combate online): lo justo para dibujarlo y calcular el combate
function ecoOnline(e, lv = 50) {
  return { species: e.species, nick: e.nick || ecoName(e), el: e.el, parts: e.parts, base: e.base, stage: e.stage, level: lv, moves: (e.moves || []).slice(0, MAX_MOVES), trait: e.trait, colors: e.colors || null, item: e.item || null, uid: e.uid };
}
