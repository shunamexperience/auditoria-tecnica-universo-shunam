// Navegación corporativa fija y navegación secundaria por unidad.
import { UNITS, unitHref, type Unit } from './units';

export interface NavLink {
  label: string;
  href: string;
}

export const PRIMARY_NAV: NavLink[] = [
  { label: 'Inicio', href: '/' },
  { label: 'Nosotros', href: '/nosotros' },
  { label: 'Servicios', href: '/servicios' },
  { label: 'Galería', href: '/galeria' },
  { label: 'Contacto', href: '/contacto' },
];

export const UNIT_NAV: NavLink[] = UNITS.map((u) => ({ label: u.name, href: unitHref(u.slug) }));

export const QUOTE_HREF = '/cotizar';

export function quoteHref(unitSlug?: string): string {
  return unitSlug ? `${QUOTE_HREF}?unidad=${encodeURIComponent(unitSlug)}` : QUOTE_HREF;
}

/** Secciones de la navegación secundaria de una unidad (anclas dentro de su página). */
export function unitSubnav(unit: Unit): NavLink[] {
  return [
    { label: 'Presentación', href: '#presentacion' },
    { label: 'Servicios', href: '#servicios' },
    { label: 'Galería', href: '#galeria' },
    { label: 'Cotizar', href: quoteHref(unit.slug) },
  ];
}

/** Marca la ruta activa: exacta para "/", por prefijo para el resto. */
export function isActive(href: string, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (href === '/') return path === '/';
  return path === href || path.startsWith(`${href}/`);
}
