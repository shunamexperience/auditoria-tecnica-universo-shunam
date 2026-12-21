import { describe, expect, it, vi } from 'vitest';

// La capa CMS real no se carga en pruebas unitarias: solo se prueban las funciones puras.
vi.mock('../src/wix/cms/items', () => ({ queryItems: vi.fn() }));

import { mergeUnit } from '../src/lib/content/units';
import { toSiteText } from '../src/lib/content/texts';
import { UNITS } from '../src/data/units';

const base = UNITS[0];

describe('mergeUnit', () => {
  it('sin fila del CMS conserva el respaldo', () => {
    expect(mergeUnit(base, undefined)).toBe(base);
  });
  it('usa los valores del CMS y respalda los vacíos', () => {
    const u = mergeUnit(base, { nombre: ' Foto ', resumen: '', imagen: 'https://static.wixstatic.com/media/x~mv2.png' });
    expect(u.name).toBe('Foto');
    expect(u.summary).toBe(base.summary);
    expect(u.fullName).toBe(base.fullName);
    expect(u.image).toBe('https://static.wixstatic.com/media/x~mv2.png');
    expect(u.slug).toBe(base.slug); // el slug nunca lo cambia el CMS
  });
});

describe('toSiteText', () => {
  it('separa párrafos por líneas en blanco', () => {
    const t = toSiteText({ clave: 'nosotros-historia', titulo: ' Hola ', cuerpo: 'Uno.\n\n  Dos.\n\n\n' });
    expect(t).toEqual({ clave: 'nosotros-historia', titulo: 'Hola', parrafos: ['Uno.', 'Dos.'], imagen: null });
  });
});

import { findBySlug, routeSlug, slugCandidates } from '../src/lib/routing/slug';
describe('slugs con acentos', () => {
  it('decodifica y tolera entradas raras', () => {
    expect(routeSlug('se%C3%B1al%C3%A9tica')).toBe('señalética');
    expect(routeSlug('100%')).toBe('100%');
    expect(routeSlug(undefined)).toBe('');
  });
  it('prueba NFD primero y NFC después; una variante si no hay acentos', () => {
    const [nfd, nfc] = slugCandidates('se%C3%B1al%C3%A9tica');
    expect(nfd).toBe('señalética'.normalize('NFD'));
    expect(nfc).toBe('señalética'.normalize('NFC'));
    expect(slugCandidates('boda-en-hacienda')).toEqual(['boda-en-hacienda']);
  });
  it('encuentra el registro guardado en NFD desde una URL en NFC', async () => {
    const stored = 'cabina-360-en-xv-años'.normalize('NFD');
    const found = await findBySlug(encodeURIComponent('cabina-360-en-xv-años'.normalize('NFC')), async (s) => (s === stored ? { s } : null));
    expect(found).toEqual({ s: stored });
  });
});
