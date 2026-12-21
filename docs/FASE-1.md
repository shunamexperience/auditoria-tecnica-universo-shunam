# Fase 1 — Base del portal (2026-12-21)

## Decisiones

- **Sitio Wix**: proyecto Headless nuevo "Universo Shunam" (metaSiteId
  `7d82ea95-c739-4104-9673-0bf2571ac68e`), creado con la llamada oficial de aprovisionamiento.
  Los 10 sitios previos de la cuenta no se tocaron.
- **Scaffold**: `wix-headless-kit setup.mjs --vertical portfolio,forms` (ruta oficial "Astro build").
  Portfolio alimenta la Galería; Forms queda desplegado para Contacto (fase posterior).
- **Diseño**: concepto "Universo". Fondo índigo nocturno y acento lavanda para la marca corporativa;
  cada unidad es un "planeta" con su propio color, aplicado con `data-unit`, que sobrescribe los
  mismos tokens. Tipografías: Big Shoulders Display (títulos) y Hanken Grotesk (texto).
  Paletas de unidad **provisionales**.
- **Contenido**: solo información confirmada. Las descripciones y servicios por unidad se
  muestran como "en preparación" hasta recibirlos.
- **SEO**: las páginas de dirección fija no escriben `<title>`; Wix lo inyecta desde la
  configuración SEO del sitio (guía `wix-headless-kit/guides/seo.md`). Las páginas de
  colección y proyecto llevan el título del elemento.

## Pruebas realizadas

- `astro build`: OK.
- `scripts/check-contrast.mjs`: 7 paletas × 9 pares ≥ 4.5:1.
- Sitio publicado: 16 rutas probadas (200 en páginas, 404 real en slugs inexistentes,
  `?unidad=` validado contra la lista de unidades).
- `scripts/qa-visual.cjs` en iPhone 14, Pixel 7, iPad Mini y escritorio 1440 px:
  sin desbordes horizontales, un `<h1>` por página, sin errores de consola propios,
  menú móvil (abrir/cerrar con Escape) y menú "Unidades" funcionando.

## Incidencias encontradas

- `astro dev` falla en el sandbox (DNS de `workerd` sin proxy). No afecta producción.
- Errores de consola de `static.parastorage.com` / `wixAnalytics.trackEvent` en las pruebas:
  vienen de scripts que Wix inyecta y que el proxy del sandbox bloquea. No son del código.
- Corregido tras la primera publicación: órbitas sobre el texto en móvil, panel del menú móvil
  translúcido, descendente de "Ajaw" sobre el subtítulo.
- Corregido: `.wrangler/` (estado local) se había incluido en un commit; ahora está en `.gitignore`.

## Pendientes

- Contenido real de cada unidad (descripción, servicios), Nosotros, datos de contacto.
- Manuales de marca / logotipos y paletas definitivas por unidad.
- Fotos y videos para la galería (colecciones con slug = unidad).
- Títulos y descripciones SEO de cada página en Wix.
- Repositorio en GitHub.
