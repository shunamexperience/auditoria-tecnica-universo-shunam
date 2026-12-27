// Banner principal de Inicio: diapositivas de promoción a pantalla completa que cambian solas,
// con transición suave y un acercamiento lento de la foto. Contenido: CMS → Promociones
// (lib/content/promos.ts); las URLs de las imágenes llegan ya calculadas desde el servidor.
//
// Accesible: botón de pausa (WCAG 2.2.2), flechas y puntos con nombre, deslizar con el dedo,
// teclado (← →). Se detiene al pasar el ratón, al enfocar un control y con la pestaña oculta;
// con "reducir movimiento" no avanza solo ni hace el acercamiento.
import { useCallback, useEffect, useRef, useState } from 'react';

export interface BannerSlide {
  id: string;
  titulo: string;
  texto: string;
  boton: string;
  enlace: string;
  /** Imagen horizontal (pantallas de 768 px o más). */
  desktop: { src: string; srcSet: string };
  /** Imagen vertical para teléfonos. */
  mobile: { src: string; srcSet: string };
}

const INTERVAL_MS = 6500;

/**
 * fadeTo: color del fondo de la página; funde la parte baja de la foto con él.
 * secondary: botón secundario fijo (el mismo en todas las promociones), junto al botón de cada una.
 */
export default function PromoBanner({
  slides,
  fadeTo,
  secondary,
}: {
  slides: BannerSlide[];
  fadeTo?: string;
  secondary?: { href: string; label: string };
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false); // pausa elegida por la persona (botón)
  const [hold, setHold] = useState(false); // pausa momentánea (ratón encima, foco, pestaña oculta)
  const [reduced, setReduced] = useState(false);
  const [cycle, setCycle] = useState(0); // reinicia la barra de progreso en cada cambio
  const touchX = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback(
    (next: number) => {
      setIndex(((next % count) + count) % count);
      setCycle((c) => c + 1);
    },
    [count],
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    const onVis = () => setHold(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      mq.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const running = count > 1 && !paused && !hold && !reduced;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [running, index, cycle, go]);

  if (!count) return null;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(index + 1);
    else if (e.key === 'ArrowLeft') go(index - 1);
  };

  return (
    <section
      className="promo-banner relative isolate overflow-hidden bg-secondary"
      aria-roledescription="carrusel"
      aria-label="Promociones"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false);
      }}
      onKeyDown={onKey}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="relative h-[min(82svh,46rem)] min-h-[30rem] sm:h-[min(86svh,52rem)]" aria-live={running ? 'off' : 'polite'}>
        {slides.map((s, i) => {
          const active = i === index;
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${count}${s.titulo ? `: ${s.titulo}` : ''}`}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-1000 ease-out ${active ? 'z-10 opacity-100' : 'z-0 opacity-0'}`}
            >
              <picture>
                <source media="(min-width: 768px)" srcSet={s.desktop.srcSet} sizes="100vw" />
                <img
                  src={s.mobile.src}
                  srcSet={s.mobile.srcSet}
                  sizes="100vw"
                  alt=""
                  width={800}
                  height={1000}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  decoding="async"
                  className={`promo-img absolute inset-0 size-full object-cover ${active && !reduced ? 'promo-zoom' : ''}`}
                />
              </picture>
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/55 via-transparent to-transparent" />
              {fadeTo && (
                // Funde la parte baja de la foto con el fondo de la página (detrás de textos y botones).
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[42%]"
                  style={{ background: `linear-gradient(to bottom, transparent, ${fadeTo} 94%)` }}
                />
              )}
              <div className="absolute inset-x-0 bottom-0 px-5 pb-24 sm:px-8 sm:pb-28 lg:px-12">
                <div className={`transition-all duration-700 ${active ? 'translate-y-0 opacity-100 delay-300' : 'translate-y-4 opacity-0'}`}>
                  <div className="max-w-3xl">
                    {s.titulo && <h2 className="text-[calc(clamp(1.75rem,7vw,4.5rem)*var(--title-scale,1))] font-extrabold leading-[1.08] text-white" style={{ hyphens: "manual" }}>{s.titulo}</h2>}
                    {s.texto && <p className="mt-4 max-w-xl text-lg text-white/85 sm:text-xl">{s.texto}</p>}
                  </div>
                  {(s.enlace || secondary) && (
                    // Los botones cierran el bloque (anclado abajo), así quedan en el mismo lugar en todas las promociones.
                    // Centrados en la pantalla; en celular, uno debajo del otro con el mismo ancho.
                    <div className="mx-auto mt-7 flex w-full max-w-[20rem] flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center">
                      {s.enlace && (
                        /* Ancho mínimo fijo: así "Nuestros servicios" queda en el mismo lugar en todas las promociones. */
                        <a href={s.enlace} className={`btn-primary ${secondary ? 'sm:min-w-[14rem]' : ''}`} tabIndex={active ? 0 : -1}>
                          {s.boton}
                        </a>
                      )}
                      {secondary && (
                        <a
                          data-float-btn
                          href={secondary.href}
                          className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] sm:min-w-[14rem] border border-white/70 bg-white/10 px-[1.375rem] py-2.5 font-semibold text-white no-underline transition-colors hover:bg-white/20"
                          tabIndex={active ? 0 : -1}
                        >
                          {secondary.label}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 pb-7 pl-5 pr-24 sm:pl-8 md:pr-48 lg:pl-12">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Reanudar el banner' : 'Pausar el banner'}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-white/40 text-white hover:border-white"
          >
            {paused ? (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
            )}
          </button>
          <ol className="flex min-w-0 flex-1 gap-2" aria-label="Elegir promoción">
            {slides.map((s, i) => (
              <li key={s.id} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Ver promoción ${i + 1}${s.titulo ? `: ${s.titulo}` : ''}`}
                  aria-current={i === index ? 'true' : undefined}
                  className="block w-full py-3"
                >
                  <span className="block h-1 overflow-hidden rounded-full bg-white/30">
                    <span
                      key={i === index ? `${cycle}-${running}` : 'idle'}
                      className={`block h-full rounded-full bg-white ${i === index ? (running ? 'promo-progress' : 'w-full') : i < index ? 'w-full' : 'w-0'}`}
                      style={i === index && running ? { animationDuration: `${INTERVAL_MS}ms` } : undefined}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <span className="hidden shrink-0 font-display text-sm tabular-nums text-white/80 sm:block" aria-hidden="true">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <div className="hidden shrink-0 gap-2 md:flex">
            <button type="button" onClick={() => go(index - 1)} aria-label="Promoción anterior" className="grid size-10 place-items-center rounded-full border border-white/40 text-white hover:border-white">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Promoción siguiente" className="grid size-10 place-items-center rounded-full border border-white/40 text-white hover:border-white">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
