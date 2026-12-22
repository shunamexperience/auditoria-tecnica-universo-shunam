// Fuente única de las unidades de negocio de Universo Shunam.
//
// Respaldo con la información confirmada en el documento "Grupo Shunam" (nombres, especialidad
// y año de inicio de cada empresa). El contenido que se muestra viene del CMS (colección
// Unidades); este archivo solo se usa si el CMS no responde. El slug y el año no se editan
// desde el CMS.
//
// galleryCollectionSlug: el slug de la colección de Wix Portfolio que alimenta la galería de
// la unidad. Si la colección no existe todavía, la sección muestra un estado vacío honesto.

export const UNIT_SLUGS = ['foto-video', 'print', 'ajaw', 'leemba', 'experience', 'montarte'] as const;

export type UnitSlug = (typeof UNIT_SLUGS)[number];

export interface Unit {
  slug: UnitSlug;
  /** Nombre corto para navegación. */
  name: string;
  /** Nombre completo de la unidad. */
  fullName: string;
  /** Una línea que dice qué hace la unidad (null = pendiente de confirmar). */
  summary: string | null;
  /** Párrafo de presentación (null = pendiente de confirmar). */
  description: string | null;
  /** Servicios confirmados de la unidad (vacío = pendiente de confirmar). */
  services: string[];
  galleryCollectionSlug: string;
  /** Año en que nació la empresa (línea de tiempo del grupo). */
  since: number;
  /** Imagen de portada (URL de Wix Media). Viene del CMS (colección Unidades); null en el respaldo. */
  image?: string | null;
  /** Logo de la unidad: archivo de public/marca o, si el dueño lo cambió, la imagen del CMS. */
  logo?: string | null;
}

export const UNITS: readonly Unit[] = [
  {
    slug: 'foto-video',
    logo: '/marca/logo-shunam-foto-video.png',
    name: 'Foto y Video',
    fullName: 'Shunam Fotografía y Video',
    summary: 'Fotografía y video para bodas, XV años y eventos',
    description: null,
    services: [],
    galleryCollectionSlug: 'foto-y-video',
    since: 2021,
  },
  {
    slug: 'print',
    logo: '/marca/logo-shunam-print.png',
    name: 'Print',
    fullName: 'Shunam Print',
    summary: 'Producción, personalización y fabricación',
    description: null,
    services: [],
    galleryCollectionSlug: 'print',
    since: 2026,
  },
  {
    slug: 'ajaw',
    logo: '/marca/logo-ajaw.png',
    name: 'Ajaw',
    fullName: 'Ajaw Decórarte',
    summary: 'Decoración, ambientación y renta de mobiliario',
    description: null,
    services: [],
    galleryCollectionSlug: 'ajaw',
    since: 2024,
  },
  {
    slug: 'leemba',
    logo: '/marca/logo-leemba.png',
    name: 'Leemba',
    fullName: 'Leemba Efectos Especiales',
    summary: 'Efectos especiales para eventos',
    description: null,
    services: [],
    galleryCollectionSlug: 'leemba',
    since: 2026,
  },
  {
    slug: 'experience',
    name: 'Experience',
    fullName: 'Shunam Experience',
    summary: 'Experiencias y entretenimiento para eventos',
    description: null,
    services: [],
    galleryCollectionSlug: 'experience',
    since: 2026,
  },
  {
    slug: 'montarte',
    name: 'Montarte',
    fullName: 'Shunam Montarte',
    summary: 'Renta de mobiliario y montaje',
    description: null,
    services: [],
    galleryCollectionSlug: 'montarte',
    since: 2026,
  },
];

export function getUnit(slug: string): Unit | undefined {
  return UNITS.find((u) => u.slug === slug);
}

export function unitHref(slug: UnitSlug): string {
  return `/${slug}`;
}

export function isUnitSlug(value: string | null | undefined): value is UnitSlug {
  return !!value && (UNIT_SLUGS as readonly string[]).includes(value);
}
