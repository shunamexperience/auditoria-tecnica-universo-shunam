// Reglas puras de las fotos del modo edición (sin llamadas a Wix): qué se puede subir y qué
// operaciones acepta /api/admin/fotos. Se prueban en tests/admin-images.test.ts.
import { UNITS } from '../../data/units';
import { safePromoLink } from '../content/promo-link';

/** Tipos de imagen aceptados al subir (el navegador las convierte a JPEG antes de enviarlas). */
export const UPLOAD_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
/** Límite por archivo al subir al servidor (el navegador reduce las fotos a ~2400 px antes). */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
/** Lado mayor al que el navegador reduce cada foto antes de subirla. */
export const UPLOAD_MAX_SIDE = 2400;
export const MAX_PHOTOS_PER_ADD = 20;

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const UNIT_SLUGS = UNITS.map((u) => u.slug as string);
/** Una referencia de Wix Media como la devuelve la subida: wix:image://v1/<archivo>/<nombre>#… */
const REF_RE = /^wix:image:\/\/v1\/[\w-]+~mv2\.[a-z0-9]+\/[^\s"'<>]{1,200}(#originWidth=\d+&originHeight=\d+)?$/i;

export const isImageRef = (v: unknown): v is string => typeof v === 'string' && v.length <= 400 && REF_RE.test(v);
export const isUploadMime = (v: string): boolean => (UPLOAD_MIME_TYPES as readonly string[]).includes(v);

/**
 * Referencia `wix:image://` de un archivo recién subido al Media Manager, en el formato que leen
 * los campos de imagen del CMS y de Portfolio (y que src/wix/media.ts sabe escalar).
 */
export function imageRefFromFile(file: { id?: string; width?: number; height?: number; filename?: string }): string | null {
  const id = file.id ?? '';
  if (!/^[\w-]+~mv2\.[a-z0-9]+$/i.test(id)) return null;
  const name = encodeURIComponent((file.filename || id).replace(/[\s"'<>#?]+/g, '-').slice(0, 120)) || id;
  const size = file.width && file.height ? `#originWidth=${Math.round(file.width)}&originHeight=${Math.round(file.height)}` : '';
  return `wix:image://v1/${id}/${name}${size}`;
}

/** Textos de una diapositiva del banner de Inicio. */
export interface PromoTextos {
  titulo: string;
  texto: string;
  boton: string;
  enlace: string;
}
export const MAX_PROMOS = 12;
const PROMO_ID_RE = /^[0-9a-f-]{36}$/i;

const clip = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';

/** Valida los textos de una promoción; el enlace solo puede ser una página del sitio o https. */
export function validatePromoTextos(v: unknown): { ok: true; textos: PromoTextos } | { ok: false; error: string } {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const titulo = clip(o.titulo, 90);
  const texto = clip(o.texto, 220);
  const boton = clip(o.boton, 40);
  const rawLink = typeof o.enlace === 'string' ? o.enlace.trim() : '';
  const enlace = safePromoLink(rawLink);
  if (!titulo) return { ok: false, error: 'Escribe el título de la promoción.' };
  if (rawLink && !enlace) return { ok: false, error: 'El enlace debe empezar con "/" (una página del sitio) o con "https://".' };
  return { ok: true, textos: { titulo, texto, boton, enlace } };
}

export type FotoOp =
  | { tipo: 'portada-unidad'; unidad: string; ref: string }
  | { tipo: 'logo-unidad'; unidad: string; ref: string }
  | { tipo: 'logo-grupo'; ref: string }
  | { tipo: 'promo-crear'; ref: string; textos: PromoTextos }
  | { tipo: 'promo-editar'; id: string; textos: PromoTextos }
  | { tipo: 'promo-imagen'; id: string; ref: string }
  | { tipo: 'promo-visible'; id: string; activo: boolean }
  | { tipo: 'promo-borrar'; id: string }
  | { tipo: 'promo-orden'; ids: string[] }
  | { tipo: 'imagen-texto'; clave: string; ref: string }
  | { tipo: 'foto-agregar'; projectId: string; refs: string[] }
  | { tipo: 'foto-cambiar'; projectId: string; itemId: string; ref: string }
  | { tipo: 'foto-borrar'; projectId: string; itemId: string }
  | { tipo: 'fotos-orden'; projectId: string; itemIds: string[] }
  | { tipo: 'album-portada'; projectId: string; ref: string }
  | { tipo: 'album-titulo'; projectId: string; titulo: string }
  | { tipo: 'album-crear'; unidad: string; titulo: string; ref: string }
  | { tipo: 'album-borrar'; projectId: string };

const cleanTitle = (v: unknown): string =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) : '';

type Result = { ok: true; op: FotoOp } | { ok: false; error: string };

/** Valida una operación de fotos. "ref" vacío en portadas e imágenes de texto = quitar la imagen;
 *  en logos = volver al logo original del sitio. */
export function validateFotoOp(payload: unknown): Result {
  const o = (payload && typeof payload === 'object' ? payload : {}) as Record<string, unknown>;
  const fail = (error: string): Result => ({ ok: false, error });
  const id = (v: unknown) => typeof v === 'string' && ID_RE.test(v);
  const refOrEmpty = (v: unknown) => v === '' || isImageRef(v);
  switch (o.tipo) {
    case 'portada-unidad':
      if (typeof o.unidad !== 'string' || !UNIT_SLUGS.includes(o.unidad)) return fail('Unidad no válida.');
      if (!refOrEmpty(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'portada-unidad', unidad: o.unidad, ref: o.ref as string } };
    case 'logo-unidad':
      if (typeof o.unidad !== 'string' || !UNIT_SLUGS.includes(o.unidad)) return fail('Unidad no válida.');
      if (!refOrEmpty(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'logo-unidad', unidad: o.unidad, ref: o.ref as string } };
    case 'logo-grupo':
      if (!refOrEmpty(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'logo-grupo', ref: o.ref as string } };
    case 'promo-crear': {
      if (!isImageRef(o.ref)) return fail('Elige una foto para la promoción.');
      const t = validatePromoTextos(o.textos);
      return t.ok ? { ok: true, op: { tipo: 'promo-crear', ref: o.ref, textos: t.textos } } : fail(t.error);
    }
    case 'promo-editar': {
      if (typeof o.id !== 'string' || !PROMO_ID_RE.test(o.id)) return fail('Promoción no válida.');
      const t = validatePromoTextos(o.textos);
      return t.ok ? { ok: true, op: { tipo: 'promo-editar', id: o.id, textos: t.textos } } : fail(t.error);
    }
    case 'promo-imagen':
      if (typeof o.id !== 'string' || !PROMO_ID_RE.test(o.id)) return fail('Promoción no válida.');
      if (!isImageRef(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'promo-imagen', id: o.id, ref: o.ref } };
    case 'promo-visible':
      if (typeof o.id !== 'string' || !PROMO_ID_RE.test(o.id)) return fail('Promoción no válida.');
      if (typeof o.activo !== 'boolean') return fail('Falta indicar si se ve o no.');
      return { ok: true, op: { tipo: 'promo-visible', id: o.id, activo: o.activo } };
    case 'promo-borrar':
      if (typeof o.id !== 'string' || !PROMO_ID_RE.test(o.id)) return fail('Promoción no válida.');
      return { ok: true, op: { tipo: 'promo-borrar', id: o.id } };
    case 'promo-orden': {
      const ids = Array.isArray(o.ids) ? o.ids : [];
      if (!ids.length || ids.length > 50 || !ids.every((x) => typeof x === 'string' && PROMO_ID_RE.test(x)) || new Set(ids).size !== ids.length)
        return fail('Orden no válido.');
      return { ok: true, op: { tipo: 'promo-orden', ids: ids as string[] } };
    }
    case 'imagen-texto':
      if (typeof o.clave !== 'string' || !/^(inicio|nosotros)-[a-z0-9-]{1,40}$/.test(o.clave)) return fail('Ese texto no se puede editar.');
      if (!refOrEmpty(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'imagen-texto', clave: o.clave, ref: o.ref as string } };
    case 'foto-agregar': {
      if (!id(o.projectId)) return fail('Álbum no válido.');
      const refs = Array.isArray(o.refs) ? o.refs : [];
      if (!refs.length || refs.length > MAX_PHOTOS_PER_ADD) return fail(`Sube entre 1 y ${MAX_PHOTOS_PER_ADD} fotos a la vez.`);
      if (!refs.every(isImageRef)) return fail('Alguna imagen no es válida.');
      return { ok: true, op: { tipo: 'foto-agregar', projectId: o.projectId as string, refs: refs as string[] } };
    }
    case 'foto-cambiar':
      if (!id(o.projectId) || !id(o.itemId)) return fail('Foto no válida.');
      if (!isImageRef(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'foto-cambiar', projectId: o.projectId as string, itemId: o.itemId as string, ref: o.ref as string } };
    case 'foto-borrar':
      if (!id(o.projectId) || !id(o.itemId)) return fail('Foto no válida.');
      return { ok: true, op: { tipo: 'foto-borrar', projectId: o.projectId as string, itemId: o.itemId as string } };
    case 'fotos-orden': {
      if (!id(o.projectId)) return fail('Álbum no válido.');
      const ids = Array.isArray(o.itemIds) ? o.itemIds : [];
      if (!ids.length || ids.length > 100 || !ids.every(id) || new Set(ids).size !== ids.length) return fail('Orden no válido.');
      return { ok: true, op: { tipo: 'fotos-orden', projectId: o.projectId as string, itemIds: ids as string[] } };
    }
    case 'album-portada':
      if (!id(o.projectId)) return fail('Álbum no válido.');
      if (!isImageRef(o.ref)) return fail('La imagen no es válida.');
      return { ok: true, op: { tipo: 'album-portada', projectId: o.projectId as string, ref: o.ref as string } };
    case 'album-titulo': {
      if (!id(o.projectId)) return fail('Álbum no válido.');
      const titulo = cleanTitle(o.titulo);
      if (!titulo) return fail('Escribe el nombre del álbum.');
      return { ok: true, op: { tipo: 'album-titulo', projectId: o.projectId as string, titulo } };
    }
    case 'album-crear': {
      if (typeof o.unidad !== 'string' || !UNIT_SLUGS.includes(o.unidad)) return fail('Unidad no válida.');
      const titulo = cleanTitle(o.titulo);
      if (!titulo) return fail('Escribe el nombre del álbum.');
      if (!isImageRef(o.ref)) return fail('Elige la foto de portada del álbum.');
      return { ok: true, op: { tipo: 'album-crear', unidad: o.unidad, titulo, ref: o.ref as string } };
    }
    case 'album-borrar':
      if (!id(o.projectId)) return fail('Álbum no válido.');
      return { ok: true, op: { tipo: 'album-borrar', projectId: o.projectId as string } };
    default:
      return fail('Operación desconocida.');
  }
}

/** Mueve un elemento de una lista (sin mutarla). Fuera de rango: la misma lista. */
export function moveId(ids: string[], index: number, delta: number): string[] {
  const to = index + delta;
  if (index < 0 || index >= ids.length || to < 0 || to >= ids.length) return ids;
  const next = [...ids];
  const [x] = next.splice(index, 1);
  next.splice(to, 0, x);
  return next;
}
