// Diseño editable del sitio (editor del modo edición, Fase 7.9): tipografías, tamaños, color
// principal y secciones de la portada (orden, visibilidad y títulos). Se guarda como JSON en la fila
// "diseno" de la colección Ajustes. Este archivo es puro (sin red ni DOM): lo usan el servidor, la
// página y el panel del navegador, y se prueba en tests/design.test.ts.
//
// Seguridad: el CSS que se genera solo contiene valores de listas cerradas (fuentes), números con
// rango y colores #rrggbb ya validados; ningún texto libre del dueño llega al CSS.

export const DESIGN_KEY = 'diseno';

export interface FontOption {
  id: string;
  label: string;
  /** Nombre de la familia en Google Fonts. */
  family: string;
  /** Pesos que se cargan (los títulos usan 700-800). */
  weights: string;
  fallback: string;
}

/** Tipografías para títulos. La primera es la de Ajaw (la que el sitio usa hoy). */
export const TITLE_FONTS: readonly FontOption[] = [
  { id: 'cinzel-decorative', label: 'Cinzel Decorative (Ajaw)', family: 'Cinzel Decorative', weights: '700', fallback: 'Georgia, serif' },
  { id: 'cinzel', label: 'Cinzel', family: 'Cinzel', weights: '600;700;800', fallback: 'Georgia, serif' },
  { id: 'playfair', label: 'Playfair Display', family: 'Playfair Display', weights: '700;800', fallback: 'Georgia, serif' },
  { id: 'cormorant', label: 'Cormorant Garamond', family: 'Cormorant Garamond', weights: '600;700', fallback: 'Georgia, serif' },
  { id: 'dm-serif', label: 'DM Serif Display', family: 'DM Serif Display', weights: '400', fallback: 'Georgia, serif' },
  { id: 'big-shoulders', label: 'Big Shoulders Display', family: 'Big Shoulders Display', weights: '700;800', fallback: 'system-ui, sans-serif' },
  { id: 'bebas', label: 'Bebas Neue', family: 'Bebas Neue', weights: '400', fallback: 'system-ui, sans-serif' },
  { id: 'montserrat', label: 'Montserrat', family: 'Montserrat', weights: '700;800', fallback: 'system-ui, sans-serif' },
  { id: 'poppins', label: 'Poppins', family: 'Poppins', weights: '600;700;800', fallback: 'system-ui, sans-serif' },
  { id: 'great-vibes', label: 'Great Vibes (manuscrita)', family: 'Great Vibes', weights: '400', fallback: 'cursive' },
];

/** Tipografías para textos y botones. La primera es la que el sitio usa hoy. */
export const TEXT_FONTS: readonly FontOption[] = [
  { id: 'hanken', label: 'Hanken Grotesk', family: 'Hanken Grotesk', weights: '400;500;600', fallback: 'system-ui, sans-serif' },
  { id: 'inter', label: 'Inter', family: 'Inter', weights: '400;500;600', fallback: 'system-ui, sans-serif' },
  { id: 'montserrat', label: 'Montserrat', family: 'Montserrat', weights: '400;500;600', fallback: 'system-ui, sans-serif' },
  { id: 'poppins', label: 'Poppins', family: 'Poppins', weights: '400;500;600', fallback: 'system-ui, sans-serif' },
  { id: 'lato', label: 'Lato', family: 'Lato', weights: '400;700', fallback: 'system-ui, sans-serif' },
  { id: 'nunito', label: 'Nunito', family: 'Nunito', weights: '400;600;700', fallback: 'system-ui, sans-serif' },
  { id: 'dm-sans', label: 'DM Sans', family: 'DM Sans', weights: '400;500;600', fallback: 'system-ui, sans-serif' },
  { id: 'lora', label: 'Lora (con remates)', family: 'Lora', weights: '400;500;600', fallback: 'Georgia, serif' },
];

export type SectionId = 'promos' | 'universo' | 'grupo' | 'unidades' | 'filosofia' | 'linea' | 'trabajos' | 'cotizar';

export interface SectionInfo {
  id: SectionId;
  label: string;
  /** Qué textos de la sección se editan aquí (los demás se editan en "Esta página"). */
  titulo: boolean;
  subtitulo: boolean;
  hint?: string;
}

/** Secciones de la portada en su orden original. */
export const HOME_SECTIONS: readonly SectionInfo[] = [
  { id: 'promos', label: 'Carrusel de promociones', titulo: false, subtitulo: false, hint: 'Sus textos y fotos se cambian en la pestaña Fotos → Promociones.' },
  { id: 'universo', label: 'Universo (logos en órbita)', titulo: false, subtitulo: false, hint: 'Su texto se cambia en "Esta página".' },
  { id: 'grupo', label: 'El grupo', titulo: false, subtitulo: false, hint: 'Su texto y su foto se cambian en "Esta página" y en Fotos.' },
  { id: 'unidades', label: 'Unidades', titulo: true, subtitulo: true },
  { id: 'filosofia', label: 'Filosofía', titulo: false, subtitulo: false, hint: 'Su texto se cambia en "Esta página".' },
  { id: 'linea', label: 'Línea del tiempo', titulo: true, subtitulo: false },
  { id: 'trabajos', label: 'Trabajos recientes', titulo: true, subtitulo: false },
  { id: 'cotizar', label: 'Invitación a cotizar', titulo: true, subtitulo: true },
];

export interface SectionSetting {
  id: SectionId;
  visible: boolean;
  /** '' = el texto original. */
  titulo: string;
  subtitulo: string;
}

export interface SiteDesign {
  fuenteTitulos: string;
  fuenteTexto: string;
  /** 0.8 a 1.3 (1 = tamaño original). */
  escalaTitulos: number;
  /** 0.9 a 1.2 (1 = tamaño original). */
  escalaTexto: number;
  /** '' = el lavanda original; si no, #rrggbb. Solo cambia las páginas generales (no las de unidad). */
  colorPrincipal: string;
  /** Orden = orden en la portada. */
  secciones: SectionSetting[];
}

export const DESIGN_LIMITS = { titulo: 120, subtitulo: 300 } as const;
export const TITLE_SCALE = { min: 0.8, max: 1.3 } as const;
export const TEXT_SCALE = { min: 0.9, max: 1.2 } as const;

export const DEFAULT_DESIGN: SiteDesign = {
  fuenteTitulos: TITLE_FONTS[0].id,
  fuenteTexto: TEXT_FONTS[0].id,
  escalaTitulos: 1,
  escalaTexto: 1,
  colorPrincipal: '',
  secciones: HOME_SECTIONS.map((s) => ({ id: s.id, visible: true, titulo: '', subtitulo: '' })),
};

const HEX_RE = /^#[0-9a-f]{6}$/i;
const sectionIds = new Set<string>(HOME_SECTIONS.map((s) => s.id));

function cleanText(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function clampStep(v: unknown, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : 1;
  return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
}

/**
 * Lee lo guardado (o cualquier cosa) y devuelve siempre un diseño válido: lo desconocido se ignora,
 * lo que falta toma el valor original y las secciones nuevas se agregan al final en su orden.
 */
export function parseDesign(raw: unknown): SiteDesign {
  let obj: Record<string, unknown> = {};
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) obj = parsed;
    } catch {
      obj = {};
    }
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  }
  const fuenteTitulos = TITLE_FONTS.some((f) => f.id === obj.fuenteTitulos) ? (obj.fuenteTitulos as string) : DEFAULT_DESIGN.fuenteTitulos;
  const fuenteTexto = TEXT_FONTS.some((f) => f.id === obj.fuenteTexto) ? (obj.fuenteTexto as string) : DEFAULT_DESIGN.fuenteTexto;
  const colorPrincipal = typeof obj.colorPrincipal === 'string' && HEX_RE.test(obj.colorPrincipal) ? obj.colorPrincipal.toLowerCase() : '';
  const seen = new Set<string>();
  const secciones: SectionSetting[] = [];
  for (const s of Array.isArray(obj.secciones) ? obj.secciones : []) {
    if (!s || typeof s !== 'object') continue;
    const r = s as Record<string, unknown>;
    if (typeof r.id !== 'string' || !sectionIds.has(r.id) || seen.has(r.id)) continue;
    seen.add(r.id);
    const info = HOME_SECTIONS.find((h) => h.id === r.id)!;
    secciones.push({
      id: info.id,
      visible: r.visible !== false,
      titulo: info.titulo ? cleanText(r.titulo, DESIGN_LIMITS.titulo) : '',
      subtitulo: info.subtitulo ? cleanText(r.subtitulo, DESIGN_LIMITS.subtitulo) : '',
    });
  }
  for (const h of HOME_SECTIONS) {
    if (!seen.has(h.id)) secciones.push({ id: h.id, visible: true, titulo: '', subtitulo: '' });
  }
  return {
    fuenteTitulos,
    fuenteTexto,
    escalaTitulos: clampStep(obj.escalaTitulos, TITLE_SCALE.min, TITLE_SCALE.max),
    escalaTexto: clampStep(obj.escalaTexto, TEXT_SCALE.min, TEXT_SCALE.max),
    colorPrincipal,
    secciones,
  };
}

/** Validación estricta de lo que manda el panel al guardar: lo inválido se rechaza con un mensaje. */
export function validateDesign(input: unknown): { ok: true; design: SiteDesign } | { ok: false; error: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, error: 'Diseño no válido' };
  const o = input as Record<string, unknown>;
  const errors: string[] = [];
  if (!TITLE_FONTS.some((f) => f.id === o.fuenteTitulos)) errors.push('Tipografía de títulos desconocida');
  if (!TEXT_FONTS.some((f) => f.id === o.fuenteTexto)) errors.push('Tipografía de textos desconocida');
  const num = (v: unknown, r: { min: number; max: number }) => typeof v === 'number' && Number.isFinite(v) && v >= r.min && v <= r.max;
  if (!num(o.escalaTitulos, TITLE_SCALE)) errors.push('Tamaño de títulos fuera de rango');
  if (!num(o.escalaTexto, TEXT_SCALE)) errors.push('Tamaño de textos fuera de rango');
  if (o.colorPrincipal !== '' && !(typeof o.colorPrincipal === 'string' && HEX_RE.test(o.colorPrincipal))) errors.push('Color principal no válido');
  if (!Array.isArray(o.secciones) || o.secciones.length !== HOME_SECTIONS.length) errors.push('Lista de secciones incompleta');
  else {
    const ids = new Set<string>();
    for (const s of o.secciones) {
      const r = (s ?? {}) as Record<string, unknown>;
      if (typeof r.id !== 'string' || !sectionIds.has(r.id) || ids.has(r.id)) {
        errors.push('Sección desconocida o repetida');
        break;
      }
      ids.add(r.id);
      if (typeof r.visible !== 'boolean') errors.push('Visibilidad de sección no válida');
      for (const [k, max] of [['titulo', DESIGN_LIMITS.titulo], ['subtitulo', DESIGN_LIMITS.subtitulo]] as const) {
        if (typeof r[k] !== 'string') errors.push(`Texto de sección no válido`);
        else if ((r[k] as string).trim().length > max) errors.push(`${k === 'titulo' ? 'Título' : 'Subtítulo'} de sección: máximo ${max} caracteres`);
      }
    }
  }
  if (errors.length) return { ok: false, error: [...new Set(errors)].slice(0, 4).join('. ') };
  return { ok: true, design: parseDesign(o) };
}

export function isDefaultDesign(d: SiteDesign): boolean {
  return JSON.stringify(d) === JSON.stringify(DEFAULT_DESIGN);
}

const fontById = (list: readonly FontOption[], id: string) => list.find((f) => f.id === id) ?? list[0];

/** Hoja de Google Fonts para las tipografías elegidas; null si son las originales (ya cargadas). */
export function designFontHref(d: SiteDesign): string | null {
  const fams = [fontById(TITLE_FONTS, d.fuenteTitulos), fontById(TEXT_FONTS, d.fuenteTexto)].filter(
    (f, i) => !(i === 0 ? f.id === TITLE_FONTS[0].id : f.id === TEXT_FONTS[0].id),
  );
  if (fams.length === 0) return null;
  const q = [...new Map(fams.map((f) => [f.family, f])).values()]
    .map((f) => `family=${f.family.replace(/ /g, '+')}:wght@${f.weights}`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${q}&display=swap`;
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Contraste del color contra el fondo oscuro del sitio (#0c0c1a): se recomienda 4.5 o más. */
export function contrastOnDark(hex: string): number {
  if (!HEX_RE.test(hex)) return 0;
  return (luminance(hex) + 0.05) / (luminance('#0c0c1a') + 0.05);
}

// Tamaños originales de Tailwind (rem) que usan los textos del sitio.
const TEXT_SIZES: Record<string, number> = { sm: 0.875, base: 1, lg: 1.125, xl: 1.25 };
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** CSS que aplica el diseño. Vacío si todo está como el original. */
export function designCss(d: SiteDesign): string {
  const rules: string[] = [];
  const root: string[] = [];
  if (d.fuenteTitulos !== DEFAULT_DESIGN.fuenteTitulos) {
    const f = fontById(TITLE_FONTS, d.fuenteTitulos);
    root.push(`--font-title:'${f.family}',${f.fallback}`);
    rules.push(`h1,h2,h3,.font-title{font-synthesis:none}`);
  }
  if (d.fuenteTexto !== DEFAULT_DESIGN.fuenteTexto) {
    const f = fontById(TEXT_FONTS, d.fuenteTexto);
    root.push(`--font-sans:'${f.family}',${f.fallback}`);
  }
  if (d.escalaTitulos !== 1) {
    // Los títulos (h1-h3) calculan sus tamaños con esta variable (global.css).
    root.push(`--title-scale:${d.escalaTitulos}`);
  }
  if (d.escalaTexto !== 1) {
    for (const [k, v] of Object.entries(TEXT_SIZES)) root.push(`--text-${k}:${r3(v * d.escalaTexto)}rem`);
    rules.push(`body{font-size:${r3(1.0625 * d.escalaTexto)}rem}`);
  }
  if (root.length) rules.unshift(`:root{${root.join(';')}}`);
  if (d.colorPrincipal) {
    const fg = luminance(d.colorPrincipal) > 0.35 ? '#12101f' : '#ffffff';
    rules.push(`:root:not([data-unit]){--color-primary:${d.colorPrincipal};--color-primary-foreground:${fg}}`);
  }
  return rules.join('\n');
}

const NUM = ['Cero', 'Una', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez'];

/** Textos originales de las secciones (los que se ven si el dueño deja el campo vacío). */
export function sectionDefaults(unitCount: number): Record<string, string> {
  return {
    'unidades.titulo': `${NUM[unitCount] ?? unitCount} unidades`,
    'unidades.subtitulo': 'Cada empresa tiene su propio color, personalidad y especialidad, pero todas forman parte de una misma identidad',
    'linea.titulo': 'Todo comenzó con una cámara',
    'trabajos.titulo': 'Trabajos recientes',
    'cotizar.titulo': 'Una sola cotización para todo tu proyecto',
    'cotizar.subtitulo': 'Combina servicios de varias unidades en una misma solicitud y recibe un folio para darle seguimiento',
  };
}

/** Título o subtítulo de una sección: el del dueño o, si lo dejó vacío, el original. */
export function sectionText(d: SiteDesign, id: SectionId, key: 'titulo' | 'subtitulo', fallback: string): string {
  const s = d.secciones.find((x) => x.id === id);
  return (s && s[key]) || fallback;
}
