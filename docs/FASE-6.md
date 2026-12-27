# Fase 6.1 — Zona de administración y cotizaciones recibidas

Parte 1 de 3 de la fase 6 (6.2: imágenes y galerías; 6.3: agregar, ocultar y borrar unidades).

## Qué hace

- **Acceso**: enlace discreto "Acceso administrador" en el pie → `/acceso-administrador`.
  (`/admin` no se puede usar: Wix Hosting lo reserva y redirige al panel de Wix.)
  Se entra con la cuenta de miembro del sitio (login de Wix, `/api/auth/login`). El servidor
  solo concede acceso si el correo del miembro está en el secreto de Wix
  **`SHUNAM_ADMIN_EMAILS`** (Secrets Manager), el correo está verificado y la cuenta está
  aprobada. Sin el secreto nadie entra (falla cerrado).
- **Modo edición**: al entrar como administrador se guarda en el navegador una marca
  (`shunam-modo-edicion`) que **no es una credencial**: solo pide al sitio que pregunte al
  servidor. Si el servidor dice que no es administrador, la marca se borra y no aparece nada.
- **Barra inferior** (celular y escritorio): Editar / Guardar / Salir del modo edición.
  Pestañas: *Esta página* (título y texto de Inicio y Nosotros, textos de la unidad),
  *Servicios y precios* (agregar, quitar, reordenar, precio opcional), *Contacto* (WhatsApp,
  teléfono, correo, redes, horario) y *Cotizaciones recibidas* (nueva / atendida).
- **Guardar** escribe en el CMS de Wix con permisos elevados del servidor; el cambio se ve al
  recargar, sin volver a publicar. Un servicio quitado se marca `activo = false` (no se borra).
- **Precios**: campo `precio` (texto) en la colección Servicios. Solo se muestra si tiene valor.
- **Correo de cada cotización**: la automatización de Wix existente envía al **dueño de la
  cuenta de Wix** un correo con asunto `Nueva cotización – [unidad] – [nombre]` y todos los
  datos. El campo `unidadNombre` de Cotizaciones alimenta el asunto.

## Lo que no se pudo y por qué

- **Enviar el aviso a un correo distinto, escrito desde el sitio**: Wix no ofrece en este sitio
  un destinatario tomado de los datos de la cotización (su guía oficial prohíbe inventarlo).
  El aviso llega al correo de la cuenta de Wix; para cambiarlo se cambia en la cuenta de Wix.
  Quedan sin uso: la colección `AjustesPrivados` (vacía) y el campo `correoAviso` de
  Cotizaciones. También quedó un borrador de contenido de correo sin conectar a ninguna
  automatización (Wix no da forma de borrarlo por API; no se envía nunca).
- El correo sale del remitente de Wix, no desde un Gmail propio; Wix no garantiza que no caiga
  en Promociones o Spam.

## Archivos

- `src/lib/admin/` — `access.ts` (reglas del acceso), `edit.ts` (validación), `draft.ts`
  (borrador y diferencias), `server.ts` (lecturas y escrituras elevadas), `types.ts`, `keys.ts`.
- `src/pages/api/admin/` — `sesion`, `datos`, `guardar`, `cotizaciones` (`no-store`, `noindex`;
  las escrituras exigen mismo origen y administrador).
- `src/pages/acceso-administrador.astro`, `src/components/admin/` (`AdminBar`, `AdminPanel`,
  `flag`).

## Cómo probar

1. Pie de página → "Acceso administrador" → Entrar (crear cuenta o iniciar sesión con el
   correo que está en `SHUNAM_ADMIN_EMAILS`, y verificarlo).
2. "Ir al sitio para editar" → barra inferior → Editar → cambiar un texto → Guardar.
3. Cotizar algo de prueba → revisar el correo de la cuenta de Wix y la pestaña
   *Cotizaciones recibidas* → "Marcar como atendida".
4. En otra ventana sin sesión: no debe verse ningún control de edición;
   `/api/admin/datos` responde 401.

---

# Fase 6.2 — Fotos editables y tipografía de títulos

## Qué hace

- **Pestaña «Fotos»** en el modo edición (`src/components/admin/PhotosTab.tsx`):
  portadas de las seis unidades (`Unidades.imagen`), imagen de Inicio «El grupo» y de Nosotros
  (`Textos.imagen`, claves `inicio-grupo` y `nosotros-historia`), y los álbumes de Wix Portfolio
  de cada unidad (crear, renombrar, portada, agregar/cambiar/mover/borrar fotos, borrar álbum).
  Cada cambio de foto se guarda al momento.
- **Subida**: el navegador reduce la foto (≤ 2400 px, JPEG) → `POST /api/admin/subir-imagen`
  (mismo origen + sesión de administrador, JPG/PNG/WebP, ≤ 8 MB) → el servidor pide una URL de
  subida a Wix Media y le envía el archivo; devuelve la referencia `wix:image://`.
- **Operaciones**: `GET/POST /api/admin/fotos`. Validación pura en `src/lib/admin/images.ts`
  (probada en `tests/admin-images.test.ts`); el servidor (`src/lib/admin/photos-server.ts`)
  solo toca álbumes que pertenecen a la colección de Portfolio de alguna unidad.
- **Inicio**: la sección «El grupo» muestra su imagen cuando la tiene.
- **Títulos**: todos los h1–h3 (y los títulos sueltos con la clase `font-title`) usan
  **Cinzel Decorative**, la tipografía del manual de Ajaw. Como es mucho más ancha, dentro de
  los títulos la escala `text-*` se reduce y se ajusta al ancho (`src/styles/global.css`).
  Logotipo, menú, números y folios siguen con Big Shoulders.

## Cómo probar

1. Entra en `/acceso-administrador` con tu cuenta → **Editar** → pestaña **Fotos**.
2. En una unidad, toca **Cambiar** en su portada, elige una foto y recarga: se ve la nueva.
3. En **Galería de trabajos**, abre un álbum, **Agregar fotos**, muévelas con ← →, recarga la
   página de la unidad y revisa el orden.
4. Sin sesión, `/api/admin/fotos` y `/api/admin/subir-imagen` responden 401, y desde otro
   origen 403.

## Fase 6.3 · Logos de Shunam y de las unidades

**Qué hace**
- El emblema de Shunam aparece en el encabezado (junto a «Universo Shunam»), en el pie y como icono de la pestaña del navegador (`public/favicon-32.png`, `public/apple-touch-icon.png`).
- Foto y Video, Print, Ajaw y Leemba muestran su logo en tres lugares: arriba del título de su página, en la barra de su unidad (en lugar del punto de color) y en su tarjeta de Inicio y Nosotros. Experience y Montarte siguen mostrando su nombre porque aún no tienen logo.
- Los archivos originales están en `public/marca/`, recortados. El de Leemba conserva el fondo transparente.
- Modo edición → Fotos → «Logos»: hay un espacio para el emblema y uno por unidad. «Cambiar» sube un PNG que conserva la transparencia. «Volver al original» regresa al logo que trae el sitio.
- Dónde se guarda: el logo de cada unidad va en el campo de imagen `logo` de la colección Unidades del CMS (creado con Create Data Collection Field). El emblema va en la fila `logo-grupo` de Ajustes.

**Cómo probar**
1. Abre /leemba en el celular: el logo aparece arriba del título y en la barra de la unidad.
2. En Inicio, baja a las unidades: las tarjetas de Foto y Video, Print, Ajaw y Leemba llevan logo.
3. Con sesión de dueño: Editar → Fotos → Logos → «Cambiar» en una unidad, sube un PNG y recarga la página. Después usa «Volver al original».

## Fase 6.4 · Arreglo del guardado y banner principal

**Error corregido (importante).** El modo edición guardaba **vacío** cada campo que se cambiaba: textos, servicios, precios, contacto, portadas y fotos. La causa: el código mandaba a `items.patch` del SDK la forma de la API REST (`setFieldOptions: { value }`), pero el SDK espera `{ fieldPath, action: 'SET_FIELD', value }`, y un `as unknown as` ocultaba el error de tipos. Ahora todos los cambios se arman en `src/lib/admin/patch.ts` con los tipos del SDK, y `tests/admin-patch.test.ts` falla si vuelve la forma incorrecta. Las fotos sí llegaban a Wix Media; lo que se perdía era el enlace a la página.

**Datos restaurados en el CMS:**
- Los 4 servicios de Print, con sus nombres, descripciones, orden y visibilidad originales.
- El texto «¿Qué es Grupo Shunam?».
- Las 3 fotos que el dueño subió: portada de Ajaw, imagen de «El grupo» en Inicio e imagen de la historia en Nosotros.

**Lo que no se pudo recuperar:** lo que el dueño escribió entre el 21 y el 22 de diciembre (cambios en servicios de Print, ubicación y mensaje de WhatsApp). Wix lo guardó vacío y no quedó copia.

**Banner principal de Inicio**
- Colección `Promociones` del CMS: titulo, texto, imagen, boton, enlace, orden y activo. Lectura pública, escritura solo de administrador.
- `components/home/PromoBanner.tsx` muestra la foto a pantalla completa.
  - Cambia sola cada 6.5 s con una transición suave y un acercamiento lento de la foto.
  - Tiene barras de progreso, flechas, botón de pausa, teclado (← →) y deslizar con el dedo.
  - Se detiene con el ratón encima o con la pestaña oculta.
  - Con «reducir movimiento» no avanza sola.
- En el teléfono la foto se recorta en vertical; en computadora, en horizontal.
- Modo edición → Fotos → Banner principal. Ahí el dueño:
  - crea promociones (foto, título, texto, botón y enlace);
  - cambia la foto o los textos;
  - las ordena, las oculta o las borra.
- El enlace solo puede ser una página del sitio («/…») o una dirección https (`lib/content/promo-link.ts`). Máximo 12 promociones.
- Se cargaron 6 promociones iniciales, una por unidad, con fotos reales y sin precios.

**Cómo probar**
1. Abre Inicio: el banner cambia solo; desliza con el dedo o usa las flechas.
2. Con sesión de dueño: Editar → Fotos → Banner principal → cambia un título → «Guardar textos» → recarga Inicio.
3. Cambia el precio de un servicio en el modo edición, guarda y recarga: el precio debe quedar.

## Fase 7 · Dirección de arte «Enaltecemos el momento» (propuestas)

Página de trabajo **/propuestas** (sin indexar ni enlazar desde el menú) para elegir la dirección antes de cambiar la portada:

- **5 héroes** en `components/propuestas/`: Universo (`HeroOrbita`), Portada de revista (`HeroEditorial`), Función de estreno (`HeroCine`), Recuerdos suspendidos (`HeroMosaico`) y El diafragma (`HeroEnfoque`).
  - Usan las fotos y los textos reales del CMS: Promociones, Unidades y Textos → inicio-hero.
- **3 fondos** en `components/fx/`, con selector de paleta por unidad en `/propuestas/fondos`:
  - `BgLiquid`: shader WebGL propio, unos 2 KB.
  - `BgBokeh`: canvas 2D.
  - `BgAurora`: solo CSS.
- **Planetas con logos** (`fx/LogoOrbit.astro`):
  - Cada planeta es un enlace a su unidad.
  - Al pasar el cursor o enfocar con teclado, todas las órbitas se pausan, el planeta se acerca con el brillo de su color y los demás se desenfocan.
- **Librerías:** no se agregó ninguna. Se usan GSAP + ScrollTrigger y Lenis, que ya estaban instalados.
  - Three.js, Vanta y tsParticles quedaron fuera por peso: Vanta depende de una versión antigua de Three.js.
  - Se volverán a evaluar solo si la dirección elegida necesita una escena 3D real.
- **Accesibilidad y rendimiento:**
  - Sin WebGL queda un degradado estático.
  - Con «reducir movimiento» no hay animación automática, y las órbitas quedan fijas.
  - Las animaciones se pausan fuera de pantalla y con la pestaña oculta.
  - La resolución del shader está limitada en celular.

### Fase 7.1 · Dirección elegida: Universo + luz líquida

- **Portada** (`pages/index.astro`): `hero/UniverseHero.astro` reemplaza a `home/OrbitHero.astro`.
  - El archivo anterior se conserva, pero ya no se usa.
  - El banner de promociones sigue arriba.
  - Textos: el título pequeño de arriba y la bajada salen de CMS → Textos → inicio-hero. El lema «Enaltecemos el momento» está en el código.
- **Fondos por unidad:** el encabezado de cada página de unidad (`unit/UnitPage.astro`) usa `BgLiquid` con la paleta de esa unidad (`data/palettes.ts`).
- **Transición entre páginas:** se usan las transiciones nativas del navegador entre documentos (`@view-transition` en `global.css`).
  - La página sale desenfocándose y entra enfocándose.
  - El encabezado se queda fijo.
  - No usa JavaScript, y se desactiva con «reducir movimiento».
- **Ubicación del código:** `UniverseHero`, `HeroTitle` y `anim.ts` se movieron a `components/hero/`. La página `/propuestas` sigue disponible para consulta.
- **Revisión en el sitio publicado** (iPhone SE y escritorio 1366 px):
  - 10 páginas sin desbordes ni imágenes rotas.
  - WebGL activo en la portada y en las 6 unidades.
  - Hover de los planetas comprobado: la órbita se detiene y el planeta enlaza a su unidad.

### Fase 7.2 · Portada estilo Marea (vista previa)

- **Vista previa oculta:** `/propuestas/marea`. La portada `/` todavía no cambia.
- **Componentes:**
  - `home/HomeMarea.astro` arma la portada; los datos salen de `lib/content/home.ts`.
  - `fx/TideWaves.astro`: seis ondas SVG sobre el fondo fijo #08080f.
  - `home/tide.ts` maneja el desvanecido en los bordes y la Marea.
- **Variantes:** se agregó `floating` a `UnitCard` y `ProjectTile`; las demás páginas no cambian. `PromoBanner` acepta `fadeTo`, que funde la parte baja del carrusel con el fondo, y `UniverseHero` acepta `background={false}`.
- **Rendimiento:** solo se animan transform y opacity. Las ondas se pausan con la pestaña oculta. Con «reducir movimiento» todo queda quieto y visible, y sin JavaScript todo se ve.
- **Revisión en el sitio publicado (390 px y 1440 px):**
  - Sin desplazamiento horizontal ni imágenes rotas.
  - Ningún bloque queda tenue en la franja central de la pantalla.
  - Probados la Marea por unidad, el hover, la pausa con la pestaña oculta, «reducir movimiento» y la página sin JavaScript.

### Fase 7.3 · Ondas con foto y botones de la portada Marea (vista previa)

- **Ondas con foto** (`fx/TideWaves.astro`):
  - Cada onda es una capa con la forma de la onda: una máscara SVG estática con bordes difuminados que se desvanece hacia abajo.
  - Lleva el color de su unidad y, encima, su foto con `opacity: 0.3` fija.
  - Las fotos se sirven en 480–960 px en celular y en 960–1920 px en computadora.
  - Las ondas solo se mueven con transform y opacity. La activa crece con escala uniforme, para que la foto no se deforme, y las demás bajan de 0.6 a 0.12.
- **Fotos editables:** salen de CMS → Textos, claves `onda-<unidad>`. Aparecen en el panel → Fotos como «Inicio · foto de la onda de …».
- **Fotos usadas** (solo fotos reales de la biblioteca de medios):
  - Foto y Video: `primer-cumpleanos.jpg`.
  - Print: `IMG_7319.jpg` (corona y novios grabados en láser).
  - Ajaw: `IMG_7105.jpg` (decoración con globos).
  - Leemba: `xv-anos-chispas-frias.jpg`.
  - Montarte: `escenografia-cumpleanos.jpg`.
  - Experience: sin foto, porque no hay una foto real de cabina 360, cabina de fotos ni espejo mágico.
- **Velo de lectura:** la clase `.tide-ink` aplica un degradado oscuro estático detrás de los textos que van sobre las ondas.
- **Héroe:** `UniverseHero explore="orbit"` pone «Explorar el universo» justo antes de la órbita. El orden en celular es título, texto, botones y universo. El botón baja suavemente hasta dejar la órbita centrada.
- **Carrusel:** `PromoBanner secondary` agrega «Nuestros servicios» (/servicios) en las seis promociones, en el mismo lugar. En celular va debajo del botón principal.
- **Portada actual:** `/` todavía usa las opciones de antes; todo esto se ve en `/propuestas/marea`.

### Fase 7.4 · Fondo oscuro, color por unidad y botones flotantes (vista previa)

- **Fondo oscuro:** fuera de las unidades las ondas quedan al 0.14, así que se quitaron los velos detrás de los textos (`.tide-ink`).
- **Color por unidad:** al llegar a una unidad, todo el fondo toma solo su color. Aparece el tinte de la unidad (`[data-tint]`, su tono profundo de `data/palettes.ts`) junto con su onda y su foto, y las otras cinco desaparecen. El cambio sigue al scroll y solo anima opacity y transform.
- **Botones flotantes:** en la portada Marea, `.btn-primary`, `.btn-ghost` y «Nuestros servicios» (`[data-float-btn]`) tienen sombra con brillo y un vaivén suave (propiedad `translate`). Crecen al pasar el cursor o al tocarlos (propiedad `scale`). Con «reducir movimiento» quedan quietos.

### Fase 7.5 · Marea publicada como página de inicio

- `pages/index.astro` ahora usa `HomeMarea` con `loadHome()`.
- Revisión en el sitio publicado (390 px y 1440 px):
  - Botones «Nuestros servicios» en las seis promociones.
  - Orden del héroe y clic en «Explorar el universo».
  - Cinco fotos dentro de las ondas al 30 %.
  - Botones flotando.
  - Sin desbordes ni errores.
  - La portada no lleva noindex.
- `/propuestas/marea` sigue disponible como página oculta.

### Fase 7.6 · Páginas de propuestas borradas

- A pedido del dueño se borraron `src/pages/propuestas/` (índice, `[id]`, fondos y marea) y `src/components/propuestas/`.
- La portada Marea vive en `pages/index.astro` y no dependía de esas páginas.
- Los fondos `fx/BgBokeh` y `fx/BgAurora` se conservan, aunque ya no los usa ninguna página.

### Fase 7.7 · Servicios en los anillos, botones centrados y universo sin «Cotizar»

- **Anillos con servicios** (`fx/LogoOrbit.astro`):
  - Los servicios de cada unidad salen de `data/orbitServices.ts` y la geometría de `lib/orbit/ringText.ts`, con pruebas en `tests/orbit-ring-text.test.ts`.
  - El texto va en curva (SVG `textPath`) por dentro de la línea del anillo y gira con su logo. Deja libre el espacio del logo a cada lado.
  - La línea va en el color de la unidad y el texto en una versión clara de ese color.
  - La letra mide de 12px (celular) a 15px. Si los servicios no caben en el anillo, se muestra solo el primero.
  - Los anillos se separaron (0.32 a 1.0) y en celular el universo usa todo el ancho.
- **Tarjeta de unidad:**
  - Al tocar un logo o su anillo, el giro se detiene y se abre un `<dialog>` modal con el nombre, los servicios en texto grande y «Ver unidad».
  - Se cierra con la X, con Esc o tocando fuera. Con teclado se abre con Enter sobre el logo y, al cerrarse, el foco vuelve al logo.
  - El `aria-label` del logo incluye sus servicios. Sin JS, el logo es un enlace normal a su unidad.
- **Botones centrados:**
  - En el carrusel, el par de botones va centrado. En celular van uno debajo del otro, con el mismo ancho (máximo 20rem).
  - «Ver galería completa» quedó centrado debajo de los trabajos y «Cotizar proyecto» va centrado.
  - El menú, WhatsApp y los controles del carrusel no se movieron.
- **Universo sin «Cotizar»:** con `explore="orbit"`, el héroe ya no lleva «Cotizar mi evento». Solo queda «Explorar el universo», centrado antes de los logos.

### Fase 7.8 · Logos del brandboard y Montarte → Danzarte

- **Logos** (del archivo *Brandboard Shunam* que mandó el dueño, en sus versiones para fondo oscuro). Están en `public/marca/`:
  - `shunam-isotipo.svg`: encabezado, pie y centro del universo.
  - `shunam-logo.svg`: el logotipo horizontal, guardado para usarlo después.
  - `<unidad>-logo.svg`: tarjetas y páginas de Foto y Video, Print, Ajaw y Leemba.
  - `<unidad>-isotipo.svg`: planetas del universo (campo `icon` en `data/units.ts`).
  - En el CMS se vaciaron `Unidades.logo` y `Ajustes.logo-grupo` para que se vean estos logos. Los PNG que el dueño había subido siguen en su biblioteca de medios.
  - Si el dueño sube otro logo desde el panel, ese se usa en todas partes, incluido el planeta.
  - Experience y Danzarte siguen sin logo y muestran su inicial.
- **Danzarte** (antes Montarte, «escuela de baile» (rojo)):
  - En el código: slug `danzarte`, página `/danzarte` y redirección 301 desde `/montarte`.
  - Conserva el color rojo #d32f2f.
  - En el universo, su anillo dice «Escuela • Baile • Coreografías».
  - En el CMS, la fila de Unidades se renombró: resumen nuevo, sin descripción, sin portada y con galería `danzarte` (todavía no existe).
  - La onda de fondo de Danzarte se quedó sin foto, porque la escenografía era de Montarte.
- **Contenido de Montarte que se ocultó pero sigue guardado:**
  - Los 4 servicios del cotizador (`unidad: montarte`) siguen en la colección Servicios.
  - La colección «Montarte» de Portfolio ya no sale en la galería (`RETIRED_GALLERY_COLLECTIONS`) ni en «Trabajos recientes».
  - La promoción «Todo listo para tu evento» quedó con `activo: false`.

### Fase 7.9 · Fotos reales, Danzarte retirado y editor de diseño

- **Danzarte fuera del sitio por ahora:**
  - Se quitó de `UNIT_SLUGS`, el universo, las paletas, las ondas, el pie («Unidades creativas») y la galería.
  - `/danzarte` y `/montarte` redirigen a la portada.
  - Lo que sigue guardado sin cambios: la fila de Unidades (e1a60ddf), los servicios `montarte` y la colección de Portfolio «Montarte». Para regresar Danzarte, basta con volver a poner su entrada en `data/units.ts`.
  - En el CMS se quitó «montaje» del lema de la portada (Textos `inicio-hero`).
- **Fotos reales del dueño en lugar de las imágenes con IA.** Se subieron 14 fotos a Medios de Wix. Los nombres de archivo y los textos alternativos son genéricos, sin nombres de personas.
  - **Portadas de Unidades:**
    - Foto y Video: sesión de XV.
    - Print: llaveros de XV.
    - Leemba: vals con chispas frías.
  - **Promociones:**
    - La 1 y la 4 usan fotos reales.
    - Nuevas: «Celebraciones con tema propio» (Ajaw, mesa de dulces) y «Recuerdos con el nombre de tu fiesta» (Print, llaveros). No tienen precios.
  - **Proyectos de la galería:** se les cambiaron la portada, la foto y el título para que digan lo que muestran:
    - Sesión de XV años
    - Primer cumpleaños
    - Servilleteros en corte láser (3 fotos)
    - Llaveros grabados personalizados (4 fotos)
    - Recuerdos para fiesta temática (3 fotos)
    - Decoración temática con globos
    - Mesa de pastel para XV años
    - XV años con chispas frías
  - **Proyectos ocultos** (`hidden: true`, no se borraron) porque no hay fotos reales para ellos: «Contenido audiovisual para festival» y «Show de luces y efectos».
  - **Experience** conserva sus imágenes con IA (portada, promoción 5 y 2 proyectos) hasta que haya fotos reales.
- **Editor de diseño** en el modo edición, con las pestañas «Diseño» y «Secciones». El archivo de lógica es `lib/design/design.ts` y la vista previa está en `lib/design/preview.ts`.
  - **Dónde se guarda:** en la fila `diseno` de Ajustes, como un JSON que se valida en el servidor (operación `diseno` en `/api/admin/guardar`).
  - **Diseño** (aplica a todo el sitio):
    - Tipografía de títulos: 10 opciones (Cinzel Decorative, la de Ajaw, es la original).
    - Tipografía de textos: 8 opciones.
    - Tamaño de títulos (80–130 %) y de textos (90–120 %).
    - Color principal de las páginas generales, con aviso de contraste. Las unidades conservan su color.
  - **Secciones** (portada): permite cambiar el orden, mostrar u ocultar cada sección y cambiar los títulos y subtítulos. Si un campo se deja vacío, se usa el texto original.
  - **Vista previa:** los cambios se ven al momento, sin recargar. Solo se publican al tocar «Guardar».
  - **Cómo se aplica en la página:**
    - `SiteLayout` escribe el CSS en `<style id="design-css">`.
    - Las fuentes de Google se cargan solo si se elige una distinta de las originales.
    - Los h1–h3 escalan con `--title-scale`.
