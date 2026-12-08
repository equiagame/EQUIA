'use strict';
// =====================================================================
//  Combate: motor determinista (sirve para online) + escena con animaciones
// =====================================================================
const STAGE_M = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);

// ---------------------------------------------------------------- probabilidad de captura
//  especie (rate) x esfera x vida (por tramos de la barra) x fuerza del eco x diferencia de nivel x estado x dificultad
//  - vida: verde (>50%) cuesta mucho, amarilla bastante menos, roja aun menos
//  - fuerza: segun la suma de estadisticas base de su forma actual (evolucionados y pseudolegendarios cuestan mas)
//  - nivel: si el salvaje te supera, cuesta mas de forma progresiva (1 nivel apenas se nota, 10 si)
function catchHpF(f) {
  if (f > 0.5) return 0.10 + 0.20 * (1 - f) / 0.5;      // verde:    0.10 .. 0.30
  if (f > 0.2) return 0.55 + 0.30 * (0.5 - f) / 0.3;    // amarilla: 0.55 .. 0.85
  return 1.15 + 0.35 * (0.2 - f) / 0.2;                  // roja:     1.15 .. 1.50
}
function catchPowF(e) {
  const sp = SPECIES[e.species];
  if (sp && sp.legend) return 0.7;
  const b = ecoBase(e), bst = b.hp + b.atk + b.def + b.spa + b.sdf + b.spd;
  return clamp(Math.pow(300 / bst, 1.4), 0.35, 1.25);
}
function catchLvF(foeLv, myLv) { const d = foeLv - (myLv || foeLv); return d > 0 ? 1 / (1 + 0.02 * Math.pow(d, 1.6)) : 1; }
function catchChance(foe, mine, it) {
  const sp = SPECIES[foe.ref.species];
  const dif = typeof difIdx === 'function' && typeof DIFICULTAD !== 'undefined' ? (DIFICULTAD[difIdx()].catch || 1) : 1;
  const ch = (sp ? sp.rate : 0.3) * it.catch * catchHpF(foe.hp / foe.maxhp) * catchPowF(foe.ref)
    * catchLvF(foe.level, mine && mine.level) * (foe.status ? 1.5 : 1) * dif + 0.01;
  return clamp(ch, 0.01, 0.97);
}

class BattleEngine {
  // sides: [{name, team:[eco], suffix:'', trainer:bool}], seed, levelOverride
  constructor(opts) {
    this.rng = RNG(opts.seed || 12345);
    this.kind = opts.kind || 'wild';
    this.lv = opts.levelOverride || 0;
    this.conObjetos = !!opts.held;   // torre y online: los objetos que eligio cada jugador antes del combate
    this.sides = opts.sides.map((s, si) => ({
      name: s.name, suffix: s.suffix || '', trainer: !!s.trainer, lv: s.level || 0,
      mons: s.team.map(e => this.makeMon(e, si, s.level || 0)), active: 0,
    }));
    this.over = false; this.winner = null; this.need = [false, false]; this.turn = 0;
    this.field = opts.field || null;   // 'arena' = tormenta de arena (combates en las dunas)
  }
  // ------------------------------------------------ habilidades al entrar en combate
  entry(s) {
    const ev = [], m = this.act(s), foe = this.act(1 - s);
    if (!m || m.fainted) return ev;
    m.entries = (m.entries || 0) + 1; m.ab.crin = 0;
    const T = m.trait, say = t => ev.push({ t: 'text', s: t });
    const HI = m.item && ITEMS[m.item];   // cintas y plumas: +1 a una estadistica al salir por primera vez
    if (HI && HI.stat && m.entries === 1) { say('¡' + this.label(m) + ' se ajusta su ' + HI.n + '!'); this.stat(m, { [HI.stat]: 1 }, ev); }
    if (T === 'filtro_polvo' && this.field === 'arena') { say('¡El Filtro de polvo de ' + this.label(m) + ' aguanta la tormenta de arena!'); this.stat(m, { sdf: 1 }, ev); }
    if (T === 'ocho_huellas' && m.entries === 1 && m.hp === m.maxhp) { say('¡' + this.label(m) + ' deja Ocho huellas en el suelo!'); this.stat(m, { spd: 1 }, ev); }
    if (T === 'ala_alba' && m.status === 'PAR') { m.status = null; ev.push({ t: 'status', side: s, st: null }); say('El Ala del alba de ' + this.label(m) + ' le libra de la parálisis.'); }
    if (T === 'pulso_cueva' && foe && !foe.fainted) {
      const best = foe.moves.filter(id => MOVES[id]).sort((a, b) => MOVES[b].p - MOVES[a].p)[0];
      if (best) say(this.label(m) + ' siente el Pulso de cueva: ' + this.label(foe) + ' guarda ' + MOVES[best].n + '.');
    }
    return ev;
  }
  // las estadisticas salen tal cual de calcStats (estadisticas oficiales); sideLv = nivel fijo de ese lado (torre)
  makeMon(e, side, sideLv) {
    const lv = sideLv || this.lv || e.level;
    const st = calcStats(e, lv);
    const els = ecoEls(e);
    const m = { ref: e, side, name: ecoName(e), el: els[0], els, level: lv, stage: e.stage, parts: e.parts, trait: e.trait,
      stats: { atk: st.atk, def: st.def, spa: st.spa, sdf: st.sdf, spd: st.spd }, sideLv,
      maxhp: st.hp, moves: e.moves.slice(), status: e.status || null, sleep: 0,
      stages: { atk: 0, def: 0, spa: 0, sdf: 0, spd: 0 }, fainted: false, ab: {}, entries: 0 };
    // PP: en historia se guardan entre combates; en torre y online empiezan llenos
    m.pp = {}; m.moves.forEach(id => { m.pp[id] = this.lv ? maxPP(e, id) : ecoPP(e, id); });
    m.item = (!this.lv || this.conObjetos) && e.item && ITEMS[e.item] ? e.item : null;   // objeto que lleva (en torre y online, el que eligio antes del combate)
    m.hp = this.lv ? (e._hpFrac != null ? Math.ceil(m.maxhp * e._hpFrac) : m.maxhp) : clamp(e.hp != null ? e.hp : m.maxhp, 0, m.maxhp);
    if (this.lv) m.status = null;
    if (m.hp <= 0) m.fainted = true;
    if (m.status === 'SUE') m.sleep = 2;
    return m;
  }
  refreshMon(m) { // tras subir de nivel
    const e = m.ref, st = calcStats(e, this.lv || e.level);
    const lost = m.maxhp - m.hp;
    m.level = this.lv || e.level; m.stats = { atk: st.atk, def: st.def, spa: st.spa, sdf: st.sdf, spd: st.spd }; m.maxhp = st.hp;
    m.hp = clamp(m.maxhp - lost, 1, m.maxhp);
  }
  act(s) { return this.sides[s].mons[this.sides[s].active]; }
  label(m) { return m.name + this.sides[m.side].suffix; }
  alive(s) { return this.sides[s].mons.some(m => !m.fainted); }
  spdOf(m) { let v = m.stats.spd * STAGE_M(m.stages.spd); if (m.status === 'PAR') v *= 0.5; if (m.trait === 'veloz') v *= 1.15; return v; }
  firstAlive(s) { return this.sides[s].mons.findIndex(m => !m.fainted); }

  // ------------------------------------------------ resolver turno
  resolve(actions) {
    const ev = [];
    this.turn++;
    const E = (o) => ev.push(o);
    // huir
    for (let s = 0; s < 2; s++) if (actions[s] && actions[s].type === 'run') {
      const me = this.act(s), foe = this.act(1 - s);
      const ok = this.spdOf(me) >= this.spdOf(foe) || this.rng() < 0.5;
      if (ok) { E({ t: 'sfx', s: 'escape' }); E({ t: 'text', s: '¡Escapaste sin problemas!' }); this.over = true; this.winner = -2; return ev; }
      E({ t: 'text', s: '¡No has podido escapar!' });
    }
    // cambios
    for (let s = 0; s < 2; s++) if (actions[s] && actions[s].type === 'switch') this.doSwitch(s, actions[s].to, ev, true);
    // objetos
    for (let s = 0; s < 2; s++) if (actions[s] && actions[s].type === 'item') this.useItem(s, actions[s], ev);
    // captura
    for (let s = 0; s < 2; s++) if (actions[s] && actions[s].type === 'catch') {
      const r = this.tryCatch(s, actions[s].item, ev);
      if (r) return ev;
    }
    // movimientos
    const movers = [];
    for (let s = 0; s < 2; s++) if (actions[s] && actions[s].type === 'move') movers.push({ s, id: actions[s].id });
    movers.forEach(mv => { const m = MOVES[mv.id]; mv.prio = (m.fx && m.fx.prio) || 0; mv.spd = this.spdOf(this.act(mv.s)); mv.tie = this.rng(); });
    movers.sort((a, b) => b.prio - a.prio || b.spd - a.spd || a.tie - b.tie);
    for (const mv of movers) {
      if (this.over) break;
      const me = this.act(mv.s);
      if (me.fainted) continue;
      this.doMove(mv.s, mv.id, ev);
      for (let s2 = 0; s2 < 2; s2++) this.held(this.act(s2), ev);
      if (this.checkEnd(ev)) return ev;
    }
    // fin de turno
    for (let s = 0; s < 2; s++) {
      const m = this.act(s); if (m.fainted) continue;
      if (m.status === 'QUE' || m.status === 'ENV') {
        const d = Math.max(1, Math.floor(m.maxhp / (m.status === 'QUE' ? 12 : 8)));
        m.hp = Math.max(0, m.hp - d);
        E({ t: 'stfx', side: s, st: m.status });
        E({ t: 'hp', side: s, hp: m.hp, max: m.maxhp });
        E({ t: 'text', s: this.label(m) + (m.status === 'QUE' ? ' sufre por las quemaduras.' : ' sufre por el veneno.') });
        if (m.hp <= 0) this.faint(m, ev);
      }
      this.held(m, ev);
      // Rama quieta: si no ha atacado este turno, recupera 1/16
      if (!m.fainted && m.trait === 'rama_quieta' && m.attacked !== this.turn && m.hp < m.maxhp) {
        m.hp = Math.min(m.maxhp, m.hp + Math.max(1, Math.floor(m.maxhp / 16)));
        E({ t: 'heal', side: s }); E({ t: 'hp', side: s, hp: m.hp, max: m.maxhp }); E({ t: 'text', s: this.label(m) + ' descansa en su Rama quieta.' });
      }
      if (!m.fainted && m.trait === 'regenera' && m.hp < m.maxhp) {
        m.hp = Math.min(m.maxhp, m.hp + Math.max(1, Math.floor(m.maxhp / 16)));
        E({ t: 'heal', side: s }); E({ t: 'hp', side: s, hp: m.hp, max: m.maxhp });
      }
    }
    this.checkEnd(ev);
    return ev;
  }
  // objeto equipado: Pociones con menos de la mitad de PS, Remedio con un estado, Tonico sin PP en algun ataque
  held(m, ev) {
    if (!m || m.fainted || !m.item) return;
    const it = ITEMS[m.item], use = () => { ev.push({ t: 'text', s: '¡' + this.label(m) + ' usó el objeto que llevaba: ' + it.n + '!' }); m.item = null; if (m.ref) m.ref.item = null; };
    if (it.heal && m.hp <= m.maxhp / 2) { use(); m.hp = Math.min(m.maxhp, m.hp + it.heal); ev.push({ t: 'heal', side: m.side }); ev.push({ t: 'hp', side: m.side, hp: m.hp, max: m.maxhp }); }
    else if (it.cure && m.status) { use(); m.status = null; m.sleep = 0; ev.push({ t: 'status', side: m.side, st: null }); }
    else if (it.pp && m.moves.some(id => m.pp[id] != null && m.pp[id] <= 0)) { use(); m.moves.forEach(id => { m.pp[id] = Math.min(maxPP(m.ref, id), (m.pp[id] || 0) + it.pp); }); }
  }
  checkEnd(ev) {
    const a0 = this.alive(0), a1 = this.alive(1);
    if (!a0 || !a1) {
      this.over = true;
      this.winner = !a0 && !a1 ? -1 : a0 ? 0 : 1;
      return true;
    }
    for (let s = 0; s < 2; s++) this.need[s] = this.act(s).fainted;
    return false;
  }
  doSwitch(s, to, ev, voluntary) {
    const side = this.sides[s], old = this.act(s);
    if (voluntary && !old.fainted) { ev.push({ t: 'text', s: (side.trainer || s === 0 ? '¡' : '¡') + 'Vuelve, ' + old.name + '!' }); ev.push({ t: 'return', side: s }); }
    // Colonia viva: la primera vez que se retira, recupera 1/8 de sus PS
    if (voluntary && !old.fainted && old.trait === 'colonia_viva' && !old.ab.colonia && old.hp < old.maxhp) {
      old.ab.colonia = 1; old.hp = Math.min(old.maxhp, old.hp + Math.max(1, Math.floor(old.maxhp / 8)));
      ev.push({ t: 'text', s: 'La Colonia viva de ' + old.name + ' le ha curado un poco.' });
    }
    old.stages = { atk: 0, def: 0, spa: 0, sdf: 0, spd: 0 };
    side.active = to;
    const m = this.act(s);
    ev.push({ t: 'text', s: s === 0 || side.suffix === '' ? '¡Adelante, ' + m.name + '!' : side.name + ' envía a ' + m.name + '.' });
    ev.push({ t: 'send', side: s, idx: to, hp: m.hp, max: m.maxhp });
    this.need[s] = false;
    ev.push(...this.entry(s));
  }
  forceSwitch(s, to) { const ev = []; this.doSwitch(s, to, ev, false); return ev; }
  useItem(s, a, ev) {
    const it = ITEMS[a.item], m = this.sides[s].mons[a.target != null ? a.target : this.sides[s].active];
    ev.push({ t: 'text', s: 'Usaste ' + it.n + '.' });
    if (it.heal && !m.fainted) { m.hp = Math.min(m.maxhp, m.hp + it.heal); if (m === this.act(s)) { ev.push({ t: 'heal', side: s }); ev.push({ t: 'hp', side: s, hp: m.hp, max: m.maxhp }); } ev.push({ t: 'text', s: m.name + ' recuperó salud.' }); }
    if (it.cure) { m.status = null; m.sleep = 0; if (m === this.act(s)) ev.push({ t: 'status', side: s, st: null }); ev.push({ t: 'text', s: m.name + ' ya no sufre ningún estado.' }); }
    if (it.pp && !m.fainted) { m.moves.forEach(id => { m.pp[id] = Math.min(maxPP(m.ref, id), (m.pp[id] || 0) + it.pp); }); ev.push({ t: 'text', s: m.name + ' recuperó PP.' }); }
    if (it.revive && m.fainted) { m.fainted = false; m.hp = Math.floor(m.maxhp * it.revive); m.status = null; ev.push({ t: 'text', s: m.name + ' ha vuelto a la lucha.' }); }
  }
  tryCatch(s, itemId, ev) {   // probabilidad: catchChance (abajo, fuera de la clase)
    const foe = this.act(1 - s), sp = SPECIES[foe.ref.species];
    const it = ITEMS[itemId];
    ev.push({ t: 'text', s: '¡Lanzaste una ' + it.n + '!' });
    const ch = catchChance(foe, this.act(s), it);
    const p = Math.pow(ch, 1 / 3); let shakes = 0;
    while (shakes < 3 && this.rng() < p) shakes++;
    const ok = shakes === 3;
    ev.push({ t: 'catch', shakes, ok, item: itemId });
    if (ok) { ev.push({ t: 'text', s: '¡Has capturado a ' + foe.name + '!' }); this.over = true; this.winner = s; this.caught = foe; return true; }
    ev.push({ t: 'text', s: ['¡Oh, no! Se ha escapado.', '¡Casi lo tenías!', '¡Uf! ¡Por muy poco!'][Math.min(2, shakes)] });
    return false;
  }
  faint(m, ev) {
    m.fainted = true; m.hp = 0;
    ev.push({ t: 'faint', side: m.side, idx: this.sides[m.side].mons.indexOf(m) });
    ev.push({ t: 'text', s: '¡' + this.label(m) + ' se ha debilitado!' });
  }
  applyStatus(target, st, ev) {
    if (target.status || target.fainted) return false;
    if (statusImmune(st, target.els)) return false;
    target.status = st; if (st === 'SUE') target.sleep = 1 + this.rng.int(3);
    ev.push({ t: 'status', side: target.side, st });
    ev.push({ t: 'text', s: '¡' + this.label(target) + ' está ' + STATUS_INFO[st].n.toLowerCase().replace('envenenado', 'envenenado') + '!' });
    return true;
  }
  stat(target, ch, ev) {
    for (const k in ch) {
      const before = target.stages[k];
      target.stages[k] = clamp(before + ch[k], -3, 3);
      const nm = STAT_BY[k].n;
      if (target.stages[k] === before) { ev.push({ t: 'text', s: 'La ' + nm + ' de ' + this.label(target) + ' no puede ' + (ch[k] > 0 ? 'subir' : 'bajar') + ' más.' }); continue; }
      ev.push({ t: 'stat', side: target.side, up: ch[k] > 0 });
      ev.push({ t: 'text', s: STAT_BY[k].art + ' ' + nm + ' de ' + this.label(target) + (Math.abs(ch[k]) > 1 ? ' subió mucho.' : ' subió.').replace('subió', ch[k] > 0 ? 'subió' : 'bajó') });
    }
  }
  calcDamage(me, foe, mv, rng) {
    const r = rng || this.rng;
    const fx = mv.fx || {};
    const critP = (fx.crit ? 1 / 5 : 1 / 16) * (me.trait === 'certero' ? 2 : 1);
    const crit = r() < critP;
    // fisico: Ataque contra Defensa; especial: At. Esp. contra Def. Esp.
    const sp = moveCat(mv) === 'esp', ka = sp ? 'spa' : 'atk', kd = sp ? 'sdf' : 'def';
    let A = me.stats[ka] * STAGE_M(crit ? Math.max(0, me.stages[ka]) : me.stages[ka]);
    let D = foe.stats[kd] * STAGE_M(crit ? Math.min(0, foe.stages[kd]) : foe.stages[kd]);
    let dmg = Math.floor(Math.floor(Math.floor(2 * me.level / 5 + 2) * mv.p * A / Math.max(1, D)) / 50) + 2;
    const eff = typeMultAll(mv.el, foe.els);
    let mult = eff;
    if (me.els.includes(mv.el)) mult *= me.trait === 'elemental' ? 1.45 : 1.25;
    if (crit) mult *= 1.5;
    if (me.trait === 'furia' && me.hp < me.maxhp / 3) mult *= 1.3;
    if (foe.trait === 'piel_dura') mult *= 0.85;
    // habilidades de las 20 familias
    if (me.trait === 'marea_alta' && mv.el === 'AGUA' && me.hp > me.maxhp / 2) mult *= 1.2;
    if (me.trait === 'tres_alientos' && me.lastEl && me.lastEl !== mv.el) mult *= 1.15;
    if (me.trait === 'cuello_bisagra' && !sp && foe.acted === this.turn) mult *= 1.2;
    if (foe.trait === 'margen_blando' && mv.el === 'TIERRA') mult *= 0.75;
    if (foe.trait === 'coraza_antigua' && !(foe.ab && foe.ab.coraza) && foe.hp === foe.maxhp) mult *= 0.7;
    if (me.status === 'QUE' && !sp) mult *= 0.75; // las quemaduras debilitan los golpes fisicos
    const hi = me.item && ITEMS[me.item]; if (hi && hi.boost === mv.el) mult *= 1.2;   // colgantes: +20% a su tipo
    mult *= 0.85 + r() * 0.15;
    return { dmg: Math.max(1, Math.floor(dmg * mult)), eff, crit };
  }
  doMove(s, id, ev) {
    const me = this.act(s), foe = this.act(1 - s);
    let mv = MOVES[id];
    // estados que impiden actuar
    if (me.status === 'SUE') {
      if (me.sleep > 0) { me.sleep--; ev.push({ t: 'stfx', side: s, st: 'SUE' }); ev.push({ t: 'text', s: this.label(me) + ' está profundamente dormido.' }); return; }
      me.status = null; ev.push({ t: 'status', side: s, st: null }); ev.push({ t: 'text', s: '¡' + this.label(me) + ' se ha despertado!' });
    }
    if (me.status === 'PAR' && this.rng() < 0.25) { ev.push({ t: 'stfx', side: s, st: 'PAR' }); ev.push({ t: 'text', s: '¡' + this.label(me) + ' está paralizado! No se puede mover.' }); return; }
    if (!mv || (mv.pp && !(me.pp[mv.id] > 0))) { mv = MOVES.golpe; }
    if (mv.pp) me.pp[mv.id]--;
    me.acted = this.turn;
    ev.push({ t: 'text', s: '¡' + this.label(me) + ' usó ' + mv.n + '!' });
    // Enigma: el rival repite el mismo ataque dos turnos seguidos
    if (foe.trait === 'enigma' && !foe.ab.enigma && !foe.fainted && me.lastMove === mv.id && me.lastTurn === this.turn - 1) {
      foe.ab.enigma = 1; ev.push({ t: 'text', s: '¡El Enigma de ' + this.label(foe) + ' confunde a ' + this.label(me) + '!' }); this.stat(me, { spa: -1 }, ev);
    }
    me.lastMove = mv.id; me.lastTurn = this.turn;
    const fx = mv.fx || {};
    const selfOnly = mv.p === 0 && !fx.foe && !fx.QUE && !fx.PAR && !fx.ENV && !fx.SUE;
    if (!selfOnly && foe.fainted) { ev.push({ t: 'text', s: 'Pero no había objetivo...' }); return; }
    ev.push({ t: 'use', side: s, move: mv.id, el: mv.el, self: selfOnly, phys: mv.p > 0 });
    const sure = (me.trait === 'hocico_sonda' && mv.el === 'TIERRA') || (!selfOnly && typeof rasgoSeguro === 'function' && rasgoSeguro(me, mv));   // Hocico sonda: Tierra nunca falla · habilidades de Luz y Acero
    if (!selfOnly && this.rng() * 100 >= mv.acc && !sure) { ev.push({ t: 'text', s: '¡Pero falló!' }); return; }
    if (mv.p > 0) me.attacked = this.turn;
    // Paso moteado: el primer ataque de Luz que recibe le cura en vez de danarle
    if (mv.p > 0 && mv.el === 'LUZ' && foe.trait === 'paso_moteado' && !foe.ab.moteado) {
      foe.ab.moteado = 1; me.lastEl = mv.el;
      foe.hp = Math.min(foe.maxhp, foe.hp + Math.floor(foe.maxhp / 4));
      ev.push({ t: 'heal', side: 1 - s }); ev.push({ t: 'hp', side: 1 - s, hp: foe.hp, max: foe.maxhp });
      ev.push({ t: 'text', s: '¡' + this.label(foe) + ' absorbe la luz con su Paso moteado y se cura!' });
      return;
    }
    if (mv.p > 0) {
      const hits = fx.hits ? fx.hits[0] + this.rng.int(fx.hits[1] - fx.hits[0] + 1) : 1;
      const fullBefore = foe.hp === foe.maxhp, contact = moveCat(mv) !== 'esp';
      let total = 0, n = 0, eff = 1, anyCrit = false;
      for (let h = 0; h < hits && !foe.fainted; h++) {
        const r = this.calcDamage(me, foe, mv); eff = r.eff; anyCrit = anyCrit || r.crit;
        let d = Math.min(foe.hp, r.dmg);
        if (d >= foe.hp && foe.hp === foe.maxhp && foe.maxhp > 1 && foe.item && ITEMS[foe.item] && ITEMS[foe.item].aguante) {   // Baya Aguante
          d = foe.hp - 1; ev.push({ t: 'text', s: '¡' + this.label(foe) + ' aguantó el golpe gracias a su ' + ITEMS[foe.item].n + '!' }); foe.item = null; if (foe.ref) foe.ref.item = null;
        }
        foe.hp -= d; total += d; n++;
        ev.push({ t: 'hit', side: 1 - s, eff, crit: r.crit, dmg: d });
        ev.push({ t: 'hp', side: 1 - s, hp: foe.hp, max: foe.maxhp });
      }
      if (anyCrit) ev.push({ t: 'text', s: '¡Un golpe crítico!' });
      if (hits > 1) ev.push({ t: 'text', s: '¡Golpeó ' + n + ' veces!' });
      if (eff >= 4) ev.push({ t: 'text', s: '¡Es súper eficaz!' }); else if (eff > 1) ev.push({ t: 'text', s: '¡Es muy eficaz!' }); else if (eff <= 0.25) ev.push({ t: 'text', s: 'Apenas le hace nada...' }); else if (eff < 1) ev.push({ t: 'text', s: 'No es muy eficaz...' });
      if (foe.trait === 'coraza_antigua' && fullBefore && total > 0 && !foe.ab.coraza) { foe.ab.coraza = 1; ev.push({ t: 'text', s: 'La Coraza antigua de ' + this.label(foe) + ' amortiguó el golpe.' }); }
      if (fx.drain && total > 0 && me.hp < me.maxhp) { me.hp = Math.min(me.maxhp, me.hp + Math.max(1, Math.floor(total * fx.drain * (me.trait === 'manto_musgo' ? 1.25 : 1)))); ev.push({ t: 'heal', side: s }); ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxhp }); ev.push({ t: 'text', s: this.label(me) + ' absorbió energía vital.' }); }
      if (fx.recoil && total > 0) { me.hp = Math.max(0, me.hp - Math.max(1, Math.floor(total * fx.recoil))); ev.push({ t: 'hit', side: s, eff: 1, small: true, dmg: 0 }); ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxhp }); ev.push({ t: 'text', s: this.label(me) + ' se hizo daño con el impacto.' }); }
      if (foe.trait === 'espinas' && total > 0 && me.hp > 0) { me.hp = Math.max(0, me.hp - Math.max(1, Math.floor(total / 8))); ev.push({ t: 'hit', side: s, eff: 1, small: true, dmg: 0 }); ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxhp }); ev.push({ t: 'text', s: this.label(me) + ' se pinchó con las espinas.' }); }
      if (foe.hp <= 0) this.faint(foe, ev);
      if (me.hp <= 0 && !me.fainted) this.faint(me, ev);
      // habilidades que reaccionan al golpe
      const say = t => ev.push({ t: 'text', s: t });
      if (total > 0 && contact && !me.fainted && foe.trait === 'cola_prensil' && !foe.ab.cola) { foe.ab.cola = 1; say('¡La Cola prensil de ' + this.label(foe) + ' frena a ' + this.label(me) + '!'); this.stat(me, { spd: -1 }, ev); }
      if (total > 0 && contact && !me.fainted && foe.trait === 'ceratas_frias' && !foe.ab.ceratas) { foe.ab.ceratas = 1; say('¡Las Ceratas frías de ' + this.label(foe) + ' hielan a ' + this.label(me) + '!'); this.stat(me, { atk: -1 }, ev); }
      if (total > 0 && !contact && !foe.fainted && foe.trait === 'mirada_petrea' && !foe.ab.mirada) { foe.ab.mirada = 1; say('¡La Mirada pétrea de ' + this.label(foe) + ' endurece su piel!'); this.stat(foe, { def: 1 }, ev); }
      if (total > 0 && mv.el === 'AGUA' && !foe.fainted && me.trait === 'crin_junco' && !me.ab.crin) { me.ab.crin = 1; say('¡La Crin de junco de ' + this.label(me) + ' enreda a ' + this.label(foe) + '!'); this.stat(foe, { spd: -1 }, ev); }
      if (foe.fainted && contact && !me.fainted && me.trait === 'paso_marcial') { say('¡' + this.label(me) + ' avanza con Paso marcial!'); this.stat(me, { spd: 1 }, ev); }
      me.lastEl = mv.el;
      if (!foe.fainted) {
        for (const st of ['QUE', 'PAR', 'ENV', 'SUE']) if (fx[st] && this.rng() < fx[st]) this.applyStatus(foe, st, ev);
        if (fx.foe && this.rng() < (fx.fc || 1)) this.stat(foe, fx.foe, ev);
      }
      if (fx.self && !me.fainted) this.stat(me, fx.self, ev);
    } else {
      let did = false;
      for (const st of ['QUE', 'PAR', 'ENV', 'SUE']) if (fx[st]) { did = true; if (!this.applyStatus(foe, st, ev)) ev.push({ t: 'text', s: 'No tuvo ningún efecto en ' + this.label(foe) + '.' }); }
      if (fx.foe) { did = true; this.stat(foe, fx.foe, ev); }
      if (fx.self) { did = true; this.stat(me, fx.self, ev); }
      if (fx.heal) { did = true; if (me.hp >= me.maxhp) ev.push({ t: 'text', s: 'Su salud ya está al máximo.' }); else { me.hp = Math.min(me.maxhp, me.hp + Math.floor(me.maxhp * fx.heal)); ev.push({ t: 'heal', side: s }); ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxhp }); ev.push({ t: 'text', s: this.label(me) + ' recuperó salud.' }); } }
      if (fx.cure && me.status) { me.status = null; me.sleep = 0; ev.push({ t: 'status', side: s, st: null }); ev.push({ t: 'text', s: this.label(me) + ' se curó de su estado.' }); }
      if (!did) ev.push({ t: 'text', s: 'No pasó nada...' });
    }
  }

  // ------------------------------------------------ IA
  chooseAI(s, diff = 1, rng = R) {
    const me = this.act(s), foe = this.act(1 - s);
    // cambiar si la situacion es muy mala
    if (diff >= 2 && rng() < 0.35) {
      const bad = foe.els.some(t => typeMultAll(t, me.els) > 1) && !me.els.some(t => typeMultAll(t, foe.els) > 1);
      if (bad) {
        const alt = this.sides[s].mons.findIndex((m, i) => i !== this.sides[s].active && !m.fainted && foe.els.every(t => typeMultAll(t, m.els) < 1));
        if (alt >= 0) return { type: 'switch', to: alt };
      }
    }
    const opts = [];
    const consider = id => {
      const mv = MOVES[id]; if (!mv || (mv.pp && !(me.pp[id] > 0))) return;
      const fx = mv.fx || {}; let sc = 0;
      if (mv.p > 0) {
        const fake = RNG(7); const r = this.calcDamage(me, foe, mv, () => 0.5);
        const hits = fx.hits ? 3 : 1;
        const frac = Math.min(1.2, r.dmg * hits / Math.max(1, foe.hp));
        sc = frac * (mv.acc / 100);
        if (r.dmg * hits >= foe.hp) sc += 0.6 * (mv.acc / 100);
        if (fx.drain && me.hp < me.maxhp * 0.6) sc += 0.1;
        if (fx.recoil && me.hp < me.maxhp * 0.3) sc -= 0.2;
        if (fx.prio && foe.hp < foe.maxhp * 0.25) sc += 0.3;
      } else {
        for (const st of ['QUE', 'PAR', 'ENV', 'SUE']) if (fx[st]) sc = (!foe.status && !statusImmune(st, foe.els)) ? 0.32 * mv.acc / 100 + (st === 'SUE' ? 0.1 : 0) : 0;
        if (fx.self) { const k = Object.keys(fx.self)[0]; sc = me.stages[k] < 2 && me.hp > me.maxhp * 0.55 ? 0.3 : 0.02; }
        if (fx.foe) { const k = Object.keys(fx.foe)[0]; sc = foe.stages[k] > -2 ? 0.22 : 0.02; }
        if (fx.heal) sc = me.hp < me.maxhp * 0.4 ? 0.9 : me.hp < me.maxhp * 0.65 ? 0.3 : 0;
      }
      opts.push({ id, sc: Math.max(0.01, sc) });
    };
    me.moves.slice(0, MAX_MOVES).forEach(consider); if (!opts.length) consider('golpe');
    if (!opts.length) return { type: 'move', id: 'golpe' };
    if (diff === 0) { // salvajes: bastante aleatorio
      const tot = opts.reduce((a, o) => a + o.sc + 0.15, 0); let x = rng() * tot;
      for (const o of opts) { x -= o.sc + 0.15; if (x <= 0) return { type: 'move', id: o.id }; }
    }
    opts.sort((a, b) => b.sc - a.sc);
    if (diff === 1 && opts.length > 1 && rng() < 0.25) return { type: 'move', id: opts[1].id };
    return { type: 'move', id: opts[0].id };
  }
  chooseReplacement(s) {
    const foe = this.act(1 - s);
    let best = -1, bsc = -9;
    this.sides[s].mons.forEach((m, i) => { if (m.fainted) return; const sc = Math.max(...m.els.map(t => typeMultAll(t, foe.els))) - Math.max(...foe.els.map(t => typeMultAll(t, m.els))) + m.hp / m.maxhp; if (sc > bsc) { bsc = sc; best = i; } });
    return best;
  }
}

// =====================================================================
//  Escena de combate
// =====================================================================
class BattleScene {
  // opts: kind, team (refs del jugador), enemy {name, team, pal, boost, diff, intro, defeat}, bg, music,
  //       exp, canCatch, canRun, levelOverride, online {api, matchId, side, seed, names, teams}
  constructor(opts) {
    this.o = opts;
    this.kind = opts.kind || 'wild';
    this.me = opts.online ? opts.online.side : 0;
    this.foe = 1 - this.me;
    const meName = opts.playerName || 'Tú';
    const sides = [];
    if (opts.online) {
      const on = opts.online;
      for (let s = 0; s < 2; s++) sides.push({ name: on.names[s], team: on.teams[s], suffix: s === this.me ? '' : ' rival', trainer: true });
    } else {
      sides.push({ name: meName, team: opts.team, suffix: '' });
      sides.push({ name: opts.enemy.name || '', team: opts.enemy.team, suffix: this.kind === 'wild' ? ' salvaje' : ' rival', trainer: this.kind !== 'wild', level: opts.enemy.level || 0 });
    }
    this.eng = new BattleEngine({ sides, seed: opts.online ? opts.online.seed : (Math.random() * 1e9) | 0, kind: this.kind, levelOverride: opts.levelOverride, held: opts.objetos,
      field: opts.bg === 'desierto' ? 'arena' : null });
    // vista
    this.view = [0, 1].map(s => {
      const side = this.eng.sides[s];
      const first = this.eng.firstAlive(s);
      side.active = Math.max(0, first);
      const m = this.eng.act(s);
      return { idx: side.active, hp: m.hp, max: m.maxhp, status: m.status, shown: false, anim: null, flash: 0, off: 0, alpha: 1, scale: 1, xp: 0 };
    });
    this.queue = []; this.cur = null; this.msg = ''; this.msgChars = 0; this.state = 'intro'; this.t = 0;
    this.menu = null; this.sub = null; this.step = 0; this.result = null; this.pendingEvos = [];
    this.participants = new Set([this.eng.sides[this.me].active]);
    this.dmgNums = []; this.ball = null; this.introT = 0; this.trainerX = 0;
    this.bg = BattleBG.get(opts.bg || 'grass');
    this.timer = 0;
  }
  enter() {
    Particles.clear();
    Music.play(this.o.music || (this.kind === 'wild' ? 'battle' : this.kind === 'boss' ? 'boss' : this.kind === 'final' ? 'final' : 'battle'), { restart: true });
    const foeSide = this.eng.sides[this.foe], fm = this.eng.act(this.foe);
    const intro = [];
    if (this.kind === 'wild') intro.push({ t: 'text', s: '¡Un ' + fm.name + ' salvaje apareció!' }, { t: 'send', side: this.foe, idx: foeSide.active, hp: fm.hp, max: fm.maxhp, wild: true });
    else {
      intro.push({ t: 'text', s: (this.o.enemy && this.o.enemy.intro) || ('¡' + foeSide.name + ' te desafía a un combate!') });
      intro.push({ t: 'trainerOut' });
      intro.push({ t: 'text', s: foeSide.name + ' envía a ' + fm.name + '.' }, { t: 'send', side: this.foe, idx: foeSide.active, hp: fm.hp, max: fm.maxhp });
    }
    const mm = this.eng.act(this.me);
    intro.push({ t: 'text', s: '¡Adelante, ' + mm.name + '!' }, { t: 'send', side: this.me, idx: this.eng.sides[this.me].active, hp: mm.hp, max: mm.maxhp });
    // habilidades al entrar (primero el rival, luego el tuyo)
    intro.push(...this.eng.entry(this.foe), ...this.eng.entry(this.me));
    this.queue = intro;
    this.state = 'events';
  }
  // ------------------------------------------------ flujo
  get myMon() { return this.eng.act(this.me); }
  get foeMon() { return this.eng.act(this.foe); }
  openMain() {
    this.state = 'main'; this.msg = '¿Qué hará ' + this.myMon.name + '?'; this.msgChars = 999;
    const items = [{ label: 'LUCHAR' }, { label: 'EQUIPO' }, { label: 'MOCHILA', disabled: !!this.o.noItems }, { label: this.kind === 'wild' ? 'HUIR' : 'RENDIRSE', disabled: !this.o.canRun && !this.o.canForfeit }, { label: 'DATOS' }];
    this.menu = new Menu(items, { x: 300, y: 196, w: 174, cols: 2, rowH: 16, colW: 80, cancel: false, pad: 9, start: items[this.mainSel] && !items[this.mainSel].disabled ? this.mainSel : 0 });
    this.timer = this.o.online ? 60 : 0;
  }
  openMoves() {
    this.state = 'moves';
    const m = this.myMon;
    // sin PP en ningun poder: forcejea con Golpe automaticamente
    if (!m.moves.some(id => !MOVES[id] || !MOVES[id].pp || m.pp[id] > 0)) {
      // el aviso va como primer mensaje del turno (antes era un aviso con temporizador que cortaba el turno a medias:
      // no se veia el ataque, y si tu eco caia no te pedia cambiarlo)
      this.choose({ type: 'move', id: 'golpe' });
      this.queue.unshift({ t: 'text', s: '¡' + m.name + ' no tiene PP! Usa Golpe.' });
      return;
    }
    const items = m.moves.slice(0, MAX_MOVES).map(id => {
      const mv = MOVES[id];
      const left = mv.pp ? (m.pp[id] || 0) : Infinity, mx = maxPP(m.ref, id), out = left <= 0;
      return { id, label: mv.n, disabled: out, draw: (c, x, y, sel) => {
        const col = out ? COL.dim : sel ? COL.hi : COL.text;
        c.drawImage(Icons.el(mv.el), x, y);
        const ppT = mv.pp ? left + '/' + mx : '--';
        Font.draw(c, Font.fit(mv.n, 136 - Font.width(ppT) - 15), x + 11, y, col, COL.shadow);
        Font.right(c, ppT, x + 136, y, out ? COL.bad : left <= mx / 4 ? '#ffb347' : '#8fd3ff', COL.shadow);
      } };
    });
    this.menu = new Menu(items, { x: 6, y: 205, w: 300, cols: 2, rowH: 13, colW: 146, pad: 8, cancel: true });
  }
  openParty(forced) {
    this.state = forced ? 'forceParty' : 'party';
    const side = this.eng.sides[this.me];
    const items = side.mons.map((m, i) => ({ label: m.name, disabled: m.fainted || i === side.active,
      draw: (c, x, y, sel) => {
        y -= 2;
        c.fillStyle = sel ? '#ffd16630' : '#00000030'; c.fillRect(x, y, 132, 60);
        drawEcoFit(c, m.ref, x + 2, y + 6, 38, 50, { alpha: m.fainted ? 0.4 : 1 });   // entero, sin cortarle la cabeza
        Font.draw(c, m.name, x + 44, y + 5, m.fainted ? COL.dim : sel ? COL.hi : COL.text, COL.shadow);
        drawElIcons(c, m.els, x + 44, y + 17);
        Font.draw(c, 'Nv' + m.level, x + 46 + 9 * m.els.length, y + 17, COL.dim, COL.shadow);
        if (m.status) Font.draw(c, STATUS_INFO[m.status].s, x + 100, y + 17, STATUS_INFO[m.status].c, COL.shadow);
        drawBar(c, x + 44, y + 31, 82, 3, m.hp / m.maxhp, hpColor(m.hp / m.maxhp));
        Font.draw(c, m.hp + '/' + m.maxhp, x + 44, y + 37, COL.dim, COL.shadow);
        if (i === side.active) Font.draw(c, 'EN COMBATE', x + 44, y + 48, COL.accent, COL.shadow);
        if (m.fainted) Font.draw(c, 'K.O.', x + 44, y + 48, COL.bad, COL.shadow);
      } }));
    const start = Math.max(0, items.findIndex(it => !it.disabled));
    const rows = Math.ceil(items.length / 3);
    this.menu = new Menu(items, { x: 20, y: rows > 1 ? 26 : 60, w: 440, cols: 3, rowH: 64, colW: 140, pad: 10, cancel: !forced, start, title: forced ? 'Elige el siguiente eco' : '¿Qué eco quieres sacar?' });
    this.menu.itemRect = function (idx) { return { x: this.x + 18 + (idx % 3) * this.colW, y: this.y + 24 + Math.floor(idx / 3) * 64, w: 132, h: 60 }; };
    this.menu.h = 30 + rows * 64;
  }
  openBag() {
    this.state = 'bag';
    const bag = Game.save.items;
    const list = ITEM_ORDER.filter(id => bag[id] > 0);
    if (!list.length) { this.flashMsg('¡La mochila está vacía!'); return; }
    const items = list.map(id => ({ id, label: ITEMS[id].n, right: 'x' + bag[id], disabled: (id.includes('esfera') && (!this.o.canCatch)) }));
    this.menu = new Menu(items, { x: 250, y: 30, w: 224, rowH: 14, maxRows: 9, title: 'MOCHILA', cancel: true,
      onMove: i => { this.bagDesc = ITEMS[items[i].id].d; } });
    this.bagDesc = ITEMS[items[0].id].d;
  }
  flashMsg(s) { this.msg = s; this.msgChars = 0; this.msgHold = 1.2; }
  choose(action) {
    this.menu = null;
    const ai = () => {
      if (this.o.online) return null;
      const diff = this.o.enemy.diff != null ? this.o.enemy.diff : (this.kind === 'wild' ? 0 : 1);
      return this.eng.chooseAI(this.foe, diff);
    };
    if (this.o.online) { this.sendOnline(action); return; }
    const acts = []; acts[this.me] = action; acts[this.foe] = ai();
    this.runTurn(acts);
  }
  runTurn(acts) {
    this.msgHold = 0;   // un aviso pendiente nunca debe interrumpir el turno
    const ev = this.eng.resolve(acts);
    this.queue.push(...ev);
    this.state = 'events';
    this.step++;
  }
  async sendOnline(action) {
    this.state = 'wait'; this.msg = 'Esperando al rival...'; this.msgChars = 999;
    const on = this.o.online, step = this.step;
    await Online.pvpAct(on.matchId, step, action);
    this.pollOnline(step);
  }
  async pollOnline(step) {
    while (!this.exiting && this.state === 'wait') {
      const r = await Online.pvpPoll(this.o.online.matchId, step);
      if (r && r.forfeit) { this.queue.push({ t: 'text', s: r.winner === this.me ? 'El rival se ha desconectado. ¡Ganas por abandono!' : 'Has perdido la conexión.' }); this.eng.over = true; this.eng.winner = r.winner; this.state = 'events'; return; }
      if (r && r.ready) {
        const acts = r.actions;
        // fase de cambio forzado o turno normal
        if (acts[0].type === 'force' || acts[1].type === 'force') {
          const ev = [];
          for (let s = 0; s < 2; s++) if (acts[s].type === 'force') ev.push(...this.eng.forceSwitch(s, acts[s].to));
          this.queue.push(...ev); this.state = 'events'; this.step++;
        } else this.runTurn(acts);
        return;
      }
      await wait(0.7);
    }
  }
  afterEvents() {
    const e = this.eng;
    if (e.over) return this.finish();
    // cambios forzados
    const needMe = e.need[this.me], needFoe = e.need[this.foe];
    if (this.o.online) {
      if (needMe) { this.openParty(true); return; }
      if (needFoe) { this.state = 'wait'; this.msg = 'El rival elige su eco...'; Online.pvpAct(this.o.online.matchId, this.step, { type: 'none' }).then(() => this.pollOnline(this.step)); return; }
      return this.openMain();
    }
    if (needFoe) {
      const to = e.chooseReplacement(this.foe);
      this.queue.push(...e.forceSwitch(this.foe, to));
      this.participants = new Set([e.sides[this.me].active]);
      if (!needMe) { this.state = 'events'; return; }
    }
    if (needMe) { this.openParty(true); return; }
    this.openMain();
  }
  finish() {
    const e = this.eng;
    if (this.finished) return; this.finished = true;
    const win = e.winner === this.me;
    const res = { win, ran: e.winner === -2, caught: e.caught ? e.caught.ref : null, draw: e.winner === -1 };
    // sincronizar estado con el guardado (solo historia)
    if (!this.o.levelOverride && !this.o.online) e.sides[this.me].mons.forEach(m => { m.ref.hp = m.hp; m.ref.status = m.status; m.ref.pp = Object.assign(m.ref.pp || {}, m.pp); });
    if (e.caught) { e.caught.ref.hp = e.caught.hp; e.caught.ref.status = e.caught.status; e.caught.ref.pp = Object.assign({}, e.caught.pp); }
    res.evos = this.pendingEvos;
    res.mons = e.sides[this.me].mons.map(m => m.hp / m.maxhp);
    const end = [];
    if (this.kind !== 'wild' && !res.ran && !this.o.online) {
      if (win) { if (this.o.enemy.defeat) end.push({ t: 'text', s: this.o.enemy.defeat }); if (this.o.enemy.money) { end.push({ t: 'text', s: '¡Has ganado ' + this.o.enemy.money + ' monedas!' }); res.money = this.o.enemy.money; } }
    }
    if (this.o.online) end.push({ t: 'text', s: win ? '¡VICTORIA! Has ganado el duelo online.' : res.draw ? 'Empate.' : 'Has perdido el duelo...' });
    else if (!win && !res.ran && this.kind !== 'tower' && !res.draw) end.push({ t: 'text', s: '¡No te quedan ecos en pie!' });
    if (win && !res.caught) Music.play('victory');
    this.result = res;
    this.queue.push(...end, { t: 'end' });
    this.state = 'events';
  }
  // ------------------------------------------------ experiencia
  giveXP(foeMon) {
    if (!this.o.exp) return [];
    const ev = [];
    const sp = foeMon.ref;
    const base = 48 + 32 * (sp.stage - 1);
    const gain = Math.floor(base * foeMon.level / 5 * (this.kind === 'wild' ? 1 : 2) * (typeof difXp === 'function' && !this.o.noXpDif ? difXp() : 1));
    const side = this.eng.sides[this.me];
    side.mons.forEach((m, i) => {
      if (m.fainted) return;
      const e = m.ref; if (e.level >= MAX_LEVEL) return;
      // experiencia escalada: un eco por debajo del rival aprende mas deprisa (asi nadie tiene que entrenar horas)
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
        // ataques nuevos de su lista de aprendizaje
        for (const id of movesLearnedAt(e.species, e.level)) {
          if (e.moves.includes(id)) continue;
          const usable = MOVES[id].t !== 3 || e.stage >= 2;
          if (usable && e.moves.length < MAX_MOVES) { e.moves.push(id); m.moves.push(id); m.pp[id] = maxPP(e, id); ev.push({ t: 'text', s: '¡' + m.name + ' ha aprendido ' + MOVES[id].n + '!' }); }
          else ev.push({ t: 'text', s: m.name + ' puede aprender ' + MOVES[id].n + '. Equípalo en la FORJA del menú.' });
        }
        const sp = e.species && SPECIES[e.species];
        if (sp && sp.forms === 2 && e.stage === 2 && stageForLevel(e.level, e.species) === 3) {
          // partidas antiguas: linea de dos formas que se quedo en etapa 2
          e.stage = 3; this.eng.refreshMon(m);
          ev.push({ t: 'text', s: '¡' + m.name + ' ha despertado todo su poder! Sus estadísticas aumentan.' });
        } else if (!(sp && sp.legend) && stageForLevel(e.level, e.species) > e.stage && !this.pendingEvos.includes(e)) this.pendingEvos.push(e);
      }
    });
    return ev;
  }
  // ------------------------------------------------ eventos
  nextEvent() {
    const e = this.queue.shift();
    if (!e) { this.cur = null; this.afterEvents(); return; }
    this.cur = e; this.t = 0; this.dur = 0.3;
    const v = e.side != null ? this.view[e.side] : null;
    // ataques que ya has visto usar a cada eco rival (para la pantalla de DATOS)
    if (e.t === 'use') { const mon = this.eng.act(e.side); if (mon) { mon.seen = mon.seen || []; if (!mon.seen.includes(e.move)) mon.seen.push(e.move); } }
    switch (e.t) {
      case 'text': this.msg = e.s; this.msgChars = 0; this.dur = 999; break;
      case 'sfx': sfx(e.s); this.dur = 0.1; break;
      case 'trainerOut': this.trainerGone = true; this.dur = 0.4; sfx('whoosh'); break;
      case 'send': {
        v.idx = e.idx; v.hp = e.hp; v.max = e.max; v.shown = true; v.anim = 'send'; v.status = this.eng.sides[e.side].mons[e.idx].status;
        const sp0 = EcoGen.sprite(this.eng.sides[e.side].mons[e.idx].ref);
        this.dur = sp0.frames ? Math.max(0.7, 0.25 + sp0.total / 1000) : 0.7; sfx(e.wild ? 'whoosh' : 'flash');
        if (e.side === this.me) this.participants.add(e.idx);
        const p = this.monPos(e.side); Particles.burst(p.x, p.y - 24, 24, ['#ffffff', '#fff3a0', EL_INFO[this.eng.sides[e.side].mons[e.idx].el].c], { speed: 90, life: 0.6 });
        break; }
      case 'return': v.anim = 'return'; this.dur = 0.4; sfx('back'); break;
      case 'use': {
        this.dur = e.self ? 0.7 : 0.75; v.anim = e.self ? 'charge' : 'lunge';
        sfx('fx_' + e.el); this.spawnFX(e); break; }
      case 'hit': {
        v.flash = e.small ? 0.25 : 0.5; this.dur = e.small ? 0.3 : 0.45;
        if (!e.small) { sfx(e.eff > 1 ? 'hitSuper' : e.eff < 1 ? 'hitWeak' : 'hit'); if (e.eff > 1 || e.crit) Shake.start(4, 0.3); }
        else sfx('hitWeak');
        if (e.dmg) { const p = this.monPos(e.side); this.dmgNums.push({ x: p.x + (Math.random() * 20 - 10), y: p.y - 60, s: '-' + e.dmg, t: 0, col: e.eff > 1 ? '#ffd23f' : e.eff < 1 ? '#b8b8c8' : '#ffffff', big: e.eff > 1 || e.crit }); }
        break; }
      case 'hp': v.hpFrom = v.hp; v.hpTo = e.hp; v.max = e.max; this.dur = Math.min(0.9, 0.25 + Math.abs(e.hp - v.hp) / Math.max(1, e.max) * 1.2); break;
      case 'faint': v.anim = 'faint'; this.dur = 0.7; sfx('faint');
        if (e.side === this.foe) {
          const xp = this.giveXP(this.eng.sides[this.foe].mons[e.idx]);
          const ti = this.queue.findIndex(q => q.t === 'text');
          this.queue.splice(ti >= 0 ? ti + 1 : 0, 0, ...xp);
        }
        break;
      case 'status': v.status = e.st; this.dur = e.st ? 0.5 : 0.1; if (e.st) { sfx('status'); const p = this.monPos(e.side); Particles.burst(p.x, p.y - 30, 16, STATUS_INFO[e.st].c, { speed: 50, life: 0.7 }); } break;
      case 'stfx': { this.dur = 0.5; sfx('status'); const p = this.monPos(e.side); Particles.burst(p.x, p.y - 30, 14, STATUS_INFO[e.st].c, { speed: 40, life: 0.6, g: e.st === 'SUE' ? -40 : 0 }); v.flash = 0.2; break; }
      case 'stat': { this.dur = 0.6; sfx(e.up ? 'buff' : 'debuff'); const p = this.monPos(e.side);
        for (let i = 0; i < 14; i++) Particles.add({ x: p.x - 24 + Math.random() * 48, y: p.y - (e.up ? 10 : 70) + Math.random() * 20, vy: e.up ? -70 : 70, life: 0.6, size: 2, col: e.up ? '#ff8c42' : '#4d9de0' });
        break; }
      case 'heal': { this.dur = 0.5; sfx('heal'); const p = this.monPos(e.side);
        for (let i = 0; i < 16; i++) Particles.add({ x: p.x - 24 + Math.random() * 48, y: p.y - Math.random() * 60, vy: -40, life: 0.8, size: 2, col: i % 2 ? '#7cf29a' : '#ffffff' });
        break; }
      case 'catch': this.startCatch(e); break;
      case 'xp': { const m = this.eng.sides[this.me].mons[e.idx]; this.dur = e.idx === this.eng.sides[this.me].active ? 0.6 : 0.05; break; }
      case 'lvl': { if (e.idx === this.eng.sides[this.me].active) { this.view[this.me].hp = e.hp; this.view[this.me].max = e.max; } sfx('levelup'); this.dur = 0.6;
        const p = this.monPos(this.me); Particles.burst(p.x, p.y - 30, 30, ['#ffd166', '#ffffff'], { speed: 80, life: 0.8 }); break; }
      case 'end': this.dur = 0; this.state = 'done'; this.exitBattle(); break;
    }
  }
  monPos(s) { return s === this.me ? { x: 125, y: 198 } : { x: 355, y: 124 }; }
  spawnFX(e) {
    const from = this.monPos(e.side), to = this.monPos(1 - e.side);
    const col = EL_INFO[e.el].c, T = tones(col);
    const cols = [T[1], T[2], T[3], '#ffffff'];
    if (e.self) {
      for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2; Particles.add({ x: from.x + Math.cos(a) * 34, y: from.y - 30 + Math.sin(a) * 34, vx: -Math.cos(a) * 50, vy: -Math.sin(a) * 50, life: 0.6, size: 2, col: cols[i % 4] }); }
      return;
    }
    this.fx = { from, to, t: 0, el: e.el, cols, phys: e.phys };
  }
  startCatch(e) {
    const to = this.monPos(this.foe);
    this.ball = { item: e.item, t: 0, phase: 'throw', shakes: e.shakes, ok: e.ok, x: 60, y: 200, tx: to.x, ty: to.y - 30, shakeN: 0 };
    this.dur = 999; sfx('throw');
  }
  updateCatch(dt) {
    const b = this.ball; b.t += dt;
    if (b.phase === 'throw') {
      const k = Math.min(1, b.t / 0.6);
      b.cx = lerp(b.x, b.tx, k); b.cy = lerp(b.y, b.ty, k) - Math.sin(k * Math.PI) * 70;
      if (k >= 1) { b.phase = 'absorb'; b.t = 0; sfx('flash'); Particles.burst(b.tx, b.ty, 20, ['#ffffff', '#ff6b8b'], { speed: 80 }); }
    } else if (b.phase === 'absorb') {
      this.view[this.foe].scale = Math.max(0, 1 - b.t / 0.35); this.view[this.foe].white = true;
      b.cy = b.ty + Math.min(1, b.t / 0.5) * 26;
      if (b.t > 0.7) { b.phase = 'shake'; b.t = 0; }
    } else if (b.phase === 'shake') {
      if (b.shakeN < b.shakes) {
        b.rot = Math.sin(b.t * 14) * 0.5 * (b.t < 0.45 ? 1 : 0);
        if (b.t > 0.9) { b.t = 0; b.shakeN++; sfx('shake'); }
      } else {
        if (b.ok) { b.phase = 'done'; b.t = 0; sfx('caught'); Music.stop(0.3); Particles.burst(b.tx, b.cy, 30, ['#ffd166', '#ffffff'], { speed: 60, g: 60 }); }
        else { b.phase = 'break'; b.t = 0; sfx('escape'); Particles.burst(b.tx, b.cy, 24, ['#ffffff', '#ff6b8b'], { speed: 100 }); }
      }
    } else if (b.phase === 'break') {
      this.view[this.foe].scale = Math.min(1, b.t / 0.3); if (b.t > 0.3) this.view[this.foe].white = false;
      if (b.t > 0.5) { this.ball = null; this.dur = 0; }
    } else if (b.phase === 'done') {
      if (b.t > 1.2) { this.dur = 0; }
    }
  }
  // ------------------------------------------------ update
  update(dt) {
    this.introT += dt;
    Particles.update(dt);
    this.dmgNums.forEach(d => d.t += dt); this.dmgNums = this.dmgNums.filter(d => d.t < 0.9);
    this.view.forEach(v => { if (v.flash > 0) v.flash -= dt; });
    if (this.fx) { this.fx.t += dt; if (this.fx.t > 0.8) this.fx = null; }
    if (this.msgChars < this.msg.length) this.msgChars += dt * 70;
    if (this.msgHold > 0 && this.state !== 'events') { this.msgHold -= dt; if (this.msgHold <= 0) this.openMain(); return; }

    if (this.state === 'events') {
      if (!this.cur) { this.nextEvent(); return; }
      const e = this.cur; this.t += dt;
      if (e.t === 'text') {
        if (this.msgChars >= this.msg.length) {
          this.textWait = (this.textWait || 0) + dt;
          if (this.textWait > 0.85 || Input.btn('a') || Input.mouse.click) { this.textWait = 0; this.cur = null; }
        } else if (Input.btn('a') || Input.mouse.click) this.msgChars = this.msg.length;
        return;
      }
      if (e.t === 'hp') { const v = this.view[e.side]; const k = Math.min(1, this.t / Math.max(0.01, this.dur)); v.hp = Math.round(lerp(v.hpFrom, v.hpTo, k)); }
      if (e.t === 'catch' && this.ball) { this.updateCatch(dt); if (this.dur === 0) this.cur = null; return; }
      if (this.t >= this.dur) {
        const v = e.side != null ? this.view[e.side] : null;
        if (e.t === 'faint' && v) v.shown = false;
        if (e.t === 'return' && v) v.shown = false;
        if (v && (e.t === 'send' || e.t === 'use' || e.t === 'return' || e.t === 'faint')) v.anim = null;
        if (e.t === 'end') { this.exitBattle(); return; }
        this.cur = null;
      }
      return;
    }
    if (this.state === 'done') return;
    if (this.state === 'wait') return;
    // turno online: temporizador
    if (this.o.online && (this.state === 'main' || this.state === 'moves' || this.state === 'party' || this.state === 'forceParty')) {
      this.timer -= dt;
      if (this.timer <= 0) {
        if (this.state === 'forceParty') { const to = this.eng.chooseReplacement(this.me); this.state = 'wait'; this.sendForce(to); }
        else { const m = this.myMon; const id = m.moves.find(id => m.pp[id] > 0) || 'golpe'; this.choose({ type: 'move', id }); }
        return;
      }
    }
    if (!this.menu) return;
    const r = this.menu.update();
    if (!r) return;
    if (this.state === 'main') {
      if (r.type !== 'select') return;
      this.mainSel = r.index;   // al volver (cancelar, siguiente turno) el cursor sigue en la misma opcion
      if (r.index === 0) this.openMoves();
      else if (r.index === 1) this.openParty(false);
      else if (r.index === 2) this.openBag();
      else if (r.index === 4) { sfx('ok'); Scenes.push(new BattleDataScene(this)); }
      else if (r.index === 3) {
        if (this.kind === 'wild') this.choose({ type: 'run' });
        else if (this.o.canForfeit) { this.eng.over = true; this.eng.winner = this.foe; this.menu = null; this.queue.push({ t: 'text', s: 'Te has rendido.' }); this.state = 'events'; if (this.o.online) Online.pvpEnd(this.o.online.matchId, this.foe); }
      }
    } else if (this.state === 'moves') {
      if (r.type === 'cancel') return this.openMain();
      this.choose({ type: 'move', id: r.item.id });
    } else if (this.state === 'party') {
      if (r.type === 'cancel') return this.openMain();
      this.choose({ type: 'switch', to: r.index });
    } else if (this.state === 'forceParty') {
      if (r.type !== 'select') return;
      if (this.o.online) { this.sendForce(r.index); return; }
      this.menu = null;
      this.queue.push(...this.eng.forceSwitch(this.me, r.index));
      this.state = 'events';
    } else if (this.state === 'bag') {
      if (r.type === 'cancel') return this.openMain();
      const id = r.item.id, it = ITEMS[id];
      if (it.catch) {
        if (!this.o.canCatch) { this.flashMsg(this.kind === 'wild' ? 'No puedes capturar aquí.' : '¡No puedes capturar ecos de otro entrenador!'); return; }
        Game.save.items[id]--;
        return this.choose({ type: 'catch', item: id });
      }
      // objetos curativos: elegir objetivo
      this.bagItem = id;
      const side = this.eng.sides[this.me];
      const items = side.mons.map((m, i) => ({ label: m.name, right: m.fainted ? 'K.O.' : m.hp + '/' + m.maxhp,
        disabled: it.revive ? !m.fainted : m.fainted || (it.heal && m.hp >= m.maxhp) || (it.cure && !m.status) || (it.pp && m.moves.every(id => m.pp[id] >= maxPP(m.ref, id))) }));
      this.state = 'bagTarget';
      this.menu = new Menu(items, { x: 250, y: 60, w: 224, rowH: 14, title: '¿En quién?', cancel: true });
    } else if (this.state === 'bagTarget') {
      if (r.type === 'cancel') return this.openBag();
      Game.save.items[this.bagItem]--;
      this.choose({ type: 'item', item: this.bagItem, target: r.index });
    }
  }
  async sendForce(to) {
    this.menu = null; this.state = 'wait'; this.msg = 'Esperando al rival...';
    await Online.pvpAct(this.o.online.matchId, this.step, { type: 'force', to });
    this.pollOnline(this.step);
  }
  exitBattle() {
    if (this.exiting) return; this.exiting = true;
    const res = this.result || { win: false };
    if (this.o.online && !this.reported) { this.reported = true; Online.pvpEnd(this.o.online.matchId, this.eng.winner); }
    fadeSwap(() => { Particles.clear(); Scenes.pop(res); }, 3);
  }
  // ------------------------------------------------ dibujo
  draw(c) {
    c.save(); c.translate(Math.round(Shake.x), Math.round(Shake.y));
    c.drawImage(this.bg, 0, 0);
    // entrenador rival (intro)
    const foeBody = this.o.enemy && npcImage(this.o.enemy.portrait, 'cuerpo'); // sprite de cuerpo entero (el rival)
    const foeIll = foeBody || (this.o.enemy && npcImage(this.o.enemy.portrait, 'ilustracion'));
    const drawFoeTrainer = x0 => {
      if (foeIll) { // ilustracion del reparto
        const h = foeBody ? 108 : 130, w = foeIll.width * h / foeIll.height, bottom = foeBody ? 127 : 128;
        c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(foeIll, Math.round(x0 + 32 - w / 2), bottom - h, w, h); c.restore();
      } else c.drawImage(CharGen.get(this.o.enemy.pal).down[0], Math.round(x0), 40, 64, 64);
    };
    if (this.kind !== 'wild' && this.o.enemy && (this.o.enemy.pal || foeIll) && !this.trainerGone) drawFoeTrainer(lerp(W + 40, 330, easeOut(Math.min(1, this.introT / 0.6))));
    if (this.kind !== 'wild' && this.o.enemy && (this.o.enemy.pal || foeIll) && this.trainerGone && this.cur && this.cur.t === 'trainerOut') drawFoeTrainer(330 + this.t * 400);
    // retrato del protagonista antes de sacar a su eco
    const portrait = !this.o.online && ((Game.save && Game.save.st === -1 && typeof npcImage === 'function' && npcImage('alma', 'ilustracion')) || (Game.heroImg && Game.heroImg('retrato')));   // en el prologo, Alma
    if (portrait && !this.view[this.me].shown && !(this.cur && this.cur.t === 'send' && this.cur.side === this.me)) {
      const h = 150, w = portrait.width * h / portrait.height;
      const px = lerp(-w, 40, easeOut(Math.min(1, this.introT / 0.6)));
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(portrait, Math.round(px), 208 - h, w, h); c.restore();
    }
    for (const s of [this.foe, this.me]) this.drawMon(c, s);
    // efecto de ataque
    if (this.fx) this.drawFX(c);
    if (this.ball) this.drawBall(c);
    Particles.draw(c);
    this.dmgNums.forEach(d => { const k = d.t / 0.9; c.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4; Font.center(c, d.s, d.x, d.y - k * 18, d.col, COL.shadow, d.big ? 2 : 1); c.globalAlpha = 1; });
    c.restore();
    // cajas de info
    if (this.view[this.foe].shown || (this.cur && this.cur.t === 'faint' && this.cur.side === this.foe)) this.drawInfo(c, this.foe, 8, 10, false);
    // con la mochila abierta su recuadro tapa el tuyo: no se dibuja debajo (se pisaban los textos)
    if ((this.view[this.me].shown || (this.cur && this.cur.t === 'faint' && this.cur.side === this.me)) && this.state !== 'bag' && this.state !== 'bagTarget') this.drawInfo(c, this.me, 286, 148, true);
    // panel inferior
    drawBox(c, 4, 208, W - 8, 60);
    if (this.state === 'moves' && this.menu) {
      this.menu.draw(c);
      const mv = MOVES[this.menu.item.id];
      drawBox(c, 308, 205, 168, 63, 'blue');
      const ci = CAT_INFO[moveCat(mv)]; Font.draw(c, ci.n, 318, 214, ci.c, COL.shadow); if (mv.p) Font.draw(c, 'Pot ' + mv.p, 318 + Font.width(ci.n) + 8, 214, COL.text, COL.shadow);
      Font.right(c, 'Prec ' + mv.acc, 466, 214, COL.dim, COL.shadow);
      const eff = mv.p ? typeMultAll(mv.el, this.foeMon.els) : 1;
      if (mv.p) Font.draw(c, eff >= 4 ? '¡Súper eficaz! x4' : eff > 1 ? '¡Muy eficaz! x2' : eff <= 0.25 ? 'Casi nada eficaz x0,25' : eff < 1 ? 'Poco eficaz x0,5' : 'Eficacia normal', 318, 225, eff > 1 ? COL.good : eff < 1 ? COL.bad : COL.dim, COL.shadow);
      Font.wrap(mv.d, 150).slice(0, 2).forEach((l, i) => Font.draw(c, l, 318, 238 + i * 10, COL.dim, COL.shadow));
    } else if (this.state === 'party' || this.state === 'forceParty') {
      Font.draw(c, this.state === 'forceParty' ? '¡Tu eco se ha debilitado! Elige otro.' : 'Elige un eco (B para volver).', 16, 220, COL.text, COL.shadow);
    } else {
      const lines = Font.wrap(this.msg.slice(0, Math.floor(this.msgChars)), this.state === 'main' ? 270 : W - 40);
      lines.slice(0, 3).forEach((l, i) => Font.draw(c, l, 16, 218 + i * 13, COL.text, COL.shadow));
    }
    if (this.menu && this.state !== 'moves') this.menu.draw(c);
    if (this.state === 'bag' && this.bagDesc) { drawBox(c, 250, 172, 224, 30, 'blue'); Font.wrap(this.bagDesc, 200).slice(0, 2).forEach((l, i) => Font.draw(c, l, 260, 180 + i * 10, COL.text, COL.shadow)); }
    if (this.o.online && this.timer > 0 && this.state !== 'events' && this.state !== 'wait' && this.state !== 'done') {
      Font.right(c, Math.ceil(this.timer) + 's', W - 12, 196, this.timer < 10 ? COL.bad : COL.dim, COL.shadow);
    }
    if (this.state === 'wait') { const d = '.'.repeat(1 + Math.floor(G.time * 3) % 3); Font.draw(c, d, 16 + Font.width(this.msg) + 2, 218, COL.text); }
  }
  drawMon(c, s) {
    const v = this.view[s];
    const anim = v.anim, cur = this.cur;
    if (!v.shown && !(anim === 'faint' || anim === 'return')) return;
    const m = this.eng.sides[s].mons[v.idx];
    const p = this.monPos(s);
    let x = p.x, y = p.y, sc = 2, alpha = 1, white = v.white || (v.flash > 0 && Math.floor(v.flash * 20) % 2 === 0), black = false, k = this.t / Math.max(0.01, this.dur);
    const dir = s === this.me ? 1 : -1;
    const spr = EcoGen.sprite(m.ref);
    let frame = null;
    if (anim === 'send') {
      const e = easeOutBack(Math.min(1, this.t / 0.3)); sc = 2 * Math.max(0.05, e); white = this.t < 0.22;
      if (spr.frames) frame = animFrame(spr, Math.max(0, this.t - 0.12));
    }
    if (anim === 'return') { sc = 2 * Math.max(0.05, 1 - k); white = true; }
    if (anim === 'lunge') { x += dir * Math.sin(Math.min(1, k * 1.6) * Math.PI) * 28; y -= dir * Math.sin(Math.min(1, k * 1.6) * Math.PI) * 10; }
    if (anim === 'charge') { y -= Math.abs(Math.sin(k * Math.PI * 3)) * 6; }
    if (anim === 'faint') { y += k * 40; alpha = 1 - k; }
    if (v.flash > 0 && !white) x += Math.sin(G.time * 80) * 3;
    sc *= (v.scale != null ? v.scale : 1);
    // respiracion
    const bob = anim ? 0 : Math.round(Math.sin(G.time * 3 + s * 2) * 1);
    const w = ECO_N * sc;
    drawShadow(c, x, p.y + 2, 26 * Math.min(1, sc / 2));
    c.save();
    if (anim === 'faint') { c.beginPath(); c.rect(0, 0, W, p.y + 4); c.clip(); }
    c.globalAlpha = alpha;
    const dx = Math.round(x - w / 2), dy = Math.round(y - w + 6 * (sc / 2) - bob);
    const r = ecoRect(spr, dx, dy, w);
    if (spr.image) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; }
    if (s === this.me) { c.translate(r.x + r.w / 2, 0); c.scale(-1, 1); c.translate(-(r.x + r.w / 2), 0); }
    c.drawImage(ecoImg(spr, { white, frame }), Math.round(r.x), Math.round(r.y), r.w, r.w);
    c.restore();
  }
  drawFX(c) {
    const f = this.fx, k = Math.min(1, f.t / 0.55);
    const x = lerp(f.from.x, f.to.x, k), y = lerp(f.from.y - 30, f.to.y - 30, k) - Math.sin(k * Math.PI) * 20;
    if (k < 1) {
      for (let i = 0; i < 3; i++) Particles.add({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30, life: 0.35, size: 2 + Math.floor(Math.random() * 2), col: f.cols[i % 4] });
      c.fillStyle = f.cols[3]; c.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
      c.fillStyle = f.cols[1]; c.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
    } else if (!f.boom) {
      f.boom = true;
      const sp = { FUEGO: { g: -60 }, AGUA: { g: 120 }, TIERRA: { g: 200 }, ARENA: { g: 90 }, ACERO: { g: 160 }, HIELO: { g: 30 }, DRAGON: { g: -40 }, PSIQUICO: { g: -50 }, BICHO: { g: 40 }, VOLADOR: { g: -10 }, VIENTO: { g: 0 }, RAYO: { g: 0 }, SOMBRA: { g: -20 }, LUZ: { g: -30 }, PLANTA: { g: 60 }, NORMAL: { g: 0 } }[f.el] || {};
      Particles.burst(f.to.x, f.to.y - 30, 34, f.cols, { speed: 110, life: 0.6, g: sp.g });
      if (f.el === 'RAYO') for (let i = 0; i < 4; i++) { let px = f.to.x + (Math.random() - 0.5) * 30, py = f.to.y - 110; for (let j = 0; j < 8; j++) { Particles.add({ x: px, y: py, life: 0.25, size: 2, col: '#fff7a0' }); px += (Math.random() - 0.5) * 12; py += 10; } }
    }
  }
  drawBall(c) {
    const b = this.ball; if (b.cx == null) return;
    const img = Icons.item(b.item);
    c.save(); c.translate(Math.round(b.cx), Math.round(b.cy)); c.rotate(b.rot || (b.phase === 'throw' ? b.t * 20 : 0));
    c.drawImage(img, -12, -12, 24, 24); c.restore();
  }
  drawInfo(c, s, x, y, mine) {
    const v = this.view[s], m = this.eng.sides[s].mons[v.idx];
    const w = 186, h = mine ? 56 : 42;
    drawBox(c, x, y, w, h);
    Font.draw(c, m.name, x + 9, y + 8, COL.text, COL.shadow);
    Font.right(c, 'Nv' + m.level, x + w - 10, y + 8, COL.hi, COL.shadow);
    drawElIcons(c, m.els, x + 13 + Font.width(m.name), y + 8);
    if (v.status) { const si = STATUS_INFO[v.status]; c.fillStyle = si.c; c.fillRect(x + w - 60, y + 7, 22, 10); Font.center(c, si.s, x + w - 49, y + 9, '#1b1424'); }
    Font.draw(c, 'PS', x + 9, y + 21, COL.hi, COL.shadow);
    const f = v.hp / Math.max(1, v.max);
    drawBar(c, x + 25, y + 22, w - 36, 5, f, hpColor(f));
    if (mine) Font.right(c, v.hp + ' / ' + v.max, x + w - 10, y + 30, COL.text, COL.shadow);
    const ey = mine ? y + 43 : y + 31;
    // equipo restante
    const side = this.eng.sides[s];
    const nm = side.mons.length, bx = x + w - 9 - nm * 7;
    side.mons.forEach((mm, i) => { c.fillStyle = mm.fainted ? '#4a3a5a' : '#ff6b8b'; c.fillRect(bx + i * 7, ey, 5, 5); c.fillStyle = '#ffffff60'; c.fillRect(bx + i * 7, ey, 5, 1); });
    if (mine && this.o.exp) {
      const e = m.ref, lo = xpTotal(e.level), hi = xpTotal(e.level + 1);
      drawBar(c, x + 9, y + h - 5, w - 18, 1, (e.xp - lo) / Math.max(1, hi - lo), '#5ab0ff', '#1b1424', false);
    }
  }
}
