// Modo edición del dueño: barra fija abajo + panel que se abre sobre la página.
// Solo se carga cuando el servidor confirmó que quien visita es el administrador (AdminBar).
// Todo cambio queda en un borrador hasta "Guardar"; el servidor valida y vuelve a comprobar la
// sesión en cada guardado. Al guardar, la página se recarga y muestra el contenido nuevo.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { UNITS } from '../../data/units';
import { GROUP_LOGO_DEFAULT, UNIT_LOGOS } from '../../data/brand';
import { addService, buildOps, moveService, pageScope, removeService, servicesOf, updateService } from '../../lib/admin/draft';
import type { AdminData, ReceivedQuote } from '../../lib/admin/types';
import { clearEditFlag } from './flag';
import PhotosTab, { type SlotKind } from './PhotosTab';
import { DesignTab, SectionsTab, useDesignPreview } from './DesignTabs';

type Tab = 'pagina' | 'diseno' | 'secciones' | 'fotos' | 'servicios' | 'contacto' | 'cotizaciones';
const TABS: { id: Tab; label: string }[] = [
  { id: 'pagina', label: 'Esta página' },
  { id: 'diseno', label: 'Diseño' },
  { id: 'secciones', label: 'Secciones' },
  { id: 'fotos', label: 'Fotos' },
  { id: 'servicios', label: 'Servicios y precios' },
  { id: 'contacto', label: 'Contacto' },
  { id: 'cotizaciones', label: 'Cotizaciones recibidas' },
];
const UNIT_SLUGS = UNITS.map((u) => u.slug as string);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const input =
  'mt-1 w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground focus:border-primary focus:outline-none';
const small = 'rounded-md border border-border px-3 py-2 text-sm text-foreground hover:border-primary disabled:opacity-40';

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  area?: boolean;
  rows?: number;
  hint?: string;
  type?: string;
  inputMode?: 'numeric' | 'email' | 'tel' | 'url' | 'text';
}) {
  return (
    <label className="mt-4 block">
      <span className="text-sm text-muted-foreground">{props.label}</span>
      {props.area ? (
        <textarea className={input} rows={props.rows ?? 4} value={props.value} onChange={(e) => props.onChange(e.target.value)} />
      ) : (
        <input
          className={input}
          type={props.type ?? 'text'}
          inputMode={props.inputMode}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
      )}
      {props.hint && <span className="mt-1 block text-xs text-muted-foreground">{props.hint}</span>}
    </label>
  );
}

const TEXT_LABELS: Record<string, string> = {
  'inicio-hero': 'Portada (texto corto arriba del título y lema)',
  'inicio-grupo': 'Sección "El grupo"',
  'inicio-filosofia': 'Filosofía',
  'nosotros-historia': 'Historia (bloque principal)',
};

function fmtDate(iso: string, withTime = false): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-MX', {
    timeZone: 'America/Cancun',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export default function AdminPanel() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('pagina');
  const [original, setOriginal] = useState<AdminData | null>(null);
  const [draft, setDraft] = useState<AdminData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const scope = useMemo(() => pageScope(window.location.pathname, UNIT_SLUGS), []);
  const [servUnit, setServUnit] = useState<string>(scope.kind === 'unidad' ? scope.slug : UNIT_SLUGS[0]);
  const panelRef = useRef<HTMLDivElement>(null);
  // Vista previa en vivo de tipografías, tamaños, color y secciones (sin guardar todavía).
  useDesignPreview(draft?.diseno);
  const previewTab = tab === 'diseno' || tab === 'secciones';

  const load = useCallback(() => {
    setLoadError('');
    fetch('/api/admin/datos', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || 'No pudimos cargar el contenido.');
        return body as AdminData;
      })
      .then((d) => {
        setOriginal(d);
        setDraft(clone(d));
      })
      .catch((e: Error) => setLoadError(e.message));
  }, []);

  useEffect(() => {
    load();
    document.documentElement.classList.add('admin-edit');
    return () => document.documentElement.classList.remove('admin-edit');
  }, [load]);

  const ops = useMemo(() => (original && draft ? buildOps(original, draft) : []), [original, draft]);
  const dirty = ops.length > 0;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty && !saving) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saving]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  async function save() {
    if (!dirty || saving) return;
    setSaving(true);
    setMsg('Guardando…');
    try {
      const r = await fetch('/api/admin/guardar', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ops }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || 'No pudimos guardar.');
      setMsg('Guardado. Actualizando la página…');
      window.location.reload();
    } catch (e) {
      setSaving(false);
      setMsg((e as Error).message);
      setOpen(true);
    }
  }

  function exit() {
    if (dirty && !confirmExit) {
      setConfirmExit(true);
      setMsg('Tienes cambios sin guardar. Toca otra vez "Salir sin guardar" para descartarlos.');
      return;
    }
    clearEditFlag();
    setSaving(true); // evita el aviso del navegador al recargar
    window.location.reload();
  }

  const set = (fn: (d: AdminData) => AdminData) => {
    setConfirmExit(false);
    setMsg('');
    setDraft((d) => (d ? fn(d) : d));
  };

  // Las fotos se guardan al momento: se actualiza la vista previa en lo guardado y en el borrador.
  const slotSaved = (kind: SlotKind, key: string, url: string) => {
    const patch = (d: AdminData | null) =>
      d && {
        ...d,
        unidades:
          kind === 'unidad'
            ? d.unidades.map((u) => (u.slug === key ? { ...u, imagen: url } : u))
            : kind === 'logo'
              ? d.unidades.map((u) => (u.slug === key ? { ...u, logo: url || (UNIT_LOGOS[key] ?? ''), logoPropio: Boolean(url) } : u))
              : d.unidades,
        logoGrupo: kind === 'grupo' ? { url: url || GROUP_LOGO_DEFAULT, propio: Boolean(url) } : d.logoGrupo,
        textos: kind === 'texto' ? d.textos.map((t) => (t.clave === key ? { ...t, imagen: url } : t)) : d.textos,
      };
    setOriginal(patch);
    setDraft(patch);
  };

  return (
    <>
      {open && (
        <div className={`fixed inset-0 z-[70] flex justify-end ${previewTab ? 'bg-black/10' : 'bg-black/50'}`} onClick={() => setOpen(false)}>
          <div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Modo edición"
            className="flex h-full w-full max-w-xl flex-col bg-background shadow-2xl outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <p className="font-title text-xl font-bold">Modo edición</p>
              <button type="button" className={small} onClick={() => setOpen(false)}>
                Cerrar panel
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto border-b border-border px-5 py-3" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-sm ${
                    tab === t.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-32 pt-2">
              {loadError && (
                <div className="mt-4 rounded-md border border-destructive p-4 text-sm">
                  <p>{loadError}</p>
                  <button type="button" className={`${small} mt-3`} onClick={load}>
                    Reintentar
                  </button>
                </div>
              )}
              {!draft && !loadError && <p className="mt-6 text-muted-foreground">Cargando…</p>}
              {draft && tab === 'pagina' && <PageTab draft={draft} scope={scope} set={set} />}
              {draft && tab === 'diseno' && <DesignTab draft={draft} set={set} />}
              {draft && tab === 'secciones' && <SectionsTab draft={draft} set={set} onHome={scope.kind === 'inicio'} />}
              {draft && tab === 'fotos' && <PhotosTab data={draft} scope={scope} onSlotSaved={slotSaved} />}
              {draft && tab === 'servicios' && (
                <ServicesTab draft={draft} unidad={servUnit} setUnidad={setServUnit} set={set} />
              )}
              {draft && tab === 'contacto' && <ContactTab draft={draft} set={set} />}
              {tab === 'cotizaciones' && <QuotesTab />}
            </div>
          </div>
        </div>
      )}

      <div
        className="fixed inset-x-0 bottom-0 z-[80] border-t-2 border-primary bg-secondary px-4 pt-3"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
        role="region"
        aria-label="Barra del modo edición"
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
          <p className="mr-auto min-w-0 flex-1 basis-40 text-sm text-muted-foreground" role="status" aria-live="polite">
            {msg || (dirty ? `Cambios sin guardar (${ops.length})` : 'Modo edición · todo guardado')}
          </p>
          <button type="button" className="btn-ghost !px-4 !py-2.5" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? 'Ver la página' : 'Editar'}
          </button>
          <button type="button" className="btn-primary !px-4 !py-2.5 disabled:opacity-50" onClick={save} disabled={!dirty || saving}>
            Guardar
          </button>
          <button type="button" className="btn-ghost !px-4 !py-2.5" onClick={exit}>
            {confirmExit ? 'Salir sin guardar' : 'Salir del modo edición'}
          </button>
        </div>
      </div>
    </>
  );
}

type SetFn = (fn: (d: AdminData) => AdminData) => void;

function PageTab({ draft, scope, set }: { draft: AdminData; scope: ReturnType<typeof pageScope>; set: SetFn }) {
  if (scope.kind === 'unidad') {
    const i = draft.unidades.findIndex((u) => u.slug === scope.slug);
    const u = draft.unidades[i];
    if (!u) return <p className="mt-6 text-muted-foreground">Esta unidad todavía no tiene fila en el CMS.</p>;
    const upd = (k: keyof typeof u) => (v: string) =>
      set((d) => ({ ...d, unidades: d.unidades.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
    return (
      <div>
        <p className="mt-4 text-sm text-muted-foreground">Textos de esta unidad. Sus servicios y precios están en la pestaña "Servicios y precios".</p>
        <Field label="Nombre corto (menú)" value={u.nombre} onChange={upd('nombre')} />
        <Field label="Nombre completo (título de la página)" value={u.titulo} onChange={upd('titulo')} />
        <Field label="Resumen (una línea, también en las tarjetas)" value={u.resumen} onChange={upd('resumen')} area rows={2} />
        <Field label="Descripción" value={u.descripcion} onChange={upd('descripcion')} area rows={6} />
      </div>
    );
  }
  if (scope.kind === 'inicio' || scope.kind === 'nosotros') {
    const prefix = scope.kind === 'inicio' ? 'inicio-' : 'nosotros-';
    const list = draft.textos.filter((t) => t.clave.startsWith(prefix));
    if (!list.length) return <p className="mt-6 text-muted-foreground">Esta página no tiene textos editables todavía.</p>;
    return (
      <div>
        <p className="mt-4 text-sm text-muted-foreground">Separa los párrafos con una línea en blanco.</p>
        {list.map((t) => {
          const upd = (k: 'titulo' | 'cuerpo') => (v: string) =>
            set((d) => ({ ...d, textos: d.textos.map((x) => (x.id === t.id ? { ...x, [k]: v } : x)) }));
          return (
            <fieldset key={t.id} className="mt-6 rounded-lg border border-border p-4">
              <legend className="px-1 text-sm font-semibold">{TEXT_LABELS[t.clave] ?? t.clave}</legend>
              <Field label={t.clave === 'inicio-hero' ? 'Texto corto sobre el título' : 'Título'} value={t.titulo} onChange={upd('titulo')} />
              <Field label={t.clave === 'inicio-hero' ? 'Lema' : 'Texto'} value={t.cuerpo} onChange={upd('cuerpo')} area rows={t.clave === 'inicio-hero' ? 3 : 6} />
            </fieldset>
          );
        })}
      </div>
    );
  }
  return (
    <p className="mt-6 text-muted-foreground">
      Esta página no tiene textos propios para editar. Usa las otras pestañas, o ve a Inicio, Nosotros o una unidad para editar sus textos.
    </p>
  );
}

function ServicesTab({ draft, unidad, setUnidad, set }: { draft: AdminData; unidad: string; setUnidad: (u: string) => void; set: SetFn }) {
  const list = servicesOf(draft, unidad);
  return (
    <div>
      <label className="mt-4 block">
        <span className="text-sm text-muted-foreground">Unidad</span>
        <select className={input} value={unidad} onChange={(e) => setUnidad(e.target.value)}>
          {UNITS.map((u) => (
            <option key={u.slug} value={u.slug}>
              {u.fullName}
            </option>
          ))}
        </select>
      </label>
      <p className="mt-3 text-sm text-muted-foreground">
        El precio es opcional: solo se muestra en el sitio si lo escribes. Quitar un servicio lo oculta del sitio; no se borra de tu panel de Wix.
      </p>
      {list.length === 0 && <p className="mt-6 text-muted-foreground">Esta unidad no tiene servicios visibles.</p>}
      <ol className="mt-2">
        {list.map((s, i) => (
          <li key={`${s.id}-${i}`} className="mt-4 rounded-lg border border-border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Servicio {i + 1}{!s.id && ' · nuevo'}</span>
              <span className="flex gap-1.5">
                <button type="button" className={small} aria-label="Subir" disabled={i === 0} onClick={() => set((d) => moveService(d, unidad, i, -1))}>
                  ↑
                </button>
                <button type="button" className={small} aria-label="Bajar" disabled={i === list.length - 1} onClick={() => set((d) => moveService(d, unidad, i, 1))}>
                  ↓
                </button>
                <button type="button" className={`${small} !border-destructive`} onClick={() => set((d) => removeService(d, unidad, i))}>
                  Quitar
                </button>
              </span>
            </div>
            <Field label="Nombre del servicio o paquete" value={s.nombre} onChange={(v) => set((d) => updateService(d, unidad, i, { nombre: v }))} />
            <Field label="Precio (opcional)" value={s.precio} hint="Escríbelo como quieras que se vea, por ejemplo: Desde $3,500" onChange={(v) => set((d) => updateService(d, unidad, i, { precio: v }))} />
            <Field label="Descripción (opcional)" value={s.descripcion} area rows={2} onChange={(v) => set((d) => updateService(d, unidad, i, { descripcion: v }))} />
          </li>
        ))}
      </ol>
      <button type="button" className="btn-ghost mt-5" onClick={() => set((d) => addService(d, unidad))}>
        + Agregar servicio
      </button>
    </div>
  );
}

const CONTACT_FIELDS: { key: string; label: string; hint?: string; inputMode?: 'numeric' | 'email' | 'tel' | 'url' }[] = [
  { key: 'whatsapp', label: 'Número de WhatsApp', hint: 'Lada del país + número, solo dígitos. Ejemplo: 529841699995', inputMode: 'numeric' },
  { key: 'whatsapp-mensaje', label: 'Mensaje inicial de WhatsApp' },
  { key: 'telefono', label: 'Teléfono', hint: 'Como quieras que se vea, por ejemplo 984 169 9995', inputMode: 'tel' },
  { key: 'correo', label: 'Correo de contacto (público)', inputMode: 'email' },
  { key: 'ubicacion', label: 'Ciudad o dirección' },
  { key: 'horario', label: 'Horario de atención' },
  { key: 'instagram', label: 'Instagram (enlace completo)', inputMode: 'url' },
  { key: 'facebook', label: 'Facebook (enlace completo)', inputMode: 'url' },
  { key: 'tiktok', label: 'TikTok (enlace completo)', inputMode: 'url' },
];

function ContactTab({ draft, set }: { draft: AdminData; set: SetFn }) {
  return (
    <div>
      <p className="mt-4 text-sm text-muted-foreground">Un dato vacío no se muestra en el sitio.</p>
      {CONTACT_FIELDS.map((f) => (
        <Field
          key={f.key}
          label={f.label}
          hint={f.hint}
          inputMode={f.inputMode}
          value={draft.ajustes[f.key] ?? ''}
          onChange={(v) => set((d) => ({ ...d, ajustes: { ...d.ajustes, [f.key]: v } }))}
        />
      ))}
      <div className="mt-8 rounded-lg border border-border p-4 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">Aviso de cotizaciones por correo</p>
        <p className="mt-1">
          Cada cotización nueva llega al correo de tu cuenta de Wix. Para cambiar ese correo, cámbialo en tu
          cuenta de Wix (Configuración de la cuenta). Wix no permite elegir otro destinatario desde aquí.
        </p>
      </div>
    </div>
  );
}

function QuotesTab() {
  const [list, setList] = useState<ReceivedQuote[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [filter, setFilter] = useState<'todas' | 'nueva' | 'atendida'>('todas');

  const load = useCallback(() => {
    setError('');
    fetch('/api/admin/cotizaciones', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (r) => {
        const b = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(b.error || 'No pudimos leer las cotizaciones.');
        return b.cotizaciones as ReceivedQuote[];
      })
      .then(setList)
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function setStatus(folio: string, estado: 'nueva' | 'atendida') {
    setBusy(folio);
    setError('');
    try {
      const r = await fetch('/api/admin/cotizaciones', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folio, estado }),
      });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(b.error || 'No pudimos cambiar el estado.');
      setList((l) => (l ? l.map((q) => (q.folio === folio ? { ...q, estado } : q)) : l));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  const isNew = (q: ReceivedQuote) => q.estado === 'nueva';
  const shown = (list ?? []).filter((q) => filter === 'todas' || (filter === 'nueva' ? isNew(q) : !isNew(q)));
  const nuevas = (list ?? []).filter(isNew).length;

  return (
    <div>
      <p className="mt-4 text-sm text-muted-foreground">
        Se guardan solas cuando un cliente usa el cotizador. Cambiar el estado aquí se guarda al momento.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(['todas', 'nueva', 'atendida'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1.5 text-sm ${filter === f ? 'border-primary text-foreground' : 'border-border text-muted-foreground'}`}
          >
            {f === 'todas' ? 'Todas' : f === 'nueva' ? `Nuevas (${nuevas})` : 'Atendidas'}
          </button>
        ))}
        <button type="button" className={small} onClick={load}>
          Actualizar
        </button>
      </div>
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!list && !error && <p className="mt-6 text-muted-foreground">Cargando…</p>}
      {list && shown.length === 0 && <p className="mt-6 text-muted-foreground">No hay cotizaciones en esta vista.</p>}
      <ul>
        {shown.map((q) => (
          <li key={q.folio} className="mt-4 rounded-lg border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm">{q.folio}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isNew(q) ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground'}`}>
                {isNew(q) ? 'Nueva' : q.estado === 'atendida' ? 'Atendida' : q.estado}
              </span>
            </div>
            <p className="mt-2 font-display text-lg font-bold">{q.nombre || 'Sin nombre'}</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              {q.telefono && (<><dt className="text-muted-foreground">Teléfono</dt><dd><a href={`tel:${q.telefono.replace(/[^\d+]/g, '')}`}>{q.telefono}</a></dd></>)}
              {q.email && (<><dt className="text-muted-foreground">Correo</dt><dd className="break-all"><a href={`mailto:${q.email}`}>{q.email}</a></dd></>)}
              <dt className="text-muted-foreground">Evento</dt>
              <dd>{q.fechaEvento ? fmtDate(q.fechaEvento) : 'Sin fecha'}</dd>
              <dt className="text-muted-foreground">Unidad</dt>
              <dd>{q.unidades || '—'}</dd>
              <dt className="text-muted-foreground">Servicio</dt>
              <dd>{q.servicios.length ? q.servicios.join(', ') : '—'}</dd>
              <dt className="text-muted-foreground">Enviada</dt>
              <dd>{fmtDate(q.enviada, true)}</dd>
            </dl>
            {q.detalles && <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{q.detalles}</p>}
            <button
              type="button"
              className={`${small} mt-4`}
              disabled={busy === q.folio}
              onClick={() => setStatus(q.folio, isNew(q) ? 'atendida' : 'nueva')}
            >
              {isNew(q) ? 'Marcar como atendida' : 'Marcar como nueva'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
