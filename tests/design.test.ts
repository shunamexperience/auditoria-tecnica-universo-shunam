// Editor de diseño (Fase 7.9): lectura tolerante, validación estricta y CSS seguro.
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_DESIGN,
  HOME_SECTIONS,
  contrastOnDark,
  designCss,
  designFontHref,
  parseDesign,
  sectionText,
  validateDesign,
} from '../src/lib/design/design';
import { validateOps } from '../src/lib/admin/edit';
import { buildOps } from '../src/lib/admin/draft';
import type { AdminData } from '../src/lib/admin/types';

describe('parseDesign', () => {
  it('sin nada guardado devuelve el diseño original', () => {
    expect(parseDesign(undefined)).toEqual(DEFAULT_DESIGN);
    expect(parseDesign('no es json')).toEqual(DEFAULT_DESIGN);
    expect(designCss(DEFAULT_DESIGN)).toBe('');
    expect(designFontHref(DEFAULT_DESIGN)).toBeNull();
  });

  it('ignora lo desconocido, acota tamaños y completa secciones que falten', () => {
    const d = parseDesign(
      JSON.stringify({
        fuenteTitulos: 'comic-sans',
        escalaTitulos: 9,
        colorPrincipal: 'red;}body{display:none',
        secciones: [{ id: 'cotizar', visible: false, titulo: '  Hola\nmundo ' }, { id: 'inventada' }, { id: 'cotizar' }],
      }),
    );
    expect(d.fuenteTitulos).toBe(DEFAULT_DESIGN.fuenteTitulos);
    expect(d.escalaTitulos).toBe(1.3);
    expect(d.colorPrincipal).toBe('');
    expect(d.secciones[0]).toEqual({ id: 'cotizar', visible: false, titulo: 'Hola mundo', subtitulo: '' });
    expect(d.secciones.map((s) => s.id).sort()).toEqual(HOME_SECTIONS.map((s) => s.id).sort());
  });
});

describe('validateDesign', () => {
  it('acepta un diseño completo y válido', () => {
    const input = { ...DEFAULT_DESIGN, fuenteTitulos: 'playfair', escalaTexto: 1.1, colorPrincipal: '#D9AD5B' };
    const r = validateDesign(input);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.design.colorPrincipal).toBe('#d9ad5b');
  });

  it('rechaza fuentes, colores, tamaños y secciones no válidos', () => {
    const bad = { ...DEFAULT_DESIGN, fuenteTexto: 'x', colorPrincipal: 'url(x)', escalaTitulos: 2, secciones: DEFAULT_DESIGN.secciones.slice(1) };
    const r = validateDesign(bad);
    expect(r.ok).toBe(false);
  });

  it('pasa por validateOps como operación "diseno"', () => {
    expect(validateOps({ ops: [{ tipo: 'diseno', diseno: DEFAULT_DESIGN }] }).ok).toBe(true);
    expect(validateOps({ ops: [{ tipo: 'diseno', diseno: { fuenteTitulos: 'x' } }] }).ok).toBe(false);
  });
});

describe('CSS y textos', () => {
  it('solo escribe valores de las listas y escala los tamaños', () => {
    const d = { ...DEFAULT_DESIGN, fuenteTitulos: 'playfair', fuenteTexto: 'inter', escalaTitulos: 1.2, colorPrincipal: '#ffffff' };
    const css = designCss(d);
    expect(css).toContain("--font-title:'Playfair Display'");
    expect(css).toContain("--font-sans:'Inter'");
    expect(css).toContain('--title-scale:1.2');
    expect(css).toContain('--color-primary:#ffffff;--color-primary-foreground:#12101f');
    expect(designFontHref(d)).toBe('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Inter:wght@400;500;600&display=swap');
  });

  it('el título vacío usa el original', () => {
    const d = parseDesign({ secciones: [{ id: 'trabajos', visible: true, titulo: 'Nuestros eventos' }] });
    expect(sectionText(d, 'trabajos', 'titulo', 'Trabajos recientes')).toBe('Nuestros eventos');
    expect(sectionText(d, 'linea', 'titulo', 'Todo comenzó con una cámara')).toBe('Todo comenzó con una cámara');
  });

  it('mide el contraste del color sobre el fondo oscuro', () => {
    expect(contrastOnDark('#ffffff')).toBeGreaterThan(15);
    expect(contrastOnDark('#202020')).toBeLessThan(4.5);
  });
});

describe('buildOps', () => {
  it('manda el diseño solo si cambió', () => {
    const base = { textos: [], unidades: [], servicios: [], ajustes: {}, logoGrupo: { url: '', propio: false }, diseno: DEFAULT_DESIGN } as AdminData;
    expect(buildOps(base, structuredClone(base))).toEqual([]);
    const changed = { ...base, diseno: { ...DEFAULT_DESIGN, escalaTexto: 1.1 } };
    expect(buildOps(base, changed)).toEqual([{ tipo: 'diseno', diseno: changed.diseno }]);
  });
});
