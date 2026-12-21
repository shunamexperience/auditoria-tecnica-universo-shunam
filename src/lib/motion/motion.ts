// Movimiento del portal: desplazamiento suave (Lenis) sincronizado con GSAP ScrollTrigger y
// revelado de bloques marcados con data-reveal. Mejora progresiva: sin JavaScript o con
// "reducir movimiento" activado, el sitio se ve y se desplaza de forma nativa.
//
// Marcado:
//   data-reveal                → el bloque aparece al entrar en pantalla (sube y se aclara).
//   data-reveal-group          → sus hijos directos aparecen uno tras otro.
//   data-lenis-prevent         → contenedor con scroll propio (menú móvil, diálogos).
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function startSmoothScroll(): Lenis {
  const lenis = new Lenis({ autoRaf: false, anchors: { offset: -128 }, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

function revealBlocks(root: ParentNode = document) {
  const singles = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
  const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-group]'));

  singles.forEach((el) => {
    gsap.fromTo(
      el,
      { autoAlpha: 0, y: 48 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 1.1,
        ease: 'power3.out',
        // Solo se limpia la transformación: la visibilidad en línea debe quedarse, porque la regla
        // CSS inicial (.motion-ok [data-reveal]) volvería a ocultar el bloque.
        clearProps: 'transform',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      },
    );
  });

  groups.forEach((group) => {
    const items = Array.from(group.children) as HTMLElement[];
    gsap.fromTo(
      items,
      { autoAlpha: 0, y: 56 },
      {
        autoAlpha: 1,
        y: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.09,
        // Solo se limpia la transformación: la visibilidad en línea debe quedarse, porque la regla
        // CSS inicial (.motion-ok [data-reveal]) volvería a ocultar el bloque.
        clearProps: 'transform',
        scrollTrigger: { trigger: group, start: 'top 85%', once: true },
      },
    );
  });
}

let started = false;

export function initMotion() {
  if (started) return;
  started = true;
  const html = document.documentElement;
  if (prefersReducedMotion()) {
    html.classList.remove('motion-ok');
    return;
  }
  startSmoothScroll();
  revealBlocks();
  // Las islas de React (imágenes, galería) pueden cambiar la altura después de la carga.
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}
