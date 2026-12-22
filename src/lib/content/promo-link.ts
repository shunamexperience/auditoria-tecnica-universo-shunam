// Regla pura (sin Wix) para el enlace del botón de una promoción: la usan el sitio
// (lib/content/promos.ts) y la validación del modo edición (lib/admin/images.ts).

/**
 * Enlace permitido: una página del sitio ("/cotizar", "/ajaw#servicios") o una dirección https
 * (por ejemplo WhatsApp). Cualquier otra cosa (javascript:, http:, texto suelto) da "".
 */
export function safePromoLink(value: unknown): string {
  const raw = typeof value === 'string' ? value.trim().slice(0, 300) : '';
  if (/^\/(?!\/)[\w\-./?=&#%]*$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}
