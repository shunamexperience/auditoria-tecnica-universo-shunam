// Datos de la portada (una sola carga para la página real y su vista previa).
// Textos editables: CMS → Textos, claves "inicio-hero", "inicio-grupo" e "inicio-filosofia".
import { fetchUnits } from './units';
import { fetchTexts } from './texts';
import { fetchPromos } from './promos';
import { fetchSettings } from './settings';
import { fetchCollections, fetchProjects } from '../../wix/portfolio/portfolio';
import { imgSrc } from '../../wix/media';
import type { BannerSlide } from '../../components/home/PromoBanner';
import type { ProjectSummary } from '../../wix/portfolio/types';
import type { UnitSlug } from '../../data/units';

export async function loadHome() {
  const [units, texts, promos, settings, waveTexts] = await Promise.all([
    fetchUnits(),
    fetchTexts('inicio-'),
    fetchPromos(),
    fetchSettings(),
    fetchTexts('onda-'),
  ]);
  // Foto de cada onda del fondo (CMS → Textos → onda-<unidad>, campo Imagen). Sin foto: solo color.
  const wavePhotos = Object.fromEntries(waveTexts.map((t) => [t.clave.replace(/^onda-/, ''), t.imagen || null]));
  // Banner principal (CMS → Promociones): foto horizontal en pantallas grandes y vertical en teléfonos.
  const sized = (ref: string, widths: number[], ratio: number) => ({
    src: imgSrc(ref, widths[1], Math.round(widths[1] * ratio)),
    srcSet: widths.map((w) => `${imgSrc(ref, w, Math.round(w * ratio))} ${w}w`).join(', '),
  });
  const slides: BannerSlide[] = promos.map((p) => ({
    id: p.id,
    titulo: p.titulo,
    texto: p.texto,
    boton: p.boton,
    enlace: p.enlace,
    desktop: sized(p.imagen, [1280, 1920, 2560], 9 / 16),
    mobile: sized(p.imagen, [480, 800, 1080], 5 / 4),
  }));
  // Trabajos recientes de la galería (Wix Portfolio). Sin proyectos, la sección no se muestra.
  let featured: ProjectSummary[] = [];
  // Unidad de cada trabajo (por la colección de su galería), para el color de su resplandor.
  const projectUnit: Record<string, UnitSlug | null> = {};
  try {
    const [projects, collections] = await Promise.all([fetchProjects({ limit: 24 }), fetchCollections().catch(() => [])]);
    const unitOfCollection = new Map(
      collections.map((c) => [c.id, units.find((u) => u.galleryCollectionSlug === c.slug)?.slug ?? null] as const),
    );
    const unitOf = (p: ProjectSummary) => p.collectionIds.map((id) => unitOfCollection.get(id)).find(Boolean) ?? null;
    // Solo trabajos de las unidades actuales (p. ej., los de la antigua Montarte ya no salen).
    // Si no se pudieron leer las colecciones, se muestran los más recientes sin filtrar.
    featured = (collections.length ? projects.filter((p) => unitOf(p)) : projects).slice(0, 6);
    for (const p of featured) projectUnit[p.id] = unitOf(p);
  } catch {
    // Guarded: un error de lectura no debe truncar la portada.
  }
  const find = (clave: string) => texts.find((t) => t.clave === clave);
  return {
    units,
    slides,
    settings,
    featured,
    projectUnit,
    wavePhotos,
    hero: find('inicio-hero'),
    grupo: find('inicio-grupo'),
    filosofia: find('inicio-filosofia'),
    // Línea de tiempo del grupo: cada empresa con su año de inicio.
    timeline: [...units].sort((a, b) => a.since - b.since),
  };
}
