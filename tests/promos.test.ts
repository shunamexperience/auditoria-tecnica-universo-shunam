import { describe, expect, it } from 'vitest';
import { safePromoLink } from '../src/lib/content/promo-link';
import { validateFotoOp, validatePromoTextos } from '../src/lib/admin/images';

const ID = '3f1c2b9a-1d2e-4f5a-9b8c-7d6e5f4a3b2c';
const REF = 'wix:image://v1/2de5ac_abc~mv2.jpg/promo.jpg#originWidth=2400&originHeight=1350';

describe('enlace del botón de una promoción', () => {
  it('acepta páginas del sitio y direcciones https', () => {
    expect(safePromoLink('/cotizar')).toBe('/cotizar');
    expect(safePromoLink('/cotizar?unidad=ajaw')).toBe('/cotizar?unidad=ajaw');
    expect(safePromoLink('https://wa.me/529841699995')).toBe('https://wa.me/529841699995');
  });
  it('rechaza enlaces peligrosos o incompletos', () => {
    for (const bad of ['javascript:alert(1)', 'http://ejemplo.com', '//evil.com', 'cotizar', ' ', 'data:text/html,x']) expect(safePromoLink(bad)).toBe('');
  });
});

describe('textos de una promoción', () => {
  it('pide título y recorta textos largos', () => {
    expect(validatePromoTextos({ titulo: '  ' }).ok).toBe(false);
    const r = validatePromoTextos({ titulo: 'x'.repeat(200), texto: 'Hola', boton: 'Cotizar', enlace: '/cotizar' });
    expect(r.ok && r.textos.titulo.length).toBe(90);
  });
  it('avisa si el enlace no es válido', () => {
    expect(validatePromoTextos({ titulo: 'Promo', enlace: 'javascript:alert(1)' })).toEqual({
      ok: false,
      error: 'El enlace debe empezar con "/" (una página del sitio) o con "https://".',
    });
  });
});

describe('operaciones del banner', () => {
  it('crear exige foto de Wix y título', () => {
    expect(validateFotoOp({ tipo: 'promo-crear', ref: REF, textos: { titulo: 'XV años' } }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'promo-crear', ref: 'https://x.com/a.jpg', textos: { titulo: 'XV años' } }).ok).toBe(false);
  });
  it('valida ids, visibilidad y orden', () => {
    expect(validateFotoOp({ tipo: 'promo-visible', id: ID, activo: false }).ok).toBe(true);
    expect(validateFotoOp({ tipo: 'promo-visible', id: ID, activo: 'no' }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'promo-borrar', id: '../x' }).ok).toBe(false);
    expect(validateFotoOp({ tipo: 'promo-orden', ids: [ID, ID] }).ok).toBe(false);
  });
});
