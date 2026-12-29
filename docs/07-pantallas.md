# Pantallas y estilo

Las pantallas están en `public/`: HTML, CSS y JavaScript sin compilar.

| Dirección | Archivo | Para qué |
|---|---|---|
| `/` | `index.html` | Inicio: celular con la animación (notificación, chat, link, regalo y respuesta), los 3 regalos más nuevos y cómo funciona |
| `/regalos`, `/regalos?categoria=X` | `regalos.html` | Catálogo completo, con filtro por categoría |
| `/reino`, `/reino?momento=X` | `reino.html` | El Reino: la tienda medieval, con ocho momentos para parejas |
| `/vip` | `vip.html` | Servicio VIP: páginas hechas desde cero. El formulario arma el mensaje y lo abre en WhatsApp; no guarda nada |
| `/p/:slug` | `producto.html` | Detalle y demo |
| `/crear/:slug` | `crear.html` | Personalizar con vista en vivo y continuar al pago |
| `/editar/:codigo#clave` | `editar.html` | Estado del pedido, pago, link para compartir y cambios |
| `/mis-pedidos` | `mis-pedidos.html` | Los pedidos hechos en ese dispositivo, sin usuarios ni contraseña. Se guardan en el navegador (`mis-pedidos.js`) |
| `/libro-de-reclamaciones` | `libro-de-reclamaciones.html` | Registrar un reclamo o una queja y guardar la hoja en PDF |
| `/privacidad`, `/condiciones` | `privacidad.html`, `condiciones.html` | Páginas legales. Si cambia cuánto se guardan los datos (`src/limpieza.ts`) o la duración, hay que cambiarlas también |
| `/admin/entrar` | `admin/entrar.html` | Contraseña |
| `/admin/resumen` | `admin/resumen.html` | Inicio del panel: ingresos, visitas, de mirar a comprar, productos, espacio usado y últimos pedidos |
| `/admin/productos`, `/:id` | `admin/productos.html`, `admin/producto.html` | Lista y edición |
| `/admin/reclamos`, `/:id` | `admin/reclamos.html`, `admin/reclamo.html` | Libro de Reclamaciones: lista, respuesta y copia. Se entra desde Pedidos |
| `/admin/pedidos`, `/:id` | `admin/pedidos.html`, `admin/pedido.html` | Lista, pago y página del cliente |
| `/admin/avisos` | `admin/avisos.html` | Avisos de ventas: activar las notificaciones de ese dispositivo y conectar Telegram. Se entra desde Pedidos |
| `/admin/yape` | `admin/yape.html` | Subir, cambiar o quitar el QR de Yape. Se entra desde Pedidos y desde el resumen |

## Datos del negocio

En `public/js/config.js` van la moneda, tu WhatsApp, y tu nombre, RUC, dirección y correo, que salen en las páginas legales. El QR de Yape no va aquí: se sube en `/admin/yape`. Lo que esté vacío no se muestra. En `vipDesde` va desde cuánto cuesta el servicio VIP; vacío, dice "Precio según tu idea". Todo ese archivo es público: no pongas nada secreto.

## Compartir y Google

- **Al compartir:** `src/compartir.ts` pone la imagen, el título y el texto que muestran WhatsApp y las redes. El inicio y el catálogo usan `public/img/compartir-diluzes.jpg`; cada producto, su portada; y cada regalo vendido, la imagen de su HTML o, si no trae, la de Diluzes.
- **WhatsApp recuerda la vista previa** de un link ya compartido. Si cambia la imagen, conviene cambiar también el nombre del archivo.
- **Portadas:** el panel las reduce a menos de 500 KB antes de subirlas, porque WhatsApp no muestra las muy pesadas.
- **Google:** `/sitemap.xml` se actualiza solo con lo que está a la venta. Cada producto lleva su precio en datos que Google entiende. El panel, los pedidos y los regalos vendidos llevan `noindex`.

## Estilo

- **Tienda:** `public/css/tienda.css`. Los colores están al inicio, en `:root`: lila de base (`--c1` a `--c3`) y turquesa (`--a1`) solo para los botones.
- **Animación del celular:** está en `public/js/inicio.js`. Los tiempos y el orden se cambian en `grupos`; los textos y las fotos de cada ocasión, en `OCASIONES`; los demás mensajes del chat, en `public/index.html`. No usa el nombre ni el logo de WhatsApp.
- **Tarjeta de oro:** `public/css/vip.css` y `public/js/tarjeta.js`. Grande solo en `/vip`, donde lleva grabado el nombre que se escribe. En el inicio (debajo de los productos) y al final del catálogo va en una franja baja (`.vip.corta`), para no alejar los productos. Se inclina con el mouse o al bajar por la página. El dorado se usa solo ahí.
- **Cuadro medieval:** está en el inicio, debajo de los productos (`public/css/reino.css`, `public/js/reino.js`). El video va en `public/video`, en dos formatos (AV1, más liviano, y H.264, el que entiende el iPhone); pasa por el servidor para entregarse por partes, porque sin eso el iPhone no lo reproduce. Se descarga al acercarse, se detiene al salir de la vista y se puede pausar. El botón es `reino-boton.webp`, con el texto dentro de la imagen; las flechas (dos en computadora, una en celular) y las enredaderas de dos esquinas son `reino-flechas.webp`, `reino-flecha.webp`, `reino-hiedra-abajo.webp` y `reino-hiedra-arriba.webp`, dibujadas en 3D y con su sombra incluida. Arriba, junto al título, va la tarjetita `.reino-mini` (imágenes `reino-mini*.webp`; el título y el botón son dibujos: `reino-titulo.webp` y `reino-entrar.webp`); en el celular es una franja baja. Los dos abren `/reino`, igual que la categoría Medieval, que va primero y lleva una foto de fondo (`reino-icono.webp`, en `tienda.css`).
- **El Reino** (`/reino`): la tienda medieval, con aspecto propio (`public/reino.html`, `public/css/mundo.css`, `public/js/mundo.js`). Un producto aparece ahí si en el panel está marcado como **Medieval**, y entra en cada momento (Juntos, Perdóname, Peleados…) según sus otras categorías: la relación está en `public/js/momentos.js`. En el panel, al marcar Medieval aparecen los ocho momentos por su nombre; no se guardan aparte, solo marcan sus categorías. Un momento sin productos ofrece el servicio VIP. Con un solo producto se ve abierto como un libro; con más, en cartas. `?momento=perdoname` abre directo uno. El muro (`reino-muro.webp`, con musgo, se repite sin costura) va pegado a la página; encima van enredaderas (`reino-hiedra-muro-1` y `-2`) y antorchas (`reino-antorcha`, con la llama animada `reino-fuego`; quien pide menos movimiento ve `reino-fuego-quieto`). Cada momento tiene cuatro dibujos propios en `public/img`: `momento-X` (escena), `titulo-X` (nombre en oro), `placa-X` (botón) y `adorno-X` (lo que sobresale de la carta). El marco (`reino-marco.webp`) y la placa (`reino-placa.webp`) se estiran con `border-image`, sin deformar las esquinas.
- **Panel:** usa `tienda.css` y encima `public/css/panel.css`, con lo que solo tiene el panel.
- **Logo:** una caja que se abre y un corazón que sale, en morado y coral. El dibujo está en `piezas.js` (`LOGO`) y toma el color del texto; el del corazón es `--corazon`. En `public/img/` están el icono de la pestaña, el de iPhone y la imagen que sale al compartir. Google no acepta iconos SVG: por eso el inicio enlaza `icono-192.png` y existe `public/favicon.ico`. Si cambia el logo, hay que rehacer los dos sin cambiarles el nombre. La animación del inicio usa las mismas formas, en `index.html`.
- **Piezas compartidas:** `public/js/piezas.js` tiene los iconos, la luz de la barra y el gesto con resorte. Se carga antes que la página.
- La barra debe ser idéntica en todas las páginas de la tienda. Tiene Inicio, Regalos, VIP y Cómo funciona; en el celular VIP es una tarjetita de oro. Si cambia una, cambian todas: `index`, `regalos`, `reino`, `vip`, `producto`, `crear`, `editar`, `mis-pedidos`, `libro-de-reclamaciones`, `privacidad`, `condiciones` y `404`. Todas llevan abajo el link al Libro de Reclamaciones, que la ley pide siempre visible. Lo mismo con la del panel: `resumen`, `productos`, `producto`, `pedidos`, `pedido`, `reclamos`, `reclamo`, `avisos` y `yape`.
- Las categorías son una lista fija en `public/js/categorias.js`, cada una con su icono de `piezas.js`. En el panel solo se marcan. La tienda muestra las que tienen al menos un regalo publicado.
- Cada producto es vertical u horizontal (se elige en el panel). El horizontal se muestra en un celular acostado y en grande, con la información debajo. Los estilos están al final de `tienda.css`.
- Los archivos JavaScript usan los `id` y los `data-` del HTML: se pueden mover, pero no quitar.

Los bocetos de `diseno/` no forman parte de la web publicada.
