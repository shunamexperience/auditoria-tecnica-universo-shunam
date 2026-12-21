// POST /api/cotizaciones — guarda una solicitud del centro de cotizaciones.
//
// Operación privilegiada (CUSTOM_OPERATIONS.md): la colección "Cotizaciones" solo la puede
// leer y escribir el administrador. Este endpoint es angosto a propósito:
//   - acepta solo JSON pequeño con los campos del formulario;
//   - valida TODO en el servidor (schema.ts) y revalida los servicios contra el CMS;
//   - fija colección y campos en el código (el navegador no elige nada de eso);
//   - eleva UNA llamada documentada: items.insert (Insert Data Item).
// Docs: https://dev.wix.com/docs/go-headless/authentication/admin/elevate-api-call-permissions-with-the-astro-integration
//       https://dev.wix.com/docs/api-reference/business-solutions/cms/data-items/insert-data-item
//       https://dev.wix.com/docs/api-reference/business-solutions/cms/data-items/get-data-item
// No se registran datos personales en logs.
import type { APIRoute } from 'astro';
import { auth } from '@wix/essentials';
import { items } from '@wix/data';
import { validateQuote } from '../../lib/quote/schema';
import { generateFolio } from '../../lib/quote/folio';
import { fetchActiveServices, resolveServices, QUOTES_COLLECTION } from '../../lib/quote/services';
import { getUnit } from '../../data/units';
import { quoteUnitLabel } from '../../lib/admin/server';

export const prerender = false;

const MAX_BODY_BYTES = 16 * 1024;
const MAX_FOLIO_ATTEMPTS = 4;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const elevatedInsert = auth.elevate(items.insert);
const elevatedGet = auth.elevate(items.get);

/** ¿Ya existe un elemento con este _id? (para distinguir colisión de folio de otros errores) */
async function folioExists(folio: string): Promise<boolean> {
  try {
    const found = await elevatedGet(QUOTES_COLLECTION, folio, { consistentRead: true });
    return !!found;
  } catch {
    return false;
  }
}

export const POST: APIRoute = async ({ request }) => {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) {
    return json(415, { error: 'Formato no admitido.' });
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return json(413, { error: 'La solicitud es demasiado grande.' });
  }
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return json(400, { error: 'No pudimos leer la solicitud.' });
  }

  const result = validateQuote(payload);
  if (!result.ok) {
    // Spam: respuesta indistinguible de un error genérico, sin guardar nada.
    if (result.spam) return json(400, { error: 'No pudimos procesar la solicitud. Inténtalo de nuevo.' });
    return json(422, { error: 'Revisa los campos marcados.', fields: result.errors });
  }
  const quote = result.value;

  // Los servicios se validan contra el catálogo vigente del CMS, no contra lo que diga el navegador.
  let serviceLabels: string[] = [];
  if (quote.servicios.length > 0) {
    let catalog;
    try {
      catalog = await fetchActiveServices();
    } catch {
      return json(503, { error: 'No pudimos verificar los servicios. Inténtalo en unos minutos.' });
    }
    const resolved = resolveServices(quote.servicios, catalog, quote.unidades, (s) => getUnit(s)?.name ?? s);
    if (!resolved.ok) {
      return json(422, { error: 'Revisa los campos marcados.', fields: { servicios: 'Uno de los servicios ya no está disponible. Actualiza la página.' } });
    }
    serviceLabels = resolved.labels;
  }

  const record = {
    estado: 'nueva',
    nombre: quote.nombre,
    email: quote.email,
    telefono: quote.telefono,
    empresa: quote.empresa,
    unidades: quote.unidades,
    servicios: serviceLabels,
    ...(quote.fechaTentativa ? { fechaTentativa: new Date(`${quote.fechaTentativa}T12:00:00Z`) } : {}),
    ubicacion: quote.ubicacion,
    presupuesto: quote.presupuesto,
    descripcion: quote.descripcion,
    unidadOrigen: quote.unidadOrigen ?? '',
    aceptaPrivacidad: true,
    // Para el asunto del aviso por correo: "Nueva cotización – [unidad] – [nombre]".
    unidadNombre: quoteUnitLabel(quote.unidades, quote.unidadOrigen),
  };

  for (let attempt = 1; attempt <= MAX_FOLIO_ATTEMPTS; attempt++) {
    const folio = generateFolio();
    try {
      await elevatedInsert(QUOTES_COLLECTION, { _id: folio, folio, ...record });
      return json(201, { folio });
    } catch (error) {
      // Insert falla si el _id ya existe: si es una colisión de folio, se reintenta con otro.
      if (attempt < MAX_FOLIO_ATTEMPTS && (await folioExists(folio))) continue;
      console.error('[cotizaciones] insert failed', { attempt, message: error instanceof Error ? error.message : 'unknown' });
      return json(502, { error: 'No pudimos guardar tu solicitud. Inténtalo en unos minutos.' });
    }
  }
  return json(502, { error: 'No pudimos guardar tu solicitud. Inténtalo en unos minutos.' });
};

export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
