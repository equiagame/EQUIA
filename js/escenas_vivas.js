'use strict';
// =====================================================================
//  ESCENAS VIVAS
//  1) Actores: si habla alguien de la historia (Ivo, el profesor, los lideres, Cora, Lena, Reme...) y no
//     esta a la vista, entra caminando hasta ti antes de hablar, se queda mientras dura la escena y se
//     marcha al terminar. Si la escena lo pide (p. ej. Ivo al otro lado del puente roto), aparece a lo lejos.
//  2) EscenaFX: lo que cuenta el narrador se ve en el mapa: derrumbes con polvo y piedras, el agua que
//     entra, campanas que vibran, el legendario que abre los ojos o se marcha, la noche, el amanecer,
//     la radio, los golpes en la puerta, tu eco que tiembla o se escapa...
//  3) Las sacudidas (Shake) ahora tambien mueven el mapa (antes solo se veian en combate).
// =====================================================================
(function () {
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const mapaImg = id => { try { return id && npcImage(id, 'mapa', 'down'); } catch (e) { return null; } };
  const imgDeNpc = n => { try { return n.def.img; } catch (e) { return null; } };
  const nomDeNpc = n => { try { return (n.def.name || '').toUpperCase(); } catch (e) { return ''; } };
  // quien no aparece nunca andando: voces, carteles, el propio jugador
  const NO = new Set(['VOZ LEJANA', 'PRESENTADORA', 'GUÍA DEL GIMNASIO']);

  const Actores = {
    list: [], quietoT: 0, porNombre: null,
    indice() {
      if (this.porNombre) return this.porNombre;
      const m = {};
      for (const id in NPC_INFO) if (!id.startsWith('n_') && NPC_INFO[id].n) { const k = NPC_INFO[id].n.toUpperCase(); if (!m[k]) m[k] = id; }
      const extra = [typeof NPC_ART_BY_NAME !== 'undefined' ? NPC_ART_BY_NAME : null, typeof NPC_ART_BY_NAME2 !== 'undefined' ? NPC_ART_BY_NAME2 : null];
      for (const t of extra) if (t) for (const k in t) if (!m[k]) m[k] = t[k];
      return (this.porNombre = m);
    },
    // id del sprite de quien habla (o null si no se le puede dibujar)
    imgDe(S) {
      if (!S || S.startsWith('CAPÍTULO') || NO.has(S)) return null;
      if (Game.save && S === String(Game.save.name || '').toUpperCase()) return null;
      if (S === 'ALMA' && ST() < 0) return null;                        // en el prologo, Alma eres tu
      let id = null;
      try {
        if (S === 'IVO') id = kaiImg();
        else if (S === PROF()) id = CAST().prof; else if (S === RPROF()) id = RCAST().prof;
        else if (S === LUP()) id = CAST().leader; else if (S === RLUP()) id = RCAST().leader;
      } catch (e) { }
      if (!id) {
        const ix = this.indice(), base = S.replace(/^(PROF\.|LÍDER|LIDER|CAPITANA|CAPITÁN)\s+/, '');
        id = ix[S] || ix[base] || null;
      }
      if (!id) {   // por el nombre que tiene en algun mapa (primero el actual)
        const busca = m => { for (const d of (m && m.npcs) || []) { let im, nm; try { im = d.img; nm = d.name; } catch (e) { continue; } if (im && nm && nm.toUpperCase() === S && !d.kind) return im; } return null; };
        id = busca(World.map); if (!id) for (const k in MAPS) { id = busca(MAPS[k]); if (id) break; }
      }
      return mapaImg(id) ? id : null;
    },
    visible(o) {
      const cam = World.cam, x = o.px - cam.x, y = o.py - cam.y;
      return x > -10 && x < W - 6 && y > -14 && y < H - 34;
    },
    presente(S, img) {
      for (const n of World.npcs) { if (n.saliendo) continue; if ((imgDeNpc(n) === img || nomDeNpc(n) === S) && this.visible(n)) return n; }
      for (const f of World.followers) if (f.img === img || (f.name && f.name.toUpperCase() === S)) return f;
      return null;
    },
    libre(x, y) {
      const Wd = World, t = Wd.tileAt(x, y), p = Wd.player;
      if (t === ' ' || SOLID.has(t) || (p.x === x && p.y === y)) return false;
      if (Wd.npcs.some(n => n.x === x && n.y === y) || Wd.followers.some(f => f.x === x && f.y === y)) return false;
      const m = Wd.map;
      if ((m.warps || []).some(w => w.x === x && w.y === y) || (m.doors || []).some(d => d.x === x && d.y === y)) return false;
      return this.visible({ px: x * TS, py: y * TS });
    },
    // antes de que hable: si no esta, entra en escena
    async antes(speaker, opts) {
      if (!World.map || !World.player || Scenes.top() !== World) return;
      if (opts && (opts.top || opts.sinActor)) return;
      const S = String(speaker || '').trim().toUpperCase(); if (!S) return;
      const img = this.imgDe(S); if (!img) return;
      if (this.presente(S, img)) return;
      if (this.list.filter(a => !a.saliendo).length >= 4) return;
      try { await this.entrar(S, img, opts && opts.lejos); } catch (e) { console.error(e); }
    },
    async entrar(S, img, lejos) {
      const Wd = World, p = Wd.player, [fx, fy] = DIRS[p.dir];
      const lados = p.dir === 'up' || p.dir === 'down' ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]];
      let goal = null;
      // los edificios y arboles altos tapan las casillas de encima: mejor no ponerse ahi
      const tapado = (x, y) => SOLID.has(Wd.tileAt(x, y + 1)) || SOLID.has(Wd.tileAt(x, y + 2));
      if (lejos) {   // a la vista, pero lejos (al otro lado de algo): delante de ti
        let best = null;
        for (let d = 3; d <= 7; d++) for (let l = -3; l <= 3; l++) {
          const x = p.x + fx * d + lados[0][0] * l, y = p.y + fy * d + lados[0][1] * l;
          if (!this.libre(x, y)) continue;
          const sc = d * 0.6 + Math.abs(l) * 0.8 + (tapado(x, y) ? 6 : 0);
          if (!best || sc < best[2]) best = [x, y, sc];
        }
        if (best) goal = [best[0], best[1]];
      }
      const cerca = [[fx, fy], ...lados, [-fx, -fy], [fx + lados[0][0], fy + lados[0][1]], [fx + lados[1][0], fy + lados[1][1]], [fx * 2, fy * 2], [lados[0][0] * 2, lados[0][1] * 2], [lados[1][0] * 2, lados[1][1] * 2]];
      for (const ok of [(x, y) => !tapado(x, y), () => true]) {
        if (goal) break;
        for (const [a, b] of cerca) if (this.libre(p.x + a, p.y + b) && ok(p.x + a, p.y + b)) { goal = [p.x + a, p.y + b]; break; }
      }
      if (!goal) return;
      // desde donde llega: BFS desde la meta, hasta 4 casillas (alejandose de ti)
      let start = goal, path = [];
      if (!lejos) {
        const k0 = goal[0] + ',' + goal[1], prev = new Map([[k0, null]]), q = [[goal[0], goal[1], 0]];
        let best = null;
        while (q.length) {
          const [x, y, dd] = q.shift();
          const lejosDeTi = Math.abs(x - p.x) + Math.abs(y - p.y);
          if (dd > 0 && (!best || dd > best[2] || (dd === best[2] && lejosDeTi > best[3]))) best = [x, y, dd, lejosDeTi];
          if (dd >= 4) continue;
          for (const [d, [a, b]] of Object.entries(DIRS)) {
            const nx = x + a, ny = y + b, k = nx + ',' + ny;
            if (prev.has(k) || !this.libre(nx, ny)) continue;
            prev.set(k, [x + ',' + y, OPP[d]]); q.push([nx, ny, dd + 1]);
          }
        }
        if (best) {
          start = [best[0], best[1]];
          let k = start[0] + ',' + start[1];
          while (prev.get(k)) { const [pk, d] = prev.get(k); path.push(d); k = pk; }
        }
      }
      const def = { id: '_actor_' + img, img, name: S, actor: true, talk: async () => { } };
      const n = { def, id: def.id, x: start[0], y: start[1], px: start[0] * TS, py: start[1] * TS, dir: path[0] || OPP[p.dir], hx: start[0], hy: start[1],
        moving: false, frame: 0, anim: 0, wt: 1e9, emote: null, alpha: 0, actor: true, ruta: path.slice() };
      Wd.npcs.push(n); this.list.push(n);
      if (lejos || !path.length) {
        Particles.burst(n.px + 8 - Wd.cam.x, n.py + 6 - Wd.cam.y, 10, ['#ffffff', '#fff3a0'], { speed: 40, life: 0.5 });
        if (lejos) n.emote = { t: 0 };
        const t0 = G.time; for (let i = 0; i < 20 && n.alpha < 1 && G.time - t0 < 0.6; i++) await wait(0.05);
      } else {
        for (const d of path) { if (Scenes.top() !== Wd) break; await Wd.moveNpc(n, d); }
      }
      n.alpha = 1;
      const dx = p.x - n.x, dy = p.y - n.y;
      n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (Math.abs(dx) + Math.abs(dy) === 1) p.dir = OPP[n.dir];
    },
    // al acabar la escena: se van por donde vinieron
    salir() {
      for (const n of this.list) {
        if (n.saliendo) continue;
        n.saliendo = true;
        (async () => {
          const back = n.ruta.slice().reverse().map(d => OPP[d]);
          for (const d of back.slice(0, 3)) {
            const [a, b] = DIRS[d]; if (World.blocked(n.x + a, n.y + b, n) || !World.npcs.includes(n)) break;
            await World.moveNpc(n, d);
          }
        })();
      }
    },
    quitar(n) { World.npcs = World.npcs.filter(o => o !== n); this.list = this.list.filter(o => o !== n); },
    // fundidos (se calculan al dibujar, asi siguen aunque haya un dialogo abierto)
    anim(dt) {
      for (const n of this.list.slice()) {
        if (n.saliendo && !n.huyendo) { n.alpha = Math.max(0, n.alpha - dt * 2.2); if (n.alpha <= 0) this.quitar(n); }
        else if (!n.saliendo) n.alpha = Math.min(1, (n.alpha || 0) + dt * 4);
      }
      for (const n of World.npcs) {
        if (n.actor || n.alpha == null) continue;
        if (n.fuera) { n.alpha = Math.max(0, n.alpha - dt * 2.5); if (!n.alpha) n.oculto = true; }
        else { n.alpha += dt * 3; if (n.alpha >= 1) n.alpha = null; }
      }
    },
    // casilla de salida mas cercana (puerta o paso a otro mapa) y el camino hasta ella
    caminoSalida(n, max = 12) {
      const Wd = World, m = Wd.map, sal = new Set([...(m.warps || []), ...(m.doors || []).filter(d => d.to)].map(w => w.x + ',' + w.y));
      if (!sal.size) return null;
      const prev = new Map([[n.x + ',' + n.y, null]]), q = [[n.x, n.y, 0]];
      while (q.length) {
        const [x, y, dd] = q.shift();
        if (sal.has(x + ',' + y) && dd) { const out = []; let k = x + ',' + y; while (prev.get(k)) { const [pk, d] = prev.get(k); out.unshift(d); k = pk; } return out; }
        if (dd >= max) continue;
        for (const [d, [a, b]] of Object.entries(DIRS)) {
          const nx = x + a, ny = y + b, k = nx + ',' + ny;
          if (prev.has(k) || Wd.blocked(nx, ny, n)) continue;
          prev.set(k, [x + ',' + y, d]); q.push([nx, ny, dd + 1]);
        }
      }
      return null;
    },
    // un personaje del mapa se marcha andando hasta la puerta (Damian en el prologo...)
    async marcharNpc(n) {
      if (!n || !World.npcs.includes(n)) return;
      const path = this.caminoSalida(n, 14) || [];
      for (const d of path) { if (!World.npcs.includes(n)) return; await World.moveNpc(n, d); }
      sfx('door'); n.fuera = true; n.alpha = 1;
      const t0 = G.time; for (let i = 0; i < 30 && !n.oculto && G.time - t0 < 0.8; i++) await wait(0.05);
    },
    // alguien echa a correr y se pierde de vista (Nora en el prologo)
    correr(img, x, y, dir, pasos = 7) {
      const def = { id: '_corre_' + img, img, name: '', actor: true, talk: async () => { } };
      const n = { def, id: def.id, x, y, px: x * TS, py: y * TS, dir, hx: x, hy: y, moving: false, frame: 0, anim: 0, wt: 1e9, emote: null, alpha: 1, actor: true, ruta: [], saliendo: true, huyendo: true, vel: 7 };
      World.npcs.push(n); this.list.push(n);
      (async () => {
        for (let i = 0; i < pasos; i++) {
          let d = dir; const [a, b] = DIRS[d];
          if (World.blocked(n.x + a, n.y + b, n)) {   // esquiva por un lado si algo le corta el paso
            const alt = (dir === 'left' || dir === 'right' ? ['up', 'down'] : ['left', 'right']).find(o => { const [c, e] = DIRS[o]; return !World.blocked(n.x + c, n.y + e, n) && !World.blocked(n.x + c + a, n.y + e + b, n); });
            if (!alt) break; d = alt;
          }
          await World.moveNpc(n, d);
        }
        n.huyendo = false;
      })();
    },
    // cambios de personajes en mitad de la historia: quien llega, entra por la puerta; quien se va, se desvanece
    vistos() { return World.npcs.filter(n => !n.actor && !n.def.kind && !n.oculto && !n.fuera && imgDeNpc(n) && this.visible(n)); },
    cambios(antes) {
      if (this.cargando || !World.map) return;
      const ahora = World.npcs.filter(n => !n.actor && !n.def.kind && imgDeNpc(n));
      for (const n of ahora) {
        if (antes.some(o => o.id === n.id) || !this.visible(n) || n.alpha != null) continue;
        n.alpha = 0;
        const path = this.caminoSalida(n, 7);
        if (path && path.length > 1) {   // entra por la puerta mas cercana y camina hasta su sitio
          const back = path.slice().reverse().map(d => OPP[d]);
          let x = n.x, y = n.y; for (const d of path) { x += DIRS[d][0]; y += DIRS[d][1]; }
          Object.assign(n, { x, y, px: x * TS, py: y * TS });
          (async () => { for (const d of back) { if (!World.npcs.includes(n)) return; await World.moveNpc(n, d); } n.dir = n.def.dir || 'down'; })();
        }
      }
      for (const o of antes) {
        if (ahora.some(n => n.id === o.id) || o.fuera || o.oculto) continue;
        const def = { id: '_va_' + o.id, img: imgDeNpc(o), name: '', pal: o.def.pal, actor: true, talk: async () => { } };
        const g = { def, id: def.id, x: o.x, y: o.y, px: o.px, py: o.py, dir: o.dir, hx: o.x, hy: o.y, moving: false, frame: 0, anim: 0, wt: 1e9, emote: null, alpha: o.alpha == null ? 1 : o.alpha, actor: true, ruta: [], saliendo: true };
        World.npcs.push(g); this.list.push(g);
      }
    },
    update(dt) {
      if (this.list.some(n => !n.saliendo) && !World.busy && Scenes.top() === World && !Fade.a) {
        this.quietoT += dt; if (this.quietoT > 0.3) { this.quietoT = 0; this.salir(); }
      } else this.quietoT = 0;
    },
  };

  // ---------------------------------------------------------------- efectos de lo que se narra
  const REGLAS = [
    [/cruj|ha cedido|cede con un|se derrumb|desprendimiento/, 'polvo'],
    [/el agua entra|la crecida se ha llevado/, 'agua'],
    [/abre los ojos|abre las alas/, 'despertar'],
    [/tocas la campana|la campana vibra|una campana vibra|marcas el ritmo para las dos campanas/, 'campana'],
    [/llamas a la puerta|golpea la ventana/, 'llamar'],
    [/la puerta se abre/, 'puerta'],
    [/altavoces|por la radio|canal de radio/, 'radio'],
    [/al amanecer|al salir el sol/, 'amanecer'],
    [/cae la noche|pasas la noche/, 'noche'],
    [/se duermen|se durmieron|los pulsos se apagan/, 'dormir'],
    [/se suelta de tu lado|corre escaleras arriba/, 'huida'],
    [/te reconoce|vuelve contigo/, 'reconoce'],
    [/se desvanece/, 'desvanece'],
    [/se marcha por la verja|cruza la verja/, 'marcha'],
    [/le das la mano|le coges la mano/, 'mano'],
    [/dejas tu insignia|te dan una ficha|encuentras tres ultraesferas/, 'brillo'],
    [/el carro arranca/, 'carro'],
    [/se oyen dos pasos/, 'pasos'],
    [/tiembla y mira fijamente|se pega a tus piernas|agazapado, temblando/, 'temblor'],
  ];
  const legDe = txt => {
    try {
      const L = SPECIES.leg_luz.names[2].toLowerCase(), S = SPECIES.leg_sombra.names[2].toLowerCase();
      const a = txt.indexOf(L), b = txt.indexOf(S);
      if (a >= 0 && (b < 0 || a < b)) return 'leg_luz'; if (b >= 0) return 'leg_sombra';
    } catch (e) { }
    return FACTIONS[Game.faction()].legend;
  };
  const colLeg = sp => sp === 'leg_luz' ? [255, 214, 110] : [168, 110, 255];
  const RGBA = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  function brillo(c, x, y, r, col, a) {
    r = Math.max(1, r); const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, RGBA(col, a)); g.addColorStop(0.4, RGBA(col, a * 0.4)); g.addColorStop(1, RGBA(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function corazon(c, x, y, col) {
    x = Math.round(x); y = Math.round(y); c.fillStyle = col;
    c.fillRect(x - 3, y - 2, 2, 2); c.fillRect(x + 1, y - 2, 2, 2); c.fillRect(x - 3, y - 1, 6, 2); c.fillRect(x - 2, y + 1, 4, 1); c.fillRect(x - 1, y + 2, 2, 1);
  }
  function campanada() {
    try { const A = AudioSys; if (!A.ok) return; const t = A.ctx.currentTime + 0.01;
      [[392, 0.16, 2.2], [784, 0.08, 1.6], [1176, 0.05, 1.1], [1568, 0.03, 0.8]].forEach(([f, v, d]) => A.osc('sine', f, t, d, v, null, { f1: f * 0.995 }));
    } catch (e) { }
  }
  function pitido() { try { const A = AudioSys; if (!A.ok) return; const t = A.ctx.currentTime + 0.01; A.osc('square', 1320, t, 0.08, 0.04); A.osc('square', 1320, t + 0.16, 0.08, 0.04); A.osc('square', 990, t + 0.32, 0.14, 0.04); } catch (e) { } }

  const FX = {
    list: [], last: 0,
    lanzar(tipo, txt) {
      const Wd = World; if (!Wd.map || !Wd.player) return;
      const f = { tipo, t: 0, dur: 3, txt: txt || '', data: {} };
      const legN = () => Wd.npcs.find(n => n.def.kind === 'legend' && (n.def.sp || FACTIONS[Game.faction()].legend) === f.data.sp);
      switch (tipo) {
        case 'polvo': f.dur = 2.6; Shake.start(4, 0.9); sfx('fx_ROCA');
          f.data.rocas = Array.from({ length: 22 }, (_, i) => ({ x: 20 + Math.random() * (W - 40), y: -6 - Math.random() * 14, vy: 60 + Math.random() * 60, s: 3 + Math.floor(Math.random() * 3), suelo: 110 + Math.random() * 90, rebote: 0, d: i * 0.05 }));
          f.data.nubes = Array.from({ length: 16 }, (_, i) => ({ x: W * (0.08 + 0.84 * Math.random()), y: 120 + Math.random() * 80, r: 6 + Math.random() * 8, d: 0.1 + i * 0.06, vx: (Math.random() - 0.5) * 16 }));
          f.data.grieta = (() => { const p = []; let x = W / 2 - 70 + Math.random() * 40, y = 150 + Math.random() * 20; for (let i = 0; i < 14; i++) { p.push([x, y]); x += 9 + Math.random() * 4; y += (Math.random() - 0.5) * 10; } return p; })();
          break;
        case 'agua': f.dur = 5; sfx('fx_AGUA'); Shake.start(2, 0.6); break;
        case 'despertar': f.data.sp = legDe(f.txt); f.dur = 2.4; sfx(f.data.sp === 'leg_luz' ? 'fx_LUZ' : 'fx_SOMBRA'); f.data.n = legN(); break;
        case 'campana': {
          f.data.sp = legDe(f.txt); f.dur = 2.8; campanada(); f.data.n = legN(); f.data.dos = /dos campanas/.test(f.txt);
          // las campanas de verdad del santuario (casillas 'Q'), cada una junto a su legendario
          const qs = []; for (let y = 0; y < Wd.h; y++) for (let x = 0; x < Wd.w; x++) if (Wd.tiles[y][x] === 'Q') qs.push([x, y]);
          if (qs.length) {
            const defs = (Wd.map.npcs || []).filter(d => d.kind === 'legend');
            const spDe = ([x, y]) => { let b = null, bd = 1e9; for (const d of defs) { const dd = Math.abs(d.x - x) + Math.abs(d.y - y); if (dd < bd) { bd = dd; b = d.sp || FACTIONS[Game.faction()].legend; } } return b || f.data.sp; };
            const bells = qs.map(q => [q[0], q[1], spDe(q)]);
            f.data.bells = f.data.dos ? bells : bells.filter(b => b[2] === f.data.sp).slice(0, 1);
            if (!f.data.bells.length) f.data.bells = bells.slice(0, 1);
          }
          break;
        }
        case 'llamar': f.dur = 1.2; f.data.golpes = [0, 0.28, 0.56]; break;
        case 'puerta': f.dur = 0.1; sfx('door'); break;
        case 'radio': f.dur = 2.6; pitido(); break;
        case 'amanecer': f.dur = 3.6; break;
        case 'noche': f.dur = 4; break;
        case 'dormir': f.dur = 3.6; break;
        case 'huida': f.dur = 1.6; sfx('whoosh'); f.data.e = starterEco(); break;
        case 'reconoce': f.dur = 2.4; break;
        case 'desvanece': f.dur = 1.4; break;
        case 'marcha': {
          f.data.sp = legDe(f.txt); f.dur = 2.8; sfx('fx_VOLADOR');
          const n = legN(); const p = Wd.player, [dx, dy] = DIRS[p.dir];
          f.data.x0 = n ? n.px : (p.x + dx * 2) * TS; f.data.y0 = n ? n.py : (p.y + dy * 2) * TS;
          if (n) n.oculto = true;
          break;
        }
        case 'mano': f.dur = 1.2; break;
        case 'brillo': f.dur = 1.2; sfx('coin'); break;
        case 'carro': f.dur = 2.2; sfx('fx_TIERRA'); break;
        case 'pasos': f.dur = 2.2; f.data.golpes = [0, 0.55, 1.1, 1.65]; break;
        case 'temblor': f.dur = 2.6; f.data.e = starterEco(); if (World.followers.some(x => x.eco)) return; break;
      }
      this.list = this.list.filter(o => o.tipo !== tipo);
      this.list.push(f);
    },
    preparar(d, speaker, pages) {
      if (speaker) return;
      const arr = Array.isArray(pages) ? pages : [pages], map = {};
      let idx = 0;
      for (const pg of arr) {
        const s = String(pg || '').toLowerCase(), tipos = [];
        for (const [re, t] of REGLAS) if (re.test(s) && !tipos.includes(t)) tipos.push(t);
        if (tipos.length) map[idx] = tipos.slice(0, 2).map(t => [t, s]);
        idx += Math.max(1, Math.ceil(Font.wrap(String(pg), W - 40).length / 3));
      }
      if (Object.keys(map).length) d._fx = map;
    },
    draw(c, Wd) {
      const now = G.time, dt = Math.max(0, Math.min(0.05, now - (this.last || now))); this.last = now;
      if (!this.list.length) return;
      const cam = Wd.cam, p = Wd.player, PX = p.px + 8 - cam.x, PY = p.py + 6 - cam.y, [fx, fy] = DIRS[p.dir];
      const FX_ = PX + fx * TS, FY = PY + fy * TS;
      for (const f of this.list) {
        f.t += dt; const t = f.t, k = t / f.dur, D = f.data;
        c.save();
        switch (f.tipo) {
          case 'polvo': {
            // grieta que se abre y se apaga
            const g = D.grieta, n = Math.min(g.length, Math.floor(t / 0.03));
            c.globalAlpha = Math.max(0, 1 - k * 1.1); c.strokeStyle = '#1a1210'; c.lineWidth = 2; c.beginPath();
            for (let i = 0; i < n; i++) i ? c.lineTo(g[i][0], g[i][1]) : c.moveTo(g[i][0], g[i][1]); c.stroke();
            c.strokeStyle = '#6a5a4a'; c.lineWidth = 1; c.stroke();
            // nubes de polvo
            c.globalAlpha = 1;
            for (const nb of D.nubes) {   // polvo: bocanadas parduscas que se levantan y se deshacen
              const tt = t - nb.d; if (tt < 0) continue; const a = Math.max(0, 0.5 - tt * 0.2), r = nb.r + tt * 10, x = nb.x + nb.vx * tt, y = nb.y - tt * 10;
              brillo(c, x, y, r * 1.6, [176, 150, 120], a); brillo(c, x - r * 0.5, y + r * 0.3, r, [140, 118, 96], a * 0.8);
            }
            // piedras que caen y rebotan
            c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.7) / 0.3);
            for (const r of D.rocas) {
              if (t < r.d) continue;
              r.vy += 260 * dt; r.y += r.vy * dt;
              if (r.y > r.suelo && r.vy > 0) { r.y = r.suelo; r.vy *= -0.35; r.rebote++; if (r.rebote === 1) Particles.add({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 30, vy: -20, life: 0.4, size: 1, col: '#8a7a6a' }); }
              const rx = Math.round(r.x), ry = Math.round(r.y);
              c.fillStyle = '#1b1410'; c.fillRect(rx - 1, ry - 1, r.s + 2, r.s + 2); c.fillStyle = '#6a5a4a'; c.fillRect(rx, ry, r.s, r.s); c.fillStyle = '#a89480'; c.fillRect(rx, ry, r.s - 1, 1);
            }
            break;
          }
          case 'agua': {
            const sube = Math.min(1, t / 1.4), baja = k > 0.8 ? (k - 0.8) / 0.2 : 0, lvl = 115 * sube * (1 - baja);
            const y0 = H - lvl;
            c.globalAlpha = 0.5; c.fillStyle = '#3a78c8'; c.beginPath(); c.moveTo(0, H);
            for (let x = 0; x <= W; x += 8) c.lineTo(x, y0 + Math.sin(x * 0.05 + t * 4) * 3); c.lineTo(W, H); c.fill();
            c.globalAlpha = 0.8; c.fillStyle = '#dff4ff';
            for (let x = 0; x <= W; x += 4) c.fillRect(x, Math.round(y0 + Math.sin(x * 0.05 + t * 4) * 3) - 1, 3, 1);
            if (Math.random() < 0.5 && lvl > 10) Particles.add({ x: Math.random() * W, y: y0, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 30, g: 140, life: 0.6, size: 1, col: '#dff4ff' });
            break;
          }
          case 'despertar': {
            const col = colLeg(D.sp), n = D.n, x = n ? n.px + 8 - cam.x : W / 2, y = n ? n.py - 14 - cam.y : 70;
            c.globalAlpha = Math.max(0, 0.7 * (1 - k * 2)); c.fillStyle = RGBA(col, 1); c.fillRect(0, 0, W, H);   // destello
            c.globalAlpha = 1; brillo(c, x, y, 40 + 30 * Math.sin(Math.min(1, k) * Math.PI), col, 0.7 * (1 - k * 0.6));
            c.globalAlpha = Math.max(0, 1 - k); c.strokeStyle = RGBA(col, 0.9); c.lineWidth = 1;
            for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.6, r0 = 14 + k * 20, r1 = r0 + 18 + k * 40; c.beginPath(); c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); c.stroke(); }
            // dos ojos que se abren
            const ab = Math.min(1, t / 0.5); c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4); c.fillStyle = '#ffffff';
            c.fillRect(Math.round(x - 7), Math.round(y - ab), 4, Math.max(1, Math.round(ab * 2))); c.fillRect(Math.round(x + 3), Math.round(y - ab), 4, Math.max(1, Math.round(ab * 2)));
            break;
          }
          case 'campana': {
            const col = colLeg(D.sp), puntos = D.bells ? D.bells.map(([bx, by, sp]) => [bx * TS + 8 - cam.x, by * TS + 6 - cam.y, colLeg(sp)])
              : D.dos ? [[W / 2 - 60, 60, [255, 214, 110]], [W / 2 + 60, 60, [168, 110, 255]]] : [[D.n ? D.n.px + 8 - cam.x : W / 2, D.n ? D.n.py - 30 - cam.y : 56, col]];
            for (const [x, y, cl] of puntos) {
              brillo(c, x, y, 26, cl, 0.5 * (1 - k));
              for (let i = 0; i < 4; i++) { const tt = t - i * 0.45; if (tt < 0) continue; const r = tt * 70, a = Math.max(0, 0.8 - tt * 0.45); c.globalAlpha = a; c.strokeStyle = RGBA(cl, 1); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); }
              // la campana
              c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.7) / 0.3); const sw = Math.sin(t * 12) * 3 * (1 - k);
              c.translate(Math.round(x), Math.round(y)); c.rotate(sw * 0.06); c.fillStyle = '#3a2a10'; c.fillRect(-7, -6, 14, 12); c.fillRect(-9, 4, 18, 3); c.fillStyle = RGBA(cl, 1); c.fillRect(-6, -5, 12, 10); c.fillRect(-8, 4, 16, 2); c.fillStyle = '#fffbe0'; c.fillRect(-4, -4, 2, 7); c.restore();
            }
            break;
          }
          case 'llamar':
          case 'pasos': {
            for (let i = 0; i < D.golpes.length; i++) if (D.golpes[i] != null && t >= D.golpes[i]) {
              D.golpes[i] = null; sfx(f.tipo === 'pasos' ? 'fx_TIERRA' : 'bump'); Shake.start(f.tipo === 'pasos' ? 2.5 : 1.5, 0.12);
              (D.textos = D.textos || []).push({ t: 0, x: (f.tipo === 'pasos' ? W / 2 : FX_) + (i % 2 ? 10 : -10), y: (f.tipo === 'pasos' ? 60 : FY - 26) });
            }
            for (const s of D.textos || []) { s.t += dt; c.globalAlpha = Math.max(0, 1 - s.t * 1.6); Font.center(c, f.tipo === 'pasos' ? '¡PUM!' : '¡TOC!', Math.round(s.x), Math.round(s.y - s.t * 10), '#fff3a0', '#000'); }
            break;
          }
          case 'radio': {
            const x = W / 2, y = 30, a =Math.min(1, t * 4) * Math.max(0, 1 - Math.max(0, k - 0.8) / 0.2);
            c.globalAlpha = a; c.fillStyle = '#1b1424'; c.fillRect(x - 10, y - 6, 20, 14); c.fillStyle = '#5a4a3a'; c.fillRect(x - 9, y - 5, 18, 12); c.fillStyle = '#ffd166'; c.fillRect(x - 6, y - 2, 6, 6); c.fillStyle = '#1b1424'; c.fillRect(x + 2, y - 2, 4, 1); c.fillRect(x + 2, y + 1, 4, 1); c.fillRect(x + 6, y - 14, 1, 8);
            c.strokeStyle = '#fff3a0'; c.lineWidth = 1;
            for (let i = 0; i < 3; i++) { const ph = ((t * 1.6 + i / 3) % 1); c.globalAlpha = a * (1 - ph); c.beginPath(); c.arc(x + 6, y - 14, 4 + ph * 14, -Math.PI * 0.85, -Math.PI * 0.15); c.stroke(); }
            break;
          }
          case 'amanecer': {
            const a = Math.sin(Math.min(1, k) * Math.PI) * 0.55, g = c.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, 'rgba(255,170,120,' + a * 0.6 + ')'); g.addColorStop(0.6, 'rgba(255,214,140,' + a * 0.35 + ')'); g.addColorStop(1, 'rgba(255,240,200,0)');
            c.fillStyle = g; c.fillRect(0, 0, W, H);
            brillo(c, W - 70, 70 - k * 30, 60, [255, 220, 150], a);
            break;
          }
          case 'noche': {
            const a = Math.min(1, t / 1.2) * (k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1) * 0.5;
            c.fillStyle = 'rgba(14,16,48,' + a + ')'; c.fillRect(0, 0, W, H);
            c.fillStyle = 'rgba(255,255,230,' + a * 1.4 + ')';
            for (let i = 0; i < 24; i++) { const x = (i * 97) % W, y = (i * 53) % 90; if ((i + Math.floor(t * 3)) % 5) c.fillRect(x, y, 1, 1); }
            brillo(c, 60, 40, 22, [230, 230, 255], a * 1.2);
            break;
          }
          case 'dormir': {
            const a = Math.sin(Math.min(1, k) * Math.PI) * 0.35;
            c.fillStyle = 'rgba(20,14,40,' + a + ')'; c.fillRect(0, 0, W, H);
            const focos = Wd.npcs.filter(n => n.def.kind === 'legend').map(n => [n.px + 8 - cam.x, n.py - 24 - cam.y]);
            if (!focos.length) focos.push([W / 2, 80]);
            for (const [x, y] of focos) for (let i = 0; i < 3; i++) { const tt = (t + i * 0.6) % 1.8; c.globalAlpha = Math.max(0, 1 - tt / 1.8) * Math.min(1, t * 2); Font.draw(c, i % 2 ? 'z' : 'Z', Math.round(x + 6 + tt * 8 + i * 3), Math.round(y - tt * 18), '#d8d0ff', '#000'); }
            break;
          }
          case 'huida': {
            const e = D.e; if (!e) break;
            const sx = PX + (fx ? 0 : 14) - 12, sy = PY - 10 - t * 150 * Math.min(1, t * 2);
            c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.6) / 0.4);
            drawEco(c, e, Math.round(sx), Math.round(sy), 0.5, {});
            if (Math.random() < 0.6) Particles.add({ x: sx + 12, y: sy + 30, vx: (Math.random() - 0.5) * 20, vy: 10, life: 0.4, size: 2, col: '#c8bca8' });
            break;
          }
          case 'temblor': {
            const e = D.e; if (!e) break;
            const lx = fx ? PX - 12 : PX + 6, ly = PY - 14, sh = Math.sin(t * 50) * 1.2;
            c.globalAlpha = Math.min(1, t * 4) * Math.max(0, 1 - Math.max(0, k - 0.8) / 0.2);
            c.fillStyle = '#00000038'; c.fillRect(Math.round(lx + 6), Math.round(ly + 26), 12, 3);
            drawEco(c, e, Math.round(lx + sh), Math.round(ly), 0.5, { flip: true });
            const gy = (t * 1.5) % 1; c.fillStyle = '#9fd8ff'; c.fillRect(Math.round(lx + 22), Math.round(ly + 2 + gy * 6), 2, 3);
            break;
          }
          case 'reconoce':
          case 'mano': {
            const n = f.tipo === 'mano' ? 3 : 6;
            for (let i = 0; i < n; i++) { const tt = (t * (f.tipo === 'mano' ? 1.6 : 1) + i / n) % 1; c.globalAlpha = Math.sin(tt * Math.PI) * Math.max(0, 1 - Math.max(0, k - 0.7) / 0.3); corazon(c, (PX + FX_) / 2 + Math.sin(i * 2.1 + t * 2) * 10, (PY + FY) / 2 - 10 - tt * 22, f.tipo === 'mano' ? '#ffd8e0' : '#ff6b8b'); }
            break;
          }
          case 'desvanece': {
            c.globalAlpha = Math.max(0, 1 - k);
            brillo(c, FX_, FY - 6, 18 * (1 + k), [200, 220, 255], 0.6 * (1 - k));
            if (Math.random() < 0.7) Particles.add({ x: FX_ + (Math.random() - 0.5) * 14, y: FY, vy: -30 - Math.random() * 20, life: 0.7, size: 1, col: Math.random() < 0.5 ? '#dfe8ff' : '#9aa6bc' });
            break;
          }
          case 'marcha': {
            const sp = D.sp, col = colLeg(sp), x = D.x0 - cam.x + 8, y = D.y0 - cam.y - 20 - k * k * 140;
            c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.45) / 0.55);
            brillo(c, x, y + 10, 40, col, 0.4);
            try { drawEco(c, makeEcoView(sp, 3), Math.round(x - 24), Math.round(y - 16 + Math.sin(t * 4) * 2), 1); } catch (e) { }
            if (Math.random() < 0.6) Particles.add({ x: x + (Math.random() - 0.5) * 30, y: y + 20, vy: 20, life: 0.8, size: 1, col: RGBA(col, 1) });
            break;
          }
          case 'brillo': {
            for (let i = 0; i < 4; i++) { const a = t * 3 + i * Math.PI / 2, r = 8 + k * 6; c.globalAlpha = Math.max(0, 1 - k); c.fillStyle = '#fff3a0'; c.fillRect(Math.round(PX + Math.cos(a) * r), Math.round(PY - 8 + Math.sin(a) * r), 2, 2); }
            break;
          }
          case 'carro': {
            c.globalAlpha = Math.max(0, 1 - k);
            for (let i = 0; i < 10; i++) { const x = (k * W * 1.3 - i * 18), y = PY + 18 + Math.sin(i) * 3; c.fillStyle = 'rgba(200,184,160,' + (0.5 - i * 0.04) + ')'; c.beginPath(); c.arc(x, y, 5 + i, 0, Math.PI * 2); c.fill(); }
            break;
          }
        }
        c.restore();
      }
      this.list = this.list.filter(f => f.t < f.dur);
    },
  };

  // ---------------------------------------------------------------- enganches
  G.say = async (speaker, pages, opts) => {
    await Actores.antes(speaker, opts);
    const d = new DialogScene(speaker, pages, opts);
    FX.preparar(d, speaker, pages);
    return Scenes.run(d);
  };
  G.ask = async (speaker, text, choices) => {
    await Actores.antes(speaker, null);
    const d = new DialogScene(speaker, text, { choices });
    FX.preparar(d, speaker, text);
    return Scenes.run(d);
  };
  const du = DialogScene.prototype.update;
  DialogScene.prototype.update = function (dt) {
    if (this._fx && this._fxP !== this.p) { this._fxP = this.p; for (const [t, s] of this._fx[this.p] || []) FX.lanzar(t, s); }
    return du.call(this, dt);
  };
  const up = World.update;
  World.update = function (dt) { up.call(this, dt); Actores.update(dt); };
  const dr = World.draw;
  let tPrev = 0;
  World.draw = function (c) {
    const dt = Math.max(0, Math.min(0.05, G.time - (tPrev || G.time))); tPrev = G.time;
    Actores.anim(dt);
    // con un dialogo abierto el mundo no se actualiza: quien estaba andando termina su paso igualmente
    if (Scenes.top() !== this && Scenes.top() instanceof DialogScene) for (const n of this.npcs) if (n.moving) this.updateNpc(n, dt);
    const sx = Math.round(Shake.x), sy = Math.round(Shake.y);
    if (sx || sy) { c.save(); c.translate(sx, sy); }
    dr.call(this, c);
    if (sx || sy) c.restore();
    try { FX.draw(c, this); } catch (e) { console.error(e); FX.list = []; }
  };
  const rn = World.refreshNpcs;
  World.refreshNpcs = function () {
    const antes = this.map && this.player && !Actores.cargando ? Actores.vistos() : null;
    rn.call(this);
    if (antes) try { Actores.cambios(antes); } catch (e) { console.error(e); }
    if (!Actores.list.length) return;
    // si el personaje real aparece a la vista, el actor sobra
    Actores.list = Actores.list.filter(a => {
      if (a.saliendo) return true;
      const real = this.npcs.find(n => !n.actor && imgDeNpc(n) === a.def.img && Actores.visible(n));
      if (real) { Particles.burst(a.px + 8 - this.cam.x, a.py + 6 - this.cam.y, 8, ['#ffffff'], { speed: 30, life: 0.4 }); return false; }
      return true;
    });
    for (const a of Actores.list) if (!this.npcs.includes(a)) this.npcs.push(a);
  };
  const ld = World.load;
  World.load = function (...a) {
    Actores.list = []; FX.list = FX.list.filter(f => f.tipo === 'noche' || f.tipo === 'amanecer');
    Actores.cargando = true;
    try { return ld.apply(this, a); } finally { Actores.cargando = false; }
  };
  window.Actores = Actores; window.EscenaFX = FX;
})();
