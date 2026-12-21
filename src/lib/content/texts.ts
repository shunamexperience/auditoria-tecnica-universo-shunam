// Textos editables del sitio: colección "Textos" del CMS de Wix. Cada fila tiene una "clave"
// fija que el código busca (p. ej. "nosotros-historia"); título, texto e imagen se editan libres.
import { queryItems } from '../../wix/cms/items';

export const TEXTS_COLLECTION = 'Textos';

export interface SiteText {
  clave: string;
  titulo: string;
  /** Párrafos (el texto del CMS separado por líneas en blanco). */
  parrafos: string[];
  imagen: string | null;
}

export function toSiteText(row: Record<string, unknown>): SiteText {
  const cuerpo = typeof row.cuerpo === 'string' ? row.cuerpo : '';
  return {
    clave: String(row.clave ?? ''),
    titulo: typeof row.titulo === 'string' ? row.titulo.trim() : '',
    parrafos: cuerpo.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
    imagen: typeof row.imagen === 'string' && row.imagen ? row.imagen : null,
  };
}

/** Textos cuya clave empieza con `prefix`, en el orden del campo "orden". [] si el CMS falla. */
export async function fetchTexts(prefix: string): Promise<SiteText[]> {
  try {
    const page = await queryItems(TEXTS_COLLECTION, {
      filters: [{ field: 'clave', op: 'startsWith', value: prefix }],
      sort: [{ field: 'orden', direction: 'asc' }],
      limit: 50,
    });
    return page.items.map(toSiteText);
  } catch (error) {
    console.error('[content] Textos query failed', error instanceof Error ? error.message : 'unknown');
    return [];
  }
}
