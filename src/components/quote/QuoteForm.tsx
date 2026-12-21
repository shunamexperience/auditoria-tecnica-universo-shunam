// Formulario del centro de cotizaciones (isla React).
// - Presentación + estado del formulario. La validación vive en lib/quote/schema.ts (compartida con
//   el servidor) y el guardado en /api/cotizaciones (servidor, con permisos elevados).
// - Privacidad: nada se guarda en el navegador (sin localStorage/sessionStorage/cookies propias);
//   los datos solo viven en memoria hasta que se envían por HTTPS.
import { useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BUDGET_OPTIONS, LIMITS, validateQuote, type FieldErrors, type QuoteInput } from '../../lib/quote/schema';
import type { QuoteService } from '../../lib/quote/services';

export interface QuoteUnitOption {
  slug: string;
  name: string;
}

interface Props {
  units: QuoteUnitOption[];
  services: QuoteService[];
  /** Unidad desde la que llegó la persona (?unidad=), ya validada en el servidor. */
  origin: string | null;
  /** Fecha mínima (hoy, YYYY-MM-DD) calculada en el servidor. */
  minDate: string;
}

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'error'; message: string } | { kind: 'done'; folio: string };

const emptyForm = (origin: string | null) => ({
  nombre: '',
  email: '',
  telefono: '',
  empresa: '',
  unidades: origin ? [origin] : ([] as string[]),
  servicios: [] as string[],
  fechaTentativa: '',
  ubicacion: '',
  presupuesto: 'por-definir',
  descripcion: '',
  aceptaPrivacidad: false,
  sitioWeb: '',
});

type FormState = ReturnType<typeof emptyForm>;

const inputClass =
  'mt-2 block w-full rounded-[var(--radius-md)] border border-border bg-secondary px-4 py-3 text-base text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none aria-[invalid=true]:border-destructive';

export default function QuoteForm({ units, services, origin, minDate }: Props) {
  const [form, setForm] = useState<FormState>(() => emptyForm(origin));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const openedAt = useRef(Date.now());
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const servicesByUnit = useMemo(() => {
    const map = new Map<string, QuoteService[]>();
    for (const s of services) map.set(s.unidad, [...(map.get(s.unidad) ?? []), s]);
    return map;
  }, [services]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as keyof FieldErrors]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const toggleUnit = (slug: string) => {
    setForm((f) => {
      const on = f.unidades.includes(slug);
      const unidades = on ? f.unidades.filter((u) => u !== slug) : [...f.unidades, slug];
      // Al quitar una unidad se quitan también sus servicios elegidos.
      const allowed = new Set(services.filter((s) => unidades.includes(s.unidad)).map((s) => s.id));
      return { ...f, unidades, servicios: f.servicios.filter((id) => allowed.has(id)) };
    });
    setErrors((e) => ({ ...e, unidades: undefined, servicios: undefined }));
  };

  const toggleService = (id: string) =>
    set('servicios', form.servicios.includes(id) ? form.servicios.filter((s) => s !== id) : [...form.servicios, id]);

  const focusFirstError = (errs: FieldErrors) => {
    const first = Object.keys(errs)[0];
    if (!first) return;
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus());
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (status.kind === 'sending') return;
    const elapsed = Date.now() - openedAt.current;
    // Validación de campos en el navegador; el control anti-bots (honeypot/tiempo) es solo del servidor.
    const local = validateQuote({ ...form, unidadOrigen: origin ?? '', tiempoLlenado: Number.MAX_SAFE_INTEGER });
    if (!local.ok && !local.spam) {
      setErrors(local.errors);
      setStatus({ kind: 'error', message: 'Revisa los campos marcados.' });
      focusFirstError(local.errors);
      return;
    }
    setStatus({ kind: 'sending' });
    // Quien llena muy rápido (p. ej. con autocompletar) espera lo que falte en vez de ser rechazado.
    if (elapsed < LIMITS.minFillMs) await new Promise((r) => setTimeout(r, LIMITS.minFillMs - elapsed + 100));
    const payload: QuoteInput = { ...form, unidadOrigen: origin ?? '', tiempoLlenado: Date.now() - openedAt.current };
    try {
      const res = await fetch('/api/cotizaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as { folio?: string; error?: string; fields?: FieldErrors };
      if (res.ok && data.folio) {
        setForm(emptyForm(origin)); // los datos personales no se quedan en memoria
        setErrors({});
        setStatus({ kind: 'done', folio: data.folio });
        requestAnimationFrame(() => resultRef.current?.focus());
        return;
      }
      if (data.fields) {
        setErrors(data.fields);
        focusFirstError(data.fields);
      }
      setStatus({ kind: 'error', message: data.error ?? 'No pudimos enviar tu solicitud. Inténtalo de nuevo.' });
    } catch {
      setStatus({ kind: 'error', message: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.' });
    }
  }

  if (status.kind === 'done') {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className="rounded-[var(--radius-lg)] border border-border bg-secondary p-8 focus:outline-none sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Solicitud recibida</p>
        <h2 className="mt-4 text-4xl sm:text-5xl">Tu folio es</h2>
        <p className="mt-4 font-display text-5xl font-bold tracking-wide text-primary sm:text-6xl" data-testid="quote-folio">
          {status.folio}
        </p>
        <p className="mt-6 max-w-xl text-lg text-muted-foreground">
          Guárdalo para dar seguimiento. Nuestro equipo revisará tu solicitud y te contactará al correo que nos dejaste.
        </p>
        <button
          type="button"
          className="btn-ghost mt-10"
          onClick={() => {
            openedAt.current = Date.now();
            setStatus({ kind: 'idle' });
          }}
        >
          Enviar otra solicitud
        </button>
      </div>
    );
  }

  const selectedUnits = units.filter((u) => form.unidades.includes(u.slug));
  const sending = status.kind === 'sending';

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-14" aria-busy={sending}>
      <Step number="1" title="¿Qué unidades necesitas?" hint="Puedes elegir varias.">
        <div role="group" aria-label="Unidades" aria-describedby={errors.unidades ? 'err-unidades' : undefined} className="flex flex-wrap gap-3">
          {units.map((u, i) => {
            const on = form.unidades.includes(u.slug);
            return (
              <button
                key={u.slug}
                type="button"
                data-unit={u.slug}
                data-field={i === 0 ? 'unidades' : undefined}
                aria-pressed={on}
                onClick={() => toggleUnit(u.slug)}
                className={`inline-flex min-h-12 items-center gap-2.5 rounded-[var(--radius-control)] border px-5 py-2.5 text-base font-medium transition-colors ${
                  on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-secondary text-foreground hover:border-primary'
                }`}
              >
                <span aria-hidden="true" className={`size-2.5 rounded-full ${on ? 'bg-primary-foreground' : 'bg-primary'}`} />
                {u.name}
              </button>
            );
          })}
        </div>
        <FieldError id="err-unidades" message={errors.unidades} />
      </Step>

      <Step number="2" title="Servicios" hint="Opcional. Si no ves el que buscas, descríbelo en el paso 4.">
        {selectedUnits.length === 0 ? (
          <p className="text-muted-foreground">Elige una unidad para ver sus servicios.</p>
        ) : (
          <div className="grid gap-8">
            {selectedUnits.map((u) => {
              const list = servicesByUnit.get(u.slug) ?? [];
              return (
                <fieldset key={u.slug} data-unit={u.slug} className="rounded-[var(--radius-lg)] border border-border bg-background/40 p-5 sm:p-6">
                  <legend className="px-2 font-display text-xl font-bold text-primary">{u.name}</legend>
                  {list.length === 0 ? (
                    <p className="text-muted-foreground">Aún no publicamos el catálogo de esta unidad. Cuéntanos lo que necesitas en la descripción.</p>
                  ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {list.map((s) => (
                        <li key={s.id}>
                          <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-border p-3 hover:border-primary has-[:checked]:border-primary">
                            <input
                              type="checkbox"
                              className="mt-1 size-5 accent-[var(--color-primary)]"
                              checked={form.servicios.includes(s.id)}
                              onChange={() => toggleService(s.id)}
                            />
                            <span>
                              <span className="block font-medium">{s.nombre}</span>
                              {s.precio && <span className="mt-1 block text-sm font-semibold text-primary">{s.precio}</span>}
                              {s.descripcion && <span className="mt-1 block text-sm text-muted-foreground">{s.descripcion}</span>}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  )}
                </fieldset>
              );
            })}
          </div>
        )}
        <FieldError id="err-servicios" message={errors.servicios} />
      </Step>

      <Step number="3" title="Tus datos">
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField label="Nombre completo" field="nombre" value={form.nombre} onChange={(v) => set('nombre', v)} error={errors.nombre} required autoComplete="name" maxLength={LIMITS.nombre.max} />
          <TextField label="Correo electrónico" field="email" type="email" value={form.email} onChange={(v) => set('email', v)} error={errors.email} required autoComplete="email" inputMode="email" maxLength={LIMITS.email.max} />
          <TextField label="Teléfono" field="telefono" type="tel" value={form.telefono} onChange={(v) => set('telefono', v)} error={errors.telefono} autoComplete="tel" inputMode="tel" maxLength={LIMITS.telefono.max} />
          <TextField label="Empresa u organización" field="empresa" value={form.empresa} onChange={(v) => set('empresa', v)} error={errors.empresa} autoComplete="organization" maxLength={LIMITS.empresa.max} />
        </div>
      </Step>

      <Step number="4" title="Tu proyecto">
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField label="Fecha tentativa" field="fechaTentativa" type="date" value={form.fechaTentativa} onChange={(v) => set('fechaTentativa', v)} error={errors.fechaTentativa} min={minDate} />
          <TextField label="Ciudad o lugar" field="ubicacion" value={form.ubicacion} onChange={(v) => set('ubicacion', v)} error={errors.ubicacion} autoComplete="address-level2" maxLength={LIMITS.ubicacion.max} />
          <SelectField label="Presupuesto aproximado" field="presupuesto" value={form.presupuesto} onChange={(v) => set('presupuesto', v)} error={errors.presupuesto} />
          <div className="sm:col-span-2">
            <TextArea label="Describe lo que necesitas" field="descripcion" value={form.descripcion} onChange={(v) => set('descripcion', v)} error={errors.descripcion} />
          </div>
        </div>
        {/* Honeypot anti-bots: invisible para personas y lectores de pantalla. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Sitio web
            <input type="text" tabIndex={-1} autoComplete="off" value={form.sitioWeb} onChange={(e) => set('sitioWeb', e.target.value)} />
          </label>
        </div>
      </Step>

      <div className="grid gap-6">
        <label className="flex cursor-pointer items-start gap-3 text-base">
          <input
            type="checkbox"
            data-field="aceptaPrivacidad"
            className="mt-1 size-5 accent-[var(--color-primary)]"
            checked={form.aceptaPrivacidad}
            onChange={(e) => set('aceptaPrivacidad', e.target.checked)}
            aria-invalid={!!errors.aceptaPrivacidad}
            aria-describedby={errors.aceptaPrivacidad ? 'err-aceptaPrivacidad' : undefined}
          />
          <span>Autorizo a Universo Shunam a usar estos datos únicamente para responder a mi solicitud de cotización.</span>
        </label>
        <FieldError id="err-aceptaPrivacidad" message={errors.aceptaPrivacidad} />

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <button type="submit" className="btn-primary min-h-12 disabled:opacity-60" disabled={sending}>
            {sending ? 'Enviando…' : 'Enviar solicitud'}
          </button>
          <p aria-live="polite" role={status.kind === 'error' ? 'alert' : undefined} className="text-destructive">
            {status.kind === 'error' ? status.message : ''}
          </p>
        </div>
      </div>
    </form>
  );
}

function Step({ number, title, hint, children }: { number: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Paso {number}</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">{title}</h2>
        {hint && <p className="mt-2 text-muted-foreground">{hint}</p>}
      </header>
      {children}
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-destructive">
      {message}
    </p>
  );
}

interface BaseField {
  label: string;
  field: keyof FieldErrors;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  required?: boolean;
}

function Label({ label, required, htmlFor }: { label: string; required?: boolean; htmlFor: string }) {
  return (
    <label htmlFor={htmlFor} className="block font-medium">
      {label}
      {required ? <span className="text-primary"> *</span> : <span className="text-sm font-normal text-muted-foreground"> (opcional)</span>}
    </label>
  );
}

function TextField({
  label, field, value, onChange, error, required, type = 'text', ...rest
}: BaseField & { type?: string; autoComplete?: string; inputMode?: 'email' | 'tel'; maxLength?: number; min?: string }) {
  const id = useId();
  return (
    <div>
      <Label label={label} required={required} htmlFor={id} />
      <input
        id={id}
        data-field={field}
        name={field}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={inputClass}
        {...rest}
      />
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

function TextArea({ label, field, value, onChange, error }: BaseField) {
  const id = useId();
  const count = value.trim().length;
  return (
    <div>
      <Label label={label} required htmlFor={id} />
      <textarea
        id={id}
        data-field={field}
        name={field}
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        maxLength={LIMITS.descripcion.max}
        aria-invalid={!!error}
        aria-describedby={`${id}-help${error ? ` ${id}-err` : ''}`}
        placeholder="Tipo de evento o proyecto, número de personas, entregables, referencias…"
        className={inputClass}
      />
      <p id={`${id}-help`} className="mt-2 text-sm text-muted-foreground">
        {count < LIMITS.descripcion.min ? `Mínimo ${LIMITS.descripcion.min} caracteres (${count}).` : `${count} / ${LIMITS.descripcion.max}`}
      </p>
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}

function SelectField({ label, field, value, onChange, error }: BaseField) {
  const id = useId();
  return (
    <div>
      <Label label={label} htmlFor={id} />
      <select id={id} data-field={field} name={field} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} className={inputClass}>
        {BUDGET_OPTIONS.map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </select>
      <FieldError id={`${id}-err`} message={error} />
    </div>
  );
}
