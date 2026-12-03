# 9. Panel de administrador

El panel (`/admin`) es **donde se maneja toda la tienda sin tocar código**: productos, precios, anuncios, campañas, textos, pedidos, pagos, regalos, VIP y métricas.

---

## 9.1 Acceso y seguridad

- **Entrar con GitHub** (decisión 20, sin tarjeta): `/admin/entrar` lleva a GitHub; al volver, el servidor toma solo los correos **verificados** de la cuenta y, si alguno está en `ADMIN_EMAILS`, crea una cookie de sesión firmada (HMAC, `HttpOnly`, 8 horas). No se guardan contraseñas. `Cerrar sesión` es un POST a `/admin/salir`.
- **Cloudflare Access** (opcional, cuando haya tarjeta): si `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD` están configurados, tiene prioridad y el servidor valida el token firmado `Cf-Access-Jwt-Assertion`.
- **En ambos casos** el correo debe estar en la lista de administradores (`ADMIN_EMAILS`); la sesión sola no basta.
- **Roles** (preparado para crecer):

| Rol | Puede |
|---|---|
| `dueno` | Todo, incluidos ajustes de pago, administradores y borrados |
| `editor` | Productos, anuncios, campañas, contenido, preguntas, testimonios |
| `ventas` | Pedidos, pagos, regalos, clientes, VIP |

  Al inicio solo existe `dueno`. Los roles se definen en la variable `ADMIN_ROLES` (`correo:rol`).
  - Con `ADMIN_ROLES` vacío, todos los correos de `ADMIN_EMAILS` son `dueno`.
  - Con `ADMIN_ROLES` con contenido, **solo entra quien aparece allí con un rol válido** y además está en `ADMIN_EMAILS` (nunca se da `dueno` por defecto).
  - El `editor` no ve **Ajustes** ni **Actividad**; el `ventas` solo ve Resumen, Pedidos, Regalos, Clientes y VIP.
- **Falla cerrado (decisión de la fase 2):** el panel solo se abre si hay un inicio de sesión configurado (GitHub: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `SESION_SECRETO` de 32+ letras; o Access). Sin ninguno, solo funciona en desarrollo local (`ENTORNO=local` **y** desde `localhost`), con el primer correo de `ADMIN_EMAILS`. En preview y producción responde «el panel todavía no está habilitado». Ver `servidor/auth/decision.ts` (con pruebas).
- **Todo queda registrado** en `auditoria`: quién, qué, cuándo, antes y después.
- **Confirmación** antes de cualquier acción irreversible (cancelar pedido, despublicar regalo, archivar producto).

## 9.2 Estructura

```
┌───────────────┬──────────────────────────────────────────────────────────┐
│ ilusia admin  │  Resumen                               [ + Nuevo ▾ ]     │
│               │                                                          │
│ Resumen       │  Hoy: S/ 148 · 9 pedidos · 3 por confirmar  ← tarjetas   │
│ Pedidos   (3) │                                                          │
│ Regalos       │  [Pedidos por confirmar]  [Más vendidos 30 días]         │
│ VIP       (1) │  [Ventas por día — gráfico]  [Regalos abiertos hoy]      │
│ Clientes      │                                                          │
│ ───────────── │                                                          │
│ Productos     │                                                          │
│ Categorías    │                                                          │
│ Anuncios      │                                                          │
│ Campañas      │                                                          │
│ Contenido     │                                                          │
│ Preguntas     │                                                          │
│ Testimonios   │                                                          │
│ Medios        │                                                          │
│ ───────────── │                                                          │
│ Ajustes       │                                                          │
│ Actividad     │                                                          │
└───────────────┴──────────────────────────────────────────────────────────┘
```

- Mismos colores de marca, pero en versión **funcional**: fondo marino liso, tarjetas, tablas densas y legibles. Sin animaciones decorativas.
- **Funciona en el celular**: el menú lateral se vuelve una barra inferior, porque muchos pagos se confirman desde el teléfono.
- Contadores en el menú: pedidos por confirmar y VIP que esperan respuesta.

## 9.3 Módulos

### Resumen
- Tarjetas: ventas de hoy, de la semana y del mes (S/), pedidos por confirmar, regalos abiertos hoy.
- Lista "Por confirmar" con acceso directo a cada pedido.
- **Más vendidos (30 días)**: los 5 productos con más ventas.
- Gráfico de ventas por día (últimos 30 días).
- Embudo de la tienda: vistas de demo → nombres escritos → pedidos → pagados.

### Pedidos
- **Lista** con filtros: estado, producto, método de pago, fecha y búsqueda por número, nombre o WhatsApp.
- **Detalle**: cliente, producto, nivel, total, historial de estados, pagos y comprobante.
- **Acciones**:
  - **Confirmar pago**: registra método, monto y n.º de operación (no permite repetir uno ya usado), pasa el pedido a `pagado`, genera el link de edición y muestra el botón **"Enviar link por WhatsApp"** con el mensaje listo.
  - **Generar link nuevo** de edición (el anterior deja de funcionar). No hay «reenviar»: del link solo se guarda su hash (decisión 22 de arquitectura.md).
  - Cancelar (con motivo) y marcar reembolsado.
  - Notas internas.
- **Crear pedido manual**: para ventas que llegan directo por WhatsApp.
- **Fase 3 (hecho):** lista con filtro por estado, búsqueda y filtro por cliente; detalle; confirmar pago; link nuevo; cancelar; reembolsar (despublica el regalo); notas; pedido manual. Los pedidos sin pagar los cancela el cron cada hora (actor `sistema` en Actividad). Pendiente: filtros por producto, método y fecha, e historial de estados.

### Regalos
- Lista con estado, código, producto, veces abierto y vencimiento.
- Ver el regalo como lo ve el destinatario.
- Despublicar o volver a publicar (por ejemplo, ante un reclamo).
- Extender la vigencia.
- Quitar la pregunta secreta (si el cliente lo pide).

### VIP
- Tablero por estados: **Consulta → Propuesta → Adelanto → Producción → Revisión → Entregado**.
- Ficha con brief, presupuesto, fecha de entrega, archivos del cliente (R2 privado) y notas.
- Registrar adelanto y saldo (tabla `pagos`).
- Al entregar: crear el regalo con `plantilla = vip/<carpeta>` y generar el link.

### Clientes
- Lista con total gastado, número de pedidos y último pedido.
- Historial de pedidos de cada cliente.
- **Fase 3 (hecho):** lista con búsqueda, pedidos, total comprado y último pedido; el nombre lleva a sus pedidos (por id: el WhatsApp no va en la dirección).
- **Borrar datos personales** a pedido del cliente (fase 5, hecho; **solo el dueño**, con confirmación): botón «Borrar datos» en la lista (`servidor/clientes/borrar.ts`). Se **anonimiza**, no se borran ventas: el cliente queda como «Cliente borrado» sin WhatsApp, correo ni notas; sus pedidos pierden «para quién», notas y links (uno sin pagar se cancela); sus regalos quedan vacíos y despublicados, y sus fotos se borran de D1 y KV. Se conservan montos, fechas y el n.º de operación del pago. La auditoría guarda solo cantidades. Ojo: el **motivo** de una cancelación o reembolso queda en la auditoría tal como se escribió; no anotar datos personales ahí.

### Productos
- **Lista** con miniatura de la mini demo, estado, precios, ventas 30 días y orden (arrastrar para reordenar).
- **Formulario**:

| Sección | Campos |
|---|---|
| General | Nombre, slug (se genera solo y se puede editar), descripción corta y larga, categorías |
| Plantilla | Plantilla (lista de las que existen en el código), mini demo, tipo (ligera/cinematográfica) |
| Precios | Precio por nivel (activo o no) y precio "antes" opcional |
| Vitrina | Destacado (sale en el teléfono del inicio), insignia manual, "Nuevo" hasta, orden |
| Demo | Datos de ejemplo. El formulario se genera desde el `config.ts` de la plantilla, igual que el editor del comprador. |
| SEO | Título, descripción, imagen para compartir |
| Estado | Borrador · Activo · Pausado · Archivado |

- **Vista previa** antes de publicar: abre `/demo/[slug]` con los datos guardados.
- **Validaciones**: la plantilla debe existir; un producto activo necesita al menos un precio, una categoría y la descripción corta.
- Al guardar se **revalida** la tienda (`revalidateTag`) y el cambio se ve en segundos.

### Insignias automáticas
El cliente nunca ve un dato inventado. Las insignias se calculan:

| Insignia | Regla |
|---|---|
| **Nuevo** | Hoy ≤ `nuevo_hasta` (por defecto, 30 días desde que se activó) |
| **Más pedido** | Entre los 3 con más `ventas_30d` **y** con al menos `mas_pedido.minimo_ventas` ventas (ajustable) |
| **Temporada** | El producto está en una campaña visible hoy |
| Manual | `insignia_manual`, si tiene |

Prioridad si hay varias: Manual > Temporada > Más pedido > Nuevo (solo se muestra una).

### Categorías
Crear, renombrar, ordenar (son los chips de filtro) y desactivar.

### Anuncios
- Crear anuncios para cada **ubicación**:

| Ubicación | Dónde aparece |
|---|---|
| `barra_superior` | Franja delgada arriba de todo ("Envío inmediato por San Valentín") |
| `banner_inicio` | La tarjeta bajo el hero (reemplaza al banner de temporada mientras esté activo) |
| `hero` | Cambia el producto o mensaje destacado del inicio |
| `ficha_producto` | Mensaje en la ficha de un producto concreto |

- Programación con **fecha de inicio y de fin**: se encienden y apagan solos.
- Vista previa de cómo se verá.
- Prioridad cuando hay varios en el mismo lugar.

### Campañas
- Fechas especiales con su cuenta regresiva (San Valentín, Día de la Madre…).
- Desde cuándo se muestra el banner, texto y botón.
- Productos de la campaña (llevan la insignia de temporada y se pueden filtrar).
- Plantilla rápida: **"Duplicar campaña del año pasado"**.

### Contenido
- Edita los textos de la tienda sin deploy: título y bajada del hero, garantías, pasos, textos VIP, llamado final, lema del pie y páginas legales.
- Cada texto tiene **límite de caracteres** para no romper el diseño, y vista previa.

### Preguntas frecuentes
Crear, editar, ordenar y activar o desactivar.

### Testimonios
- Subir video o texto, nombre a mostrar y ciudad.
- **No se puede activar sin marcar el consentimiento** (y queda la fecha registrada).
- La sección de reacciones de la tienda solo aparece cuando hay al menos 3 testimonios activos.

### Medios
- Biblioteca de imágenes públicas (portadas, banners).
- Al subir: se convierte a WebP, se limita a 1600 px y se exige texto alternativo.
- Muestra dónde se usa cada imagen. No deja borrar una imagen en uso.

### Ajustes
- WhatsApp del negocio.
- Datos de pago: Yape, Plin (con su QR) y transferencia.
- Redes sociales.
- Reglas: horas para pagar un pedido, vigencia del nivel Básico, mínimo de ventas para "Más pedido".
- Administradores y roles (solo lectura; se cambian en Cloudflare, ver [infraestructura.md](infraestructura.md)).

### Actividad
Registro de auditoría con filtros por persona, acción y fecha. Muestra qué cambió.

## 9.4 Patrones del panel

| Patrón | Regla |
|---|---|
| Formularios | Server Actions + Zod. Los errores se muestran junto al campo, en lenguaje claro. |
| Guardado | Botón "Guardar" explícito y aviso "Guardado". Advertencia si sales con cambios sin guardar. |
| Tablas | Paginación en el servidor (25 por página), búsqueda y filtros guardados en la URL. |
| Borrados | Siempre lógicos (archivar), con confirmación. |
| Dinero | Se escribe en soles (`12.50`) y se guarda en céntimos. |
| Fechas | Se muestran en hora de Lima. |
| Estados vacíos | Cada lista vacía explica qué va ahí y tiene un botón para crear el primero. |
| Accesibilidad | Navegable con teclado y con foco visible. |

## 9.5 Estado de la fase 2

Hecho y probado (pruebas unitarias y E2E, flujos 4 y 5 del documento de calidad): acceso con doble verificación, **Productos**, **Categorías**, **Preguntas**, **Contenido**, **Anuncios**, **Campañas** (con «duplicar para el año siguiente»), **Ajustes** (WhatsApp, redes y reglas; los datos de pago llegan en la fase 3) y **Actividad**. Cada acción verifica el rol, escribe en `auditoria` en el mismo lote que el cambio y revalida la tienda.

Pendiente de la fase 2, **por falta de tarjeta** (ver "Pendiente de activar" en [roadmap.md](roadmap.md)):
- **Medios** (subida a R2, WebP, texto alternativo): necesita R2. Por eso el producto aún no tiene imagen de portada ni de SEO.
- **Probar el login con GitHub de verdad** (necesita que crees la OAuth App; ver [guia-cloudflare.md](guia-cloudflare.md)). Está probado con pruebas unitarias y con el servidor local, pero no contra GitHub real.
- Access (opcional): su verificación está probada con claves generadas en las pruebas, no contra un Access real.

Pendiente de la fase 3: **Datos de demo** del producto (el formulario se genera desde el `config.ts` de la plantilla, que todavía no existe).

Diferencias con lo descrito arriba: el orden de productos, categorías y preguntas se cambia con botones **Subir/Bajar** (accesibles con teclado) y no arrastrando; los precios se escriben en soles y el VIP no tiene precio por producto (su «desde» está en Ajustes); el panel aún no muestra contadores en el menú (pedidos y VIP llegan en la fase 3).

## 9.6 Por fases

| Fase | Módulos |
|---|---|
| 2 | Acceso, Productos, Categorías, Precios y niveles, Medios, Contenido, Preguntas, Anuncios, Campañas, Actividad |
| 3 | Pedidos, Pagos, Regalos, Clientes, Ajustes de pago, Resumen básico |
| 4 | Insignias automáticas, métricas diarias, embudo |
| 6 | VIP completo, Testimonios, Cupones, roles adicionales |
