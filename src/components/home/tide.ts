// Portada Marea: desvanecido en los bordes de la pantalla y ondas que siguen a la unidad en pantalla.
// Solo escribe opacity y transform. Sin JavaScript (o con "reducir movimiento") todo queda visible y quieto.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function initTide() {
  const root = document.querySelector<HTMLElement>('[data-tide-home]');
  if (!root) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const fades = Array.from(root.querySelectorAll<HTMLElement>('[data-tide-fade]'));
  const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-tide-unit]'));
  const waves = new Map(
    Array.from(document.querySelectorAll<HTMLElement>('.tide-bg [data-wave]')).map((w) => [w.dataset.wave!, w] as const),
  );
  const tints = new Map(
    Array.from(document.querySelectorAll<HTMLElement>('.tide-bg [data-tint]')).map((t) => [t.dataset.tint!, t] as const),
  );
  const header = document.querySelector<HTMLElement>('body > header, header.fixed');

  // Escribe el estilo solo si cambió (evita trabajo del navegador en cada fotograma).
  const set = (el: HTMLElement, prop: 'opacity' | 'transform', v: string) => {
    if (el.style[prop] !== v) el.style[prop] = v;
  };

  // Solo se calculan los bloques que están cerca de la pantalla.
  const near = new Set<HTMLElement>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting) near.add(el);
        else {
          near.delete(el);
          set(el, 'opacity', '0');
        }
      }
      schedule();
    },
    { rootMargin: '25% 0px 25% 0px' },
  );
  fades.forEach((el) => io.observe(el));

  let frame = 0;
  function update() {
    frame = 0;
    const vh = window.innerHeight;
    const top = header?.getBoundingClientRect().bottom ?? 64;
    // Zona de desvanecido: una franja corta junto a cada borde; en medio, el texto está al 100 %.
    const zone = Math.min(vh * 0.16, 150);
    for (const el of near) {
      const r = el.getBoundingClientRect();
      const o = clamp(Math.min((vh - r.top) / zone, (r.bottom - top) / zone));
      set(el, 'opacity', smooth(o).toFixed(3));
    }

    // Marea: cuánto está centrada cada unidad (0 lejos, 1 en el centro).
    let max = 0;
    const focus = new Map<string, number>();
    for (const row of rows) {
      const r = row.getBoundingClientRect();
      const c = smooth(clamp(1 - Math.abs(r.top + r.height / 2 - vh / 2) / (vh * 0.55)));
      focus.set(row.dataset.tideUnit!, c);
      max = Math.max(max, c);
    }
    for (const [slug, w] of waves) {
      const f = focus.get(slug) ?? 0;
      // Fuera de las unidades: fondo casi negro (ondas al 0.14). En una unidad, el fondo pasa a ser
      // solo de su color: su tinte y su onda con foto aparecen, y las demás desaparecen. Sigue al scroll.
      const op = 0.14 * (1 - max) + 0.62 * f;
      const lift = f * (vh * 0.24 - w.offsetTop);
      set(w, 'opacity', clamp(op, 0, 0.62).toFixed(3));
      set(w, 'transform', `translate3d(0, ${lift.toFixed(1)}px, 0) scale(${(1 + 0.4 * f).toFixed(3)})`);
      const t = tints.get(slug);
      if (t) set(t, 'opacity', f.toFixed(3));
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.documentElement.classList.add('tide-on');
  update();
}
