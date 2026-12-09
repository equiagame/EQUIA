'use strict';
// =====================================================================
//  Cliente online (habla con server.py)
//  Modos: clasificatoria (rangos), casual (sin nada en juego) y apuestas (el ganador se queda un eco del rival).
//  Las entregas de las apuestas (eco ganado / eco perdido) las guarda el servidor hasta que tu juego las aplica,
//  asi nadie se libra cerrando el juego.
// =====================================================================
// direccion del servidor: en tu PC (JUGAR.bat) el local; publicado, el de js/config.js (o la misma web)
const SERVIDOR = (() => {
  const local = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
  const cfg = (typeof EQUIA_CONFIG !== 'undefined' && EQUIA_CONFIG.servidor || '').replace(/\/+$/, '');
  // pruebas en tu PC: ?servidor=http://127.0.0.1:PUERTO (solo se acepta un servidor de este mismo PC)
  const p = new URLSearchParams(location.search).get('servidor');
  if (local && p && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(p)) return p;
  // programa de Windows (EQUIA.exe): sirve el juego en tu PC, pero el online es el publicado
  if (typeof EQUIA_CONFIG !== 'undefined' && EQUIA_CONFIG.app === 'pc') return cfg;
  return local || !cfg ? '' : cfg;
})();
const Online = {
  // en la web hace falta la direccion del servidor (js/config.js); en tu PC se usa el local
  available: !!SERVIDOR || (location.protocol.startsWith('http') && /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)),
  connected: false, online: 0, pvp: null, rank: null, date: null, towerPlayed: false, towerFloor: 0, lastEnd: null, despierto: false,
  async call(path, body, timeout = 8000) {
    if (!this.available) return null;
    // el plan gratis de Render se duerme: la primera peticion puede tardar casi un minuto
    if (!this.despierto) timeout = Math.max(timeout, 75000);
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), timeout);
    try {
      const r = await fetch(SERVIDOR + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal });
      clearTimeout(tm);
      const j = await r.json(); this.despierto = true; return j;
    } catch (e) { clearTimeout(tm); return null; }
  },
  // al abrir el juego se "despierta" el servidor para que este listo cuando entres al online
  despertar() { if (this.available) fetch(SERVIDOR + '/healthz').then(r => { if (r.ok) this.despierto = true; }).catch(() => { }); },
  // la cuenta de Google (si has iniciado sesion) manda sobre el jugador anonimo guardado en la partida
  auth() { const c = typeof Cuenta !== 'undefined' && Cuenta.get(); if (c) return { id: c.id, token: c.token }; const o = Game.save && Game.save.online || {}; return { id: o.id, token: o.token }; },
  // equipo para el registro (el de la historia) o el elegido antes del combate
  teamData(list) { return (list || Game.save.team).map(e => ecoOnline(e, 50)); },
  // copia completa de un eco apostado (por si el rival lo gana): sin vida, estado ni objeto
  betData(list) { return list.map(e => { const c = deepCopy(e); delete c.hp; delete c.status; delete c.item; delete c._hpFrac; return c; }); },
  async hello() {
    const r = await this.call('/api/hello', Object.assign(this.auth(), { name: Game.save.name, team: this.teamData() }));
    if (!r || !r.ok) { this.connected = false; return null; }
    if (!(typeof Cuenta !== 'undefined' && Cuenta.get())) Game.save.online = { id: r.id, token: r.token };
    Game.write(true);
    this.connected = true; this.online = r.online; this.pvp = r.pvp; this.rank = r.rank; this.date = r.date; this.towerPlayed = r.towerPlayed; this.towerFloor = r.towerFloor;
    if (r.transfers && r.transfers.length) this.pendientes = await this.applyTransfers(r.transfers);
    // ecos perdidos en apuestas que siguen en esta partida (por ejemplo, al cargar una copia antigua)
    if (r.lost && r.lost.length) {
      const lost = new Set(r.lost), fuera = Game.save.team.concat(Game.save.reserve || []).filter(e => lost.has(e.uid));
      if (fuera.length) {
        Game.save.team = Game.save.team.filter(e => !lost.has(e.uid)); Game.save.reserve = (Game.save.reserve || []).filter(e => !lost.has(e.uid));
        if (!Game.save.team.length && Game.save.reserve.length) Game.save.team.push(Game.save.reserve.shift());
        Game.write(true);
        this.pendientes = (this.pendientes || []).concat(fuera.map(e => ({ kind: 'perdido', nombre: ecoName(e) })));
      }
    }
    return r;
  },
  towerStart() { return this.call('/api/tower/start', this.auth()); },
  towerEnd(date, floor, final = true) { return this.call('/api/tower/end', Object.assign(this.auth(), { date, floor, final })); },
  towerRanking() { return this.call('/api/tower/ranking'); },
  rankRanking() { return this.call('/api/rank/ranking'); },
  pvpQueue(mode, team, bet) { return this.call('/api/pvp/queue', Object.assign(this.auth(), { name: Game.save.name, mode, team: this.teamData(team), bet: bet ? this.betData(team) : undefined })); },
  pvpStatus() { return this.call('/api/pvp/status', this.auth()); },
  pvpCancel() { return this.call('/api/pvp/cancel', this.auth()); },
  pvpAccept(matchId, ok) { return this.call('/api/pvp/accept', Object.assign(this.auth(), { matchId, ok })); },
  pvpAct(matchId, step, action) { return this.call('/api/pvp/act', Object.assign(this.auth(), { matchId, step, action })); },
  pvpPoll(matchId, step) { return this.call('/api/pvp/poll', Object.assign(this.auth(), { matchId, step })); },
  async pvpEnd(matchId, winner) { const r = await this.call('/api/pvp/end', Object.assign(this.auth(), { matchId, winner })); if (r && r.rank) this.rank = r.rank; this.lastEnd = r; return r; },
  async pvpResult(matchId) { const r = await this.call('/api/pvp/result', Object.assign(this.auth(), { matchId })); if (r && r.rank) this.rank = r.rank; return r; },
  betInfo(matchId) { return this.call('/api/bet/info', Object.assign(this.auth(), { matchId })); },
  betPick(matchId, index) { return this.call('/api/bet/pick', Object.assign(this.auth(), { matchId, index })); },
  ghost(mode) { return this.call('/api/ghost', Object.assign(this.auth(), { mode })); },
  async ghostResult(win, mode) { const r = await this.call('/api/ghost/result', Object.assign(this.auth(), { win, mode })); if (r && r.rank) this.rank = r.rank; return r; },
  textoEntrega(h) {
    return h.kind === 'gana' ? '¡Te ha llegado ' + h.nombre + ', ganado en una apuesta contra ' + h.vs + '!'
      : h.kind === 'perdido' ? h.nombre + ' ya no está contigo: lo perdiste en una apuesta.'
        : h.vs + ' se quedó con tu ' + h.nombre + ' en una apuesta.';
  },
  // entregas pendientes de las apuestas
  async syncTransfers() { const r = await this.call('/api/transfers', this.auth()); return r && r.ok && r.list && r.list.length ? this.applyTransfers(r.list) : []; },
  async applyTransfers(list) {
    const hechos = [], todos = () => Game.save.team.concat(Game.save.reserve || []);
    const ya = Game.save.entregas = Game.save.entregas || [];   // entregas ya aplicadas (por si el aviso al servidor falla)
    for (const t of list) {
      if (ya.includes(t.id)) continue;
      ya.push(t.id); if (ya.length > 200) ya.splice(0, ya.length - 200);
      if (t.kind === 'gana' && t.eco) {
        const e = Object.assign(deepCopy(t.eco), { uid: uid(), hp: null, status: null, item: null });
        e.hp = calcStats(e).hp; Game.markCaught(e); Game.addEco(e);
        hechos.push({ kind: 'gana', nombre: ecoName(e), vs: t.vs });
      } else if (t.kind === 'pierde') {
        const e = todos().find(x => x.uid === t.uid);
        if (e) {
          if (e.item) Game.addItem(e.item, 1);   // el objeto que llevaba vuelve a tu mochila
          Game.save.team = Game.save.team.filter(x => x !== e); Game.save.reserve = (Game.save.reserve || []).filter(x => x !== e);
          if (!Game.save.team.length && Game.save.reserve.length) Game.save.team.push(Game.save.reserve.shift());
          hechos.push({ kind: 'pierde', nombre: ecoName(e), vs: t.vs });
        }
      }
    }
    Game.write(true);
    await this.call('/api/transfers/ack', Object.assign(this.auth(), { ids: list.map(t => t.id) }));
    return hechos;
  },
};
