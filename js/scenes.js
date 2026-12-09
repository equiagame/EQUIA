'use strict';
// =====================================================================
//  Escenas: intro 3D, titulo, forja, menus, tienda, evolucion,
//           torre diaria, online, creditos
// =====================================================================

// --------------------------------------------------------------- Logo 3D voxel
const Logo3D = {
  vox: [], faces: [], built: false, buf: null, bx: null,
  build() {
    if (this.built) return;
    const text = GAME_NAME;
    const hues = [...text].map((_, i) => 350 + i * 310 / Math.max(1, text.length - 1)); // arcoiris repartido entre las letras
    const set = new Set();
    let col = 0;
    [...text].forEach((ch, li) => {
      const g = FONT_DATA[ch];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r] & (1 << (4 - c))) {
        const v = { gx: col + c, gy: r, li, hue: hues[li % hues.length] };
        this.vox.push(v); set.add(v.gx + ',' + v.gy);
      }
      col += 6;
    });
    const wcols = col - 1;
    this.wcols = wcols;
    const r = RNG(99);
    this.vox.forEach(v => {
      v.x = v.gx - wcols / 2 + 0.5; v.y = v.gy - 3; v.z = 0;
      const a = r() * Math.PI * 2, b = r() * Math.PI - Math.PI / 2, d = 50 + r() * 60;
      v.sx = Math.cos(a) * Math.cos(b) * d; v.sy = Math.sin(b) * d; v.sz = Math.sin(a) * Math.cos(b) * d - 30;
      v.delay = (v.gx / wcols) * 1.2 + r() * 0.35;
      v.spin = (r() - 0.5) * 8;
      const base = hslToHex(v.hue, 0.8, 0.56);
      v.cols = { front: base, light: hslToHex(v.hue + 10, 0.85, 0.72), dark: hslToHex(v.hue - 10, 0.75, 0.32), edge: hslToHex(v.hue - 20, 0.7, 0.18), mid: hslToHex(v.hue - 5, 0.8, 0.5) };
      // caras expuestas
      v.faces = [];
      const has = (x, y) => set.has(x + ',' + y);
      v.faces.push('f', 'b');
      if (!has(v.gx, v.gy - 1)) v.faces.push('t');
      if (!has(v.gx, v.gy + 1)) v.faces.push('d');
      if (!has(v.gx - 1, v.gy)) v.faces.push('l');
      if (!has(v.gx + 1, v.gy)) v.faces.push('r');
    });
    [this.buf, this.bx] = makeCanvas(240, 135);
    this.built = true;
  },
  // t: tiempo de ensamblaje (seg) ; opts: yaw, pitch, scale, shine (0..1), cy
  draw(c, t, opts = {}) {
    this.build();
    const x = this.bx; x.clearRect(0, 0, 240, 135);
    // nombres cortos se dibujan mas grandes para ocupar un ancho parecido
    const yaw = opts.yaw || 0, pitch = opts.pitch || 0, f = (opts.scale || 1) * 210 * Math.min(1.3, 41 / (this.wcols || 41)), dist = 62;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cxS = 120, cyS = (opts.cy || 52);
    const rot = (X, Y, Z) => { let x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy; let y1 = Y * cp - z1 * sp, z2 = Y * sp + z1 * cp; return [x1, y1, z2]; };
    const proj = (p) => { const k = f / (p[2] + dist); return [cxS + p[0] * k, cyS + p[1] * k]; };
    const quads = [];
    const D = 0.9; // profundidad
    const shineX = opts.shine != null ? lerp(-30, 30, opts.shine) : 999;
    for (const v of this.vox) {
      let k = opts.assembled ? 1 : clamp((t - v.delay) / 1.1, 0, 1);
      if (k <= 0) continue;
      const e = easeOutBack(k);
      const px = lerp(v.sx, v.x, e), py = lerp(v.sy, v.y, e), pz = lerp(v.sz, v.z, e);
      const ang = (1 - k) * v.spin;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const corner = (dx, dy, dz) => { const X = dx * ca - dz * sa, Z = dx * sa + dz * ca; return rot(px + X, py + dy, pz + Z); };
      const h = 0.5;
      const P = {
        a: corner(-h, -h, -D / 2), b: corner(h, -h, -D / 2), c: corner(h, h, -D / 2), d: corner(-h, h, -D / 2),
        e: corner(-h, -h, D / 2), f: corner(h, -h, D / 2), g: corner(h, h, D / 2), hh: corner(-h, h, D / 2),
      };
      const FACES = { f: ['a', 'b', 'c', 'd', 'front'], b: ['f', 'e', 'hh', 'g', 'dark'], t: ['e', 'f', 'b', 'a', 'light'], d: ['d', 'c', 'g', 'hh', 'dark'], l: ['e', 'a', 'd', 'hh', 'dark'], r: ['b', 'f', 'g', 'c', 'dark'] };
      const shine = Math.abs(v.x - shineX) < 2.5;
      for (const fk of v.faces) {
        const F = FACES[fk];
        const pts3 = F.slice(0, 4).map(n => P[n]);
        const pts = pts3.map(proj);
        // backface culling
        const cr = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
        if (cr <= 0) continue;
        const z = (pts3[0][2] + pts3[1][2] + pts3[2][2] + pts3[3][2]) / 4;
        let col = v.cols[F[4]];
        if (shine && fk === 'f') col = '#ffffff';
        quads.push({ z, pts, col, edge: fk === 'f' ? (shine ? '#fff6d0' : v.cols.mid) : v.cols.edge, alpha: Math.min(1, k * 3) });
      }
    }
    quads.sort((a, b) => b.z - a.z);
    for (const q of quads) {
      x.globalAlpha = q.alpha;
      x.beginPath(); x.moveTo(q.pts[0][0], q.pts[0][1]); for (let i = 1; i < 4; i++) x.lineTo(q.pts[i][0], q.pts[i][1]); x.closePath();
      x.fillStyle = q.col; x.fill(); x.strokeStyle = q.edge; x.lineWidth = 0.6; x.stroke();
    }
    x.globalAlpha = 1;
    c.drawImage(this.buf, 0, opts.y || 0, 480, 270);
  },
};

// fondo espacial con rayos de prisma
const SkyFX = {
  stars: null,
  init() { if (this.stars) return; const r = RNG(5); this.stars = Array.from({ length: 120 }, () => ({ x: r() * W, y: r() * H, z: 0.2 + r() * 0.8, tw: r() * 6 })); },
  draw(c, t, alpha = 1, rays = true) {
    this.init();
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07041a'); g.addColorStop(0.6, '#1a0f3a'); g.addColorStop(1, '#2a1050');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalAlpha = alpha;
    if (rays) {
      const cols = ['#ff4d6d', '#ff9f40', '#ffe066', '#5ee07a', '#4dc3ff', '#7b6bff', '#d96bff'];
      c.save(); c.translate(W / 2, 100);
      for (let i = 0; i < 14; i++) {
        const a = t * 0.12 + i * Math.PI * 2 / 14;
        c.globalAlpha = alpha * 0.07; c.fillStyle = cols[i % 7];
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); c.lineTo(Math.cos(a + 0.18) * 500, Math.sin(a + 0.18) * 500); c.fill();
      }
      c.restore();
    }
    for (const s of this.stars) {
      const x = (s.x - t * 6 * s.z + W * 10) % W;
      c.globalAlpha = alpha * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + s.tw))) * s.z;
      c.fillStyle = s.z > 0.8 ? '#ffffff' : '#a8b8ff';
      c.fillRect(Math.floor(x), Math.floor(s.y), s.z > 0.85 ? 2 : 1, s.z > 0.85 ? 2 : 1);
    }
    c.globalAlpha = 1;
  },
  ground(c, t) {
    // colinas en silueta
    c.fillStyle = '#120a26';
    for (let x = 0; x < W; x++) { const y = 222 + Math.sin(x * 0.02 + 1) * 8 + Math.sin(x * 0.05) * 4; c.fillRect(x, Math.floor(y), 1, H); }
    c.fillStyle = '#0b0618';
    for (let x = 0; x < W; x++) { const y = 238 + Math.sin(x * 0.03 + 3) * 5; c.fillRect(x, Math.floor(y), 1, H); }
  },
};

// --------------------------------------------------------------- Arranque
class BootScene {
  constructor() { this.t = 0; }
  update(dt) {
    this.t += dt;
    if (Input.btn('a') || Input.btn('b') || Input.mouse.click || Input.btn('menu') || Object.keys(Input.pressed).length) {
      AudioSys.unlock();
      Scenes.replace(new IntroScene());
    }
  }
  draw(c) {
    c.fillStyle = '#07041a'; c.fillRect(0, 0, W, H);
    SkyFX.draw(c, this.t, 0.5, false);
    if (Math.floor(this.t * 2) % 2 === 0) Font.center(c, 'PULSA UNA TECLA O TOCA LA PANTALLA', W / 2, 128, COL.text, COL.shadow);
    Font.center(c, 'Se recomienda jugar con sonido', W / 2, 150, COL.dim);
  }
}

// --------------------------------------------------------------- Intro 3D
class IntroScene {
  constructor() { this.t = 0; this.blips = 0; this.flashed = false; }
  enter() { Music.play('title', { restart: true }); Particles.clear(); }
  update(dt) {
    this.t += dt;
    Particles.update(dt);
    const at = this.t - 0.6;
    // sonidos de voxeles
    if (at > 0 && at < 2.6 && Math.random() < 0.5) sfx('voxel');
    if (!this.flashed && this.t > 3.9) {
      this.flashed = true; sfx('boom'); Shake.start(3, 0.4);
      Particles.burst(W / 2, 104, 80, ['#ff4d6d', '#ffe066', '#5ee07a', '#4dc3ff', '#d96bff', '#ffffff'], { speed: 220, life: 1.2, drag: 0.94 });
    }
    if (this.t > 6.2 || ((Input.btn('a') || Input.mouse.click) && this.t > 0.5)) Scenes.replace(new TitleScene(this.t > 6.2 ? 0 : 1));
  }
  draw(c) {
    SkyFX.draw(c, this.t, clamp(this.t / 0.8, 0, 1));
    SkyFX.ground(c, this.t);
    const at = this.t - 0.6;
    const k = clamp((this.t - 2.6) / 1.3, 0, 1);
    const yaw = lerp(1.25, 0, ease(k)) + (this.t > 3.9 ? Math.sin((this.t - 3.9) * 1.5) * 0.12 * Math.exp(-(this.t - 3.9)) : 0);
    const pitch = lerp(-0.5, 0.12, ease(k));
    c.save(); c.translate(Shake.x, Shake.y);
    Logo3D.draw(c, at, { yaw, pitch, scale: lerp(0.7, 1, ease(k)), shine: this.t > 4.2 ? (this.t - 4.2) / 1.2 : null });
    c.restore();
    if (this.t > 3.9 && this.t < 4.3) { c.globalAlpha = 1 - (this.t - 3.9) / 0.4; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    Particles.draw(c);
    if (this.t > 4.4) {
      const a = clamp((this.t - 4.4) / 0.6, 0, 1); c.globalAlpha = a;
      Font.center(c, 'ECOS DE LEYENDA', W / 2, 150, '#ffd166', '#5a2a00', 2);
      c.globalAlpha = 1;
    }
  }
}

// --------------------------------------------------------------- Titulo
class TitleScene {
  constructor(skipped) { this.t = skipped ? 6 : 6; this.menu = null; this.walkers = []; this.wt = 0; }
  enter() {
    Music.play('title');
    this.buildMenu();
    this.revisarNube();
  }
  resume() { Music.play('title'); this.buildMenu(); this.revisarNube(); }
  // con sesion de Google: comprueba si la partida de la nube es mas nueva (o recupera la partida en un dispositivo nuevo)
  async revisarNube() {
    if (typeof Nube === 'undefined' || !Cuenta.get() || Nube.revisado || Nube.revisando) return;
    this.nube = true;
    const m = await Nube.revisar();
    this.nube = false;
    if (m && m.length) await G.say('', m);
    if (Scenes.top() === this) this.buildMenu();
  }
  buildMenu() {
    const has = !!Store.load();
    const items = [];
    if (has) items.push({ label: 'CONTINUAR', v: 'cont' });
    items.push({ label: 'NUEVA PARTIDA', v: 'new' });
    items.push({ label: 'TORRE DEL ÉTER', v: 'tower', disabled: !has });
    items.push({ label: 'MODO ONLINE', v: 'online', disabled: !has });
    items.push({ label: 'CUENTA Y PARTIDA', v: 'cuenta', color: '#8fd3ff' });
    items.push({ label: 'OPCIONES', v: 'opts' });
    items.push({ label: 'CRÉDITOS', v: 'credits' });
    if (typeof Instalar !== 'undefined' && Instalar.ofrecer()) items.push({ label: 'INSTALAR EL JUEGO', v: 'instalar', color: '#ffd166' });
    // al volver de otra pantalla el cursor sigue donde estaba
    const prev = this.menu && this.menu.item && this.menu.item.v, start = Math.max(0, items.findIndex(it => it.v === prev));
    this.menu = new Menu(items, { x: W / 2 - 70, y: 162 - Math.max(0, items.length - 7) * 12, w: 140, rowH: 12, cancel: false, pad: 7, start });
    if (typeof Instalar !== 'undefined') Instalar.descargarTodo();
  }
  update(dt) {
    this.t += dt; this.wt -= dt;
    Particles.update(dt);
    if (this.wt <= 0) {
      this.wt = 3 + Math.random() * 4;
      const id = SPECIES_ORDER[Math.floor(Math.random() * 16)];
      const dir = Math.random() < 0.5 ? 1 : -1;
      this.walkers.push({ e: makeEcoView(id, 1 + Math.floor(Math.random() * 3)), x: dir > 0 ? -50 : W + 10, dir, sp: 18 + Math.random() * 14, ph: Math.random() * 6 });
    }
    this.walkers.forEach(w => w.x += w.dir * w.sp * dt);
    this.walkers = this.walkers.filter(w => w.x > -60 && w.x < W + 60);
    const r = this.menu.update();
    if (r && r.type === 'select') this.choose(r.item.v);
  }
  async choose(v) {
    if (v === 'cont') {
      Game.load();
      if (!Game.save.faction) { Game.save.faction = await Scenes.run(new FactionScene()); Game.write(); }
      if (!Game.save.hero) { Game.save.hero = await Scenes.run(new HeroScene(Game.save.faction)); Game.write(); }
      await fadeSwap(() => Game.startWorld());
    }
    if (v === 'new') {
      if (Store.load()) { const a = await G.ask('', '¿Empezar una partida nueva? Se borrará la partida guardada.', ['No', 'Sí, borrar']); if (a !== 1) return; }
      await fadeSwap(() => Scenes.replace(new NewGameScene()));
    }
    if ((v === 'tower' || v === 'online') && !(Game.load() && Game.save.team.length)) { await G.say('', ['Primero forja tu eco en el Modo Historia.']); return; }
    if (v === 'tower') { await fadeSwap(() => Scenes.push(new TowerScene())); }
    if (v === 'online') { await fadeSwap(() => Scenes.push(new OnlineScene())); }
    if (v === 'cuenta') Scenes.push(new CuentaScene());
    if (v === 'opts') Scenes.push(new OptionsScene());
    if (v === 'credits') { await Scenes.run(new CreditsScene()); Music.play('title'); }
    if (v === 'instalar') { await Instalar.elegir(); this.buildMenu(); }
  }
  draw(c) {
    SkyFX.draw(c, this.t);
    SkyFX.ground(c, this.t);
    this.walkers.forEach(w => { const b = Math.abs(Math.sin(this.t * 6 + w.ph)) * 2; drawEco(c, w.e, w.x, 210 - b, 1, { black: true, flip: w.dir < 0 }); });
    Logo3D.draw(c, 99, { assembled: true, yaw: Math.sin(this.t * 0.6) * 0.22, pitch: 0.12 + Math.sin(this.t * 0.4) * 0.05, scale: 0.92, cy: 44, shine: ((this.t * 0.35) % 2) });
    Font.center(c, 'ECOS DE LEYENDA', W / 2, 124, '#ffd166', '#5a2a00', 2);
    Particles.draw(c);
    this.menu.draw(c);
    Font.draw(c, 'v1.0', 6, H - 10, COL.dim);
    Font.right(c, 'Z/Enter: aceptar  X/Esc: volver', W - 6, H - 10, COL.dim);
    // sin partida: si el juego no se ha abierto con JUGAR.bat, la partida guardada esta en otra "direccion"
    if (this.nube) Font.center(c, 'Comprobando tu partida en la nube...', W / 2, 150, '#8fd3ff', COL.shadow);
    else if (typeof Instalar !== 'undefined' && Instalar.dibujar(c, 1 / 60)) { /* progreso de la descarga sin internet */ }
    else if (typeof Cuenta !== 'undefined' && Cuenta.get()) Font.draw(c, 'Cuenta de Google · nube', 6, H - 20, '#8fd3ff');
    // (solo jugando en tu PC con JUGAR.bat: en la web y en EQUIA.exe cada jugador tiene su partida y su cuenta)
    const enPC = !(typeof Instalar !== 'undefined' && Instalar.esPC) && (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
    if (enPC && !this.nube && !(typeof Cuenta !== 'undefined' && Cuenta.get()) && this.menu && !this.menu.items.some(i => i.v === 'cont')) {
      const file = location.protocol === 'file:', otra = !file && location.host !== 'localhost:8080';
      if (file || otra) {
        const msg = file ? '¿No sale tu partida? Has abierto el juego como archivo. Ábrelo con JUGAR.bat (http://localhost:8080): ahí están tu partida, la Torre y el Online.'
          : '¿No sale tu partida? Se guarda en la dirección donde jugabas, normalmente http://localhost:8080 (JUGAR.bat). Ahora estás en ' + location.host + '.';
        const lines = Font.wrap(msg, W - 40); drawBox(c, 14, 140 - lines.length * 10, W - 28, lines.length * 10 + 8, 'gold');
        lines.forEach((l, i) => Font.draw(c, l, 22, 145 - lines.length * 10 + i * 10, '#ffd166', COL.shadow));
      }
    }
  }
}

// --------------------------------------------------------------- Nueva partida
class NewGameScene {
  constructor() { this.t = 0; this.state = 'lore'; this.loreI = 0;
    this.lore = ['En el mundo de Equia viven los ECOS: criaturas que acompañan a las personas... o prefieren su libertad.', 'Hace cien años, dos ecos legendarios, Aurevía y Umbroscén, quisieron imponer sus valores el uno sobre el otro. La Luz y la Sombra se enfrentaron en una guerra.'];
    this.lore2 = ['Cien años después, los dos legendarios siguen dormidos.', 'En el tranquilo Pueblo Brote empieza una nueva historia...', 'La tuya.'];
    this.look = { hair: 1, shirt: 0, skin: 1 };
  }
  enter() { Music.play('town'); this.go(); }
  async go() {
    // lore
    for (this.loreI = 0; this.loreI < this.lore.length; this.loreI++) { this.lt = 0; await new Promise(r => this.next = r); if (this.skip) break; }
    // prologo jugable: la ultima noche de la guerra
    this.state = 'prologo';
    await Story.runPrologue();
    Music.play('town');
    this.state = 'lore'; this.skip = false; this.lore = this.lore2;
    for (this.loreI = 0; this.loreI < this.lore.length; this.loreI++) { this.lt = 0; await new Promise(r => this.next = r); if (this.skip) break; }
    this.state = 'name';
    const name = await G.nameEntry('¿Cómo te llamas?', '', { max: 10 });
    this.name = name;
    this.state = 'faction';
    const faction = await Scenes.run(new FactionScene());
    const hero = await Scenes.run(new HeroScene(faction));
    const fp = FACTIONS[faction].pal;
    Game.newSave(name, { hair: hero === 'chica' ? '#3a2418' : '#2b1d14', shirt: fp.shirt, skin: '#d9a066' });
    Game.save.faction = faction; Game.save.hero = hero;
    Game.write();
    await fadeSwap(() => { Scenes.replace(World); World.load('lab', 7, 6, 'up'); }, 1.5);
    if (World.map.onEnter) World.runScript(() => World.map.onEnter());
  }
  update(dt) {
    this.t += dt; this.lt = (this.lt || 0) + dt;
    if (this.state === 'lore' && this.lt > 0.4 && (Input.btn('a') || Input.mouse.click || this.lt > 6)) { sfx('cursor'); this.next && this.next(); }
    if (this.state === 'lore' && Input.btn('b')) { this.skip = true; this.next && this.next(); }
  }
  draw(c) {
    SkyFX.draw(c, this.t, 0.7);
    if (this.state === 'lore') {
      const a = clamp(this.lt / 0.6, 0, 1); c.globalAlpha = a;
      const lines = Font.wrap(this.lore[this.loreI], 380);
      lines.forEach((l, i) => Font.center(c, l, W / 2, 120 + i * 14 - lines.length * 7, COL.text, COL.shadow));
      c.globalAlpha = 1;
      Font.right(c, 'Z: seguir · X: saltar', W - 8, H - 12, COL.dim);
    }
  }
}
// --------------------------------------------------------------- elegir bando
class FactionScene {
  constructor() { this.sel = 0; this.t = 0; this.keys = ['LUZ', 'SOMBRA']; this.busy = false; this.k = 0; }
  enter() { Music.play('tower'); }
  async update(dt) {
    this.t += dt; this.k = lerp(this.k, this.sel, 0.18);
    Particles.update(dt);
    if (Math.random() < 0.5) {
      Particles.add({ x: Math.random() * W / 2, y: H + 4, vy: -30 - Math.random() * 30, vx: (Math.random() - 0.5) * 10, life: 3, size: 1 + Math.floor(Math.random() * 2), col: Math.random() < 0.5 ? '#fff3a0' : '#ffffff' });
      Particles.add({ x: W / 2 + Math.random() * W / 2, y: -4, vy: 20 + Math.random() * 20, vx: (Math.random() - 0.5) * 10, life: 3.5, size: 1 + Math.floor(Math.random() * 2), col: Math.random() < 0.5 ? '#c9a8ff' : '#6a4fb0' });
    }
    if (this.busy) return;
    if (Input.rep('left') && this.sel !== 0) { this.sel = 0; sfx('cursor'); }
    if (Input.rep('right') && this.sel !== 1) { this.sel = 1; sfx('cursor'); }
    let ok = Input.btn('a');
    if (Input.mouse.click) { const s = Input.mouse.x < W / 2 ? 0 : 1; if (s === this.sel) ok = true; else { this.sel = s; sfx('cursor'); } }
    if (!ok) return;
    sfx('ok'); this.busy = true;
    const f = FACTIONS[this.keys[this.sel]];
    const r = await G.ask('', '¿Unirte ' + f.ala + '? No podrás cambiar de bando durante la historia.', ['¡Sí!', 'Pensarlo mejor']);
    this.busy = false;
    if (r === 0) { sfx(this.sel === 0 ? 'fx_LUZ' : 'fx_SOMBRA'); Scenes.pop(this.keys[this.sel]); }
  }
  drawSide(c, i) {
    const key = this.keys[i], f = FACTIONS[key], x0 = i * W / 2, cx = x0 + W / 4;
    const active = this.sel === i;
    // fondo
    const g = c.createLinearGradient(0, 0, 0, H);
    if (i === 0) { g.addColorStop(0, '#ffe9a8'); g.addColorStop(0.55, '#f2a65a'); g.addColorStop(1, '#8a4a20'); }
    else { g.addColorStop(0, '#05030f'); g.addColorStop(0.55, '#2a1650'); g.addColorStop(1, '#4a2a7a'); }
    c.fillStyle = g; c.fillRect(x0, 0, W / 2, H);
    c.save(); c.beginPath(); c.rect(x0, 0, W / 2, H); c.clip();
    if (i === 0) {
      // sol con rayos
      c.save(); c.translate(cx, 70);
      for (let r = 0; r < 12; r++) { const a = this.t * 0.3 + r * Math.PI / 6; c.globalAlpha = 0.18; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 200, Math.sin(a) * 200); c.lineTo(Math.cos(a + 0.15) * 200, Math.sin(a + 0.15) * 200); c.fill(); }
      c.globalAlpha = 1; c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffd166'; c.beginPath(); c.arc(0, 0, 21, 0, Math.PI * 2); c.fill();
      c.restore();
    } else {
      // luna y estrellas
      for (let s = 0; s < 40; s++) { const sx = x0 + (s * 53) % (W / 2), sy = (s * 37) % 150; c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(this.t * 2 + s)); c.fillStyle = '#ffffff'; c.fillRect(sx, sy, 1, 1); }
      c.globalAlpha = 1; c.fillStyle = '#e8e0ff'; c.beginPath(); c.arc(cx, 70, 24, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#05030f'; c.beginPath(); c.arc(cx + 10, 64, 21, 0, Math.PI * 2); c.fill();
    }
    // silueta del legendario
    const leg = makeEcoView(f.legend, 3);
    const bob = Math.sin(this.t * 2 + i * 3) * 3;
    c.globalAlpha = active ? 0.95 : 0.5;
    drawEco(c, leg, cx - 48, 52 + bob, 2, { black: true });
    c.globalAlpha = 1;
    c.restore();
    // textos
    drawBox(c, x0 + 12, 158, W / 2 - 24, 100, i === 0 ? 'gold' : 'dark');
    Font.center(c, f.n.toUpperCase(), cx, 166, i === 0 ? '#ffe9a8' : '#d8c4ff', COL.shadow);
    const dl = Font.wrap(f.desc, W / 2 - 40);
    // interlineado de 9 para que descripcion + lema quepan sin pisar la linea del lider
    dl.forEach((l, k) => Font.center(c, l, cx, 179 + k * 9, COL.text, COL.shadow));
    const ml = Font.wrap('"' + f.motto + '"', W / 2 - 40);
    ml.forEach((l, k) => Font.center(c, l, cx, 182 + dl.length * 9 + k * 9, i === 0 ? '#ffe9a8' : '#c9b8ff', COL.shadow));
    Font.center(c, 'Líder: ' + f.leader + ' · Legendario: ' + SPECIES[f.legend].names[2], cx, Math.max(243, 184 + (dl.length + ml.length) * 9), f.col, COL.shadow);
    if (!active) { c.fillStyle = '#00000088'; c.fillRect(x0, 0, W / 2, H); }
  }
  draw(c) {
    this.drawSide(c, 0); this.drawSide(c, 1);
    Particles.draw(c);
    // separador brillante
    c.fillStyle = '#ffffff'; c.fillRect(W / 2 - 1, 0, 2, H);
    Font.center(c, 'ELIGE TU BANDO', W / 2, 8, '#ffffff', COL.shadow, 2);
    const ax = lerp(W / 4, W * 3 / 4, this.k);
    Font.center(c, '▼', ax, 30 + Math.floor(this.t * 4) % 2, '#ffffff', COL.shadow);
    Font.center(c, '< >  elegir   ·   Z  confirmar', W / 2, H - 9, '#ffffff', COL.shadow);
  }
}

// --------------------------------------------------------------- elegir protagonista (segun el bando)
class HeroScene {
  constructor(faction) { this.f = faction || 'LUZ'; this.sel = 0; this.t = 0; this.k = 0; this.busy = false; this.opts = ['chico', 'chica']; }
  async update(dt) {
    this.t += dt; this.k = lerp(this.k, this.sel, 0.2);
    Particles.update(dt);
    if (Math.random() < 0.3) Particles.add({ x: Math.random() * W, y: H + 2, vy: -20 - Math.random() * 25, life: 3, size: 1, col: this.f === 'LUZ' ? '#ffe9a8' : '#c9a8ff' });
    if (this.busy) return;
    if (Input.rep('left') && this.sel) { this.sel = 0; sfx('cursor'); }
    if (Input.rep('right') && !this.sel) { this.sel = 1; sfx('cursor'); }
    let ok = Input.btn('a');
    if (Input.mouse.click) { const s = Input.mouse.x < W / 2 ? 0 : 1; if (s === this.sel) ok = true; else { this.sel = s; sfx('cursor'); } }
    if (!ok) return;
    sfx('ok'); this.busy = true;
    const r = await G.ask('', '¿Jugar con ' + (this.sel ? 'la chica' : 'el chico') + ' con el traje de ' + FACTIONS[this.f].s + '?', ['¡Sí!', 'Volver']);
    this.busy = false;
    if (r === 0) Scenes.pop(this.opts[this.sel]);
  }
  draw(c) {
    const fa = FACTIONS[this.f], luz = this.f === 'LUZ';
    const g = c.createLinearGradient(0, 0, 0, H);
    if (luz) { g.addColorStop(0, '#2b241a'); g.addColorStop(1, '#4a3418'); } else { g.addColorStop(0, '#0d0820'); g.addColorStop(1, '#2a1650'); }
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    Particles.draw(c);
    Font.center(c, 'ELIGE TU PROTAGONISTA', W / 2, 8, '#ffffff', COL.shadow, 2);
    Font.center(c, luz ? 'Con el traje de la Orden de la Luz' : 'Con el traje del Clan de la Sombra', W / 2, 28, fa.col, COL.shadow);
    for (let i = 0; i < 2; i++) {
      const x = 40 + i * 210, sel = i === this.sel, y0 = 40;
      drawBox(c, x, y0, 190, 204, sel ? (luz ? 'gold' : 'dark') : 'clear');
      const img = heroImage('retrato', this.f, this.opts[i]), sm = heroImage('heroe', this.f, this.opts[i]);
      if (img) {
        const h = 178, w = img.width * h / img.height, bob = sel ? Math.sin(this.t * 2.5) * 2 : 0;
        c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalAlpha = sel ? 1 : 0.45;
        c.drawImage(img, Math.round(x + 70 - w / 2), Math.round(y0 + 8 + bob), w, h); c.restore();
      } else Font.center(c, '(cargando...)', x + 70, y0 + 90, COL.dim);
      if (sm) {
        // gira mostrando sus cuatro vistas
        const dirs = ['down', 'left', 'up', 'right'], d = sel ? dirs[Math.floor(this.t * 1.2) % 4] : 'down';
        const smd = heroImage('heroe', this.f, this.opts[i], d, sel ? Math.floor(this.t / 0.15) % 4 : null) || sm;
        c.globalAlpha = sel ? 1 : 0.45; drawHeroSprite(c, smd, x + 145, y0 + 128, { scale: 1 }); c.globalAlpha = 1;
      }
      Font.center(c, i ? 'Chica' : 'Chico', x + 145, y0 + 146, sel ? '#ffffff' : COL.dim, COL.shadow, 2);
      Font.center(c, 'Traje de ' + fa.s, x + 145, y0 + 170, sel ? fa.col : COL.dim, COL.shadow);
    }
    Font.center(c, '< >  elegir   ·   Z  confirmar', W / 2, H - 14, '#ffffff', COL.shadow);
  }
}

class LookScene {
  constructor(look) { this.look = look; this.transparent = false;
    this.menu = new Menu([{ label: 'Pelo' }, { label: 'Ropa' }, { label: 'Piel' }, { label: '¡LISTO!' }], { x: 40, y: 70, w: 200, rowH: 22, cancel: false, pad: 12 }); }
  update(dt) {
    const keys = ['hair', 'shirt', 'skin'], lists = [HAIR_COLORS, SHIRT_COLORS, SKIN_COLORS];
    const i = this.menu.i;
    if (i < 3) {
      if (Input.rep('right')) { this.look[keys[i]] = (this.look[keys[i]] + 1) % lists[i].length; sfx('cursor'); }
      if (Input.rep('left')) { this.look[keys[i]] = (this.look[keys[i]] + lists[i].length - 1) % lists[i].length; sfx('cursor'); }
    }
    const r = this.menu.update();
    if (r && r.type === 'select') { if (r.index === 3) Scenes.pop(); else { this.look[keys[r.index]] = (this.look[keys[r.index]] + 1) % lists[r.index].length; } }
  }
  draw(c) {
    drawBgPattern(c);
    Font.center(c, 'ELIGE TU ASPECTO', W / 2, 24, COL.hi, COL.shadow, 2);
    this.menu.draw(c);
    const lists = [HAIR_COLORS, SHIRT_COLORS, SKIN_COLORS], keys = ['hair', 'shirt', 'skin'];
    for (let i = 0; i < 3; i++) { const y = 82 + i * 22; Font.draw(c, '◀'.replace('◀', '<'), 130, y, COL.dim); c.fillStyle = '#120c22'; c.fillRect(144, y - 2, 40, 12); c.fillStyle = lists[i][this.look[keys[i]]]; c.fillRect(145, y - 1, 38, 10); Font.draw(c, '>', 192, y, COL.dim); }
    const pal = { hair: HAIR_COLORS[this.look.hair], shirt: SHIRT_COLORS[this.look.shirt], skin: SKIN_COLORS[this.look.skin] };
    const sp = CharGen.get(pal);
    drawBox(c, 270, 60, 170, 140);
    const dirs = ['down', 'right', 'up', 'left'], d = dirs[Math.floor(G.time * 1.2) % 4];
    c.drawImage(sp[d][Math.floor(G.time * 5) % 3], 315, 80, 80, 80);
    Font.center(c, 'Usa ◀ ▶ para cambiar'.replace('◀', '<').replace('▶', '>'), 355, 175, COL.dim);
  }
}

// --------------------------------------------------------------- FORJA
const STAT_KEYS = STATS.map(s => [s.k, s.s]);
const STAT_COL = { hp: '#5ee07a', atk: '#ff6b6b', def: '#4dc3ff', spa: '#ff9de2', sdf: '#a8f0ff', spd: '#ffd23f' };
const STAT_MAX = 80;
// --------------------------------------------------------------- ELEGIR INICIAL (solo se personalizan los colores)
class StarterScene {
  constructor() {
    this.step = 0; this.sel = 0; this.t = 0; this.pvStage = 1; this.pvT = 0;
    this.colors = { c1: null, c2: null, c3: null }; this.row = 0; this.busy = false;
    this.animT = 0.4; this.pvAnimT = 0;
    this.steps = ['ECO', 'NOMBRE'];   // (ya no se cambian los colores del inicial)
    this.rows = [['c1', 'Color primario'], ['c2', 'Color secundario'], ['c3', 'Detalles'], ['rand', 'Aleatorio'], ['reset', 'Colores originales'], ['next', 'SIGUIENTE  >']];
  }
  enter() { Music.play('town'); }
  get sp() { return STARTER_SPECIES[this.sel]; }
  view(stage, colors) { const s = SPECIES[this.sp]; return { species: this.sp, parts: s.parts, el: s.el, stage, sprite: s.sprite, colors: colors === undefined ? this.colors : colors }; }
  origColors() { const s = SPECIES[this.sp]; return SpriteImg.slotColors(s.sprite, 1) || [s.parts.c1, s.parts.c2, EL_INFO[s.el].c]; }
  cycle(k, d) {
    const list = [null].concat(COLOR_CHOICES);
    const i = list.indexOf(this.colors[k]);
    this.colors[k] = list[(i + d + list.length) % list.length];
    sfx('cursor');
  }
  async update(dt) {
    this.t += dt; this.pvT += dt;
    // las evoluciones son sorpresa: solo se muestra la primera forma (repitiendo su animacion de entrada)
    if (this.pvT > 3.2) { this.pvT = 0; this.pvAnimT = this.t; }
    Particles.update(dt);
    if (this.busy) return;
    if (this.step === 0) {
      if (Input.rep('left') || Input.rep('right')) this.animT = this.t;
      const old = this.sel;
      if (Input.rep('left')) this.sel = (this.sel + 2) % 3;
      if (Input.rep('right')) this.sel = (this.sel + 1) % 3;
      let ok = Input.btn('a');
      if (Input.mouse.click) for (let i = 0; i < 3; i++) if (Input.hit(40 + i * 150, 50, 120, 120)) { if (this.sel === i) ok = true; else { this.sel = i; this.animT = this.t; } }
      if (old !== this.sel) { sfx('cursor'); const T = tones(EL_INFO[SPECIES[this.sp].el].c); Particles.burst(90 + this.sel * 150, 120, 14, [T[1], T[3], '#ffffff'], { speed: 60, life: 0.6 }); }
      if (ok) { sfx('ok'); this.colors = { c1: null, c2: null, c3: null }; this.finish(); }
      return;
    }
    if (this.step === 99) {   // antiguo paso de colores (desactivado)
      const n = this.rows.length, old = this.row;
      if (Input.rep('down')) this.row = (this.row + 1) % n;
      if (Input.rep('up')) this.row = (this.row + n - 1) % n;
      const k = this.rows[this.row][0];
      if (['c1', 'c2', 'c3'].includes(k)) { if (Input.rep('right')) this.cycle(k, 1); if (Input.rep('left')) this.cycle(k, -1); }
      let act = Input.btn('a');
      if (Input.usingMouse) for (let i = 0; i < n; i++) {
        const y = 52 + i * 18;
        if (Input.hit(14, y - 3, 200, 16)) {
          if (Input.mouse.moved) this.row = i;
          if (Input.mouse.click) {
            this.row = i; const kk = this.rows[i][0];
            if (['c1', 'c2', 'c3'].includes(kk) && Input.mouse.x < 150) this.cycle(kk, -1);
            else if (['c1', 'c2', 'c3'].includes(kk)) this.cycle(kk, 1);
            else act = true;
          }
        }
      }
      if (old !== this.row) sfx('cursor');
      if (Input.btn('b')) { sfx('back'); this.step = 0; return; }
      if (!act) return;
      const kk = this.rows[this.row][0];
      if (['c1', 'c2', 'c3'].includes(kk)) { if (!Input.mouse.click) this.cycle(kk, 1); }
      else if (kk === 'rand') { ['c1', 'c2', 'c3'].forEach(c => this.colors[c] = COLOR_CHOICES[R.int(COLOR_CHOICES.length)]); sfx('flash'); }
      else if (kk === 'reset') { this.colors = { c1: null, c2: null, c3: null }; sfx('back'); }
      else if (kk === 'next') { sfx('ok'); this.finish(); }
    }
  }
  async finish() {
    this.busy = true; this.step = 1;
    const sp = SPECIES[this.sp];
    const name = await G.nameEntry('Ponle nombre a tu eco', sp.names[0], { max: 10, preview: (c, x, y) => drawEco(c, this.view(1), x - 52, y - 46, 1) });
    const ok = await G.ask('', '¿Elegir a ' + name + ', eco de ' + elsText(speciesEls(this.sp, 1)) + ', como tu compañero?', ['¡Sí!', 'Elegir otro']);
    if (ok !== 0) { this.busy = false; this.step = 0; return; }
    const e = makeEco(this.sp, 5, R);
    e.starter = true;
    e.colors = Object.assign({}, this.colors);
    if (name !== sp.names[0]) e.nick = name;
    sfx('evolve'); Shake.start(2, 1.0);
    this.forging = 0;
    await wait(1.4);
    sfx('flash');
    Scenes.pop(e);
  }
  drawPedestal(c, cx, cy, el, glow) {
    const T = tones(EL_INFO[el].c);
    if (glow) { c.globalAlpha = 0.25 + Math.sin(this.t * 3) * 0.08; c.fillStyle = T[2]; c.beginPath(); c.ellipse(cx, cy + 2, 54, 12, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = T[0]; c.beginPath(); c.ellipse(cx, cy + 4, 44, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = T[1]; c.beginPath(); c.ellipse(cx, cy + 2, 44, 9, 0, 0, Math.PI * 2); c.fill();
  }
  draw(c) {
    drawBgPattern(c, '#1a1230', '#201640');
    drawBox(c, 4, 4, W - 8, 34);
    Font.draw(c, 'ELIGE TU COMPAÑERO', 14, 10, COL.hi, COL.shadow);
    let x = 14;
    this.steps.forEach((s, i) => {
      const lbl = (i + 1) + '.' + s, w = Font.width(lbl) + 8, act = i === this.step;
      c.fillStyle = act ? '#ffd166' : i < this.step ? '#3bb273' : '#3a2f6a'; c.fillRect(x, 22, w, 11);
      Font.draw(c, lbl, x + 4, 24, act ? '#3a2400' : '#ffffff');
      x += w + 6;
    });
    const sp = SPECIES[this.sp];
    if (this.step <= 1) {
      for (let i = 0; i < 3; i++) {
        const id = STARTER_SPECIES[i], s = SPECIES[id], cx = 90 + i * 150, sel = i === this.sel;
        this.drawPedestal(c, cx, 150, s.el, sel);
        const bob = sel ? Math.round(Math.sin(this.t * 4) * 3) : 0;
        const ev = { species: id, parts: s.parts, el: s.el, stage: 1, sprite: s.sprite };
        const fr = sel ? animFrame(EcoGen.sprite(ev), this.t - this.animT) : null;
        drawEco(c, ev, cx - 48, 150 - 96 + 6 + (fr == null ? bob : 0), 2, { alpha: sel ? 1 : 0.5, frame: fr });
        if (sel) Font.center(c, '▼', cx, 46 + Math.floor(this.t * 4) % 2, COL.hi, COL.shadow);
      }
      Particles.draw(c);
      drawBox(c, 10, 168, W - 20, 96);
      Font.draw(c, sp.names[0], 22, 177, COL.hi, COL.shadow, 2);
      drawElTags(c, speciesEls(this.sp, 1), 24 + Font.width(sp.names[0]) * 2 + 6, 180);
      const dl = Font.wrap(sp.desc, 210);
      dl.forEach((l, i) => Font.draw(c, l, 22, 197 + i * 10, COL.text, COL.shadow));
      const ry = 201 + dl.length * 10;
      Font.draw(c, 'Rasgo: ' + TRAITS[sp.trait].n, 22, ry, COL.accent, COL.shadow);
      Font.wrap(TRAITS[sp.trait].d, 210).forEach((l, i) => Font.draw(c, l, 22, ry + 11 + i * 10, COL.dim));
      STAT_KEYS.forEach(([k, n], i) => {
        const y = 177 + i * 9;
        Font.draw(c, n, 250, y, COL.dim);
        drawBar(c, 318, y + 1, 110, 3, sp.base[k] / STAT_MAX, STAT_COL[k]);
        Font.right(c, String(sp.base[k]), W - 22, y, COL.text);
      });
      Font.draw(c, '¿En qué evolucionará?', 250, 232, COL.dim, COL.shadow);
      Font.draw(c, '¡Es una sorpresa!', 250, 243, COL.hi, COL.shadow);
      Font.draw(c, '< > elegir   Z confirmar', 250, 254, COL.dim);
      return;
    }
    // paso de colores
    drawBox(c, 10, 44, 214, 120);
    const orig = this.origColors();
    this.rows.forEach(([k, n], i) => {
      const y = 52 + i * 18, sel = i === this.row;
      if (sel) drawCursor(c, 14, y);
      Font.draw(c, n, 24, y, sel ? COL.hi : k === 'next' ? COL.good : COL.text, COL.shadow);
      if (['c1', 'c2', 'c3'].includes(k)) {
        const v = this.colors[k], show = v || orig[i];
        Font.draw(c, '<', 128, y, sel ? COL.hi : '#5d4f96');
        c.fillStyle = '#120c22'; c.fillRect(138, y - 2, 60, 11);
        c.fillStyle = show || '#888'; c.fillRect(139, y - 1, 58, 9);
        if (!v) Font.center(c, 'original', 168, y, '#ffffff', '#00000080');
        Font.draw(c, '>', 203, y, sel ? COL.hi : '#5d4f96');
      }
    });
    drawBox(c, 10, 170, 214, 94);
    Font.wrap('Personaliza los colores de tu eco: el color principal del cuerpo, el secundario (vientre, manchas...) y los detalles (cuernos, cola, gemas...). ¡Los conservará cuando evolucione!', 194).forEach((l, i) => Font.draw(c, l, 20, 178 + i * 10, COL.dim));
    Font.draw(c, 'X: cambiar de eco', 20, 250, COL.dim);
    // vista previa
    const px = 232, pw = W - px - 6;
    drawBox(c, px, 44, pw, 220);
    const cx = px + pw / 2, cy = 200;
    this.drawPedestal(c, cx, cy, sp.el, true);
    const bob = Math.round(Math.sin(this.t * 3) * 2);
    const v = this.view(this.pvStage);
    const pvSpr = EcoGen.sprite(v), pvFr = animFrame(pvSpr, this.t - this.pvAnimT);
    const ps = pvSpr.image ? 2.2 : 3, ex = cx - 24 * ps, ey = cy - 48 * ps + 8 * ps / 3;
    if (this.forging != null) {
      const k = Math.floor(this.t * 12) % 2;
      drawEco(c, v, ex, ey + bob, ps, { white: k });
      if (Math.random() < 0.6) Particles.burst(cx, cy - 60, 3, ['#ffffff', EL_INFO[sp.el].c], { speed: 80 });
    } else drawEco(c, v, ex, ey + (pvFr == null ? bob : 0), ps, { frame: pvFr });
    Particles.draw(c);
    Font.center(c, sp.names[0] + ' · Nivel 5', cx, 52, COL.dim, COL.shadow);
    drawElTags(c, speciesEls(this.sp, 1), px + 12, cy + 30);
    Font.right(c, 'Evolución: ¡sorpresa!', px + pw - 10, cy + 46, COL.hi, COL.shadow);
  }
}

// selector de poderes con presupuesto (forja)
class MovePicker {
  constructor(eco, sel, x, y) {
    this.eco = eco; this.sel = sel.slice(); this.x = x; this.y = y; this.budget = FORGE_BUDGET[eco.stage - 1];
    // solo los ataques que ya ha aprendido por nivel (y los que lleva puestos)
    const els = ecoEls(eco), learned = learnedMoves(eco.species, eco.level);
    this.list = Object.values(MOVES).filter(m => m.t > 0 && (learned ? learned.includes(m.id) || eco.moves.includes(m.id) || (eco.taught || []).includes(m.id) : (els.includes(m.el) || m.el === 'NORMAL'))).sort((a, b) => (a.el === 'NORMAL') - (b.el === 'NORMAL') || a.t - b.t);
    const items = this.list.map(m => ({ id: m.id, label: m.n, draw: (c, x, y, s) => {
      const locked = m.t === 3 && eco.stage < 2, on = this.sel.includes(m.id);
      c.fillStyle = on ? '#5ee07a' : '#120c22'; c.fillRect(x, y, 7, 7); if (!on) { c.fillStyle = '#3a2f6a'; c.fillRect(x + 1, y + 1, 5, 5); }
      c.drawImage(Icons.el(m.el), x + 10, y - 1);
      Font.draw(c, Font.fit(m.n, 88), x + 21, y, locked ? COL.dim : s ? COL.hi : COL.text, COL.shadow);   // el nombre completo sale en el panel
      Font.draw(c, '★'.repeat(m.t), x + 112, y, locked ? COL.dim : '#ffd166');
      Font.right(c, m.p ? String(m.p) : '-', x + 160, y, COL.dim);
      Font.right(c, String(maxPP(eco, m.id)), x + 186, y, '#8fd3ff');
      Font.right(c, TIER_COST[m.t] + 'pt', x + 214, y, locked ? COL.dim : COL.text);
      if (locked) Font.draw(c, 'EVO', x + 220, y, COL.bad);
    } }));
    items.push({ id: '_ok', label: 'CONFIRMAR PODERES', color: COL.good });
    this.menu = new Menu(items, { x, y, w: 284, rowH: 12, maxRows: 13, pad: 8, cancel: true });
  }
  cost() { return forgeCost(this.sel); }
  update() {
    const r = this.menu.update();
    if (!r) return null;
    if (r.type === 'cancel') return 'cancel';
    const id = r.item.id;
    if (id === '_ok') {
      if (!this.sel.some(i => MOVES[i].p > 0)) { sfx('error'); Toast.show('Elige al menos un poder de ataque', COL.bad); return null; }
      return 'done';
    }
    const m = MOVES[id];
    if (this.sel.includes(id)) { this.sel = this.sel.filter(i => i !== id); return null; }
    if (m.t === 3 && this.eco.stage < 2) { sfx('error'); Toast.show('Requiere que tu eco evolucione', COL.bad); return null; }
    if (this.sel.length >= MAX_MOVES) { sfx('error'); Toast.show('Máximo 4 poderes', COL.bad); return null; }
    if (this.cost() + TIER_COST[m.t] > this.budget) { sfx('error'); Toast.show('No tienes puntos de forja suficientes', COL.bad); return null; }
    this.sel.push(id);
    return null;
  }
  draw(c) {
    this.menu.draw(c);
    const x = 300, y = 170;
    drawBox(c, x, y, W - x - 6, 96);
    Font.draw(c, 'PUNTOS DE FORJA', x + 10, y + 8, COL.hi, COL.shadow);
    for (let i = 0; i < this.budget; i++) { c.fillStyle = '#120c22'; c.fillRect(x + 10 + i * 14, y + 20, 12, 7); c.fillStyle = i < this.cost() ? '#ffd166' : '#3a2f6a'; c.fillRect(x + 11 + i * 14, y + 21, 10, 5); }
    Font.draw(c, this.cost() + ' / ' + this.budget + '   Poderes: ' + this.sel.length + '/4', x + 10, y + 32, COL.text);
    const it = this.menu.item, m = MOVES[it.id];
    if (m) {
      Font.draw(c, m.n, x + 10, y + 44, COL.hi, COL.shadow);
      Font.draw(c, CAT_INFO[moveCat(m)].n + (m.p ? ' · Pot ' + m.p : ''), x + 10, y + 55, COL.accent);
      Font.draw(c, 'Prec ' + m.acc + '% · PP ' + maxPP(this.eco, m.id), x + 10, y + 64, COL.accent);
      Font.wrap(m.d, W - x - 26).slice(0, 2).forEach((l, i) => Font.draw(c, l, x + 10, y + 76 + i * 9, COL.text));
    } else Font.wrap('Máximo 4 poderes por eco. Si se queda sin PP en todos, usará Golpe (40 de potencia). Columnas: nivel, potencia, PP y puntos de forja.', W - x - 26).forEach((l, i) => Font.draw(c, l, x + 10, y + 50 + i * 10, COL.dim));
  }
}

// forja de poderes para un eco existente
class MoveForgeScene {
  constructor(e) { this.e = e; this.picker = new MovePicker(e, e.moves.filter(id => moveAllowed(e, id)), 10, 44); }
  update() {
    const r = this.picker.update();
    if (r === 'cancel') Scenes.pop(null);
    if (r === 'done') { this.e.moves = this.picker.sel.slice(); sfx('save'); Scenes.pop(this.e.moves); }
  }
  draw(c) {
    drawBgPattern(c);
    drawBox(c, 4, 4, W - 8, 34);
    Font.draw(c, 'FORJA DE PODERES · ' + ecoName(this.e), 14, 11, COL.hi, COL.shadow);
    Font.draw(c, 'A: elegir/quitar  B: salir sin cambios', 14, 24, COL.dim);
    this.picker.draw(c);
    drawBox(c, 300, 44, W - 306, 122);
    drawEcoFit(c, this.e, 306, 48, W - 318, 98);
    drawElTags(c, ecoEls(this.e), 312, 150);
    Font.right(c, 'Etapa ' + this.e.stage + ' · Nv ' + this.e.level, W - 14, 11, COL.dim);   // arriba: abajo la pisaba el segundo tipo
  }
}

// --------------------------------------------------------------- menu de pausa
class PauseMenu {
  constructor() {
    this.transparent = true;
    const items = [{ label: 'EQUIPO', v: 'team' }, { label: 'MOCHILA', v: 'bag' }, { label: 'FORJA', v: 'forge' }, { label: 'ECOPEDIA', v: 'dex' }, { label: 'MEDALLAS', v: 'medals' }, { label: 'MISIONES', v: 'quests' }, { label: 'MAPA', v: 'map' }, { label: 'DIARIO', v: 'diary' }, { label: 'GUÍA', v: 'guide' }, { label: 'RESERVA', v: 'res', disabled: !World.map.town }, { label: 'GUARDAR', v: 'save' }, { label: 'OPCIONES', v: 'opts' }, { label: 'SALIR AL TÍTULO', v: 'quit' }];
    this.menu = new Menu(items, { x: W - 132, y: 8, w: 124, rowH: 14, pad: 9 });
  }
  async update() {
    if (this.busy) return;
    const r = this.menu.update(); if (!r) return;
    if (r.type === 'cancel') return Scenes.pop();
    this.busy = true;
    const v = r.item.v;
    if (v === 'team') await Scenes.run(new PartyScene());
    if (v === 'bag') await Scenes.run(new BagScene());
    if (v === 'forge') { const i = await Scenes.run(new PickEcoScene('¿Qué eco quieres forjar?')); if (i != null) await Scenes.run(new MoveForgeScene(Game.save.team[i])); }
    if (v === 'dex') await Scenes.run(new DexScene());
    if (v === 'medals') await Scenes.run(new MedalScene());
    if (v === 'guide') await Scenes.run(new GuideScene());
    if (v === 'quests') await Scenes.run(new QuestScene());
    if (v === 'map') await Scenes.run(new MapScene());
    if (v === 'diary') await Scenes.run(new DiaryScene());
    if (v === 'goal') await G.say('CAPÍTULO ' + chapterOf() + ' · ' + CHAPTERS[chapterOf()][0].toUpperCase(), [storyHint()]);
    if (v === 'res') await Scenes.run(new ReserveScene());
    if (v === 'save') { Game.write(); sfx('save'); Toast.show('Partida guardada', COL.good); }
    if (v === 'opts') await Scenes.run(new OptionsScene());
    if (v === 'quit') { const a = await G.ask('', '¿Volver al título? Se guardará la partida.', ['Sí', 'No']); if (a === 0) { Game.write(); this.busy = false; await fadeSwap(() => Scenes.replace(new TitleScene(1))); return; } }
    this.busy = false;
  }
  draw(c) {
    this.menu.draw(c);
    const s = Game.save;
    drawBox(c, 8, 8, 160, 84);
    Font.draw(c, s.name, 18, 16, COL.hi, COL.shadow);
    const fa = FACTIONS[Game.faction()];
    Font.draw(c, fa.n, 18, 77, fa.col, COL.shadow);
    Font.draw(c, 'Monedas: ' + s.money, 18, 29, COL.text, COL.shadow);
    Font.draw(c, 'Capítulo ' + chapterOf() + ' de 8', 18, 41, COL.text, COL.shadow);
    Font.draw(c, 'Ecopedia: ' + Object.keys(s.caught).length + ' capturados', 18, 53, COL.text, COL.shadow);
    const pt = Math.floor(s.playTime / 60); Font.draw(c, 'Tiempo: ' + Math.floor(pt / 60) + 'h ' + (pt % 60) + 'm', 18, 65, COL.dim, COL.shadow);
  }
}

class PickEcoScene {
  constructor(title, list) { this.transparent = true; this.list = list || Game.save.team;
    this.menu = new Menu(this.list.map(e => ({ label: ecoName(e), right: 'Nv' + e.level })), { x: W / 2 - 80, y: 70, w: 160, rowH: 14, title }); }
  update() { const r = this.menu.update(); if (!r) return; Scenes.pop(r.type === 'cancel' ? null : r.index); }
  draw(c) { c.fillStyle = '#00000080'; c.fillRect(0, 0, W, H); this.menu.draw(c); }
}

// --------------------------------------------------------------- equipo
function drawEcoCard(c, e, x, y, w, sel, extra) {
  drawBox(c, x, y, w, 52, sel ? 'gold' : 'dark');
  FondosTipo.tinte(c, ecoEls(e), x + 3, y + 3, w - 6, 46);
  drawFondoTipo(c, e, x + 3, y + 3, 44, 46);
  drawEcoFit(c, e, x + 5, y + 5, 40, 42);
  const st = calcStats(e);
  Font.draw(c, ecoName(e), x + 50, y + 8, sel ? COL.hi : COL.text, COL.shadow);
  Font.right(c, 'Nv' + e.level, x + w - 8, y + 8, COL.hi, COL.shadow);
  const els = ecoEls(e), iw = drawElIcons(c, els, x + 50, y + 20);
  Font.draw(c, els.map(t => EL_INFO[t].n).join('/'), x + 52 + iw, y + 20, EL_INFO[els[0]].c, COL.shadow);
  if (e.status) Font.draw(c, STATUS_INFO[e.status].s, x + w - 30, y + 20, STATUS_INFO[e.status].c, COL.shadow);
  const f = e.hp / st.hp;
  drawBar(c, x + 50, y + 33, w - 60, 4, f, hpColor(f));
  Font.draw(c, e.hp + '/' + st.hp, x + 50, y + 40, e.hp <= 0 ? COL.bad : COL.dim);
  if (extra) Font.right(c, extra, x + w - 8, y + 40, COL.accent);
}
// tarjeta compacta (para listas de hasta 6 ecos)
function drawEcoCardS(c, e, x, y, w, h, sel, extra) {
  drawBox(c, x, y, w, h, sel ? 'gold' : 'dark');
  FondosTipo.tinte(c, ecoEls(e), x + 3, y + 3, w - 6, h - 6);
  drawFondoTipo(c, e, x + 3, y + 3, 30, h - 6);   // fondo decorado segun su tipo
  drawEcoFit(c, e, x + 4, y + 4, 28, h - 8);   // el eco entero, sin cortarle la cabeza
  const st = calcStats(e), f = clamp(e.hp / st.hp, 0, 1);
  Font.draw(c, ecoName(e), x + 36, y + 6, sel ? COL.hi : COL.text, COL.shadow);
  if (w >= 150) Font.right(c, 'Nv' + e.level, x + w - 7, y + 6, COL.hi, COL.shadow);
  const iw = drawElIcons(c, ecoEls(e), x + 36, y + 17) - 9;
  if (e.status) Font.draw(c, STATUS_INFO[e.status].s, x + 47 + iw, y + 17, STATUS_INFO[e.status].c, COL.shadow);
  drawBar(c, x + iw + (e.status ? 66 : 48), y + 19, w - iw - (e.status ? 74 : 56), 3, f, hpColor(f));
  Font.right(c, (w >= 150 ? '' : 'Nv' + e.level + '  ') + e.hp + '/' + st.hp, x + w - 7, y + 25, e.hp <= 0 ? COL.bad : COL.dim);
  if (extra) Font.draw(c, extra, x + 36, y + 25, COL.accent, COL.shadow);
}
const PARTY_Y = k => 26 + k * 39;
class PartyScene {
  constructor() { this.i = 0; this.sub = null; }
  update() {
    const team = Game.save.team;
    if (this.sub) {
      const r = this.sub.update(); if (!r) return;
      const e = team[this.i];
      this.sub = null;
      if (r.type !== 'select') return;
      if (r.item.v === 'first' && this.i > 0) { team.splice(this.i, 1); team.unshift(e); this.i = 0; sfx('ok'); }
      if (r.item.v === 'nick') G.nameEntry('Nuevo mote', ecoName(e), { preview: (c, x, y) => drawEco(c, e, x - 40, y - 40, 1) }).then(n => { if (n) e.nick = n; });
      if (r.item.v === 'forge') Scenes.push(new MoveForgeScene(e));
      if (r.item.v === 'item') this.openHold(e);
      if (r.item.v === 'hold') {
        if (e.item) Game.addItem(e.item, 1);
        e.item = r.item.id || null;
        if (r.item.id) { Game.save.items[r.item.id]--; sfx('coin'); }
        else sfx('back');
      }
      return;
    }
    const n = team.length;
    if (Input.rep('down')) { this.i = (this.i + 1) % n; sfx('cursor'); }
    if (Input.rep('up')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
    for (let k = 0; k < n; k++) if (Input.clickIn(8, PARTY_Y(k), 170, 37)) { this.i = k; Input.mouse.click = false; this.openSub(); }
    if (Input.btn('b')) { sfx('back'); Scenes.pop(); }
    if (Input.btn('a')) this.openSub();
  }
  openSub() { sfx('ok'); this.sub = new Menu([{ label: 'Poner primero', v: 'first' }, { label: 'Cambiar mote', v: 'nick' }, { label: 'Forja de poderes', v: 'forge' }, { label: 'Objeto equipado', v: 'item' }, { label: 'Volver', v: 'back' }], { x: 100, y: Math.min(PARTY_Y(this.i) + 30, H - 86), w: 130, rowH: 13 }); }
  openHold(e) {
    const bag = Game.save.items, list = HOLDABLE.filter(id => bag[id] > 0).map(id => ({ label: ITEMS[id].n + '  x' + bag[id], v: 'hold', id }));
    if (e.item) list.push({ label: 'Quitar ' + ITEMS[e.item].n, v: 'hold', id: null });
    if (!list.length) { sfx('back'); G.say('', ['No tienes objetos que se puedan equipar (Pociones, Remedio o Tónico).']); return; }
    list.push({ label: 'Volver', v: 'back' });
    this.sub = new Menu(list, { x: 100, y: Math.min(PARTY_Y(this.i) + 30, H - 14 - list.length * 13), w: 150, rowH: 13 });
  }
  draw(c) {
    drawBgPattern(c);
    Font.draw(c, 'TU EQUIPO (' + Game.save.team.length + '/' + TEAM_MAX + ')', 10, 12, COL.hi, COL.shadow);
    const team = Game.save.team;
    team.forEach((e, k) => drawEcoCardS(c, e, 8, PARTY_Y(k), 170, 37, k === this.i));
    const e = team[this.i]; if (!e) return;
    drawEcoDetail(c, e, 186);
    if (this.sub) this.sub.draw(c);
  }
}
// ficha completa de un eco (la usan el menu Equipo y los DATOS de la Reserva): estadisticas, rasgo, objeto, EXP y poderes
function drawEcoDetail(c, e, x) {
  {
    const w = W - x - 6;
    drawBox(c, x, 8, w, 254);
    drawFondoTipo(c, e, x + 5, 12, 102, 94);   // (acaba en y=106: deja sitio a "Objeto" debajo)
    drawEcoFit(c, e, x + 9, 16, 94, 86);
    Font.draw(c, ecoName(e), x + 110, 20, COL.hi, COL.shadow, 2);
    drawElTags(c, ecoEls(e), x + 110, 42);
    Font.draw(c, 'Etapa ' + e.stage + ' · Nivel ' + e.level, x + 110, 58, COL.text, COL.shadow);
    const tr = TRAITS[typeof traitOf === 'function' ? traitOf(e) : e.trait] || TRAITS[e.trait];
    Font.draw(c, 'Rasgo: ' + tr.n, x + 110, 70, COL.accent, COL.shadow);
    Font.wrap(tr.d, w - 120).slice(0, 3).forEach((l, i) => Font.draw(c, l, x + 110, 80 + i * 9, COL.dim));
    const lo = xpTotal(e.level), hi = xpTotal(e.level + 1);
    Font.draw(c, 'EXP', x + 110, 108, COL.dim); drawBar(c, x + 130, 109, w - 142, 3, (e.xp - lo) / (hi - lo), '#5ab0ff');
    const nextEvo = nextEvoText(e);
    Font.draw(c, nextEvo, x + 110, 117, COL.dim);
    Font.draw(c, 'Objeto', x + 10, 109, COL.dim);
    Font.draw(c, e.item && ITEMS[e.item] ? ITEMS[e.item].n : 'ninguno', x + 10, 118, e.item ? '#ffd166' : COL.dim, COL.shadow);
    const st = calcStats(e);
    // 6 estadisticas en dos columnas: PS/Ataque/Defensa y Velocidad/At. Esp./Def. Esp.
    ['hp', 'atk', 'def', 'spd', 'spa', 'sdf'].forEach((k, i) => {
      const cx = x + 10 + Math.floor(i / 3) * 140, y = 128 + (i % 3) * 12;
      Font.draw(c, STAT_BY[k].s, cx, y, COL.dim);
      drawBar(c, cx + 58, y + 1, 48, 4, st[k] / (k === 'hp' ? 250 : 180), STAT_COL[k]);
      Font.right(c, String(st[k]), cx + 132, y, COL.text);
    });
    Font.draw(c, 'PODERES', x + 10, 170, COL.hi, COL.shadow);
    e.moves.slice(0, MAX_MOVES).forEach((id, i) => {
      const m = MOVES[id], y = 183 + i * 12, ci = CAT_INFO[moveCat(m)];
      c.drawImage(Icons.el(m.el), x + 10, y - 1);
      Font.draw(c, m.n, x + 22, y, COL.text);
      Font.draw(c, ci.n, x + 143, y, ci.c);   // deja sitio a los nombres largos (Tormenta del Desierto)
      Font.right(c, (m.p ? 'Pot ' + m.p : '') + '  PP ' + (m.pp ? ecoPP(e, id) + '/' + maxPP(e, id) : '--'), x + w - 10, y, COL.dim);
    });
  }
}
// DATOS de un eco (desde la Reserva): la misma ficha que en el menu Equipo
class EcoDataScene {
  constructor(e) { this.e = e; this.t = 0; }
  update(dt) { this.t += dt; if (this.t > 0.15 && (Input.btn('a') || Input.btn('b') || Input.btn('menu') || Input.mouse.click)) { sfx('back'); Scenes.pop(); } }
  draw(c) {
    drawBgPattern(c);
    Font.draw(c, 'DATOS', 12, 12, COL.hi, COL.shadow);
    Font.wrap('A o B: volver', 80).forEach((l, i) => Font.draw(c, l, 12, 28 + i * 10, COL.dim));
    drawEcoDetail(c, this.e, 96);
  }
}

// --------------------------------------------------------------- mochila
class BagScene {
  constructor() { this.build(); }
  build() {
    const bag = Game.save.items;
    const list = ITEM_ORDER.filter(id => bag[id] > 0);
    this.menu = new Menu(list.length ? list.map(id => ({ id, label: ITEMS[id].n, right: 'x' + bag[id], draw: (c, x, y, s) => { c.drawImage(Icons.item(id), x, y - 2); Font.draw(c, ITEMS[id].n, x + 16, y, s ? COL.hi : COL.text, COL.shadow); Font.right(c, 'x' + bag[id], x + 180, y, COL.dim); } }))
      : [{ label: '(vacía)', disabled: true }], { x: 10, y: 30, w: 210, rowH: 15, maxRows: 12, pad: 9 });
  }
  async update() {
    if (this.busy) return;
    const r = this.menu.update(); if (!r) return;
    if (r.type === 'cancel') return Scenes.pop();
    const id = r.item.id, it = ITEMS[id]; if (!id) return;
    if (it.catch) { Toast.show('Solo se puede usar en combate', COL.bad); return; }
    this.busy = true;
    const i = await Scenes.run(new PickEcoScene('¿En quién usarlo?'));
    if (i != null) {
      const e = Game.save.team[i], st = calcStats(e);
      let ok = false;
      if (it.revive && e.hp <= 0) { e.hp = Math.floor(st.hp * it.revive); ok = true; }
      else if (it.heal && e.hp > 0 && e.hp < st.hp) { e.hp = Math.min(st.hp, e.hp + it.heal); ok = true; }
      else if (it.cure && e.status) { e.status = null; ok = true; }
      else if (it.pp && e.hp > 0 && e.moves.some(mid => MOVES[mid].pp && ecoPP(e, mid) < maxPP(e, mid))) { restorePP(e, it.pp); ok = true; }
      if (ok) { Game.save.items[id]--; sfx('heal'); Toast.show(ecoName(e) + ' se ha recuperado', COL.good); this.build(); }
      else { sfx('error'); Toast.show('No tendría ningún efecto', COL.bad); }
    }
    this.busy = false;
  }
  draw(c) {
    drawBgPattern(c);
    Font.draw(c, 'MOCHILA', 12, 12, COL.hi, COL.shadow);
    Font.right(c, 'Monedas: ' + Game.save.money, W - 12, 12, COL.hi, COL.shadow);
    this.menu.draw(c);
    const id = this.menu.item && this.menu.item.id;
    if (id) { drawBox(c, 228, 30, 244, 60); c.drawImage(Icons.item(id), 240, 42, 24, 24); Font.draw(c, ITEMS[id].n, 272, 42, COL.hi, COL.shadow); Font.wrap(ITEMS[id].d, 190).forEach((l, i) => Font.draw(c, l, 272, 56 + i * 10, COL.text)); }
    Game.save.team.forEach((e, k) => drawEcoCardS(c, e, 228 + (k % 2) * 124, 96 + Math.floor(k / 2) * 40, 120, 37, false));
  }
}

// --------------------------------------------------------------- reserva
class ReserveScene {
  constructor() { this.side = 0; this.i = 0; this.pick = null; this.sub = null; }
  get lists() { return [Game.save.team, Game.save.reserve]; }
  update() {
    const L = this.lists;
    // menu del eco elegido: Mover / Datos / Volver
    if (this.sub) {
      const r = this.sub.update(); if (!r) return;
      this.sub = null;
      if (r.type !== 'select') return;
      const e = L[this.side][this.i];
      if (r.item.v === 'mover') { this.pick = { side: this.side, i: this.i }; sfx('ok'); }
      if (r.item.v === 'datos' && e) Scenes.push(new EcoDataScene(e));
      return;
    }
    const n = this.side === 0 ? TEAM_MAX : L[1].length + 1;
    if (Input.rep('down')) { this.i = (this.i + 1) % n; sfx('cursor'); }
    if (Input.rep('up')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
    if (Input.rep('right') && this.side === 0) { this.side = 1; this.i = Math.min(this.i, L[1].length); sfx('cursor'); }
    if (Input.rep('left') && this.side === 1) { this.side = 0; this.i = Math.min(this.i, TEAM_MAX - 1); sfx('cursor'); }
    // raton
    for (let k = 0; k < TEAM_MAX; k++) if (Input.clickIn(10, 40 + k * 37, 210, 35)) { this.side = 0; this.i = k; this.select(); return; }
    const vis = this.visibleRange();
    for (let k = vis[0]; k < vis[1]; k++) if (Input.clickIn(232, 40 + (k - vis[0]) * 28, 238, 26)) { this.side = 1; this.i = k; this.select(); return; }
    if (Input.btn('a')) this.select();
    if (Input.btn('b')) { if (this.pick) { this.pick = null; sfx('back'); } else { sfx('back'); Scenes.pop(); } }
  }
  visibleRange() { const s = Math.max(0, Math.min(this.side === 1 ? this.i - 3 : 0, Game.save.reserve.length + 1 - 8)); return [s, Math.min(Game.save.reserve.length + 1, s + 8)]; }
  select() {
    const L = this.lists, cur = { side: this.side, i: this.i };
    const get = p => L[p.side][p.i];
    if (!this.pick) {
      if (!get(cur)) { sfx('error'); return; }
      sfx('ok');
      const y = this.side === 0 ? 40 + this.i * 37 + 18 : 40 + (this.i - this.visibleRange()[0]) * 28 + 14;
      this.sub = new Menu([{ label: 'Mover', v: 'mover' }, { label: 'Datos', v: 'datos' }, { label: 'Volver', v: 'back' }], { x: this.side === 0 ? 120 : 330, y: Math.min(y, H - 60), w: 110, rowH: 13 });
      return;
    }
    const a = this.pick, b = cur; this.pick = null;
    if (a.side === b.side && a.i === b.i) { sfx('back'); return; }
    const ea = get(a), eb = get(b);
    if (eb) { L[a.side][a.i] = eb; L[b.side][b.i] = ea; sfx('ok'); }
    else {
      // mover a hueco vacio
      if (a.side === 0 && L[0].length <= 1) { sfx('error'); Toast.show('Necesitas al menos 1 eco en el equipo', COL.bad); return; }
      if (b.side === 0 && L[0].length >= TEAM_MAX) { sfx('error'); return; }
      L[a.side].splice(a.i, 1); L[b.side].push(ea); sfx('ok');
    }
    Game.write(true);
  }
  draw(c) {
    drawBgPattern(c);
    Font.draw(c, 'RESERVA DE ECOS', 12, 6, COL.hi, COL.shadow);
    Font.draw(c, this.pick ? 'Elige con quién intercambiarlo (o un hueco vacío)' : 'Elige un eco para moverlo o ver sus datos', 12, 18, COL.dim);
    Font.draw(c, 'EQUIPO (' + Game.save.team.length + '/' + TEAM_MAX + ')', 14, 30, COL.text, COL.shadow);
    for (let k = 0; k < TEAM_MAX; k++) {
      const e = Game.save.team[k], sel = this.side === 0 && this.i === k, picked = this.pick && this.pick.side === 0 && this.pick.i === k;
      if (e) drawEcoCardS(c, e, 10, 40 + k * 37, 210, 35, sel || picked, picked ? 'ELEGIDO' : null);
      else { drawBox(c, 10, 40 + k * 37, 210, 35, sel ? 'gold' : 'clear'); Font.center(c, '(vacío)', 115, 54 + k * 37, COL.dim); }
    }
    Font.draw(c, 'RESERVA (' + Game.save.reserve.length + ')', 236, 30, COL.text, COL.shadow);
    const [s0, s1] = this.visibleRange();
    for (let k = s0; k < s1; k++) {
      const e = Game.save.reserve[k], y = 40 + (k - s0) * 28, sel = this.side === 1 && this.i === k, picked = this.pick && this.pick.side === 1 && this.pick.i === k;
      drawBox(c, 232, y, 238, 26, sel || picked ? 'gold' : 'dark');
      if (e) {
        FondosTipo.tinte(c, ecoEls(e), 235, y + 2, 232, 22);
        drawFondoTipo(c, e, 235, y + 2, 32, 22);
        drawEcoFit(c, e, 237, y + 3, 28, 20);
        Font.draw(c, ecoName(e), 270, y + 9, sel ? COL.hi : COL.text, COL.shadow); Font.right(c, 'Nv' + e.level, 462, y + 9, COL.dim); drawElIcons(c, ecoEls(e), 400, y + 9);
      } else Font.draw(c, '(hueco vacío)', 270, y + 9, COL.dim);
    }
    if (this.sub) this.sub.draw(c);
  }
}

// --------------------------------------------------------------- tienda
const SHOPS = {
  pueblo: () => ['esfera', 'pocion', 'remedio'],
  // tiendas de las Cuatro Tierras
  tierras: () => ['esfera', 'superesfera', 'pocion', 'superpocion', 'remedio', 'tonico', 'revivir'].concat(ST() >= 40 ? ['ultraesfera'] : []).concat(ST() >= 71 ? ['maxipocion'] : []),
  villa: () => ['esfera', 'superesfera', 'pocion', 'superpocion', 'remedio', 'tonico', 'revivir'].concat(ST() >= 40 ? ['ultraesfera'] : []).concat(ST() >= 71 ? ['maxipocion'] : []),
};
class ShopScene {
  constructor(id) { this.stock = SHOPS[id](); this.qty = 1; this.build(); }
  build() {
    this.menu = new Menu(this.stock.map(id => ({ id, draw: (c, x, y, s) => { c.drawImage(Icons.item(id), x, y - 2); Font.draw(c, ITEMS[id].n, x + 16, y, s ? COL.hi : COL.text, COL.shadow); Font.right(c, ITEMS[id].price + '$', x + 190, y, COL.hi); } })).concat([{ label: 'Salir', id: null }]), { x: 10, y: 34, w: 222, rowH: 15, pad: 9 });
  }
  enter() { this.prevMusic = Music.curName; Music.play(SONGS.tienda ? 'tienda' : 'town'); }
  exit() { if (this.prevMusic) Music.play(this.prevMusic); }   // al salir vuelve la musica de la ciudad
  async update() {
    if (this.buying) {
      if (Input.rep('right') || Input.rep('up')) { this.qty = Math.min(99, this.qty + 1); sfx('cursor'); }
      if (Input.rep('left') || Input.rep('down')) { this.qty = Math.max(1, this.qty - 1); sfx('cursor'); }
      if (Input.btn('b')) { this.buying = null; sfx('back'); }
      if (Input.btn('a') || Input.mouse.click) {
        const cost = ITEMS[this.buying].price * this.qty;
        if (Game.save.money < cost) { sfx('error'); Toast.show('No tienes suficientes monedas', COL.bad); }
        else { Game.save.money -= cost; Game.addItem(this.buying, this.qty); sfx('coin'); Toast.show('Compraste ' + this.qty + 'x ' + ITEMS[this.buying].n, COL.good); if (this.buying === 'esfera' && this.qty >= 10) { Game.addItem('superesfera', 1); Toast.show('¡Regalo: 1 Superesfera!', COL.hi); } Game.write(true); }
        this.buying = null;
      }
      return;
    }
    const r = this.menu.update(); if (!r) return;
    if (r.type === 'cancel' || !r.item.id) { Scenes.pop(); return; }
    this.buying = r.item.id; this.qty = 1;
  }
  draw(c) {
    drawBgPattern(c, '#1a2030', '#202a40');
    Font.draw(c, 'TIENDA ECO', 12, 12, COL.hi, COL.shadow, 2);
    Font.right(c, 'Monedas: ' + Game.save.money, W - 12, 14, COL.hi, COL.shadow);
    this.menu.draw(c);
    const sp = CharGen.get(PAL.tendero || PAL.aldeano).down[0];
    drawBox(c, 240, 34, 232, 90);
    c.drawImage(sp, 254, 48, 64, 64);
    Font.wrap('¡Bienvenido! Si compras 10 Esferas Eco te regalo una Superesfera.', 140).forEach((l, i) => Font.draw(c, l, 326, 50 + i * 11, COL.text));
    const id = this.buying || (this.menu.item && this.menu.item.id);
    if (id) {
      drawBox(c, 240, 130, 232, 60, 'blue');
      Font.draw(c, ITEMS[id].n + '  (tienes ' + (Game.save.items[id] || 0) + ')', 252, 140, COL.hi, COL.shadow);
      Font.wrap(ITEMS[id].d, 210).forEach((l, i) => Font.draw(c, l, 252, 154 + i * 10, COL.text));
    }
    if (this.buying) {
      drawBox(c, 240, 196, 232, 50, 'gold');
      Font.draw(c, 'Cantidad:  < ' + this.qty + ' >', 252, 206, '#ffffff', COL.shadow);
      Font.draw(c, 'Total: ' + ITEMS[this.buying].price * this.qty + ' monedas   A: comprar', 252, 222, COL.hi, COL.shadow);
    }
  }
}

// --------------------------------------------------------------- evolucion
class EvolutionScene {
  constructor(e) { this.e = e; this.t = 0; this.phase = 0; this.oldStage = e.stage; this.oldName = ecoName(e);
    const sp = e.species && SPECIES[e.species];
    this.newStage = sp && sp.forms === 2 ? 3 : Math.min(3, e.stage + 1); // las lineas de 2 formas saltan a su forma final
  }
  enter() { Music.stop(0.2); this.run(); }
  async run() {
    await G.say('', ['¿Qué? ¡' + this.oldName + ' está evolucionando!']);
    Music.play('evolve', { restart: true });
    sfx('evolve');
    this.phase = 1; this.t = 0;
    await wait(4.2);
    this.phase = 2; this.e.stage = this.newStage; sfx('flash'); Shake.start(3, 0.4);
    Particles.burst(W / 2, 110, 70, ['#ffffff', '#ffd166', EL_INFO[this.e.el].c], { speed: 160, life: 1.2 });
    const st = calcStats(this.e); this.e.hp = Math.min(st.hp, this.e.hp + Math.floor(st.hp * 0.25));
    await wait(0.8);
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
    // por si sube varias etapas
    Game.markCaught(this.e);
    Scenes.pop();
  }
  update(dt) { this.t += dt; Particles.update(dt); if (this.phase === 1 && Math.random() < 0.4) Particles.add({ x: W / 2 + (Math.random() - 0.5) * 160, y: 200, vy: -60 - Math.random() * 60, life: 1.4, size: 2, col: Math.random() < 0.5 ? '#ffffff' : EL_INFO[this.e.el].c }); }
  draw(c) {
    SkyFX.draw(c, this.t, 0.8);
    const cx = W / 2, by = 196;
    let stage = this.e.stage, sil = false;
    if (this.phase === 1) {
      const f = 1.5 + this.t * this.t * 1.4;
      stage = Math.floor(this.t * f) % 2 ? this.newStage : this.oldStage; sil = true;
    }
    const e = { parts: this.e.parts, el: this.e.el, stage, species: this.e.species, colors: this.e.colors, sprite: this.e.sprite };
    const sc = 3;
    c.fillStyle = '#00000050'; c.beginPath(); c.ellipse(cx, by, 60, 12, 0, 0, Math.PI * 2); c.fill();
    drawEco(c, e, cx - ECO_N * sc / 2, by - ECO_N * sc + 10, sc, { white: sil });
    Particles.draw(c);
  }
}

// --------------------------------------------------------------- ecopedia
class DexScene {
  constructor() { this.list = SPECIES_ORDER; this.i = 0; this.cols = 7; this.rows = 4; this.scroll = 0; }
  cell(k) { return { x: 8 + (k % this.cols) * 38, y: 26 + (Math.floor(k / this.cols) - this.scroll) * 59, w: 36, h: 57 }; }
  visible(k) { const r = Math.floor(k / this.cols) - this.scroll; return r >= 0 && r < this.rows; }
  update() {
    const n = this.list.length, cols = this.cols;
    if (Input.rep('right')) { this.i = (this.i + 1) % n; sfx('cursor'); }
    if (Input.rep('left')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
    if (Input.rep('down')) { this.i = Math.min(n - 1, this.i + cols); sfx('cursor'); }
    if (Input.rep('up')) { this.i = Math.max(0, this.i - cols); sfx('cursor'); }
    const row = Math.floor(this.i / cols);
    if (row < this.scroll) this.scroll = row;
    if (row >= this.scroll + this.rows) this.scroll = row - this.rows + 1;
    for (let k = 0; k < n; k++) { if (!this.visible(k)) continue; const r = this.cell(k); if (Input.clickIn(r.x, r.y, r.w, r.h)) this.i = k; }
    if (Input.btn('b')) { sfx('back'); Scenes.pop(); }
  }
  draw(c) {
    drawBgPattern(c);
    const s = Game.save;
    Font.draw(c, 'ECOPEDIA · vistos ' + Object.keys(s.seen).length + ' · capturados ' + Object.keys(s.caught).length + ' / ' + this.list.length, 10, 10, COL.hi, COL.shadow);
    const totalRows = Math.ceil(this.list.length / this.cols);
    if (this.scroll > 0) Font.center(c, '▲', 140, 18, COL.hi);
    if (this.scroll + this.rows < totalRows) Font.center(c, '▼', 140, 263, COL.hi);
    this.list.forEach((id, k) => {
      if (!this.visible(k)) return;
      const r = this.cell(k), sp = SPECIES[id];
      drawBox(c, r.x, r.y, r.w, r.h, k === this.i ? 'gold' : sp.legend ? 'red' : sp.pseudo ? 'blue' : 'dark');
      const seen = s.seen[id], caught = s.caught[id];
      if (seen) drawEcoFit(c, makeEcoView(id, caught ? Math.max(1, caught) : 1), r.x + 3, r.y + 4, r.w - 6, r.h - 16, { black: !caught });
      else Font.center(c, '?', r.x + 18, r.y + 22, COL.dim);
      Font.center(c, String(k + 1).padStart(2, '0'), r.x + 18, r.y + 46, COL.dim);
    });
    const id = this.list[this.i], sp = SPECIES[id], seen = s.seen[id], caught = s.caught[id];
    const x = 278, w = W - x - 6;
    drawBox(c, x, 26, w, 238);
    if (!seen) { Font.center(c, '???', x + w / 2, 120, COL.dim, COL.shadow, 2); return; }
    const nForms = sp.legend ? 1 : sp.forms || 3;
    const fw = Math.floor((w - 12) / nForms);
    // nombres de las formas: dentro del panel y, si los largos chocan, el del medio baja una linea
    const nm = [];
    // las tres formas con la MISMA escala (asi se ve que crecen) y todas enteras dentro de su hueco
    const stOf = st => sp.legend ? 3 : sp.forms === 2 && st === 2 ? 3 : st;
    let kk = 99; for (let st = 1; st <= nForms; st++) kk = Math.min(kk, ecoFitScale(makeEcoView(id, stOf(st)), fw - 4, 62));
    for (let st = 1; st <= nForms; st++) {
      const stage = stOf(st), cx = x + 6 + (st - 1) * fw + fw / 2;
      // las evoluciones son sorpresa hasta que tienes esa forma
      const known = st === 1 || (caught && caught >= stage);
      if (known) drawEcoFit(c, makeEcoView(id, stage), cx - fw / 2 + 2, 32, fw - 4, 62, { black: !caught, k: kk });
      else Font.center(c, '?', cx, 56, COL.dim, COL.shadow, 3);
      const t = known ? sp.names[stage - 1] : '???', tw = Font.width(t);
      const l0 = clamp(Math.round(cx - tw / 2), x + 5, x + w - 6 - tw);
      nm.push({ t, l: l0, r: l0 + tw, col: st === 1 ? COL.hi : COL.text });
    }
    const choca = nm.some((a, i) => i > 0 && nm[i - 1].r + 3 > a.l);
    nm.forEach((a, i) => Font.draw(c, a.t, a.l, choca && i === 1 ? 105 : 98, a.col, COL.shadow));
    const dy = choca ? 7 : 0;
    drawElTags(c, speciesEls(id, sp.legend ? 3 : Math.max(1, caught || 1)), x + 10, 108 + dy);
    const tier = sp.legend ? 'LEGENDARIO' : sp.pseudo ? 'PSEUDOLEGENDARIO' : sp.starter ? 'INICIAL' : '';
    if (tier) Font.right(c, tier, x + w - 10, 122 + dy, sp.legend ? '#ff8c8c' : sp.pseudo ? '#8fd3ff' : COL.hi, COL.shadow);
    Font.draw(c, caught ? 'CAPTURADO' : 'VISTO', x + 10, 122 + dy, caught ? COL.good : COL.dim, COL.shadow);
    if (caught) {
      const dst = sp.legend ? 3 : Math.max(1, caught || 1), bs = sp.stats ? sp.stats[dst - 1] : sp.base;
      STAT_KEYS.forEach(([k, n], i) => { const y = 133 + dy + i * 10; Font.draw(c, n, x + 10, y, COL.dim); drawBar(c, x + 76, y + 1, 90, 3, bs[k] / 170, STAT_COL[k]); Font.right(c, String(bs[k]), x + w - 10, y, COL.text); });
      const tot = STATS.reduce((a, s) => a + (bs[s.k] || 0), 0);
      Font.draw(c, 'Total base: ' + tot + (sp.legend ? '' : '  (' + sp.names[dst - 1] + ')'), x + 10, 195 + dy, COL.text, COL.shadow);
      const tr = TRAITS[typeof speciesTrait === 'function' ? speciesTrait(id, dst) : sp.trait] || TRAITS[sp.trait];
      Font.draw(c, 'Rasgo: ' + tr.n, x + 10, 207 + dy, COL.accent, COL.shadow);
      const dl = Font.wrap(tr.d, w - 20).slice(0, 3);
      dl.forEach((l, i) => Font.draw(c, l, x + 10, 217 + dy + i * 9, COL.dim));
      const EL = evoLevels(id), ey = (dl.length > 2 ? 246 : 239) + dy;
      Font.draw(c, sp.legend ? 'No evoluciona.' : sp.forms === 2 ? 'Evoluciona al Nv ' + EL[0] + '.' : 'Evoluciona: Nv ' + EL[0] + ' y Nv ' + EL[1], x + 10, ey, COL.text);
      if (sp.only) Font.draw(c, 'Solo para ' + FACTIONS[sp.only].la + '.', x + 10, ey + 11, FACTIONS[sp.only].col);
    } else Font.wrap('Captúralo para ver todos sus datos.', w - 20).forEach((l, i) => Font.draw(c, l, x + 10, 134 + dy + i * 10, COL.dim));
  }
}

// --------------------------------------------------------------- opciones
class OptionsScene {
  constructor() { this.transparent = true; this.build(); }
  build() {
    const o = G.opts, bar = v => '■'.repeat(Math.round(v * 10)).replace(/■/g, '|') + '.'.repeat(10 - Math.round(v * 10));
    this.menu = new Menu([
      { label: 'Música', right: bar(o.music), k: 'music' },
      { label: 'Efectos', right: bar(o.sfx), k: 'sfx' },
      { label: 'Velocidad texto', right: ['Lenta', 'Normal', 'Rápida'][o.textSpeed], k: 'text' },
      ...(Game.save ? [{ label: 'Dificultad', right: DIFICULTAD[difIdx()].n, k: 'dif' }] : []),
      { label: 'Pantalla completa', k: 'fs' },
      { label: 'Borrar partida', k: 'wipe', color: COL.bad },
      { label: 'Volver', k: 'back' },
    ], { x: W / 2 - 110, y: 60, w: 220, rowH: 16, title: 'OPCIONES', start: this.menu ? this.menu.i : 0 });
  }
  async update() {
    if (this.busy) return;
    const it = this.menu.item, d = Input.rep('right') ? 1 : Input.rep('left') ? -1 : 0, o = G.opts;
    if (d && it.k === 'music') { o.music = clamp(Math.round((o.music + d * 0.1) * 10) / 10, 0, 1); AudioSys.setVolumes(); Store.saveOpts(o); this.build(); sfx('cursor'); }
    if (d && it.k === 'sfx') { o.sfx = clamp(Math.round((o.sfx + d * 0.1) * 10) / 10, 0, 1); AudioSys.setVolumes(); Store.saveOpts(o); this.build(); sfx('cursor'); }
    if (d && it.k === 'dif') { Game.save.dif = clamp(difIdx() + d, 0, 2); Game.write(true); this.build(); sfx('cursor'); Toast.show(DIFICULTAD[difIdx()].d, COL.hi); }
    if (d && it.k === 'text') { o.textSpeed = clamp(o.textSpeed + d, 0, 2); Store.saveOpts(o); this.build(); sfx('cursor'); }
    const r = this.menu.update(); if (!r) return;
    if (r.type === 'cancel' || r.item.k === 'back') return Scenes.pop();
    if (r.item.k === 'fs') { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); } catch (e) { } }
    if (r.item.k === 'wipe') {
      this.busy = true;
      const a = await G.ask('', '¿Seguro que quieres BORRAR tu partida? No se puede deshacer.', ['No', 'Sí, borrar']);
      if (a === 1) { Store.wipe(); Game.save = null; this.busy = false; Scenes.replace(new TitleScene(1)); return; }
      this.busy = false;
    }
  }
  draw(c) { c.fillStyle = '#00000090'; c.fillRect(0, 0, W, H); this.menu.draw(c); }
}

// --------------------------------------------------------------- creditos
class CreditsScene {
  constructor() { this.t = 0;
    this.lines = ['EQUIA', 'Ecos de Leyenda', '', 'Un juego original', '', '- DISEÑO Y DIRECCIÓN -', 'Tú, el forjador', '', '- PROGRAMACIÓN, GRÁFICOS Y MÚSICA -', 'Creados con código', 'Sintetizador chiptune propio', 'Generador de ecos procedural', '', '- REPARTO -', 'Profesora Iria y profesor Nadir', 'Sol, Teo, Nil y Uma', 'Aurelio, Elara, Daro e Inés', 'Vesna, Kael, Nera y Bruno', 'Elmo, Aixa, Lola, Reme, Tomás, Biel', 'Nico, Vera, Leo y Mar', 'Ivo, compañero y rival', 'Cora y Lena', 'Altos mandos de la Liga: Hiedra, Marea e Ignar', 'Voltan, guardián del Camino del Laurel', '', '- GUION -', 'Modo Historia: Luz y Sombra', '', '- ECOS -'].concat(SPECIES_ORDER.map(s => [...new Set(SPECIES[s].names)].join(' · '))).concat(['', '', 'Gracias por jugar', '', '¡La Torre del Éter te espera cada día!']); }
  enter() { Music.play('title', { restart: true }); }
  update(dt) { this.t += dt * (Input.held('a') ? 4 : 1); if (Input.btn('b') || this.t > this.lines.length * 0.9 + 9) Scenes.pop(); }
  draw(c) {
    SkyFX.draw(c, this.t);
    this.lines.forEach((l, i) => {
      const y = H + 10 + i * 18 + (i > 0 ? 8 : 0) - this.t * 20;   // el titulo grande necesita mas aire
      if (y < -20 || y > H + 20) return;
      const big = i === 0;
      Font.center(c, l, W / 2, y, l.startsWith('-') ? COL.hi : big ? '#ffffff' : COL.text, COL.shadow, big ? 3 : 1);
    });
    const k = Math.floor(this.t / 2) % SPECIES_ORDER.length;
    drawEco(c, makeEcoView(SPECIES_ORDER[k], 1 + Math.floor(this.t / 2) % 3), 20, 200 + Math.sin(this.t * 4) * 2, 1);
    drawEco(c, makeEcoView(SPECIES_ORDER[(k + 7) % SPECIES_ORDER.length], 3), W - 70, 200 + Math.cos(this.t * 4) * 2, 1, { flip: true });
  }
}

// --------------------------------------------------------------- TORRE DEL ETER (diaria)
const TOWER_LV = 50;
function towerFloorTeam(date, floor) {
  const rng = RNG(hashStr(date + '#' + floor));
  const pool = SPECIES_ORDER.filter(s => !SPECIES[s].special && !SPECIES[s].starter);
  const stage = floor <= 3 ? 1 : floor <= 9 ? 2 : 3;
  const boss = floor % 5 === 0;
  const n = floor <= 4 ? 4 : floor <= 9 ? 5 : 6;   // los rivales llevan mas ecos segun se sube
  const t = [];
  for (let i = 0; i < n; i++) { const sp = pool[rng.int(pool.length)]; t.push(makeEco(sp, TOWER_LV, rng, { stage: boss && i === n - 1 ? 3 : stage, moves: autoMoves(speciesEls(sp, 3), 40, 3, rng) })); }
  // la dificultad sube con el NIVEL de los rivales (las estadisticas nunca se modifican)
  const boost = (floor <= 3 ? 0.92 + floor * 0.02 : floor <= 9 ? 0.90 + (floor - 4) * 0.02 : 0.86 + (floor - 10) * 0.025) + (boss ? 0.04 : 0);
  // (subir de nivel pesa mas que multiplicar stats: daño y aguante crecen a la vez, de ahi el ^0.75)
  const level = Math.max(30, Math.min(MAX_LEVEL, Math.round(TOWER_LV * Math.pow(boost, 0.75))));
  // desde el piso 8 los rivales llevan objetos equipados (cada vez mas)
  if (floor >= 8) { const objs = ['cinta_fuerza', 'gafas_foco', 'coraza_roble', 'velo_seda', 'pluma_veloz', 'baya_aguante'].filter(id => ITEMS[id]); const k = Math.min(t.length, 1 + Math.floor((floor - 8) / 4)); for (let i = 0; i < k; i++) t[t.length - 1 - i].item = objs[rng.int(objs.length)]; }
  const names = ['Aspirante', 'Vigía', 'Centinela', 'Custodio', 'Paladín', 'Campeón'];
  return { team: t, level, boss, name: boss ? 'Guardián del Piso ' + floor : names[Math.min(names.length - 1, Math.floor(floor / 4))] + ' ' + ['Aru', 'Bex', 'Cyra', 'Dax', 'Eli', 'Fen', 'Gia', 'Hux', 'Iker', 'Juno'][rng.int(10)], diff: floor >= 6 ? 2 : 1 };
}
// premios de la torre segun el piso al que llegas (se suman todos los hitos superados)
const TOWER_PREMIOS = [
  [3, [['superpocion', 3]]],
  [5, [['ultraesfera', 2], ['baya_aguante', 1]]],
  [7, [['maxipocion', 2]]],
  [10, [['revivir', 3], ['fruta_eco', 1]]],
  [12, [['@estat', 1]]],
  [15, [['fruta_eco', 2], ['ultraesfera', 3]]],
  [20, [['@tipo', 1], ['fruta_eco', 2]]],
  [25, [['fruta_eco', 3], ['baya_aguante', 2]]],
];
function towerPremioTexto(f) {
  const hito = TOWER_PREMIOS.find(([p]) => p === f) || (f >= 30 && f % 5 === 0 ? [f, [['fruta_eco', 2]]] : null);
  if (!hito) return null;
  return hito[1].map(([id, n]) => id === '@estat' ? 'un objeto de estadística' : id === '@tipo' ? 'un objeto de tipo' : n + 'x ' + ITEMS[id].n).join(', ');
}
function towerSiguientePremio(f) { for (let p = f + 1; p < f + 40; p++) { const t = towerPremioTexto(p); if (t) return { piso: p, t }; } return null; }
class TowerScene {
  constructor() { this.t = 0; this.state = 'intro'; this.floor = 0; this.marker = 0; this.msg = ''; this.ranking = null; }
  enter() { Music.play('tower', { restart: true }); this.init(); }
  async init() {
    this.date = todayStr();
    const tw = Game.save.tower || (Game.save.tower = {});
    this.server = null;
    if (Online.available) { this.msg = 'Conectando con el servidor...'; const r = await Online.hello(); if (r) { this.server = true; this.date = r.date; } }
    this.played = tw.date === this.date || (this.server && Online.towerPlayed);
    this.buildMenu();
    this.loadRanking();
  }
  async loadRanking() { const r = await Online.towerRanking(); if (r && r.ok) this.ranking = r.list; }
  buildMenu() {
    const items = [];
    if (!this.played) items.push({ label: 'ENTRAR A LA TORRE', v: 'go' });
    items.push({ label: 'RANKING DE HOY', v: 'rank', disabled: !this.server });
    items.push({ label: 'VOLVER', v: 'back' });
    this.menu = new Menu(items, { x: 22, y: 186, w: 180, rowH: 14 });
    this.msg = this.played ? 'Ya has usado tu intento de hoy. Llegaste al piso ' + (Game.save.tower.last || Online.towerFloor || 0) + '. ¡Vuelve mañana!' : 'Un intento al día. Tu equipo luchará a nivel 50. Si pierdes, se acabó hasta mañana.';
  }
  async update(dt) {
    this.t += dt; this.marker = lerp(this.marker, this.floor, 0.05);
    Particles.update(dt);
    if (this.busy || !this.menu) return;
    if (this.state === 'rank') { if (Input.btn('b') || Input.btn('a') || Input.mouse.click) { this.state = 'intro'; sfx('back'); } return; }
    const r = this.menu.update(); if (!r) return;
    if (r.type === 'cancel' || r.item.v === 'back') { await fadeSwap(() => Scenes.pop()); Music.play('title'); return; }
    if (r.item.v === 'rank') { this.loadRanking(); this.state = 'rank'; return; }
    if (r.item.v === 'go') this.run();
  }
  async run() {
    this.busy = true;
    const a = await G.ask('', '¿Empezar tu intento de hoy? Si sales o pierdes, no podrás volver a intentarlo hasta mañana.', ['¡Adelante!', 'Todavía no']);
    if (a !== 0) { this.busy = false; return; }
    // elige los ecos y los objetos que llevan (antes de gastar el intento)
    let elegidos = await Scenes.run(new PrepScene({ titulo: 'TORRE DEL ÉTER', sub: 'Elige hasta 6 ecos y sus objetos. Todos luchan a nivel 50.', max: 6, ok: '¡A LA TORRE!' }));
    if (!elegidos) { this.busy = false; return; }
    if (this.server) {
      const s = await Online.towerStart();
      if (s && !s.ok && s.error === 'ya') { this.played = true; Game.save.tower.date = this.date; this.buildMenu(); this.busy = false; return; }
    }
    Game.save.tower.date = this.date; Game.save.tower.last = 0; Game.write(true);
    this.menu = null;
    // copias del equipo elegido con vida (fraccion)
    let team = elegidos.map(e => Object.assign(deepCopy(e), { status: null, _hpFrac: 1 }));
    let floor = 1, cleared = 0;
    while (true) {
      this.floor = floor; this.state = 'climb';
      sfx('whoosh');
      await wait(1.1);
      const F = towerFloorTeam(this.date, floor);
      await G.say('', [(F.boss ? '¡PISO ' + floor + '! ¡Un guardián de la torre bloquea el paso!' : 'Piso ' + floor + '. ¡' + F.name + ' te desafía!')]);
      const sc = new BattleScene({ kind: F.boss ? 'boss' : 'tower', team, enemy: { name: F.name, team: F.team, level: F.level, diff: F.diff, pal: { hair: hslToHex(floor * 37, 0.5, 0.5), shirt: hslToHex(floor * 53, 0.6, 0.45), pants: '#2b2d42' } },
        bg: 'tower', music: F.boss ? 'boss' : 'battle', levelOverride: TOWER_LV, noItems: true, objetos: true, playerName: Game.save.name });
      await Scenes.run(new BattleTransition());
      Fade.a = 1; Fade.to(0, 3);
      const res = await Scenes.run(sc);
      Fade.a = 1; Fade.to(0, 3);
      Music.play('tower');
      if (!res.win) break;
      cleared = floor; Game.save.tower.last = cleared; Game.write(true);
      if (this.server) Online.towerEnd(this.date, cleared, false);
      // vida restante
      (res.mons || []).forEach((m, i) => { team[i]._hpFrac = m; });
      const heal = floor % 5 === 0 ? 1 : 0.3;
      team.forEach(e => { if (e._hpFrac > 0) e._hpFrac = Math.min(1, e._hpFrac + heal); });
      const pt = towerPremioTexto(floor);
      await G.say('', [floor % 5 === 0 ? '¡Piso superado! Una luz cálida cura por completo a tus ecos.' : '¡Piso superado! Tus ecos recuperan un poco de vida.'].concat(pt ? ['¡Premio de piso ' + floor + ' asegurado: ' + pt + '!'] : []));
      let c;
      while (true) {
        const sp = towerSiguientePremio(floor);
        c = await G.ask('', 'Has superado el piso ' + floor + '.' + (sp ? ' Próximo premio en el piso ' + sp.piso + '.' : '') + ' ¿Seguir subiendo?', ['¡Subir!', 'Objetos y orden', 'Retirarse']);
        if (c !== 1) break;
        // cambiar objetos y orden de los mismos ecos (no se pueden meter ecos nuevos a mitad de la torre)
        const vida = new Map(elegidos.map((e, i) => [e, team[i]]));
        const nuevo = await Scenes.run(new PrepScene({ titulo: 'TORRE · PISO ' + floor, sub: 'Cambia los objetos y el orden. Los ecos son los mismos.', fijo: true, sel: elegidos, max: elegidos.length, ok: 'LISTO' }));
        if (nuevo) { elegidos = nuevo; team = elegidos.map(e => Object.assign(deepCopy(e), { status: null, _hpFrac: vida.get(e)._hpFrac })); }
      }
      if (c !== 0) break;
      floor++;
    }
    // recompensas: monedas por piso y los premios de cada hito superado (cuanto mas alto, mejores)
    const coins = cleared * 150 + Math.floor(cleared / 5) * 500;
    Game.save.money += coins;
    const prizes = [], rngP = RNG(hashStr(this.date + Game.save.name));
    const dar = (id, n) => {
      if (id === '@estat') id = ['cinta_fuerza', 'gafas_foco', 'coraza_roble', 'velo_seda', 'pluma_veloz'][rngP.int(5)];
      if (id === '@tipo') id = ['carbon_forja', 'escama_marea', 'semilla_roble', 'colgante_alba', 'colgante_umbra'][rngP.int(5)];
      if (!ITEMS[id]) return; Game.addItem(id, n); prizes.push(n + 'x ' + ITEMS[id].n);
    };
    for (const [p, lst] of TOWER_PREMIOS) if (cleared >= p) lst.forEach(([id, n]) => dar(id, n));
    for (let p = 30; p <= cleared; p += 5) dar('fruta_eco', 2);
    Game.save.tower.best = Math.max(Game.save.tower.best || 0, cleared);
    Game.save.tower.last = cleared;
    Game.write(true);
    if (this.server) await Online.towerEnd(this.date, cleared, true);
    sfx('coin');
    await G.say('', ['Fin del intento: has superado ' + cleared + ' piso' + (cleared === 1 ? '' : 's') + '.', 'Recompensa: ' + coins + ' monedas' + (prizes.length ? ' y ' + prizes.join(', ') : '') + '.', 'Tu récord: piso ' + Game.save.tower.best + '. ¡Vuelve mañana para otro intento!']);
    this.played = true; this.state = 'intro'; this.buildMenu(); this.loadRanking();
    this.busy = false;
  }
  draw(c) {
    SkyFX.draw(c, this.t, 0.9, false);
    // torre
    const tx = 385, tw = 90;
    const off = this.marker * 30;
    for (let i = -2; i < 12; i++) {
      const y = 230 - i * 30 + off - 30;
      if (y < -40 || y > H + 10) continue;
      const fl = i + Math.floor(0);
      c.fillStyle = '#2a2050'; c.fillRect(tx - tw / 2, y, tw, 30);
      c.fillStyle = '#3a2f6a'; c.fillRect(tx - tw / 2 + 2, y + 2, tw - 4, 26);
      c.fillStyle = '#120c22'; c.fillRect(tx - tw / 2, y + 28, tw, 2);
      for (let w = 0; w < 3; w++) { c.fillStyle = (i + w) % 2 ? '#ffd16690' : '#8fd3ff60'; c.fillRect(tx - 33 + w * 26, y + 9, 14, 12); }
      if (i >= 1) Font.draw(c, String(i), tx - tw / 2 - 18, y + 11, i % 5 === 0 ? COL.hi : COL.dim);
    }
    c.fillStyle = '#9a5cff30'; c.fillRect(tx - tw / 2 - 6, 0, 4, H); c.fillRect(tx + tw / 2 + 2, 0, 4, H);
    // jugador escalando
    const heroT = Game.heroImg('heroe', 'up', Math.floor(this.t / 0.15) % 4);
    if (heroT) drawHeroSprite(c, heroT, tx, 232, { scale: 0.5 });
    else { const sp = CharGen.get(Game.lookPal()).up[Math.floor(this.t * 6) % 3]; c.drawImage(sp, tx - 16, 200, 32, 32); }
    drawBox(c, 10, 10, 260, 168);
    Font.draw(c, 'TORRE DEL ÉTER', 22, 20, COL.hi, COL.shadow, 2);
    Font.draw(c, 'Fecha: ' + (this.date || '') + (this.server ? '  · online' : '  · sin servidor'), 22, 42, COL.dim);
    Font.wrap(this.msg, 236).forEach((l, i) => Font.draw(c, l, 22, 56 + i * 11, COL.text, COL.shadow));
    Font.draw(c, 'Tu récord: piso ' + ((Game.save.tower && Game.save.tower.best) || 0), 22, 104, COL.accent, COL.shadow);
    Font.draw(c, 'Cada 5 pisos: guardián y curación total.', 22, 118, COL.dim);
    { const sp = towerSiguientePremio(this.state === 'climb' ? this.floor - 1 : 0); Font.draw(c, sp ? Font.fit('Premio del piso ' + sp.piso + ': ' + sp.t, 236) : 'Premios: monedas y objetos.', 22, 130, '#ffd166'); }
    Font.draw(c, 'Cuanto más subes, más difícil... y mejor premio.', 22, 142, COL.dim);
    if (this.state === 'climb') Font.center(c, 'PISO ' + this.floor, tx, 20, '#ffffff', COL.shadow, 2);
    if (this.menu && this.state !== 'rank') this.menu.draw(c);
    if (this.state === 'rank') {
      drawBox(c, 40, 20, 400, 230, 'gold');
      Font.center(c, 'RANKING DE HOY', W / 2, 30, COL.hi, COL.shadow, 2);
      (this.ranking || []).slice(0, 15).forEach((r, i) => { Font.draw(c, (i + 1) + '. ' + r.name, 70, 56 + i * 12, i < 3 ? COL.hi : COL.text, COL.shadow); Font.right(c, 'Piso ' + r.floor, 410, 56 + i * 12, COL.text); });
      if (!this.ranking || !this.ranking.length) Font.center(c, 'Nadie ha subido todavía hoy. ¡Sé el primero!', W / 2, 120, COL.dim);
    }
  }
}

// (MODO ONLINE: js/online_modos.js)
