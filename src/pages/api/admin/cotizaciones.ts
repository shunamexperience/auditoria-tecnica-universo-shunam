// GET  /api/admin/cotizaciones — cotizaciones recibidas (más recientes primero). Solo el dueño.
// POST /api/admin/cotizaciones — { folio, estado: "nueva" | "atendida" }. Solo el dueño, mismo origen.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../lib/admin/access';
import { isFolio, isQuoteStatus } from '../../../lib/admin/edit';
import { getAdminSession, listQuotes, setQuoteStatus } from '../../../lib/admin/server';
import { json, readJson } from './_http';

export const prerender = false;

export const GET: APIRoute = async () => {
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Solo el administrador puede ver esto.' });
  try {
    return json(200, { cotizaciones: await listQuotes() });
  } catch (error) {
    console.error('[admin] cotizaciones list failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos leer las cotizaciones.' });
  }
};

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request.headers.get('origin'), request.url)) return json(403, { error: 'Origen no permitido.' });
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Tu sesión de administrador terminó. Vuelve a entrar.' });
  const body = (await readJson(request)) as { folio?: unknown; estado?: unknown } | null;
  if (!body || !isFolio(body.folio) || !isQuoteStatus(body.estado)) return json(422, { error: 'Cambio no válido.' });
  try {
    await setQuoteStatus(body.folio, body.estado);
    return json(200, { ok: true });
  } catch (error) {
    console.error('[admin] cotizaciones status failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos cambiar el estado.' });
  }
};
export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
