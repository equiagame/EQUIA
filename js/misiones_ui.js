'use strict';
// =====================================================================
//  MISIONES (pantallas y enganches): se carga al final, cuando ya existen las escenas y el mundo.
// =====================================================================
for (const [id, it] of Object.entries(ITEMS)) if (it.hold && typeof HELD_INFO !== 'undefined') HELD_INFO[id] = it.stat ? '+1 ' + STAT_N[it.stat] + ' al salir' : it.boost ? '+20% a ' + EL_INFO[it.boost].n : 'Aguanta un golpe';
if (typeof HOLDABLE !== 'undefined') Object.keys(ITEMS).forEach(id => { if (ITEMS[id].hold && !HOLDABLE.includes(id)) HOLDABLE.push(id); });
// Fruta Eco y objetos para equipar en la MOCHILA
(function () {
  const up = BagScene.prototype.update;
  BagScene.prototype.update = async function () {
    if (this.busy) return;
    const it0 = this.menu.item && ITEMS[this.menu.item.id];
    if (it0 && (it0.levelup || it0.hold) && (Input.btn('a') || (Input.mouse.click && Input.hit(10, 30, 210, 200)))) {
      const r = this.menu.update(); if (!r || r.type !== 'select') return;
      const id = r.item.id, it = ITEMS[id];
      if (it.hold && !it.levelup) { Toast.show('Equípalo desde EQUIPO > Objeto equipado', COL.hi); return; }
      this.busy = true;
      const i = await Scenes.run(new PickEcoScene('¿Qué eco se la come?'));
      if (i != null) {
        const e = Game.save.team[i];
        if (e.level >= MAX_LEVEL) { sfx('error'); Toast.show('Ya está al nivel máximo', COL.bad); }
        else {
          Game.save.items[id]--; const hp0 = calcStats(e).hp;
          e.level++; e.xp = Math.max(e.xp, xpTotal(e.level)); e.hp = Math.min(calcStats(e).hp, e.hp + (calcStats(e).hp - hp0));
          sfx('levelup'); Toast.show(ecoName(e) + ' sube al nivel ' + e.level, COL.good);
          if (typeof subirNivelFuera === 'function') await subirNivelFuera(e);
          if (stageForLevel(e.level, e.species) > e.stage) await Scenes.run(new EvolutionScene(e));
          this.build();
        }
      }
      this.busy = false; return;
    }
    return up.call(this);
  };
})();
class MapScene {
  constructor() {
    this.t = 0; const cur = nodeOf(World.mapId);
    this.travel = Keys.has('pase') ? TRAVEL.filter(t => sx().visited[t.map]) : [];
    this.i = Math.max(0, this.travel.findIndex(t => nodeOf(t.map) === cur));
  }
  update(dt) {
    this.t += dt;
    if (Input.btn('b') || Input.btn('menu')) { sfx('back'); Scenes.pop(); return; }
    const n = this.travel.length;
    if (n) {
      if (Input.rep('down') || Input.rep('right')) { this.i = (this.i + 1) % n; sfx('cursor'); }
      if (Input.rep('up') || Input.rep('left')) { this.i = (this.i + n - 1) % n; sfx('cursor'); }
      if (Input.btn('a') || Input.mouse.click) this.go(this.travel[this.i]);
    } else if (Input.btn('a') || Input.mouse.click) { sfx('ok'); Scenes.pop(); }
  }
  async go(t) {
    if (this.busy) return; this.busy = true;
    if (nodeOf(World.mapId) === nodeOf(t.map)) { Toast.show('Ya estás aquí', COL.dim); this.busy = false; return; }
    if (World.map.indoor && !INTERIORS[World.mapId]) { Toast.show('Sal al exterior para viajar', COL.bad); this.busy = false; return; }
    const r = await G.ask('', '¿Viajar en diligencia a ' + t.n + '?', ['Sí', 'No']);
    if (r === 0) { Scenes.pop(); sfx('door'); World.warp(t.map, t.x, t.y, 'down'); }
    this.busy = false;
  }
  draw(c) {
    const SX = x => Math.round(8 + x * 0.8), SY = y => Math.round(y);
    c.fillStyle = '#16233a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1f3a5a'; for (let i = 0; i < 40; i++) c.fillRect((i * 53) % 300, (i * 37) % H, 2, 1);
    c.fillStyle = '#3a5a3a'; c.beginPath(); c.moveTo(SX(60), 270); c.lineTo(SX(40), 190); c.lineTo(SX(6), 150); c.lineTo(SX(26), 90); c.lineTo(SX(90), 70); c.lineTo(SX(100), 10); c.lineTo(SX(384), 10); c.lineTo(SX(400), 120); c.lineTo(SX(392), 270); c.closePath(); c.fill();
    c.fillStyle = '#4a6a46'; c.beginPath(); c.moveTo(SX(70), 270); c.lineTo(SX(55), 190); c.lineTo(SX(26), 150); c.lineTo(SX(46), 98); c.lineTo(SX(100), 82); c.lineTo(SX(112), 22); c.lineTo(SX(372), 22); c.lineTo(SX(388), 120); c.lineTo(SX(380), 270); c.closePath(); c.fill();
    const N = REGION.nodes, V = sx().visited, cur = nodeOf(World.mapId), tg = mainTarget(), tn = tg ? nodeOf(tg.map) : null;
    const seen = k => { const nd = N[k]; if (nd.secret && !V[k]) return false; return V[k] || REGION.links.some(([a, b]) => (a === k && V[b]) || (b === k && V[a])); };
    c.lineWidth = 2;
    for (const [a, b] of REGION.links) { if (!seen(a) || !seen(b)) continue; c.strokeStyle = V[a] && V[b] ? '#d9c29e' : '#6a7a62'; c.beginPath(); c.moveTo(SX(N[a].x), SY(N[a].y)); c.lineTo(SX(N[b].x), SY(N[b].y)); c.stroke(); }
    for (const [k, nd] of Object.entries(N)) {
      if (!seen(k)) continue;
      const v = V[k], big = nd.t === 'pueblo' || nd.t === 'ciudad', r = nd.t === 'ciudad' ? 6 : big ? 5 : nd.t === 'region' ? 7 : 3, X = SX(nd.x), Y = SY(nd.y);
      c.fillStyle = '#1b1424'; c.fillRect(X - r - 1, Y - r - 1, r * 2 + 2, r * 2 + 2);
      c.fillStyle = !v ? '#5a5a6a' : nd.t === 'mazmorra' || nd.t === 'cueva' ? '#a874ff' : big ? '#ffd166' : nd.t === 'region' ? '#7cf29a' : '#d9c29e';
      c.fillRect(X - r, Y - r, r * 2, r * 2);
      if (typeof GYMS !== 'undefined') { const gy = GYMS.find(g => nodeOf(g.host) === k); if (gy && v) { c.fillStyle = '#1b1424'; c.fillRect(X + r - 1, Y - r - 4, 5, 5); c.fillStyle = hasMedal(gy.id) ? gy.col : '#3a3348'; c.fillRect(X + r, Y - r - 3, 3, 3); } }
      if (v && (big || nd.t === 'region' || k === cur || k === tn)) { const lab = nd.n, lw = Font.width(lab), left = nd.lab === 'l' || X + r + 4 + lw > 292; if (nd.lab === 'b') Font.draw(c, lab, Math.min(292 - lw, X - lw / 2), Y + r + 3, '#ffffff', '#1b1424'); else Font.draw(c, lab, left ? X - r - 4 - lw : X + r + 4, Y - 4, '#ffffff', '#1b1424'); }
    }
    if (tn && N[tn] && Math.floor(this.t * 3) % 2 === 0) { const X = SX(N[tn].x), Y = SY(N[tn].y); c.fillStyle = '#ffd166'; c.beginPath(); c.moveTo(X, Y - 16); c.lineTo(X + 5, Y - 9); c.lineTo(X, Y - 6); c.lineTo(X - 5, Y - 9); c.closePath(); c.fill(); }
    if (cur && N[cur]) { const X = SX(N[cur].x), Y = SY(N[cur].y), k = 0.5 + 0.5 * Math.sin(this.t * 6); c.strokeStyle = 'rgba(94,224,255,' + (0.5 + k * 0.5) + ')'; c.lineWidth = 2; c.strokeRect(X - 9, Y - 9, 18, 18); }
    // panel de la derecha
    drawBox(c, 318, 6, 156, 258);
    Font.draw(c, 'MAPA DE EQUIA', 328, 15, COL.hi, COL.shadow);
    Font.draw(c, 'Estás en:', 328, 32, COL.dim); Font.wrap(cur ? N[cur].n : World.map.name, 136).slice(0, 2).forEach((l, i) => Font.draw(c, l, 328, 42 + i * 10, '#5ee0ff'));
    if (tg) { Font.draw(c, 'Objetivo:', 328, 66, COL.dim); Font.wrap(tg.n + (N[tn] && N[tn].n !== tg.n ? ' (' + N[tn].n + ')' : ''), 136).slice(0, 3).forEach((l, i) => Font.draw(c, l, 328, 76 + i * 10, '#ffd166')); }
    Font.draw(c, 'Visitados: ' + Object.keys(N).filter(k => V[k]).length + '/' + Object.keys(N).length, 328, 112, COL.dim);
    c.fillStyle = '#ffd166'; c.fillRect(328, 128, 6, 6); Font.draw(c, 'Pueblo', 338, 127, COL.text);
    c.fillStyle = '#d9c29e'; c.fillRect(400, 129, 4, 4); Font.draw(c, 'Ruta', 408, 127, COL.text);
    c.fillStyle = '#a874ff'; c.fillRect(328, 141, 6, 6); Font.draw(c, 'Cueva/ruinas', 338, 140, COL.text);
    c.fillStyle = '#3a3348'; c.fillRect(328, 154, 6, 6); c.fillStyle = '#ffd166'; c.fillRect(329, 155, 4, 4); Font.draw(c, 'Gimnasio', 338, 153, COL.text);
    if (this.travel.length) {
      const t = this.travel[this.i]; Font.draw(c, 'DILIGENCIA', 328, 178, COL.accent, COL.shadow); Font.draw(c, '< ' + t.n + ' >', 328, 192, COL.hi);
      Font.draw(c, 'Arriba/abajo: elegir', 328, 214, COL.dim); Font.draw(c, 'A: viajar   B: salir', 328, 226, COL.dim);
      const nd = N[nodeOf(t.map)]; if (nd) { c.strokeStyle = '#ff8c42'; c.lineWidth = 1; c.strokeRect(SX(nd.x) - 11, SY(nd.y) - 11, 22, 22); }
    } else Font.wrap(Keys.has('pase') ? 'Visita pueblos para poder viajar en diligencia.' : 'Sin pase de diligencia. En la oficina del puerto de Puerto Ceniza lo dan a quien tenga 3 medallas.', 136).forEach((l, i) => Font.draw(c, l, 328, 178 + i * 10, COL.dim));
  }
}
// ---------------------------------------------------------------- pantalla de misiones
class QuestScene {
  constructor() { this.tab = 0; this.i = 0; }
  lists() {
    const all = Object.values(QUESTS);
    return [null, all.filter(q => Quest.on(q.id)).concat(all.filter(q => !Quest.st(q.id) && q.avail && q.avail())), all.filter(q => Quest.done(q.id))];
  }
  update() {
    if (Input.btn('b') || Input.btn('menu')) { sfx('back'); Scenes.pop(); return; }
    if (Input.rep('right')) { this.tab = (this.tab + 1) % 3; this.i = 0; sfx('cursor'); }
    if (Input.rep('left')) { this.tab = (this.tab + 2) % 3; this.i = 0; sfx('cursor'); }
    if (Input.mouse.click) for (let k = 0; k < 3; k++) if (Input.hit(10 + k * 154, 8, 150, 18)) { this.tab = k; this.i = 0; }
    const L = this.lists()[this.tab];
    if (L && L.length) {
      if (Input.rep('down')) { this.i = (this.i + 1) % L.length; sfx('cursor'); }
      if (Input.rep('up')) { this.i = (this.i + L.length - 1) % L.length; sfx('cursor'); }
    }
  }
  draw(c) {
    drawBgPattern(c);
    ['OBJETIVO', 'MISIONES', 'COMPLETADAS'].forEach((t, k) => { drawBox(c, 10 + k * 154, 6, 150, 20, k === this.tab ? 'gold' : 'dark'); Font.center(c, t, 85 + k * 154, 12, k === this.tab ? COL.hi : COL.dim, COL.shadow); });
    if (this.tab === 0) return this.drawMain(c);
    const L = this.lists()[this.tab];
    drawBox(c, 6, 30, 200, 234);
    if (!L.length) Font.draw(c, this.tab === 1 ? 'Nada pendiente. ¡Explora!' : 'Aún ninguna.', 16, 42, COL.dim);
    L.slice(0, 15).forEach((q, k) => {
      const y = 40 + k * 15, sel = k === this.i, on = Quest.on(q.id);
      if (sel) { c.fillStyle = 'rgba(255,209,102,0.15)'; c.fillRect(10, y - 3, 192, 14); }
      c.fillStyle = Quest.done(q.id) ? '#3bb273' : on ? (q.cat === 'gym' ? '#ff8c42' : '#ffd166') : '#5a5070'; c.fillRect(14, y, 7, 7);
      Font.draw(c, q.t, 26, y, sel ? COL.hi : on || Quest.done(q.id) ? COL.text : COL.dim, COL.shadow);
    });
    const q = L[this.i]; if (!q) return;
    drawBox(c, 210, 30, W - 216, 234);
    Font.draw(c, q.t, 220, 40, COL.hi, COL.shadow);
    Font.draw(c, (q.cat === 'gym' ? 'Misión de gimnasio · ' : 'Secundaria · ') + q.giver, 220, 53, q.cat === 'gym' ? '#ff8c42' : COL.accent);
    let y = 68;
    // las que aun no has empezado no se explican: solo dicen donde empezar
    Font.wrap(Quest.st(q.id) ? q.d : '???', W - 236).slice(0, 5).forEach(l => { Font.draw(c, l, 220, y, Quest.st(q.id) ? COL.text : COL.dim); y += 10; });
    y += 6;
    if (Quest.st(q.id)) (q.steps || []).forEach((s, k) => { const d = Quest.done(q.id) || s.done(); if (k > Quest.stepIdx(q.id) && !Quest.done(q.id)) return; c.fillStyle = d ? '#3bb273' : '#ffd166'; c.fillRect(222, y + 1, 5, 5); Font.wrap(s.t, W - 248).slice(0, 2).forEach((l, j) => Font.draw(c, l, 232, y + j * 10, d ? COL.dim : COL.text)); y += 10 * Math.min(2, Font.wrap(s.t, W - 248).length) + 3; });
    else { Font.draw(c, 'Para empezar: ' + (q.start || q.giver), 220, y, COL.dim); y += 12; }
    if (q.rewardText) { Font.draw(c, 'Recompensa:', 220, 232, '#ffd166'); Font.wrap(q.rewardText, W - 240).slice(0, 2).forEach((l, i) => Font.draw(c, l, 220, 242 + i * 10, COL.text)); }
  }
  drawMain(c) {
    const ch = chapterOf();
    drawBox(c, 6, 30, W - 12, 112);
    Font.draw(c, 'CAPÍTULO ' + ch + ' · ' + CHAPTERS[ch][0].toUpperCase(), 16, 40, COL.hi, COL.shadow);
    Font.wrap(storyHintBase(), W - 40).slice(0, 6).forEach((l, i) => Font.draw(c, l, 16, 56 + i * 11, COL.text));
    const tg = mainTarget(); if (tg) Font.draw(c, 'Próximo destino: ' + tg.n + (REGION.nodes[nodeOf(tg.map)] ? ' (' + REGION.nodes[nodeOf(tg.map)].n + ')' : ''), 16, 128, '#ffd166');
    drawBox(c, 6, 146, W - 12, 118);
    const g = GYMS.find(x => !hasMedal(x.id));
    Font.draw(c, 'GIMNASIOS · ' + medals().length + ' de 8 medallas', 16, 156, COL.hi, COL.shadow);
    if (!g) { Font.draw(c, '¡Tienes las 8 medallas! La Liga de Equia te espera en Ciudad Corona.', 16, 172, COL.good); return; }
    Font.draw(c, 'Siguiente: Gimnasio ' + EL_INFO[g.type].n + ' · ' + g.title, 16, 172, g.col, COL.shadow);
    Font.draw(c, 'Dónde: ' + g.where, 16, 184, COL.text);
    Font.draw(c, 'Nivel de sus ecos: ' + g.team[0][1] + '-' + g.team[g.team.length - 1][1], 16, 196, COL.dim);
    const gate = typeof gymGate === 'function' ? gymGate(g) : null;
    Font.wrap(gate ? 'Antes: ' + gate : 'El gimnasio está abierto. ¡Adelante!', W - 40).slice(0, 3).forEach((l, i) => Font.draw(c, l, 16, 212 + i * 11, gate ? '#ffb347' : COL.good));
    const act = Object.values(QUESTS).filter(q => Quest.on(q.id)).length;
    Font.right(c, 'Misiones activas: ' + act, W - 16, 156, COL.dim);
  }
}
// ---------------------------------------------------------------- diario
class DiaryScene {
  constructor() { this.tab = 0; this.i = 0; }
  list() {
    if (this.tab === 0) return Object.keys(DOCS).filter(id => Docs.has(id)).sort((a, b) => DOC_CATS.indexOf(DOCS[a].cat) - DOC_CATS.indexOf(DOCS[b].cat));
    if (this.tab === 1) return Object.keys(KEY_ITEMS).filter(id => Keys.has(id));
    if (this.tab === 3) return REVELACIONES.map((r, i) => i).filter(i => REVELACIONES[i].when());
    return sx().eggs.map((e, i) => i);
  }
  async update() {
    if (this.busy) return;
    if (Input.btn('b') || Input.btn('menu')) { sfx('back'); Scenes.pop(); return; }
    if (Input.rep('right')) { this.tab = (this.tab + 1) % 4; this.i = 0; sfx('cursor'); }
    if (Input.rep('left')) { this.tab = (this.tab + 3) % 4; this.i = 0; sfx('cursor'); }
    if (Input.mouse.click) for (let k = 0; k < 4; k++) if (Input.hit(8 + k * 117, 8, 114, 18)) { this.tab = k; this.i = 0; }
    const L = this.list();
    if (L.length) {
      if (Input.rep('down')) { this.i = (this.i + 1) % L.length; sfx('cursor'); }
      if (Input.rep('up')) { this.i = (this.i + L.length - 1) % L.length; sfx('cursor'); }
      if (this.tab === 0 && Input.btn('a')) { this.busy = true; const d = DOCS[L[this.i]]; await G.say('', ['«' + d.t + '»'].concat(d.txt)); this.busy = false; }
      if (this.tab === 3 && Input.btn('a')) { this.busy = true; const r = REVELACIONES[L[this.i]]; await G.say('', ['«' + r.t + '»'].concat(r.txt())); this.busy = false; }
    }
  }
  draw(c) {
    drawBgPattern(c);
    ['DOCUMENTOS ' + sx().docs.length + '/' + Object.keys(DOCS).length, 'OBJETOS CLAVE', 'HUEVOS', 'OTRO BANDO'].forEach((t, k) => { drawBox(c, 8 + k * 117, 6, 114, 20, k === this.tab ? 'gold' : 'dark'); Font.center(c, t, 65 + k * 117, 12, k === this.tab ? COL.hi : COL.dim, COL.shadow); });
    const L = this.list();
    drawBox(c, 6, 30, 210, 234);
    if (!L.length) Font.wrap(['Lee cartas, libros, fotos e inscripciones para descubrir qué pasó en la guerra.', 'Aún no tienes objetos clave.', 'Algunos vecinos regalan huevos de eco a quien lo merece.', 'Lo que descubras del otro bando se apuntará aquí.'][this.tab], 190).forEach((l, i) => Font.draw(c, l, 16, 42 + i * 11, COL.dim));
    const top = clamp(this.i - 7, 0, Math.max(0, L.length - 15));
    L.slice(top, top + 15).forEach((id, k) => {
      const y = 40 + k * 15, sel = top + k === this.i;
      if (sel) { c.fillStyle = 'rgba(255,209,102,0.15)'; c.fillRect(10, y - 3, 202, 14); }
      const lab = this.tab === 0 ? DOCS[id].t : this.tab === 1 ? KEY_ITEMS[id].n : this.tab === 3 ? (top + k + 1) + '. ' + REVELACIONES[id].t : 'Huevo de Eco';
      Font.draw(c, lab, 16, y, sel ? COL.hi : COL.text, COL.shadow);
    });
    const id = L[this.i]; if (id == null) return;
    drawBox(c, 220, 30, W - 226, 234);
    if (this.tab === 0) { const d = DOCS[id]; Font.draw(c, d.cat.toUpperCase(), 230, 40, COL.accent); Font.wrap(d.t, W - 246).forEach((l, i) => Font.draw(c, l, 230, 54 + i * 10, COL.hi, COL.shadow)); Font.draw(c, 'Encontrado en: ' + d.where, 230, 80, COL.dim); Font.wrap(d.txt[0], W - 246).slice(0, 10).forEach((l, i) => Font.draw(c, l, 230, 98 + i * 10, COL.text)); Font.draw(c, 'A: leer entero', 230, 248, COL.dim); }
    else if (this.tab === 3) { const r = REVELACIONES[id]; Font.draw(c, capi(rivalF().la).toUpperCase(), 230, 40, rivalF().col); Font.wrap(r.t, W - 246).forEach((l, i) => Font.draw(c, l, 230, 54, COL.hi, COL.shadow)); let y = 72; for (const p of r.txt()) { for (const l of Font.wrap(p, W - 246)) { if (y < 238) Font.draw(c, l, 230, y, COL.text); y += 10; } y += 4; } Font.draw(c, 'Descubierto ' + L.length + ' de ' + REVELACIONES.length, 230, 248, COL.dim); }
    else if (this.tab === 1) { const k = KEY_ITEMS[id]; Font.draw(c, k.n, 230, 42, COL.hi, COL.shadow); Font.wrap(k.d, W - 246).forEach((l, i) => Font.draw(c, l, 230, 60 + i * 10, COL.text)); }
    else { const e = sx().eggs[id]; Font.draw(c, 'Huevo de Eco', 230, 42, COL.hi, COL.shadow); Font.draw(c, 'Te lo dio: ' + (e.from || '???'), 230, 58, COL.text); Font.wrap(e.steps > 400 ? 'Parece que tardará mucho en nacer.' : e.steps > 150 ? 'A veces se mueve. ¡Le falta poco!' : '¡Se oyen ruidos dentro! Nacerá muy pronto.', W - 246).forEach((l, i) => Font.draw(c, l, 230, 74 + i * 10, COL.dim)); }
  }
}
// ---------------------------------------------------------------- enganches con el mundo
// el objetivo sin la coletilla de medallas (la pantalla de misiones ya las muestra aparte)
const storyHintBase = () => (typeof window.STORY_HINT_BASE === 'function' ? window.STORY_HINT_BASE() : storyHint());
(function () {
  const load = World.load.bind(World);
  World.load = function (id, x, y, dir) { load(id, x, y, dir); if (Game.save) sx().visited[id] = 1; };
  const step = World.onStep;
  World.onStep = async function () { Eggs.step(); return step.call(this); };
})();
// marcas del minimapa: el objetivo de la historia y lo que piden tus misiones en este mapa
Minimap.extraMarks = function (Wd) {
  const out = [], tg = mainTarget();
  if (tg && tg.map === Wd.mapId) out.push({ x: tg.x, y: tg.y, col: '#ffd166', star: true });
  for (const q of Object.values(QUESTS)) if (Quest.on(q.id) && q.target) { const t = q.target(); if (t && t.map === Wd.mapId) out.push({ x: t.x, y: t.y, col: q.cat === 'gym' ? '#ff8c42' : '#fff3a0', star: true }); }
  return out;
};
// ---------------------------------------------------------------- tiendas de los pueblos nuevos
Object.assign(SHOPS, {
  robledal: () => ['esfera', 'superesfera', 'pocion', 'superpocion', 'remedio'],
  cala: () => ['esfera', 'superesfera', 'superpocion', 'remedio', 'tonico', 'revivir'],
  piedrahonda: () => ['superesfera', 'ultraesfera', 'superpocion', 'remedio', 'tonico', 'revivir'],
  refugio: () => ['superesfera', 'ultraesfera', 'superpocion', 'maxipocion', 'remedio', 'tonico', 'revivir'],
  escarcha: () => ['superesfera', 'ultraesfera', 'superpocion', 'maxipocion', 'remedio', 'tonico', 'revivir', 'baya_aguante'],
  concordia: () => ['esfera', 'superesfera', 'ultraesfera', 'pocion', 'superpocion', 'maxipocion', 'remedio', 'tonico', 'revivir'],
  concordia_esp: () => ['cinta_fuerza', 'gafas_foco', 'coraza_roble', 'velo_seda', 'pluma_veloz', 'baya_aguante'],
});
// ---------------------------------------------------------------- viaje rapido: pueblos nuevos
TRAVEL.splice(1, 0, { id: 'robledal', n: 'Aldea Robledal', map: 'robledal', x: 18, y: 13 });
TRAVEL.splice(3, 0, { id: 'cala', n: 'Cala Brisa', map: 'cala', x: 21, y: 10 });
TRAVEL.push({ id: 'piedrahonda', n: 'Piedrahonda', map: 'piedrahonda', x: 19, y: 13 }, { id: 'refugio', n: 'Refugio Cumbre', map: 'refugio', x: 16, y: 15 },
  { id: 'escarcha', n: 'Villa Escarcha', map: 'escarcha', x: 18, y: 16 }, { id: 'concordia', n: 'Ciudad Concordia', map: 'concordia', x: 23, y: 23 });
// ---------------------------------------------------------------- ritmo de la historia: el faro y la ultima campana piden medallas
MAPS.villa.npcs.push(palNpc('bl_cabo2', 38, 26, 'left', PAL.guardia, 'VIGÍA DEL CABO', async () => G.say('VIGÍA DEL CABO', ['El cabo del faro está abierto, pero allí arriba hay gente de los dos bandos con los nervios de punta.', 'Solo dejamos pasar a entrenadores con cuatro medallas. Tienes ' + nMed() + '.']), { cond: () => ST() >= 50 && ST() < 70 && nMed() < 4 }));
(function () {
  const base = Story.faroDoor.bind(Story);
  Story.faroDoor = async function () {
    const s = ST();
    if (s >= 71 && s < 75 && nMed() < 7) return G.say('IVO', ['El cordón del santuario se levanta en seis días... pero no pienso entrar sin estar preparados.', 'Ahí dentro nos esperan los dos legendarios. Consigue siete medallas y vuelve: yo te espero aquí.', 'Tienes ' + nMed() + '. Céfira en Cala Brisa, Fermín en la Forja y Nieves en Villa Escarcha esperan aspirantes.']);
    return base();
  };
})();
// ---------------------------------------------------------------- casillas de los habitantes: nadie de pie sobre un arbol o una roca
(function () {
  const GROUND = ['.', ',', 's', '=', 'n', 'c', 'O', 'm', 'p'];
  for (const [id, m] of Object.entries(MAPS)) {
    if (!m.mundo && id !== 'gruta') continue;
    const d = Object.getOwnPropertyDescriptor(m, 'rows'); if (!d || d.get) continue;
    const R = m.rows.map(r => r.split(''));
    for (const n of m.npcs || []) {
      if (n.x == null || n.kind === 'legend' || !R[n.y] || !SOLID.has(R[n.y][n.x])) continue;
      if (n.kind === 'eco' && R[n.y][n.x] === '~') continue;   // ecos de agua, en el agua
      const cnt = {}; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const c = R[n.y + b] && R[n.y + b][n.x + a]; if (GROUND.includes(c)) cnt[c] = (cnt[c] || 0) + 1; }
      R[n.y][n.x] = Object.keys(cnt).sort((p, q) => cnt[q] - cnt[p])[0] || '.';
    }
    m.rows = R.map(r => r.join(''));
  }
})();
// ---------------------------------------------------------------- dificultad: ajusta a los rivales al empezar cada combate de la aventura
(function () {
  const base = World.battle.bind(World);
  World.battle = function (o) {
    const D = DIFICULTAD[difIdx()];
    if (D.lv || D.items || D.ai) {
      const list = o.enemy ? o.enemy.team : [o.enemyEco];
      list.forEach((e, i) => {
        if (!e || SPECIES[e.species].legend) return;
        const L = clamp(e.level + D.lv, 2, MAX_LEVEL);
        if (L !== e.level) { e.level = L; e.xp = xpTotal(L); const st = stageForLevel(L, e.species); if (st > e.stage && !(SPECIES[e.species].forms === 2 && e.stage === 1 && st < 3)) e.stage = st; e.hp = calcStats(e).hp; }
        if (D.items && o.enemy && i === list.length - 1 && !e.item) e.item = 'baya_aguante';
      });
      if (D.ai && o.enemy && o.kind !== 'wild') o.enemy.diff = Math.max(o.enemy.diff || 0, D.ai);
    }
    return base(o);
  };
})();
// ---------------------------------------------------------------- partidas de antes de la ampliacion: ayuda para ponerse al dia
window.addEventListener('DOMContentLoaded', function () {   // Game se define en main.js, que carga despues
  const ns = Game.newSave.bind(Game);
  Game.newSave = function (...a) { const r = ns(...a); this.save.curva2 = true; return r; };
  const sw = Game.startWorld.bind(Game);
  Game.startWorld = function () {
    const r = sw();
    const s = Game.save;
    // partidas que empezaron con 5 esferas: si aun van por el principio, reciben las 10 que faltan
    if (s && !s.bolas15) {
      s.bolas15 = true;
      if (ST() >= 10 && ST() < 20) { Game.addItem('esfera', 10); Toast.show('El profesor te envía 10 Esferas Eco más', COL.hi); }
      Game.write(true);
    }
    if (s && !s.curva2) {
      s.curva2 = true;
      const target = progLv() - 2, all = s.team.concat(s.reserve || []), top = Math.max(0, ...s.team.map(e => e.level));
      if (ST() >= 10 && top < target - 2) World.runScript(async () => {
        await G.say('', ['EQUIA ha crecido: hay pueblos nuevos, gimnasios en otros lugares y los rivales son más fuertes que antes.', 'Para tu punto de la aventura se recomienda un nivel cercano a ' + target + '. Tu eco más fuerte tiene nivel ' + top + '.']);
        const a = await G.ask('', '¿Subir a tu equipo y tu reserva hasta el nivel ' + target + '? (Los que ya lo superan no cambian.)', ['Sí, ponerme al día', 'No, prefiero entrenar']);
        if (a === 0) {
          let n = 0;
          for (const e of all) if (e.level < target) { e.level = target; e.xp = xpTotal(target); const st = stageForLevel(target, e.species); if (st > e.stage) e.stage = SPECIES[e.species].forms === 2 ? 3 : st; e.hp = calcStats(e).hp; e.status = null; n++; }
          sfx('levelup'); await G.say('', [n + ' ecos han subido al nivel ' + target + '. Puedes cambiar sus poderes en la FORJA.']);
        } else await G.say('', ['De acuerdo. Si te cuesta, en OPCIONES puedes poner la dificultad en Fácil.']);
        Game.write(true);
      });
      else Game.write(true);
    }
    return r;
  };
});
// ---------------------------------------------------------------- combates obligados (js/combates_obligados.js): al pisar su zona, el guardian se acerca y lucha
(function () {
  const inZone = (p, z) => p.x >= z[0] && p.x < z[0] + z[2] && p.y >= z[1] && p.y < z[1] + z[3];
  // camino corto (BFS) del guardian hasta una casilla junto al jugador
  function ruta(Wd, n) {
    const p = Wd.player, goals = new Set([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (p.x + a) + ',' + (p.y + b)));
    if (goals.has(n.x + ',' + n.y)) return [];
    const prev = new Map([[n.x + ',' + n.y, null]]), q = [[n.x, n.y]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [d, [a, b]] of Object.entries(DIRS)) {
        const nx = x + a, ny = y + b, k = nx + ',' + ny;
        if (prev.has(k) || Math.abs(nx - n.x) + Math.abs(ny - n.y) > 24 || Wd.blocked(nx, ny, n) || (nx === p.x && ny === p.y)) continue;
        prev.set(k, [x + ',' + y, d]);
        if (goals.has(k)) { const out = []; let c = k; while (prev.get(c)) { const [pk, dd] = prev.get(c); out.unshift(dd); c = pk; } return out; }
        q.push([nx, ny]);
      }
    }
    return null;
  }
  window.rutaNpc = ruta;   // lo usan tambien los encuentros de la historia (js/encuentros.js)
  async function combateObligado(Wd, n) {
    const p = Wd.player;
    n.emote = { t: 0 }; sfx('encounter'); await wait(0.7);
    const path = ruta(Wd, n) || [];
    for (const d of path) await Wd.moveNpc(n, d);
    const dx = p.x - n.x, dy = p.y - n.y;
    n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[n.dir];
    await Wd.trainerBattle(n, false);
  }
  const step = World.onStep;
  World.onStep = async function () {
    const p = this.player;
    const n = this.npcs.find(o => o.def.trainer && o.def.obligado && !Game.flag(o.def.trainer.flag) && inZone(p, o.def.obligado));
    if (n && !(this.map.warps || []).some(w => w.x === p.x && w.y === p.y)) { Game.save.x = p.x; Game.save.y = p.y; Game.save.dir = p.dir; return this.runScript(() => combateObligado(this, n)); }
    return step.call(this);
  };
})();

// ---------------------------------------------------------------- el dia del homenaje llega tras las semanas de entrenamiento (4 medallas)
(function () {
  MAPS.villa.onEnter = async () => {
    if (ST() >= 10 && ST() < 20) {
      if (nMed() >= 4) return Story.homenaje();
      if (!World._avisoHomenaje) { World._avisoHomenaje = true; await nar(['Puerto Ceniza se prepara para el homenaje del armisticio. Todavía faltan días: los dos bandos ensayan la lectura de los nombres.', 'Aprovecha las semanas que quedan para entrenar por la región (mira MISIONES).']); }
    }
  };
})();
