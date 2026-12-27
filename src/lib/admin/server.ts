// Operaciones de la zona de administración (solo servidor). Cada función de escritura se llama
// SOLO después de getAdminSession() → admin === true, desde src/pages/api/admin/*.
//
// Identidad: el miembro que inició sesión con el login de Wix (cookie de sesión que escribe la
// integración de Astro). La lista de administradores vive en el Administrador de secretos de Wix.
// Escrituras: elevadas con auth.elevate (la identidad de la app), limitadas a las colecciones y
// campos que fija este archivo.
// Docs: https://dev.wix.com/docs/go-headless/authentication/admin/elevate-api-call-permissions-with-the-astro-integration
//       https://dev.wix.com/docs/api-reference/crm/members-contacts/members/member-management/members/get-my-member
//       https://dev.wix.com/docs/api-reference/business-management/secrets/get-secret-value
//       https://dev.wix.com/docs/api-reference/business-solutions/cms/data-items/query-data-items
//       https://dev.wix.com/docs/api-reference/business-solutions/cms/data-items/update-data-item
import { auth } from '@wix/essentials';
import { items } from '@wix/data';
import { members } from '@wix/members';
import { secrets } from '@wix/secrets';
import { ADMIN_SECRET_NAME, isAdminMember, parseAdminEmails } from './access';
import { elevatedPatch, setFields } from './patch';
import type { AdminOp, QuoteStatus, ServiciosOp } from './edit';
import { GROUP_LOGO_DEFAULT, GROUP_LOGO_KEY, SETTINGS_COLLECTION } from '../content/settings';
import { TEXTS_COLLECTION } from '../content/texts';
import { UNITS_COLLECTION } from '../content/units';
import { SERVICES_COLLECTION, QUOTES_COLLECTION } from '../quote/services';
import { UNITS, type UnitSlug } from '../../data/units';
import type { AdminData, ReceivedQuote } from './types';
import { imgSrc, logoSrc } from '../../wix/media';
import { DESIGN_KEY, parseDesign } from '../design/design';

export type { AdminData, ReceivedQuote };


type Row = Record<string, any> & { _id: string };

const elevatedQuery = auth.elevate(items.query as (c: string, q: object, o?: object) => Promise<{ items: Row[] }>);
const elevatedGet = auth.elevate(items.get);
const elevatedInsert = auth.elevate(items.insert);
const elevatedSecret = auth.elevate(secrets.getSecretValue);

export interface AdminSession {
  loggedIn: boolean;
  admin: boolean;
}

/** Lista de correos administradores (secreto de Wix). Vacía si el secreto no existe. */
async function adminEmails(): Promise<string[]> {
  try {
    const res = await elevatedSecret(ADMIN_SECRET_NAME);
    return parseAdminEmails((res as { value?: string })?.value);
  } catch {
    return [];
  }
}

/** ¿Quién hace esta petición? Nunca lanza: ante cualquier error, no es administrador. */
export async function getAdminSession(): Promise<AdminSession> {
  let member: Record<string, any> | null = null;
  try {
    const res = await members.getCurrentMember({ fieldsets: ['FULL'] as any });
    member = (res?.member as Record<string, any>) ?? null;
  } catch {
    member = null;
  }
  if (!member || !(member._id ?? member.id)) return { loggedIn: false, admin: false };
  const admins = await adminEmails();
  return { loggedIn: true, admin: isAdminMember(member, admins) };
}

async function queryAll(collection: string, filter: object = {}, sort: object[] = []): Promise<Row[]> {
  const res = await elevatedQuery(collection, { filter, sort, cursorPaging: { limit: 100 } }, { consistentRead: true });
  return res.items ?? [];
}

/**
 * Cambia SOLO los campos indicados (Patch Data Item con SET_FIELD): el resto del elemento, sus
 * fechas incluidas, queda intacto.
 * Docs: https://dev.wix.com/docs/api-reference/business-solutions/cms/data-items/patch-data-item
 */
async function patchRow(collection: string, id: string, fields: Record<string, unknown>): Promise<void> {
  if (Object.keys(fields).length) await elevatedPatch(collection, id, setFields(fields));
}

export class AdminError extends Error {}

// ---------------------------------------------------------------- lectura para el panel


const s = (v: unknown) => (typeof v === 'string' ? v : '');

/** Logo de la unidad para el panel: el subido por el dueño o el original del sitio. */
function unitLogo(r: Record<string, unknown>): { logo: string; logoPropio: boolean } {
  const propio = s(r.logo);
  const original = UNITS.find((u) => u.slug === s(r.slug))?.logo ?? '';
  return { logo: logoSrc(propio || original, 480, 240), logoPropio: Boolean(propio) };
}

export async function readAdminData(): Promise<AdminData> {
  const [textos, unidades, servicios, ajustes] = await Promise.all([
    queryAll(TEXTS_COLLECTION, {}, [{ fieldName: 'orden', order: 'ASC' }]),
    queryAll(UNITS_COLLECTION),
    queryAll(SERVICES_COLLECTION, { activo: true }, [{ fieldName: 'orden', order: 'ASC' }]),
    queryAll(SETTINGS_COLLECTION),
  ]);
  const order = new Map(UNITS.map((u, i) => [u.slug as string, i]));
  return {
    textos: textos
      .filter((r) => s(r.clave).startsWith('inicio-') || s(r.clave).startsWith('nosotros-') || s(r.clave).startsWith('onda-'))
      .map((r) => ({ id: r._id, clave: s(r.clave), titulo: s(r.titulo), cuerpo: s(r.cuerpo), imagen: imgSrc(s(r.imagen), 480, 360) })),
    unidades: unidades
      .filter((r) => order.has(s(r.slug)))
      .sort((a, b) => order.get(s(a.slug))! - order.get(s(b.slug))!)
      .map((r) => ({ id: r._id, slug: s(r.slug), nombre: s(r.nombre), titulo: s(r.titulo), resumen: s(r.resumen), descripcion: s(r.descripcion), imagen: imgSrc(s(r.imagen), 480, 360), ...unitLogo(r) })),
    servicios: servicios.map((r) => ({
      id: r._id,
      unidad: s(r.unidad),
      nombre: s(r.nombre),
      descripcion: s(r.descripcion),
      precio: s(r.precio),
      orden: typeof r.orden === 'number' ? r.orden : 0,
    })),
    ajustes: Object.fromEntries(ajustes.filter((r) => s(r.clave) !== GROUP_LOGO_KEY && s(r.clave) !== DESIGN_KEY).map((r) => [s(r.clave), s(r.valor)])),
    logoGrupo: (() => {
      const propio = s(ajustes.find((r) => s(r.clave) === GROUP_LOGO_KEY)?.valor);
      return { url: logoSrc(propio || GROUP_LOGO_DEFAULT, 320, 320), propio: Boolean(propio) };
    })(),
    diseno: parseDesign(ajustes.find((r) => s(r.clave) === DESIGN_KEY)?.valor),
  };
}

// ---------------------------------------------------------------- escritura

async function applyServicios(op: ServiciosOp): Promise<void> {
  const existing = await queryAll(SERVICES_COLLECTION, { unidad: op.unidad });
  const byId = new Map(existing.map((r) => [r._id, r]));
  const kept = new Set<string>();
  for (const [i, it] of op.items.entries()) {
    const fields = { nombre: it.nombre, descripcion: it.descripcion, precio: it.precio, orden: i + 1, activo: true };
    if (it.id) {
      const row = byId.get(it.id);
      if (!row) throw new AdminError('Uno de los servicios ya no existe. Recarga la página e inténtalo de nuevo.');
      kept.add(it.id);
      await patchRow(SERVICES_COLLECTION, it.id, fields);
    } else {
      await elevatedInsert(SERVICES_COLLECTION, { ...fields, unidad: op.unidad });
    }
  }
  // Quitar = ocultar (activo: false). No se borra nada: se puede recuperar desde el panel de Wix.
  for (const row of existing) {
    if (row.activo === true && !kept.has(row._id)) {
      await patchRow(SERVICES_COLLECTION, row._id, { activo: false });
    }
  }
}

async function applyAjustes(valores: Record<string, string>): Promise<void> {
  const rows = await queryAll(SETTINGS_COLLECTION);
  for (const [clave, valor] of Object.entries(valores)) {
    const row = rows.find((r) => r.clave === clave);
    if (row) {
      if (s(row.valor) !== valor) await patchRow(SETTINGS_COLLECTION, row._id, { valor });
    } else {
      await elevatedInsert(SETTINGS_COLLECTION, { clave, valor });
    }
  }
}

/** Aplica los cambios ya validados (lib/admin/edit.ts), en orden. */
export async function applyOps(ops: AdminOp[]): Promise<void> {
  for (const op of ops) {
    switch (op.tipo) {
      case 'texto': {
        const row = (await elevatedGet(TEXTS_COLLECTION, op.id, { consistentRead: true })) as Row | null;
        const clave = s(row?.clave);
        if (!row || !(clave.startsWith('inicio-') || clave.startsWith('nosotros-'))) {
          throw new AdminError('Ese texto no se puede editar desde aquí.');
        }
        await patchRow(TEXTS_COLLECTION, op.id, { titulo: op.titulo, cuerpo: op.cuerpo });
        break;
      }
      case 'unidad': {
        const row = (await elevatedGet(UNITS_COLLECTION, op.id, { consistentRead: true })) as Row | null;
        if (!row || !UNITS.some((u) => u.slug === row.slug)) throw new AdminError('Esa unidad no se puede editar desde aquí.');
        await patchRow(UNITS_COLLECTION, op.id, {
          nombre: op.nombre,
          titulo: op.titulo,
          resumen: op.resumen,
          descripcion: op.descripcion,
        });
        break;
      }
      case 'servicios':
        await applyServicios(op);
        break;
      case 'ajustes':
        await applyAjustes(op.valores as Record<string, string>);
        break;
      case 'diseno':
        await applyAjustes({ [DESIGN_KEY]: JSON.stringify(op.diseno) });
        break;
    }
  }
}

// ---------------------------------------------------------------- cotizaciones recibidas


function unitNames(slugs: unknown): string {
  if (!Array.isArray(slugs)) return '';
  return slugs
    .map((x) => UNITS.find((u) => u.slug === x)?.fullName ?? (typeof x === 'string' ? x : ''))
    .filter(Boolean)
    .join(', ');
}

function isoDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'string') return v;
  if (v && typeof v === 'object' && '$date' in (v as object)) return String((v as { $date: string }).$date);
  return '';
}

export async function listQuotes(): Promise<ReceivedQuote[]> {
  const rows = await queryAll(QUOTES_COLLECTION, {}, [{ fieldName: '_createdDate', order: 'DESC' }]);
  return rows.map((r) => ({
    folio: r._id,
    estado: s(r.estado) || 'nueva',
    nombre: s(r.nombre),
    email: s(r.email),
    telefono: s(r.telefono),
    fechaEvento: isoDate(r.fechaTentativa).slice(0, 10),
    unidades: unitNames(r.unidades),
    servicios: Array.isArray(r.servicios) ? r.servicios.filter((x: unknown) => typeof x === 'string') : [],
    detalles: [s(r.descripcion), s(r.ubicacion) && `Lugar: ${s(r.ubicacion)}`, s(r.presupuesto) && `Presupuesto: ${s(r.presupuesto)}`, s(r.empresa) && `Empresa: ${s(r.empresa)}`]
      .filter(Boolean)
      .join('\n'),
    enviada: isoDate(r._createdDate),
  }));
}

export async function setQuoteStatus(folio: string, estado: QuoteStatus): Promise<void> {
  await patchRow(QUOTES_COLLECTION, folio, { estado });
}

/** Nombre legible de las unidades de una cotización, para el asunto del correo. */
export function quoteUnitLabel(slugs: UnitSlug[], origen?: string | null): string {
  const names = unitNames(slugs.length ? slugs : origen ? [origen] : []);
  return names || 'Universo Shunam';
}
