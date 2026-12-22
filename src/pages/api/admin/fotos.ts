// /api/admin/fotos — galerías y portadas del modo edición. Solo el dueño.
// GET ?unidad=<slug> → álbumes de la galería de esa unidad con sus fotos.
// GET ?seccion=banner → promociones del banner de Inicio (también las ocultas).
// POST { tipo, … } → una operación (lib/admin/images.ts); se aplica al momento.
import type { APIRoute } from 'astro';
import { UNITS } from '../../../data/units';
import { isSameOrigin } from '../../../lib/admin/access';
import { validateFotoOp } from '../../../lib/admin/images';
import { AdminError, getAdminSession } from '../../../lib/admin/server';
import { applyFotoOp, readGallery, readPromos } from '../../../lib/admin/photos-server';
import { json, readJson } from './_http';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Solo el administrador puede ver esto.' });
  if (url.searchParams.get('seccion') === 'banner') {
    try {
      return json(200, { promos: await readPromos() });
    } catch (error) {
      console.error('[admin] banner GET failed', error instanceof Error ? error.message : 'unknown');
      return json(502, { error: 'No pudimos cargar el banner. Intenta de nuevo.' });
    }
  }
  const unidad = url.searchParams.get('unidad') ?? '';
  if (!UNITS.some((u) => u.slug === unidad)) return json(400, { error: 'Unidad no válida.' });
  try {
    return json(200, await readGallery(unidad));
  } catch (error) {
    console.error('[admin] fotos GET failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos cargar la galería. Intenta de nuevo.' });
  }
};

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request.headers.get('origin'), request.url)) return json(403, { error: 'Origen no permitido.' });
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Tu sesión de administrador terminó. Vuelve a entrar.' });
  const payload = await readJson(request);
  if (payload === null) return json(400, { error: 'No pudimos leer el cambio.' });
  const result = validateFotoOp(payload);
  if (!result.ok) return json(422, { error: result.error });
  try {
    await applyFotoOp(result.op);
    return json(200, { ok: true });
  } catch (error) {
    if (error instanceof AdminError) return json(409, { error: error.message });
    console.error('[admin] fotos POST failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos guardar el cambio de la foto. Recarga para ver cómo quedó y vuelve a intentar.' });
  }
};
export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
