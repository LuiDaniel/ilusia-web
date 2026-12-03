# 8. Base de datos

Motor: **Cloudflare D1** (SQLite). Esquema y migraciones con **Drizzle ORM**. El esquema vive en `db/esquema/` (un archivo por dominio) y las migraciones en `db/migraciones/`.

---

## 8.1 Convenciones

| Regla | Detalle |
|---|---|
| Nombres | Tablas en plural y columnas en `snake_case`, en español (`productos`, `precio_centimos`). En TypeScript se exponen en `camelCase`. |
| Identificadores | `id` de texto con UUID (`crypto.randomUUID()`). Excepción: `pedidos.numero`, entero correlativo para hablar con el cliente (`ILU-0042`). |
| Dinero | Entero en **céntimos** (`1200` = S/ 12.00). Columnas terminan en `_centimos`. Moneda única: PEN. |
| Fechas | Entero con **milisegundos UTC** (`modo timestamp_ms` de Drizzle). Columnas terminan en `_en` (`creado_en`, `pagado_en`). Se muestran en `America/Lima`. |
| Estados | Texto con lista cerrada (`CHECK` en SQL + `enum` en TypeScript). |
| JSON | Texto con `mode: "json"` y validado con Zod al leer y al escribir. |
| Borrado | **Lógico** en contenido del negocio (`archivado_en`). Borrado físico solo en datos temporales o por pedido del cliente (privacidad). |
| Auditoría | Todo cambio hecho desde el panel deja una fila en `auditoria`. |
| Tiempos comunes | Casi todas las tablas tienen `creado_en` y `actualizado_en`. |

## 8.2 Mapa de tablas

```
                    ┌──────────────┐
                    │  categorias  │
                    └──────┬───────┘
                           │ N:M (producto_categorias)
┌────────┐  1:N  ┌─────────┴──────┐ 1:N ┌──────────────────┐
│ medios │◄──────┤   productos    ├────►│ producto_precios │──► niveles
└────────┘       └──┬──────────┬──┘     └──────────────────┘
   ▲                │ N:M      │ 1:N
   │      campana_productos    │
   │         ┌──────┴───┐      │                 ┌────────────┐
   │         │ campanas │      │        ┌───────►│   pagos    │
   │         └──────────┘      ▼        │        └────────────┘
   │                   ┌───────────┐ 1:N┌────────────┐ 1:1 ┌──────────┐
   ├───────────────────┤  pedidos  ├────┤  clientes  │     │  regalos │
   │                   └─────┬─────┘    └────────────┘     └────┬─────┘
   │                         └───────────── 1:1 ─────────────────┘
   │                         │ 1:1                              │ N:M
   │                  ┌──────┴───────┐                  regalo_medios
   │                  │ vip_proyectos│
   │                  └──────────────┘
   │
   └── anuncios · testimonios · contenido · preguntas · ajustes · cupones · eventos · metricas_diarias · auditoria
```

## 8.3 Catálogo

### `categorias`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `slug` | texto único | `pareja`, `cumpleanos`, `familia`, `invitaciones` |
| `nombre` | texto | Lo que ve el cliente: "Mamá y papá" |
| `orden` | entero | Orden de los chips |
| `activa` | booleano | |
| `creado_en`, `actualizado_en` | fecha | |

### `productos`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `slug` | texto único | URL: `/p/flores-amarillas` |
| `plantilla` | texto | Clave en `plantillas/index.ts`. El panel valida que exista. |
| `vista_previa` | texto | Clave de la mini demo en `componentes/vistas-previas/` |
| `nombre` | texto | "Flores amarillas" |
| `descripcion_corta` | texto | Una línea para la tarjeta (máx. 80) |
| `descripcion` | texto | Texto largo para la ficha |
| `tipo` | `ligera` \| `cinematografica` | Ver [plantillas.md](plantillas.md) |
| `estado` | `borrador` \| `activo` \| `pausado` \| `archivado` | Solo `activo` aparece en la tienda |
| `destacado` | booleano | Aparece en el teléfono del hero (hasta 3, por `orden`). El catálogo se ordena solo por `orden`, igual que la maqueta aprobada. |
| `insignia_manual` | texto, opcional | Texto libre del panel ("Edición limitada") |
| `nuevo_hasta` | fecha, opcional | Muestra "Nuevo" hasta esta fecha (por defecto: 30 días desde que se activa) |
| `orden` | entero | Orden manual en el catálogo |
| `portada_id` | texto → `medios`, opcional | Imagen para redes y Google (Open Graph) |
| `demo_datos` | JSON | Datos de ejemplo para `/demo/[slug]` (validados con el `config.ts` de la plantilla) |
| `seo_titulo`, `seo_descripcion` | texto, opcional | Si están vacíos se usan nombre y descripción |
| `ventas_30d` | entero | **Calculado** por un cron diario. Sirve para "Más pedido" y para ordenar. |
| `ventas_total` | entero | Calculado |
| `activado_en` | fecha, opcional | Primera vez que pasó a `activo` |
| `archivado_en` | fecha, opcional | Borrado lógico |
| `creado_en`, `actualizado_en` | fecha | |

Índices: `slug` (único), `(estado, destacado, orden)`, `ventas_30d`.

### `producto_categorias`
| Columna | Tipo |
|---|---|
| `producto_id` | texto → `productos` |
| `categoria_id` | texto → `categorias` |
PK compuesta `(producto_id, categoria_id)`.

### `niveles`
Define los planes (Básico, Plus, VIP) y lo que incluyen. Se editan en el panel y alimentan la sección **Planes**.

| Columna | Tipo | Notas |
|---|---|---|
| `clave` | texto PK | `basico`, `plus`, `vip` |
| `nombre` | texto | "Plus" |
| `bajada` | texto | "Para que se sienta hecho solo para ella o él." |
| `beneficios` | JSON | `[{ "texto": "Sus fotos y su canción", "incluido": true }, …]` |
| `limites` | JSON | `{ "fotos": 5, "musica": true, "pregunta_secreta": true, "aviso_apertura": true, "dias_vigencia": null }` |
| `recomendado` | booleano | Muestra "Recomendado" |
| `orden` | entero | |
| `activo` | booleano | |

> `limites` es la **fuente de verdad** de lo que permite cada nivel. El editor y el servidor la consultan; nunca se escribe "5 fotos" fijo en el código.

### `producto_precios`
| Columna | Tipo | Notas |
|---|---|---|
| `producto_id` | texto → `productos` | |
| `nivel` | texto → `niveles.clave` | |
| `precio_centimos` | entero | |
| `precio_antes_centimos` | entero, opcional | Precio tachado en promociones |
| `activo` | booleano | Un producto puede no ofrecer algún nivel |
PK compuesta `(producto_id, nivel)`.

## 8.4 Contenido de la tienda

### `anuncios`
Todo lo promocional que se enciende y apaga desde el panel.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `ubicacion` | `barra_superior` \| `banner_inicio` \| `hero` \| `ficha_producto` | Dónde se muestra |
| `titulo` | texto | |
| `texto` | texto, opcional | |
| `cta_texto`, `cta_url` | texto, opcional | Botón ("Ver detalles de San Valentín" → `/?cat=pareja#detalles`) |
| `producto_id` | texto → `productos`, opcional | Si promociona un producto concreto |
| `imagen_id` | texto → `medios`, opcional | |
| `estilo` | `normal` \| `acento` \| `oscuro` | Variante visual permitida por el diseño |
| `inicia_en`, `termina_en` | fecha, opcional | Programación automática |
| `prioridad` | entero | Si hay varios en la misma ubicación, gana el de mayor prioridad |
| `activo` | booleano | Interruptor manual |
| `creado_en`, `actualizado_en` | fecha | |

### `campanas`
Fechas especiales (San Valentín, Día de la Madre…). Alimentan el **banner de temporada** con cuenta regresiva y el filtro "Temporada".

| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `slug` | texto único | `san-valentin-2027` |
| `nombre` | texto | "San Valentín". Se usa en "Faltan N días para <nombre>", así que lleva el artículo cuando hace falta: "el Día de la Madre". En las insignias se muestra sin el artículo. |
| `fecha_evento` | fecha | 14/02/2027 |
| `mostrar_desde` | fecha | Normalmente 30 días antes |
| `texto_banner` | texto | "Pide hoy y lo tienes listo en minutos." |
| `cta_texto`, `cta_url` | texto | |
| `activa` | booleano | |
| `creado_en`, `actualizado_en` | fecha | |

### `campana_productos`
`(campana_id, producto_id, orden)`: productos que se destacan durante la campaña (insignia de temporada).

### `contenido`
Textos editables de la tienda (clave → valor), para cambiar copys sin deploy.

| Columna | Tipo | Ejemplo |
|---|---|---|
| `clave` | texto PK | `inicio.hero.titulo` |
| `valor` | JSON | `{ "texto": "Regala una ilusión.", "acento": "ilusión" }` |
| `actualizado_en` | fecha | |

Claves iniciales: `inicio.hero.etiqueta`, `inicio.hero.titulo`, `inicio.hero.bajada`, `inicio.garantias`, `inicio.pasos`, `inicio.vip.titulo`, `inicio.vip.bajada`, `inicio.final.titulo`, `pie.lema`, `legal.privacidad`, `legal.terminos`, `legal.reembolsos`. Cada clave tiene su esquema Zod en `servidor/contenido/esquemas.ts`; el panel genera el formulario a partir de él.

### `preguntas`
`id`, `pregunta`, `respuesta`, `orden`, `activa`, `creado_en`, `actualizado_en`.

### `testimonios`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `cliente_id` | texto → `clientes`, opcional | |
| `nombre_mostrado` | texto | "Mariela, Arequipa" |
| `texto` | texto, opcional | |
| `video_id` | texto → `medios`, opcional | Video vertical de la reacción |
| `consentimiento` | booleano | **Obligatorio en `true` para poder activarlo** |
| `consentimiento_en` | fecha | |
| `activo`, `orden` | | |

### `ajustes`
Configuración del negocio (una fila por clave).

| Clave | Ejemplo |
|---|---|
| `whatsapp` | `51987654321` |
| `pago.yape` | `{ "titular": "…", "numero": "…", "qr_id": "<medio>" }` |
| `pago.plin` | igual |
| `pago.transferencia` | `{ "banco": "…", "cuenta": "…", "cci": "…" }` |
| `redes` | `{ "tiktok": "…", "instagram": "…" }` |
| `pedidos.horas_para_pagar` | `48` |
| `regalos.dias_vigencia_basico` | `365` |
| `mas_pedido.minimo_ventas` | `10` (mínimo de ventas en 30 días para mostrar la insignia) |
| `vip.desde_centimos` | `8000` (precio "desde" del plan VIP en la sección Planes; el VIP no tiene precio por producto) |

## 8.5 Ventas

### `clientes`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `nombre` | texto | |
| `whatsapp` | texto único | Normalizado: `51` + 9 dígitos |
| `email` | texto, opcional | |
| `notas` | texto, opcional | Internas |
| `creado_en`, `actualizado_en` | fecha | |

### `pedidos`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `numero` | entero único autoincremental | Se muestra `ILU-0042` |
| `cliente_id` | texto → `clientes` | |
| `producto_id` | texto → `productos` | |
| `nivel` | texto → `niveles.clave` | |
| `estado` | `pendiente_pago` \| `pagado` \| `publicado` \| `cancelado` \| `reembolsado` | Ver diagrama en [flujo-de-compra.md](flujo-de-compra.md) |
| `subtotal_centimos` | entero | Precio del producto y nivel al momento de comprar (**se copia**, no se referencia) |
| `descuento_centimos` | entero | |
| `total_centimos` | entero | |
| `cupon_id` | texto → `cupones`, opcional | Fase 6 |
| `nombre_para` | texto, opcional | El nombre que escribió en la tienda (se precarga en el editor) |
| `token_acceso_hash` | texto | Para ver `/pedido/[numero]` |
| `token_edicion_hash` | texto, opcional | Se crea al confirmar el pago |
| `origen` | JSON, opcional | `utm_source`, `utm_campaign`, página de entrada |
| `notas_internas` | texto, opcional | |
| `vence_pago_en` | fecha | `creado_en + horas_para_pagar` |
| `creado_en`, `pagado_en`, `cancelado_en`, `actualizado_en` | fecha | |

Índices: `numero` (único), `(estado, creado_en)`, `cliente_id`, `producto_id`.

### `pagos`
Un pedido puede tener varios pagos (VIP: adelanto 50 % + saldo; reintentos de pasarela).

| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `pedido_id` | texto → `pedidos` | |
| `metodo` | `yape` \| `plin` \| `transferencia` \| `mercadopago` \| `culqi` | |
| `monto_centimos` | entero | |
| `estado` | `pendiente` \| `aprobado` \| `rechazado` \| `reembolsado` | |
| `referencia` | texto, opcional | N.º de operación o ID de la pasarela. **Único por método** (evita registrar dos veces el mismo Yape) |
| `comprobante_id` | texto → `medios`, opcional | Captura del Yape |
| `datos_proveedor` | JSON, opcional | Respuesta cruda de la pasarela |
| `registrado_por` | texto | Correo del admin o `webhook` |
| `creado_en`, `aprobado_en` | fecha | |

### `cupones` (fase 6)
`id`, `codigo` (único, mayúsculas), `tipo` (`porcentaje` | `monto`), `valor`, `minimo_centimos`, `usos_max`, `usos`, `inicia_en`, `termina_en`, `activo`, `creado_en`.

## 8.6 Regalos

### `regalos`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `pedido_id` | texto → `pedidos`, único | 1 pedido = 1 regalo |
| `codigo` | texto único | 8–10 caracteres sin ambiguos: `/para/k7x2mq9f` |
| `plantilla` | texto | Copiada del producto al crearse (si el producto cambia de plantilla, el regalo no se rompe) |
| `nivel` | texto | Copiado del pedido |
| `datos` | JSON | Validado con el esquema de la plantilla |
| `pregunta` | texto, opcional | |
| `respuesta_hash` | texto, opcional | PBKDF2-SHA256 (Web Crypto) de la respuesta normalizada + `HASH_PIMIENTA`: `pbkdf2-sha256$<iteraciones>$<sal>$<hash>` (`lib/clave.ts`) |
| `musica` | JSON, opcional | `{ servicio: "youtube", id }` o `{ servicio: "spotify", tipo, id }` (`lib/musica.ts`); nunca la URL pegada |
| `estado` | `borrador` \| `publicado` \| `despublicado` \| `vencido` | |
| `publicado_en` | fecha, opcional | |
| `vence_en` | fecha, opcional | Vacío = permanente |
| `veces_abierto` | entero | |
| `abierto_primera_vez_en`, `ultimo_abierto_en` | fecha, opcional | |
| `creado_en`, `actualizado_en` | fecha | |

### `regalo_medios`
`(regalo_id, medio_id, orden)`: fotos del regalo, en orden.

### `vip_proyectos`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `cliente_id` | texto → `clientes` | |
| `pedido_id` | texto → `pedidos`, opcional | Se crea al aceptar la propuesta |
| `titulo` | texto | "Aniversario Ana y Luis" |
| `estado` | `consulta` \| `propuesta` \| `adelanto` \| `produccion` \| `revision` \| `entregado` \| `cancelado` | |
| `brief` | texto | Lo que contó el cliente |
| `presupuesto_centimos` | entero, opcional | |
| `fecha_entrega` | fecha, opcional | |
| `carpeta` | texto, opcional | `vip/ana-y-luis-aniversario` |
| `notas` | texto | |
| `creado_en`, `actualizado_en` | fecha | |

## 8.7 Soporte

### `medios`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `bucket` | `publico` \| `privado` | |
| `clave` | texto único | Ruta en R2 |
| `tipo_mime` | texto | Solo `image/webp`, `image/jpeg`, `image/png`, `video/mp4`, `audio/mp4` |
| `bytes` | entero | |
| `ancho`, `alto` | entero, opcional | |
| `alt` | texto, opcional | Texto alternativo (obligatorio en imágenes públicas) |
| `dueno` | `admin` \| `regalo` \| `pedido` \| `vip` | |
| `creado_en` | fecha | |

### `eventos`
Analítica propia (sin datos personales).

| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `tipo` | `vio_demo` \| `escribio_nombre` \| `pidio` \| `abrio_regalo` \| `compartio` | |
| `producto_id` | texto, opcional | |
| `sesion` | texto | Identificador aleatorio por visita (no es cookie de rastreo) |
| `datos` | JSON, opcional | |
| `creado_en` | fecha | |

Un cron resume cada día en `metricas_diarias` (`fecha`, `producto_id`, `vistas_demo`, `pedidos`, `ventas`, `ingresos_centimos`) y borra eventos de más de 90 días.

### `auditoria`
| Columna | Tipo | Notas |
|---|---|---|
| `id` | texto PK | |
| `actor` | texto | Correo del admin, `sistema` o `webhook` |
| `accion` | texto | `producto.actualizar`, `pedido.confirmar_pago`, `regalo.despublicar`… |
| `entidad`, `entidad_id` | texto | |
| `cambios` | JSON | `{ "antes": {…}, "despues": {…} }` (solo campos cambiados) |
| `creado_en` | fecha | |

## 8.8 Reglas que la base de datos hace cumplir

| Regla | Cómo |
|---|---|
| No se registra dos veces el mismo pago | Índice único `(metodo, referencia)` en `pagos` |
| Un pedido tiene un solo regalo | `regalos.pedido_id` único |
| Los códigos y slugs no se repiten | Índices únicos |
| El precio de un pedido no cambia si luego cambias el precio del producto | Se copian `subtotal_centimos` y `total_centimos` al crear el pedido |
| Un regalo no se rompe si cambias el producto | Se copian `plantilla` y `nivel` al crear el regalo |
| Estados válidos | `CHECK` en SQL + `enum` en TypeScript + Zod |

## 8.9 Tareas programadas (Cron Triggers)

| Cuándo (hora Lima) | Tarea |
|---|---|
| Cada hora | Cancelar pedidos `pendiente_pago` vencidos (con su fila de `auditoria`, actor `sistema`) y vencer regalos con `vence_en` pasada. **Hecho en la fase 3** (`tareas/vencerPedidos.ts`, llamado desde `custom-worker.ts`) |
| Diario 03:00 | Recalcular `ventas_30d` y `ventas_total`; generar `metricas_diarias` del día anterior; limpiar `eventos` > 90 días; borrar fotos huérfanas de KV (sin fila en `medios`, con más de 24 h). **Hecho en la fase 4** (`tareas/diarias.ts`) |

## 8.10 Migraciones, semilla y copias

- **Cambiar el esquema** = editar `db/esquema/*.ts` → `npm run db:generar` → revisar el SQL generado → `npm run db:migrar:local` → probar → commit. En preview y producción las migraciones se aplican en el pipeline **antes** del deploy.
- **Nunca** editar una migración ya aplicada; se crea una nueva.
- **Semilla** (`db/semilla.ts`, datos en `db/semilla/datos.ts`): categorías, niveles con sus límites, las 8 mini demos como productos, campañas de temporada, preguntas frecuentes, contenido inicial (los textos de la maqueta) y ajustes (sin WhatsApp: lo configura el dueño). Se corre con `npm run db:semilla:local | :preview | :remoto`.
  - Es **repetible**: usa `INSERT … ON CONFLICT DO NOTHING`, así que nunca pisa lo que se editó desde el panel.
  - Los ids de la semilla son **legibles y fijos** (`prod-flores-amarillas`) para poder repetirla; el resto del sistema usa UUID.
  - Decisión de la fase 1: los 8 productos quedan en **`activo`** (y no en `borrador`) para que la tienda se vea como la maqueta. **Antes del lanzamiento (fase 5), todo producto sin plantilla real debe pasar a `borrador`**, para no vender algo que no existe.
  - Los precios de la semilla (Básico S/ 12–15, Plus +S/ 13) son referenciales (ver [negocio.md](negocio.md#13-niveles-y-precios-referenciales)).

### Tabla de la caché de OpenNext (`revalidations`)
La migración `0000_cache_etiquetas.sql` crea la tabla `revalidations` (`tag`, `revalidatedAt`, `stale`, `expire`) que usa el adaptador de OpenNext para saber qué etiquetas se revalidaron. Es una migración manual (no está en `db/esquema/` porque Drizzle no expresa `UNIQUE … ON CONFLICT REPLACE`). **No tocarla.**
- **Copias**: D1 Time Travel permite volver a cualquier minuto de los últimos días (ver plazo vigente en la documentación de Cloudflare). Además, exportación semanal (`wrangler d1 export`) a R2 privado desde GitHub Actions.
