'use strict';
// =====================================================================
//  Mundo: mapa, jugador, NPCs, entrenadores, encuentros, scripts
// =====================================================================
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const World = {
  map: null, mapId: null, w: 0, h: 0, npcs: [], player: null, cam: { x: 0, y: 0 },
  busy: 0, banner: null, stepCount: 0,
  // acompanantes que te siguen de la mano (rescate, prologo): { img | pal | eco, name }
  followers: [],
  setFollowers(list) { const p = this.player; this.followers = list.map(f => Object.assign({ x: p.x, y: p.y, px: p.px, py: p.py, dir: p.dir, moving: false, anim: 0 }, f)); },
  addFollower(f) { const last = this.followers[this.followers.length - 1] || this.player; this.followers.push(Object.assign({ x: last.x, y: last.y, px: last.x * TS, py: last.y * TS, dir: last.dir, moving: false, anim: 0 }, f)); },
  stepFollowers(ox, oy) { // cada uno ocupa la casilla del anterior
    for (let i = this.followers.length - 1; i >= 0; i--) {
      const f = this.followers[i], prev = i === 0 ? { x: ox, y: oy } : this.followers[i - 1];
      if (f.x === prev.x && f.y === prev.y) continue;
      f.dir = prev.x > f.x ? 'right' : prev.x < f.x ? 'left' : prev.y > f.y ? 'down' : 'up';
      f.tx = prev.x; f.ty = prev.y; f.moving = true;
    }
  },
  // ------------------------------------------------ carga
  load(id, x, y, dir) {
    const m = MAPS[id];
    this.map = m; this.mapId = id;
    this.h = m.rows.length; this.w = Math.max(...m.rows.map(r => r.length));
    this.tiles = m.rows.map(r => r.padEnd(this.w, r[r.length - 1] || ' ').split(''));
    this.atlas = Tiles.build(m.theme);
    if (m.render) Biomas.curId = null;   // se vuelve a preparar (desde la cache) al dibujar
    this.refreshDyn();
    this.player = { x, y, px: x * TS, py: y * TS, dir: dir || 'down', moving: false, frame: 0, anim: 0, pal: Game.lookPal() };
    // si la casilla guardada ya no se puede pisar (el mapa ha cambiado), busca la libre mas cercana
    if (SOLID.has(this.tileAt(x, y))) {
      const q = [[x, y]], seen = new Set([x + ',' + y]);
      while (q.length) {
        const [cx, cy] = q.shift();
        if (!SOLID.has(this.tileAt(cx, cy)) && this.tileAt(cx, cy) !== ' ') { x = cx; y = cy; Object.assign(this.player, { x, y, px: x * TS, py: y * TS }); break; }
        for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const nx = cx + dx, ny = cy + dy, k = nx + ',' + ny; if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h && !seen.has(k)) { seen.add(k); q.push([nx, ny]); } }
      }
      Game.save.x = x; Game.save.y = y;
    }
    this.followers.forEach(f => { f.x = x; f.y = y; f.px = x * TS; f.py = y * TS; f.moving = false; });
    this.refreshNpcs();
    Game.save.map = id; Game.save.x = x; Game.save.y = y; Game.save.dir = this.player.dir;
    this.banner = { t: 0, text: m.name };
    Music.play(m.music);
    this.updateCam(true);
  },
  refreshDyn() {
    const m = this.map; if (!m.dyn) return;
    m.dyn.forEach(d => { this.tiles[d.y][d.x] = d.cond() ? d.tile : m.rows[d.y][d.x]; });
  },
  refreshNpcs() {
    const old = {}; (this.npcs || []).forEach(n => old[n.id] = n);
    this.npcs = (this.map.npcs || []).filter(d => (!d.cond || d.cond()) && !(d.kind === 'item' && Game.flag(d.flag))).map(d => {
      const o = old[d.id] && this.npcs.includes(old[d.id]) ? old[d.id] : null;
      if (o && o.def === d) return o;
      return { def: d, id: d.id, x: d.x, y: d.y, px: d.x * TS, py: d.y * TS, dir: d.dir || 'down', hx: d.x, hy: d.y, moving: false, frame: 0, anim: 0, wt: 1 + Math.random() * 3, emote: null };
    });
  },
  npcById(id) { return this.npcs.find(n => n.id === id); },
  tileAt(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return ' '; return this.tiles[y][x]; },
  blocked(x, y, self) {
    const t = this.tileAt(x, y);
    if (SOLID.has(t)) return true;
    if (this.npcs.some(n => n !== self && ((n.x === x && n.y === y) || (n.moving && n.tx === x && n.ty === y)))) return true;
    const p = this.player; if (self && p && ((p.x === x && p.y === y) || (p.moving && p.tx === x && p.ty === y))) return true;
    return false;
  },
  // ------------------------------------------------ escena
  enter() { },
  resume() { this.player.pal = Game.lookPal(); },
  update(dt) {
    if (this.banner) { this.banner.t += dt; if (this.banner.t > 2.6) this.banner = null; }
    Particles.update(dt);
    if (this.map.render === 'biomas' && Biomas.cur && Biomas.curId === this.mapId) Biomas.update(dt, this);
    this.npcs.forEach(n => this.updateNpc(n, dt));
    const p = this.player;
    // reloj de la animacion de caminar (sin cortes entre casilla y casilla)
    if (p.moving) { p.walkT = (p.walkT || 0) + dt * (Input.held('run') ? 1.5 : 1); p.idleT = 0; }
    else { p.idleT = (p.idleT || 0) + dt; if (p.idleT > 0.12) p.walkT = null; }
    const spd = Input.held('run') ? 8.5 : 4.6;
    this.followers.forEach(f => { if (f.moving) this.stepMove(f, dt, spd, null); });
    if (p.moving) this.stepMove(p, dt, spd, () => this.onStep());
    else if (!this.busy && !Fade.a) this.playerInput();
    this.updateCam(false);
  },
  playerInput() {
    const p = this.player;
    if ((Input.btn('b') || Input.btn('menu')) && !this.map.noMenu) { sfx('ok'); Scenes.push(new PauseMenu()); return; }
    if (Input.btn('a')) { this.interact(); return; }
    // clic del raton: caminar hacia la casilla
    let dir = null;
    for (const d of ['up', 'down', 'left', 'right']) if (Input.held(d)) dir = d;
    if (!dir && Input.mouse.down && Input.usingMouse) {
      const mx = Input.mouse.x + this.cam.x, my = Input.mouse.y + this.cam.y;
      const dx = mx - (p.px + 8), dy = my - (p.py + 8);
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      else if (Input.mouse.click) { this.interact(); return; }
    }
    if (!dir) { p.frame = 0; return; }
    if (p.dir !== dir && !p.wasMoving) { p.dir = dir; p.turnT = 0.08; return; }
    if (p.turnT > 0) { p.turnT -= 1 / 60; return; }
    p.dir = dir;
    const [dx, dy] = DIRS[dir];
    const nx = p.x + dx, ny = p.y + dy;
    if (this.blocked(nx, ny, null) || this.npcs.some(n => n.x === nx && n.y === ny)) {
      if (!p.bumpT || p.bumpT < G.time) { sfx('bump'); p.bumpT = G.time + 0.35; }
      p.frame = 0; return;
    }
    // puertas cerradas
    const door = (this.map.doors || []).find(d => d.x === nx && d.y === ny);
    if (door && (door.locked || door.shop || door.run || (door.to && door.cond && !door.cond()))) { this.useDoor(door); return; }
    p.moving = true; p.tx = nx; p.ty = ny; p.wasMoving = true;
    if (this.followers.length) this.stepFollowers(p.x, p.y);
  },
  stepMove(o, dt, speed, done) {
    const tx = o.tx * TS, ty = o.ty * TS;
    const d = speed * TS * dt;
    o.px += clamp(tx - o.px, -d, d); o.py += clamp(ty - o.py, -d, d);
    o.anim += dt * speed * 2;
    if (o.px === tx && o.py === ty) {
      o.x = o.tx; o.y = o.ty; o.moving = false; o.step = (o.step || 0) + 1;
      done && done();
    }
  },
  async onStep() {
    const p = this.player;
    Game.save.x = p.x; Game.save.y = p.y; Game.save.dir = p.dir;
    this.stepCount++;
    if (!['up', 'down', 'left', 'right'].some(d => Input.held(d))) p.wasMoving = false;
    // warps y puertas
    const w = (this.map.warps || []).find(w => w.x === p.x && w.y === p.y && (!w.cond || w.cond()));
    if (w) { this.warp(w.to, w.tx, w.ty, w.dir); return; }
    const door = (this.map.doors || []).find(d => d.x === p.x && d.y === p.y);
    if (door && door.to && (!door.cond || door.cond())) { sfx('door'); this.warp(door.to, door.tx, door.ty, door.dir); return; }
    // disparadores
    const tr = (this.map.triggers || []).find(t => p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h && (!t.cond || t.cond()));
    if (tr) { await this.runScript(() => tr.run()); return; }
    // entrenadores que te ven
    for (const n of this.npcs) if (n.def.trainer && !Game.flag(n.def.trainer.flag) && this.sees(n)) { await this.runScript(() => this.trainerBattle(n, true)); return; }
    // encuentros salvajes
    const enc = this.map.encounters;
    if (enc && (this.tileAt(p.x, p.y) === ',' || enc.any) && Math.random() < enc.rate * (enc.any ? 0.55 : 1) && Game.save.repel !== true) {
      await this.runScript(() => this.wildBattle());
    }
  },
  sees(n) {
    const p = this.player, [dx, dy] = DIRS[n.dir], range = n.def.trainer.sight || 4;
    for (let i = 1; i <= range; i++) {
      const x = n.x + dx * i, y = n.y + dy * i;
      if (x === p.x && y === p.y) return true;
      if (SOLID.has(this.tileAt(x, y)) || this.npcs.some(o => o !== n && o.x === x && o.y === y)) return false;
    }
    return false;
  },
  async runScript(fn) {
    this.busy++;
    try { await fn(); } catch (e) { console.error(e); }
    this.busy = Math.max(0, this.busy - 1);
    // tras cada escena: personajes y casillas que cambian (p. ej. la sala que abre el sello de Samira) al momento
    if (this.map) { this.refreshNpcs(); this.refreshDyn(); }
  },
  warp(to, x, y, dir) {
    this.busy++;
    fadeSwap(async () => { this.load(to, x, y, dir); Game.write(true); }, 4).then(async () => {
      this.busy = Math.max(0, this.busy - 1);
      if (this.map.onEnter) await this.runScript(() => this.map.onEnter());
    });
  },
  async useDoor(door) {
    this.busy++;
    if (door.locked) { sfx('bump'); await G.say('', [door.locked]); }
    if (door.shop) { sfx('door'); await Scenes.run(new ShopScene(door.shop)); }
    if (door.to && door.cond && !door.cond()) { sfx('bump'); await G.say('', [door.closed || 'Está cerrado.']); }
    if (door.run) { try { await door.run(); } catch (e) { console.error(e); } }
    this.busy = Math.max(0, this.busy - 1);
  },
  // ------------------------------------------------ interaccion
  interact() {
    const p = this.player, [dx, dy] = DIRS[p.dir], x = p.x + dx, y = p.y + dy;
    let n = this.npcs.find(n => n.x === x && n.y === y);
    if (!n && this.tileAt(x, y) === '8') n = this.npcs.find(o => o.x === x + dx && o.y === y + dy);   // se habla por encima del mostrador
    if (n) { this.runScript(() => this.talkTo(n)); return; }
    const sign = (this.map.signs || []).find(s => s.x === x && s.y === y);
    if (sign) { sfx('ok'); this.runScript(() => G.say('', [sign.text])); return; }
    const f = (this.map.fountains || []).find(s => s.x === x && s.y === y);
    if (f) { this.runScript(() => this.fountain()); return; }
  },
  async fountain() {
    const r = await G.ask('', 'El agua cristalina de la fuente brilla. ¿Qué quieres hacer?', ['Curar a mis ecos', 'Reserva de ecos', 'Nada']);
    if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: this.mapId, x: this.player.x, y: this.player.y }; Game.write(true); await G.say('', ['¡Tus ecos se han recuperado por completo!']); }
    if (r === 1) await Scenes.run(new ReserveScene());
  },
  async talkTo(n) {
    const d = n.def, p = this.player;
    if (d.kind === 'item') {
      sfx('coin'); Game.addItem(d.item, d.n || 1); Game.setFlag(d.flag);
      this.npcs = this.npcs.filter(o => o !== n);
      await G.say('', ['¡Has encontrado ' + (d.n > 1 ? d.n + 'x ' : '') + ITEMS[d.item].n + '!']); Game.write(true); return;
    }
    if (d.kind === 'crystal') {
      const r = await G.ask('', 'Un cristal de curación emite una luz cálida. ¿Curar a tu equipo?', ['Sí', 'No']);
      if (r === 0) { Game.healAll(); sfx('heal'); Game.save.lastHeal = { map: this.mapId, x: p.x, y: p.y }; Game.write(true); Particles.burst(n.px + 8 - this.cam.x, n.py - this.cam.y, 20, ['#7cf29a', '#ffffff'], { speed: 50 }); await G.say('', ['¡Tus ecos se han recuperado!']); }
      return;
    }
    if (d.kind === 'legend') return Story.legend(n);
    if (d.kind === 'rubble') return Story.rubble(n);
    if (d.kind === 'eco' && d.talk) return d.talk(n);
    if (d.kind === 'obj') return d.talk(n);
    n.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[p.dir];
    if (d.trainer && !Game.flag(d.trainer.flag)) return this.trainerBattle(n, false);
    if (d.trainer && Game.flag(d.trainer.flag)) return G.say(d.name, [d.trainer.after || '...']);
    if (d.talk) return d.talk(n);
    return G.say(d.name, ['...']);
  },
  async trainerBattle(n, spotted) {
    const t = n.def.trainer, p = this.player;
    if (spotted) {
      n.emote = { t: 0 }; sfx('encounter');
      await wait(0.7);
      // caminar hasta el jugador
      const [dx, dy] = DIRS[n.dir];
      while (Math.abs(n.x + dx - p.x) + Math.abs(n.y + dy - p.y) > 0 && !(n.x + dx === p.x && n.y + dy === p.y)) {
        await this.moveNpc(n, n.dir);
      }
      p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[n.dir];
    }
    await G.say(n.def.name, [t.intro]);
    const res = await this.battle({ kind: t.boss ? 'boss' : 'trainer', enemy: { name: t.name, pal: n.def.pal || PAL.aldeano, portrait: n.def.img, team: t.team(), diff: t.diff != null ? t.diff : 1, defeat: t.defeat, money: t.money }, music: t.music || (t.boss ? 'boss' : 'entrenador') });
    if (res.win) { Game.setFlag(t.flag); Game.write(true); if (t.after && t.boss) await G.say(n.def.name, [t.after]); this.refreshNpcs(); }
  },
  moveNpc(n, dir) {
    return new Promise(res => {
      n.dir = dir; const [dx, dy] = DIRS[dir];
      n.tx = n.x + dx; n.ty = n.y + dy; n.moving = true; n.onDone = res;
    });
  },
  updateNpc(n, dt) {
    if (n.emote) { n.emote.t += dt; if (n.emote.t > 1) n.emote = null; }
    if (n.moving) { this.stepMove(n, dt, n.vel || 4, () => { const f = n.onDone; n.onDone = null; f && f(); }); return; }
    if (n.def.wander && !this.busy) {
      n.wt -= dt;
      if (n.wt <= 0) {
        n.wt = 1.5 + Math.random() * 3;
        const ds = ['up', 'down', 'left', 'right'], d = ds[Math.floor(Math.random() * 4)];
        const [dx, dy] = DIRS[d], nx = n.x + dx, ny = n.y + dy;
        n.dir = d;
        if (Math.abs(nx - n.hx) + Math.abs(ny - n.hy) <= 2 && !this.blocked(nx, ny, n) && !(this.map.warps || []).some(w => w.x === nx && w.y === ny) && !(this.map.doors || []).some(w => w.x === nx && w.y === ny)) {
          n.tx = nx; n.ty = ny; n.moving = true;
        }
      }
    }
  },
  // ------------------------------------------------ combates
  async wildBattle() {
    const enc = this.map.encounters;
    // los pseudolegendarios exclusivos solo aparecen para su bando
    // mapas con varias zonas (Las Cuatro Tierras): la lista depende de donde pisas
    const src = this.map.encFor ? this.map.encFor(this.player.x, this.player.y) : enc.list;
    const list = src.filter(e => !SPECIES[e[0]].only || SPECIES[e[0]].only === Game.faction());
    const tot = list.reduce((a, e) => a + e[3], 0); let r = Math.random() * tot, pick = list[0];
    for (const e of list) { r -= e[3]; if (r <= 0) { pick = e; break; } }
    const lv = pick[1] + Math.floor(Math.random() * (pick[2] - pick[1] + 1));
    const eco = makeEco(pick[0], lv);
    await this.battle({ kind: 'wild', enemyEco: eco });
  },
  async battle(o) {
    if (!Game.teamAlive()) Game.healAll();
    const enemy = o.enemy || { team: [o.enemyEco] };
    enemy.team.forEach(e => Game.markSeen(e.species));
    sfx('encounter');
    Music.play(o.music || (o.kind === 'wild' ? 'battle' : 'battle'), { restart: true });
    await Scenes.run(new BattleTransition());
    const sc = new BattleScene({ kind: o.kind, team: Game.save.team, enemy, bg: o.bg || this.map.bg, music: o.music, exp: true,
      canCatch: o.kind === 'wild', canRun: o.kind === 'wild', playerName: Game.save.name });
    Fade.a = 1; Fade.to(0, 3);
    const res = await Scenes.run(sc);
    Fade.a = 1; Fade.to(0, 3);
    // resultado
    if (res.money) { Game.save.money += res.money; }
    if (res.caught) {
      const e = res.caught; Game.markCaught(e);
      e.hp = e.hp == null ? calcStats(e).hp : e.hp;
      Music.play(this.map.music);
      const r = await G.ask('', '¿Quieres ponerle un mote a ' + ecoName(e) + '?', ['Sí', 'No']);
      if (r === 0) { const nm = await G.nameEntry('Mote para ' + ecoName(e), ecoName(e), { preview: (c, x, y) => drawEco(c, e, x - 40, y - 40, 1) }); if (nm && nm !== ecoName(e)) e.nick = nm; }
      const where = Game.addEco(e);
      await G.say('', [where === 'team' ? ecoName(e) + ' se ha unido a tu equipo.' : 'Tu equipo está lleno (máx. ' + TEAM_MAX + '). ' + ecoName(e) + ' ha ido a la Reserva.']);
    }
    // evoluciones
    for (const e of res.evos || []) await Scenes.run(new EvolutionScene(e));
    if (!res.win && !res.ran && !res.caught && !o.noBlackout) {
      await this.blackout();
      return res;
    }
    Music.play(this.map.music);
    Game.write(true);
    return res;
  },
  async blackout() {
    const lost = Math.floor(Game.save.money * 0.1);
    Game.save.money -= lost;
    await G.say('', ['Has perdido el combate...', 'Corres a un lugar seguro para curar a tus ecos.' + (lost ? ' (Pierdes ' + lost + ' monedas)' : '')]);
    const h = Game.save.lastHeal || { map: 'pueblo', x: 15, y: 11 };
    Game.healAll();
    await fadeSwap(async () => this.load(h.map, h.x, h.y, 'down'), 2);
    Game.write(true);
  },
  // ------------------------------------------------ camara y dibujo
  updateCam(snap) {
    const p = this.player;
    const mw = this.w * TS, mh = this.h * TS;
    let cx = p.px + 8 - W / 2, cy = p.py + 8 - H / 2;
    cx = mw <= W ? (mw - W) / 2 : clamp(cx, 0, mw - W);
    cy = mh <= H ? (mh - H) / 2 : clamp(cy, 0, mh - H);
    this.cam.x = Math.round(cx); this.cam.y = Math.round(cy);
  },
  drawFollower(c, f) {
    const cam = this.cam, x = Math.round(f.px - cam.x), y = Math.round(f.py - cam.y);
    if (f.eco) { c.fillStyle = '#00000038'; c.fillRect(x + 2, y + 12, 12, 3); drawEco(c, f.eco, x - 4, y - 8 - (f.moving ? Math.floor(f.anim) % 2 : 0), 0.5, { flip: f.dir === 'left' }); return; }
    const img = f.img && npcImage(f.img, 'mapa', f.dir, f.moving ? Math.floor((f.anim || 0) * 2) % 4 : null);
    if (img) { c.fillStyle = '#00000038'; c.fillRect(x + 3, y + 13, 10, 3); drawHeroSprite(c, img, x + 8, y + 15, { scale: 0.5 }); }
    else this.drawChar(c, f, f.pal || PAL.aldeano);
  },
  drawChar(c, o, pal) {
    const sp = CharGen.get(pal);
    const moving = o.moving;
    const fr = moving ? 1 + (Math.floor(o.anim || 0) % 2) : 0;
    const frames = sp[o.dir] || sp.down;
    if (!frames[fr]) return { x: 0, y: 0 };
    const x = Math.round(o.px - this.cam.x), y = Math.round(o.py - this.cam.y - 4 - (moving && fr ? 1 : 0));
    c.fillStyle = '#00000038'; c.fillRect(x + 3, Math.round(o.py - this.cam.y) + 11, 10, 3);
    c.drawImage(frames[fr], x, y);
    return { x, y };
  },
  draw(c) {
    const cam = this.cam, at = this.atlas;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    // mapas con render de biomas (Las Cuatro Tierras)
    const R = this.map.render === 'biomas';
    if (R && !Biomas.ensure(this)) { Font.center(c, 'Cargando...', W / 2, H / 2 - 4, COL.hi, COL.shadow); return; }
    if (R) Biomas.ground(c, this);
    const x0 = Math.floor(cam.x / TS) - 1, y0 = Math.floor(cam.y / TS) - 1;
    const x1 = x0 + Math.ceil(W / TS) + 2, y1 = y0 + Math.ceil(H / TS) + 2;
    const t = G.time;
    if (!R) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      const ch = this.tiles[y][x];
      const arr = at[ch] || at['.'];
      let img;
      if (ANIM_TILES[ch] > 1) img = arr[Math.floor(t * 3 + (ch === '~' ? (x + y) * 0.0 : 0)) % arr.length];
      else img = arr[(x * 7 + y * 13 + (x * y) % 5) % arr.length];
      const dx = x * TS - cam.x, dy = y * TS - cam.y;
      c.drawImage(img, dx, dy);
      if (ch === '~') {
        c.fillStyle = '#d8f2ff';
        const nw = (xx, yy) => { const q = this.tileAt(xx, yy); return q !== '~' && q !== 'b' && q !== 'B' && q !== ' '; };
        if (nw(x, y - 1)) c.fillRect(dx, dy, TS, 1);
        if (nw(x, y + 1)) c.fillRect(dx, dy + TS - 1, TS, 1);
        if (nw(x - 1, y)) c.fillRect(dx, dy, 1, TS);
        if (nw(x + 1, y)) c.fillRect(dx + TS - 1, dy, 1, TS);
      }
    }
    // suelo dibujado a medida (salas de la Liga, palacio de Ciudad Corona...): encima del terreno, debajo de los personajes
    if (this.map.suelo) this.map.suelo(c, this);
    // entidades ordenadas por y
    // zona de vision de los entrenadores que aun esperan combate: flechas en el suelo hacia donde miran
    for (const n of this.npcs) {
      const tr = n.def.trainer; if (!tr || Game.flag(tr.flag) || n.moving) continue;
      const [dx, dy] = DIRS[n.dir], range = tr.sight || 4, px = -dy, py = dx;
      for (let i = 1; i <= range; i++) {
        const tx = n.x + dx * i, ty = n.y + dy * i;
        if (SOLID.has(this.tileAt(tx, ty)) || this.npcs.some(o => o !== n && o.x === tx && o.y === ty)) break;
        const sx = tx * TS - cam.x + 8, sy = ty * TS - cam.y + 9;
        const tri = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(sx + dx * (4 + k), sy + dy * (4 + k)); c.lineTo(sx - dx * (2 + k) + px * (4 + k), sy - dy * (2 + k) + py * (4 + k)); c.lineTo(sx - dx * (2 + k) - px * (4 + k), sy - dy * (2 + k) - py * (4 + k)); c.closePath(); c.fill(); };
        c.globalAlpha = 0.3 + 0.4 * Math.max(0, Math.sin(G.time * 3 - i * 0.9));
        tri(1, '#5a1010'); tri(0, '#ff6a4a');
      }
      c.globalAlpha = 1;
    }
    const ents = this.npcs.map(n => ({ y: n.py, n })).concat(this.followers.map(f => ({ y: f.py, f }))).concat([{ y: this.player.py + 0.1, p: true }]);
    if (R) Biomas.entities(ents, this);
    if (this.map.entidades) this.map.entidades(ents, this);   // pilares, estatuas, edificios a medida: se ordenan con los personajes
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      if (e.draw) { e.draw(c); continue; }
      if (e.p) {
        const p = this.player;
        const walkF = p.walkT != null ? Math.floor(p.walkT / 0.15) % 4 : null;   // 150 ms por fotograma
        const hasWalk = Game.save && heroHasWalk(Game.faction(), Game.save.hero);
        const hero = Game.heroImg('heroe', p.dir, hasWalk ? walkF : null);
        // prologo: juegas con Alma (su propio sprite, con caminata)
        const alma = Game.save && Game.save.st === -1 && NPC_INFO.alma && npcImage('alma', 'mapa', p.dir, walkF);
        let pos;
        if (alma) {
          const fx = p.px + 8 - cam.x, fy = p.py + 15 - cam.y;
          c.fillStyle = '#00000038'; c.fillRect(Math.round(fx) - 5, Math.round(fy) - 2, 10, 3);
          drawHeroSprite(c, alma, fx, fy, { scale: 0.5 });
          pos = { x: Math.round(p.px - cam.x), y: Math.round(p.py - cam.y) };
        } else if (hero) {
          const fx = p.px + 8 - cam.x, fy = p.py + 15 - cam.y;
          c.fillStyle = '#00000038'; c.fillRect(Math.round(fx) - 5, Math.round(fy) - 2, 10, 3);
          drawHeroSprite(c, hero, fx, fy, { bob: !hasWalk && p.moving ? Math.floor(p.anim) % 2 : 0 });
          pos = { x: Math.round(p.px - cam.x), y: Math.round(p.py - cam.y) };
        } else pos = this.drawChar(c, this.player, this.player.pal);
        if (!R && this.tileAt(this.player.x, this.player.y) === ',' && !this.player.moving) c.drawImage(at[','][0], 0, 10, 16, 6, pos.x, Math.round(this.player.py - cam.y) + 10, 16, 6);
        continue;
      }
      if (e.f) { this.drawFollower(c, e.f); continue; }
      const n = e.n, d = n.def;
      if (n.oculto) continue;   // p. ej. el legendario mientras se marcha (js/escenas_vivas.js lo dibuja)
      const x = Math.round(n.px - cam.x), y = Math.round(n.py - cam.y);
      if (x < -32 || y < -32 || x > W + 32 || y > H + 32) continue;
      if (d.kind === 'item' && d.hidden) { if ((G.time * 0.7 + n.x * 0.37 + n.y * 0.61) % 4 < 0.18) { c.fillStyle = '#fff6c0'; c.fillRect(x + 7, y + 4, 2, 2); c.fillRect(x + 6, y + 5, 4, 0.8); } continue; }   // objeto escondido: solo un destello de vez en cuando
      if (d.kind === 'item') { const b = Math.floor(G.time * 2 + n.x) % 2; c.drawImage(Icons.item('esfera'), x + 2, y + 2 - b); continue; }
      if (d.kind === 'crystal') {
        c.fillStyle = '#00000040'; c.fillRect(x + 3, y + 12, 10, 3);
        const bob = Math.sin(G.time * 3) * 1.5, T = tones('#7cf29a');
        const yy = Math.round(y - 4 + bob);
        c.fillStyle = T.outline; c.fillRect(x + 5, yy, 6, 12); c.fillRect(x + 4, yy + 2, 8, 8);
        c.fillStyle = T[1]; c.fillRect(x + 6, yy + 1, 4, 10); c.fillRect(x + 5, yy + 3, 6, 6);
        c.fillStyle = T[3]; c.fillRect(x + 6, yy + 2, 2, 4);
        if (Math.random() < 0.05) Particles.add({ x: x + 8 + cam.x * 0, y: yy, vy: -15, life: 0.8, size: 1, col: '#c8ffd8', world: true });
        continue;
      }
      if (d.kind === 'eco') { const ec = d.eco && d.eco(); if (ec) { c.fillStyle = '#00000038'; c.fillRect(x + 2, y + 12, 12, 3); drawEco(c, ec, x - 4, y - 8 + Math.round(Math.sin(G.time * 4) * 1), 0.5, { flip: n.dir === 'left' }); } continue; }
      if (d.kind === 'rubble') { c.drawImage(at['q'][0], x, y); continue; }
      if (d.kind === 'obj') { drawObjIcon(c, d.icon, x, y); continue; }
      if (d.kind === 'legend') {
        const lg = d.sp || FACTIONS[Game.faction()].legend, f = lg === 'leg_luz' ? FACTIONS.LUZ : FACTIONS.SOMBRA;
        const sp = makeEcoView(lg, 3);
        c.globalAlpha = 0.25 + Math.sin(G.time * 3) * 0.1; c.fillStyle = f.col;
        c.beginPath(); c.ellipse(x + 8, y + 12, 22, 7, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
        drawEco(c, sp, x - 16, y - 34 + Math.sin(G.time * 2) * 2, 1);
        if (Math.random() < 0.15) Particles.add({ x: x + Math.random() * 32 - 8, y: y + 10, vy: -25, life: 1, size: 1, col: f.col });
        continue;
      }
      const nwalk = n.moving ? Math.floor((n.anim || 0) * 2) % 4 : null;
      const nimg = npcImage(d.img, 'mapa', n.dir, nwalk);
      if (nimg) {
        const hasDirs = d.img && NPC_INFO[d.img] && NPC_INFO[d.img].dirs;
        if (d.ghost) c.globalAlpha = 0.45 + Math.sin(G.time * 3 + n.x) * 0.1;   // barqueros fantasma del rescate
        else { if (n.alpha != null) c.globalAlpha = n.alpha; c.fillStyle = '#00000038'; c.fillRect(x + 3, y + 13, 10, 3); }   // alpha: actores que entran o salen de escena
        drawHeroSprite(c, nimg, x + 8, y + 15, { scale: 0.5, bob: n.moving && !hasDirs ? Math.floor(n.anim || 0) % 2 : 0 });
        c.globalAlpha = 1;
      } else this.drawChar(c, n, d.pal || PAL.aldeano);
      if (n.emote) {
        const by = y - 22 - Math.min(4, n.emote.t * 20);
        drawBox(c, x + 2, by, 12, 14, 'gold'); Font.center(c, '!', x + 8, by + 3, '#ff4d5e');
      }
    }
    if (R) Biomas.post(c, this);
    Particles.draw(c);
    if (this.map.fx) this.map.fx(c, this);   // efectos propios del mapa (la lucha de los legendarios en el prologo)
    if (typeof Minimap !== 'undefined' && !(Game.save && Game.save.opts && Game.save.opts.noMinimap)) Minimap.draw(c, this);
    // banner con el nombre del mapa
    if (this.banner && Scenes.top() === this) {   // con un menu encima no se muestra (se pisaban los textos)
      const b = this.banner, k = b.t < 0.3 ? b.t / 0.3 : b.t > 2.2 ? (2.6 - b.t) / 0.4 : 1;
      const w = Font.width(b.text) + 28;
      drawBox(c, 8, Math.round(lerp(-24, 8, easeOut(clamp(k, 0, 1)))), w, 20, 'gold');
      Font.draw(c, b.text, 22, Math.round(lerp(-24, 8, easeOut(clamp(k, 0, 1)))) + 6, COL.hi, COL.shadow);
    }
  },
};
// objetos que se pueden coger en el mapa (prologo): llave, bolsa...
function drawObjIcon(c, icon, x, y) {
  const b = Math.floor(G.time * 2) % 2, yy = y + 4 - b;
  c.fillStyle = '#00000040'; c.fillRect(x + 3, y + 13, 10, 2);
  if (icon === 'llave') { c.fillStyle = '#3a2a1a'; c.fillRect(x + 3, yy + 2, 6, 6); c.fillRect(x + 8, yy + 4, 6, 2); c.fillStyle = '#ffd166'; c.fillRect(x + 4, yy + 3, 4, 4); c.fillRect(x + 8, yy + 4, 5, 1); c.fillRect(x + 11, yy + 5, 1, 2); c.fillStyle = '#3a2a1a'; c.fillRect(x + 5, yy + 4, 2, 2); }
  else if (icon === 'bolsa') { c.fillStyle = '#3a2a1a'; c.fillRect(x + 3, yy + 2, 10, 9); c.fillStyle = '#a0713f'; c.fillRect(x + 4, yy + 4, 8, 6); c.fillStyle = '#c99a5e'; c.fillRect(x + 6, yy + 2, 4, 2); }
  else if (icon === 'libro' || icon === 'diario') { const cc = icon === 'libro' ? '#8a2a2a' : '#3a5bd9'; c.fillStyle = '#1b1424'; c.fillRect(x + 3, yy + 2, 10, 9); c.fillStyle = cc; c.fillRect(x + 4, yy + 3, 8, 7); c.fillStyle = '#f4f1de'; c.fillRect(x + 11, yy + 4, 1, 5); c.fillStyle = '#ffd166'; c.fillRect(x + 6, yy + 5, 4, 1); }
  else if (icon === 'carta' || icon === 'periodico') { c.fillStyle = '#1b1424'; c.fillRect(x + 2, yy + 3, 12, 8); c.fillStyle = icon === 'carta' ? '#f4e8c8' : '#e8e8e0'; c.fillRect(x + 3, yy + 4, 10, 6); c.fillStyle = icon === 'carta' ? '#c2412f' : '#5a5a64'; if (icon === 'carta') c.fillRect(x + 7, yy + 6, 2, 2); else { c.fillRect(x + 4, yy + 5, 8, 1); c.fillRect(x + 4, yy + 7, 6, 1); } }
  else if (icon === 'foto') { c.fillStyle = '#1b1424'; c.fillRect(x + 3, yy + 2, 10, 9); c.fillStyle = '#f4f1de'; c.fillRect(x + 4, yy + 3, 8, 7); c.fillStyle = '#8a7a62'; c.fillRect(x + 5, yy + 4, 6, 4); c.fillStyle = '#5a4a3a'; c.fillRect(x + 6, yy + 5, 2, 3); c.fillRect(x + 9, yy + 5, 1, 3); }
  else if (icon === 'reliquia' || icon === 'huevo') { c.fillStyle = '#1b1424'; c.fillRect(x + 4, yy + 1, 8, 11); c.fillStyle = icon === 'huevo' ? '#f4ecd8' : '#d4af37'; c.fillRect(x + 5, yy + 2, 6, 9); c.fillStyle = icon === 'huevo' ? '#9be564' : '#fff2b0'; c.fillRect(x + 6, yy + 4, 2, 2); c.fillRect(x + 8, yy + 7, 2, 2); }
  else if (icon === 'piedra') { c.fillStyle = '#4a4458'; c.fillRect(x + 3, yy + 2, 10, 10); c.fillStyle = '#8a8498'; c.fillRect(x + 4, yy + 3, 8, 8); c.fillStyle = '#d8d0e8'; c.fillRect(x + 5, yy + 5, 6, 1); c.fillRect(x + 5, yy + 7, 4, 1); }
  else { c.fillStyle = '#ffffff'; c.fillRect(x + 6, yy + 3, 4, 4); }
  if (Math.random() < 0.04) Particles.add({ x: x + 8, y: yy, vy: -12, life: 0.6, size: 1, col: '#fff3a0' });
}
function makeEcoView(sp, stage) { const s = SPECIES[sp]; return { parts: s.parts, el: s.el, stage, sprite: s.sprite }; }

// transicion antes del combate
class BattleTransition {
  constructor() { this.t = 0; this.transparent = true; }
  update(dt) { this.t += dt; if (this.t > 0.85) Scenes.pop(); }
  draw(c) {
    const k = this.t / 0.85;
    // destellos y barras
    if (k < 0.35) { if (Math.floor(k * 20) % 2) { c.fillStyle = '#ffffffa0'; c.fillRect(0, 0, W, H); } return; }
    const kk = (k - 0.35) / 0.65;
    c.fillStyle = '#000';
    const n = 12;
    for (let i = 0; i < n; i++) {
      const h = H / n, w = W * clamp(kk * 1.6 - i * 0.05, 0, 1);
      if (i % 2) c.fillRect(0, i * h, w, h + 1); else c.fillRect(W - w, i * h, w, h + 1);
    }
  }
}
