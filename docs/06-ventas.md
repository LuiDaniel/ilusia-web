# Ventas: tienda, pedidos y links

## Recorrido

1. El cliente elige un producto publicado, lo personaliza y ve la vista previa con marca de agua.
2. Envía el pedido con su nombre y WhatsApp. Recibe un **código de pedido** (por ejemplo `K7M2QX`) y un **link secreto para editar**.
3. Paga por fuera y te avisa con ese código.
4. Confirmas el pago en el panel. El link para compartir se activa y empieza a contar su duración.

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
| `GET` | Estado, contacto, campos, datos y `link` si ya está activa |
| `GET /vista` | HTML de la página, con marca de agua si no está pagada |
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

## Cómo lo usan las pantallas

- La vista en vivo y la de edición se piden con `fetch` y se muestran en un `<iframe srcdoc>` con `sandbox`. **Nunca sin `sandbox`.**
- La foto se reduce en el navegador antes de enviarla. Así pesa menos y se elimina la ubicación que guardan los celulares.
- En la vista en vivo, el navegador pone la foto elegida en lugar de la de ejemplo, sin subirla. La canción elegida se escucha en el formulario; en la vista suena la de ejemplo hasta que se envía.
