// Servicios cotizables: viven en la colección pública "Servicios" del CMS de Wix, que el
// dueño administra en el panel. Lectura de visitante a través de la capa CMS oficial.
import { queryItems } from '../../wix/cms/items';
import { isUnitSlug, type UnitSlug } from '../../data/units';

export const SERVICES_COLLECTION = 'Servicios';
export const QUOTES_COLLECTION = 'Cotizaciones';

export interface QuoteService {
  id: string;
  nombre: string;
  descripcion: string;
  unidad: UnitSlug;
  /** Precio que el dueño escribió (texto libre, p. ej. "Desde $3,500"); "" = no se muestra. */
  precio: string;
}

/** Servicios activos, ordenados por el campo "orden". Ignora filas incompletas. */
export async function fetchActiveServices(): Promise<QuoteService[]> {
  const page = await queryItems(SERVICES_COLLECTION, {
    filters: [{ field: 'activo', op: 'eq', value: true }],
    sort: [{ field: 'orden', direction: 'asc' }],
    limit: 100,
  });
  const out: QuoteService[] = [];
  for (const item of page.items) {
    const unidad = String(item.unidad ?? '').trim();
    const nombre = String(item.nombre ?? '').trim();
    if (!nombre || !isUnitSlug(unidad)) continue;
    out.push({ id: item._id, nombre, descripcion: String(item.descripcion ?? '').trim(), unidad, precio: String(item.precio ?? '').trim() });
  }
  return out;
}

/**
 * Resuelve los ids elegidos contra el catálogo vigente. Rechaza ids desconocidos o de una
 * unidad que no se seleccionó; devuelve "Unidad: Servicio" para guardar una foto fiel de lo
 * pedido aunque el catálogo cambie después.
 */
export function resolveServices(
  ids: string[],
  catalog: QuoteService[],
  units: UnitSlug[],
  unitName: (slug: UnitSlug) => string,
): { ok: true; labels: string[] } | { ok: false } {
  const byId = new Map(catalog.map((s) => [s.id, s]));
  const labels: string[] = [];
  for (const id of ids) {
    const service = byId.get(id);
    if (!service || !units.includes(service.unidad)) return { ok: false };
    labels.push(`${unitName(service.unidad)}: ${service.nombre}`);
  }
  return { ok: true, labels };
}
