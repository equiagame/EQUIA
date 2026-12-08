'use strict';
// =====================================================================
//  ENCUENTROS DE LA HISTORIA
//  Los personajes con los que hay que hablar para que la historia avance (Ivo, los aprendices y lideres
//  que cierran un gimnasio, el profesor en el archivo...) no esperan a que los encuentres: cuando llegas
//  cerca, te ven («!»), caminan hasta ti y empiezan a hablar (o a combatir, si es un combate de rival).
//  Cada encuentro pasa una sola vez por cada paso de la historia; despues vuelven a su sitio.
// =====================================================================
const ENCUENTROS = [
  // Pueblo Brote y Robledal: Ivo antes del primer gimnasio
  { map: 'pueblo', id: 'kai_p', r: 4 },
  { map: 'robledal', id: 'kai_rob', r: 6 },
  // el profesor en el archivo: el encargo y su vuelta
  { map: 'archivo', id: 'prof_a', r: 8, when: () => ST() === 20 || ST() === 22, key: () => ST() },
  // Ivo en las Galerías del Dique (combate)
  { map: 'cueva', id: 'kai2', r: 5 },
  // gimnasios cerrados por un acontecimiento
  { map: 'soto', id: 'noe_soto', r: 6, when: () => nMed() >= 2 && (!Quest.st('olvido') || (Quest.on('olvido') && Game.flag('lior_hallado'))), key: () => Quest.st('olvido') ? 'vuelta' : 'inicio' },
  { map: 'tierras', id: 'ap_arena', r: 4, when: () => nMed() >= 3 && !Quest.st('inscripciones') },
  { map: 'ruinas_honda', id: 'samira_r', r: 6, when: () => !Game.flag('samira_hallada') || (Docs.has('piedra_faro') && Game.flag('ins_a') && Game.flag('ins_b')), key: () => Game.flag('samira_hallada') ? 'vuelta' : 'inicio' },
  { map: 'piedrahonda', id: 'kai_pied', r: 6 },
  { map: 'cala', id: 'cefira_out', r: 6, when: () => nMed() >= 4 && ST() >= 71 && !Quest.st('naufragio') },
  { map: 'cala', id: 'cefira_fin', r: 7 },
  { map: 'tierras', id: 'ap_acero', r: 4, when: () => nMed() >= 5 && !Quest.st('caldera') },
  { map: 'crater', id: 'fermin_c', r: 6, when: () => !Game.flag('fermin_hallado') || Game.flag('se_quimera_caldera'), key: () => Game.flag('fermin_hallado') ? 'vuelta' : 'inicio' },
  // Ivo en el norte y en el faro
  { map: 'ladera', id: 'ivo_lad', r: 6, when: () => !Quest.st('cordada') },
  { map: 'pico', id: 'kai3', r: 5 },
  { map: 'patio', id: 'kai_f', r: 6, when: () => ST() >= 71 && ST() < 75 && nMed() >= 7 },
  { map: 'concordia', id: 'kai_con', r: 6 },
];
const Encuentros = {
  flagOf(e) { return 'enc_' + e.map + '_' + e.id + (e.key ? '_' + e.key() : ''); },
  // el encuentro que toca ahora en este mapa (si el jugador esta lo bastante cerca)
  pendiente(Wd) {
    const p = Wd.player;
    for (const e of ENCUENTROS) {
      if (e.map !== Wd.mapId) continue;
      const n = Wd.npcById(e.id); if (!n || n.moving) continue;
      const tr = n.def.trainer;
      if (tr ? Game.flag(tr.flag) : Game.flag(this.flagOf(e))) continue;
      // los rivales (combates) solo vienen a por ti si acabas de llegar a la zona desde otro sitio: no al cargar la
      // partida, ni al reaparecer tras perder, ni al curarte en una casa del mismo pueblo (asi puedes prepararte)
      if (tr && this.armado !== Wd.mapId) continue;
      if (e.when && !e.when()) continue;
      if (Math.abs(n.x - p.x) + Math.abs(n.y - p.y) > e.r) continue;
      // que no te «vea» a traves de una pared: tiene que poder llegar hasta ti por un camino corto
      const path = typeof rutaNpc === 'function' ? rutaNpc(Wd, n) : [];
      if (!path || path.length > e.r + 2) continue;
      return { e, n, path };
    }
    return null;
  },
  async run(Wd, e, n) {
    const p = Wd.player, tr = n.def.trainer;
    if (!tr) Game.setFlag(this.flagOf(e));
    n.emote = { t: 0 }; sfx('encounter'); await wait(0.7);
    const path = (typeof rutaNpc === 'function' && rutaNpc(Wd, n)) || [];   // se recalcula: el jugador no se mueve, pero por si acaso
    for (const d of path) await Wd.moveNpc(n, d);
    const dx = p.x - n.x, dy = p.y - n.y;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[n.dir];
    if (tr) { await Wd.trainerBattle(n, false); if (!Game.flag(tr.flag)) this.armado = null; }   // si pierdes, no vuelve a buscarte hasta que salgas y regreses
    else await Wd.talkTo(n);
    // vuelve a su sitio (si sigue en el mapa)
    if (Wd.npcs.includes(n) && path.length) {
      const back = { up: 'down', down: 'up', left: 'right', right: 'left' };
      for (const d of path.slice().reverse()) {
        const [ax, ay] = DIRS[back[d]];
        if (Wd.blocked(n.x + ax, n.y + ay, n)) break;
        await Wd.moveNpc(n, back[d]);
      }
      n.dir = n.def.dir || 'down';
    }
    Game.write(true);
  },
};
// zona "armada": a la que acabas de llegar andando (o volando) desde otra zona distinta
Encuentros.armado = null;
(function () {
  let porWarp = false;
  const wp = World.warp, ld = World.load;
  World.warp = function (...a) { porWarp = true; return wp.apply(this, a); };
  World.load = function (id, ...a) {
    const prev = this.mapId, r = ld.call(this, id, ...a);
    if (porWarp && typeof nodeOf === 'function' && nodeOf(prev) !== nodeOf(id)) Encuentros.armado = id;
    else if (!porWarp) Encuentros.armado = null;          // cargar partida o reaparecer tras perder
    porWarp = false;
    return r;
  };
})();
(function () {
  let t = 0;
  const up = World.update;
  World.update = function (dt) {
    up.call(this, dt);
    t += dt; if (t < 0.15) return; t = 0;
    const p = this.player;
    if (!this.map || !p || this.busy || p.moving || Fade.a || Scenes.top() !== this) return;
    if ((this.map.warps || []).some(w => w.x === p.x && w.y === p.y)) return;
    const f = Encuentros.pendiente(this);
    if (f) this.runScript(() => Encuentros.run(this, f.e, f.n));
  };
})();
