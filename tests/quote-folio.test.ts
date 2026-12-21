import { describe, expect, it } from 'vitest';
import { FOLIO_RE, folioDatePart, generateFolio, randomSuffix, FOLIO_ALPHABET } from '../src/lib/quote/folio';
import { resolveServices, type QuoteService } from '../src/lib/quote/services';

describe('folio', () => {
  it('tiene el formato US-AAMMDD-XXXXXX', () => {
    for (let i = 0; i < 200; i++) expect(generateFolio()).toMatch(FOLIO_RE);
  });
  it('usa la fecha de Cancún', () => {
    // 2026-12-22 03:00 UTC = 2026-12-21 22:00 en Cancún (UTC-5)
    expect(folioDatePart(new Date('2026-12-22T03:00:00Z'))).toBe('261221');
  });
  it('descarta bytes que sesgarían el alfabeto', () => {
    const bytes = [255, 250, 240, 0, 1, 2, 3, 29];
    const fake = (n: number) => Uint8Array.from({ length: n }, (_, i) => bytes[i % bytes.length]);
    expect(randomSuffix(5, fake)).toBe(FOLIO_ALPHABET[0] + FOLIO_ALPHABET[1] + FOLIO_ALPHABET[2] + FOLIO_ALPHABET[3] + FOLIO_ALPHABET[29]);
  });
  it('usa todo el alfabeto (sin sesgo evidente)', () => {
    const seen = new Set(Array.from({ length: 2000 }, () => randomSuffix()).join(''));
    expect(seen.size).toBe(FOLIO_ALPHABET.length);
  });
});

describe('resolveServices', () => {
  const catalog: QuoteService[] = [
    { id: 'a1', nombre: 'Boda', descripcion: '', unidad: 'foto-video', precio: '' },
    { id: 'b2', nombre: 'Lona', descripcion: '', unidad: 'print', precio: '' },
  ];
  const name = (s: string) => s.toUpperCase();
  it('resuelve etiquetas con unidad', () => {
    expect(resolveServices(['a1'], catalog, ['foto-video'], name)).toEqual({ ok: true, labels: ['FOTO-VIDEO: Boda'] });
  });
  it('rechaza ids desconocidos o de unidades no elegidas', () => {
    expect(resolveServices(['zz'], catalog, ['foto-video'], name).ok).toBe(false);
    expect(resolveServices(['b2'], catalog, ['foto-video'], name).ok).toBe(false);
  });
});
