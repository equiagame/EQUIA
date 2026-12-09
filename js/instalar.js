'use strict';
// =====================================================================================
//  EQUIA - instalar el juego y jugar sin internet
//  - Web (https): opcion INSTALAR EL JUEGO en el titulo. En Chrome/Edge/Android abre el
//    aviso de instalar del navegador; en iPhone (y donde no hay aviso) explica como hacerlo.
//    En Windows tambien ofrece descargar EQUIA.exe.
//  - Ya instalado (app): descarga por detras todas las imagenes del juego (paquetes) para
//    poder jugar sin conexion. Se guardan en la cache 'equia-datos' (ver sw.js).
//  - Programa de Windows (EQUIA.exe): js/config.js trae app: 'pc'.
// =====================================================================================
const DESCARGA_PC = 'https://github.com/equiagame/EQUIA/releases/latest/download/EQUIA.exe';
const Instalar = {
  esPC: typeof EQUIA_CONFIG !== 'undefined' && EQUIA_CONFIG.app === 'pc',
  web: location.protocol === 'https:',
  // abierto como app instalada (no en una pestana del navegador)
  instalada() {
    return navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia('(display-mode: ' + m + ')').matches);
  },
  ofrecer() { return this.web && !this.esPC && !this.instalada(); },
  aviso() { return window.__equiaInstalar || null; },   // beforeinstallprompt (se guarda en index.html)
  sistema() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/.test(ua)) return 'android';
    if (/Windows/.test(ua)) return 'windows';
    return 'otro';
  },
  async elegir() {
    const so = this.sistema(), av = this.aviso();
    const ops = [], vals = [];
    if (av) { ops.push(so === 'windows' || so === 'otro' ? 'Instalar como app' : 'Instalar'); vals.push('app'); }
    if (so === 'windows') { ops.push('Descargar EQUIA.exe'); vals.push('exe'); }
    if (!av) { ops.push('¿Cómo se instala?'); vals.push('ayuda'); }
    ops.push('Volver'); vals.push('no');
    const a = await G.ask('', ['Instala EQUIA para jugar a pantalla completa, con su propio icono y sin internet (el modo online sí lo necesita).',
      so === 'windows' ? 'En Windows también puedes descargar el programa EQUIA.exe.' : 'Tu partida sigue en tu cuenta de Google si has iniciado sesión.'], ops);
    const v = vals[a];
    if (v === 'app') {
      try {
        av.prompt();
        const r = await av.userChoice;
        window.__equiaInstalar = null;
        if (r && r.outcome === 'accepted') await G.say('', ['¡EQUIA se está instalando!', 'Ábrelo desde su icono: la primera vez descargará el resto del juego para poder jugar sin internet.']);
      } catch (e) { await this.ayuda(so); }
    }
    if (v === 'exe') {
      location.href = DESCARGA_PC;   // es una descarga: la pagina del juego se queda donde esta
      await G.say('', ['Se está descargando EQUIA.exe. Ábrelo con doble clic para jugar.',
        'Si Windows avisa de que es de un editor desconocido, pulsa "Más información" y "Ejecutar de todas formas".',
        'Tu partida de la web no pasa sola al programa: inicia sesión con Google en los dos y se comparte.']);
    }
    if (v === 'ayuda') await this.ayuda(so);
  },
  ayuda(so) {
    if (so === 'ios') return G.say('', ['En iPhone y iPad, abre esta web en Safari.', 'Pulsa el botón Compartir (el cuadrado con una flecha hacia arriba) y elige "Añadir a pantalla de inicio".', 'EQUIA aparecerá con su icono como una app más.']);
    if (so === 'android') return G.say('', ['Abre el menú del navegador (los tres puntos de arriba a la derecha).', 'Elige "Instalar aplicación" o "Añadir a pantalla de inicio".', 'EQUIA aparecerá con su icono como una app más.']);
    return G.say('', ['Abre esta web en Chrome o en Microsoft Edge.', 'Pulsa el icono de instalar de la barra de direcciones (una pantalla con una flecha), o el menú del navegador y "Instalar EQUIA".',
      'Si usas otro navegador, puedes descargar EQUIA.exe para Windows desde esta misma opción.']);
  },

  // ------------------------------------------------ descarga completa para jugar sin conexion
  CACHE: 'equia-datos',
  estado: 'nada',     // nada | bajando | listo | error
  hechos: 0, total: 0,
  async descargarTodo() {
    if (!this.web || this.esPC || !this.instalada() || !('caches' in window) || this.estado !== 'nada') return;
    // con datos moviles o "ahorro de datos" no se descarga sola (son unos 60 MB)
    const con = navigator.connection;
    if (con && (con.saveData || con.type === 'cellular')) return;
    this.estado = 'bajando';
    try {
      const ix = await fetch('sprites/paquetes/indice.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null);
      if (!ix || !ix.hojas) throw new Error('sin indice');
      const base = new URL('.', location.href).href;
      const urls = Object.keys(ix.hojas).map(n => base + 'sprites/paquetes/' + n + '.png?v=' + (ix.hojas[n] || '0'));
      if (typeof LEGANIM !== 'undefined') Object.keys(LEGANIM.frames).forEach(k => urls.push(base + 'sprites/legendarios/' + k + '.png'));
      ['iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/favicon.png', 'iconos/apple-touch-icon.png'].forEach(u => urls.push(base + u));
      const c = await caches.open(this.CACHE);
      const ya = new Set((await c.keys()).map(r => r.url));
      // paquetes de versiones viejas: fuera
      const quiero = new Set(urls);
      for (const u of ya) if (u.includes('/sprites/paquetes/') && !quiero.has(u)) await c.delete(u);
      const faltan = urls.filter(u => !ya.has(u));
      this.total = urls.length; this.hechos = urls.length - faltan.length;
      let i = 0, fallos = 0;
      const uno = async () => {
        while (i < faltan.length) {
          const u = faltan[i++];
          try { const r = await fetch(u); if (r.ok) await c.put(u, r); else fallos++; } catch (e) { fallos++; }
          this.hechos++;
        }
      };
      await Promise.all([uno(), uno(), uno(), uno()]);
      this.estado = fallos ? 'error' : 'listo';
      if (!fallos) this.listoT = 6;
    } catch (e) { this.estado = 'error'; }
  },
  // texto pequeno en el titulo mientras se descarga
  dibujar(c, dt) {
    if (this.estado === 'bajando' && this.total) {
      Font.draw(c, 'Descargando para jugar sin internet: ' + Math.floor(this.hechos * 100 / this.total) + '%', 6, H - 20, '#8fd3ff');
      return true;
    }
    if (this.estado === 'listo' && this.listoT > 0) { this.listoT -= dt; Font.draw(c, 'Listo: ya puedes jugar sin internet', 6, H - 20, COL.good); return true; }
    return false;
  },
};

// programa de Windows: el servidor local se cierra solo cuando se cierra la ventana del juego
if (Instalar.esPC) setInterval(() => { fetch('/__equia_vivo', { cache: 'no-store' }).catch(() => { }); }, 4000);
