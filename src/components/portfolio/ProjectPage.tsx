// Detalle de proyecto + galería de medios. Montada por pages/proyectos/[slug].astro.
import { useProjectDetail } from "../../hooks/portfolio/useProjectDetail";
import { GalleryLink, GalleryMedia } from "./GalleryMedia";
import { imgAttrs } from "../../wix/media";
import type { GalleryItem, ProjectDetail } from "../../wix/portfolio/types";

export default function ProjectPage(props: { slug: string; initialProject?: ProjectDetail; initialItems?: GalleryItem[] }) {
  const { project, notFound, items, error } = useProjectDetail(props.slug, props);

  if (notFound) {
    return (
      <section className="px-5 py-24 sm:px-8 lg:px-12">
        <h1 className="text-6xl font-extrabold">Este proyecto ya no está disponible</h1>
        <a href="/galeria" className="btn-ghost mt-8">Volver a la galería</a>
      </section>
    );
  }
  if (!project) {
    return (
      <section className="px-5 py-24 sm:px-8 lg:px-12" aria-busy="true">
        <div className="h-16 w-2/3 animate-pulse rounded bg-secondary" />
      </section>
    );
  }

  return (
    <>
      <section className="grid gap-10 border-b border-border px-5 pb-14 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.3fr_1fr] lg:px-12">
        <div className="min-w-0">
          <a href="/galeria" className="text-[0.9375rem] font-medium text-primary no-underline">Galería</a>
          <h1 className="mt-3 break-words text-6xl font-extrabold sm:text-7xl">{project.title}</h1>
          {project.description && <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{project.description}</p>}
        </div>
        {project.details.length > 0 && (
          <dl className="self-end divide-y divide-border border-y border-border">
            {project.details.map((row, i) => (
              <div key={i} className="grid grid-cols-[8rem_1fr] gap-4 py-3">
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="min-w-0 break-words">
                  {row.url ? (
                    <a
                      href={row.url}
                      target={row.target ?? undefined}
                      rel={row.target === "_blank" ? "noopener noreferrer" : undefined}
                      className="text-primary"
                    >
                      {row.text}
                    </a>
                  ) : (
                    row.text
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="px-5 py-16 sm:px-8 lg:px-12" aria-label="Galería del proyecto">
        {error ? (
          <p role="alert" className="text-destructive">No pudimos cargar la galería. Recarga la página en unos momentos.</p>
        ) : items === null ? (
          <div className="aspect-video animate-pulse rounded-lg bg-secondary" aria-busy="true" />
        ) : items.length === 0 ? (
          project.imageUrl ? (
            <img
              {...imgAttrs(project.imageUrl, "100vw", 0.5625)}
              alt={project.title}
              className="max-h-[70vh] w-full rounded-lg object-contain"
            />
          ) : (
            <p className="text-muted-foreground">Este proyecto aún no tiene imágenes publicadas.</p>
          )
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {items.map((item) => (
              <figure key={item.id} className="min-w-0">
                <GalleryLink item={item}>
                  <GalleryMedia item={item} className="max-h-[70vh] w-full rounded-lg bg-secondary object-contain md:max-h-none md:object-cover" />
                </GalleryLink>
                {item.title && <figcaption className="mt-2 text-muted-foreground">{item.title}</figcaption>}
              </figure>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
