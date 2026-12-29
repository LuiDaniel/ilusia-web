# Ventas: tienda, pedidos y links

## Recorrido

1. El cliente elige un producto publicado, lo personaliza y ve la vista previa con marca de agua.
2. Envía el pedido con su nombre y WhatsApp. Recibe un **código de pedido** (por ejemplo `K7M2QX`) y un **link secreto para editar**.
3. Paga de una de estas formas:
   - **Yape o Plin:** escanea el QR que subiste en `/admin/yape` y te envía la captura por WhatsApp con ese código. Cuando llega el dinero, lo confirmas en el panel. Si no hay QR, te escribe para saber a dónde pagar.
   - **Tarjeta:** paga en la página de Mercado Pago y se confirma solo.
   - **Gratis** (precio 0): no paga nada. El pedido nace pagado y su link ya está activo.
4. Al confirmarse, el link para compartir se activa y empieza a contar su duración.

```
pedido:  pendiente ──confirmar──▶ pagado
             ├──rechazar──▶ rechazado ──confirmar──▶ pagado
             └──14 días──▶ cancelado

página:  pendiente ──▶ activa ◀──▶ bloqueada
```

## Reglas

- La página vence a los 12 meses de confirmar el pago (`DURACION_MESES` en `wrangler.jsonc`). Se puede renovar desde el panel.
- El precio y el nombre del producto quedan copiados en el pedido.
- El cliente puede editar su página antes y después de pagar, hasta que venza.
- El link lleva 10 caracteres al azar y Google no lo indexa. Quien tenga el link puede ver la página.
- No hay cuentas de clientes. El navegador recuerda el pedido y su clave en "Mis pedidos"; en otro dispositivo se entra con el link para editar.
- De la clave para editar solo se guarda una huella. Si el cliente la pierde, desde el panel se genera otra.
- Máximo 10 pedidos por hora desde una misma conexión.

## Limpieza automática

Cada día a las 08:00 UTC se borran **para siempre** los textos, fotos y canciones de:

- pedidos sin pagar o rechazados hace más de 14 días;
- páginas vencidas hace más de 30 días.

El pedido (nombre, contacto y monto) se conserva como registro de ventas.

## API de la tienda — `/api/tienda`

No necesita sesión.

| Petición | Qué hace |
|---|---|
| `GET /productos` | Catálogo |
| `GET /productos/:slug` | Detalle con los campos del formulario |
| `GET /productos/:slug/demo` | HTML con los datos de ejemplo y marca de agua |
| `POST /productos/:slug/vista` | Recibe los textos en JSON y devuelve el HTML con marca de agua |
| `POST /productos/:slug/pedidos` | Crea el pedido. Devuelve `pedido`, `codigo`, `clave` y `link_editar` |

El pedido se envía como `multipart/form-data`:

- `cliente` y `contacto`
- `datos`: JSON con los textos, por ejemplo `{"nombre":"Ana"}`
- `foto:<campo>`: una imagen por cada campo de foto. JPG, PNG o WebP; 2 MB cada una y 12 MB en total
- `audio:<campo>`: una canción por cada campo de audio. MP3 o M4A de hasta 10 MB; con las fotos, 15 MB en total

Si algo está mal, `error.campos` indica qué corregir en cada campo.

## API de edición — `/api/editar/:codigo`

Lleva la cabecera `Authorization: Bearer <clave>`.

| Petición | Qué hace |
|---|---|
| `GET` | Estado, contacto, campos, datos, `yape` (la imagen del QR, o `null`) y `link` si ya está activa |
| `GET /vista` | HTML de la página, con marca de agua si no está pagada |
| `POST /tarjeta` `{ "correo": "" }` | Abre el pago en Mercado Pago y devuelve su dirección en `url` |
| `PUT` | Guarda. Igual que el pedido, sin contacto. Se conservan las fotos y canciones no enviadas; `quitar=<campo>` elimina una |

## API de pedidos — `/api/admin/pedidos`

Exige sesión del panel.

| Petición | Qué hace |
|---|---|
| `GET /?estado=&buscar=&antes=` | Lista de hasta 100. `antes` recibe el `creado_en` del último para pedir más |
| `GET /:id`, `GET /:id/vista` | Detalle y página |
| `POST /:id/confirmar` | Marca el pago y activa el link |
| `POST /:id/rechazar` `{ "nota": "" }` | Rechaza un pedido pendiente |
| `POST /:id/pagina` `{ "estado": "bloqueada" }` | Desactiva el link, o lo reactiva con `activa` |
| `POST /:id/renovar` | Suma otro plazo |
| `POST /:id/clave` | Crea un link de edición nuevo y anula el anterior |

## Tarjeta: Mercado Pago

Usa Checkout Pro con la API de Orders (`src/pagos.ts`). La tienda nunca ve la tarjeta.

**Está apagado hasta que existan sus dos claves.** Se guardan como secretos de Cloudflare, nunca en el código:

| Secreto | De dónde sale, en [Tus integraciones](https://www.mercadopago.com.pe/developers/panel/app) |
|---|---|
| `MP_TOKEN` | Credenciales → Producción → *Access Token* |
| `MP_FIRMA` | Configuración de Webhooks → *Clave secreta*, después de guardar la dirección de los avisos |

1. Crea la aplicación con **Checkout Pro** y tipo de API **Orders**.
2. En Webhooks, modo **Producción**, pon `https://<tu dirección>/api/pagos/mercadopago` y marca solo **Order (Mercado Pago)**.
3. Guarda cada clave con `npx wrangler secret put MP_TOKEN` y `npx wrangler secret put MP_FIRMA`. Para apagar la tarjeta, borra cualquiera de las dos con `npx wrangler secret delete`.

Las credenciales de **prueba** van solo en `.dev.vars`, en tu computadora (`node scripts/tarjeta-prueba.mjs` las guarda sin mostrarlas): en la tienda real, cualquiera podría "pagar" con una tarjeta de prueba. Para que `npm run dev` las lea, agrega `"MP_TOKEN", "MP_FIRMA"` a `secrets.required` en `wrangler.jsonc` solo mientras pruebas: si se quedan ahí y faltan en Cloudflare, no deja publicar. Paga desde una ventana de incógnito, sin entrar a Mercado Pago.

- **El link se activa solo si lo confirma la API de Mercado Pago**, en soles y por el total. El aviso solo trae el número de orden; si no llega, se pregunta cuando el cliente vuelve a su pedido.
- **Lo que no cuadra** (pagó dos veces, pagó de menos, se devolvió el dinero) queda en la nota del pedido, en el panel. Ningún aviso bloquea un link por su cuenta.
- **No ofrece** Yape ni PagoEfectivo: Yape se cobra con el QR, sin comisión.
- **`SIN_TARJETA`**, en `wrangler.jsonc`, lista los productos que no se cobran con tarjeta. Está la invitación de Avengers, porque las pasarelas suelen prohibir vender marcas ajenas.

## Avisos de ventas

`src/avisos.ts` avisa de cada pedido nuevo, de cada pago con tarjeta y de los pagos que hay que revisar. Llevan el producto, el total y el código, **nunca el nombre ni el teléfono del cliente**, porque pasan por servicios ajenos. Si un aviso falla, el pedido igual se guarda.

- **Notificaciones del navegador:** se activan en el panel, en Pedidos → Avisos, una vez en cada celular o computadora. En iPhone, primero hay que agregar el panel a la pantalla de inicio. Van cifradas y no necesitan ninguna cuenta: la llave de la tienda se crea sola y se guarda en `ajustes`. Si se borra, hay que volver a activarlas en cada dispositivo.
- **Telegram:** en Telegram, escríbele `/newbot` a **@BotFather**, guarda la clave que te da con `npx wrangler secret put TELEGRAM_TOKEN` y toca Conectar Telegram en la misma página. Solo se conecta el chat que abre el link del panel, aunque otra persona encuentre el bot.

## Cómo lo usan las pantallas

- La vista en vivo y la de edición se piden con `fetch` y se muestran en un `<iframe srcdoc>` con `sandbox`. **Nunca sin `sandbox`.**
- La foto se reduce en el navegador antes de enviarla. Así pesa menos y se elimina la ubicación que guardan los celulares.
- En la vista en vivo, el navegador pone la foto elegida en lugar de la de ejemplo, sin subirla. La canción elegida se escucha en el formulario; en la vista suena la de ejemplo hasta que se envía.
