# Fase 2 — Centro de cotizaciones con Wix CMS

Fecha: 2026-12-21 · Autorización: "Sí, autorizado, construye el cotizador con Wix CMS"

## Arquitectura

```
Navegador (isla QuoteForm)                Servidor Astro (Wix Hosting)                 Wix CMS
──────────────────────────                ───────────────────────────                 ───────
/cotizar  ◄── SSR: fetchActiveServices() ──────────────────────────────────────────── Servicios (lectura pública)
  │  validación inmediata (schema.ts)
  └─ POST /api/cotizaciones (JSON) ──►  1. tipo JSON y ≤16 KB
                                         2. validateQuote() — misma regla, definitiva
                                         3. honeypot + tiempo mínimo (anti-bots)
                                         4. servicios revalidados contra el CMS
                                         5. folio = _id; auth.elevate(items.insert) ─► Cotizaciones (solo admin)
                                         6. si el _id existiera: otro folio (≤4 intentos)
  ◄── 201 { folio }
```

- **Separación**: presentación (`components/quote/QuoteForm.tsx`), lógica pura
  (`lib/quote/schema.ts`, `folio.ts`), datos (`lib/quote/services.ts` sobre la capa CMS oficial
  `src/wix/cms/items.ts`), operación privilegiada (`pages/api/cotizaciones.ts`).
- **Permisos**: la colección `Cotizaciones` es solo de administradores. El navegador no puede
  leerla ni escribirla; solo el endpoint eleva **una** llamada documentada (Insert Data Item) con
  colección y campos fijos en el código (patrón de `CUSTOM_OPERATIONS.md` del kit).
- **Privacidad**: el formulario no usa localStorage, sessionStorage ni cookies propias; al enviar,
  se vacía el estado en memoria. El servidor no registra datos personales en logs.
- **Folios**: `US-AAMMDD-XXXXXX` (fecha de Cancún + 6 caracteres aleatorios criptográficos de un
  alfabeto sin 0/O/1/I/L/U). Unicidad garantizada por Wix: el folio es el `_id` y la inserción
  falla si ya existe.

Docs de Wix usadas: Elevate API call permissions with the Astro integration; Insert Data Item;
Get Data Item; Query Data Items (dev.wix.com).

## Colecciones (creadas en esta fase)

| Colección | Permisos | Campos |
|---|---|---|
| Servicios | lectura: cualquiera; escritura: admin | nombre, unidad, descripcion, orden, activo |
| Cotizaciones | todo: admin | folio, estado, nombre, email, telefono, empresa, unidades[], servicios[], fechaTentativa (fecha), ubicacion, presupuesto, descripcion, unidadOrigen, aceptaPrivacidad |

`servicios` guarda una copia legible ("Unidad: Servicio") para que la solicitud no cambie si el
catálogo se edita después.

## Pruebas

- `npm test`: 25 pruebas (validación de cada campo, anti-bots, normalización, formato y alfabeto
  del folio, zona horaria, resolución de servicios).
- `tsc --noEmit`: 0 errores. `astro build`: OK.
- En vivo (release c465c4bc…): GET 405, texto 415, JSON roto 400, campos inválidos 422 con
  errores por campo, honeypot 400 sin guardar, 20 KB 413, servicio inexistente 422 (revalidado
  contra el CMS).
- Navegador (iPhone 14): envío vacío → errores por campo; envío válido rápido → espera y recibe
  folio; almacenamiento del navegador vacío; sin desbordes ni errores de consola.
- Registro verificado en el CMS con Get Data Item: `US-261221-MA2DRE`.
- QA visual en 4 dispositivos y contraste WCAG: sin incidencias.

Solicitudes de prueba creadas (nombre "PRUEBA QA Claude", correo `qa-prueba@example.com`):
`US-261221-MA2DRE`, `US-261221-S8HYRG`. Se pueden borrar desde el panel.

## Supuestos provisionales (a confirmar por el dueño)

- Zona horaria de los folios y de la fecha mínima: `America/Cancun`.
- Rangos de presupuesto en MXN (`schema.ts → BUDGET_OPTIONS`).
- Texto de autorización de uso de datos (no sustituye un aviso de privacidad formal).
