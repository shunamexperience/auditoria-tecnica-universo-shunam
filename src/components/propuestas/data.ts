// Datos reales para los prototipos: unidades y logos (CMS → Unidades), fotos y textos del
// banner (CMS → Promociones), bajada del hero (CMS → Textos → inicio-hero) y logo del grupo.
import { fetchUnits } from '../../lib/content/units';
import { fetchTexts } from '../../lib/content/texts';
import { fetchPromos } from '../../lib/content/promos';
import { fetchSettings } from '../../lib/content/settings';
import { imgSrc } from '../../wix/media';
import type { HeroPhoto } from './types';

export const PROTOTYPES = [
  { id: 'universo', n: 1, name: 'Universo', idea: 'El grupo como sistema solar: los planetas son los logos de las unidades y, al pasar el cursor, el tiempo se detiene en uno.', fx: 'Fondo seda de luz (WebGL) · órbitas · zoom al bajar' },
  { id: 'revista', n: 2, name: 'Portada de revista', idea: 'Lujo editorial: título monumental con una foto dentro de la frase y un retrato con pie de foto.', fx: 'Luz de película (CSS) · revelado de imagen · parallax' },
  { id: 'estreno', n: 3, name: 'Función de estreno', idea: 'Cine: se abren las barras de cinemascope, aparece el crédito y el título se enfoca. Tus fotos son las escenas.', fx: 'Cinemascope · movimiento lento de cámara · subtítulos' },
  { id: 'recuerdos', n: 4, name: 'Recuerdos suspendidos', idea: 'Tus fotos flotan en tres planos de profundidad; el cursor las mueve y la que señalas se enfoca.', fx: 'Luces de pista (bokeh) · profundidad de campo · dispersión al bajar' },
  { id: 'diafragma', n: 5, name: 'El diafragma', idea: 'La mirada del fotógrafo: un diafragma se abre y tu cursor es el punto de enfoque.', fx: 'Apertura · enfoque selectivo · marcas de visor' },
] as const;
export type PrototypeId = (typeof PROTOTYPES)[number]['id'];

export async function loadHeroData() {
  const [units, texts, promos, settings] = await Promise.all([fetchUnits(), fetchTexts('inicio-'), fetchPromos(), fetchSettings()]);
  const widths = [640, 1280, 1920];
  const photos: HeroPhoto[] = promos.map((p) => ({
    src: imgSrc(p.imagen, 1280, 853),
    srcSet: widths.map((w) => `${imgSrc(p.imagen, w, Math.round(w / 1.5))} ${w}w`).join(', '),
    alt: p.titulo,
    caption: p.titulo,
  }));
  const hero = texts.find((t) => t.clave === 'inicio-hero');
  return { units, photos, lead: hero?.parrafos.join(' ') ?? null, groupLogo: settings.logo };
}
