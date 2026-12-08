'use strict';
// =====================================================================
//  DATOS (boton del combate): estadisticas de tus ecos en este momento, sus ataques con todo lo que hacen,
//  su habilidad (rasgo) y lo que se sabe del eco rival (tipos, rasgo y ataques que ya le has visto usar).
// =====================================================================
// objetos que un eco puede llevar equipados (los usa solo en combate, una vez)
const HELD_INFO = { pocion: 'Se cura al bajar a 1/2 PS', superpocion: 'Se cura al bajar a 1/2 PS', maxipocion: 'Se cura al bajar a 1/2 PS', remedio: 'Cura su estado al sufrirlo', tonico: 'Si un poder llega a 0 PP' };
const HOLDABLE = Object.keys(HELD_INFO);
const STAT_N = { atk: 'Ataque', def: 'Defensa', spa: 'At. Esp.', sdf: 'Def. Esp.', spd: 'Velocidad' };
function moveEffectText(m) {
  const fx = m.fx || {}, out = [], pct = v => Math.round(v * 100) + '%';
  const ST = { atk: 'ataque', def: 'defensa', spa: 'at. esp.', sdf: 'def. esp.', spd: 'velocidad' };
  const stx = o => Object.entries(o).map(([k, v]) => (v < 0 ? 'baja ' : 'sube ') + ST[k] + (Math.abs(v) > 1 ? ' ' + Math.abs(v) + ' niveles' : '')).join(', ');
  if (fx.prio) out.push('Ataca primero');
  if (fx.crit) out.push('Crítico fácil');
  if (fx.hits) out.push('Golpea ' + fx.hits[0] + (fx.hits[1] !== fx.hits[0] ? '-' + fx.hits[1] : '') + ' veces');
  for (const [k, n] of [['QUE', 'quemar'], ['PAR', 'paralizar'], ['ENV', 'envenenar'], ['SUE', 'dormir']]) if (fx[k]) out.push(fx[k] >= 1 ? n.charAt(0).toUpperCase() + n.slice(1) : pct(fx[k]) + ' de ' + n);
  if (fx.foe) out.push('Rival: ' + stx(fx.foe) + (fx.fc && fx.fc < 1 ? ' (' + pct(fx.fc) + ')' : ''));
  if (fx.self) out.push('Tú: ' + stx(fx.self));
  if (fx.heal) out.push('Cura ' + pct(fx.heal) + ' de PS');
  if (fx.cure) out.push('Cura estados');
  if (fx.drain) out.push('Absorbe ' + pct(fx.drain) + ' del daño');
  if (fx.recoil) out.push('Retroceso ' + pct(fx.recoil));
  return out.join('. ');
}
class BattleDataScene {
  constructor(bs) {
    this.bs = bs; this.page = bs.eng.sides[bs.me].active; this.sel = 0; this.t = 0;
    this.pages = bs.eng.sides[bs.me].mons.map((m, i) => ({ m, mine: true, i })).concat([{ m: bs.eng.act(bs.foe), mine: false }]);
  }
  update(dt) {
    this.t += dt;
    if (Input.btn('b') || Input.btn('menu')) { sfx('back'); Scenes.pop(); return; }
    const n = this.pages.length;
    if (Input.rep('right')) { this.page = (this.page + 1) % n; this.sel = 0; sfx('cursor'); }
    if (Input.rep('left')) { this.page = (this.page + n - 1) % n; this.sel = 0; sfx('cursor'); }
    const mv = this.moves();
    if (Input.rep('down') && mv.length) { this.sel = (this.sel + 1) % mv.length; sfx('cursor'); }
    if (Input.rep('up') && mv.length) { this.sel = (this.sel + mv.length - 1) % mv.length; sfx('cursor'); }
    if (Input.mouse.click) {
      if (Input.hit(W - 60, 6, 54, 24)) { sfx('back'); Scenes.pop(); return; }
      if (Input.hit(6, 6, 40, 24)) { this.page = (this.page + n - 1) % n; this.sel = 0; }
      for (let i = 0; i < mv.length; i++) if (Input.hit(166, 116 + i * 15, W - 178, 14)) this.sel = i;
    }
    if (Input.btn('a') && !Input.mouse.click) { sfx('back'); Scenes.pop(); }
  }
  moves() { const P = this.pages[this.page]; return P.mine ? P.m.moves.filter(id => MOVES[id]) : (P.m.seen || []).filter(id => MOVES[id]); }
  draw(c) {
    const P = this.pages[this.page], m = P.m, e = m.ref;
    drawBgPattern(c);
    drawBox(c, 6, 6, W - 12, 24);
    Font.draw(c, '<', 14, 14, COL.hi); Font.draw(c, (P.mine ? 'TU EQUIPO  ' + (P.i + 1) + '/' + (this.pages.length - 1) : 'ECO RIVAL'), 26, 14, COL.hi, COL.shadow);
    Font.draw(c, '>', 120, 14, COL.hi);
    Font.right(c, '< > cambiar · B volver', W - 14, 14, COL.dim);
    // ---- panel izquierdo: eco, tipos, vida y rasgo
    drawBox(c, 6, 34, 152, 230);
    drawEcoFit(c, e, 14, 40, 136, 74, { flip: P.mine });
    Font.draw(c, m.name, 14, 118, COL.hi, COL.shadow);
    Font.right(c, 'Nv ' + m.level, 150, 118, COL.text);
    drawElTags(c, m.els, 14, 131);
    const hp = m.fainted ? 0 : m.hp;
    Font.draw(c, 'PS', 14, 146, COL.dim);
    drawBar(c, 30, 147, 80, 4, hp / m.maxhp, hp / m.maxhp > 0.5 ? '#5ee07a' : hp / m.maxhp > 0.2 ? '#ffd166' : '#ff5a5a');
    Font.right(c, P.mine ? hp + '/' + m.maxhp : Math.round(hp / m.maxhp * 100) + '%', 150, 146, COL.text);
    const stn = m.status ? (STATUS_INFO[m.status] ? STATUS_INFO[m.status].n : m.status) : 'Sin estado';
    Font.draw(c, 'Estado: ' + stn, 14, 158, m.status ? '#ffb347' : COL.dim);
    const tr = TRAITS[m.trait];
    const htx = 'Habilidad: ' + (tr ? tr.n : '-');
    Font.draw(c, Font.width(htx) > 136 ? tr.n : htx, 14, 172, COL.accent, COL.shadow);   // los nombres largos van sin la etiqueta
    if (tr) Font.wrap(tr.d, 136).slice(0, 4).forEach((l, i) => Font.draw(c, l, 14, 184 + i * 10, COL.text));
    if (P.mine && e) Font.draw(c, nextEvoText(e), 14, 228, COL.dim);
    const held = m.item && ITEMS[m.item];
    Font.draw(c, 'Objeto: ' + (held ? held.n : P.mine ? 'ninguno' : '?'), 14, 242, held ? '#ffd166' : COL.dim);
    if (held) Font.draw(c, HELD_INFO[m.item] || '', 14, 252, COL.dim);
    // ---- panel derecho: estadisticas
    drawBox(c, 162, 34, W - 168, 76);
    Font.draw(c, 'ESTADÍSTICAS EN ESTE COMBATE', 172, 42, COL.hi, COL.shadow);
    Object.keys(STAT_N).forEach((k, i) => {
      const col = i % 3, row = Math.floor(i / 3), x = 172 + col * 98, y = 56 + row * 22;
      const st = m.stages[k] || 0;
      Font.draw(c, STAT_N[k], x, y, COL.dim);
      if (P.mine) { const v = Math.floor(m.stats[k] * STAGE_M(st) * (k === 'spd' && m.status === 'PAR' ? 0.5 : 1)); Font.draw(c, String(v), x, y + 10, COL.text, COL.shadow); }
      else Font.draw(c, '???', x, y + 10, COL.dim);
      if (st) Font.draw(c, (st > 0 ? '+' : '') + st, x + 40, y + 10, st > 0 ? COL.good : COL.bad, COL.shadow);
    });
    Font.draw(c, P.mine ? '+/-: cambios' : 'Ocultas', 172 + 196, 78, COL.dim); Font.draw(c, P.mine ? 'en este combate' : 'en el rival', 172 + 196, 88, COL.dim);
    // ---- ataques
    const mv = this.moves();
    drawBox(c, 162, 112, W - 168, 152);
    Font.draw(c, P.mine ? 'ATAQUES' : 'ATAQUES QUE LE HAS VISTO', 172, 104 + 14, COL.hi, COL.shadow);
    if (!mv.length) Font.draw(c, P.mine ? 'Sin ataques.' : 'Todavía no ha atacado.', 172, 134, COL.dim);
    mv.forEach((id, i) => {
      const M = MOVES[id], y = 132 + i * 15, sel = i === this.sel;
      if (sel) { c.fillStyle = 'rgba(255,209,102,0.15)'; c.fillRect(168, y - 3, W - 180, 14); }
      c.drawImage(Icons.el(M.el), 172, y);
      Font.draw(c, M.n, 184, y, sel ? COL.hi : COL.text, COL.shadow);
      Font.draw(c, CAT_INFO[moveCat(M)].n, 306, y, CAT_INFO[moveCat(M)].c);
      Font.right(c, M.p ? String(M.p) : '-', 372, y, COL.text);
      Font.right(c, M.acc + '%', 406, y, COL.dim);
      const left = P.mine ? (M.pp ? (m.pp[id] != null ? m.pp[id] : maxPP(e, id)) : '-') : '?', mx = M.pp ? maxPP(e, id) : '-';
      Font.right(c, P.mine ? left + '/' + mx : '', W - 14, y, '#8fd3ff');
    });
    Font.draw(c, 'Tipo · Categoría · Pot. · Prec. · PP', 172, 196, COL.dim);
    const M = MOVES[mv[this.sel]];
    if (M) {
      Font.draw(c, M.n + '  ·  ' + EL_INFO[M.el].n + '  ·  ' + '★'.repeat(M.t || 0), 172, 210, COL.hi, COL.shadow);
      const fxT = moveEffectText(M);
      Font.wrap(M.d + (fxT ? '  [' + fxT + ']' : ''), W - 190).slice(0, 4).forEach((l, i) => Font.draw(c, l, 172, 222 + i * 10, COL.text));
    }
  }
}
