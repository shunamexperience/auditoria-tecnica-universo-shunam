# Fase 5: aviso por correo, contenido editable y WhatsApp

## Aviso por correo de cada cotización

- Automatización de Wix **"Aviso de nueva cotización"** (ID `5ee8efa7-0e23-4ed3-b332-bb725fa265a4`),
  **activa**, origen `USER`. Se edita o pausa en Panel → Automatizaciones.
- Disparador: CMS **"Item added"** (`domain_events_wix.data.v2.data_item-created`) con el filtro
  de colección `Cotizaciones`. No requirió cambios de código: `/api/cotizaciones` ya inserta en
  esa colección y el evento de Wix Data dispara el correo.
- Acción: **Send an email** (`triggered-emails`), destinatario **SITE_OWNER** (verificado con Get
  Automation Email Action), tipo `BUSINESS_CRITICAL` (aviso operativo al dueño, no marketing:
  llega aunque el dueño no esté suscrito a correos promocionales). Contenido MJML en español con
  un botón a `…/wix-cms/data/Cotizaciones`.
- El correo no trae los datos del cliente: la API documentada solo permite marcadores que la
  acción ya pasa, y no hay un mapeo documentado de los campos de la fila. Los datos completos
  están en la colección (un clic desde el correo). Si se quieren en el cuerpo, se agregan desde
  el editor de correo de la automatización.
- Construido con las recetas `wix-manage/references/automations` (Resolve Triggers/Actions, Get
  Trigger, Dynamic Schema, Generate Action Input Mapping, Validate → Create INACTIVE → Get →
  Validate ACTIVE → Update → Get).

## Contenido editable: colección "Ajustes"

- Nueva colección **Ajustes del sitio** (`Ajustes`): `clave`, `nombre`, `valor`, `ayuda`,
  `orden`. Lectura pública, escritura solo administradores.
- Claves: `whatsapp`, `whatsapp-mensaje`, `telefono`, `correo`, `ubicacion`, `horario`,
  `instagram`, `facebook`, `tiktok`. Se crearon **vacías** (salvo el mensaje inicial de
  WhatsApp, que es un texto genérico editable): no se inventaron datos de contacto.
- `src/lib/content/settings.ts`: lee la colección y valida cada valor (WhatsApp 10 a 15
  dígitos; correo con formato válido; redes solo `https://` del dominio de la red). Un valor
  vacío o inválido oculta el dato. Si el CMS falla, el sitio sigue sin esos datos.
- Guía para el dueño con accesos directos a cada colección: `docs/EDITAR-CONTENIDO.md`.

## Botón de WhatsApp

- `src/components/layout/WhatsAppButton.astro`, en `SiteLayout` (todas las páginas). Enlace
  `https://wa.me/<número>?text=<mensaje>` en pestaña nueva, con `rel="noopener noreferrer"`.
- 56×56 px en móvil (solo ícono con etiqueta accesible), con texto "WhatsApp" desde 768 px.
  Contraste ícono/fondo 8.59:1. Respeta el área segura del iPhone y la preferencia de reducir
  movimiento. No se imprime.
- Se ubica a 80 px del borde inferior para no quedar bajo la etiqueta "Built on WIX Headless"
  que Wix fija abajo a la derecha (de 20 a 64 px del borde).
- **No aparece hasta que el dueño llene el número** en Ajustes.

## Pie y Contacto

- `SiteFooter.astro`: columna "Contacto" con los datos llenos (WhatsApp, teléfono `tel:`,
  correo `mailto:`, ubicación, horario y redes). Sin datos, la columna no aparece.
- `/contacto`: tarjetas con los canales llenos y un recuadro para ir al cotizador. Sin datos,
  muestra un aviso honesto "en preparación" y el recuadro del cotizador.

## Pruebas

- `tests/settings.test.ts`: 7 pruebas (WhatsApp, enlace, redes, correo, tel:, CMS caído). En
  total 44 pruebas en verde.
- En vivo, con valores ficticios temporales (`52 000 000 0000`), borrados al terminar: botón
  visible, sin choque con la etiqueta de Wix y sin desbordes en iPhone 13, iPhone SE, Pixel 7,
  iPad Mini y escritorio, en `/`, `/contacto` y `/ajaw`; pie y tarjetas de contacto correctos.
- Cotización de prueba por el formulario real: folio `US-261221-E6HWE8`, guardada en
  Cotizaciones (evento que dispara el correo). La API pública no expone el historial de
  ejecuciones: la llegada del correo se confirma en la bandeja del dueño.
- `qa-visual` y `qa-motion`: sin incidencias. Contraste: todos los pares ≥ 4.5:1.

## Pendiente

- El dueño llena WhatsApp y los demás datos en Ajustes.
- Confirmar que llegó el correo de la cotización de prueba y borrar las cotizaciones de prueba.
- Formulario de contacto con Wix Forms (el cotizador ya cubre las solicitudes de proyecto).
