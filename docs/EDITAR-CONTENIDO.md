# Cómo editar la información de Universo Shunam

Todo el contenido que cambia seguido se edita en el **panel de Wix**, sin tocar código y sin
volver a publicar el sitio: guardas en el panel y el cambio aparece al recargar la página.

Entra a tu panel: <https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e>

> **Más fácil:** desde el sitio mismo. En el pie de página toca **Acceso administrador**, entra
> con tu cuenta y usa la barra de abajo para editar textos, servicios, precios y contacto, y
> para ver las **Cotizaciones recibidas**. Detalles en `docs/FASE-6.md`.

> Regla de oro: en cada colección hay una columna **clave** o **slug**. **No la cambies**: el sitio
> la usa para saber dónde va cada dato. Cambia libremente las demás columnas.

## Accesos directos

| Qué quieres cambiar | Dónde |
|---|---|
| WhatsApp, teléfono, correo, ubicación, horario, redes | [Ajustes del sitio](https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e/wix-cms/data/Ajustes) |
| Textos de Inicio y Nosotros | [Textos](https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e/wix-cms/data/Textos) |
| Nombre, resumen, descripción e imagen de cada unidad | [Unidades](https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e/wix-cms/data/Unidades) |
| Servicios que aparecen en el cotizador y en cada unidad | [Servicios](https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e/wix-cms/data/Servicios) |
| Ver y dar seguimiento a las cotizaciones recibidas | [Cotizaciones](https://manage.wix.com/dashboard/7d82ea95-c739-4104-9673-0bf2571ac68e/wix-cms/data/Cotizaciones) |
| Fotos y proyectos de la galería | Panel → **Portfolio** |
| Aviso por correo de cotizaciones | Panel → **Automatizaciones** → "Aviso de nueva cotización" |

En el panel también lo encuentras en el menú **CMS** con el nombre de la colección.

## 1. Ajustes del sitio (WhatsApp y contacto)

Cada fila es un dato. Escribe en la columna **Valor**; la columna **Cómo llenarlo** te dice el
formato. Si un valor está vacío, ese dato no se muestra en el sitio.

| Dato (clave) | Dónde aparece | Formato |
|---|---|---|
| Número de WhatsApp (`whatsapp`) | Botón flotante en todas las páginas, pie y Contacto | Lada de país + número, solo dígitos: `529981234567` |
| Mensaje inicial de WhatsApp (`whatsapp-mensaje`) | Texto ya escrito al abrir el chat | Texto libre |
| Teléfono (`telefono`) | Pie y Contacto (se puede tocar para llamar) | Como quieras que se vea: `998 123 4567` |
| Correo de contacto (`correo`) | Pie y Contacto | Un correo válido |
| Ciudad o dirección (`ubicacion`) | Pie y Contacto | Texto libre |
| Horario de atención (`horario`) | Pie y Contacto | Texto libre |
| Instagram, Facebook, TikTok | Pie y Contacto | Enlace completo que empiece con `https://` del sitio de esa red |

El **botón de WhatsApp no aparece hasta que llenes el número**. Un número con letras o muy
corto se ignora, para que el botón nunca lleve a un chat equivocado.

## 2. Textos de Inicio y Nosotros

Colección **Textos**: `titulo`, `cuerpo` (separa párrafos con una línea en blanco) e `imagen`.

- Inicio: `inicio-hero`, `inicio-grupo`, `inicio-filosofia`.
- Nosotros: `nosotros-historia` (bloque principal) y las demás filas que empiezan con `nosotros-`.
  El campo `orden` decide en qué orden salen.

## 3. Unidades

Colección **Unidades**, una fila por empresa (no cambies `slug`): `nombre` (corto, en el menú),
`titulo` (nombre completo), `resumen` (tarjetas), `descripcion` (página de la unidad), `imagen`
y `coleccionGaleria` (slug de la colección de Portfolio que se muestra en su página).

## 4. Servicios

Colección **Servicios**: `nombre`, `unidad` (exactamente uno de: `foto-video`, `print`, `ajaw`,
`leemba`, `experience`, `danzarte`), `descripcion`, `orden` y `activo`. Desmarca **activo**
para ocultar un servicio sin borrarlo.

## 5. Cotizaciones recibidas

- Cada solicitud del cotizador se guarda en **Cotizaciones** con su folio (`US-AAMMDD-XXXXXX`).
- **Te llega un correo** a la cuenta de dueño del sitio en Wix cada vez que entra una nueva,
  con un botón que abre esta colección.
- Cambia **estado** (`nueva` → `en-revision`, `cotizada`, `cerrada`) para darles seguimiento.
- El correo sale de la automatización "Aviso de nueva cotización". Desde **Automatizaciones**
  puedes cambiar su texto o pausarla.

## 6. Galería y fotos

**Lo más fácil: desde el sitio.** Entra en `/acceso-administrador`, toca **Editar** y abre la
pestaña **Fotos**. Ahí puedes, desde el celular:

- Cambiar o quitar la **portada de cada unidad**, la imagen de **Inicio («El grupo»)** y la de
  **Nosotros**.
- En **Galería de trabajos**: elegir la unidad, crear un álbum (nombre + portada), cambiarle
  nombre o portada, agregar varias fotos a la vez (hasta 20 por tanda), cambiar una foto,
  moverla (← →) o borrarla, y borrar un álbum completo (pide confirmación).

Las fotos se guardan **al momento** (no hace falta «Guardar»). Tu teléfono las reduce a
2400 px antes de subirlas a la biblioteca de medios de Wix.

También puedes usar el panel de Wix → **Portfolio**. Crea proyectos y súbeles fotos. Una colección cuyo slug coincida con el
`coleccionGaleria` de una unidad aparece sola en la página de esa unidad.

## 7. Diseño: tipografías, tamaños, color y secciones

En el modo edición, abre el panel y usa estas pestañas:

- **Diseño:**
  - Elige la letra de los títulos y la de los textos. Cada opción se muestra escrita con su letra.
  - Mueve las barras de tamaño.
  - Elige el color principal. Si sale el aviso en rojo, ese color se leerá mal: elige uno más claro.
  - El botón «Volver a… originales» regresa todo como estaba.
- **Secciones** (portada):
  - Con ↑ y ↓ cambias el orden de las secciones.
  - Con el ojo ocultas o muestras una sección.
  - Toca el nombre de una sección para cambiar su título y su subtítulo. Si dejas un campo vacío, se queda el texto original.

Los cambios se ven al momento. Toca **Guardar** para publicarlos, o sal sin guardar para dejar todo como estaba.

## Lo que sí requiere código

Paletas de color, tipografías, el orden de las secciones y el menú principal. Pídeselo al equipo
de desarrollo; están documentados en `README.md`.

### Logos

En la pestaña **Fotos** del modo edición está la sección **Logos**: el emblema de Shunam, que se ve en el encabezado y el pie, y el logo de cada unidad. Usa un PNG con fondo transparente. «Volver al original» regresa al logo que trae el sitio.

### Banner principal (Inicio)

En **Fotos → Banner principal** están las promociones que cambian solas en la parte de arriba de Inicio. Puedes:
- crear una nueva (título, texto, botón, enlace y foto);
- cambiar su foto o sus textos (toca «Guardar textos»);
- ordenarlas con ↑ ↓, ocultarlas o borrarlas.

El enlace puede ser una página del sitio (por ejemplo `/cotizar` o `/ajaw`) o una dirección que empiece con `https://`. Usa fotos horizontales.
