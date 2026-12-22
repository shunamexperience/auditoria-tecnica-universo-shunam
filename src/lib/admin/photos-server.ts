// Fotos del modo edición (solo servidor). Cada función se llama SOLO después de
// getAdminSession() → admin === true, desde src/pages/api/admin/*.
//
// Subida: el navegador reduce la foto y la envía aquí; el servidor pide una URL de subida a Wix
// Media y le envía el archivo. Escrituras: elevadas con auth.elevate, limitadas a las seis
// colecciones de Portfolio de las unidades y a los campos de imagen de Unidades y Textos.
// Docs: https://dev.wix.com/docs/api-reference/assets/media/media-manager/files/generate-file-upload-url
//       https://dev.wix.com/docs/api-reference/assets/media/media-manager/files/upload-api
//       https://dev.wix.com/docs/api-reference/business-solutions/portfolio/project-items/introduction
//       https://dev.wix.com/docs/api-reference/business-solutions/portfolio/projects/introduction
import { auth } from '@wix/essentials';
import { items } from '@wix/data';
import { files } from '@wix/media';
import { collections, projectItems, projects } from '@wix/portfolio';
import { UNITS } from '../../data/units';
import { TEXTS_COLLECTION } from '../content/texts';
import { GROUP_LOGO_KEY, SETTINGS_COLLECTION } from '../content/settings';
import { UNITS_COLLECTION } from '../content/units';
import { PROMOS_COLLECTION } from '../content/promos';
import { imgSrc, logoSrc } from '../../wix/media';
import { elevatedPatch, imageField, setFields } from './patch';
import { MAX_PROMOS, imageRefFromFile, type FotoOp, type PromoTextos } from './images';
import { AdminError } from './server';

type Row = Record<string, any> & { _id: string };

const elevatedUploadUrl = auth.elevate(files.generateFileUploadUrl);
const elevatedQuery = auth.elevate(items.query as (c: string, q: object, o?: object) => Promise<{ items: Row[] }>);
const elevatedInsert = auth.elevate(items.insert as unknown as (c: string, item: object) => Promise<Row>);
const elevatedRemove = auth.elevate(items.remove as unknown as (c: string, id: string) => Promise<unknown>);
const elevatedQueryCollections = auth.elevate(collections.listCollections);
const elevatedGetProject = auth.elevate(projects.getProject);
const elevatedListProjects = auth.elevate(projects.listProjects);
const elevatedCreateProject = auth.elevate(projects.createProject);
const elevatedUpdateProject = auth.elevate(projects.updateProject);
const elevatedDeleteProject = auth.elevate(projects.deleteProject);
const elevatedListItems = auth.elevate(projectItems.listProjectItems);
const elevatedGetItem = auth.elevate(projectItems.getProjectItem);
const elevatedCreateItem = auth.elevate(projectItems.createProjectItem);
const elevatedUpdateItem = auth.elevate(projectItems.updateProjectItem);
const elevatedDeleteItem = auth.elevate(projectItems.deleteProjectItem);

// ---------------------------------------------------------------- subida

/** Sube una imagen al Media Manager y devuelve su referencia wix:image:// y una vista previa. */
export async function uploadImage(body: ArrayBuffer, mimeType: string, fileName: string): Promise<{ ref: string; url: string }> {
  const { uploadUrl } = await elevatedUploadUrl(mimeType, { fileName, sizeInBytes: String(body.byteLength) });
  if (!uploadUrl) throw new Error('upload: no url');
  const res = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': mimeType }, body });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  const data = (await res.json()) as { file?: Record<string, any> };
  const file = data.file ?? {};
  const image = file.media?.image?.image ?? {};
  const ref = imageRefFromFile({
    id: image.id ?? file.id,
    width: Number(image.width) || undefined,
    height: Number(image.height) || undefined,
    filename: image.filename ?? file.displayName ?? fileName,
  });
  if (!ref) throw new Error('upload: unexpected response');
  return { ref, url: logoSrc(ref, 480, 480) };
}

// ---------------------------------------------------------------- galerías (Wix Portfolio)

export interface AdminPhoto {
  id: string;
  url: string;
}
export interface AdminAlbum {
  id: string;
  titulo: string;
  portada: string;
  fotos: AdminPhoto[];
}
export interface AdminGallery {
  unidad: string;
  coleccion: string | null;
  albumes: AdminAlbum[];
}

/** slug de la unidad → id de su colección de Portfolio. */
async function unitCollections(): Promise<Map<string, string>> {
  const res = await elevatedQueryCollections({ paging: { limit: 100 } });
  const bySlug = new Map((res.collections ?? []).map((c: any) => [String(c.slug ?? ''), String(c._id ?? '')]));
  const map = new Map<string, string>();
  for (const u of UNITS) {
    const id = bySlug.get(u.galleryCollectionSlug);
    if (id) map.set(u.slug, id);
  }
  return map;
}

/** El proyecto, solo si pertenece a la colección de alguna unidad. */
async function ownedProject(projectId: string): Promise<Record<string, any>> {
  const [project, owned] = await Promise.all([elevatedGetProject(projectId).catch(() => null), unitCollections()]);
  const ids = new Set(owned.values());
  if (!project || !(project.collectionIds ?? []).some((c: string) => ids.has(c))) {
    throw new AdminError('Ese álbum no pertenece a la galería del sitio.');
  }
  return project as Record<string, any>;
}

async function ownedItem(projectId: string, itemId: string): Promise<void> {
  await ownedProject(projectId);
  const item = await elevatedGetItem(itemId).catch(() => null);
  if (!item || item.projectId !== projectId) throw new AdminError('Esa foto no está en ese álbum.');
}

async function sortedItems(projectId: string): Promise<Record<string, any>[]> {
  const res = await elevatedListItems(projectId, { paging: { limit: 100 } });
  return [...(res.items ?? [])].sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

const coverRef = (p: Record<string, any>): string => (typeof p.coverImage?.imageInfo === 'string' ? p.coverImage.imageInfo : '');

/** Álbumes (proyectos) de la galería de una unidad, con sus fotos en orden. */
export async function readGallery(unidad: string): Promise<AdminGallery> {
  const coleccion = (await unitCollections()).get(unidad) ?? null;
  if (!coleccion) return { unidad, coleccion: null, albumes: [] };
  const res = await elevatedListProjects({ paging: { limit: 100 } });
  const list = (res.projects ?? []).filter((p: any) => (p.collectionIds ?? []).includes(coleccion));
  const albumes = await Promise.all(
    list.map(async (p: any) => ({
      id: String(p._id),
      titulo: String(p.title ?? ''),
      portada: imgSrc(coverRef(p), 480, 360),
      fotos: (await sortedItems(String(p._id)))
        .filter((i) => i.type === 'IMAGE' && typeof i.image?.imageInfo === 'string')
        .map((i) => ({ id: String(i._id), url: imgSrc(i.image.imageInfo, 320, 320) })),
    })),
  );
  return { unidad, coleccion, albumes };
}

// ---------------------------------------------------------------- escrituras

async function patchImage(collection: string, id: string, ref: string, field = 'imagen'): Promise<void> {
  await elevatedPatch(collection, id, imageField(field, ref));
}

async function rowBy(collection: string, field: string, value: string): Promise<Row> {
  const res = await elevatedQuery(collection, { filter: { [field]: value }, cursorPaging: { limit: 1 } }, { consistentRead: true });
  const row = res.items?.[0];
  if (!row) throw new AdminError('No encontramos ese contenido en el CMS.');
  return row;
}

/** Aplica una operación de fotos ya validada (lib/admin/images.ts). */
// ---------------------------------------------------------------- banner de Inicio (CMS → Promociones)

export interface AdminPromo extends PromoTextos {
  id: string;
  activo: boolean;
  /** Vista previa horizontal ('' = sin imagen). */
  imagen: string;
}

async function allPromos(): Promise<Row[]> {
  const res = await elevatedQuery(PROMOS_COLLECTION, { sort: [{ fieldName: 'orden', order: 'ASC' }], cursorPaging: { limit: 50 } }, { consistentRead: true });
  return res.items ?? [];
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Todas las diapositivas (también las ocultas) para el modo edición. */
export async function readPromos(): Promise<AdminPromo[]> {
  return (await allPromos()).map((r) => ({
    id: r._id,
    titulo: str(r.titulo),
    texto: str(r.texto),
    boton: str(r.boton),
    enlace: str(r.enlace),
    activo: r.activo === true,
    imagen: imgSrc(str(r.imagen), 480, 270),
  }));
}

async function ownedPromo(id: string): Promise<Row> {
  const row = (await allPromos()).find((r) => r._id === id);
  if (!row) throw new AdminError('Esa promoción ya no existe. Recarga la página.');
  return row;
}

export async function applyFotoOp(op: FotoOp): Promise<void> {
  switch (op.tipo) {
    case 'portada-unidad': {
      const row = await rowBy(UNITS_COLLECTION, 'slug', op.unidad);
      await patchImage(UNITS_COLLECTION, row._id, op.ref);
      return;
    }
    case 'logo-unidad': {
      const row = await rowBy(UNITS_COLLECTION, 'slug', op.unidad);
      await patchImage(UNITS_COLLECTION, row._id, op.ref, 'logo');
      return;
    }
    case 'logo-grupo': {
      // Ajustes → fila "logo-grupo" (valor = referencia wix:image://; vacío = emblema original).
      const res = await elevatedQuery(SETTINGS_COLLECTION, { filter: { clave: GROUP_LOGO_KEY }, cursorPaging: { limit: 1 } }, { consistentRead: true });
      const row = res.items?.[0];
      if (row) await elevatedPatch(SETTINGS_COLLECTION, row._id, setFields({ valor: op.ref }));
      else if (op.ref) await elevatedInsert(SETTINGS_COLLECTION, { clave: GROUP_LOGO_KEY, valor: op.ref });
      return;
    }
    case 'imagen-texto': {
      const row = await rowBy(TEXTS_COLLECTION, 'clave', op.clave);
      await patchImage(TEXTS_COLLECTION, row._id, op.ref);
      return;
    }
    case 'foto-agregar': {
      await ownedProject(op.projectId);
      const current = await sortedItems(op.projectId);
      let order = current.reduce((m, i) => Math.max(m, Number(i.sortOrder) || 0), 0);
      for (const ref of op.refs) {
        order += 1;
        await elevatedCreateItem({ projectId: op.projectId, sortOrder: order, type: 'IMAGE', image: { imageInfo: ref } } as any);
      }
      return;
    }
    case 'foto-cambiar':
      await ownedItem(op.projectId, op.itemId);
      await elevatedUpdateItem(op.itemId, { image: { imageInfo: op.ref } } as any);
      return;
    case 'foto-borrar':
      await ownedItem(op.projectId, op.itemId);
      await elevatedDeleteItem(op.itemId);
      return;
    case 'fotos-orden': {
      await ownedProject(op.projectId);
      const current = new Set((await sortedItems(op.projectId)).map((i) => String(i._id)));
      if (op.itemIds.length !== current.size || !op.itemIds.every((id) => current.has(id))) {
        throw new AdminError('El álbum cambió mientras lo editabas. Vuelve a abrirlo.');
      }
      for (const [i, id] of op.itemIds.entries()) await elevatedUpdateItem(id, { sortOrder: i + 1 } as any);
      return;
    }
    case 'album-portada':
    case 'album-titulo': {
      const project = await ownedProject(op.projectId);
      await elevatedUpdateProject(op.projectId, {
        revision: project.revision,
        ...(op.tipo === 'album-portada' ? { coverImage: { imageInfo: op.ref } } : { title: op.titulo }),
      } as any);
      return;
    }
    case 'album-crear': {
      const coleccion = (await unitCollections()).get(op.unidad);
      if (!coleccion) throw new AdminError('Esta unidad todavía no tiene galería en Wix Portfolio.');
      await elevatedCreateProject({ title: op.titulo, collectionIds: [coleccion], coverImage: { imageInfo: op.ref } } as any);
      return;
    }
    case 'album-borrar':
      await ownedProject(op.projectId);
      await elevatedDeleteProject(op.projectId);
      return;
    case 'promo-crear': {
      const rows = await allPromos();
      if (rows.length >= MAX_PROMOS) throw new AdminError(`El banner admite hasta ${MAX_PROMOS} promociones. Borra una para agregar otra.`);
      const orden = rows.reduce((m, r) => Math.max(m, typeof r.orden === 'number' ? r.orden : 0), 0) + 1;
      await elevatedInsert(PROMOS_COLLECTION, { ...op.textos, imagen: op.ref, orden, activo: true });
      return;
    }
    case 'promo-editar':
      await ownedPromo(op.id);
      await elevatedPatch(PROMOS_COLLECTION, op.id, setFields({ ...op.textos }));
      return;
    case 'promo-imagen':
      await ownedPromo(op.id);
      await elevatedPatch(PROMOS_COLLECTION, op.id, imageField('imagen', op.ref));
      return;
    case 'promo-visible':
      await ownedPromo(op.id);
      await elevatedPatch(PROMOS_COLLECTION, op.id, setFields({ activo: op.activo }));
      return;
    case 'promo-borrar':
      await ownedPromo(op.id);
      await elevatedRemove(PROMOS_COLLECTION, op.id);
      return;
    case 'promo-orden': {
      const rows = await allPromos();
      const known = new Set(rows.map((r) => r._id));
      if (op.ids.length !== rows.length || !op.ids.every((id) => known.has(id))) throw new AdminError('El banner cambió mientras lo editabas. Recarga la página.');
      for (const [i, id] of op.ids.entries()) {
        const row = rows.find((r) => r._id === id)!;
        if (row.orden !== i + 1) await elevatedPatch(PROMOS_COLLECTION, id, setFields({ orden: i + 1 }));
      }
      return;
    }
  }
}
