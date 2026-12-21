import { describe, expect, it } from 'vitest';
import { validateQuote, type QuoteInput } from '../src/lib/quote/schema';

const NOW = new Date('2026-12-21T15:00:00Z');
const valid = (over: Partial<QuoteInput> = {}): QuoteInput => ({
  nombre: 'Ana López',
  email: 'ana@ejemplo.com',
  telefono: '+52 (998) 123-4567',
  empresa: '',
  unidades: ['foto-video', 'print'],
  servicios: [],
  fechaTentativa: '2027-03-10',
  ubicacion: 'Cancún',
  presupuesto: '10k-30k',
  descripcion: 'Boda de 150 personas con foto, video e impresión de álbum.',
  unidadOrigen: 'print',
  aceptaPrivacidad: true,
  sitioWeb: '',
  tiempoLlenado: 20000,
  ...over,
});

describe('validateQuote', () => {
  it('acepta una solicitud válida y normaliza', () => {
    const r = validateQuote(valid({ email: '  ANA@Ejemplo.com ', nombre: '  Ana   López ' }), NOW);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.email).toBe('ana@ejemplo.com');
      expect(r.value.nombre).toBe('Ana López');
      expect(r.value.unidadOrigen).toBe('print');
    }
  });

  it('campos opcionales vacíos son válidos', () => {
    const r = validateQuote(valid({ telefono: '', fechaTentativa: '', ubicacion: '', presupuesto: '' }), NOW);
    expect(r.ok && r.value.presupuesto).toBe('por-definir');
    expect(r.ok && r.value.fechaTentativa).toBeNull();
  });

  it.each([
    ['nombre', { nombre: 'A' }],
    ['email', { email: 'no-es-correo' }],
    ['telefono', { telefono: '12ab' }],
    ['telefono', { telefono: '123' }],
    ['unidades', { unidades: [] }],
    ['unidades', { unidades: ['inventada'] }],
    ['servicios', { servicios: ['<script>'] }],
    ['fechaTentativa', { fechaTentativa: '2026-12-20' }],
    ['fechaTentativa', { fechaTentativa: '2026-02-30' }],
    ['fechaTentativa', { fechaTentativa: '2031-01-01' }],
    ['presupuesto', { presupuesto: 'millones' }],
    ['descripcion', { descripcion: 'corto' }],
    ['descripcion', { descripcion: 'x'.repeat(3001) }],
    ['aceptaPrivacidad', { aceptaPrivacidad: false }],
  ] as const)('rechaza %s inválido', (field, over) => {
    const r = validateQuote(valid(over as Partial<QuoteInput>), NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toHaveProperty(field);
  });

  it('detecta bots por honeypot y por envío demasiado rápido', () => {
    expect(validateQuote(valid({ sitioWeb: 'http://spam' }), NOW)).toMatchObject({ ok: false, spam: true });
    expect(validateQuote(valid({ tiempoLlenado: 500 }), NOW)).toMatchObject({ ok: false, spam: true });
  });

  it('ignora unidadOrigen no válida y duplica nada', () => {
    const r = validateQuote(valid({ unidadOrigen: 'x', unidades: ['ajaw', 'ajaw'] }), NOW);
    expect(r.ok && r.value.unidadOrigen).toBeNull();
    expect(r.ok && r.value.unidades).toEqual(['ajaw']);
  });

  it('tolera entradas que no son objeto', () => {
    expect(validateQuote(null, NOW).ok).toBe(false);
    expect(validateQuote('hola', NOW).ok).toBe(false);
  });
});
