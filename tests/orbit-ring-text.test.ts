import { describe, expect, it } from 'vitest';
import { ringFontSize, ringGeometry } from '../src/lib/orbit/ringText';
import { ORBIT_SERVICES, servicesLine } from '../src/data/orbitServices';

describe('texto curvo de los anillos', () => {
  it('nunca usa letra de menos de 12px ni de más de 15px', () => {
    expect(ringFontSize(300)).toBe(12);
    expect(ringFontSize(736)).toBeCloseTo(13.98, 1);
    expect(ringFontSize(2000)).toBe(15);
  });

  it('deja el texto por dentro de la línea del anillo', () => {
    const g = ringGeometry(200, 12, 44);
    expect(g.r).toBeLessThan(100);
    expect(g.r + 12 * 0.72).toBeLessThanOrEqual(100);
  });

  it('deja libre el espacio del logo a ambos lados', () => {
    const g = ringGeometry(400, 12, 44);
    expect(g.gap).toBeGreaterThan(44 * 1.45 / 2);
    expect(g.available).toBeCloseTo(2 * Math.PI * g.r - 2 * g.gap, 5);
  });

  it('nunca da un espacio negativo en anillos muy chicos', () => {
    expect(ringGeometry(20, 12, 44).available).toBe(0);
  });

  it('tiene tres servicios por unidad, separados con •', () => {
    for (const list of Object.values(ORBIT_SERVICES)) expect(list).toHaveLength(3);
    expect(servicesLine(ORBIT_SERVICES['foto-video'])).toBe('Bodas • XV años • Eventos');
  });
});
