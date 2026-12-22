// Tile de proyecto compartido por la galería, las colecciones y las páginas de unidad.
import { imgAttrs } from "../../wix/media";
import type { ProjectSummary } from "../../wix/portfolio/types";

export const projectHref = (slug: string) => `/proyectos/${slug}`;

export function ProjectTile({ project, floating = false }: { project: ProjectSummary; floating?: boolean }) {
  // floating: tarjeta flotante de la portada (estilo Marea), con textos claros y sin borde.
  return (
    <a href={projectHref(project.slug)} className={floating ? "tide-card group block min-w-0 p-3 no-underline" : "group block min-w-0 no-underline"}>
      <div className={`relative aspect-[4/5] overflow-hidden bg-secondary ${floating ? "rounded-[20px]" : "rounded-lg"}`}>
        {project.imageUrl ? (
          <img
            {...imgAttrs(project.imageUrl, "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw", 1.25)}
            alt={project.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-end p-5 text-sm text-muted-foreground">Sin portada</div>
        )}
      </div>
      <div className={floating ? "px-3 pb-4" : undefined}>
        <h3 className={`mt-4 break-words text-2xl font-bold text-foreground ${floating ? "" : "group-hover:text-primary"}`}>
          {project.title}
        </h3>
        {project.description && <p className="mt-1 line-clamp-2 text-muted-foreground">{project.description}</p>}
      </div>
    </a>
  );
}

export function TileSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="aspect-[4/5] animate-pulse rounded-lg bg-secondary" />
          <div className="mt-4 h-5 w-2/3 animate-pulse rounded bg-secondary" />
        </div>
      ))}
    </div>
  );
}

/** Grid estático (sin hidratación) para renderizar en servidor desde Astro. */
export default function ProjectGrid({ projects }: { projects: ProjectSummary[] }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <ProjectTile key={p.id} project={p} />
      ))}
    </div>
  );
}
