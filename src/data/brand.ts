// Archivos de marca que vienen con el sitio (public/marca). El dueño puede reemplazarlos desde el
// modo edición (pestaña Fotos → Logos); estos se usan mientras no suba uno propio.
import { UNITS } from './units';

/** Emblema de Shunam (marca madre): encabezado, pie e icono. */
export const GROUP_LOGO_DEFAULT = '/marca/logo-shunam-emblema.jpg';

/** Logo original de cada unidad (las que no tienen uno muestran solo su nombre). */
export const UNIT_LOGOS: Record<string, string> = Object.fromEntries(UNITS.filter((u) => u.logo).map((u) => [u.slug, u.logo as string]));
