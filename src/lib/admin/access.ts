// Reglas puras del acceso de administrador (sin llamadas a Wix): se prueban en tests/admin.test.ts.
//
// Quién es administrador NO vive en el código ni en el navegador: es una lista de correos guardada
// en el Administrador de secretos de Wix (secreto SHUNAM_ADMIN_EMAILS). El servidor la lee en cada
// petición y la compara con el miembro que inició sesión.

export const ADMIN_SECRET_NAME = 'SHUNAM_ADMIN_EMAILS';

export interface MemberIdentity {
  loginEmail?: string | null;
  loginEmailVerified?: boolean | null;
  status?: string | null;
}

/** "a@x.com, B@y.com" → ["a@x.com", "b@y.com"]. Ignora entradas que no parecen correo. */
export function parseAdminEmails(value: unknown): string[] {
  if (typeof value !== 'string') return [];
  return value
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

/**
 * ¿Este miembro es el dueño? Exige: correo de acceso verificado, cuenta aprobada y que el correo
 * esté en la lista. Cualquier dato faltante = no es administrador (falla cerrado).
 */
export function isAdminMember(member: MemberIdentity | null | undefined, admins: string[]): boolean {
  if (!member || !admins.length) return false;
  const email = typeof member.loginEmail === 'string' ? member.loginEmail.trim().toLowerCase() : '';
  if (!email) return false;
  if (member.loginEmailVerified !== true) return false;
  if (member.status !== 'APPROVED') return false;
  return admins.includes(email);
}

/** Las peticiones que modifican datos solo se aceptan desde el propio sitio. */
export function isSameOrigin(origin: string | null, requestUrl: string): boolean {
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(requestUrl).host;
  } catch {
    return false;
  }
}
