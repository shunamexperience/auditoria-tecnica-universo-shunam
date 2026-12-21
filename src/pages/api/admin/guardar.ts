// POST /api/admin/guardar — guarda los cambios del modo edición. Solo el dueño, solo desde el sitio.
// Orden: 1) mismo origen, 2) sesión de administrador, 3) validación completa, 4) escritura.
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../lib/admin/access';
import { validateOps } from '../../../lib/admin/edit';
import { AdminError, applyOps, getAdminSession } from '../../../lib/admin/server';
import { json, readJson } from './_http';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request.headers.get('origin'), request.url)) return json(403, { error: 'Origen no permitido.' });
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Tu sesión de administrador terminó. Vuelve a entrar.' });
  const payload = await readJson(request);
  if (payload === null) return json(400, { error: 'No pudimos leer los cambios.' });
  const result = validateOps(payload);
  if (!result.ok) return json(422, { error: result.error });
  try {
    await applyOps(result.ops);
    return json(200, { ok: true });
  } catch (error) {
    if (error instanceof AdminError) return json(409, { error: error.message });
    console.error('[admin] guardar failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos terminar de guardar. Es posible que una parte sí se haya guardado: recarga la página para ver cómo quedó y vuelve a intentar.' });
  }
};
export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
