// Servicios que se leen en curva sobre el anillo de cada unidad en el universo de la portada
// (texto dado por el dueño, Fase 7.7). La tarjeta que se abre al tocar un logo muestra esta misma lista.
import type { UnitSlug } from './units';

export const ORBIT_SERVICES: Record<UnitSlug, readonly string[]> = {
  'foto-video': ['Bodas', 'XV años', 'Eventos'],
  print: ['Impresos', 'Corte láser', 'Recuerdos'],
  ajaw: ['Decoración', 'Temáticas', 'Ambientación'],
  leemba: ['Chispas frías', 'Humo bajo', 'Confeti'],
  experience: ['Cabina 360', 'Cabina de fotos', 'Espejo mágico'],
  // Danzarte: academia de coreografías y baile (palabras del dueño).
  danzarte: ['Academia', 'Coreografías', 'Baile'],
};

export const servicesLine = (list: readonly string[]) => list.join(' • ');
