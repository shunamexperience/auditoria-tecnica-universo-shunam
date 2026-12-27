// Ajustes editables del sitio: colección "Ajustes" del CMS de Wix (WhatsApp, teléfono, correo,
// ubicación, horario y redes). Cada fila tiene una "clave" fija que el código busca; el dueño
// solo cambia el "valor" desde el panel. Un valor vacío oculta ese dato en el sitio.
import { queryItems } from '../../wix/cms/items';

export const SETTINGS_COLLECTION = 'Ajustes';
/** Clave de la fila de Ajustes con el emblema de Shunam (valor: referencia wix:image://). */
export const GROUP_LOGO_KEY = 'logo-grupo';
export { GROUP_LOGO_DEFAULT } from '../../data/brand';
import { GROUP_LOGO_DEFAULT } from '../../data/brand';
import { DEFAULT_DESIGN, DESIGN_KEY, parseDesign, type SiteDesign } from '../design/design';

export interface SiteSettings {
  /** Solo dígitos con lada de país (p. ej. 529981234567), o null si no es válido. */
  whatsapp: string | null;
  whatsappMensaje: string;
  telefono: string | null;
  correo: string | null;
  ubicacion: string | null;
  horario: string | null;
  redes: { nombre: 'Instagram' | 'Facebook' | 'TikTok'; url: string }[];
  /** Emblema de Shunam (marca madre): imagen del CMS o el archivo de public/marca. */
  logo: string;
  /** Tipografías, tamaños, color y secciones de la portada (editor del modo edición). */
  diseno: SiteDesign;
}

export const EMPTY_SETTINGS: SiteSettings = {
  whatsapp: null,
  whatsappMensaje: '',
  telefono: null,
  correo: null,
  ubicacion: null,
  horario: null,
  redes: [],
  logo: GROUP_LOGO_DEFAULT,
  diseno: DEFAULT_DESIGN,
};

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const t = value.trim();
  return t ? t : null;
}

/** Número para wa.me: quita espacios, guiones, paréntesis y "+"; exige 10 a 15 dígitos. */
export function normalizeWhatsapp(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  const digits = raw.replace(/[\s()+.-]/g, '');
  return /^\d{10,15}$/.test(digits) ? digits : null;
}

/** Enlace de chat de WhatsApp con el mensaje inicial ya escrito. */
export function whatsappHref(number: string, message = ''): string {
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Solo enlaces https del dominio esperado; cualquier otra cosa se descarta. */
export function safeSocialUrl(value: unknown, hosts: string[]): string | null {
  const raw = text(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '');
    return hosts.includes(host) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function safeEmail(value: unknown): string | null {
  const raw = text(value);
  return raw && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(raw) ? raw : null;
}

/** Convierte las filas {clave, valor} del CMS en ajustes validados. */
export function toSettings(rows: Record<string, unknown>[]): SiteSettings {
  const byKey = new Map<string, unknown>();
  for (const row of rows) {
    if (typeof row.clave === 'string') byKey.set(row.clave.trim(), row.valor);
  }
  const redes: SiteSettings['redes'] = [];
  const instagram = safeSocialUrl(byKey.get('instagram'), ['instagram.com']);
  const facebook = safeSocialUrl(byKey.get('facebook'), ['facebook.com', 'fb.com']);
  const tiktok = safeSocialUrl(byKey.get('tiktok'), ['tiktok.com']);
  if (instagram) redes.push({ nombre: 'Instagram', url: instagram });
  if (facebook) redes.push({ nombre: 'Facebook', url: facebook });
  if (tiktok) redes.push({ nombre: 'TikTok', url: tiktok });
  return {
    whatsapp: normalizeWhatsapp(byKey.get('whatsapp')),
    whatsappMensaje: text(byKey.get('whatsapp-mensaje')) ?? '',
    telefono: text(byKey.get('telefono')),
    correo: safeEmail(byKey.get('correo')),
    ubicacion: text(byKey.get('ubicacion')),
    horario: text(byKey.get('horario')),
    redes,
    logo: text(byKey.get(GROUP_LOGO_KEY)) ?? GROUP_LOGO_DEFAULT,
    diseno: parseDesign(byKey.get(DESIGN_KEY)),
  };
}

/** Teléfono para el enlace tel: (solo dígitos y "+"). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Ajustes del sitio; si el CMS falla devuelve todo vacío (los datos simplemente no se muestran). */
export async function fetchSettings(): Promise<SiteSettings> {
  try {
    const page = await queryItems(SETTINGS_COLLECTION, { limit: 50 });
    return toSettings(page.items);
  } catch (error) {
    console.error('[content] Ajustes query failed', error instanceof Error ? error.message : 'unknown');
    return EMPTY_SETTINGS;
  }
}
