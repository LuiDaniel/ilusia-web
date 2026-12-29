# Alcance y fases

## Panel de productos

Un panel privado donde el administrador agrega y gestiona sus propios productos sin tocar el código de Iluzes.

**Incluye**

- Entrar con contraseña.
- Ver, crear, editar, publicar, ocultar y archivar productos.
- Subir el HTML de cada producto y sus archivos (imágenes, CSS, JavaScript, audio).
- Detectar los campos personalizables y configurarlos.
- Ver el producto con datos de ejemplo antes de publicarlo.

**No incluye**

- Productos creados de antemano: el panel empieza vacío.
- La tienda y los pedidos, descritos en [Ventas](06-ventas.md).
- Varios administradores o cuentas de clientes.
- Editor visual de páginas. El diseño se hace fuera y se sube terminado.

## Fases

| Fase | Resultado |
|---|---|
| 1. Documentación | Estos documentos, revisados |
| 2. Backend | Panel, tienda, pedidos y links, con pruebas. **Hecho en local** |
| 3. Pantallas | Panel y tienda conectados. **Hecho en local** |
| 4. Diseño real | Marca, colores, letras y experiencia definitivos. **Hecho en local** |
| 5. Publicación | Cuenta de Cloudflare, dominio y prueba con personas reales |
| 6. Después | Pagos automáticos y aviso de apertura |

La fase 3 termina cuando el administrador puede, sin ayuda, subir un HTML, configurar sus campos, verlo con datos de ejemplo y publicarlo.

## Decisiones pendientes

Ninguna bloquea el diseño del panel.

| Decisión | Se necesita en |
|---|---|
| Moneda de los precios: soles (S/), decidida el 26/12/2026 | Hecho |
| Marca: caja con corazón en morado y coral, decidida el 26/12/2026 | Hecho |
| Duración de una página vendida (puesta en 12 meses; se cambia en `wrangler.jsonc`) | Fase 5 |
| Yape y Plin: se coordinan por WhatsApp y se confirman a mano, decidido el 28/12/2026 | Hecho |
| Tarjetas y otros países: Mercado Pago, decidido el 28/12/2026 | Falta la cuenta y sus claves |
| Dominio propio | Antes de la primera venta |
