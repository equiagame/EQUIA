'use strict';
// =====================================================================
//  CUENTA Y PARTIDA
//  - Iniciar sesion con Google: el rango, la torre y la partida quedan ligados a tu cuenta
//    y la partida se guarda sola en la nube (y se recupera en cualquier movil o PC).
//  - Copias de seguridad: descargar la partida a un archivo y cargarla en otro dispositivo.
//  La sesion se guarda aparte de la partida (nunca viaja dentro de una copia).
// =====================================================================
const CUENTA_KEY = 'equia_cuenta';
const RESPALDO_KEY = 'equia_respaldo';
const Cuenta = {
  _c: undefined,
  get() { if (this._c === undefined) { try { this._c = JSON.parse(localStorage.getItem(CUENTA_KEY) || 'null'); } catch (e) { this._c = null; } } return this._c && this._c.id && this._c.token ? this._c : null; },
  set(c) { this._c = c; try { localStorage.setItem(CUENTA_KEY, JSON.stringify(c)); } catch (e) { } },
  salir() { this._c = null; try { localStorage.removeItem(CUENTA_KEY); } catch (e) { } try { window.google && google.accounts.id.disableAutoSelect(); } catch (e) { } },
  auth() { const c = this.get() || {}; return { id: c.id, token: c.token }; },
  config: null,
  async cargarConfig() { if (!this.config) { const r = await Online.call('/api/config'); if (r && r.ok) this.config = r; } return this.config; },
  // boton oficial de Google (se dibuja encima del juego)
  gis: null,
  cargarGoogle() {
    if (this.gis) return this.gis;
    return this.gis = new Promise((ok, mal) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => ok(window.google); s.onerror = () => { this.gis = null; mal(new Error('no se pudo cargar Google')); };
      document.head.appendChild(s);
    });
  },
  async iniciar(credential) {
    const s = Store.load() || {};
    const r = await Online.call('/api/login', { credential, anon: (Game.save && Game.save.online) || s.online || {}, name: s.name || (Game.save && Game.save.name) || '' }, 30000);
    if (!r || !r.ok) return { error: r ? r.error : 'No se pudo conectar con el servidor.' };
    this.set({ id: r.id, token: r.token, nombre: r.name, desde: Date.now() });
    if (r.rank) Online.rank = r.rank;
    return { ok: true };
  },
};

// ---------------------------------------------------------------- partida en la nube
const Nube = {
  timer: null, subiendo: false, bloqueado: false, revisado: false, revisando: false, ultimo: 0, estado: '',
  desc(s) {
    if (!s) return '—';
    const min = Math.floor((s.playTime || 0) / 60), med = s.medals != null ? (Array.isArray(s.medals) ? s.medals.length : s.medals) : 0;
    const f = s.savedAt ? new Date(s.savedAt) : null;
    return (s.name || '?') + ' · ' + med + ' medalla' + (med === 1 ? '' : 's') + ' · ' + Math.floor(min / 60) + 'h ' + (min % 60) + 'm' + (f ? ' · ' + f.toLocaleDateString() + ' ' + f.toLocaleTimeString().slice(0, 5) : '');
  },
  respaldar(s) { if (s) try { localStorage.setItem(RESPALDO_KEY, JSON.stringify(s)); } catch (e) { } },
  respaldo() { try { return JSON.parse(localStorage.getItem(RESPALDO_KEY) || 'null'); } catch (e) { return null; } },
  programar() { if (!Cuenta.get() || this.bloqueado) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.subir(), 12000); },
  async subir(force) {
    const s = Store.load();
    if (!Cuenta.get() || !s || (s.st != null && s.st < 0) || this.subiendo) return null;
    if (this.bloqueado && !force) return null;
    this.subiendo = true; clearTimeout(this.timer);
    try {
      const copia = Object.assign({}, s); delete copia.online;
      const r = await Online.call('/api/save/put', Object.assign(Cuenta.auth(), { save: copia, savedAt: s.savedAt || 0, force: !!force, device: navigator.userAgent.slice(0, 40) }), 30000);
      if (r && r.ok) { this.ultimo = Date.now(); this.estado = 'ok'; this.bloqueado = false; }
      else if (r && (r.error === 'older' || r.error === 'otra')) { this.estado = 'conflicto'; this.bloqueado = true; this.revisado = false; }
      else if (r && (r.error === 'auth' || r.error === 'login')) { this.estado = 'sesion'; Cuenta.salir(); }
      else this.estado = 'error';
      return r;
    } finally { this.subiendo = false; }
  },
  async bajar() {
    const r = await Online.call('/api/save/get', Cuenta.auth(), 30000);
    if (!r || !r.ok || !r.save) return false;
    Store.save(r.save); Game.save = null; Game.load();
    this.ultimo = Date.now(); this.estado = 'ok'; this.bloqueado = false;
    return true;
  },
  // compara la partida de este dispositivo con la de la nube (al abrir el juego y al iniciar sesion)
  async revisar() {
    if (!Cuenta.get() || this.revisando) return null;
    this.revisando = true;
    try {
      const r = await Online.call('/api/save/meta', Cuenta.auth(), 30000);
      if (!r) { this.estado = 'error'; return null; }
      if (!r.ok) { if (r.error === 'auth' || r.error === 'login') { Cuenta.salir(); return ['Tu sesión de Google ha caducado. Vuelve a iniciarla en CUENTA Y PARTIDA.']; } return null; }
      this.revisado = true;
      const local = Store.load(), meta = r.meta;
      if (!meta && !local) return null;
      if (!meta) { this.bloqueado = false; await this.subir(true); return ['Tu partida ya está guardada en tu cuenta de Google.']; }
      const la = local ? local.savedAt || 0 : 0, misma = local && meta.created && local.created && meta.created === local.created;
      if (local && Math.abs((meta.savedAt || 0) - la) < 1500) { this.bloqueado = false; this.estado = 'ok'; return null; }
      if (misma && la > meta.savedAt) { this.bloqueado = false; await this.subir(); return null; }       // has seguido jugando aqui
      // lo demas cambia la partida de este dispositivo: solo en el titulo o en CUENTA (nunca a mitad de partida)
      if (!(Scenes.top() instanceof TitleScene) && !(Scenes.top() instanceof CuentaScene)) { this.bloqueado = true; this.revisado = false; return null; }
      if (!local) return await this.bajar() ? ['¡Partida recuperada de tu cuenta de Google!', 'Jugador: ' + this.desc(meta) + '.'] : null;
      if (misma && la < meta.savedAt) { this.respaldar(local); await this.bajar(); return ['Has jugado más en otro dispositivo: se ha cargado tu partida más reciente.']; }
      const a = await G.ask('', ['Este dispositivo y tu cuenta tienen partidas distintas.', 'En la nube: ' + this.desc(meta) + '.', 'Aquí: ' + this.desc(local) + '.', '¿Con cuál quieres jugar? (La otra se guarda como respaldo.)'], ['La de la nube', 'La de este dispositivo']);
      if (a === 0) { this.respaldar(local); await this.bajar(); return ['Listo: juegas con la partida de la nube.']; }
      const vieja = await Online.call('/api/save/get', Cuenta.auth(), 30000); if (vieja && vieja.save) this.respaldar(vieja.save);
      this.bloqueado = false; await this.subir(true);
      return ['Listo: la partida de este dispositivo se ha guardado en tu cuenta.'];
    } finally { this.revisando = false; }
  },
};

// ---------------------------------------------------------------- copias de seguridad (archivo)
const Copias = {
  fecha() { return new Date().toISOString().slice(0, 10); },
  descargar() {
    const s = Store.load(); if (!s) return false;
    const c = Object.assign({}, s); delete c.online;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: 'application/json' }));
    a.download = 'equia-partida-' + (s.name || 'copia').replace(/[^\w-]+/g, '') + '-' + this.fecha() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return true;
  },
  leer(texto) {
    let s; try { s = JSON.parse(texto); } catch (e) { throw new Error('no parece una partida de EQUIA'); }
    if (!s || typeof s !== 'object' || !Array.isArray(s.team) || !s.team.length) throw new Error('no parece una partida de EQUIA');
    return s;
  },
  async usar(s, origen) {
    const actual = Store.load();
    if (actual) { const a = await G.ask('', [origen + ': ' + Nube.desc(s) + '.', 'Se reemplazará la partida actual (' + Nube.desc(actual) + '), que queda como respaldo. ¿Continuar?'], ['Sí, cargarla', 'No']); if (a !== 0) return false; }
    Nube.respaldar(actual);
    delete s.online; s.savedAt = Date.now();
    Store.save(s); Game.save = null; Game.load();
    if (Cuenta.get()) { Nube.bloqueado = false; await Nube.subir(true); }
    await G.say('', ['¡' + origen + ' cargada!' + (Cuenta.get() ? ' También se ha guardado en tu cuenta.' : '')]);
    return true;
  },
};

// ---------------------------------------------------------------- capa HTML encima del lienzo (boton de Google y elegir archivo)
const Capa = {
  el: null,
  mostrar(html, lx, ly) {
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.style.cssText = 'position:fixed;z-index:20;transform:translate(-50%,0);display:flex;flex-direction:column;align-items:center;gap:8px;font:600 15px system-ui,sans-serif';
      document.body.appendChild(this.el);
    }
    this.el.innerHTML = ''; if (typeof html === 'string') this.el.innerHTML = html; else if (html) this.el.appendChild(html);
    this.el.style.display = 'flex'; this.lx = lx; this.ly = ly; this.colocar();
    return this.el;
  },
  colocar() { if (!this.el || this.el.style.display === 'none') return; const r = cv.getBoundingClientRect(); this.el.style.left = (r.left + this.lx * r.width / W) + 'px'; this.el.style.top = (r.top + this.ly * r.height / H) + 'px'; },
  ocultar() { if (this.el) { this.el.style.display = 'none'; this.el.innerHTML = ''; } },
};

// ---------------------------------------------------------------- pantalla CUENTA Y PARTIDA
class CuentaScene {
  constructor() { this.t = 0; this.msg = ''; this.modo = 'menu'; this.gOk = null; }
  enter() { this.buildMenu(); this.prepararGoogle(); }
  exit() { Capa.ocultar(); }
  pause() { Capa.ocultar(); }
  resume() { this.buildMenu(); this.prepararGoogle(); }
  buildMenu() {
    const c = Cuenta.get(), hay = !!Store.load(), resp = !!Nube.respaldo();
    const items = [];
    if (c) items.push({ label: 'GUARDAR EN LA NUBE AHORA', v: 'subir', disabled: !hay });
    if (c) items.push({ label: 'TRAER PARTIDA DE LA NUBE', v: 'bajar' });
    items.push({ label: 'DESCARGAR COPIA (ARCHIVO)', v: 'descargar', disabled: !hay });
    items.push({ label: 'CARGAR COPIA (ARCHIVO)', v: 'cargar' });
    if (resp) items.push({ label: 'RECUPERAR RESPALDO ANTERIOR', v: 'respaldo' });
    if (c) items.push({ label: 'CERRAR SESIÓN', v: 'salir' });
    items.push({ label: 'VOLVER', v: 'back' });
    this.menu = new Menu(items, { x: W / 2 - 100, y: c ? 120 : 136, w: 200, rowH: 13 });
  }
  async prepararGoogle() {
    if (Cuenta.get()) { Capa.ocultar(); return; }
    if (!Online.available) { this.gOk = false; this.msgG = location.protocol.startsWith('http') ? 'El inicio de sesión con Google aún no está disponible en esta web.' : 'Para iniciar sesión, abre el juego desde su web o con JUGAR.bat.'; return; }
    this.msgG = 'Conectando con el servidor...';
    const cfg = await Cuenta.cargarConfig();
    if (Scenes.top() !== this || Cuenta.get() || this.modo === 'archivo') return;
    if (!cfg) { this.gOk = false; this.msgG = 'No se pudo conectar con el servidor.'; return; }
    if (!cfg.googleClientId) { this.gOk = false; this.msgG = 'Este servidor no tiene activado el inicio de sesión con Google.'; return; }
    try {
      const g = await Cuenta.cargarGoogle();
      if (Scenes.top() !== this || this.modo === 'archivo') return;
      g.accounts.id.initialize({ client_id: cfg.googleClientId, callback: r => this.conCredencial(r.credential), ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_prompt: true });
      const div = document.createElement('div');
      Capa.mostrar(div, W / 2, 92);
      g.accounts.id.renderButton(div, { theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'pill', locale: 'es' });
      this.gOk = true; this.msgG = '';
    } catch (e) { this.gOk = false; this.msgG = 'No se pudo cargar el inicio de sesión de Google (¿sin internet?).'; }
  }
  async conCredencial(cred) {
    Capa.ocultar(); this.busy = true; this.msg = 'Iniciando sesión...';
    const r = await Cuenta.iniciar(cred);
    if (!r.ok) { this.msg = ''; await G.say('', ['No se pudo iniciar sesión: ' + r.error]); this.busy = false; this.buildMenu(); this.prepararGoogle(); return; }
    sfx('ok'); this.msg = '';
    const m = await Nube.revisar();
    await G.say('', ['¡Sesión iniciada con Google!', 'Tu partida, tu rango y tu torre quedan guardados en tu cuenta.'].concat(m || []));
    this.busy = false; this.buildMenu();
  }
  elegirArchivo() {
    this.modo = 'archivo';
    const caja = document.createElement('div'); caja.style.cssText = 'display:flex;gap:10px';
    const lab = document.createElement('label'); lab.textContent = 'Elegir archivo de copia';
    lab.style.cssText = 'background:#ffd166;color:#1b1424;border-radius:999px;padding:10px 16px;cursor:pointer;box-shadow:0 2px 0 #7a5a00';
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain'; inp.style.display = 'none'; lab.appendChild(inp);
    const no = document.createElement('button'); no.textContent = 'Cancelar';
    no.style.cssText = 'background:#3a3058;color:#e8e4f4;border:0;border-radius:999px;padding:10px 16px;font:inherit;cursor:pointer';
    caja.append(lab, no);
    Capa.mostrar(caja, W / 2, 136);
    no.onclick = () => { Capa.ocultar(); this.modo = 'menu'; };
    inp.onchange = async () => {
      const f = inp.files[0]; Capa.ocultar(); this.modo = 'menu'; if (!f) return;
      this.busy = true;
      try { const s = Copias.leer(await f.text()); await Copias.usar(s, 'Copia'); }
      catch (e) { await G.say('', ['No se pudo cargar el archivo: ' + e.message + '.']); }
      this.busy = false; this.buildMenu(); this.prepararGoogle();
    };
  }
  async update(dt) {
    this.t += dt; Capa.colocar();
    if (this.busy) return;
    if (this.modo === 'archivo') { if (Input.btn('b')) { Capa.ocultar(); this.modo = 'menu'; } return; }
    const r = this.menu.update(); if (!r) return;
    const v = r.type === 'cancel' ? 'back' : r.item.v;
    if (v === 'back') { Capa.ocultar(); Scenes.pop(); return; }
    // fuera del try: su finally vuelve a poner el boton de Google y taparia el de elegir archivo
    if (v === 'cargar') { this.elegirArchivo(); return; }
    this.busy = true;
    try {
      if (v === 'subir') { this.msg = 'Guardando en la nube...'; Nube.bloqueado = false; const x = await Nube.subir(); this.msg = ''; await G.say('', [x && x.ok ? '¡Partida guardada en tu cuenta!' : x && x.error === 'older' ? 'En tu cuenta hay una partida más reciente de otro dispositivo. Usa TRAER PARTIDA DE LA NUBE o vuelve al título para elegir.' : 'No se pudo guardar ahora. Se volverá a intentar sola.']); }
      if (v === 'bajar') {
        const meta = await Online.call('/api/save/meta', Cuenta.auth(), 30000);
        if (!meta || !meta.ok || !meta.meta) await G.say('', ['Todavía no hay ninguna partida guardada en tu cuenta.']);
        else {
          const a = await G.ask('', ['En la nube: ' + Nube.desc(meta.meta) + '.', 'Se reemplazará la de este dispositivo (queda como respaldo). ¿Continuar?'], ['Sí, traerla', 'No']);
          if (a === 0) { Nube.respaldar(Store.load()); await G.say('', [await Nube.bajar() ? '¡Partida de la nube cargada!' : 'No se pudo descargar la partida.']); }
        }
      }
      if (v === 'descargar') await G.say('', Copias.descargar() ? ['Copia descargada. Guárdala bien: con CARGAR COPIA puedes usarla en cualquier móvil o PC.'] : ['No hay ninguna partida que copiar.']);
      if (v === 'respaldo') { const s = Nube.respaldo(); if (s) await Copias.usar(s, 'Respaldo'); }
      if (v === 'salir') {
        const a = await G.ask('', '¿Cerrar la sesión de Google en este dispositivo? Tu partida sigue guardada en tu cuenta.', ['Cerrar sesión', 'No']);
        if (a === 0) { await Nube.subir(); Cuenta.salir(); }
      }
    } finally { this.busy = false; this.msg = ''; this.buildMenu(); this.prepararGoogle(); }
  }
  draw(c) {
    // un dialogo encima: el boton HTML no debe tapar el texto (se vuelve a poner en resume)
    if (Scenes.top() !== this && Capa.el && Capa.el.style.display !== 'none') Capa.ocultar();
    SkyFX.draw(c, this.t, 0.7);
    drawBox(c, 12, 8, W - 24, Cuenta.get() ? 96 : 110);
    Font.draw(c, 'CUENTA Y PARTIDA', 24, 16, COL.hi, COL.shadow, 2);
    const ct = Cuenta.get(), s = Store.load();
    let y = 38;
    const linea = (t, col) => Font.wrap(t, W - 52).forEach(l => { Font.draw(c, l, 24, y, col || COL.text, COL.shadow); y += 10; });
    if (ct) {
      linea('Sesión iniciada con Google' + (ct.nombre ? ' (jugador ' + ct.nombre + ')' : '') + '.', COL.good);
      linea('Tu partida se guarda sola en la nube cada pocos segundos, y tu rango y tu torre van con tu cuenta. En otro móvil o PC, inicia sesión y la recuperas.', COL.dim);
      const e = Nube.estado === 'ok' && Nube.ultimo ? 'Último guardado en la nube: ' + new Date(Nube.ultimo).toLocaleTimeString().slice(0, 5)
        : Nube.estado === 'conflicto' ? 'Hay otra partida más reciente en tu cuenta: elige en el título o con TRAER PARTIDA.'
          : Nube.estado === 'error' ? 'No hay conexión: se guardará en cuanto vuelva.' : '';
      if (e) linea(e, Nube.estado === 'ok' ? COL.text : '#ffd166');
    } else {
      linea('Sin sesión: la partida solo está guardada en este dispositivo.', '#ffd166');
      linea('Inicia sesión con Google para guardarla en la nube, recuperarla en otro móvil o PC y no perder tu rango ni tu torre.', COL.dim);
      if (this.msgG) { y = 88; linea(this.msgG, this.gOk === false ? COL.bad : COL.dim); }
    }
    Font.draw(c, Font.fit('Partida aquí: ' + (s ? Nube.desc(s) : 'ninguna'), W - 52), 24, this.menu.y - 12, COL.dim);
    this.menu.draw(c);
    if (this.modo === 'archivo') {
      c.fillStyle = 'rgba(7,5,13,0.75)'; c.fillRect(0, 0, W, H);
      drawBox(c, W / 2 - 150, 96, 300, 84, 'gold');
      Font.center(c, 'CARGAR COPIA', W / 2, 106, COL.hi, COL.shadow);
      Font.center(c, 'Elige el archivo de tu copia (equia-partida-....json).', W / 2, 122, COL.text);
      Font.center(c, 'X / Esc: cancelar', W / 2, 168, COL.dim);
    }
    if (this.msg) { drawBox(c, W / 2 - 110, H - 30, 220, 22, 'gold'); Font.center(c, this.msg, W / 2, H - 23, COL.hi, COL.shadow); }
  }
}

// ---------------------------------------------------------------- enganches con el resto del juego
document.addEventListener('DOMContentLoaded', function () {   // (Game se define en main.js, que se carga despues)
  // cada vez que se guarda la partida: fecha de guardado y subida a la nube (agrupada)
  const w = Game.write.bind(Game);
  Game.write = function (silent) {
    if (this.save && !(this.save.st < 0)) this.save.savedAt = Date.now();
    const r = w(silent); Nube.programar(); return r;
  };
  // al ocultar el juego (cambiar de app, cerrar la pestaña) se sube lo ultimo
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Cuenta.get() && !Nube.bloqueado) Nube.subir(); });
  addEventListener('resize', () => Capa.colocar());
  // que el navegador no borre los datos del juego para liberar espacio
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
  Online.despertar();
});
