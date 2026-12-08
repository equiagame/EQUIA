'use strict';
// =====================================================================
//  GUIA (menu de pausa): la ruta para pasarse el juego, con lo que ya has hecho marcado
//  y el siguiente paso resaltado. Ruta de la aventura ampliada: 12 pueblos y 8 gimnasios en orden.
// =====================================================================
const gotM = id => typeof hasMedal === 'function' && hasMedal(id);
const GUIA = [
  { t: 'Prólogo: la última noche de la guerra', d: 'Habla con Damián, coge la llave, da la mano a Mila y Nora, ve a por Nora al este y sube al carro con la ficha 47.', done: () => ST() >= 0 },
  { t: 'Elige tu primer eco', d: 'En el laboratorio de Pueblo Brote: elige inicial y lucha contra Ivo (da igual si pierdes). Faltan unas semanas para el homenaje: es tiempo de entrenar.', done: () => ST() >= 10 },
  { t: 'Gimnasio Bicho (Nv 12-15)', d: 'Aldea Robledal, al norte de la Ruta Musgo. Allí Brígida tiene un problema con los Hormatiz del huerto (opcional).', done: () => gotM('bicho') },
  { t: 'El Santuario del Alba', d: 'Las Cuatro Tierras (este de la Ruta Musgo). Albina pide leer antes la oración del santuario, al norte de Aldea Albor.', done: () => typeof Docs !== 'undefined' && Docs.has('oracion_alba') },
  { t: 'Gimnasio Luz (Nv 19-23)', d: 'Aldea Albor, al noroeste de Las Cuatro Tierras.', done: () => gotM('luz') },
  { t: 'El hombre que olvidó su nombre', d: 'Noé ha cerrado el Gimnasio Sombra: busca a su hermano Lior en el Soto Umbrío, al norte de Aldea Velo.', done: () => QD('olvido') },
  { t: 'Gimnasio Sombra (Nv 26-30)', d: 'Aldea Velo, al noreste de Las Cuatro Tierras.', done: () => gotM('sombra') },
  { t: 'Las inscripciones de Piedrahonda', d: 'Samira no está en su gimnasio: sal de Aldea Cauce por el sur, cruza las Dunas de Azahar y búscala en las ruinas de Piedrahonda. Ivo te buscará allí.', done: () => QD('inscripciones') },
  { t: 'Gimnasio Arena (Nv 33-37)', d: 'Aldea Cauce, al suroeste de Las Cuatro Tierras.', done: () => gotM('arena') },
  { t: 'Homenaje en Puerto Ceniza', d: 'Con cuatro medallas llega el día: cruza el Bosque Susurro hasta Puerto Ceniza y ve al monumento de la plaza.', done: () => ST() >= 20 },
  { t: 'El encargo del Archivo y las Galerías', d: 'Archivo común (este de la plaza) y Galerías del Dique (sureste del puerto): Ivo te espera (Nv 34-37).', done: () => ST() >= 22 },
  { t: 'A la otra orilla', d: 'Vuelve al Archivo y cruza el puente de servicio, el del este del río.', done: () => ST() >= 30 },
  { t: 'El comedor y la Cuenca Baja', d: 'Ve al comedor y ayuda en la Cuenca Baja (oeste de la otra orilla). Pasa la noche en el comedor.', done: () => ST() >= 40 },
  { t: 'Los cuadernos del Archivo', d: 'En el Archivo común decides si apoyas preparar el despertar.', done: () => ST() >= 50 },
  { t: 'El faro: el regulador', d: 'Faro viejo (este del puerto). Lucha (Nv 39-44) o convence al otro líder. Despierta al legendario.', done: () => ST() >= 70 },
  { t: 'El rescate', d: 'De la mano o por la cuerda: lleva a todos a la salida y recupera a tu eco.', done: () => ST() >= 71 },
  { t: 'El naufragio de La Gaviota', d: 'Seis días hasta que se levante el cordón. El temporal también golpeó Cala Brisa: Ruta Salitre (oeste de la Cuenca Baja) y Céfira.', done: () => QD('naufragio') },
  { t: 'Gimnasio Viento (Nv 40-44)', d: 'En Cala Brisa. Hielo, Rayo y Acero frenan al viento.', done: () => gotM('viento') },
  { t: 'El rugido de la Caldera', d: 'Fermín no ha vuelto de la Caldera Roja (este de Forja Brasa; hacen falta 5 medallas).', done: () => QD('caldera') },
  { t: 'Gimnasio Acero (Nv 47-51)', d: 'Forja Brasa, al sureste de Las Cuatro Tierras.', done: () => gotM('acero') },
  { t: 'Ivo en la cima del Risco Alto', d: 'El camino del Risco (norte de la otra orilla) se abre con 5 medallas. Ivo te espera arriba (Nv 51-54).', done: () => Game.flag('kai3') },
  { t: 'Gimnasio Hielo (Nv 54-58)', d: 'Por el Paso de la Escarcha, Refugio Cumbre y la Ladera Helada (donde Ivo busca a dos alpinistas) hasta Villa Escarcha.', done: () => gotM('hielo') },
  { t: 'La última campana (Nv 58-64)', d: 'Con 7 medallas, habla con Ivo en el patio del faro y espera los seis días. Combate ante los legendarios en el umbral. Tu legendario se irá a su tierra a esperarte.', done: () => ST() >= 80 },
  { t: 'La audiencia y la placa', d: 'Una semana después, en el comedor y junto al monumento: se lee el acta con tus decisiones.', done: () => ST() >= 90 },
  { t: 'Gimnasio Psíquico (Nv 62-65)', d: 'Ciudad Concordia: desde Villa Escarcha por la Ruta del Deshielo (o por el Soto Umbrío con 7 medallas).', done: () => gotM('psiquico') },
  { t: 'Tu legendario te espera (antes de la Liga)', d: 'Con la última medalla, ve a buscar a tu legendario a su tierra: Aurevía en la cornisa del Santuario del Alba, Umbroscén en el claro del Soto Umbrío. Ofrécele la mano o pídele un combate para capturarlo (Nv 66).', done: () => Game.save.team.concat(Game.save.reserve || []).some(e => e.species === myF().legend) },
  { t: 'El Camino del Laurel (Nv 58-66)', d: 'Sale de Ciudad Concordia hacia el oeste; Voltan solo deja pasar con las 8 medallas. Cañón de piedra, una gruta sin luz y entrenadores veteranos hasta Ciudad Corona.', done: () => !!(Game.save && sx().visited.corona) },
  { t: 'Liga de Equia (Nv 66-74)', d: 'En el palacio de Ciudad Corona: cuatro altos mandos uno detrás de otro (Hiedra, Marea, Ignar y un cuarto que nadie sabe describir) y el campeón. Sin salir: si caes, empiezas otra vez.', done: () => Game.flag('liga_ivo') },
  { t: 'El otro guía (después de la Liga)', d: 'El legendario del otro bando vive ahora en su tierra: Aurevía en la cornisa del Santuario del Alba, Umbroscén en el claro del Soto Umbrío. Combate y captura (Nv 70).', done: () => Game.save.team.concat(Game.save.reserve || []).filter(e => SPECIES[e.species].legend).length >= 2 },
];
const QD = id => typeof Quest !== 'undefined' && Quest.done(id);
class GuideScene {
  constructor() {
    this.cur = Math.max(0, GUIA.findIndex(s => !s.done()));
    if (GUIA.every(s => s.done())) this.cur = GUIA.length - 1;
    this.i = this.cur; this.top = clamp(this.i - 4, 0, GUIA.length - 9);
  }
  // solo se explica lo que ya has hecho y el paso en el que estas: lo que viene despues sale como ???
  visible(n) { return GUIA[n].done() || n === this.cur; }
  update() {
    if (Input.btn('b') || Input.btn('menu') || Input.btn('a') || Input.mouse.click) { sfx('ok'); Scenes.pop(); return; }
    if (Input.rep('down')) { this.i = Math.min(GUIA.length - 1, this.i + 1); sfx('cursor'); }
    if (Input.rep('up')) { this.i = Math.max(0, this.i - 1); sfx('cursor'); }
    this.top = clamp(Math.min(this.top, this.i), this.i - 8, GUIA.length - 9);
  }
  draw(c) {
    drawBgPattern(c);
    drawBox(c, 6, 6, W - 12, 26);
    Font.draw(c, 'GUÍA: CÓMO PASARSE EL JUEGO', 16, 15, COL.hi, COL.shadow);
    Font.right(c, GUIA.filter(s => s.done()).length + ' / ' + GUIA.length, W - 16, 15, COL.text, COL.shadow);
    drawBox(c, 6, 36, W - 12, 166);
    for (let k = 0; k < 9; k++) {
      const n = this.top + k; if (n >= GUIA.length) break;
      const s = GUIA[n], y = 46 + k * 17, done = s.done(), next = n === this.cur && !done, oculto = !this.visible(n);
      if (n === this.i) { c.fillStyle = 'rgba(255,209,102,0.16)'; c.fillRect(10, y - 4, W - 20, 16); }
      c.fillStyle = done ? '#3bb273' : next ? '#ffd166' : '#3a3550'; c.fillRect(16, y - 1, 9, 9);
      if (done) Font.draw(c, 'v', 18, y - 1, '#ffffff');
      Font.draw(c, (n + 1) + '. ' + (oculto ? '???' : s.t), 32, y, done ? COL.dim : next ? COL.hi : oculto ? COL.dim : COL.text, COL.shadow);
      if (next) Font.right(c, '<< AHORA', W - 18, y, '#ffd166');
    }
    const s = GUIA[this.i], oc = !this.visible(this.i);
    drawBox(c, 6, 206, W - 12, 58);
    Font.draw(c, oc ? '???' : s.t, 16, 214, oc ? COL.dim : COL.hi, COL.shadow);
    Font.wrap(oc ? '???' : s.d, W - 34).slice(0, 3).forEach((l, i) => Font.draw(c, l, 16, 228 + i * 11, oc ? COL.dim : COL.text));
  }
}
