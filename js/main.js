'use strict';
// =====================================================================
//  Partida (guardado) y bucle principal
// =====================================================================
const Game = {
  save: null,
  newSave(name, look) {
    this.save = {
      v: 1, name, look, starterUid: null, team: [], reserve: [], items: {}, money: 500,
      map: 'lab', x: 7, y: 6, dir: 'up', flags: {}, seen: {}, caught: {}, lastHeal: { map: 'lab', x: 7, y: 4 },
      tower: { date: null, best: 0, last: 0 }, online: {}, playTime: 0, created: Date.now(), st: 0, storyV: 2,
    };
  },
  load() { if (!this.save) { this.save = Store.load(); if (this.save) { this.migrate(this.save); this.migrateStory(this.save); [].concat(this.save.team || [], this.save.reserve || []).forEach(e => {
      if (e.moves && e.moves.length > MAX_MOVES) e.moves = e.moves.slice(0, MAX_MOVES);
      // estadisticas nuevas (At. Esp. y Def. Esp.): se toman de su especie
      if (e.base && e.base.spa == null && e.species && SPECIES[e.species]) e.base = Object.assign({}, SPECIES[e.species].base);
    }); } } return this.save; },
  // partidas antiguas: tipos de la tabla de 8 elementos -> tabla oficial de 15 tipos
  migrate(s) {
    if ((s.typesV || 0) >= 2) return;
    const fix = e => {
      if (!e) return;
      const S = e.species && SPECIES[e.species];
      e.el = S ? S.el : (OLD_TYPES[e.el] || e.el);
      const els = ecoEls(e);
      const bad = (e.moves || []).filter(id => { const m = MOVES[id]; return !m || (m.el !== 'NORMAL' && !els.includes(m.el)); });
      if (bad.length) {
        const keep = e.moves.filter(id => !bad.includes(id));
        const sug = autoMoves(els, e.level, e.stage, RNG(e.level * 97 + e.stage)).filter(id => !keep.includes(id));
        e.moves = keep.concat(sug).slice(0, Math.max(1, e.moves.length));
      }
    };
    (s.team || []).forEach(fix); (s.reserve || []).forEach(fix);
    s.typesV = 2;
  },
  // partidas de la historia antigua (Prisma, guardianes, Vacuo): siguen desde el capitulo 2 con su equipo y objetos
  migrateStory(s) {
    if ((s.storyV || 0) >= 2) return;
    const old = s.flags || {}, keep = {};
    for (const k in old) if (/^(it_|r_t|b_g|rf\d|c_t|l_t|p_t|intro_done$|kai1$)/.test(k)) keep[k] = old[k];
    s.flags = keep; s.storyV = 2;
    s.st = keep.intro_done ? 10 : 0;
    if (keep.intro_done) { s.map = 'pueblo'; s.x = 7; s.y = 5; s.dir = 'down'; s.lastHeal = { map: 'lab', x: 7, y: 4 }; s.storyNotice = true; }
  },
  // durante el prologo (st < 0) se juega con una partida temporal: nunca se guarda
  write(silent) { if (!this.save || this.save.st < 0) return; Store.save(this.save); },
  flag(k) { return !!(this.save && this.save.flags[k]); },
  setFlag(k, v = true) { this.save.flags[k] = v; },
  addItem(id, n = 1) { this.save.items[id] = (this.save.items[id] || 0) + n; },
  healAll() { this.save.team.forEach(healEco); },
  teamAlive() { return this.save.team.some(e => e.hp > 0); },
  markSeen(sp) { if (sp) this.save.seen[sp] = true; },
  markCaught(e) { if (e.species) { this.save.seen[e.species] = true; this.save.caught[e.species] = Math.max(this.save.caught[e.species] || 0, e.stage); } },
  addEco(e) { if (this.save.team.length < TEAM_MAX) { this.save.team.push(e); return 'team'; } this.save.reserve.push(e); return 'reserve'; },
  lookPal() { const l = (this.save && this.save.look) || {}; return { hair: l.hair || '#6b3e1f', shirt: l.shirt || '#e84a5f', skin: l.skin || '#f2c29b', pants: '#2f3a5c' }; },
  faction() { return (this.save && this.save.faction) || 'LUZ'; },
  heroImg(kind = 'heroe', dir = 'down', walk = null) { return this.save && this.save.hero ? heroImage(kind, this.faction(), this.save.hero, dir, walk) : null; },
  startWorld() {
    const s = this.save;
    Scenes.replace(World);
    World.load(s.map || 'pueblo', s.x, s.y, s.dir);
    if (World.map.onEnter) World.runScript(() => World.map.onEnter());
    if (s.storyNotice) { delete s.storyNotice; World.runScript(() => G.say('', ['La historia de EQUIA ha cambiado: ahora sigue el guion de Luz y Sombra.', 'Conservas tu equipo y tus objetos. Continúas desde el capítulo 2: ve a Puerto Ceniza, al norte del Bosque Susurro.'])); }
  },
};

// ---------------------------------------------------------------- bucle
let last = performance.now();
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  G.time += dt; G.frame++;
  if (Game.save && Scenes.top() === World) Game.save.playTime += dt;
  requestAnimationFrame(frame);
  try {
    Fade.update(dt); Shake.update(dt); updateTimers(dt); Toast.update(dt);
    if (Fade.a < 1 || Fade.target === 0) Scenes.update(dt);
  } catch (e) { console.error(e); }
  try {
    ctx.setTransform(SS, 0, 0, SS, 0, 0);   // coordenadas de 480x270 sobre un lienzo de alta resolucion
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    Scenes.draw(ctx);
    Toast.draw(ctx);
    Fade.draw(ctx);
  } catch (e) { console.error(e); ctx.restore && ctx.restore(); }
  Input.endFrame(dt);
}
addEventListener('keydown', e => { if (e.code === 'F11') { e.preventDefault(); try { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); } catch (er) { } } });
// guardar al cerrar
addEventListener('beforeunload', () => { if (Game.save && Scenes.top() === World) Game.write(true); });

SpriteImg.init();
Scenes.push(new BootScene());
requestAnimationFrame(frame);
