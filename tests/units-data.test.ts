// Datos fijos de las unidades confirmados en el documento "Grupo Shunam".
import { describe, expect, it } from 'vitest';
import { UNITS } from '../src/data/units';

describe('unidades del grupo', () => {
  it('conserva los años de inicio de la línea de tiempo', () => {
    const since = Object.fromEntries(UNITS.map((u) => [u.slug, u.since]));
    expect(since).toEqual({
      'foto-video': 2021,
      print: 2026,
      ajaw: 2024,
      leemba: 2026,
      experience: 2026,
      montarte: 2026,
    });
  });

  it('usa los nombres oficiales de cada empresa', () => {
    expect(UNITS.map((u) => u.fullName)).toEqual([
      'Shunam Fotografía y Video',
      'Shunam Print',
      'Ajaw Decórarte',
      'Leemba Efectos Especiales',
      'Shunam Experience',
      'Shunam Montarte',
    ]);
  });
});
