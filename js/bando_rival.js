'use strict';
// =====================================================================
//  EL OTRO BANDO, POCO A POCO
//  Lo que vas sabiendo del bando contrario se apunta en el DIARIO (apartado OTRO BANDO), en orden:
//  primero lo que te cuentan de ellos, luego lo que ves tu mismo, y al final lo que hicisteis juntos.
//  Ademas, seis miembros del otro bando (los mismos que luego veras en el faro) aparecen en las zonas
//  nuevas antes y despues de la crisis, cada uno con una pieza que no sabias.
// =====================================================================
// encuentro con alguien del otro bando: al hablar, se apunta lo que te ha contado
function voxRival(map, id, x, y, dir, role, flag, lines, cond) {
  MAPS[map].npcs.push(castNpc(id, x, y, dir, () => RCAST()[role], async n => { await G.say(n.def.name, lines()); if (!Game.flag(flag)) { Game.setFlag(flag); Toast.show('Diario: algo nuevo sobre ' + rivalF().la, COL.hi); } },
    { cond, get pal() { return rivalF().pal; } }));
}
// antes del homenaje: rumores, el rastro de la luz, su plan, su lectura de las inscripciones
voxRival('robledal', 'rv_rob', 21, 13, 'left', 'explorer', 'rv_rob', () => RT(
  ['Recogemos firmas para que nadie toque el faro en el aniversario.', 'Dicen que en tu Orden hay quien quiere «probar» la senda de Aurevía desde el faro. Una sola senda para todos... Mi familia ya vivió eso.'],
  ['Recogemos firmas para que nadie toque el faro en el aniversario.', 'Dicen que en tu Clan hay quien quiere despertar a Umbroscén para «enseñar todos los caminos». Sin una referencia, la gente se pierde. Mi abuelo se perdió así.']), () => ST() >= 10 && ST() < 20);
voxRival('alba', 'rv_alba', 12, 7, 'left', 'tech', 'rv_alba', () => ['Estudio el rastro dorado de la hierba. Cien años y sigue brillando.', 'Lo que la señal de un legendario toca, no se suelta del todo. Eso es lo que más nos asusta.', RT('Si vuestra senda vuelve a encenderse, lo que toque quedará marcado. Para siempre.', 'Por eso queremos una senda común bien hecha... no un rastro a medias como este.')], () => ST() < 20);
voxRival('soto', 'rv_soto', 16, 30, 'right', 'captain', 'rv_soto', () => RT(
  ['No queremos destruir el faro. Queremos que nadie lo use solo: ni vosotros ni nosotros.', 'Si algún día hay que encenderlo, que haya alguien de cada orilla con la mano en el mando.'],
  ['No queremos imponer la senda a nadie. Queremos que, si hay que usarla, nadie se quede sin verla.', 'Si algún día hay que encenderlo, que haya alguien de cada orilla con la mano en el mando.']), () => ST() < 20);
voxRival('piedrahonda', 'rv_pied', 24, 9, 'left', 'field', 'rv_pied', () => ['Nosotros también tenemos copia de la inscripción del primer faro: «No despertéis a uno sin el otro».', 'Nuestros mayores la leen así: no despertéis a ninguno.', 'Si los tuyos la leen como «despertad a los dos»... a lo mejor cada uno tiene media razón.'], () => ST() < 50);
// despues de la crecida: lo que piensan ahora
voxRival('cala', 'rv_cala', 26, 19, 'left', 'helper', 'rv_cala', () => ['Vimos lo de la plaza desde las barcas.', 'Nosotros nos negamos a encender el faro... y aun así la gente quedó atrapada esperando barcos que no llegaban.', 'Negarse tampoco salvó a nadie. Eso me lo voy a llevar a la tumba.'], () => ST() >= 71);
voxRival('refugio', 'rv_ref', 12, 13, 'down', 'explorer', 'rv_ref', () => ['En la segunda campana, ' + RLID() + ' marcó el ritmo con el tuyo.', 'Llevo toda la vida oyendo que el otro bando no escucha. Y resulta que bastaba con tocar la misma campana.'], () => ST() >= 71);
// ---------------------------------------------------------------- el DIARIO: lo que sabes del otro bando
const REVELACIONES = [
  { t: 'Qué quieren', when: () => ST() >= 10, txt: () => [capi(rivalF().la) + ' tiene un lema: «' + rivalF().motto + '»', 'Te lo explicó tu líder el primer día, en el laboratorio.'] },
  { t: 'A qué tienen miedo', when: () => ST() >= 10, txt: () => [RT('Temen que la senda de Aurevía se imponga a quien quiera abandonarla.', 'Temen que, sin una senda común, la gente se pierda.'), 'Tu propio líder reconoció que «tienen parte de razón».'] },
  { t: 'Un rumor en Robledal', when: () => Game.flag('rv_rob'), txt: () => ['Recogen firmas para que nadie toque el faro en el aniversario.', 'Han oído que en tu bando hay quien quiere probar el faro. Sus familias recuerdan lo que pasó la última vez.'] },
  { t: 'El rastro que no se va', when: () => Game.flag('rv_alba'), txt: () => ['En el Santuario del Alba estudian el rastro dorado de Aurevía: cien años después, sigue ahí.', 'Lo que la señal de un legendario toca no se suelta del todo. (Los cuadernos del faro dirán lo mismo.)'] },
  { t: 'Su plan para el faro', when: () => Game.flag('rv_soto'), txt: () => ['No quieren destruir el faro: quieren que nadie lo use solo.', 'Si hay que encenderlo, que haya una mano de cada orilla en el mando.'] },
  { t: 'Su lectura de la inscripción', when: () => Game.flag('rv_pied'), txt: () => ['Conocen la inscripción del primer faro: «No despertéis a uno sin el otro».', 'Ellos la leen como «no despertéis a ninguno». Por eso se negarán a poner el faro en marcha.'] },
  { t: 'La advertencia de su líder', when: () => ST() >= 20, txt: () => [RLID() + ' te habló en el homenaje:', RT('si algún día tiene que apagar el faro para que nadie quede atrapado en una sola senda, lo apagará.', 'si algún día tiene que mostrar una senda a todos para que nadie se pierda, lo hará.')] },
  { t: 'El mismo problema, al revés', when: () => ST() >= 22, txt: () => ['En las Galerías del Dique, tu censo no contaba a la gente de los almacenes; el mapa del otro bando daba por cerradas salidas que la gente usaba.', 'Los dos laboratorios llegaron a lo mismo desde extremos opuestos.'] },
  { t: 'Cora y Lena', when: () => ST() >= 31, txt: () => ['Dos hermanas: Cora lleva el broche de la Luz y Lena el de la Sombra. Bisnietas de Alma.', 'El otro bando no es un enemigo sin cara: son familias partidas desde hace cien años.'] },
  { t: 'Sí a la evacuación, no al faro', when: () => ST() >= 41, txt: () => [capi(rivalF().la) + ' aceptó colaborar en la evacuación... y se negó a poner en marcha el faro.'] },
  { t: 'Ante el regulador', when: () => ST() >= 60, txt: () => [RLID() + ' se interpuso ante el regulador para que la señal no saliera del patio.', Game.save.regulador === 'convencido' ? 'Le convenciste con una promesa. Luego la promesa no se cumplió.' : 'Tuviste que vencerle para pasar.'] },
  { t: 'Lo que ellos tenían de razón', when: () => ST() >= 70, txt: () => ['Con un solo legendario despierto, la señal atrapó a la gente, tal como temían.', 'Pero negarse a todo tampoco habría sacado a nadie del agua.'] },
  { t: 'El rescate y la segunda campana', when: () => ST() >= 71, txt: () => ['La cuerda y las manos fueron las mismas para los dos bandos.', RLID() + ' fue el segundo farero y ajustó su ritmo al tuyo. Los dos legendarios volvieron a dormirse juntos.'] },
  { t: 'Después del agua', when: () => Game.flag('rv_cala') || Game.flag('rv_ref'), txt: () => ['Algunos del otro bando reconocen que negarse tampoco salvó a nadie.', 'Otros nunca habían visto a los dos bandos tocar la misma campana.'] },
  { t: 'El umbral', when: () => ST() >= 80, txt: () => [RLID() + ' quería sellar la puerta con los dos ecos dentro. Tú querías dejarles una salida.', 'Al final abrió paso a ' + RLEG() + ' por la verja.'] },
  { t: 'La audiencia', when: () => ST() >= 85, txt: () => ['En la audiencia, ' + RLID() + ' también reconoció sus errores: ' + RT('tardó en entregar la lista de refugios por miedo a que la cerrarais.', 'dejó los almacenes fuera de los primeros turnos por fiarse del censo.'), 'Las reglas de Cora y Lena entraron en el nuevo acuerdo del puerto, para las dos orillas.'] },
];
