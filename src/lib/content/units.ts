// Contenido editable de las unidades: colección "Unidades" del CMS de Wix (panel → CMS).
// src/data/units.ts sigue siendo la fuente de la identidad fija (slug, paleta, navegación) y el
// respaldo si el CMS no responde: la página nunca se rompe por un error de lectura.
import { queryItems } from '../../wix/cms/items';
import { UNITS, type Unit, type UnitSlug } from '../../data/units';
import { fetchActiveServices, type QuoteService } from '../quote/services';

export const UNITS_COLLECTION = 'Unidades';

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Une la fila del CMS (si existe) con los valores de respaldo de data/units.ts. */
export function mergeUnit(base: Unit, row: Record<string, unknown> | undefined): Unit {
  if (!row) return base;
  return {
    ...base,
    name: text(row.nombre) ?? base.name,
    fullName: text(row.titulo) ?? base.fullName,
    summary: text(row.resumen) ?? base.summary,
    description: text(row.descripcion) ?? base.description,
    galleryCollectionSlug: text(row.coleccionGaleria) ?? base.galleryCollectionSlug,
    image: text(row.imagen) ?? base.image ?? null,
    logo: text(row.logo) ?? base.logo ?? null,
    // Si el dueño subió su logo, el planeta usa ese; si no, el isotipo de la marca.
    icon: text(row.logo) ?? base.icon ?? base.logo ?? null,
  };
}

/** Las seis unidades con su contenido del CMS, en el orden fijo del portal. */
export async function fetchUnits(): Promise<Unit[]> {
  try {
    const page = await queryItems(UNITS_COLLECTION, { limit: 50 });
    const bySlug = new Map(page.items.map((r) => [String(r.slug ?? '').trim(), r]));
    return UNITS.map((u) => mergeUnit(u, bySlug.get(u.slug)));
  } catch (error) {
    console.error('[content] Unidades query failed', error instanceof Error ? error.message : 'unknown');
    return [...UNITS];
  }
}

export async function fetchUnit(slug: UnitSlug): Promise<Unit> {
  const units = await fetchUnits();
  return units.find((u) => u.slug === slug)!;
}

/** Servicios activos agrupados por unidad (colección "Servicios"). Vacío si el CMS falla. */
export async function fetchServicesByUnit(): Promise<Map<UnitSlug, QuoteService[]>> {
  const map = new Map<UnitSlug, QuoteService[]>();
  try {
    for (const s of await fetchActiveServices()) map.set(s.unidad, [...(map.get(s.unidad) ?? []), s]);
  } catch (error) {
    console.error('[content] Servicios query failed', error instanceof Error ? error.message : 'unknown');
  }
  return map;
}
