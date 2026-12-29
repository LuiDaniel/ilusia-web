# Panel de productos

## Pantallas

### 1. Entrar — `/admin/entrar`

Un campo de contraseña. Si es incorrecta, lo dice y permite reintentar. Tras 5 fallos seguidos, bloquea los intentos durante 15 minutos.

### 2. Resumen — `/admin/resumen`

Es lo primero que se ve al entrar (`/admin` lleva aquí). Arriba, lo que falta hacer: pagos por confirmar, reclamos y subir el QR de Yape. Después, con las fechas que se elijan (7, 30 o 90 días, 12 meses o todo):

- **Ingresos y ventas:** por el día en que se confirmó el pago, en hora de Perú, sin descontar la comisión de Mercado Pago.
- **Visitas:** cuántas veces llegó alguien desde fuera de la tienda. "Páginas vistas" cuenta también cada página que abrió después. No suma a los robots ni a quien vende mientras tenga abierta su sesión del panel.
- **De mirar a comprar,** formas de pago, estado de los pedidos, y de dónde, con qué y a qué páginas llegan.
- **Cada producto:** vistas, pedidos, ventas, veces que se abrieron sus regalos e ingresos.

Abajo, lo que no depende de las fechas: el espacio usado en R2 (10 GB gratis) y en la base D1 (500 MB en el plan gratuito), qué ocupa más, los regalos activos y los últimos pedidos.

Las visitas se cuentan desde el 29/12/2026: antes no se medían. Para saber de qué publicación viene la gente, agrega `?utm_source=tiktok` (o `instagram`, `facebook`, `whatsapp`) al link que publiques.

### 3. Productos — `/admin/productos`

Lista con portada, nombre, categorías, precio, estado y fecha del último cambio.

- Botón principal: **Agregar producto**.
- Buscar por nombre y filtrar por estado.
- Acciones por producto: editar, ver, publicar u ocultar, archivar.
- Sin productos: explica en una frase qué hacer y muestra **Agregar producto**.

### 4. Producto — `/admin/productos/:id`

**Agregar producto** abre `/admin/productos/nuevo`: se sube la carpeta, y su `ficha.json` llena los datos (ver `03-formato-producto.md`), o se empieza escribiendo el nombre.

La misma pantalla sirve para crear y editar. Tiene cuatro partes:

| Parte | Contenido |
|---|---|
| Datos | Nombre, dirección (`slug`), descripción, categorías (se marcan de una lista fija, hasta 8), precio, portada vertical (3 a 4) y cómo se mira: vertical u horizontal |
| Archivos | `index.html` y los archivos que usa |
| Campos | Los que se detectaron en el HTML, con su configuración |
| Vista previa | El producto con datos de ejemplo, en tamaño celular o escritorio |

## Estados

```
borrador ──publicar──▶ publicado ──ocultar──▶ oculto
                           ▲                    │
                           └──────publicar──────┘
cualquiera ──archivar──▶ archivado ──restaurar──▶ borrador
```

| Estado | ¿Aparece en la tienda? | ¿Siguen funcionando las páginas ya vendidas? |
|---|---|---|
| Borrador | No | Sí |
| Publicado | Sí | Sí |
| Oculto | No | Sí |
| Archivado | No, y sale de la lista principal | Sí |

## Reglas

1. **Para publicar** hacen falta nombre, slug, precio, portada, un `index.html` válido y todos los campos configurados. Si falta algo, el panel dice qué.
2. **El slug es único.** Se propone a partir del nombre: "Mi producto" pasa a `mi-producto`.
3. **Cada subida de archivos crea una versión nueva.** Las páginas vendidas conservan la versión con la que se compraron, así un cambio de diseño nunca rompe un regalo ya entregado.
4. **No se borra un producto con pedidos pendientes o pagados**, solo se archiva. Los demás sí se pueden borrar, con confirmación.
5. **Si una versión nueva quita o agrega campos**, el panel muestra las diferencias antes de guardar.

## Gratis

Un producto con precio `0` se muestra como **Gratis**. El cliente lo personaliza igual, pero no se le pide pago: su link se activa al terminar y dura lo mismo que uno pagado. Cada regalo ocupa espacio por sus fotos y canciones: se ve en el resumen.

## Solo con link

Un producto con esta casilla marcada se publica como los demás, pero no sale en el catálogo ni en Google: se abre con su link `/p/...`.

Sirve para el servicio VIP: se sube la página del cliente, se pone como precio lo que falta pagar, se marca **Solo con link**, se publica y se le envía el link. No es una clave: quien reciba el link también puede abrirlo.

## Configuración de cada campo

| Opción | Ejemplo |
|---|---|
| Etiqueta que verá el cliente | "¿Para quién es?" |
| Tipo | texto corto, texto largo, fecha, hora, foto, música, color, enlace, WhatsApp |
| Obligatorio | sí / no |
| El cliente puede subir su canción (solo en música) | sí / no. Si no, suena siempre la canción por defecto |
| Límite de caracteres | 30 |
| Valor de ejemplo | el que se usa en la vista previa |
| Orden | posición en el formulario |
