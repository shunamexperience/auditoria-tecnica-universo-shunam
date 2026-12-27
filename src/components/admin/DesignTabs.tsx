// Editor de diseño del modo edición (Fase 7.9): pestañas "Diseño" (tipografías, tamaños y color
// principal) y "Secciones" (orden, visibilidad y títulos de la portada). Todo cambio se ve al momento
// en la página abierta (lib/design/preview.ts) y queda en el borrador hasta "Guardar".
import { useEffect, useState } from 'react';
import {
  DEFAULT_DESIGN,
  DESIGN_LIMITS,
  HOME_SECTIONS,
  TEXT_FONTS,
  TEXT_SCALE,
  TITLE_FONTS,
  TITLE_SCALE,
  contrastOnDark,
  type FontOption,
  type SiteDesign,
} from '../../lib/design/design';
import { applyDesignPreview, focusSection } from '../../lib/design/preview';
import type { AdminData } from '../../lib/admin/types';

type SetFn = (fn: (d: AdminData) => AdminData) => void;

const input =
  'mt-1 w-full rounded-md border border-border bg-background px-3 py-2.5 text-base text-foreground focus:border-primary focus:outline-none';
const small = 'rounded-md border border-border px-3 py-2 text-sm text-foreground hover:border-primary disabled:opacity-40';

/** Colores sugeridos (el primero es el lavanda original; los demás, los de cada unidad aclarados). */
const SWATCHES: { label: string; value: string }[] = [
  { label: 'Lavanda (original)', value: '' },
  { label: 'Dorado', value: '#d9ad5b' },
  { label: 'Verde', value: '#6cc070' },
  { label: 'Rosa', value: '#ee8fa9' },
  { label: 'Azul', value: '#64b5f6' },
  { label: 'Morado', value: '#ce93d8' },
  { label: 'Blanco', value: '#f5f3ff' },
];

/** Aplica la vista previa cada vez que cambia el diseño del borrador. */
export function useDesignPreview(design: SiteDesign | undefined) {
  useEffect(() => {
    if (design) applyDesignPreview(design);
  }, [design]);
}

function setDesign(set: SetFn, fn: (d: SiteDesign) => SiteDesign) {
  set((data) => ({ ...data, diseno: fn(data.diseno) }));
}

function FontPicker(props: { label: string; fonts: readonly FontOption[]; value: string; onChange: (id: string) => void; sample: string }) {
  return (
    <fieldset className="mt-5">
      <legend className="text-sm text-muted-foreground">{props.label}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup">
        {props.fonts.map((f) => {
          const on = f.id === props.value;
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => props.onChange(f.id)}
              className={`rounded-lg border px-3 py-2.5 text-left transition ${on ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/60'}`}
            >
              <span className="block truncate text-xl leading-tight text-foreground" style={{ fontFamily: `'${f.family}', ${f.fallback}` }}>
                {props.sample}
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">{f.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Scale(props: { label: string; value: number; range: { min: number; max: number }; onChange: (v: number) => void }) {
  const pct = Math.round(props.value * 100);
  return (
    <label className="mt-5 block">
      <span className="flex items-center justify-between text-sm text-muted-foreground">
        {props.label}
        <span className="font-semibold text-foreground">{pct}%</span>
      </span>
      <input
        type="range"
        className="mt-2 w-full accent-[var(--color-primary)]"
        min={props.range.min}
        max={props.range.max}
        step={0.05}
        value={props.value}
        onChange={(e) => props.onChange(Math.round(Number(e.target.value) * 100) / 100)}
        aria-valuetext={`${pct}%`}
      />
    </label>
  );
}

// Carga una vez las tipografías del catálogo para que las muestras del panel se vean con su letra.
let catalogLoaded = false;
function loadCatalogFonts() {
  if (catalogLoaded) return;
  catalogLoaded = true;
  const fams = [...new Map([...TITLE_FONTS, ...TEXT_FONTS].map((f) => [f.family, f])).values()];
  const q = fams.map((f) => `family=${f.family.replace(/ /g, '+')}:wght@${f.weights}`).join('&');
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?${q}&display=swap`;
  document.head.appendChild(link);
}

export function DesignTab({ draft, set }: { draft: AdminData; set: SetFn }) {
  const d = draft.diseno;
  useEffect(loadCatalogFonts, []);
  const [hex, setHex] = useState(d.colorPrincipal);
  useEffect(() => setHex(d.colorPrincipal), [d.colorPrincipal]);
  const contrast = d.colorPrincipal ? contrastOnDark(d.colorPrincipal) : 0;
  const customColor = /^#[0-9a-f]{6}$/i.test(hex);

  return (
    <div>
      <p className="mt-4 text-sm text-muted-foreground">
        Los cambios se ven al momento en la página. Toca <strong>Guardar</strong> en la barra de abajo para publicarlos.
      </p>

      <FontPicker
        label="Tipografía de los títulos"
        fonts={TITLE_FONTS}
        value={d.fuenteTitulos}
        sample="Enaltecemos"
        onChange={(id) => setDesign(set, (x) => ({ ...x, fuenteTitulos: id }))}
      />
      <FontPicker
        label="Tipografía de los textos y botones"
        fonts={TEXT_FONTS}
        value={d.fuenteTexto}
        sample="Cotiza tu evento"
        onChange={(id) => setDesign(set, (x) => ({ ...x, fuenteTexto: id }))}
      />

      <Scale label="Tamaño de los títulos" value={d.escalaTitulos} range={TITLE_SCALE} onChange={(v) => setDesign(set, (x) => ({ ...x, escalaTitulos: v }))} />
      <Scale label="Tamaño de los textos" value={d.escalaTexto} range={TEXT_SCALE} onChange={(v) => setDesign(set, (x) => ({ ...x, escalaTexto: v }))} />

      <fieldset className="mt-6">
        <legend className="text-sm text-muted-foreground">Color principal (botones, enlaces y detalles de las páginas generales)</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SWATCHES.map((s) => {
            const on = d.colorPrincipal === s.value;
            return (
              <button
                key={s.label}
                type="button"
                title={s.label}
                aria-label={s.label}
                aria-pressed={on}
                onClick={() => setDesign(set, (x) => ({ ...x, colorPrincipal: s.value }))}
                className={`h-10 w-10 rounded-full border-2 ${on ? 'border-foreground' : 'border-transparent'}`}
                style={{ background: s.value || 'hsl(252 92% 78%)' }}
              />
            );
          })}
        </div>
        <label className="mt-3 flex items-center gap-3">
          <input
            type="color"
            className="h-10 w-14 cursor-pointer rounded border border-border bg-transparent"
            value={customColor ? hex : '#a99bfa'}
            onChange={(e) => setDesign(set, (x) => ({ ...x, colorPrincipal: e.target.value.toLowerCase() }))}
            aria-label="Elegir otro color"
          />
          <input
            className={`${input} !mt-0 font-mono`}
            value={hex}
            placeholder="#a99bfa"
            maxLength={7}
            onChange={(e) => {
              const v = e.target.value.trim();
              setHex(v);
              if (v === '' || /^#[0-9a-f]{6}$/i.test(v)) setDesign(set, (x) => ({ ...x, colorPrincipal: v.toLowerCase() }));
            }}
            aria-label="Código del color (#rrggbb)"
          />
        </label>
        {d.colorPrincipal && contrast < 4.5 && (
          <p className="mt-2 text-sm text-destructive">Este color es muy oscuro: los enlaces y títulos pequeños se leerán mal sobre el fondo negro. Elige uno más claro.</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Las páginas de cada unidad conservan siempre su propio color.</p>
      </fieldset>

      <button type="button" className={`${small} mt-8`} onClick={() => setDesign(set, (x) => ({ ...DEFAULT_DESIGN, secciones: x.secciones }))}>
        Volver a las tipografías, tamaños y color originales
      </button>
    </div>
  );
}

export function SectionsTab({ draft, set, onHome }: { draft: AdminData; set: SetFn; onHome: boolean }) {
  const list = draft.diseno.secciones;
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => () => focusSection(null), []);

  const move = (i: number, dir: -1 | 1) =>
    setDesign(set, (x) => {
      const s = [...x.secciones];
      const j = i + dir;
      if (j < 0 || j >= s.length) return x;
      [s[i], s[j]] = [s[j], s[i]];
      return { ...x, secciones: s };
    });
  const patch = (id: string, p: Partial<SiteDesign['secciones'][number]>) =>
    setDesign(set, (x) => ({ ...x, secciones: x.secciones.map((s) => (s.id === id ? { ...s, ...p } : s)) }));

  return (
    <div>
      <p className="mt-4 text-sm text-muted-foreground">
        Secciones de la portada en el orden en que se ven. Muévelas con las flechas, ocúltalas con el ojo y cambia sus títulos.
        {!onHome && ' Abre la portada para ver los cambios en vivo (también puedes editarlos desde aquí).'}
      </p>
      <ol className="mt-4 space-y-2">
        {list.map((s, i) => {
          const info = HOME_SECTIONS.find((h) => h.id === s.id)!;
          const expanded = open === s.id;
          return (
            <li key={s.id} className={`rounded-lg border ${expanded ? 'border-primary' : 'border-border'} ${s.visible ? '' : 'opacity-60'}`}>
              <div className="flex items-center gap-1.5 px-2 py-2">
                <span className="w-6 text-center text-sm text-muted-foreground">{i + 1}</span>
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate rounded px-2 py-1.5 text-left text-sm font-semibold text-foreground hover:bg-secondary"
                  aria-expanded={expanded}
                  onClick={() => {
                    const next = expanded ? null : s.id;
                    setOpen(next);
                    if (onHome) focusSection(next);
                  }}
                >
                  {info.label}
                  {!s.visible && <span className="ml-2 text-xs font-normal text-muted-foreground">(oculta)</span>}
                </button>
                <button type="button" className={small} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${info.label}`}>
                  ↑
                </button>
                <button type="button" className={small} onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Bajar ${info.label}`}>
                  ↓
                </button>
                <button
                  type="button"
                  className={small}
                  aria-pressed={!s.visible}
                  aria-label={s.visible ? `Ocultar ${info.label}` : `Mostrar ${info.label}`}
                  title={s.visible ? 'Ocultar' : 'Mostrar'}
                  onClick={() => patch(s.id, { visible: !s.visible })}
                >
                  {s.visible ? (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 5.4-1.6" />
                    </svg>
                  )}
                </button>
              </div>
              {expanded && (
                <div className="border-t border-border px-3 pb-4">
                  {info.titulo && (
                    <label className="mt-3 block">
                      <span className="text-sm text-muted-foreground">Título (vacío = el original)</span>
                      <input className={input} value={s.titulo} maxLength={DESIGN_LIMITS.titulo} onChange={(e) => patch(s.id, { titulo: e.target.value })} />
                    </label>
                  )}
                  {info.subtitulo && (
                    <label className="mt-3 block">
                      <span className="text-sm text-muted-foreground">Subtítulo (vacío = el original)</span>
                      <textarea className={input} rows={3} value={s.subtitulo} maxLength={DESIGN_LIMITS.subtitulo} onChange={(e) => patch(s.id, { subtitulo: e.target.value })} />
                    </label>
                  )}
                  {info.hint && <p className="mt-3 text-sm text-muted-foreground">{info.hint}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className={`${small} mt-6`} onClick={() => setDesign(set, (x) => ({ ...x, secciones: DEFAULT_DESIGN.secciones }))}>
        Volver al orden y títulos originales
      </button>
    </div>
  );
}
