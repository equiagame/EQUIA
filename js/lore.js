'use strict';
// =====================================================================
//  DOCUMENTOS DE LA GUERRA: cartas, diarios, fotos, libros e inscripciones repartidos por el mundo.
//  Se guardan en el DIARIO (menu de pausa) al leerlos. Ninguno contradice la historia:
//  hace cien anos, once anos de guerra entre quienes despertaron a Aurevia (una sola senda segura)
//  y quienes despertaron a Umbroscen (todos los caminos que se dejan atras), los dos a traves del mismo faro.
//  Algunos cuentan versiones distintas de lo mismo: cada uno recuerda la guerra desde su orilla.
// =====================================================================
const DOCS = {
  // ---------------- antes de la guerra
  piedra_faro: { t: 'Inscripción del primer faro', where: 'Ruinas de Piedrahonda', icon: 'piedra', cat: 'Antes de la guerra', txt: [
    'Letras muy gastadas, de antes de los mapas:',
    '«Uno alumbra el paso. El otro alumbra lo que queda a los lados. Quien camine con los dos no se pierde ni se queda solo.»',
    'Debajo, dos figuras talladas: un ave de luz y una sombra con muchos ojos, mirando hacia el mismo fuego.'] },
  estela_guias: { t: 'Estela de los dos guías', where: 'Ruinas de Piedrahonda (sala honda)', icon: 'piedra', cat: 'Antes de la guerra', txt: [
    'Los antiguos no llamaban «armas» a Aurevía y Umbroscén. Los llamaban «guías».',
    'Cuando había niebla en el valle, la gente encendía el faro y los dos ecos salían juntos: uno marcaba el camino, el otro avisaba de quién se quedaba atrás.',
    'La estela termina con una advertencia: «No despertéis a uno sin el otro».'] },
  mapa_antiguo: { t: 'Mapa antiguo de EQUIA', where: 'Museo de Concordia', icon: 'carta', cat: 'Antes de la guerra', txt: [
    'Un mapa de antes del dique. Un río ancho cruza el valle donde hoy están las dunas del Cauce.',
    'En la costa oeste hay una marca a mano: «gruta del agua quieta, tras la cascada de la ruta de la sal».',
    'Alguien añadió a lápiz, mucho después: «sigue ahí».'] },
  // ---------------- causas
  cronica_once: { t: 'Crónica de los once años (tomo I)', where: 'Biblioteca de Concordia', icon: 'libro', cat: 'La guerra', txt: [
    'La guerra no empezó con un ataque, sino con una niebla que duró cuarenta días. Murió gente perdida en sus propias calles.',
    'Un grupo despertó a Aurevía para que nadie volviera a perderse. Otro, desconfiando de un camino único, despertó a Umbroscén.',
    'Los dos usaron el mismo faro. Desde entonces, cada señal de un bando apagaba la del otro.'] },
  tratado_faro: { t: 'Tratado del faro', where: 'Biblioteca de Concordia (planta alta)', icon: 'libro', cat: 'La guerra', txt: [
    'El faro no crea a los legendarios: los despierta y amplifica su voz hasta cubrir todo el valle.',
    'Por eso, durante la guerra, quien controlaba el faro controlaba hacia dónde caminaba la gente.',
    'El autor anota: «Una sola señal salva a muchos. Una sola señal también decide quiénes no caben en ella».'] },
  censo_sombra: { t: 'Censo de los olvidados', where: 'Biblioteca de Concordia', icon: 'libro', cat: 'La guerra', txt: [
    'Versión de la Sombra: la senda dorada de Aurevía calculaba la ruta con menos muertes... contando solo a quien salía en los registros.',
    'Los barrios sin censo, las barcas sin permiso y los viajeros quedaban fuera del cálculo. Para ellos, la senda era una pared.',
    'En el margen, otra mano (de la Luz) escribió: «Y sin senda, ¿cuántos más se habrían perdido?».'] },
  himno_senda: { t: 'Himno de la Senda', where: 'Aldea Albor', icon: 'libro', cat: 'La guerra', txt: [
    'Un cuaderno de canciones de la Luz, de la época de la guerra:',
    '«Sigue el oro, no mires atrás; la noche es larga, el alba vendrá».',
    'Alguien tachó «no mires atrás» y escribió encima: «mira a quien viene detrás».'] },
  lista_velo: { t: 'La lista sin título', where: 'Aldea Velo', icon: 'carta', cat: 'La guerra', txt: [
    'Una hoja con nombres escritos por muchas manos distintas, sin bando ni fecha.',
    'Al final: «Gente que se fue por caminos que Umbroscén enseñaba y que nadie más recordaba. Si lees esto, recuérdalos un momento».'] },
  // ---------------- la guerra en los pueblos
  diario_lenador: { t: 'Diario de un leñador', where: 'Aldea Robledal', icon: 'diario', cat: 'Los pueblos', txt: [
    'Año tercero de la guerra. Hoy han venido los de la Luz a pedir madera para el faro. Mañana vendrán los de la Sombra a pedir lo mismo.',
    'Mi hermano trabaja para unos y yo para otros. Comemos juntos los domingos y no hablamos del faro.',
    'El bosque no tiene bando. Por eso lo cortamos tan deprisa.'] },
  orden_desvio: { t: 'Orden de desvío del río', where: 'Aldea Cauce', icon: 'carta', cat: 'Los pueblos', txt: [
    'Documento oficial, firmado por los dos bandos en una de sus pocas treguas:',
    '«Se desvía el río del valle para llenar el dique del puerto. El dique protegerá a las dos orillas de las crecidas provocadas por las señales del faro».',
    'Al pie, una nota de la aldea: «Nadie nos preguntó. El río era nuestro».'] },
  libro_forja: { t: 'Libro de encargos de la forja', where: 'Forja Brasa', icon: 'libro', cat: 'Los pueblos', txt: [
    'Página tras página de espadas, lanzas y escudos. Algunas para la Luz, otras para la Sombra, a veces en la misma semana.',
    'El último encargo de la guerra es distinto: «Dos campanas para el faro. Que suenen a la vez, para que ninguna tape a la otra».'] },
  placa_fundicion: { t: 'Placa de la fundición', where: 'Caldera Roja', icon: 'piedra', cat: 'Los pueblos', txt: [
    '«Aquí se fundió el metal de las armas al acabar la guerra. Las espadas de un bando y las del otro acabaron en la misma colada.»',
    '«De ella salieron arados, ollas y dos badajos.»'] },
  diario_enfermera: { t: 'Diario de la enfermera', where: 'Villa Escarcha', icon: 'diario', cat: 'Los pueblos', txt: [
    'El hospital de la nieve no preguntaba el broche. Aquí arriba el frío mata igual a todos.',
    'Hoy han llegado dos soldados, uno de cada bando, atados a la misma cuerda. Se habían salvado el uno al otro en la ladera.',
    'Les he puesto camas juntas. No han dicho una palabra en toda la noche. Al amanecer, compartían la manta.'] },
  carta_elio: { t: 'La carta de Elio', where: 'Cala Brisa', icon: 'carta', cat: 'Los pueblos', txt: [
    '«Querida Ada: si esta carta llega, es que el correo ha cruzado por fin la frontera.»',
    '«No te creas lo que dicen de los de la otra orilla. Esta noche he compartido fuego con un pescador de la Sombra. Me ha enseñado a remendar redes.»',
    '«Cuando acabe todo esto, iré a Cala Brisa. Guárdame sitio en la barca.» (Elio nunca llegó. Ada guardó el sitio cuarenta años.)'] },
  bando_armisticio: { t: 'Bando del armisticio', where: 'Puerto Ceniza', icon: 'periodico', cat: 'El armisticio', txt: [
    'Hoja impresa hace cien años y pegada en una tabla:',
    '«Se acuerda el fin de las hostilidades. Aurevía y Umbroscén quedarán dormidos bajo el faro, y nadie podrá despertarlos sin acuerdo de las dos orillas.»',
    '«Los nombres de los caídos de ambos bandos se grabarán en el mismo monumento del puerto, cada bando en su lista.»'] },
  cuaderno_farero: { t: 'Cuaderno de un farero', where: 'Museo de Piedrahonda', icon: 'diario', cat: 'El armisticio', txt: [
    'Una copia del cuaderno de uno de los dos fareros de la última noche. Escribió:',
    '«El otro farero y yo soltamos los mandos a la vez. Los dos ecos no querían dormir: no por rabia, sino por cansancio de que los llamaran para cosas que no eran guiar.»',
    '«Mientras se apagaban, canté lo que mi abuela cantaba en la niebla. Se durmieron juntos. Que nadie los despierte para una guerra. Para guiar, quizá.»'] },
  broche_partido: { t: 'Reliquia: el broche partido', where: 'Museo de Piedrahonda', icon: 'reliquia', cat: 'El armisticio', txt: [
    'Un broche mitad dorado, mitad violeta, partido por la mitad y vuelto a soldar.',
    'La etiqueta dice: «Lo llevaba una pareja de Piedrahonda: ella de la Luz, él de la Sombra. Lo partieron el primer año de guerra y lo soldaron el día del armisticio».'] },
  // ---------------- despues
  cartilla_brote: { t: 'Cartilla escolar de la posguerra', where: 'Pueblo Brote', icon: 'libro', cat: 'Después', txt: [
    'Primera lección: «La Luz y la Sombra no son enemigas. Son dos maneras de cuidar a la gente».',
    'Alguien dibujó en el margen un eco con alas mitad amarillo y mitad morado.'] },
  foto_cordada: { t: 'Foto de la cordada', where: 'Refugio Cumbre', icon: 'foto', cat: 'Después', txt: [
    'Una foto vieja de cinco alpinistas atados a la misma cuerda, en la cima del Paso de la Escarcha.',
    'Detrás: «Primera subida después de la guerra. Tres de la Luz, dos de la Sombra. Nadie se soltó».'] },
  diario_lior: { t: 'Diario de Lior', where: 'Soto Umbrío', icon: 'diario', cat: 'Después', txt: [
    '«Vine al Soto para olvidar quién fue mi abuelo en la guerra. Lo que no sabía es que el Soto se queda con lo que olvidas.»',
    '«Ya no recuerdo mi nombre. Recuerdo la voz de mi hermano. Si alguien encuentra esto: me llamo... me llamaba...»',
    'La página termina en un borrón de tinta.'] },
  oracion_alba: { t: 'Oración del alba', where: 'Santuario del Alba', icon: 'piedra', cat: 'Después', txt: [
    'Grabada en el altar: «Que la luz sea un camino y no una jaula. Que alumbre también a quien va por otro lado».',
    'Debajo, en letra más nueva: «Esto lo escribieron juntos los de Albor y los de Velo, el día que hicieron la fuente del cruce».'] },
  periodico_obras: { t: 'Periódico: «El puerto se levanta»', where: 'Ciudad Concordia', icon: 'periodico', cat: 'Después', txt: [
    '«Tras la crecida, vecinos de las dos orillas reconstruyen Puerto Ceniza. El Consejo de Concordia envía madera de Robledal y metal de la Forja Brasa.»',
    '«Una niña declara: "Mi abuela decía que los bandos eran como las orillas: hace falta un puente, no un muro"».'] },
};
const DOC_CATS = ['Antes de la guerra', 'La guerra', 'Los pueblos', 'El armisticio', 'Después'];
