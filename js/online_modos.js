'use strict';
// =====================================================================
//  MODO ONLINE
//  - CLASIFICATORIA: subes y bajas de rango (Bronce, Plata, Oro, Platino, Diamante, Maestro y Leyenda,
//    con divisiones III, II y I cada 100 puntos) combatiendo contra otras personas. Si no hay nadie
//    buscando, puedes luchar contra el equipo fantasma de otro jugador (lo maneja la IA, vale la mitad).
//  - CASUAL: combates sin nada en juego.
//  - APUESTAS: si ganas, eliges un eco del equipo del rival y es tuyo; si pierdes, el rival se queda uno
//    de los tuyos. Aviso y confirmacion antes de buscar y otra vez al ver el equipo rival.
//  Antes de cada combate eliges los ecos y los objetos que llevan (js/preparacion.js).
// =====================================================================
const RANGOS = [['Bronce', 0, '#d08a4a'], ['Plata', 300, '#c8d0dc'], ['Oro', 600, '#ffd166'], ['Platino', 900, '#7fe0d0'],
  ['Diamante', 1200, '#8fc8ff'], ['Maestro', 1500, '#c88aff'], ['Leyenda', 1800, '#ff6b8b']];
function rangoDe(rp) {
  rp = Math.max(0, rp | 0);
  let k = 0; for (let i = 0; i < RANGOS.length; i++) if (rp >= RANGOS[i][1]) k = i;
  const [n, base, col] = RANGOS[k];
  if (k === RANGOS.length - 1) return { n, nombre: n, col, k, desde: base, hasta: null, prog: 1 };
  const d = Math.min(2, Math.floor((rp - base) / 100)), desde = base + d * 100;
  return { n, nombre: n + ' ' + ['III', 'II', 'I'][d], col, k, desde, hasta: desde + 100, prog: (rp - desde) / 100 };
}
// insignia de un rango (escudo con estrellas segun la division)
function drawRango(c, rp, x, y, s = 1) {
  const R = rangoDe(rp), w = 26 * s, h = 30 * s;
  c.save();
  c.fillStyle = '#1b1424'; c.beginPath(); c.moveTo(x - w / 2 - 2, y - 2); c.lineTo(x + w / 2 + 2, y - 2); c.lineTo(x + w / 2 + 2, y + h * 0.55); c.lineTo(x, y + h + 3); c.lineTo(x - w / 2 - 2, y + h * 0.55); c.closePath(); c.fill();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, R.col); g.addColorStop(1, '#2a2040');
  c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2, y + h * 0.55); c.lineTo(x, y + h); c.lineTo(x - w / 2, y + h * 0.55); c.closePath(); c.fill();
  const nst = R.hasta == null ? 4 : 1 + Math.floor((R.desde - RANGOS[R.k][1]) / 100);   // III = 1 estrella, II = 2, I = 3, Leyenda = 4
  for (let i = 0; i < nst; i++) { const sx = x - (nst - 1) * 4 * s + i * 8 * s, sy = y + h * 0.42; c.fillStyle = '#fffbe0'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = (k % 2 ? 1.4 : 3.4) * s; c.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } c.fill(); }
  c.restore();
  return R;
}
const MODOS = {
  rank: { n: 'CLASIFICATORIA', d: 'Combate contra otras personas y sube de rango. Ganar da puntos y perder los quita.' },
  casual: { n: 'CASUAL', d: 'Combates amistosos: no te juegas puntos ni ecos.' },
  apuesta: { n: 'APUESTAS', d: 'Quien gana se queda un eco del equipo del rival. Para siempre.' },
};
class OnlineScene {
  constructor() { this.t = 0; this.state = 'connect'; this.status = 'Conectando...'; this.ranking = null; this.waitT = 0; }
  enter() { Music.play('tower', { restart: true }); this.connect(); }
  async connect() {
    if (!Online.available) { this.status = location.protocol.startsWith('http') ? 'El modo online aún no está disponible en esta web.' : 'Abre el juego desde su servidor (JUGAR.bat o la web) para jugar online.'; this.state = 'off'; this.buildMenu(); return; }
    if (!Online.despierto) this.status = 'Conectando... (si el servidor estaba dormido, tarda hasta un minuto)';
    const r = await Online.hello();
    if (!r) { this.status = 'No se pudo conectar con el servidor.'; this.state = 'off'; }
    else { this.status = 'Conectado · ' + r.online + ' jugador' + (r.online === 1 ? '' : 'es') + ' en línea'; this.state = 'lobby'; }
    this.buildMenu();
    // entregas pendientes de apuestas anteriores
    const p = Online.pendientes; Online.pendientes = null;
    if (p && p.length) { this.busy = true; await G.say('', p.map(h => Online.textoEntrega(h))); this.busy = false; }
  }
  buildMenu() {
    const on = this.state === 'lobby';
    this.menu = new Menu([
      { label: 'CLASIFICATORIA', v: 'rank', disabled: !on },
      { label: 'CASUAL', v: 'casual', disabled: !on },
      { label: 'APUESTAS', v: 'apuesta', disabled: !on, color: '#ff8a8a' },
      { label: 'RANKING DE RANGOS', v: 'tabla', disabled: !on },
      { label: 'REINTENTAR CONEXIÓN', v: 'retry' },
      { label: 'VOLVER', v: 'back' },
    ], { x: 20, y: 118, w: 210, rowH: 15, onMove: i => { this.hover = ['rank', 'casual', 'apuesta'][i] || null; } });
    this.hover = 'rank';
  }
  async update(dt) {
    this.t += dt;
    if (this.state === 'search') {
      this.waitT += dt;
      if (Input.btn('b')) { sfx('back'); this.state = 'lobby'; Online.pvpCancel(); this.buildMenu(); }
      else if (this.modo !== 'apuesta' && this.waitT > 20 && Input.btn('a')) { sfx('ok'); this.state = 'lobby'; Online.pvpCancel(); this.buildMenu(); this.fantasma(); }
      return;
    }
    if (this.state === 'tabla') { if (Input.btn('b') || Input.btn('a') || Input.mouse.click) { this.state = 'lobby'; sfx('back'); } return; }
    if (this.busy || !this.menu) return;
    const r = this.menu.update(); if (!r) return;
    if (r.type === 'cancel' || r.item.v === 'back') { await fadeSwap(() => Scenes.pop()); Music.play('title'); return; }
    if (r.item.v === 'retry') { this.status = 'Conectando...'; this.connect(); }
    if (r.item.v === 'tabla') { const q = await Online.rankRanking(); this.ranking = q && q.list || []; this.state = 'tabla'; }
    if (MODOS[r.item.v]) this.jugar(r.item.v);
  }
  // ------------------------------------------------ un combate
  async jugar(modo) {
    this.busy = true; this.modo = modo;
    try {
      if (modo === 'apuesta') {
        if (Game.save.team.concat(Game.save.reserve || []).length < 2) { await G.say('', ['Para apostar necesitas al menos dos ecos (tu eco inicial no se puede apostar).']); return; }
        const a = await G.ask('', ['¡AVISO! MODO APUESTAS.', 'Si ganas, eliges uno de los ecos que haya llevado tu rival y será tuyo para siempre.',
          'Si pierdes, tu rival elegirá uno de los ecos que hayas llevado y lo perderás para siempre. Rendirte o desconectarte cuenta como perder.', 'Tu eco inicial no se puede apostar. ¿Quieres continuar?'], ['Sí, quiero apostar', 'No, mejor no']);
        if (a !== 0) return;
      }
      const elegidos = await Scenes.run(new PrepScene({ titulo: MODOS[modo].n, sub: 'Elige hasta 6 ecos y sus objetos. Todos luchan a nivel 50.', max: 6,
        bloquear: modo === 'apuesta' ? (e => e.uid === Game.save.starterUid ? 'Tu eco inicial no se puede apostar.' : null) : null,
        pie: modo === 'apuesta' ? 'Solo arriesgas los ecos que lleves al combate. A: elegir · B: volver.' : null, ok: modo === 'apuesta' ? '¡APOSTAR!' : '¡BUSCAR RIVAL!' }));
      if (!elegidos) return;
      this.equipo = elegidos;
      await this.buscar(modo, elegidos);
    } finally { this.busy = false; }
  }
  async buscar(modo, team) {
    this.state = 'search'; this.waitT = 0;
    let r = await Online.pvpQueue(modo, team, modo === 'apuesta');
    while (this.state === 'search') {
      if (r && r.ok && (r.status === 'matched' || r.status === 'confirm')) return this.combate(r);
      if (r && !r.ok) { this.status = 'Error: ' + (r.error === 'team' ? 'tu equipo no es válido' : r.error); this.state = 'lobby'; this.buildMenu(); return; }
      await wait(1);
      if (this.state !== 'search') return;
      r = await Online.pvpStatus();
    }
  }
  async combate(m) {
    this.state = 'match'; sfx('encounter');
    const foe = m.names[1 - m.side], foeTeam = m.teams[1 - m.side];
    // apuestas: ver el equipo del rival y confirmar otra vez
    if (m.mode === 'apuesta') {
      const lista = foeTeam.map(e => ecoName(e)).join(', ');
      const a = await G.ask('', ['Rival: ' + foe + '.', 'Su equipo: ' + lista + '.', '¡ÚLTIMO AVISO! Si pierdes, ' + foe + ' se quedará con uno de tus ecos. ¿Combatir?'], ['¡Combatir!', 'Me retiro']);
      await Online.pvpAccept(m.matchId, a === 0);
      if (a !== 0) { await G.say('', ['Te has retirado. No se ha perdido nada.']); this.state = 'lobby'; this.buildMenu(); return; }
      this.status = 'Esperando a que ' + foe + ' acepte...';
      let ok = null;
      for (let i = 0; i < 70 && ok == null; i++) {
        const s = await Online.pvpStatus();
        if (s && s.status === 'cancelled') ok = false; else if (s && s.status === 'matched' && s.accepted) ok = true;
        if (ok == null) await wait(1);
      }
      this.status = 'Conectado';
      if (!ok) { await G.say('', [foe + ' no ha aceptado la apuesta. No se ha perdido nada.']); this.state = 'lobby'; this.buildMenu(); return; }
    } else await G.say('', ['¡Rival encontrado: ' + foe + '!', MODOS[m.mode].n + ' · todos los ecos luchan a nivel 50. Tienes 60 segundos por turno.']);
    Online.lastEnd = null;
    await Scenes.run(new BattleTransition());
    const sc = new BattleScene({ kind: 'pvp', online: { matchId: m.matchId, side: m.side, seed: m.seed, names: m.names, teams: m.teams }, bg: 'arena', music: m.mode === 'rank' ? 'campeon' : 'boss', levelOverride: TOWER_LV, noItems: true, objetos: true, canForfeit: true, playerName: Game.save.name });
    Fade.a = 1; Fade.to(0, 3);
    const res = await Scenes.run(sc);
    Fade.a = 1; Fade.to(0, 3);
    Music.play('tower');
    for (let i = 0; i < 30 && !Online.lastEnd; i++) await wait(0.1);
    // el resultado solo cuenta cuando el servidor lo confirma (los dos jugadores coinciden, o el rival se ha ido)
    let end = Online.lastEnd;
    if (!end || !end.done) {
      this.status = 'Confirmando el resultado con ' + foe + '...';
      for (let i = 0; i < 45 && !(end && end.done); i++) { await wait(1); end = await Online.pvpResult(m.matchId) || end; }
      this.status = 'Conectado';
    }
    if (end && end.disputa) { await G.say('', ['Los resultados de los dos jugadores no coinciden.', 'El combate se ha anulado: no cuenta para nadie.']); }
    else if (!end || !end.done) { await G.say('', ['No se pudo confirmar el resultado con el servidor.', 'Si el combate se cerró bien, lo verás al volver al modo online.']); }
    else await this.resultado(m, end.winner === m.side, end);
    this.state = 'lobby'; this.buildMenu();
  }
  async resultado(m, win, end) {
    if (m.mode === 'rank') return this.mostrarRango(win, end);
    if (m.mode === 'casual') return G.say('', [win ? '¡Has ganado el combate casual!' : 'Has perdido el combate casual. No pasa nada: aquí no te juegas nada.']);
    // apuestas
    if (win) {
      const info = await Online.betInfo(m.matchId), pool = info && info.ok ? info.pool : null;
      if (!pool || !pool.length) { await G.say('', ['¡Has ganado! (No se pudo leer el equipo apostado; si vuelves al modo online te llegará el premio.)']); return; }
      const idx = await Scenes.run(new PremioScene(pool, m.names[1 - m.side]));
      const r = await Online.betPick(m.matchId, idx);
      const h = await Online.syncTransfers();
      const g = h.find(x => x.kind === 'gana');
      sfx('caught');
      await G.say('', [g ? '¡' + g.nombre + ' ahora es tuyo! Ha ido a tu ' + (Game.save.team.length <= TEAM_MAX && Game.save.team.some(e => ecoName(e) === g.nombre) ? 'equipo.' : 'Reserva.') : (r && r.ok ? '¡Premio conseguido!' : 'El premio te llegará la próxima vez que entres al modo online.')]);
    } else {
      this.status = m.names[1 - m.side] + ' está eligiendo su premio...';
      let h = [];
      for (let i = 0; i < 100; i++) { h = await Online.syncTransfers(); if (h.some(x => x.kind === 'pierde')) break; await wait(1); }
      this.status = 'Conectado';
      const p = h.find(x => x.kind === 'pierde');
      await G.say('', p ? ['Has perdido la apuesta...', m.names[1 - m.side] + ' se ha quedado con tu ' + p.nombre + '.'] : ['Has perdido la apuesta. Tu rival todavía no ha elegido: lo sabrás al volver al modo online.']);
    }
  }
  async mostrarRango(win, end) {
    const rk = (end && end.rank) || Online.rank || { rp: 0 }, d = end && end.delta != null ? end.delta : null;
    const antes = rangoDe(rk.rp - (d || 0)), ahora = rangoDe(rk.rp);
    const lines = [(win ? '¡Victoria!' : 'Derrota.') + (d != null ? ' ' + (d >= 0 ? '+' : '') + d + ' puntos de rango.' : ''), 'Rango: ' + ahora.nombre + ' (' + rk.rp + ' puntos).'];
    if (ahora.nombre !== antes.nombre) lines.push(d > 0 ? '¡HAS SUBIDO A ' + ahora.nombre.toUpperCase() + '!' : 'Has bajado a ' + ahora.nombre + '. ¡A recuperarlo!');
    if (ahora.nombre !== antes.nombre && d > 0) { sfx('levelup'); }
    await G.say('', lines);
  }
  // fantasma (IA con el equipo de otro jugador) cuando no hay nadie buscando
  async fantasma() {
    const modo = this.modo, team = this.equipo || Game.save.team;
    this.busy = true;
    const g = await Online.ghost(modo);
    if (!g || !g.ok) { this.busy = false; await G.say('', ['Todavía no hay otros jugadores registrados. ¡Invita a tus amigos!']); return; }
    await G.say('', ['Equipo fantasma de ' + g.name + (g.rp != null ? ' (' + rangoDe(g.rp).nombre + ')' : '') + '.', 'Lo controla la IA.' + (modo === 'rank' ? ' Vale la mitad de puntos de rango.' : '')]);
    await Scenes.run(new BattleTransition());
    const sc = new BattleScene({ kind: 'trainer', team: team.map(e => deepCopy(e)), enemy: { name: g.name, team: g.team, diff: 2, pal: PAL.kai }, bg: 'arena', music: 'boss', levelOverride: TOWER_LV, noItems: true, objetos: true, canForfeit: true, playerName: Game.save.name });
    Fade.a = 1; Fade.to(0, 3);
    const res = await Scenes.run(sc);
    Fade.a = 1; Fade.to(0, 3);
    Music.play('tower');
    const r = await Online.ghostResult(res.win, modo);
    if (modo === 'rank') await this.mostrarRango(res.win, r); else await G.say('', [res.win ? '¡Victoria!' : 'Derrota.']);
    this.busy = false;
  }
  draw(c) {
    SkyFX.draw(c, this.t, 0.8);
    drawBox(c, 10, 10, W - 20, 100);
    Font.draw(c, 'MODO ONLINE', 22, 20, COL.hi, COL.shadow, 2);
    Font.draw(c, this.status, 22, 42, this.state === 'off' ? COL.bad : COL.good, COL.shadow);
    if (this.state === 'lobby' && typeof Cuenta !== 'undefined') Font.draw(c, Font.fit(Cuenta.get() ? 'Cuenta de Google: tu rango está a salvo.' : 'Inicia sesión con Google para no perder tu rango.', 262), 22, 54, Cuenta.get() ? COL.dim : '#ffd166');
    // tu rango
    const rp = Online.rank ? Online.rank.rp : 0;
    const R = drawRango(c, rp, W - 50, 22, 1.1);
    Font.right(c, R.nombre, W - 74, 26, R.col, COL.shadow);
    Font.right(c, rp + ' pts' + (Online.rank ? '  ·  ' + (Online.rank.wins || 0) + 'V / ' + (Online.rank.losses || 0) + 'D' : ''), W - 74, 38, COL.text, COL.shadow);
    if (R.hasta != null) { drawBar(c, W - 190, 52, 116, 4, R.prog, R.col); Font.right(c, 'Siguiente: ' + rangoDe(R.hasta).nombre, W - 74, 60, COL.dim); }
    const m = MODOS[this.hover] || MODOS.rank;
    Font.wrap(m.d + (this.hover === 'apuesta' ? ' Antes de combatir verás un aviso y podrás echarte atrás.' : ''), 290).forEach((l, i) => Font.draw(c, l, 22, 70 + i * 10, this.hover === 'apuesta' ? '#ffb0b0' : COL.dim));
    if (this.state !== 'search' && this.state !== 'tabla' && this.menu) this.menu.draw(c);
    Game.save.team.forEach((e, i) => drawEco(c, e, 244 + (i % 3) * 70, 120 + Math.floor(i / 3) * 62 + Math.sin(this.t * 3 + i) * 2, 1.15));
    if (this.state === 'search') {
      drawBox(c, 80, 110, 320, 84, 'gold');
      const d = '.'.repeat(1 + Math.floor(this.t * 3) % 3);
      Font.center(c, 'Buscando rival · ' + MODOS[this.modo].n + d, W / 2, 122, COL.hi, COL.shadow);
      Font.center(c, Math.floor(this.waitT) + ' s', W / 2, 140, COL.text);
      if (this.modo !== 'apuesta' && this.waitT > 20) Font.center(c, 'Nadie busca ahora. A: luchar contra un equipo fantasma', W / 2, 158, '#ffd166');
      Font.center(c, 'X / Esc: cancelar', W / 2, 176, COL.dim);
    }
    if (this.state === 'tabla') {
      drawBox(c, 40, 16, 400, 238, 'gold');
      Font.center(c, 'RANKING DE RANGOS', W / 2, 26, COL.hi, COL.shadow, 2);
      (this.ranking || []).slice(0, 15).forEach((r, i) => {
        const y = 52 + i * 13, R2 = rangoDe(r.rp);
        Font.draw(c, (i + 1) + '. ' + r.name, 64, y, i < 3 ? COL.hi : COL.text, COL.shadow);
        Font.draw(c, R2.nombre, 250, y, R2.col, COL.shadow);
        Font.right(c, r.rp + ' pts  ' + r.wins + 'V/' + r.losses + 'D', 420, y, COL.text);
      });
      if (!this.ranking || !this.ranking.length) Font.center(c, 'Aún no hay combates clasificatorios.', W / 2, 120, COL.dim);
    }
  }
}
// el ganador de una apuesta elige su premio entre los ecos que llevo el rival
class PremioScene {
  constructor(pool, rival) { this.pool = pool; this.rival = rival; this.i = 0; this.t = 0; }
  update(dt) {
    this.t += dt; const n = this.pool.length;
    if (Input.rep('right') || Input.rep('down')) { this.i = (this.i + 1) % n; sfx('cursor'); }
    if (Input.rep('left') || Input.rep('up')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
    for (let k = 0; k < n; k++) if (Input.clickIn(14 + (k % 3) * 152, 52 + Math.floor(k / 3) * 96, 148, 92)) { this.i = k; Input.mouse.click = false; return this.ok(); }
    if (Input.btn('a') && this.t > 0.4) this.ok();
  }
  async ok() { sfx('ok'); Scenes.pop(this.i); }
  draw(c) {
    drawBgPattern(c);
    Font.center(c, '¡HAS GANADO LA APUESTA!', W / 2, 12, COL.hi, COL.shadow, 2);
    Font.center(c, 'Elige el eco de ' + this.rival + ' que te quedas', W / 2, 32, COL.text, COL.shadow);
    this.pool.forEach((e, k) => {
      const x = 14 + (k % 3) * 152, y = 52 + Math.floor(k / 3) * 96, sel = k === this.i;
      drawBox(c, x, y, 148, 92, sel ? 'gold' : 'dark');
      drawFondoTipo(c, e, x + 4, y + 4, 60, 60); drawEcoFit(c, e, x + 6, y + 6, 56, 56);
      Font.draw(c, Font.fit(ecoName(e), 76), x + 68, y + 8, sel ? COL.hi : COL.text, COL.shadow);
      Font.draw(c, 'Nv ' + e.level, x + 68, y + 20, COL.dim);
      drawElIcons(c, ecoEls(e), x + 68, y + 32);
      Font.draw(c, 'Etapa ' + e.stage, x + 68, y + 44, COL.dim);
    });
    Font.center(c, 'A: quedármelo', W / 2, H - 14, COL.dim);
  }
}
// las entregas pendientes de apuestas tambien se aplican al continuar la partida
document.addEventListener('DOMContentLoaded', function () {   // (Game se define en main.js, que se carga despues)
  const sw = Game.startWorld.bind(Game);
  Game.startWorld = function () {
    const r = sw();
    if (Online.available && Game.save && Game.save.online && Game.save.online.id) Online.syncTransfers().then(h => {
      if (h && h.length && Scenes.top() === World) World.runScript(() => G.say('', h.map(x => Online.textoEntrega(x))));
    });
    return r;
  };
});
