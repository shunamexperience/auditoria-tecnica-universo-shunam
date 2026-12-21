// GET /api/admin/datos — contenido editable para el panel. Solo el dueño.
import type { APIRoute } from 'astro';
import { getAdminSession, readAdminData } from '../../../lib/admin/server';
import { json } from './_http';

export const prerender = false;

export const GET: APIRoute = async () => {
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Solo el administrador puede ver esto.' });
  try {
    return json(200, await readAdminData());
  } catch (error) {
    console.error('[admin] datos failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos leer el contenido. Inténtalo de nuevo.' });
  }
};
export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
