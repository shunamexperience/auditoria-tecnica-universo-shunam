// Animaciones compartidas de los prototipos del hero (GSAP + ScrollTrigger, ya en el proyecto).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Entrada del título: las palabras suben y la línea "se revela", como un rótulo de película. */
export function titleIn(el: HTMLElement, delay = 0.2) {
  const words = el.querySelectorAll('.w > span');
  if (reduced()) return gsap.timeline();
  return gsap.timeline({ delay }).from(words, { yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.08 });
}

/** Elementos con [data-in] aparecen después del título. */
export function restIn(root: HTMLElement, at = 0.7) {
  const els = root.querySelectorAll('[data-in]');
  if (reduced() || !els.length) return;
  gsap.from(els, { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: at });
}
