'use strict';
// =====================================================================
//  Sprites e ilustraciones para los NPC que no tenian arte propio.
//  Son variantes del reparto del usuario (sprites/npc/<id>/mapa.png + ilustracion.png),
//  con otros colores de ropa y detalles; se asignan por el nombre que muestra cada NPC.
// =====================================================================
Object.assign(NPC_INFO, {
  soldado: { n: 'Soldado', r: 'Soldado de la Luz (hace cien años)' }, guardia: { n: 'Guardia', r: 'Guardia del puerto' },
  barquero: { n: 'Barquero', r: 'Barquero del puerto' }, barquera: { n: 'Barquera', r: 'Barquera del puerto' },
  anciano: { n: 'Anciano', r: 'Vecino mayor' }, abuelo: { n: 'Abuelo', r: 'Vecino mayor' },
  vecina: { n: 'Vecina', r: 'Vecina del puerto' }, vecino: { n: 'Vecino', r: 'Vecino del puerto' },
  madre: { n: 'Madre', r: 'Vecina con niños' }, residente: { n: 'Residente', r: 'Residente de la casa de cuidados' },
  nino: { n: 'Niño', r: 'Niño del puerto' }, mila: { n: 'Mila', r: 'Hija de Alma (hace cien años)' },
  nora: { n: 'Nora', r: 'Hija de Alma (hace cien años)' }, damian: { n: 'Damián', r: 'Marido de Alma (hace cien años)' },
  raul: { n: 'Raúl', r: 'Técnico de las galerías' }, tecnica: { n: 'Técnica', r: 'Técnica del dique' },
  hugo: { n: 'Hugo', r: 'Explorador' }, rosa: { n: 'Rosa', r: 'Florista' }, pescadora: { n: 'Luz', r: 'Pescadora' },
  nadador: { n: 'Leo', r: 'Nadador' }, rocio: { n: 'Rocío', r: 'Alpinista' }, presentadora: { n: 'Presentadora', r: 'Presentadora de la Liga' },
  hiedra: { n: 'Hiedra', r: 'Alto mando de la Liga (Planta)' }, ignar: { n: 'Ignar', r: 'Alto mando de la Liga (Fuego)' },
  marea: { n: 'Marea', r: 'Alto mando de la Liga (Agua)' }, voltan: { n: 'Voltan', r: 'Guardián del Camino del Laurel (Rayo)' },
  oria: { n: 'Oria', r: 'Cartógrafa de las Cuatro Tierras' }, irene: { n: 'Irene', r: 'Guardiana del Prado del Alba' },
  tadeo: { n: 'Tadeo', r: 'Peregrino' }, selma: { n: 'Selma', r: 'Errante del Bosque Umbrío' }, nuria: { n: 'Nuria', r: 'Cazadora del Bosque Umbrío' },
  hamid: { n: 'Hamid', r: 'Aguador de las dunas' }, zaida: { n: 'Zaida', r: 'Nómada de las dunas' },
  aprendiz: { n: 'Aprendiz', r: 'Aprendiz de la Forja Brasa' }, valen: { n: 'Valen', r: 'Herrera de la Forja Brasa' },
  ruy: { n: 'Ruy', r: 'Vigía del volcán' }, velo: { n: 'Vecina de Velo', r: 'Vecina del Bosque Umbrío' },
  albor: { n: 'Vecino de Albor', r: 'Vecino del Prado del Alba' }, cauce: { n: 'Niño de Cauce', r: 'Niño de las dunas' },
});
// nombre que se ve en el juego -> sprite
const NPC_ART_BY_NAME = {
  'SOLDADO': 'soldado', 'GUARDIA': 'guardia', 'BARQUERO': 'barquero', 'BARQUERA': 'barquera', 'ANCIANO': 'anciano', 'ABUELO': 'abuelo',
  'VECINA': 'vecina', 'VECINO': 'vecino', 'MADRE': 'madre', 'RESIDENTE': 'residente', 'NIÑO': 'nino', 'MILA': 'mila', 'NORA': 'nora',
  'DAMIÁN': 'damian', 'TÉCNICO RAÚL': 'raul', 'TÉCNICA': 'tecnica', 'EXPLORADOR HUGO': 'hugo', 'FLORISTA ROSA': 'rosa',
  'PESCADORA LUZ': 'pescadora', 'NADADOR LEO': 'nadador', 'ALPINISTA ROCÍO': 'rocio', 'PRESENTADORA': 'presentadora',
  'MAESTRA HIEDRA': 'hiedra', 'MAESTRO IGNAR': 'ignar', 'MAESTRA MAREA': 'marea', 'MAESTRO VOLTAN': 'voltan',
  'CARTÓGRAFA ORIA': 'oria', 'GUARDIANA IRENE': 'irene', 'PEREGRINO TADEO': 'tadeo', 'ERRANTE SELMA': 'selma', 'CAZADORA NURIA': 'nuria',
  'AGUADOR HAMID': 'hamid', 'NÓMADA ZAIDA': 'zaida', 'APRENDIZ DE LA FORJA': 'aprendiz', 'HERRERA VALEN': 'valen', 'VIGÍA RUY': 'ruy',
  'VECINA DE VELO': 'velo', 'VECINO DE ALBOR': 'albor', 'NIÑO DE CAUCE': 'cauce',
};
(function () {
  for (const id in MAPS) for (const d of MAPS[id].npcs || []) {
    if (d.kind) continue;
    let img, name; try { img = d.img; name = d.name; } catch (e) { continue; }
    if (img || !name) continue;
    if (d.pal === PAL.fantasma) continue;   // los barqueros fantasma del rescate siguen siendo siluetas palidas
    const art = NPC_ART_BY_NAME[name];
    if (art) Object.defineProperty(d, 'img', { value: art, configurable: true, enumerable: true, writable: true });
  }
})();
