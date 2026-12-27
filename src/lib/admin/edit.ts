// Validación pura de lo que el administrador envía al guardar (sin llamadas a Wix). El servidor
// nunca confía en el navegador: solo acepta estas operaciones, con estos campos y estos límites.
// La colección y los campos que se escriben los fija este archivo, no la petición.
import { isUnitSlug, type UnitSlug } from '../../data/units';
import { normalizeWhatsapp, safeEmail, safeSocialUrl } from '../content/settings';
import { FOLIO_RE } from '../quote/folio';
import { validateDesign, type SiteDesign } from '../design/design';

export const LIMITS = {
  titulo: 160,
  corto: 200,
  cuerpo: 5000,
  servicioNombre: 120,
  servicioDescripcion: 600,
  precio: 80,
  servicios: 60,
  ajuste: 300,
} as const;

import { SETTING_KEYS, type SettingKey } from './keys';
export { SETTING_KEYS, type SettingKey };

export interface TextoOp {
  tipo: 'texto';
  id: string;
  titulo: string;
  cuerpo: string;
}
export interface UnidadOp {
  tipo: 'unidad';
  id: string;
  nombre: string;
  titulo: string;
  resumen: string;
  descripcion: string;
}
export interface ServicioInput {
  /** Vacío = servicio nuevo. */
  id: string;
  nombre: string;
  descripcion: string;
  precio: string;
}
export interface ServiciosOp {
  tipo: 'servicios';
  unidad: UnitSlug;
  /** Lista completa y en orden de los servicios visibles de la unidad. */
  items: ServicioInput[];
}
export interface AjustesOp {
  tipo: 'ajustes';
  valores: Partial<Record<SettingKey, string>>;
}
export interface DisenoOp {
  tipo: 'diseno';
  diseno: SiteDesign;
}
export type AdminOp = TextoOp | UnidadOp | ServiciosOp | AjustesOp | DisenoOp;

export type ValidationResult = { ok: true; ops: AdminOp[] } | { ok: false; error: string };

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function str(v: unknown, max: number, field: string, errors: string[], required = false): string {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') {
    errors.push(`${field}: debe ser texto`);
    return '';
  }
  // Quita caracteres de control (excepto saltos de línea y tabuladores).
  const clean = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (clean.length > max) errors.push(`${field}: máximo ${max} caracteres`);
  if (required && !clean) errors.push(`${field}: no puede quedar vacío`);
  return clean;
}

function id(v: unknown, field: string, errors: string[]): string {
  if (typeof v !== 'string' || !ID_RE.test(v)) {
    errors.push(`${field}: identificador no válido`);
    return '';
  }
  return v;
}

/** Valida un ajuste según su clave. Vacío siempre es válido (oculta el dato en el sitio). */
export function validateSetting(key: SettingKey, value: string): string | null {
  if (!value) return null;
  switch (key) {
    case 'whatsapp':
      return normalizeWhatsapp(value) ? null : 'WhatsApp: escribe de 10 a 15 dígitos con la lada del país, por ejemplo 529841699995';
    case 'correo':
      return safeEmail(value) ? null : 'Correo de contacto: no es un correo válido';
    case 'instagram':
      return safeSocialUrl(value, ['instagram.com']) ? null : 'Instagram: pega el enlace completo que empiece con https://instagram.com/';
    case 'facebook':
      return safeSocialUrl(value, ['facebook.com', 'fb.com']) ? null : 'Facebook: pega el enlace completo que empiece con https://facebook.com/';
    case 'tiktok':
      return safeSocialUrl(value, ['tiktok.com']) ? null : 'TikTok: pega el enlace completo que empiece con https://tiktok.com/';
    default:
      return null;
  }
}

export function validateOps(payload: unknown): ValidationResult {
  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { ops?: unknown }).ops)) {
    return { ok: false, error: 'Solicitud no válida.' };
  }
  const raw = (payload as { ops: unknown[] }).ops;
  if (raw.length === 0) return { ok: false, error: 'No hay cambios que guardar.' };
  if (raw.length > 40) return { ok: false, error: 'Demasiados cambios a la vez.' };
  const errors: string[] = [];
  const ops: AdminOp[] = [];

  for (const r of raw) {
    if (!r || typeof r !== 'object') {
      errors.push('Cambio no válido');
      continue;
    }
    const o = r as Record<string, unknown>;
    switch (o.tipo) {
      case 'texto':
        ops.push({
          tipo: 'texto',
          id: id(o.id, 'Texto', errors),
          titulo: str(o.titulo, LIMITS.titulo, 'Título', errors),
          cuerpo: str(o.cuerpo, LIMITS.cuerpo, 'Texto', errors),
        });
        break;
      case 'unidad':
        ops.push({
          tipo: 'unidad',
          id: id(o.id, 'Unidad', errors),
          nombre: str(o.nombre, 60, 'Nombre corto', errors, true),
          titulo: str(o.titulo, LIMITS.titulo, 'Nombre completo', errors, true),
          resumen: str(o.resumen, LIMITS.corto, 'Resumen', errors),
          descripcion: str(o.descripcion, LIMITS.cuerpo, 'Descripción', errors),
        });
        break;
      case 'servicios': {
        const unidad = typeof o.unidad === 'string' && isUnitSlug(o.unidad) ? o.unidad : null;
        if (!unidad) errors.push('Servicios: unidad no válida');
        const list = Array.isArray(o.items) ? o.items : null;
        if (!list) errors.push('Servicios: lista no válida');
        else if (list.length > LIMITS.servicios) errors.push(`Servicios: máximo ${LIMITS.servicios} por unidad`);
        const items: ServicioInput[] = [];
        const seen = new Set<string>();
        for (const [i, it] of (list ?? []).entries()) {
          const s = (it ?? {}) as Record<string, unknown>;
          const sid = s.id === '' || s.id === undefined ? '' : id(s.id, `Servicio ${i + 1}`, errors);
          if (sid) {
            if (seen.has(sid)) errors.push(`Servicio ${i + 1}: repetido`);
            seen.add(sid);
          }
          items.push({
            id: sid,
            nombre: str(s.nombre, LIMITS.servicioNombre, `Servicio ${i + 1}`, errors, true),
            descripcion: str(s.descripcion, LIMITS.servicioDescripcion, `Descripción del servicio ${i + 1}`, errors),
            precio: str(s.precio, LIMITS.precio, `Precio del servicio ${i + 1}`, errors),
          });
        }
        if (unidad) ops.push({ tipo: 'servicios', unidad, items });
        break;
      }
      case 'ajustes': {
        const v = (o.valores ?? {}) as Record<string, unknown>;
        if (typeof v !== 'object' || Array.isArray(v)) {
          errors.push('Ajustes no válidos');
          break;
        }
        const valores: Partial<Record<SettingKey, string>> = {};
        for (const [k, val] of Object.entries(v)) {
          if (!(SETTING_KEYS as readonly string[]).includes(k)) {
            errors.push(`Ajuste desconocido: ${k}`);
            continue;
          }
          const clean = str(val, LIMITS.ajuste, k, errors);
          const problem = validateSetting(k as SettingKey, clean);
          if (problem) errors.push(problem);
          valores[k as SettingKey] = clean;
        }
        ops.push({ tipo: 'ajustes', valores });
        break;
      }
      case 'diseno': {
        const r = validateDesign(o.diseno);
        if (r.ok) ops.push({ tipo: 'diseno', diseno: r.design });
        else errors.push(r.error);
        break;
      }
      default:
        errors.push('Tipo de cambio desconocido');
    }
  }
  if (errors.length) return { ok: false, error: errors.slice(0, 6).join('. ') + '.' };
  return { ok: true, ops };
}

/** Estados que el administrador puede poner a una cotización desde su zona. */
export const QUOTE_STATUSES = ['nueva', 'atendida'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export function isQuoteStatus(v: unknown): v is QuoteStatus {
  return typeof v === 'string' && (QUOTE_STATUSES as readonly string[]).includes(v);
}
/** Folios del cotizador: US-AAMMDD-XXXXXX. */
export function isFolio(v: unknown): v is string {
  return typeof v === 'string' && FOLIO_RE.test(v);
}
