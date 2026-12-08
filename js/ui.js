'use strict';
// =====================================================================
//  UI: cajas, menus, dialogos, entrada de nombre, avisos
// =====================================================================
const COL = { text: '#f4f1de', dim: '#9a93b8', shadow: '#120c22', hi: '#ffd166', bad: '#ff6b6b', good: '#7cf29a', accent: '#8fd3ff' };

function drawBox(c, x, y, w, h, style = 'dark') {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const st = {
    dark: ['#120c22', '#e9e4ff', '#5d4f96', '#2a2050', '#1d1638'],
    gold: ['#120c22', '#fff3c4', '#b08a2a', '#3a2a10', '#251a08'],
    red: ['#120c22', '#ffd6d6', '#9a3a4a', '#40141f', '#2a0c14'],
    blue: ['#120c22', '#d6ecff', '#3a6a9a', '#10283f', '#0a1a2a'],
    clear: ['#120c22', '#e9e4ff', '#5d4f96', '#2a205099', '#1d163899'],
  }[style] || ['#120c22', '#e9e4ff', '#5d4f96', '#2a2050', '#1d1638'];
  c.fillStyle = st[0]; c.fillRect(x + 1, y, w - 2, h); c.fillRect(x, y + 1, w, h - 2);
  c.fillStyle = st[1]; c.fillRect(x + 2, y + 1, w - 4, h - 2); c.fillRect(x + 1, y + 2, w - 2, h - 4);
  c.fillStyle = st[2]; c.fillRect(x + 2, y + 2, w - 4, h - 4);
  const g = c.createLinearGradient(0, y + 3, 0, y + h - 3); g.addColorStop(0, st[3]); g.addColorStop(1, st[4]);
  c.fillStyle = g; c.fillRect(x + 3, y + 3, w - 6, h - 6);
}
function drawCursor(c, x, y, col = COL.hi) {
  const b = Math.floor(G.time * 4) % 2;
  Font.draw(c, '▶', x + b, y, col, COL.shadow);
}
function drawBar(c, x, y, w, h, frac, col, back = '#1b1424', border = true) {
  frac = clamp(frac, 0, 1);
  if (border) { c.fillStyle = '#120c22'; c.fillRect(x - 1, y - 1, w + 2, h + 2); }
  c.fillStyle = back; c.fillRect(x, y, w, h);
  const fw = Math.round(w * frac);
  c.fillStyle = col; c.fillRect(x, y, fw, h);
  c.fillStyle = '#ffffff40'; c.fillRect(x, y, fw, 1);
}
function hpColor(f) { return f > 0.5 ? '#5ee07a' : f > 0.2 ? '#ffd23f' : '#ff4d5e'; }
function drawElTag(c, el, x, y) {
  const info = EL_INFO[el]; const w = Font.width(info.n.toUpperCase()) + 14;
  c.fillStyle = '#120c22'; c.fillRect(x, y, w, 11);
  c.fillStyle = info.d; c.fillRect(x + 1, y + 1, w - 2, 9);
  c.drawImage(Icons.el(el), x + 2, y + 2);
  Font.draw(c, info.n.toUpperCase(), x + 11, y + 2, '#ffffff', COL.shadow);
  return w;
}
// etiquetas de uno o dos tipos seguidas; devuelve el ancho total
function drawElTags(c, els, x, y, gap = 3) {
  if (!Array.isArray(els)) els = [els];
  let w = 0; els.forEach((t, i) => { w += drawElTag(c, t, x + w, y) + (i < els.length - 1 ? gap : 0); });
  return w;
}
// iconos (gemas) de uno o dos tipos
function drawElIcons(c, els, x, y) {
  if (!Array.isArray(els)) els = [els];
  els.forEach((t, i) => c.drawImage(Icons.el(t), x + i * 9, y));
  return els.length * 9;
}

// ---------------------------------------------------------------- menu generico
class Menu {
  constructor(items, opts = {}) {
    this.items = items; this.i = opts.start || 0; this.cols = opts.cols || 1;
    this.x = opts.x || 0; this.y = opts.y || 0; this.w = opts.w || 120; this.rowH = opts.rowH || 13;
    this.colW = opts.colW || Math.floor((this.w - 16) / this.cols); this.box = opts.box !== false; this.pad = opts.pad || 8;
    this.cancel = opts.cancel !== false; this.title = opts.title || null; this.style = opts.style || 'dark';
    this.maxRows = opts.maxRows || 99; this.scroll = 0; this.onMove = opts.onMove || null;
    const rows = Math.min(this.maxRows, Math.ceil(items.length / this.cols));
    this.h = opts.h || rows * this.rowH + this.pad * 2 - 2 + (this.title ? 12 : 0);
  }
  get item() { return this.items[this.i]; }
  itemRect(idx) {
    const col = idx % this.cols, row = Math.floor(idx / this.cols) - this.scroll;
    return { x: this.x + this.pad + 8 + col * this.colW, y: this.y + this.pad + (this.title ? 12 : 0) + row * this.rowH - 2, w: this.colW, h: this.rowH };
  }
  update() {
    const n = this.items.length, old = this.i;
    if (Input.rep('down')) this.i = this.i + this.cols < n ? this.i + this.cols : (this.cols === 1 ? 0 : this.i);
    if (Input.rep('up')) this.i = this.i - this.cols >= 0 ? this.i - this.cols : (this.cols === 1 ? n - 1 : this.i);
    if (this.cols > 1) {
      if (Input.rep('right') && this.i % this.cols < this.cols - 1 && this.i + 1 < n) this.i++;
      if (Input.rep('left') && this.i % this.cols > 0) this.i--;
    }
    // raton
    let clicked = false;
    if (Input.usingMouse) for (let k = 0; k < n; k++) {
      const r = this.itemRect(k); const row = Math.floor(k / this.cols) - this.scroll;
      if (row < 0 || row >= this.maxRows) continue;
      if (Input.hit(r.x - 8, r.y, r.w, r.h)) { if (Input.mouse.moved) this.i = k; if (Input.mouse.click) { this.i = k; clicked = true; } }
    }
    const row = Math.floor(this.i / this.cols);
    if (row < this.scroll) this.scroll = row;
    if (row >= this.scroll + this.maxRows) this.scroll = row - this.maxRows + 1;
    if (old !== this.i) { sfx('cursor'); this.onMove && this.onMove(this.i); }
    if (Input.btn('a') || clicked) {
      const it = this.items[this.i];
      if (it && it.disabled) { sfx('error'); return null; }
      sfx('ok'); return { type: 'select', index: this.i, item: it };
    }
    if (this.cancel && Input.btn('b')) { sfx('back'); return { type: 'cancel' }; }
    return null;
  }
  draw(c) {
    if (this.box) drawBox(c, this.x, this.y, this.w, this.h, this.style);
    if (this.title) Font.draw(c, this.title, this.x + this.pad + 2, this.y + this.pad, COL.hi, COL.shadow);
    for (let k = 0; k < this.items.length; k++) {
      const row = Math.floor(k / this.cols) - this.scroll; if (row < 0 || row >= this.maxRows) continue;
      const it = this.items[k], r = this.itemRect(k);
      const col = it.disabled ? COL.dim : (it.color || COL.text);
      if (it.draw) it.draw(c, r.x, r.y + 2, k === this.i);
      else {
        Font.draw(c, it.label, r.x, r.y + 2, k === this.i ? (it.disabled ? COL.dim : COL.hi) : col, COL.shadow);
        if (it.right != null) Font.right(c, String(it.right), r.x + r.w - 12, r.y + 2, k === this.i ? COL.hi : (it.rightColor || COL.dim), COL.shadow);
      }
      if (k === this.i) drawCursor(c, r.x - 9, r.y + 2);
    }
    if (this.scroll > 0) Font.draw(c, '▲', this.x + this.w - 12, this.y + 4, COL.dim);
    if (Math.ceil(this.items.length / this.cols) > this.scroll + this.maxRows) Font.draw(c, '▼', this.x + this.w - 12, this.y + this.h - 11, COL.dim);
  }
}

// ---------------------------------------------------------------- dialogo
class DialogScene {
  constructor(speaker, pages, opts = {}) {
    this.transparent = true;
    this.speaker = speaker; this.choices = opts.choices || null;
    this.portrait = opts.portrait || (opts.top ? null : portraitFor(speaker)); // ilustracion del NPC que habla
    this.pages = [];
    const maxW = W - 40;
    (Array.isArray(pages) ? pages : [pages]).forEach(p => {
      const lines = Font.wrap(p, maxW);
      for (let i = 0; i < lines.length; i += 3) this.pages.push(lines.slice(i, i + 3));
    });
    this.p = 0; this.chars = 0; this.menu = null; this.done = false; this.blip = 0;
    this.y = opts.top ? 6 : H - 58;
  }
  get pageText() { return this.pages[this.p].join('\n'); }
  update(dt) {
    const total = this.pageText.length;
    const speed = [30, 55, 110][G.opts.textSpeed != null ? G.opts.textSpeed : 1] || 55;
    if (this.chars < total) {
      const before = Math.floor(this.chars);
      this.chars = Math.min(total, this.chars + dt * speed);
      if (Math.floor(this.chars) !== before && (this.blip++ % 3 === 0)) sfx('text');
      if (Input.btn('a') || Input.btn('b') || Input.mouse.click) this.chars = total;
      return;
    }
    const last = this.p === this.pages.length - 1;
    if (last && this.choices) {
      if (!this.menu) {
        const w = Math.max(...this.choices.map(s => Font.width(s))) + 34;
        this.menu = new Menu(this.choices.map(s => ({ label: s })), { x: W - w - 8, y: this.y - this.choices.length * 13 - 18, w, cancel: false });
      }
      const r = this.menu.update();
      if (r) Scenes.pop(r.index);
      return;
    }
    if (Input.btn('a') || Input.btn('b') || Input.mouse.click) {
      if (last) Scenes.pop(); else { this.p++; this.chars = 0; sfx('cursor'); }
    }
  }
  draw(c) {
    const y = this.y;
    if (this.portrait) {
      const h = 150, w = this.portrait.width * h / this.portrait.height;
      c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      c.drawImage(this.portrait, Math.round(W - w - 12), y - h + 8, w, h); c.restore();
    }
    drawBox(c, 6, y, W - 12, 52);
    if (this.speaker) {
      const w = Font.width(this.speaker) + 14;
      drawBox(c, 12, y - 13, w, 16, 'gold');
      Font.draw(c, this.speaker, 19, y - 9, COL.hi, COL.shadow);
    }
    let left = Math.floor(this.chars);
    this.pages[this.p].forEach((ln, i) => {
      const s = ln.slice(0, Math.max(0, left)); left -= ln.length + 1;
      Font.draw(c, s, 18, y + 9 + i * 12, COL.text, COL.shadow);
    });
    if (this.chars >= this.pageText.length && !(this.p === this.pages.length - 1 && this.choices)) {
      if (Math.floor(G.time * 3) % 2) Font.draw(c, '▼', W - 22, y + 39, COL.hi);
    }
    if (this.menu) this.menu.draw(c);
  }
}
G.say = (speaker, pages, opts) => Scenes.run(new DialogScene(speaker, pages, opts));
G.ask = (speaker, text, choices) => Scenes.run(new DialogScene(speaker, text, { choices }));

// ---------------------------------------------------------------- aviso flotante
const Toast = {
  list: [],
  show(text, col = COL.text) { this.list.push({ text, col, t: 0 }); },
  update(dt) { this.list.forEach(t => t.t += dt); this.list = this.list.filter(t => t.t < 2.6); },
  draw(c) {
    this.list.forEach((t, i) => {
      const a = t.t < 0.2 ? t.t / 0.2 : t.t > 2.2 ? (2.6 - t.t) / 0.4 : 1;
      c.globalAlpha = a; const w = Font.width(t.text) + 20;
      drawBox(c, W / 2 - w / 2, 6 + i * 20, w, 17);
      Font.center(c, t.text, W / 2, 11 + i * 20, t.col, COL.shadow);
      c.globalAlpha = 1;
    });
  },
};

// ---------------------------------------------------------------- entrada de nombre
class NameEntryScene {
  constructor(title, def = '', opts = {}) {
    this.transparent = !!opts.overlay;
    this.title = title; this.text = def; this.max = opts.max || 10; this.preview = opts.preview || null;
    this.sets = [
      'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split(''),
      'abcdefghijklmnñopqrstuvwxyz'.split(''),
      'ÁÉÍÓÚáéíóú0123456789-.!?'.split(''),
    ];
    this.set = 0; this.i = 0; this.cols = 9;
  }
  enter() { Input.textMode = true; }
  exit() { Input.textMode = false; }
  get keys() { return this.sets[this.set].concat(['ESPACIO', 'MAY/MIN', 'BORRAR', 'OK']); }
  keyRect(k) {
    const keys = this.keys, nChars = this.sets[this.set].length;
    if (k < nChars) { const col = k % this.cols, row = Math.floor(k / this.cols); return { x: 110 + col * 30, y: 110 + row * 20, w: 26, h: 17 }; }
    const s = k - nChars; return { x: 92 + s * 76, y: 224, w: 70, h: 18 };
  }
  press(key) {
    if (key === 'BORRAR') { this.text = this.text.slice(0, -1); sfx('back'); return; }
    if (key === 'MAY/MIN') { this.set = (this.set + 1) % this.sets.length; this.i = Math.min(this.i, this.keys.length - 1); sfx('cursor'); return; }
    if (key === 'OK') { if (this.text.trim().length) { sfx('ok'); Scenes.pop(this.text.trim()); } else sfx('error'); return; }
    if (key === 'ESPACIO') key = ' ';
    if (this.text.length < this.max) { this.text += key; sfx('text'); } else sfx('error');
  }
  update(dt) {
    for (const ch of Input.typed) {
      if (ch === '\n') { this.press('OK'); return; }
      if (ch === '\b') this.text = this.text.slice(0, -1);
      else if (/[A-Za-z0-9ÁÉÍÓÚáéíóúÑñÜü .!?\-]/.test(ch) && this.text.length < this.max) { this.text += ch; sfx('text'); }
    }
    const keys = this.keys, nChars = this.sets[this.set].length, n = keys.length;
    const old = this.i;
    if (this.i < nChars) {
      if (Input.rep('right')) this.i = Math.min(nChars - 1, this.i + 1);
      if (Input.rep('left')) this.i = Math.max(0, this.i - 1);
      if (Input.rep('down')) this.i = this.i + this.cols < nChars ? this.i + this.cols : nChars + Math.min(3, Math.floor((this.i % this.cols) / 2.3));
      if (Input.rep('up') && this.i >= this.cols) this.i -= this.cols;
    } else {
      if (Input.rep('right')) this.i = Math.min(n - 1, this.i + 1);
      if (Input.rep('left')) this.i = Math.max(nChars, this.i - 1);
      if (Input.rep('up')) { const s = this.i - nChars; const lastRow = Math.floor((nChars - 1) / this.cols) * this.cols; this.i = Math.min(nChars - 1, lastRow + Math.round(s * 2.3)); }
    }
    let clicked = false;
    if (Input.usingMouse) for (let k = 0; k < n; k++) { const r = this.keyRect(k); if (Input.hit(r.x, r.y, r.w, r.h)) { if (Input.mouse.moved) this.i = k; if (Input.mouse.click) { this.i = k; clicked = true; } } }
    if (old !== this.i && !clicked) sfx('cursor');
    if (Input.textMode && Input.typed.length) return;
    if (Input.btn('a') || clicked) this.press(keys[this.i]);
    if (Input.btn('b')) { if (this.text.length) { this.text = this.text.slice(0, -1); sfx('back'); } }
    if (Input.btn('menu')) this.press('OK');
  }
  draw(c) {
    if (!this.transparent) { c.fillStyle = '#140e26'; c.fillRect(0, 0, W, H); drawBgPattern(c); }
    drawBox(c, 60, 14, W - 120, 84);
    Font.center(c, this.title, W / 2, 24, COL.hi, COL.shadow);
    if (this.preview) this.preview(c, 134, 58);   // centrado entre el borde de la caja y el campo de texto
    // campo de texto
    const fx = 150, fy = 52;
    c.fillStyle = '#120c22'; c.fillRect(fx, fy, 180, 20); c.fillStyle = '#3a2f6a'; c.fillRect(fx + 1, fy + 1, 178, 18);
    Font.draw(c, this.text, fx + 6, fy + 6, '#ffffff', COL.shadow, 1);
    if (Math.floor(G.time * 2.5) % 2) { c.fillStyle = COL.hi; c.fillRect(fx + 7 + Font.width(this.text) + 1, fy + 5, 1, 9); }
    Font.right(c, this.text.length + '/' + this.max, fx + 176, fy + 24, COL.dim);
    Font.center(c, 'Escribe con el teclado y pulsa ENTER (o usa el ratón)', W / 2, 86, COL.dim);
    // teclas
    drawBox(c, 90, 102, W - 180, 146);
    const keys = this.keys;
    keys.forEach((k, idx) => {
      const r = this.keyRect(idx), sel = idx === this.i;
      c.fillStyle = sel ? '#ffd166' : '#120c22'; c.fillRect(r.x, r.y, r.w, r.h);
      c.fillStyle = sel ? '#5a4210' : '#3a2f6a'; c.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      Font.center(c, k, r.x + r.w / 2, r.y + (r.h - 7) / 2, sel ? '#ffffff' : COL.text, COL.shadow);
    });
  }
}
G.nameEntry = (title, def, opts) => Scenes.run(new NameEntryScene(title, def, opts));

// fondo decorativo de menus
function drawBgPattern(c, col1 = '#1a1230', col2 = '#22183e') {
  c.fillStyle = col1; c.fillRect(0, 0, W, H);
  const o = Math.floor(G.time * 10) % 32;
  c.fillStyle = col2;
  for (let y = -32; y < H + 32; y += 32) for (let x = -32; x < W + 32; x += 32) {
    c.fillRect(x + o, y + o, 16, 16);
  }
}

// dibuja un eco (sprite) con escala y opciones
// rectangulo de dibujo: las imagenes se agrandan un poco manteniendo los pies en el mismo sitio
function ecoRect(spr, x, y, w) {
  if (!spr.image) return { x, y, w };
  const w2 = w * IMG_BOOST, feet = y + w * 0.9375;
  return { x: x - (w2 - w) / 2, y: feet - w2 * (spr.cell ? 0.9167 : 0.9375), w: w2 };
}
function ecoImg(spr, opts) {
  const f = opts.frame != null && spr.frames ? spr.frames[opts.frame] : spr;
  return opts.white ? f.white : opts.black ? f.black : f.img;
}
function drawEco(c, e, x, y, scale = 1, opts = {}) {
  const spr = EcoGen.sprite(e);
  const r = ecoRect(spr, x, y, ECO_N * scale);
  c.save();
  if (opts.alpha != null) c.globalAlpha = opts.alpha;
  if (spr.image) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; }
  if (opts.flip) { c.translate(Math.round(r.x + r.w / 2), 0); c.scale(-1, 1); c.translate(-Math.round(r.x + r.w / 2), 0); }
  c.drawImage(ecoImg(spr, opts), Math.round(r.x), Math.round(r.y), r.w, r.w);
  c.restore();
}
// contorno visible de una imagen de eco (proporciones 0..1), calculado una vez y guardado en la propia imagen
function ecoBounds(img) {
  if (img._bb) return img._bb;
  let bb = null;
  try {
    const w = img.width, h = img.height, d = img.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 >= 0) bb = { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h };
  } catch (e) { /* sin acceso a los pixeles: se usa la imagen entera */ }
  if (!bb) return { x0: 0, y0: 0, x1: 1, y1: 1 };   // (no se guarda: la imagen puede no haber cargado aun)
  return (img._bb = bb);
}
// escala con la que el eco entero cabe en un hueco de w x h
function ecoFitScale(e, w, h, opts = {}) {
  const spr = EcoGen.sprite(e), img = ecoImg(spr, opts), bb = ecoBounds(spr.img || img);
  return Math.min(w / ((bb.x1 - bb.x0) * img.width), h / ((bb.y1 - bb.y0) * img.height));
}
// miniatura: el eco ENTERO dentro del hueco (centrado y apoyado abajo), sin cortarle la cabeza.
// opts.k fija la escala (p. ej. la misma para las tres etapas de la Ecopedia, para que se note que crecen)
function drawEcoFit(c, e, x, y, w, h, opts = {}) {
  const spr = EcoGen.sprite(e), img = ecoImg(spr, opts), bb = ecoBounds(spr.img || img);
  const sx = bb.x0 * img.width, sy = bb.y0 * img.height, sw = (bb.x1 - bb.x0) * img.width, sh = (bb.y1 - bb.y0) * img.height;
  const k = opts.k != null ? opts.k : Math.min(w / sw, h / sh, opts.max || 99);
  const dw = sw * k, dh = sh * k, dx = x + (w - dw) / 2, dy = y + (h - dh) * (opts.valign != null ? opts.valign : 1);
  c.save();
  if (opts.alpha != null) c.globalAlpha = opts.alpha;
  c.imageSmoothingEnabled = !!spr.image; c.imageSmoothingQuality = 'high';   // las imagenes, suavizadas; el pixel art generado, nitido
  if (opts.flip) { c.translate(Math.round(dx + dw / 2), 0); c.scale(-1, 1); c.translate(-Math.round(dx + dw / 2), 0); }
  c.drawImage(img, sx, sy, sw, sh, Math.round(dx), Math.round(dy), dw, dh);
  c.restore();
}
function drawShadow(c, x, y, w) {
  c.fillStyle = '#00000040'; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), w, Math.max(2, w / 4), 0, 0, Math.PI * 2); c.fill();
}
