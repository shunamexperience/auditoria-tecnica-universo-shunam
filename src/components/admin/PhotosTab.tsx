// Pestaña "Fotos" del modo edición: portadas de las unidades, imágenes de Inicio y Nosotros, y las
// galerías (álbumes de Wix Portfolio) de cada unidad. A diferencia de los textos, cada cambio de
// foto se guarda en el momento: la foto se reduce en el navegador, se sube a Wix Media
// (/api/admin/subir-imagen) y la operación se aplica en /api/admin/fotos.
import { useCallback, useEffect, useRef, useState } from 'react';
import { UNITS } from '../../data/units';
import { MAX_PHOTOS_PER_ADD, MAX_PROMOS, MAX_UPLOAD_BYTES, UPLOAD_MAX_SIDE, moveId, type PromoTextos } from '../../lib/admin/images';
import type { AdminData } from '../../lib/admin/types';
import type { pageScope } from '../../lib/admin/draft';

const small = 'rounded-md border border-border px-3 py-2 text-sm text-foreground hover:border-primary disabled:opacity-40';
const danger = 'rounded-md border border-destructive/60 px-3 py-2 text-sm text-foreground hover:border-destructive disabled:opacity-40';

interface Album {
  id: string;
  titulo: string;
  portada: string;
  fotos: { id: string; url: string }[];
}

// ---------------------------------------------------------------- red

/** Lado mayor de un logo al subirlo (se guarda en PNG para conservar el fondo transparente). */
const LOGO_MAX_SIDE = 1600;

/** Reduce la foto a UPLOAD_MAX_SIDE px de lado mayor y la convierte a JPEG (o a PNG transparente si es logo). */
async function shrink(file: File, logo = false): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error(`No pudimos abrir "${file.name}". Usa una foto JPG, PNG o WebP.`);
  const scale = Math.min(1, (logo ? LOGO_MAX_SIDE : UPLOAD_MAX_SIDE) / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no pudo preparar la foto.');
  if (!logo) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => (logo ? canvas.toBlob(ok, 'image/png') : canvas.toBlob(ok, 'image/jpeg', 0.86)));
  if (!blob) throw new Error('Tu navegador no pudo preparar la foto.');
  return blob;
}

async function upload(file: File, logo = false): Promise<{ ref: string; url: string }> {
  const body = await shrink(file, logo);
  if (body.size > MAX_UPLOAD_BYTES) throw new Error('El archivo sigue siendo muy pesado; usa una imagen más pequeña.');
  const r = await fetch('/api/admin/subir-imagen', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': logo ? 'image/png' : 'image/jpeg', 'X-File-Name': encodeURIComponent(file.name).slice(0, 120) },
    body,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'No pudimos subir la foto.');
  return data;
}

async function fotoOp(payload: Record<string, unknown>): Promise<void> {
  const r = await fetch('/api/admin/fotos', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'No pudimos guardar el cambio.');
}

/** Botón que abre el selector de fotos del teléfono o la computadora. */
function PickButton(props: { label: string; multiple?: boolean; disabled?: boolean; onPick: (files: File[]) => void; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className={props.className ?? small} disabled={props.disabled} onClick={() => ref.current?.click()}>
        {props.label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={props.multiple}
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = '';
          if (files.length) props.onPick(files);
        }}
      />
    </>
  );
}

function Thumb({ src, alt, wide, fit }: { src: string; alt: string; wide?: boolean; fit?: boolean }) {
  return src ? (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className={`${wide ? 'aspect-video' : 'aspect-square'} w-full rounded-md ${fit ? 'bg-neutral-800 object-contain p-3' : 'bg-muted object-cover'}`}
    />
  ) : (
    <div className={`${wide ? 'aspect-video' : 'aspect-square'} grid w-full place-items-center rounded-md border border-dashed border-border text-sm text-muted-foreground`}>
      Sin imagen
    </div>
  );
}

// ---------------------------------------------------------------- pestaña

type Slot = {
  key: string;
  label: string;
  current: string;
  op: (ref: string) => Record<string, unknown>;
  /** Logo: se sube en PNG y "Quitar" vuelve al logo original. */
  logo?: boolean;
  /** Solo logos: el dueño ya subió uno propio. */
  propio?: boolean;
};

export type SlotKind = 'unidad' | 'texto' | 'logo' | 'grupo';

export default function PhotosTab(props: {
  data: AdminData;
  scope: ReturnType<typeof pageScope>;
  /** Actualiza la vista previa guardada de una portada, imagen de texto o logo. */
  onSlotSaved: (kind: SlotKind, key: string, url: string) => void;
}) {
  const { data, scope, onSlotSaved } = props;
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [unidad, setUnidad] = useState<string>(scope.kind === 'unidad' ? scope.slug : (UNITS[0].slug as string));

  const run = useCallback(async (label: string, fn: () => Promise<string | void>) => {
    setBusy(label);
    setMsg(`${label}…`);
    try {
      const done = await fn();
      setMsg(done || 'Listo. Ya se ve en el sitio.');
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy('');
    }
  }, []);

  const texto = (clave: string) => data.textos.find((t) => t.clave === clave);
  const slots: Slot[] = [];
  const unitSlot = (slug: string): Slot | null => {
    const u = data.unidades.find((x) => x.slug === slug);
    return u ? { key: `unidad:${slug}`, label: `Portada de ${u.nombre}`, current: u.imagen, op: (ref) => ({ tipo: 'portada-unidad', unidad: slug, ref }) } : null;
  };
  const textSlot = (clave: string, label: string): Slot | null => {
    const t = texto(clave);
    return t ? { key: `texto:${clave}`, label, current: t.imagen, op: (ref) => ({ tipo: 'imagen-texto', clave, ref }) } : null;
  };
  const logoSlot = (slug: string): Slot | null => {
    const u = data.unidades.find((x) => x.slug === slug);
    return u
      ? { key: `logo:${slug}`, label: `Logo de ${u.nombre}`, current: u.logo, logo: true, propio: u.logoPropio, op: (ref) => ({ tipo: 'logo-unidad', unidad: slug, ref }) }
      : null;
  };
  const all = [
    textSlot('inicio-grupo', 'Inicio · imagen de "El grupo"'),
    textSlot('nosotros-historia', 'Nosotros · imagen de la historia'),
    ...data.unidades.map((u) => unitSlot(u.slug)),
    // Fondo de Inicio: la foto que va dentro de la onda de cada unidad (al 30 %).
    ...data.unidades.map((u) => textSlot(`onda-${u.slug}`, `Inicio · foto de la onda de ${u.nombre}`)),
  ].filter((s): s is Slot => Boolean(s));
  const logos = [
    { key: 'grupo:shunam', label: 'Emblema de Shunam (encabezado y pie)', current: data.logoGrupo.url, logo: true, propio: data.logoGrupo.propio, op: (ref: string) => ({ tipo: 'logo-grupo', ref }) },
    ...data.unidades.map((u) => logoSlot(u.slug)),
  ].filter((s): s is Slot => Boolean(s));
  const here =
    scope.kind === 'unidad' ? `unidad:${scope.slug}` : scope.kind === 'inicio' ? 'texto:inicio-grupo' : scope.kind === 'nosotros' ? 'texto:nosotros-historia' : '';
  const hereLogo = scope.kind === 'unidad' ? `logo:${scope.slug}` : 'grupo:shunam';
  slots.push(...all.filter((s) => s.key === here), ...all.filter((s) => s.key !== here));
  const logoSlots = [...logos.filter((s) => s.key === hereLogo), ...logos.filter((s) => s.key !== hereLogo)];

  function saveSlot(slot: Slot, file: File | null) {
    run(file ? 'Subiendo la foto' : slot.logo ? 'Volviendo al logo original' : 'Quitando la imagen', async () => {
      const up = file ? await upload(file, slot.logo) : { ref: '', url: '' };
      await fotoOp(slot.op(up.ref));
      const [kind, key] = slot.key.split(':') as [SlotKind, string];
      onSlotSaved(kind, key, up.url);
      if (slot.logo) return file ? `${slot.label}: guardado. Recarga la página para verlo.` : `${slot.label}: vuelve el original. Recarga la página para verlo.`;
      return file ? `${slot.label}: guardada. Recarga la página para verla.` : `${slot.label}: quitada.`;
    });
  }

  const slotList = (list: Slot[], marked: string) => (
    <ul className="mt-3 grid gap-4 sm:grid-cols-2">
      {list.map((slot) => (
        <li key={slot.key} className="rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-medium">
            {slot.label}
            {slot.key === marked && <span className="ml-2 text-primary">· esta página</span>}
          </p>
          <Thumb src={slot.current} alt={slot.label} wide fit={slot.logo} />
          <div className="mt-2 flex flex-wrap gap-2">
            <PickButton label={slot.current ? 'Cambiar' : 'Poner foto'} disabled={!!busy} onPick={(f) => saveSlot(slot, f[0])} />
            {(slot.logo ? slot.propio : slot.current) && (
              <button
                type="button"
                className={danger}
                disabled={!!busy}
                onClick={() =>
                  window.confirm(slot.logo ? `¿Volver al logo original en "${slot.label}"?` : `¿Quitar la imagen de "${slot.label}"?`) && saveSlot(slot, null)
                }
              >
                {slot.logo ? 'Volver al original' : 'Quitar'}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-8 py-4">
      <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
        Las fotos se guardan al momento, sin tocar «Guardar». Se reducen en tu teléfono antes de subirse (máximo {UPLOAD_MAX_SIDE} px).
      </p>
      <p className="min-h-5 text-sm" role="status" aria-live="polite">
        {msg}
      </p>

      <BannerSection busy={busy} run={run} />

      <section>
        <h3 className="text-lg font-bold">Portadas e imágenes</h3>
        {slotList(slots, here)}
      </section>

      <section>
        <h3 className="text-lg font-bold">Logos</h3>
        <p className="mt-1 text-sm text-muted-foreground">Usa un PNG con fondo transparente para que se vea limpio sobre el fondo oscuro.</p>
        {slotList(logoSlots, hereLogo)}
      </section>

      <Galleries unidad={unidad} setUnidad={setUnidad} busy={busy} run={run} />
    </div>
  );
}

// ---------------------------------------------------------------- galerías

function Galleries(props: {
  unidad: string;
  setUnidad: (v: string) => void;
  busy: string;
  run: (label: string, fn: () => Promise<string | void>) => Promise<void>;
}) {
  const { unidad, setUnidad, busy, run } = props;
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const load = useCallback(() => {
    setError('');
    setAlbums(null);
    fetch(`/api/admin/fotos?unidad=${encodeURIComponent(unidad)}`, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || 'No pudimos cargar la galería.');
        return body.albumes as Album[];
      })
      .then(setAlbums)
      .catch((e: Error) => setError(e.message));
  }, [unidad]);
  useEffect(load, [load]);

  const act = (label: string, fn: () => Promise<string | void>) =>
    run(label, async () => {
      const r = await fn();
      load();
      return r;
    });

  return (
    <section>
      <h3 className="text-lg font-bold">Galería de trabajos</h3>
      <label className="mt-3 block text-sm">
        Unidad
        <select
          className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2.5 text-base"
          value={unidad}
          onChange={(e) => {
            setOpenId('');
            setUnidad(e.target.value);
          }}
        >
          {UNITS.map((u) => (
            <option key={u.slug} value={u.slug}>
              {u.name}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <div className="mt-3 rounded-md border border-destructive p-3 text-sm">
          {error}{' '}
          <button type="button" className={small} onClick={load}>
            Reintentar
          </button>
        </div>
      )}
      {!albums && !error && <p className="mt-3 text-sm text-muted-foreground">Cargando álbumes…</p>}

      {albums && (
        <ul className="mt-4 space-y-4">
          {albums.length === 0 && <li className="text-sm text-muted-foreground">Esta unidad todavía no tiene álbumes.</li>}
          {albums.map((a) => (
            <AlbumCard key={a.id} album={a} open={openId === a.id} toggle={() => setOpenId(openId === a.id ? '' : a.id)} busy={busy} act={act} />
          ))}
        </ul>
      )}

      {albums && (
        <div className="mt-6 rounded-md border border-dashed border-border p-3">
          <p className="text-sm font-medium">Nuevo álbum</p>
          <input
            className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2.5 text-base"
            placeholder="Nombre del álbum (por ejemplo: XV años de Ana)"
            maxLength={120}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <div className="mt-2">
            <PickButton
              label="Elegir portada y crear"
              disabled={!!busy || !newTitle.trim()}
              onPick={(f) =>
                act('Creando el álbum', async () => {
                  const up = await upload(f[0]);
                  await fotoOp({ tipo: 'album-crear', unidad, titulo: newTitle.trim(), ref: up.ref });
                  setNewTitle('');
                  return 'Álbum creado. Ábrelo para agregarle fotos.';
                })
              }
            />
          </div>
        </div>
      )}
    </section>
  );
}

function AlbumCard(props: {
  album: Album;
  open: boolean;
  toggle: () => void;
  busy: string;
  act: (label: string, fn: () => Promise<string | void>) => Promise<void>;
}) {
  const { album: a, open, toggle, busy, act } = props;
  const [title, setTitle] = useState(a.titulo);
  const off = !!busy;

  async function addPhotos(list: File[]) {
    const files = list.slice(0, MAX_PHOTOS_PER_ADD);
    await act(`Subiendo ${files.length} foto${files.length > 1 ? 's' : ''}`, async () => {
      const refs: string[] = [];
      for (const f of files) refs.push((await upload(f)).ref);
      await fotoOp({ tipo: 'foto-agregar', projectId: a.id, refs });
      return list.length > files.length
        ? `Se agregaron ${files.length}. Sube las demás en otra tanda (máximo ${MAX_PHOTOS_PER_ADD}).`
        : `Se agregaron ${files.length} foto${files.length > 1 ? 's' : ''}.`;
    });
  }

  return (
    <li className="rounded-md border border-border">
      <button type="button" className="flex w-full items-center gap-3 p-3 text-left" onClick={toggle} aria-expanded={open}>
        <div className="w-20 shrink-0">
          <Thumb src={a.portada} alt="" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{a.titulo || 'Sin nombre'}</p>
          <p className="text-sm text-muted-foreground">
            {a.fotos.length} foto{a.fotos.length === 1 ? '' : 's'} · {open ? 'cerrar' : 'editar'}
          </p>
        </div>
      </button>

      {open && (
        <div className="space-y-4 border-t border-border p-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 basis-48 text-sm">
              Nombre del álbum
              <input
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2.5 text-base"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <button
              type="button"
              className={small}
              disabled={off || !title.trim() || title.trim() === a.titulo}
              onClick={() => act('Guardando el nombre', () => fotoOp({ tipo: 'album-titulo', projectId: a.id, titulo: title.trim() }))}
            >
              Guardar nombre
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <PickButton
              label="Cambiar portada"
              disabled={off}
              onPick={(f) =>
                act('Cambiando la portada', async () => {
                  const up = await upload(f[0]);
                  await fotoOp({ tipo: 'album-portada', projectId: a.id, ref: up.ref });
                })
              }
            />
            <PickButton label="Agregar fotos" multiple disabled={off} onPick={addPhotos} className="btn-primary !px-4 !py-2 text-sm disabled:opacity-50" />
          </div>

          {a.fotos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {a.fotos.map((f, i) => {
                const ids = a.fotos.map((x) => x.id);
                const move = (delta: number) =>
                  act('Moviendo la foto', () => fotoOp({ tipo: 'fotos-orden', projectId: a.id, itemIds: moveId(ids, i, delta) }));
                return (
                  <li key={f.id} className="space-y-1.5">
                    <Thumb src={f.url} alt={`Foto ${i + 1}`} />
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" className={small} disabled={off || i === 0} onClick={() => move(-1)} aria-label={`Mover la foto ${i + 1} antes`}>
                        ←
                      </button>
                      <button
                        type="button"
                        className={small}
                        disabled={off || i === a.fotos.length - 1}
                        onClick={() => move(1)}
                        aria-label={`Mover la foto ${i + 1} después`}
                      >
                        →
                      </button>
                      <PickButton
                        label="Cambiar"
                        disabled={off}
                        onPick={(file) =>
                          act('Cambiando la foto', async () => {
                            const up = await upload(file[0]);
                            await fotoOp({ tipo: 'foto-cambiar', projectId: a.id, itemId: f.id, ref: up.ref });
                          })
                        }
                      />
                      <button
                        type="button"
                        className={danger}
                        disabled={off}
                        onClick={() =>
                          window.confirm('¿Borrar esta foto del álbum?') &&
                          act('Borrando la foto', () => fotoOp({ tipo: 'foto-borrar', projectId: a.id, itemId: f.id }))
                        }
                      >
                        Borrar
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            className={danger}
            disabled={off}
            onClick={() =>
              window.confirm(`¿Borrar el álbum "${a.titulo}" con todas sus fotos? No se puede deshacer.`) &&
              act('Borrando el álbum', () => fotoOp({ tipo: 'album-borrar', projectId: a.id }))
            }
          >
            Borrar álbum
          </button>
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- banner de Inicio

interface Promo extends PromoTextos {
  id: string;
  activo: boolean;
  imagen: string;
}

const input = 'mt-1 w-full rounded-md border border-border bg-background px-3 py-2.5 text-base';
const EMPTY_TEXTS: PromoTextos = { titulo: '', texto: '', boton: '', enlace: '' };

function PromoFields(props: { value: PromoTextos; onChange: (v: PromoTextos) => void }) {
  const { value, onChange } = props;
  const set = (k: keyof PromoTextos) => (e: { target: { value: string } }) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="grid gap-2">
      <label className="block text-sm">
        Título
        <input className={input} maxLength={90} value={value.titulo} onChange={set('titulo')} placeholder="Por ejemplo: Paquetes de XV años" />
      </label>
      <label className="block text-sm">
        Texto
        <textarea className={input} rows={2} maxLength={220} value={value.texto} onChange={set('texto')} />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-sm">
          Texto del botón
          <input className={input} maxLength={40} value={value.boton} onChange={set('boton')} placeholder="Cotizar" />
        </label>
        <label className="block text-sm">
          Enlace del botón
          <input className={input} maxLength={300} value={value.enlace} onChange={set('enlace')} placeholder="/cotizar o https://…" inputMode="url" />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">El enlace puede ser una página del sitio (/cotizar, /ajaw, /leemba…) o una dirección que empiece con https://. Sin enlace, la promoción no lleva botón.</p>
    </div>
  );
}

function BannerSection(props: { busy: string; run: (label: string, fn: () => Promise<string | void>) => Promise<void> }) {
  const { busy, run } = props;
  const [promos, setPromos] = useState<Promo[] | null>(null);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<Record<string, PromoTextos>>({});
  const [nueva, setNueva] = useState<PromoTextos>(EMPTY_TEXTS);

  const load = useCallback(() => {
    setError('');
    fetch('/api/admin/fotos?seccion=banner', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || 'No pudimos cargar el banner.');
        return body.promos as Promo[];
      })
      .then((list) => {
        setPromos(list);
        setDrafts(Object.fromEntries(list.map((p) => [p.id, { titulo: p.titulo, texto: p.texto, boton: p.boton, enlace: p.enlace }])));
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const act = (label: string, fn: () => Promise<string | void>) =>
    run(label, async () => {
      const r = await fn();
      load();
      return r;
    });

  const changed = (p: Promo) => {
    const d = drafts[p.id];
    return d && (d.titulo !== p.titulo || d.texto !== p.texto || d.boton !== p.boton || d.enlace !== p.enlace);
  };

  return (
    <section>
      <h3 className="text-lg font-bold">Banner principal (Inicio)</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Las promociones van cambiando solas en la parte de arriba de Inicio. Usa fotos horizontales; en el teléfono se recortan al centro.
      </p>
      {error && (
        <div className="mt-3 rounded-md border border-destructive p-3 text-sm">
          {error}{' '}
          <button type="button" className={small} onClick={load}>
            Reintentar
          </button>
        </div>
      )}
      {!promos && !error && <p className="mt-3 text-sm text-muted-foreground">Cargando promociones…</p>}
      {promos && (
        <ol className="mt-3 space-y-4">
          {promos.length === 0 && <li className="text-sm text-muted-foreground">Todavía no hay promociones: agrega la primera abajo.</li>}
          {promos.map((p, i) => (
            <li key={p.id} className={`rounded-md border p-3 ${p.activo ? 'border-border' : 'border-dashed border-border opacity-80'}`}>
              <p className="mb-2 text-sm font-medium">
                {i + 1}. {p.titulo || 'Sin título'} {!p.activo && <span className="text-muted-foreground">· oculta</span>}
              </p>
              <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
                <div>
                  <Thumb src={p.imagen} alt={p.titulo} wide />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <PickButton
                      label="Cambiar foto"
                      disabled={!!busy}
                      onPick={(f) =>
                        act('Subiendo la foto', async () => {
                          const up = await upload(f[0]);
                          await fotoOp({ tipo: 'promo-imagen', id: p.id, ref: up.ref });
                          return 'Foto de la promoción cambiada.';
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <PromoFields value={drafts[p.id] ?? EMPTY_TEXTS} onChange={(v) => setDrafts({ ...drafts, [p.id]: v })} />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
                      disabled={!!busy || !changed(p)}
                      onClick={() => act('Guardando la promoción', async () => {
                        await fotoOp({ tipo: 'promo-editar', id: p.id, textos: drafts[p.id] });
                        return 'Promoción guardada.';
                      })}
                    >
                      Guardar textos
                    </button>
                    <button type="button" className={small} disabled={!!busy || i === 0} aria-label="Subir" onClick={() => act('Cambiando el orden', async () => { await fotoOp({ tipo: 'promo-orden', ids: moveId(promos.map((x) => x.id), i, -1) }); })}>
                      ↑
                    </button>
                    <button type="button" className={small} disabled={!!busy || i === promos.length - 1} aria-label="Bajar" onClick={() => act('Cambiando el orden', async () => { await fotoOp({ tipo: 'promo-orden', ids: moveId(promos.map((x) => x.id), i, 1) }); })}>
                      ↓
                    </button>
                    <button
                      type="button"
                      className={small}
                      disabled={!!busy}
                      onClick={() => act(p.activo ? 'Ocultando' : 'Mostrando', async () => {
                        await fotoOp({ tipo: 'promo-visible', id: p.id, activo: !p.activo });
                        return p.activo ? 'Promoción oculta: ya no sale en el banner.' : 'Promoción visible en el banner.';
                      })}
                    >
                      {p.activo ? 'Ocultar' : 'Mostrar'}
                    </button>
                    <button
                      type="button"
                      className={danger}
                      disabled={!!busy}
                      onClick={() =>
                        window.confirm(`¿Borrar la promoción "${p.titulo || i + 1}"? No se puede deshacer.`) &&
                        act('Borrando la promoción', async () => {
                          await fotoOp({ tipo: 'promo-borrar', id: p.id });
                          return 'Promoción borrada.';
                        })
                      }
                    >
                      Borrar
                    </button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      {promos && promos.length < MAX_PROMOS && (
        <div className="mt-6 rounded-md border border-dashed border-border p-3">
          <p className="mb-2 text-sm font-medium">Nueva promoción</p>
          <PromoFields value={nueva} onChange={setNueva} />
          <div className="mt-3">
            <PickButton
              label="Elegir foto y crear"
              disabled={!!busy || !nueva.titulo.trim()}
              className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
              onPick={(f) =>
                act('Creando la promoción', async () => {
                  const up = await upload(f[0]);
                  await fotoOp({ tipo: 'promo-crear', ref: up.ref, textos: nueva });
                  setNueva(EMPTY_TEXTS);
                  return 'Promoción creada: ya sale en el banner.';
                })
              }
            />
            {!nueva.titulo.trim() && <p className="mt-1 text-xs text-muted-foreground">Escribe primero el título.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
