'use strict';
// =====================================================================
//  SUBIR DE NIVEL
//  - Panel con las estadisticas: valor anterior -> nuevo y cuanto sube cada una (PS, Ataque, Defensa,
//    At. Esp., Def. Esp. y Velocidad).
//  - Si el eco va a aprender un ataque y ya conoce 4, eliges cual olvidar (o no aprenderlo).
//  Funciona en combate y fuera de el (Fruta Eco).
// =====================================================================
const LV_STATS = [['hp', 'PS'], ['atk', 'Ataque'], ['def', 'Defensa'], ['spa', 'At. Esp.'], ['sdf', 'Def. Esp.'], ['spd', 'Velocidad']];
class LevelUpStatsScene {
  constructor(name, level, old, nw) { this.name = name; this.level = level; this.old = old; this.nw = nw; this.t = 0; this.transparent = true; }
  update(dt) { this.t += dt; if (this.t > 0.35 && (Input.btn('a') || Input.btn('b') || Input.mouse.click)) { sfx('ok'); Scenes.pop(); } }
  draw(c) {
    const x = 262, y = 26, w = 210, h = 112, k = Math.min(1, this.t / 0.18);
    c.save(); c.globalAlpha = k;
    drawBox(c, x, y, w, h, 'gold');
    Font.draw(c, this.name, x + 10, y + 8, COL.hi, COL.shadow);
    Font.right(c, '¡Nivel ' + this.level + '!', x + w - 10, y + 8, '#ffd166', COL.shadow);
    LV_STATS.forEach(([s, n], i) => {
      const yy = y + 26 + i * 13, a = this.old[s], b = this.nw[s], d = b - a;
      Font.draw(c, n, x + 12, yy, COL.dim);
      Font.right(c, String(a), x + 112, yy, COL.text);
      Font.draw(c, '>', x + 120, yy, COL.dim);
      Font.right(c, String(b), x + 156, yy, d > 0 ? COL.hi : COL.text, COL.shadow);
      if (d > 0) { const t2 = Math.min(1, Math.max(0, (this.t - 0.1 - i * 0.05) / 0.15)); c.globalAlpha = k * t2; Font.right(c, '+' + d, x + w - 12, yy, COL.good, COL.shadow); c.globalAlpha = k; }
    });
    c.restore();
  }
}
// elegir que ataque olvidar para aprender uno nuevo. Devuelve el indice olvidado o -1 si no lo aprende
class LearnMoveScene {
  constructor(e, newId) {
    this.e = e; this.id = newId; this.transparent = true; this.busy = false;
    const items = e.moves.slice(0, MAX_MOVES).map((id, i) => ({ id, i, label: MOVES[id] ? MOVES[id].n : id }));
    items.push({ id: newId, i: -1, label: 'No aprender ' + Font.fit(MOVES[newId].n, 112), color: COL.bad });
    this.menu = new Menu(items, { x: 10, y: 92, w: 196, rowH: 16, pad: 9, title: 'Olvidar...' });
  }
  async update() {
    if (this.busy) return;
    const r = this.menu.update(); if (!r) return;
    const M = MOVES[this.id], nm = ecoName(this.e);
    this.busy = true;
    if (r.type === 'cancel' || r.item.i === -1) {
      const a = await G.ask('', '¿Seguro que ' + nm + ' no aprende ' + M.n + '? Podrás ponérselo después en la FORJA.', ['No lo aprende', 'Volver']);
      this.busy = false; if (a === 0) Scenes.pop(-1); return;
    }
    const a = await G.ask('', '¿' + nm + ' olvida ' + MOVES[r.item.id].n + ' para aprender ' + M.n + '?', ['Sí', 'No']);
    this.busy = false; if (a === 0) Scenes.pop(r.item.i);
  }
  drawMove(c, id, x, y, w, title, hl) {
    const m = MOVES[id]; drawBox(c, x, y, w, 64, hl ? 'gold' : 'blue');
    Font.draw(c, title, x + 9, y + 7, hl ? '#ffd166' : COL.dim);
    c.drawImage(Icons.el(m.el), x + 9, y + 19); Font.draw(c, m.n, x + 21, y + 19, COL.hi, COL.shadow);
    const ci = CAT_INFO[moveCat(m)]; Font.right(c, ci.n, x + w - 9, y + 19, ci.c);
    Font.draw(c, (m.p ? 'Pot ' + m.p + '   ' : '') + 'Prec ' + m.acc + '   PP ' + (m.pp ? maxPP(this.e, id) : '--') + (m.t ? '   ' + '★'.repeat(m.t) : ''), x + 9, y + 31, COL.text);
    Font.wrap(m.d, w - 18).slice(0, 2).forEach((l, i) => Font.draw(c, l, x + 9, y + 43 + i * 10, COL.dim));
  }
  draw(c) {
    c.fillStyle = '#00000088'; c.fillRect(0, 0, W, H);
    drawBox(c, 6, 6, W - 12, 34, 'gold');
    Font.draw(c, ecoName(this.e) + ' quiere aprender ' + MOVES[this.id].n + '.', 16, 13, COL.hi, COL.shadow);
    Font.draw(c, 'Pero ya conoce ' + MAX_MOVES + ' ataques. ¿Cuál olvida?', 16, 25, COL.text);
    drawEcoFit(c, this.e, 14, 42, 92, 46);
    this.menu.draw(c);
    this.drawMove(c, this.id, 214, 46, 260, 'ATAQUE NUEVO', true);
    const it = this.menu.item; if (it && it.i >= 0) this.drawMove(c, it.id, 214, 116, 260, 'OLVIDAR', false);
  }
}
// cambia un ataque del eco (y del eco en combate, si lo hay)
function cambiarAtaque(e, idx, nuevo, mon) {
  const viejo = e.moves[idx]; e.moves[idx] = nuevo;
  if (e.pp) { delete e.pp[viejo]; e.pp[nuevo] = maxPP(e, nuevo); }
  if (mon) { const j = mon.moves.indexOf(viejo); if (j >= 0) mon.moves[j] = nuevo; else mon.moves.push(nuevo); delete mon.pp[viejo]; mon.pp[nuevo] = maxPP(e, nuevo); }
  return viejo;
}
// ---------------------------------------------------------------- en combate
(function () {
  const P = BattleScene.prototype;
  P.giveXP = function (foeMon) {
    if (!this.o.exp) return [];
    const ev = [];
    const sp0 = foeMon.ref;
    const base = 48 + 32 * (sp0.stage - 1);
    const gain = Math.floor(base * foeMon.level / 5 * (this.kind === 'wild' ? 1 : 2) * (typeof difXp === 'function' && !this.o.noXpDif ? difXp() : 1));
    const side = this.eng.sides[this.me];
    side.mons.forEach((m, i) => {
      if (m.fainted) return;
      const e = m.ref; if (e.level >= MAX_LEVEL) return;
      const Lf = foeMon.level, Lp = e.level, scale = clamp(Math.pow((2 * Lf + 10) / (Lf + Lp + 10), 2.5), 0.4, 3);
      const amt = Math.max(1, Math.floor((this.participants.has(i) ? gain : gain / 2) * scale));
      e.xp += amt;
      ev.push({ t: 'text', s: m.name + ' ganó ' + amt + ' puntos de experiencia.' });
      ev.push({ t: 'xp', idx: i });
      while (e.level < MAX_LEVEL && e.xp >= xpTotal(e.level + 1)) {
        e.level++;
        const old = calcStats(e, e.level - 1), nw = calcStats(e);
        this.eng.refreshMon(m);
        m.hp = Math.min(m.maxhp, m.hp + (nw.hp - old.hp));
        ev.push({ t: 'lvl', idx: i, hp: m.hp, max: m.maxhp });
        ev.push({ t: 'text', s: '¡' + m.name + ' subió al nivel ' + e.level + '!' });
        ev.push({ t: 'lvlstats', idx: i, name: m.name, level: e.level, old, nw });
        for (const id of movesLearnedAt(e.species, e.level)) {
          if (e.moves.includes(id)) continue;
          const usable = MOVES[id].t !== 3 || e.stage >= 2;
          if (!usable) { ev.push({ t: 'text', s: m.name + ' puede aprender ' + MOVES[id].n + ' cuando evolucione. Lo tendrás en la FORJA.' }); continue; }
          if (e.moves.length < MAX_MOVES) { e.moves.push(id); m.moves.push(id); m.pp[id] = maxPP(e, id); ev.push({ t: 'text', s: '¡' + m.name + ' ha aprendido ' + MOVES[id].n + '!' }); }
          else ev.push({ t: 'learn', idx: i, move: id });
        }
        const sp = e.species && SPECIES[e.species];
        if (sp && sp.forms === 2 && e.stage === 2 && stageForLevel(e.level, e.species) === 3) {
          e.stage = 3; this.eng.refreshMon(m);
          ev.push({ t: 'text', s: '¡' + m.name + ' ha despertado todo su poder! Sus estadísticas aumentan.' });
        } else if (!(sp && sp.legend) && stageForLevel(e.level, e.species) > e.stage && !this.pendingEvos.includes(e)) this.pendingEvos.push(e);
      }
    });
    return ev;
  };
  const ne = P.nextEvent;
  P.nextEvent = function () {
    const e = this.queue[0];
    if (e && (e.t === 'lvlstats' || e.t === 'learn')) {
      this.queue.shift(); this.cur = e; this.t = 0; this.dur = 999;
      const m = this.eng.sides[this.me].mons[e.idx];
      if (e.t === 'lvlstats') Scenes.run(new LevelUpStatsScene(e.name, e.level, e.old, e.nw)).then(() => { this.cur = null; });
      else Scenes.run(new LearnMoveScene(m.ref, e.move)).then(r => {
        const M = MOVES[e.move];
        if (r != null && r >= 0) { const viejo = cambiarAtaque(m.ref, r, e.move, m); this.queue.unshift({ t: 'text', s: '1, 2 y... ¡puf! ' + m.name + ' olvidó ' + MOVES[viejo].n + ' y aprendió ' + M.n + '.' }); sfx('levelup'); }
        else this.queue.unshift({ t: 'text', s: m.name + ' no aprendió ' + M.n + '.' });
        this.cur = null;
      });
      return;
    }
    return ne.call(this);
  };
})();
// ---------------------------------------------------------------- fuera de combate (Fruta Eco)
async function subirNivelFuera(e) {
  const old = calcStats(e, e.level - 1), nw = calcStats(e);
  await Scenes.run(new LevelUpStatsScene(ecoName(e), e.level, old, nw));
  for (const id of movesLearnedAt(e.species, e.level) || []) {
    if (!MOVES[id] || e.moves.includes(id)) continue;
    if (MOVES[id].t === 3 && e.stage < 2) { await G.say('', [ecoName(e) + ' podrá aprender ' + MOVES[id].n + ' cuando evolucione.']); continue; }
    if (e.moves.length < MAX_MOVES) { e.moves.push(id); sfx('levelup'); await G.say('', ['¡' + ecoName(e) + ' ha aprendido ' + MOVES[id].n + '!']); continue; }
    const r = await Scenes.run(new LearnMoveScene(e, id));
    if (r != null && r >= 0) { const viejo = cambiarAtaque(e, r, id, null); sfx('levelup'); await G.say('', ['1, 2 y... ¡puf! ' + ecoName(e) + ' olvidó ' + MOVES[viejo].n + ' y aprendió ' + MOVES[id].n + '.']); }
    else await G.say('', [ecoName(e) + ' no aprendió ' + MOVES[id].n + '.']);
  }
}
