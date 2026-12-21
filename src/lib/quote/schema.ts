// Contrato y validación de una solicitud de cotización.
// Código puro (sin Wix, sin DOM): lo usan la isla del formulario (validación inmediata) y el
// endpoint del servidor (validación definitiva). El servidor NUNCA confía en la del navegador.
import { isUnitSlug, type UnitSlug } from '../../data/units';

export const BUDGET_OPTIONS = [
  { value: 'por-definir', label: 'Aún no lo defino' },
  { value: 'hasta-10k', label: 'Hasta $10,000 MXN' },
  { value: '10k-30k', label: '$10,000 a $30,000 MXN' },
  { value: '30k-80k', label: '$30,000 a $80,000 MXN' },
  { value: 'mas-80k', label: 'Más de $80,000 MXN' },
] as const;

export type BudgetValue = (typeof BUDGET_OPTIONS)[number]['value'];

export const LIMITS = {
  nombre: { min: 2, max: 120 },
  email: { max: 254 },
  telefono: { minDigits: 7, maxDigits: 15, max: 25 },
  empresa: { max: 120 },
  ubicacion: { max: 160 },
  descripcion: { min: 20, max: 3000 },
  servicios: { max: 40 },
  /** Tiempo mínimo entre que se muestra el formulario y se envía (anti-bots). */
  minFillMs: 3000,
} as const;

/** Lo que el navegador envía al endpoint. */
export interface QuoteInput {
  nombre: string;
  email: string;
  telefono: string;
  empresa: string;
  unidades: string[];
  servicios: string[];
  fechaTentativa: string; // "YYYY-MM-DD" o ""
  ubicacion: string;
  presupuesto: string;
  descripcion: string;
  unidadOrigen: string;
  aceptaPrivacidad: boolean;
  /** Honeypot: campo invisible que una persona nunca llena. */
  sitioWeb: string;
  /** Milisegundos que el formulario estuvo abierto antes de enviarse. */
  tiempoLlenado: number;
}

/** Solicitud ya validada y normalizada. */
export interface ValidQuote {
  nombre: string;
  email: string;
  telefono: string;
  empresa: string;
  unidades: UnitSlug[];
  servicios: string[];
  fechaTentativa: string | null;
  ubicacion: string;
  presupuesto: BudgetValue;
  descripcion: string;
  unidadOrigen: UnitSlug | null;
}

export type FieldErrors = Partial<Record<keyof QuoteInput, string>>;

export type ValidationResult =
  | { ok: true; value: ValidQuote }
  | { ok: false; errors: FieldErrors; spam?: boolean };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_RE = /^[0-9+()\-.\s]*$/;
const SERVICE_ID_RE = /^[A-Za-z0-9-]{1,64}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Recorta y colapsa espacios; elimina caracteres de control. */
export function clean(value: unknown, keepNewlines = false): string {
  if (typeof value !== 'string') return '';
  const noControl = value.replace(keepNewlines ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, ' ');
  return keepNewlines
    ? noControl.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
    : noControl.replace(/\s+/g, ' ').trim();
}

function todayIso(now: Date): string {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function validDate(iso: string, now: Date): string | null {
  if (!DATE_RE.test(iso)) return 'Usa una fecha válida.';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return 'Usa una fecha válida.';
  if (iso < todayIso(now)) return 'La fecha no puede ser anterior a hoy.';
  const max = new Date(now);
  max.setFullYear(max.getFullYear() + 3);
  if (iso > todayIso(max)) return 'Elige una fecha dentro de los próximos 3 años.';
  return null;
}

export function validateQuote(raw: unknown, now: Date = new Date()): ValidationResult {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof QuoteInput, unknown>>;
  const errors: FieldErrors = {};

  // Anti-spam: si falla, el servidor responde como si todo fuera bien pero no guarda nada.
  const honeypot = clean(input.sitioWeb);
  const fillMs = typeof input.tiempoLlenado === 'number' ? input.tiempoLlenado : 0;
  if (honeypot !== '' || fillMs < LIMITS.minFillMs) return { ok: false, errors: {}, spam: true };

  const nombre = clean(input.nombre);
  if (nombre.length < LIMITS.nombre.min) errors.nombre = 'Escribe tu nombre.';
  else if (nombre.length > LIMITS.nombre.max) errors.nombre = `Máximo ${LIMITS.nombre.max} caracteres.`;

  const email = clean(input.email).toLowerCase();
  if (!email) errors.email = 'Escribe tu correo.';
  else if (email.length > LIMITS.email.max || !EMAIL_RE.test(email)) errors.email = 'Revisa el formato del correo.';

  const telefono = clean(input.telefono);
  if (telefono) {
    const digits = telefono.replace(/\D/g, '').length;
    if (!PHONE_CHARS_RE.test(telefono) || telefono.length > LIMITS.telefono.max) errors.telefono = 'Usa solo números, espacios y + ( ) -.';
    else if (digits < LIMITS.telefono.minDigits || digits > LIMITS.telefono.maxDigits) errors.telefono = 'El teléfono debe tener entre 7 y 15 dígitos.';
  }

  const empresa = clean(input.empresa);
  if (empresa.length > LIMITS.empresa.max) errors.empresa = `Máximo ${LIMITS.empresa.max} caracteres.`;

  const unidadesRaw = Array.isArray(input.unidades) ? input.unidades : [];
  const unidades = [...new Set(unidadesRaw.filter((u): u is string => typeof u === 'string'))];
  if (unidades.length === 0) errors.unidades = 'Elige al menos una unidad.';
  else if (!unidades.every(isUnitSlug)) errors.unidades = 'Hay una unidad no válida.';

  const serviciosRaw = Array.isArray(input.servicios) ? input.servicios : [];
  const servicios = [...new Set(serviciosRaw.filter((s): s is string => typeof s === 'string'))];
  if (servicios.length > LIMITS.servicios.max || !servicios.every((s) => SERVICE_ID_RE.test(s))) {
    errors.servicios = 'Hay un servicio no válido.';
  }

  const fecha = clean(input.fechaTentativa);
  if (fecha) {
    const err = validDate(fecha, now);
    if (err) errors.fechaTentativa = err;
  }

  const ubicacion = clean(input.ubicacion);
  if (ubicacion.length > LIMITS.ubicacion.max) errors.ubicacion = `Máximo ${LIMITS.ubicacion.max} caracteres.`;

  const presupuesto = clean(input.presupuesto) || 'por-definir';
  if (!BUDGET_OPTIONS.some((b) => b.value === presupuesto)) errors.presupuesto = 'Elige una opción de la lista.';

  const descripcion = clean(input.descripcion, true);
  if (descripcion.length < LIMITS.descripcion.min) errors.descripcion = `Cuéntanos un poco más (mínimo ${LIMITS.descripcion.min} caracteres).`;
  else if (descripcion.length > LIMITS.descripcion.max) errors.descripcion = `Máximo ${LIMITS.descripcion.max} caracteres.`;

  const origen = clean(input.unidadOrigen);
  const unidadOrigen = isUnitSlug(origen) ? origen : null;

  if (input.aceptaPrivacidad !== true) errors.aceptaPrivacidad = 'Necesitamos tu autorización para responderte.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      nombre,
      email,
      telefono,
      empresa,
      unidades: unidades as UnitSlug[],
      servicios,
      fechaTentativa: fecha || null,
      ubicacion,
      presupuesto: presupuesto as BudgetValue,
      descripcion,
      unidadOrigen,
    },
  };
}
