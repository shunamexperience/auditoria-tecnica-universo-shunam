# Universo Shunam — Portal empresarial

Portal corporativo de Universo Shunam y sus seis unidades (Foto y Video, Print, Ajaw, Leemba,
Experience, Montarte), construido con **Astro 7 + React 18 + TypeScript + Tailwind 4** sobre
**Wix Headless** y publicado en **Wix Hosting**.

- Sitio publicado: https://headless-egjjeqeejzh-shunamfotografiayv-1412.wix-site-host.com
- Panel de Wix: https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e
- Sitio Wix (metaSiteId): `7d82ea95-c739-4104-9673-0bf2571ac68e` (ver `wix.config.json`)

## Estructura

```
src/
  data/            Contenido y configuración (fuente única)
    units.ts         Unidades: nombre, resumen, servicios, colección de galería
    navigation.ts    Navegación corporativa y secundaria por unidad
  styles/global.css Sistema de diseño: tokens @theme + paletas por unidad (data-unit)
  layouts/SiteLayout.astro  Chrome del sitio (header fijo, subnav de unidad, footer)
  components/
    layout/          SiteHeader, UnitNav, SiteFooter
    ui/              PageHero, PendingNotice, UnitCard
    home/            OrbitHero (hero de la portada)
    unit/            UnitPage (plantilla común de las 6 unidades)
    portfolio/       Islas propias de la galería sobre los hooks oficiales de Wix
    quote/           QuoteForm (isla del cotizador)
    reactbits/       Componentes de React Bits (SplitText, ShinyText, ScrollReveal) + LICENSE
  lib/content/     Contenido editable desde el CMS (Unidades, Textos, Servicios)
  lib/routing/     Slugs con acentos (Wix los guarda en NFD)
  lib/motion/      Scroll suave (Lenis) + revelado al hacer scroll (GSAP ScrollTrigger)
  lib/quote/       Lógica del cotizador: schema.ts (validación compartida), folio.ts, services.ts
  pages/api/cotizaciones.ts  Endpoint POST que valida y guarda en el CMS con permisos elevados
  pages/           Una página por ruta (las 6 unidades son páginas propias para tener SEO propio)
  wix/, hooks/     Capa de datos oficial de Wix Headless (NO modificar: código verificado del kit)
tests/             Pruebas unitarias (vitest) de validación, folios y servicios
scripts/
  check-contrast.mjs  Verifica WCAG 4.5:1 en todas las paletas
  qa-visual.cjs       QA en iPhone/Android/tablet/escritorio con Playwright
  qa-motion.cjs       QA de animaciones (Lenis activo, nada queda oculto, "reducir movimiento")
docs/              Bitácora por fase
.agents/skills/    Skills de Wix (headless-kit, docs, manage) y frontend-design
```

## Rutas

| Ruta | Página |
|---|---|
| `/` | Inicio |
| `/nosotros`, `/servicios` | Corporativas |
| `/foto-video`, `/print`, `/ajaw`, `/leemba`, `/experience`, `/montarte` | Unidades |
| `/galeria`, `/galeria/[slug]`, `/proyectos/[slug]` | Galería (Wix Portfolio) |
| `/cotizar` (acepta `?unidad=<slug>`) | Centro de cotizaciones |
| `/contacto` | Contacto |
| `POST /api/cotizaciones` | Guarda una solicitud y devuelve `{ folio }` |

## Cómo cambiar contenido

Guía paso a paso para el dueño, con accesos directos al panel: **`docs/EDITAR-CONTENIDO.md`**.

- **Zona de administración en el sitio** (fase 6.1): pie → "Acceso administrador"
  (`/acceso-administrador`). Acceso solo para los correos del secreto de Wix
  `SHUNAM_ADMIN_EMAILS`. Ver `docs/FASE-6.md`.

- **WhatsApp y datos de contacto**: panel de Wix → CMS → **Ajustes del sitio** (`Ajustes`;
  no cambiar `clave`). Valor vacío = dato oculto. El botón flotante de WhatsApp aparece solo
  con un número válido (`src/lib/content/settings.ts`, `WhatsAppButton.astro`).
- **Textos e imágenes de una unidad**: panel de Wix → CMS → **Unidades** (no cambiar `slug`).
  `src/data/units.ts` es solo el respaldo y la identidad fija (slug, paleta, menú).
- **Textos de Inicio y Nosotros**: panel de Wix → CMS → **Textos** (no cambiar `clave`).
  Inicio: `inicio-hero`, `inicio-grupo`, `inicio-filosofia`. Nosotros: `nosotros-historia`
  (principal) y las demás `nosotros-…` como bloques. Ver `docs/FASE-4.md`.
- **Animaciones**: añade `data-reveal` a un bloque (aparece al entrar en pantalla) o
  `data-reveal-group` a un contenedor (sus hijos aparecen en cascada). Se desactivan solas
  con "reducir movimiento".
- **Paleta de una unidad**: bloque `[data-unit='…']` en `src/styles/global.css`, luego
  `node scripts/check-contrast.mjs`.
- **Galería**: en el panel de Wix → Portfolio. Una colección cuyo slug coincida con
  `galleryCollectionSlug` de una unidad aparece automáticamente en la página de esa unidad.

- **Servicios del cotizador**: panel de Wix → CMS → colección **Servicios**. Cada fila:
  `nombre`, `unidad` (slug exacto: `foto-video`, `print`, `ajaw`, `leemba`, `experience`,
  `montarte`), `descripcion`, `orden` (número), `activo` (sí/no). Aparecen en `/cotizar` sin
  volver a publicar el sitio.
- **Solicitudes recibidas**: panel de Wix → CMS → colección **Cotizaciones** (solo
  administradores). El folio (`US-AAMMDD-XXXXXX`) es también el ID del elemento. Cambia
  `estado` (`nueva` → p. ej. `en-revision`, `cotizada`, `cerrada`) para darles seguimiento.
  Cada nueva cotización dispara la automatización de Wix **"Aviso de nueva cotización"**
  (disparador CMS "Item added" filtrado a `Cotizaciones`), que envía un correo al dueño del sitio.

## Comandos

```bash
npm ci                          # instalar dependencias
npm test                        # pruebas unitarias (vitest)
npx astro build                 # compilar (genera dist/ y .wix/)
node scripts/check-contrast.mjs # contraste WCAG
SITE_URL=https://… node scripts/qa-visual.cjs   # QA visual
SITE_URL=https://… node scripts/qa-motion.cjs   # QA de animaciones
```

**Publicar**: compilar y subir con la herramienta `UploadHeadlessWebsiteFiles` del MCP de Wix
(flujo de dos llamadas: `prepare` → `curl PUT` de `build.zip`/`source.zip` → release con
`expectedHeadRevisionId`). El código fuente queda además en el repositorio Code Store del sitio.

> `astro dev` no funciona en el sandbox de Claude Code en la nube: el runtime `workerd` no usa el
> proxy y no resuelve `www.wixapis.com`. En una máquina normal, `npm run dev` (`wix dev`) sí.

## Ajaw Estudio 3D

`public/estudio-3d/` es una aplicación independiente (sin compilación, Three.js incluido en `vendor/`)
para bocetos de decoración: catálogo, diseño automático, modelar con imagen, láminas PDF y lista de
materiales. Al publicar el sitio queda en `/estudio-3d/index.html`. Las piezas y sus materiales están en
`js/datos.js`, su geometría en `js/modelos.js`; pruebas: `npx vitest run tests/estudio-3d.test.ts`.
Las piezas cambian entre vertical, horizontal y techo (`orientar` en `datos.js`); el arte de coroplast (imagen y
nombre) se compone en `js/impreso.js`; una imagen se vuelve estructura 3D por su contorno (`estructura_img`) o,
con Claude, por primitivas a escala (`armado`).
Diseñar con IA y guardar en la cuenta solo funcionan dentro de Claude (`js/puente.js`).

## Variables de entorno

`.env.local` (ignorado por git) contiene `WIX_CLIENT_ID`, `WIX_CLOUD_PROVIDER`,
`WIX_CLIENT_INSTANCE_ID`, `WIX_CLIENT_PUBLIC_KEY`, `WIX_CLIENT_SECRET`. El hosting de Wix inyecta
los valores reales al publicar; nunca se suben al repositorio.

## Reglas del proyecto

Ver `AGENTS.md`: toda llamada a Wix sale de los skills oficiales o de la documentación de Wix,
nunca de memoria.
