# Fase 3 — Contenido de ejemplo editable e imágenes

Fecha: 2026-12-21 · Pedido: "comienza la fase 3 … rellénalo con información genérica que después
se pueda cambiar … e imágenes de Canva o generadas".

> Todo el contenido de esta fase es **de ejemplo**. Las descripciones de Ajaw, Leemba,
> Experience y Montarte son una suposición razonable (producción técnica, diseño, experiencias
> interactivas y ambientación) que el dueño debe confirmar o corregir.

## Qué se puede editar desde el panel de Wix (sin tocar código ni volver a publicar)

| Dónde (panel → …) | Qué cambia en el sitio |
|---|---|
| CMS → **Unidades** | Título, resumen, descripción e imagen de cada unidad (portada, tarjetas, Nosotros) |
| CMS → **Servicios** | Servicios por unidad (páginas de unidad, Servicios y el cotizador). `activo = no` lo oculta |
| CMS → **Textos del sitio** | Página Nosotros: historia (`nosotros-historia`), misión, visión, valores |
| Portfolio | Galería: colecciones por unidad, proyectos, fotos y videos |
| Media Manager | Las 19 imágenes generadas (reemplazables por fotos reales) |

Reglas: no cambiar los campos marcados "(no cambiar)" (`slug` en Unidades, `clave` en Textos):
el código los usa para saber qué fila va en cada lugar. El nombre de la unidad en el menú
superior sigue fijo en `src/data/units.ts`. Si el CMS no responde, las páginas usan el respaldo
de `src/data/units.ts` y nunca se rompen.

## Creado en Wix

- 19 imágenes generadas con la IA de Wix (flujo oficial del kit: `runwareschemaless` →
  Import File) en el Media Manager: 6 portadas de unidad, 12 de proyectos, 1 de Nosotros.
- Portfolio: 6 colecciones (una por unidad) × 2 proyectos, cada uno con portada, imagen de
  galería y detalles (Unidad, Tipo, "Nota: Proyecto de ejemplo").
- CMS: colecciones `Unidades` (6 filas) y `Textos` (4 filas), lectura pública y escritura solo
  admin; 24 filas en `Servicios` (4 por unidad).
- Canva: se generaron 6 imágenes de prueba en la cuenta de Canva; no se usaron porque la
  integración solo entrega miniaturas de 200 px (se necesitaría crear y exportar un diseño).

## Código

- `src/lib/content/units.ts` — lee `Unidades` y `Servicios`, une con el respaldo.
- `src/lib/content/texts.ts` — lee `Textos` por prefijo de clave; párrafos por línea en blanco.
- `src/lib/routing/slug.ts` — Wix guarda los slugs con acentos en Unicode NFD; las rutas
  `/galeria/[slug]` y `/proyectos/[slug]` prueban NFD y NFC.
- Páginas: inicio, unidades (portada con imagen + servicios con descripción), Servicios,
  Nosotros (historia, misión/visión/valores, tarjetas con imagen). `UnitCard` con imagen.

## Pruebas

- `npm test`: 31 pruebas (incluye contenido y slugs con acentos). `astro build` OK.
- En vivo: todas las páginas 200 con contenido del CMS; 0 imágenes rotas; proyectos con acentos
  200 (antes 404); inexistentes 404. QA visual en 4 dispositivos y contraste: sin incidencias.
- Cotizador con servicio del catálogo: guardado `US-261221-TSK5JT` con
  `servicios: ["Print: Corte y grabado láser"]`; un servicio de otra unidad se rechaza (422).

## Errores encontrados y corregidos

1. Slug de la colección Foto y Video generado por Wix como `foto-y-video` → actualizado en el
   respaldo y en el CMS (`coleccionGaleria`).
2. Proyectos con acentos daban 404 (NFD vs NFC) → `lib/routing/slug.ts`.

## Observaciones

- La imagen de "Señalética en corte láser" muestra el texto "Welcome 1213" generado por la IA.
- La galería conserva el contenido de muestra que Wix Portfolio instaló al crear el sitio
  ("My Portfolio"); no se borró (regla: la siembra no borra nada sin permiso).
