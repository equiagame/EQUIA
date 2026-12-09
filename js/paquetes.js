// =====================================================================================
//  EQUIA - carga de imagenes en "paquetes" (version web)
//  En la web (GitHub Pages) el juego no pide miles de imagenes sueltas (GitHub las corta):
//  usa sprites/paquetes/ (una imagen por especie de eco, por NPC, por protagonista y los biomas)
//  y las pide de pocas en pocas, primero las que hacen falta en pantalla.
//  Los paquetes se crean con herramientas/empaquetar_sprites.py (ACTUALIZAR_WEB.bat).
//  En tu PC (localhost) se siguen usando los archivos sueltos, salvo con ?paquetes=1.
// =====================================================================================
const Paquetes = {
  usar: (() => {
    const q = new URLSearchParams(location.search).get('paquetes');
    if (q === '1') return true;
    if (typeof EQUIA_CONFIG !== 'undefined' && EQUIA_CONFIG.app === 'pc') return true;   // EQUIA.exe solo lleva los paquetes
    if (q === '0' || !location.protocol.startsWith('http')) return false;
    return !/^(localhost|127\.|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname);
  })(),
  estado: 'nada',        // nada | cargando | listo | sin (sin indice: imagenes sueltas)
  ix: null, esperando: [],
  hojas: {},             // nombre -> { img, cbs, intentos, en: 'cola'|'red'|'ok'|'mal' }
  cola: [], activos: 0, MAX: 4,
  init() {
    if (this.estado !== 'nada') return;
    if (!this.usar) { this.estado = 'sin'; return; }
    this.estado = 'cargando';
    fetch('sprites/paquetes/indice.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null).then(ix => {
      this.ix = ix && ix.f ? ix : null; this.estado = this.ix ? 'listo' : 'sin';
      const e = this.esperando; this.esperando = [];
      e.forEach(a => this.imagen(...a));
    });
  },
  // la imagen "url" (ruta original del sprite) -> ok(canvas o Image) | fallo()
  // urgente: se pide antes que las demas (lo que hay que dibujar ya)
  imagen(url, ok, fallo, urgente) {
    this.init();
    if (this.estado === 'cargando') { this.esperando.push([url, ok, fallo, urgente]); return; }
    const e = this.estado === 'listo' && this.ix.f[url];
    if (!e) {
      // carpetas indexadas enteras: si no esta en el indice, no existe (no se pide a la red)
      if (this.estado === 'listo' && this.ix.completos.some(c => url.startsWith(c))) { fallo(); return; }
      const im = new Image(); im.onload = () => ok(im); im.onerror = () => fallo(); im.src = url; return;
    }
    const [n, x, y, w, h] = e;
    this.hoja(n, urgente, img => {
      if (!img) { fallo(); return; }
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
      ok(c);
    });
  },
  // sube la prioridad del paquete que contiene "url" (si aun no ha llegado)
  urgente(url) {
    if (this.estado !== 'listo') return;
    const e = this.ix.f[url], H = e && this.hojas[e[0]];
    if (H && H.en === 'cola') { const i = this.cola.indexOf(e[0]); if (i > 0) { this.cola.splice(i, 1); this.cola.unshift(e[0]); } }
  },
  hoja(n, urgente, cb) {
    let H = this.hojas[n];
    if (!H) H = this.hojas[n] = { img: null, cbs: [], intentos: 0, en: 'nueva' };
    if (H.en === 'ok') { cb(H.img); return; }
    if (H.en === 'mal') { cb(null); return; }
    H.cbs.push(cb);
    if (H.en === 'nueva') { H.en = 'cola'; urgente ? this.cola.unshift(n) : this.cola.push(n); }
    else if (urgente && H.en === 'cola') { const i = this.cola.indexOf(n); if (i > 0) { this.cola.splice(i, 1); this.cola.unshift(n); } }
    this.siguiente();
  },
  siguiente() {
    while (this.activos < this.MAX && this.cola.length) {
      const n = this.cola.shift(), H = this.hojas[n];
      H.en = 'red'; this.activos++;
      const im = new Image();
      const fin = bien => {
        this.activos--;
        if (bien) {
          H.en = 'ok'; H.img = im;
          const cbs = H.cbs; H.cbs = [];
          cbs.forEach(f => f(im));
          // ya recortado en sus imagenes: se suelta para ahorrar memoria (si se vuelve a pedir, sale de la cache)
          H.img = null; H.en = 'nueva';
        } else if (++H.intentos < 4) {
          H.en = 'cola'; setTimeout(() => { this.cola.unshift(n); this.siguiente(); }, 1500 * H.intentos);
        } else {
          H.en = 'mal'; const cbs = H.cbs; H.cbs = []; cbs.forEach(f => f(null));
        }
        this.siguiente();
      };
      im.onload = () => fin(true); im.onerror = () => fin(false);
      im.src = 'sprites/paquetes/' + n + '.png?v=' + (this.ix.hojas[n] || '0');
    }
  },
};
