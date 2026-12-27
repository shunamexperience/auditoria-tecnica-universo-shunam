// Vista previa en vivo del editor de diseño (solo navegador, solo en modo edición): aplica el diseño
// del borrador a la página abierta sin guardar. Al guardar, la página se recarga con lo guardado;
// al salir sin guardar, se recarga con lo de antes.
import { designCss, designFontHref, sectionDefaults, type SiteDesign } from './design';

export function applyDesignPreview(d: SiteDesign): void {
  const style = document.getElementById('design-css');
  if (style) style.textContent = designCss(d);

  const href = designFontHref(d);
  let link = document.getElementById('design-fonts') as HTMLLinkElement | null;
  if (href) {
    if (!link) {
      link = document.createElement('link');
      link.id = 'design-fonts';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== href) link.href = href;
  }

  // Secciones de la portada (si la página abierta es la portada).
  const home = document.querySelector<HTMLElement>('[data-tide-home]');
  if (!home) return;
  d.secciones.forEach((s, i) => {
    const el = home.querySelector<HTMLElement>(`[data-home-section="${s.id}"]`);
    if (!el) return;
    el.style.order = String(i + 1);
    el.hidden = !s.visible;
  });
  const defaults = sectionDefaults(home.querySelectorAll('[data-tide-unit]').length);
  home.querySelectorAll<HTMLElement>('[data-design-text]').forEach((el) => {
    const key = el.dataset.designText ?? '';
    const [id, field] = key.split('.') as [string, 'titulo' | 'subtitulo'];
    const s = d.secciones.find((x) => x.id === id);
    const text = (s && s[field]) || defaults[key] || el.textContent || '';
    if (el.textContent !== text) el.textContent = text;
  });
}

/** Lleva la vista a una sección de la portada y la marca mientras se edita. */
export function focusSection(id: string | null): void {
  document.querySelectorAll('[data-home-section].is-editing').forEach((el) => el.classList.remove('is-editing'));
  if (!id) return;
  const el = document.querySelector<HTMLElement>(`[data-home-section="${id}"]`);
  if (!el || el.hidden) return;
  el.classList.add('is-editing');
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
