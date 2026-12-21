# Fase 4 — Movimiento (Lenis, GSAP, React Bits) e identidad oficial del grupo

## Qué se pidió
Instalar `lenis` y `gsap`, usar componentes de reactbits.dev y tomar parte del contenido de
los documentos "Grupo Shunam" y "Ajaw Decórarte – Manual de marca".

## Movimiento
- **Lenis** (`src/lib/motion/motion.ts`): scroll suave sincronizado con el ticker de GSAP y
  ScrollTrigger; los enlaces internos (#) se desplazan con Lenis (offset de 128 px por el
  encabezado). El menú móvil lleva `data-lenis-prevent` para conservar su propio scroll.
- **Revelado al hacer scroll**: `data-reveal` / `data-reveal-group` (GSAP ScrollTrigger).
  Una clase `motion-ok` en `<html>`, puesta antes de pintar, oculta esos bloques solo cuando
  hay movimiento; si el módulo no arranca en 4 s, se quita y todo se ve.
- **React Bits** (`src/components/reactbits/`, licencia MIT + Commons Clause incluida):
  - `SplitText`: título de la portada (letra por letra) y de cada unidad (palabra por palabra).
  - `ShinyText`: brillo en "Grupo creativo" del hero.
  - `ScrollReveal`: la frase de la filosofía se ilumina palabra por palabra con el scroll.
  Única modificación al código copiado: `gsap.registerPlugin` solo en el navegador (ver errores).
- **Accesibilidad**: con "reducir movimiento" no se activa Lenis, nada se oculta y los
  componentes de React Bits se muestran estáticos. El texto de los títulos está completo en el
  HTML del servidor (SEO y lectores de pantalla).

## Identidad oficial
| Unidad | Nombre | Color oficial | En pantalla (fondo oscuro, AA) |
|---|---|---|---|
| Foto y Video | Shunam Fotografía y Video (2021) | Dorado #CC9B43 | hsl(39 57% 56%) |
| Print | Shunam Print (2026) | Verde #2E7D32 | hsl(123 46% 56%) |
| Ajaw | Ajaw Decórarte (2024) | Rosa #E87896 (manual) + salvia #698A58 | hsl(344 71% 69%) |
| Leemba | Leemba Efectos Especiales (2026) | Azul #1976D2 | hsl(210 79% 64%) |
| Experience | Shunam Experience (2026) | Morado #7B1FA2 | hsl(282 62% 74%) |
| Montarte | Shunam Montarte (2026) | Rojo #D32F2F | hsl(0 70% 67%) |

Ajaw usa Cinzel Decorative (manual de marca) en sus títulos. La fuente "Wedding" del manual no
está en Google Fonts y no se cargó. En Montarte, el color de error pasa a ámbar para no
confundirse con su rojo.

## Contenido (CMS, editable sin publicar)
- **Unidades**: títulos, resúmenes y descripciones nuevos; portadas nuevas para Ajaw
  (banquete decorado), Leemba (chispas frías) y Montarte (mobiliario).
- **Textos**: `nosotros-historia` (Nuestra historia), `nosotros-filosofia`,
  `nosotros-marca-madre`, `nosotros-valores` (filas existentes actualizadas) y nuevas
  `inicio-hero`, `inicio-grupo`, `inicio-filosofia`.
- **Servicios**: 28 (8 de Foto y Video según el documento, 4 de Ajaw según su manual; los de
  Leemba y Montarte son ejemplos coherentes con su especialidad, pendientes de confirmar).
- **Galería**: proyectos de ejemplo reasignados a la unidad que les corresponde y 3 nuevos
  (Mesa de pastel para XV años — Ajaw; Primer baile con chispas frías — Leemba; Mobiliario
  para banquete — Montarte). Ningún proyecto se borró.
- Portada: secciones nuevas "¿Qué es Grupo Shunam?", filosofía y línea de tiempo (años en
  `src/data/units.ts`, campo `since`).

No se publicó en el sitio ningún dato del contrato ni de personas del manual de Ajaw.

## Errores encontrados y corregidos
1. **500 en `/` y en las páginas de unidad** tras la primera publicación: el plugin SplitText
   de GSAP lee `window.innerWidth` al registrarse y en el servidor de Wix (Cloudflare Workers)
   `window` no existe. Se registra solo en el navegador. Prueba: `tests/reactbits-ssr.test.tsx`.
2. **Bloques que volvían a ocultarse** al terminar la animación: `clearProps` quitaba la
   visibilidad en línea y la regla CSS inicial los ocultaba de nuevo. Ahora solo se limpia la
   transformación. Prueba: `scripts/qa-motion.cjs` (0 bloques ocultos tras recorrer).
3. Título de Ajaw demasiado ancho en iPhone con Cinzel: escala propia.
