// GET /api/admin/sesion — ¿quien visita es el dueño? Solo responde sí/no; nunca datos personales.
import type { APIRoute } from 'astro';
import { getAdminSession } from '../../../lib/admin/server';
import { json } from './_http';

export const prerender = false;

export const GET: APIRoute = async () => json(200, await getAdminSession());
export const ALL: APIRoute = () => json(405, { error: 'Método no permitido.' });
