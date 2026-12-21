// Galería: colecciones de Wix Portfolio. Montada por pages/galeria.astro.
import { useCollections } from "../../hooks/portfolio/useCollections";
import { imgAttrs } from "../../wix/media";
import type { CollectionSummary } from "../../wix/portfolio/types";

export const collectionHref = (slug: string) => `/galeria/${slug}`;

function CollectionTile({ collection }: { collection: CollectionSummary }) {
  return (
    <a href={collectionHref(collection.slug)} className="group block min-w-0 no-underline">
      <div className="relative aspect-[3/2] overflow-hidden rounded-lg bg-secondary">
        {collection.imageUrl ? (
          <img
            {...imgAttrs(collection.imageUrl, "(min-width: 1024px) 50vw, 100vw", 2 / 3)}
            alt={collection.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-end p-5 text-sm text-muted-foreground">Sin portada</div>
        )}
      </div>
      <h2 className="mt-4 break-words text-4xl font-extrabold text-foreground group-hover:text-primary">
        {collection.title}
      </h2>
      {collection.description && <p className="mt-1 max-w-xl text-muted-foreground">{collection.description}</p>}
    </a>
  );
}

export default function Gallery(props: { initialCollections?: CollectionSummary[] }) {
  const { collections, error } = useCollections(props);

  if (error) {
    return (
      <p role="alert" className="text-destructive">
        No pudimos cargar la galería. Recarga la página en unos momentos.
      </p>
    );
  }
  if (collections === null) {
    return (
      <div className="grid gap-x-8 gap-y-14 lg:grid-cols-2" aria-busy="true" aria-label="Cargando galería">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[3/2] animate-pulse rounded-lg bg-secondary" />
            <div className="mt-4 h-8 w-1/2 animate-pulse rounded bg-secondary" />
          </div>
        ))}
      </div>
    );
  }
  if (collections.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-6 py-14 sm:px-10">
        <p className="font-display text-3xl font-bold">La galería se está preparando</p>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Aquí aparecerán las colecciones de trabajos de cada unidad en cuanto se publiquen.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-x-8 gap-y-14 lg:grid-cols-2">
      {collections.map((c) => (
        <CollectionTile key={c.id} collection={c} />
      ))}
    </div>
  );
}
