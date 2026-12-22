// Geometría del texto curvo de cada anillo del universo de logos. Sin dependencias del navegador:
// el servidor la usa con un tamaño supuesto (para que sin JS ya se vea) y el navegador la recalcula
// con el tamaño real.

/** Tamaño de letra en px según el ancho del universo: nunca menos de 12px (celular), hasta 15px. */
export function ringFontSize(orbitWidth: number): number {
  return Math.min(15, Math.max(12, orbitWidth * 0.019));
}

export interface RingGeometry {
  /** Lado del viewBox (en px reales del anillo). */
  size: number;
  /** Radio de la línea base del texto: justo por dentro de la línea del anillo. */
  r: number;
  /** Trazo del círculo, en sentido horario desde el logo (las 3 en punto del anillo). */
  d: string;
  /** Espacio libre a cada lado del logo, a lo largo del anillo. */
  gap: number;
  /** Largo máximo que puede ocupar el texto sin acercarse al logo. */
  available: number;
  fontSize: number;
}

/**
 * @param ringWidth diámetro del anillo en px
 * @param fontSize  tamaño de letra en px
 * @param planet    diámetro del logo en px
 */
export function ringGeometry(ringWidth: number, fontSize: number, planet: number): RingGeometry {
  const size = ringWidth;
  const c = size / 2;
  // Con el trazo horario, las letras crecen hacia afuera desde la línea base: así quedan pegadas
  // por dentro de la línea del anillo sin taparla.
  const r = Math.max(1, c - fontSize * 0.78 - 2);
  const d = `M ${c + r} ${c} A ${r} ${r} 0 1 1 ${c - r} ${c} A ${r} ${r} 0 1 1 ${c + r} ${c}`;
  // El logo crece 1.45 veces al enfocarlo: el espacio libre lo cubre de sobra.
  const gap = planet * 0.78 + 8;
  const available = Math.max(0, 2 * Math.PI * r - 2 * gap);
  return { size, r, d, gap, available, fontSize };
}
