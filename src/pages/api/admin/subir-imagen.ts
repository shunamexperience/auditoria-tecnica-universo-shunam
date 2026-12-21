// POST /api/admin/subir-imagen — sube UNA imagen al Media Manager de Wix y devuelve su referencia.
// Solo el dueño, solo desde el sitio. El cuerpo es el archivo (image/jpeg, image/png o image/webp).
import type { APIRoute } from 'astro';
import { isSameOrigin } from '../../../lib/admin/access';
import { MAX_UPLOAD_BYTES, isUploadMime } from '../../../lib/admin/images';
import { getAdminSession } from '../../../lib/admin/server';
import { uploadImage } from '../../../lib/admin/photos-server';
import { json } from './_http';

export const prerender = false;

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request.headers.get('origin'), request.url)) return json(403, { error: 'Origen no permitido.' });
  const session = await getAdminSession();
  if (!session.admin) return json(session.loggedIn ? 403 : 401, { error: 'Tu sesión de administrador terminó. Vuelve a entrar.' });
  const mime = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (!isUploadMime(mime)) return json(415, { error: 'Solo se aceptan fotos JPG, PNG o WebP.' });
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_UPLOAD_BYTES) return json(413, { error: 'La foto es demasiado grande (máximo 8 MB).' });
  const body = await request.arrayBuffer();
  if (!body.byteLength) return json(400, { error: 'No recibimos la foto.' });
  if (body.byteLength > MAX_UPLOAD_BYTES) return json(413, { error: 'La foto es demasiado grande (máximo 8 MB).' });
  let rawName = request.headers.get('x-file-name') ?? 'foto';
  try {
    rawName = decodeURIComponent(rawName);
  } catch {
    rawName = 'foto';
  }
  const base = rawName.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]/g, '').trim().slice(0, 60) || 'foto';
  try {
    const result = await uploadImage(body, mime, `${base}.${EXT[mime]}`);
    return json(200, result);
  } catch (error) {
    console.error('[admin] subir-imagen failed', error instanceof Error ? error.message : 'unknown');
    return json(502, { error: 'No pudimos subir la foto. Intenta de nuevo.' });
  }
};
export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
