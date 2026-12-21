// Respuestas JSON de la zona de administración: nunca se guardan en caché.
export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'X-Robots-Tag': 'noindex',
    },
  });

export const MAX_BODY_BYTES = 64 * 1024;

/** Lee un cuerpo JSON pequeño; null si no es JSON o es demasiado grande. */
export async function readJson(request: Request): Promise<unknown | null> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null;
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
