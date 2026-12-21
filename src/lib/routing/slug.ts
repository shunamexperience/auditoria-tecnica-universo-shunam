// Los slugs que genera Wix pueden llevar acentos ("señalética-en-corte-láser"). Wix Portfolio los
// guarda en forma Unicode NFD (letra + acento combinante) y la búsqueda por slug es exacta, así
// que la forma compuesta (NFC) que suele escribir una persona no coincide. En la URL viajan
// codificados (%C3%B1…). Esto decodifica una vez, sin fallar ante un % suelto, y devuelve las
// variantes a probar: primero NFD (la que guarda Wix), luego NFC; una sola si no hay acentos.
export function routeSlug(raw: string | undefined): string {
  if (!raw) return '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // un % mal formado: se usa tal cual
  }
}

export function slugCandidates(raw: string | undefined): string[] {
  const slug = routeSlug(raw);
  if (!slug) return [];
  return [...new Set([slug.normalize('NFD'), slug.normalize('NFC'), slug])];
}

/** Busca con cada variante hasta encontrar; null si ninguna existe. */
export async function findBySlug<T>(raw: string | undefined, find: (slug: string) => Promise<T | null>): Promise<T | null> {
  for (const candidate of slugCandidates(raw)) {
    const found = await find(candidate);
    if (found) return found;
  }
  return null;
}
