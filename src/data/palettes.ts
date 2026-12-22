// Paletas para los fondos animados: [profundo, principal, acento] en hex. Salen de los colores
// oficiales de cada unidad (ver global.css, bloques [data-unit]).
import type { UnitSlug } from './units';

export type Palette = readonly [string, string, string];
export type PaletteKey = UnitSlug | 'grupo';

export const PALETTES: Record<PaletteKey, Palette> = {
  grupo: ['#2a1f6e', '#a99bfa', '#77b1f7'],
  'foto-video': ['#5a3d12', '#cc9b43', '#f0d28f'],
  print: ['#0f3a14', '#2e7d32', '#8fd16a'],
  ajaw: ['#4a1424', '#e87896', '#9bbf86'],
  leemba: ['#0a2a55', '#1976d2', '#4ec9e6'],
  experience: ['#2c0a3d', '#7b1fa2', '#e08ee8'],
  montarte: ['#4a0d0d', '#d32f2f', '#f08a5d'],
};

export function paletteOf(key: string | null | undefined): Palette {
  return PALETTES[(key ?? 'grupo') as PaletteKey] ?? PALETTES.grupo;
}
