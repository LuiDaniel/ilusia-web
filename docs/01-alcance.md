# Alcance y fases

## Panel de productos

Un panel privado donde el administrador agrega y gestiona sus propios productos sin tocar el código de Diluzes.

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
| Yape y Plin: el cliente paga con el QR que se sube en el panel, envía la captura por WhatsApp y se confirma a mano. Solo se muestra el QR, decidido el 29/12/2026 | Hecho |
| Regalos gratis (precio 0): su link se activa sin pedir pago | Hecho |
| Resumen del panel: ventas, visitas, productos y espacio usado | Hecho |
| Tarjetas y otros países: Mercado Pago, decidido el 28/12/2026 | Falta la cuenta y sus claves |
| Dominio propio | Antes de la primera venta |
