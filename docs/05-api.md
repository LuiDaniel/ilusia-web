# API del panel

Base: `/api/admin`. Envía y recibe JSON, salvo donde se indica. Todo lo de `/productos` exige sesión.

## Acceso

| Petición | Qué hace |
|---|---|
| `POST /entrar` `{ "clave": "..." }` | Abre la sesión |
| `POST /salir` | Borra la cookie de este navegador |
| `GET /sesion` | Responde `{ "activa": true }` o `false` |

## Productos

| Petición | Qué hace |
|---|---|
| `GET /productos?estado=&buscar=` | Lista. Sin `estado`, omite los archivados |
| `POST /productos` | Crea un borrador. Solo `nombre` es obligatorio |
| `GET /productos/:id` | Detalle con campos, archivos y `faltantes` para publicar |
| `PATCH /productos/:id` | Cambia `nombre`, `slug`, `descripcion`, `categorias` (nombres de la lista fija de `categorias.js`, hasta 8), `precio` (en centavos), `orientacion` (`vertical` u `horizontal`) o `solo_link` (`true` o `false`) |
| `DELETE /productos/:id` | Borra el producto y sus archivos. No se puede deshacer |
| `POST /productos/:id/estado` `{ "estado": "publicado" }` | Publica, oculta, archiva o restaura |
| `PUT /productos/:id/portada` | El cuerpo es la imagen: JPG, PNG o WebP, hasta 2 MB |
| `POST /productos/:id/archivos?nombre=assets/a.mp4` | Guarda un archivo suelto; el cuerpo es el archivo. Responde su `id` |
| `POST /productos/:id/versiones` | Crea una versión nueva con los archivos |
| `PUT /productos/:id/campos` | Guarda la lista completa de campos, en el orden del formulario |
| `GET /productos/:id/vista` | HTML con los datos de ejemplo, para un `<iframe>` |

### Subir archivos

Se envía un formulario `multipart/form-data`:

- `archivos`: uno o varios, hasta 15 MB en total. Aquí van siempre el `index.html` y el `campos.json`, si lo hay ([formato](03-formato-producto.md#configurar-los-campos-desde-la-carpeta)). Los que no se envían se conservan de la versión anterior.
- `subidos`: JSON con los guardados sueltos, `[{ "nombre": "assets/a.mp4", "tam": 1234, "id": "..." }]`. Así se suben los videos. Lo que ninguna versión use se borra después de un día.
- `quitar`: nombre de un archivo a retirar; se puede repetir.

Con `?simular=1` no guarda nada (los `subidos` pueden ir sin `id`): revisa los archivos y responde qué campos se agregarían o quitarían:

```json
{ "diferencias": { "agregados": ["foto"], "quitados": ["fecha"] } }
```

### Un campo

```json
{
  "nombre": "nombre_pareja",
  "etiqueta": "¿Para quién es?",
  "tipo": "texto",
  "obligatorio": true,
  "limite": 40,
  "ejemplo": "Ana"
}
```

Tipos: `texto`, `texto_largo`, `fecha`, `hora`, `foto`, `audio`, `color`, `enlace`, `whatsapp`. `limite` solo se usa en los textos; en los demás es `null`. En `audio`, `ejemplo` es la canción por defecto y `recibe` dice si se le pide al cliente.

## Libro de Reclamaciones

| Petición | Qué hace |
|---|---|
| `POST /api/libro` | Pública. Registra una hoja y responde la constancia con su número. Máximo 10 por hora y conexión |
| `GET /reclamos?estado=pendiente` | Lista. Primero las que faltan responder. Sin `estado`, todas (hasta 200) |
| `GET /reclamos/:id` | La hoja completa, con `responder_hasta` |
| `POST /reclamos/:id/responder` `{ "respuesta": "..." }` | Guarda la respuesta, una sola vez. No la envía: eso se hace por correo desde el panel |

Los campos de la hoja están en `src/reclamos.ts` y siguen el Anexo 1 del D.S. 011-2011-PCM. El plazo cuenta 15 días de lunes a viernes; no conoce los feriados, así que nunca da una fecha posterior a la real. La limpieza diaria borra las respondidas que pasan los dos años.

## Avisos de ventas

Con contraseña, bajo `/api/admin/avisos`. El envío está en `src/avisos.ts`.

| Petición | Qué hace |
|---|---|
| `GET /` | Llave pública para suscribirse, cuántos navegadores hay y si Telegram está `sin_bot`, `sin_conectar` o `conectado` |
| `POST /navegador` | Guarda la suscripción del navegador y le envía el primer aviso. `/navegador/quitar` la borra |
| `POST /telegram/enlace` | Da el link que abre el bot, con un código que sirve una vez |
| `POST /telegram/conectar` | Busca ese código en los mensajes del bot y guarda el chat. `/telegram/quitar` lo borra |
| `POST /prueba` | Envía un aviso a todos y dice cuántos llegaron |

## Resumen, QR de Yape y visitas

| Petición | Qué hace |
|---|---|
| `GET /resumen?dias=30` | Todo lo del resumen. `dias`: 7, 30, 90, 365 o 0 (todo). Los montos van en centavos |
| `GET /resumen/espacio` | Lo que ocupan los archivos y la base. Va aparte porque recorre todos los archivos |
| `GET /yape` | `{ "qr": "/yape/….jpg" }`, o `null` si no se subió |
| `PUT /yape` | El cuerpo es la imagen: JPG, PNG o WebP, hasta 2 MB. Reemplaza la anterior |
| `DELETE /yape` | Quita el QR |
| `POST /api/visita` `{ "ruta": "/p/x", "de": "www.google.com", "campana": "" }` | Pública. La envía cada página al abrirse (`piezas.js`). Responde 204, cuente o no |

La tabla `visitas` guarda solo totales por día (`src/visitas.ts`): página, producto, de dónde llegó, región y tipo de equipo. No guarda IP ni usa cookies. `LIMITE_VISITAS`, en `wrangler.jsonc`, frena a quien envíe más de 60 por minuto.

## Errores

```json
{ "error": { "codigo": "datos", "mensaje": "Revisa los datos.", "detalles": ["Escribe el nombre."] } }
```

`mensaje` y `detalles` se pueden mostrar tal cual en pantalla.

| Estado | Motivo |
|---|---|
| 400 | Datos o archivos inválidos |
| 401 | Sin sesión o contraseña incorrecta |
| 403 | La petición viene de otra web |
| 404 | No existe |
| 409 | Dirección repetida, producto incompleto o cambio no permitido |
| 413 / 415 | Archivo muy pesado / no es una imagen válida |
| 429 | Demasiados intentos de entrar |
