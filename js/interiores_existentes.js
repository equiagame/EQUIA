'use strict';
// =====================================================================
//  INTERIORES DE LOS PUEBLOS QUE YA EXISTIAN: Pueblo Brote, Puerto Ceniza y las cuatro aldeas.
//  Las puertas cerradas, las tiendas y las casas de reposo pasan a ser edificios visitables.
//  (Las puertas de la historia y de los gimnasios no se tocan.)
// =====================================================================
// ---------------------------------------------------------------- PUEBLO BROTE
houseInterior('pueblo', 24, 4, { name: 'Tienda de Pueblo Brote', style: 'casa', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERA PILI', PJ('#c98b3c', '#3bb273', '#3a2a22'), 'pueblo', '¡Hola! Para empezar, nada como unas Esferas Eco y unas Pociones.'), { x: 5, y: 3 })] });
houseInterior('pueblo', 6, 15, { name: 'Casa de Ivo', style: 'casa', w: 12, h: 9, npcs: [
  vecino('MADRE DE IVO', PAL.aldeana, dlg([() => true, ['¡Hola! Ivo no para de hablar de ti. Dice que algún día seréis los dos los mejores entrenadores de Equia.', 'Lleva el broche de su bando hasta para dormir.']],
    [() => ST() >= 20, ['Ivo me escribió desde Puerto Ceniza. Dice que el homenaje fue precioso... y que el puente se vino abajo. ¡Ese niño!']],
    [() => ST() >= 71, ['Me han contado lo de la crecida. Ivo está bien, ¿verdad? Me dice que sí, pero yo soy su madre.']],
    [() => ST() >= 90, ['Ivo se ha ido unos días. Solo dejó una nota: «Tengo algo que demostrar. No os preocupéis». Típico de él.', 'Si lo ves, dile que llame a su madre.']],
    [() => Game.flag('liga_ivo'), ['¡Así que mi hijo era el campeón de la Liga! Ni a su madre se lo contó.', 'Y ahora dice que perdió contra el mejor. Viniendo de él, eso es muchísimo.']])),
  vecino('HERMANA DE IVO', PAL.nina, ['Mi hermano dice que tú eres su rival. Yo creo que eres su amigo, pero no se lo digas, que se enfada.']),
  ecoMascota('miguelo', 5, ['¡Migue!', 'El Miguelo de la familia mueve la cola.']),
] });
houseInterior('pueblo', 24, 15, { name: 'Casa de la familia Robles', style: 'casa', w: 12, h: 9, npcs: [
  vecino('ABUELA ROBLES', PAL.viejo, dlg([() => true, ['Mi abuelo luchó en la guerra. Nunca nos dijo en qué bando. Decía que no importaba: que los dos perdieron.', 'Cuando se murió, encontramos en su cajón dos broches. Uno de cada.']],
    [() => ST() >= 80, ['Dicen que los legendarios han vuelto a dormir, esta vez sin guerra. Mi abuelo habría dormido tranquilo.']])),
  vecino('NIÑO JULIO', PAL.nino, dlg([() => true, ['¡Algún día seré entrenador! ¡Tendré un Canofidio con tres cabezas!']], [() => nMed() >= 5, ['¿Cinco medallas? Cuando sea mayor quiero ser como tú. O como Ivo. Bueno, como tú.']])),
  docObj('cartilla_brote', 9, 3),
] });
// ---------------------------------------------------------------- PUERTO CENIZA
houseInterior('villa', 26, 4, { name: 'Oficina del puerto y diligencias', style: 'puerto', w: 14, h: 9, npcs: [
  vecino('JEFA DE DILIGENCIAS', PJ('#2b1d14', '#5a6fb0', '#2b2d42', '#d9a066'), [], { x: 3, y: 3, talk: async () => {
    const N = 'JEFA DE DILIGENCIAS';
    // ahora se vuela desde el MAPA a cualquier zona visitada (js/mapa_region.js)
    return G.say(N, ['Antes unimos los pueblos en diligencia. Ahora los ecos voladores del servicio postal llevan también a los entrenadores.', 'Abre el MAPA en el menú y elige cualquier sitio que ya conozcas: pueblos, rutas, cuevas... Te llevan volando en un momento.']);
  } }),
  vecino('CARTERO ANSELMO', PJ('#6b3e1f', '#3a5bd9', '#2b2d42'), [], { x: 10, y: 3, talk: async () => {
    const N = 'CARTERO ANSELMO';
    if (Quest.done('carta')) return G.say(N, ['¿La entregaste? ¡Cien años de retraso! Es el récord de la oficina. Y espero que nadie lo bata.']);
    if (Quest.on('carta')) return G.say(N, ['La carta es para la familia de una tal Ada, de Cala Brisa. Se llega por la Ruta Salitre, al oeste de la Cuenca Baja.']);
    if (ST() < 71) return G.say(N, ST() < 20 ? ['Ahora mismo no hay nada que repartir. Bueno, sí, pero son facturas.'] : ['Con la evacuación no sale ni una carta. Hoy el correo son listas de nombres.']);
    await G.say(N, ['Al sacar los armarios mojados después de la crecida, ha aparecido esto: una carta de la guerra, sin entregar.', '«Para Ada, Cala Brisa.» Firmada por un tal Elio. Cien años esperando...', 'Yo no puedo ir hasta Cala Brisa. ¿La llevas tú?']);
    Quest.start('carta'); Keys.give('carta_elio');
  } }),
  vecino('CAPITANA DEL PUERTO', PAL.guardia, dlg([() => true, ['Desde esta oficina se coordinaban los barcos de las dos orillas.', 'Ahora preparamos las barcas que traerán a la gente de la otra costa para el homenaje.']], [() => ST() >= 20, ['Desde esta oficina se coordinaban los barcos de las dos orillas. Ahora mismo, discutimos sobre el dique.']], [() => ST() >= 71, ['Después de la crecida, esta oficina no para. Barcas, mantas, sacos... y gente de los dos bandos echando una mano.']])),
] });
houseInterior('villa', 34, 4, { name: 'Casa de la otra orilla', style: 'puerto', w: 11, h: 8, npcs: [
  vecino('PADRE', PAL.aldeano, dlg([() => true, ['¿Ves el dique desde la ventana? Mi abuelo ayudó a construirlo en la guerra.', 'Decía que era lo único que hicieron juntos los dos bandos. Para el homenaje quiere sentarse mirándolo.']], [() => ST() >= 20, ['Estamos haciendo las maletas. Dicen que el dique tiene una grieta.', 'Mi abuelo ayudó a construirlo en la guerra. Decía que era lo único que hicieron juntos los dos bandos.']], [() => ST() >= 71, ['El agua llegó hasta la puerta. Pero no entró. Hemos tenido suerte... y vecinos.']], [() => ST() >= 85, ['Hemos deshecho las maletas. Nos quedamos.']])),
  vecino('HIJA', PAL.nina, ['¿Puedo llevarme el Gotín de peluche? ¿Y el de verdad?']),
] });
houseInterior('villa', 4, 17, { name: 'Almacén de redes', style: 'puerto', kind: 'taller', w: 12, h: 8, npcs: [
  vecino('HOMBRE DE LA MANTA', PAL.viejo, dlg([() => true, ['No tengo casa desde que cerraron la fábrica. Aquí al menos no llueve.', 'Mi bisabuelo vino en una barca sin papeles durante la guerra. Desde entonces, mi familia no sale en ningún censo.']], [() => ST() >= 40, ['La gente del comedor me ha guardado una cama. Dicen que esta noche nadie se queda fuera.']])),
] });
houseInterior('villa', 12, 17, { name: 'Almacén de mercancías', style: 'puerto', kind: 'taller', w: 12, h: 8, npcs: [
  vecino('MADRE JOVEN', PAL.vecina, ['Shhh, el bebé duerme. Vivimos aquí porque en ningún registro pone que existamos.', 'Si viene alguien con una lista... dile que aquí solo hay sacos.']),
  { id: 'cuna', x: 2, y: 3, kind: 'obj', icon: 'bolsa', talk: async () => G.say('', ['Una cuna hecha con una caja de fruta y una manta. Dentro, un bebé duerme agarrado a un Gotín de trapo.']) },
] });
// la casa vieja junto al rio es la casa de Alma, la del prologo: hoy vive en ella Lena, que guarda la llave.
// Durante la evacuacion la deja abierta para quien necesite refugio. La crecida se la lleva (capitulo 7).
houseInterior('villa', 11, 21, { name: 'Casa de Lena (la casa de Alma)', style: 'puerto', w: 12, h: 9,
  rows: ['YYYYYYYYYYYY', 'YKK7Y+Y7YKKY', 'Y1llllll0l3Y', 'Y2ll4444lllY', 'Yll54t454llY', 'Yll444444llY', 'Y6lllllllliY', 'YllllllllllY', 'YYYYYDYYYYYY'],
  cond: () => ST() >= 31 && ST() < 71, closed: () => ST() < 31 ? 'Una casa vieja junto al río. La cerradura es antigua: necesita una llave grande.' : 'Ya no queda nada de esta casa.',
  onEnter: async () => { if (!Game.flag('casa_alma')) { Game.setFlag('casa_alma'); await nar(['La puerta está abierta. Lena la ha dejado así esta noche, para quien necesite refugio.', 'Es la casa del prólogo. Cien años después, los muebles son otros... pero las paredes son las mismas.']); } },
  npcs: [
    { id: 'clavo', x: 2, y: 3, kind: 'obj', icon: 'llave', talk: async () => G.say('', ['Un clavo viejo en la pared de la izquierda, donde Alma colgaba la llave grande.', 'Hoy está vacío: Lena lleva la llave encima.']) },
    { id: 'muescas', x: 4, y: 7, kind: 'obj', icon: 'piedra', talk: async () => G.say('', ['En el marco de la puerta hay dos muescas a la altura de dos niñas pequeñas: «M.» y «N.».', 'Llevan ahí cien años. Nadie las ha pintado nunca.']) },
    { id: 'foto_alma', x: 8, y: 2, kind: 'obj', icon: 'foto', talk: async () => G.say('', ['Una foto muy descolorida: una mujer con dos niñas de la mano, delante de esta misma puerta.', 'Detrás, a lápiz: «Alma, Mila y Nora. Antes del carro».']) },
    { id: 'nota_lena', x: 6, y: 6, kind: 'obj', icon: 'carta', talk: async () => G.say('', ['Una nota de Lena sobre la mesa: «Estoy en el comedor. Si vienes por la evacuación, coge una manta. Si vienes por otra cosa, vuelve cuando baje el agua».']) },
  ] });
houseInterior('villa', 34, 17, { name: 'Tienda del puerto', style: 'puerto', kind: 'tienda', w: 12, h: 8, npcs: [Object.assign(tendero('TENDERO SALVADOR', PJ('#2b1d14', '#c2541f', '#3a2a22', '#a86b3c'), 'villa', 'Del puerto salen las mejores redes... y las mejores esferas.'), { x: 6, y: 3 })] });
MAPS.villa.npcs.push(
  docObj('bando_armisticio', 21, 24),
  vecino('BARQUERO DE CALA', PAL.barquero, [], { id: 'ferry_v', x: 25, y: 14, dir: 'down', cond: () => !!sx().visited.cala && ST() < 71 || (!!sx().visited.cala && ST() >= 85), talk: async () => { const r = await G.ask('BARQUERO DE CALA', 'Voy a Cala Brisa. ¿Subes?', ['A Cala Brisa', 'Nada']); if (r === 0) { sfx('door'); World.warp('cala', 20, 19, 'up'); } } }),
);
// ---------------------------------------------------------------- LAS CUATRO TIERRAS
houseInterior('tierras', 15, 8, { name: 'Posada del Alba', style: 'luz', kind: 'posada', w: 13, h: 9, npcs: [
  Object.assign(curandero('HERMANA CELIA', PJ('#f0d57a', '#f4f1de', '#ffd166'), 'Bienvenido a la posada del Alba. Aquí la luz no deja dormir, pero los ecos descansan igual.'), { x: 6, y: 3 }),
  vecino('NIÑO DE ALBOR', PAL.nino, ['¿Tú has visto la noche? ¿Es verdad que sale una luna? Yo solo la he visto en los libros.']),
  docObj('himno_senda', 10, 5),
] });
houseInterior('tierras', 9, 18, { name: 'Tienda de Albor', style: 'luz', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO ÁUREO', PJ('#f0d57a', '#ffd166', '#f4f1de'), 'tierras', 'Bienvenido a Albor. Aquí todo brilla, hasta los precios.'), { x: 5, y: 3 })] });
houseInterior('tierras', 53, 9, { name: 'Tienda de Velo', style: 'sombra', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERA SIN NOMBRE', PJ('#2b2d42', '#4a3e62', '#1b1424', '#d8d0e0'), 'tierras', 'No te pregunto quién eres. Tú no me preguntes los precios.'), { x: 5, y: 3 })] });
houseInterior('tierras', 46, 20, { name: 'Casa de la anciana Ruth', style: 'sombra', kind: 'posada', w: 12, h: 9, npcs: [
  Object.assign(curandero('ANCIANA RUTH', PAL.viejo, 'Pasa, pasa. En Velo nadie pregunta, pero todos invitan a sopa. ¿Descansan tus ecos?'), { x: 6, y: 3 }),
  docObj('lista_velo', 3, 5),
  vecino('HUÉSPED', PJ('#2b2d42', '#6d4fb0', '#2b2d42', '#e6c8b0'), ['Vine a Velo para olvidar. Ruth dice que aquí se viene a recordar despacio, que no es lo mismo.']),
] });
houseInterior('tierras', 12, 39, { name: 'Casa de la aguadora', style: 'arena', kind: 'posada', w: 12, h: 9, npcs: [
  Object.assign(curandero('AGUADORA NEMA', PJ('#2b1d14', '#2ec4b6', '#c98b3c', '#a86b3c'), 'El agua del oasis es lo único que nos queda del río. Bebed despacio. ¿Curo a tus ecos?'), { x: 6, y: 3 }),
  docObj('orden_desvio', 9, 5),
] });
houseInterior('tierras', 25, 38, { name: 'Tienda de Cauce', style: 'arena', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERO ZOCO', PJ('#6b3e1f', '#e0b87a', '#8d6e63', '#a86b3c'), 'tierras', 'Aquí cambiamos de todo. Menos agua: el agua no se vende.'), { x: 5, y: 3 })] });
houseInterior('tierras', 58, 37, { name: 'Tienda de la Forja', style: 'fuego', kind: 'tienda', w: 11, h: 8, npcs: [Object.assign(tendero('TENDERA ASCUA', PJ('#d94f3d', '#5a3a30', '#2a1a18', '#a86b3c'), 'tierras', 'Lo que no se funde, se vende. ¿Qué te llevas?'), { x: 5, y: 3 })] });
houseInterior('tierras', 49, 34, { name: 'Casa del herrero Osmund', style: 'fuego', kind: 'taller', w: 13, h: 9, npcs: [
  Object.assign(curandero('HERRERO OSMUND', PJ('#2b1d14', '#5a3a30', '#2a1a18', '#a86b3c'), 'Entra, que fuera quema. Aquí templamos el metal... y a los ecos cansados. ¿Los curo?'), { x: 6, y: 3 }),
  docObj('libro_forja', 10, 4),
  vecino('APRENDIZ DE OSMUND', PAL.tecnico, ['Mi padre forjó armas para los dos bandos. Le pregunté una vez para cuál trabajaba. Me dijo: «Para el que pague».', 'Yo prefiero hacer campanas.']),
] });
