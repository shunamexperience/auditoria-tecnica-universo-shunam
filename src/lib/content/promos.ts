// Banner de Inicio: colección "Promociones" del CMS de Wix. Cada fila es una diapositiva con
// imagen, título, texto y un botón. El dueño las edita en Modo edición → Fotos → Banner principal.
// Si el CMS no responde o no hay ninguna visible, el banner simplemente no aparece.
import { queryItems } from '../../wix/cms/items';
import { safePromoLink } from './promo-link';

export { safePromoLink };

export const PROMOS_COLLECTION = 'Promociones';
export const MAX_PROMOS = 12;

export interface Promo {
  id: string;
  titulo: string;
  texto: string;
  imagen: string;
  boton: string;
  enlace: string;
}

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function toPromo(row: Record<string, unknown>): Promo | null {
  const imagen = text(row.imagen, 600);
  if (!imagen || row.activo === false || row.activo == null) return null;
  const enlace = safePromoLink(row.enlace);
  return {
    id: String(row._id ?? ''),
    titulo: text(row.titulo, 90),
    texto: text(row.texto, 220),
    imagen,
    boton: enlace ? text(row.boton, 40) || 'Ver más' : '',
    enlace,
  };
}

/** Diapositivas visibles, en el orden del campo "orden". [] si el CMS falla. */
export async function fetchPromos(): Promise<Promo[]> {
  try {
    const page = await queryItems(PROMOS_COLLECTION, { sort: [{ field: 'orden', direction: 'asc' }], limit: 50 });
    return page.items
      .map(toPromo)
      .filter((p): p is Promo => Boolean(p))
      .slice(0, MAX_PROMOS);
  } catch (error) {
    console.error('[content] Promociones query failed', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}
