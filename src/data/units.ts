// Fuente única de las unidades de negocio de Universo Shunam.
//
// Solo contiene información confirmada. Los campos en null o vacíos se muestran como
// "información en preparación" en la interfaz, nunca con texto inventado. Cuando el equipo
// entregue la descripción y los servicios de cada unidad, se completan aquí.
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
  /** Imagen de portada (URL de Wix Media). Viene del CMS (colección Unidades); null en el respaldo. */
  image?: string | null;
}

export const UNITS: readonly Unit[] = [
  {
    slug: 'foto-video',
    name: 'Foto y Video',
    fullName: 'Shunam Fotografía y Video',
    summary: 'Fotografía y video profesional',
    description: null,
    services: [],
    galleryCollectionSlug: 'foto-y-video',
  },
  {
    slug: 'print',
    name: 'Print',
    fullName: 'Shunam Print',
    summary: 'Servicios de impresión',
    description: null,
    services: [],
    galleryCollectionSlug: 'print',
  },
  {
    slug: 'ajaw',
    name: 'Ajaw',
    fullName: 'Ajaw',
    summary: null,
    description: null,
    services: [],
    galleryCollectionSlug: 'ajaw',
  },
  {
    slug: 'leemba',
    name: 'Leemba',
    fullName: 'Leemba',
    summary: null,
    description: null,
    services: [],
    galleryCollectionSlug: 'leemba',
  },
  {
    slug: 'experience',
    name: 'Experience',
    fullName: 'Shunam Experience',
    summary: null,
    description: null,
    services: [],
    galleryCollectionSlug: 'experience',
  },
  {
    slug: 'montarte',
    name: 'Montarte',
    fullName: 'Montarte',
    summary: null,
    description: null,
    services: [],
    galleryCollectionSlug: 'montarte',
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
