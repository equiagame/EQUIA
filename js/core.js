'use strict';
// =====================================================================
//  EQUIA - Ecos de Leyenda  |  core: canvas, input, escenas, utilidades
// =====================================================================
const W = 480, H = 270;
const G = { time: 0, frame: 0 };
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
// ALTA RESOLUCION: el juego sigue usando coordenadas de 480x270, pero el lienzo real es SS veces mayor
// (SS = 2, o 3 en pantallas muy grandes). El pixel art (mapas, textos) se ve igual de nitido y los sprites de
// los ecos, que son imagenes con mucho detalle, se dibujan con el doble/triple de pixeles en vez de reducirse.
let SS = 2;
function resizeCanvas() {
  const sx = innerWidth / W, sy = innerHeight / H;
  let s = Math.min(sx, sy);
  if (s >= 2 && Math.floor(s) / s > 0.82) s = Math.floor(s);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
  SS = Math.min(3, Math.max(2, Math.round(s * (window.devicePixelRatio || 1) / 2)));
  if (cv.width !== W * SS) { cv.width = W * SS; cv.height = H * SS; }
}
addEventListener('resize', resizeCanvas);
resizeCanvas();

// ---------------------------------------------------------------- util
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const deepCopy = o => JSON.parse(JSON.stringify(o));

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function RNG(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  f.int = n => Math.floor(f() * n);
  f.range = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  f.state = () => a;
  return f;
}
const R = RNG(Date.now() & 0xffffffff); // aleatorio "visual" (no determinista)

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function uid() { return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36); }

// ---------------------------------------------------------------- input
const Input = {
  down: {}, pressed: {}, released: {}, typed: [],
  repeatT: {},
  mouse: { x: -1, y: -1, click: false, down: false, moved: false },
  usingMouse: false,
  keymap: {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyZ: 'a', Space: 'a', Enter: 'a', NumpadEnter: 'a',
    KeyX: 'b', Escape: 'b', Backspace: 'b',
    ShiftLeft: 'run', ShiftRight: 'run', KeyM: 'menu', Tab: 'menu',
  },
  textMode: false,
  btn(k) { return !!this.pressed[k]; },
  held(k) { return !!this.down[k]; },
  // pulsacion con autorrepeticion (para menus)
  rep(k) {
    if (this.pressed[k]) return true;
    if (this.down[k]) {
      const t = this.repeatT[k] || 0;
      if (t > 0.38) { this.repeatT[k] = 0.30; return true; }
    }
    return false;
  },
  endFrame(dt) {
    for (const k in this.down) if (this.down[k]) this.repeatT[k] = (this.repeatT[k] || 0) + dt; else this.repeatT[k] = 0;
    this.pressed = {}; this.released = {}; this.typed = [];
    this.mouse.click = false; this.mouse.moved = false;
  },
  press(k) { if (!this.down[k]) { this.pressed[k] = true; this.repeatT[k] = 0; } this.down[k] = true; },
  release(k) { this.down[k] = false; this.released[k] = true; },
  // ¿el raton hizo clic dentro del rect?
  hit(x, y, w, h) { const m = this.mouse; return m.x >= x && m.x < x + w && m.y >= y && m.y < y + h; },
  clickIn(x, y, w, h) { return this.mouse.click && this.hit(x, y, w, h); },
};

addEventListener('keydown', e => {
  G.audioUnlock && G.audioUnlock();
  if (Input.textMode) {
    if (e.key.length === 1) { Input.typed.push(e.key); e.preventDefault(); return; }
    if (e.code === 'Backspace') { Input.typed.push('\b'); e.preventDefault(); return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { Input.typed.push('\n'); e.preventDefault(); return; }
  }
  const k = Input.keymap[e.code];
  if (k) { Input.press(k); e.preventDefault(); }
  Input.usingMouse = false;
});
addEventListener('keyup', e => { const k = Input.keymap[e.code]; if (k) Input.release(k); });
addEventListener('blur', () => { for (const k in Input.down) Input.down[k] = false; });

function toGame(ev) {
  const r = cv.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
}
cv.addEventListener('mousemove', e => {
  const p = toGame(e);
  if (Math.abs(p.x - Input.mouse.x) + Math.abs(p.y - Input.mouse.y) > 0.5) { Input.mouse.moved = true; Input.usingMouse = true; }
  Input.mouse.x = p.x; Input.mouse.y = p.y;
});
cv.addEventListener('mousedown', e => {
  G.audioUnlock && G.audioUnlock();
  const p = toGame(e); Input.mouse.x = p.x; Input.mouse.y = p.y; Input.mouse.down = true; Input.usingMouse = true;
  if (e.button === 2) { Input.press('b'); setTimeout(() => Input.release('b'), 60); }
});
cv.addEventListener('mouseup', e => { if (Input.mouse.down && e.button === 0) Input.mouse.click = true; Input.mouse.down = false; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { Input.press(e.deltaY > 0 ? 'down' : 'up'); setTimeout(() => { Input.release('down'); Input.release('up'); }, 30); }, { passive: true });

// controles tactiles
(function setupTouch() {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const pad = document.getElementById('touch');
  if (!isTouch) return;
  pad.classList.add('on');
  pad.querySelectorAll('.tbtn').forEach(b => {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); G.audioUnlock && G.audioUnlock(); Input.press(k); b.classList.add('held'); };
    const off = e => { e.preventDefault(); Input.release(k); b.classList.remove('held'); };
    b.addEventListener('touchstart', on, { passive: false });
    b.addEventListener('touchend', off, { passive: false });
    b.addEventListener('touchcancel', off, { passive: false });
  });
  cv.addEventListener('touchstart', e => {
    G.audioUnlock && G.audioUnlock();
    const t = e.changedTouches[0]; const p = toGame(t);
    Input.mouse.x = p.x; Input.mouse.y = p.y; Input.mouse.click = true; Input.usingMouse = true;
  }, { passive: true });
})();

// ---------------------------------------------------------------- escenas
const Scenes = {
  stack: [],
  push(s) { this.stack.push(s); s.enter && s.enter(); return s; },
  pop(result) {
    const s = this.stack.pop();
    s && s.exit && s.exit();
    s && s._resolve && s._resolve(result);
    const t = this.top(); t && t.resume && t.resume(result);
    return s;
  },
  replace(s) { while (this.stack.length) { const o = this.stack.pop(); o.exit && o.exit(); } return this.push(s); },
  top() { return this.stack[this.stack.length - 1]; },
  // empuja una escena y devuelve una promesa que se resuelve al hacer pop
  run(s) { return new Promise(res => { s._resolve = res; this.push(s); }); },
  update(dt) { const t = this.top(); t && t.update && t.update(dt); },
  draw(c) {
    let i = this.stack.length - 1;
    while (i > 0 && this.stack[i].transparent) i--;
    for (; i < this.stack.length; i++) this.stack[i].draw && this.stack[i].draw(c);
  },
};

// fundido a negro global
const Fade = {
  a: 0, target: 0, speed: 3, color: '#000', cbs: [],
  to(target, speed = 3, color = '#000') {
    this.target = target; this.speed = speed; this.color = color;
    return new Promise(r => this.cbs.push(r));
  },
  update(dt) {
    if (this.a < this.target) this.a = Math.min(this.target, this.a + dt * this.speed);
    else if (this.a > this.target) this.a = Math.max(this.target, this.a - dt * this.speed);
    if (this.a === this.target && this.cbs.length) { const c = this.cbs; this.cbs = []; c.forEach(f => f()); }
  },
  draw(c) { if (this.a > 0) { c.globalAlpha = this.a; c.fillStyle = this.color; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } },
};
async function fadeSwap(fn, speed = 3.5) { await Fade.to(1, speed); await fn(); await Fade.to(0, speed); }

// espera n segundos (tiempo de juego)
const Timers = { list: [] };
function wait(sec) { return new Promise(r => Timers.list.push({ t: sec, r })); }
function updateTimers(dt) {
  for (let i = Timers.list.length - 1; i >= 0; i--) {
    const tm = Timers.list[i]; tm.t -= dt;
    if (tm.t <= 0) { Timers.list.splice(i, 1); tm.r(); }
  }
}

// sacudida de pantalla
const Shake = { t: 0, mag: 0, x: 0, y: 0,
  start(mag, t) { this.mag = Math.max(this.mag, mag); this.t = Math.max(this.t, t); },
  update(dt) { if (this.t > 0) { this.t -= dt; this.x = (Math.random() * 2 - 1) * this.mag; this.y = (Math.random() * 2 - 1) * this.mag; if (this.t <= 0) { this.mag = 0; this.x = this.y = 0; } } } };

// ---------------------------------------------------------------- guardado
const SAVE_KEY = 'pixelia_save_v1';
const OPT_KEY = 'pixelia_opts_v1';
const Store = {
  load() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  save(data) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); return true; } catch (e) { return false; } },
  wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } },
  loadOpts() { try { return Object.assign({ music: 0.6, sfx: 0.8, textSpeed: 2 }, JSON.parse(localStorage.getItem(OPT_KEY) || '{}')); } catch (e) { return { music: 0.6, sfx: 0.8, textSpeed: 2 }; } },
  saveOpts(o) { try { localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) { } },
};
G.opts = Store.loadOpts();
