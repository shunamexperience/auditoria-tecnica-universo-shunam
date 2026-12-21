// Página de colección: encabezado + proyectos. Montada por pages/galeria/[slug].astro.
import { useCollectionProjects } from "../../hooks/portfolio/useCollectionProjects";
import type { CollectionSummary, ProjectSummary } from "../../wix/portfolio/types";
import { ProjectTile, TileSkeletons } from "./ProjectTile";

export default function CollectionPage(props: {
  slug: string;
  initialCollection?: CollectionSummary;
  initialProjects?: ProjectSummary[];
}) {
  const { collection, notFound, projects, error } = useCollectionProjects(props.slug, props);

  if (notFound) {
    return (
      <section className="px-5 py-24 sm:px-8 lg:px-12">
        <h1 className="text-6xl font-extrabold">Esta colección no existe</h1>
        <a href="/galeria" className="btn-ghost mt-8">Volver a la galería</a>
      </section>
    );
  }

  return (
    <>
      <section className="border-b border-border px-5 pb-14 pt-16 sm:px-8 sm:pt-24 lg:px-12">
        <a href="/galeria" className="text-[0.9375rem] font-medium text-primary no-underline">Galería</a>
        {collection ? (
          <>
            <h1 className="mt-3 max-w-5xl break-words text-6xl font-extrabold sm:text-7xl lg:text-8xl">{collection.title}</h1>
            {collection.description && (
              <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{collection.description}</p>
            )}
          </>
        ) : (
          <div className="mt-4 h-16 w-2/3 animate-pulse rounded bg-secondary" aria-busy="true" />
        )}
      </section>
      <section className="px-5 py-16 sm:px-8 lg:px-12">
        {error ? (
          <p role="alert" className="text-destructive">No pudimos cargar los proyectos. Recarga la página en unos momentos.</p>
        ) : projects === null ? (
          <TileSkeletons />
        ) : projects.length === 0 ? (
          <p className="text-muted-foreground">Esta colección aún no tiene proyectos publicados.</p>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <ProjectTile key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
