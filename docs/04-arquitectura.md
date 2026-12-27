# Arquitectura y datos

## Servicios

| Parte | Servicio | Límite gratis relevante |
|---|---|---|
| Web y servidor | Cloudflare Workers con Hono y TypeScript | 100.000 peticiones/día, 10 ms de CPU por petición |
| Base de datos | Cloudflare D1 (SQLite) | 5 GB en total |
| Archivos | Cloudflare R2, almacén `ilusia-archivos` | Cada mes: 10 GB, 1 millón de operaciones de clase A (guardar, listar) y 10 millones de clase B (leer) |

Límites consultados el 25/12/2026. Los de R2 se añadieron el 26/12/2026; lo que pase de ahí se cobra a la tarjeta de la cuenta. Para desarrollar en local no hace falta ninguna cuenta.

## Rutas

| Ruta | Uso | Fase |
|---|---|---|
| `/api/admin/*` | [API del panel](05-api.md), con sesión | 2 |
| `/archivos/:id/v:numero/:nombre` | Archivos de los productos | 2 |
| `/portadas/:id/:nombre` | Portadas | 2 |
| `/admin/*` | Pantallas del panel | 3 |
| `/api/tienda/*`, `/api/editar/*` | [Compra y edición del cliente](06-ventas.md) | 2 |
| `/r/:codigo` | Página vendida | 2 |
| `/fotos/:pagina/:nombre` | Fotos y canciones de los clientes | 2 |
| `/`, `/regalos`, `/p/:slug`, `/crear/:slug`, `/editar/:codigo` | [Pantallas](07-pantallas.md) de la tienda | 3 |

## Datos

```sql
CREATE TABLE productos (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  nombre         TEXT NOT NULL,
  descripcion    TEXT NOT NULL DEFAULT '',
  categorias     TEXT NOT NULL DEFAULT '[]',   -- JSON: nombres de la lista fija (public/js/categorias.js)
  precio         INTEGER CHECK (precio >= 0),  -- en centavos; vacío mientras sea borrador
  portada        TEXT,                         -- nombre del archivo guardado
  estado         TEXT NOT NULL DEFAULT 'borrador'
                 CHECK (estado IN ('borrador','publicado','oculto','archivado')),
  version_actual INTEGER,                      -- vacío hasta la primera subida
  orientacion    TEXT NOT NULL DEFAULT 'vertical',  -- o 'horizontal': celular acostado y en grande
  solo_link      INTEGER NOT NULL DEFAULT 0,  -- 1: no sale en el catálogo ni en Google
  creado_en      TEXT NOT NULL,
  actualizado_en TEXT NOT NULL
);

CREATE INDEX productos_por_estado ON productos (estado, actualizado_en DESC);

CREATE TABLE versiones (
  producto_id TEXT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  numero      INTEGER NOT NULL,
  campos      TEXT NOT NULL,  -- JSON: configuración de cada campo
  archivos    TEXT NOT NULL,  -- JSON: nombre, tamaño y clave de cada archivo
  creado_en   TEXT NOT NULL,
  PRIMARY KEY (producto_id, numero)
);

CREATE TABLE intentos_acceso (
  ip              TEXT PRIMARY KEY,
  fallos          INTEGER NOT NULL,
  bloqueado_hasta INTEGER NOT NULL DEFAULT 0  -- milisegundos
);
```

La definición vigente está en `migrations/`. Los archivos se guardan en R2 bajo `productos/{id}/` con un nombre aleatorio, y cada versión anota cuáles usa. Así, un archivo que no cambia entre versiones ocupa espacio una sola vez.

Las tablas `pedidos` y `paginas` están en `migrations/0002_pedidos.sql`. Cada página guarda el producto y la versión con que se compró, y la base impide borrar una versión en uso.

## Cómo se muestra un producto

1. Se lee el `index.html` de la versión correspondiente.
2. Se reemplaza cada `{{campo}}` por su valor, **escapado** para que nadie pueda insertar código.
3. Se agrega `<base href="/archivos/{id}/v{numero}/">` para que funcionen las rutas relativas.
4. Se envía con las cabeceras de aislamiento.

## Seguridad

- **Acceso:** una contraseña larga y aleatoria, guardada como secreto de Cloudflare y nunca en el código. Tras 5 fallos se bloquea esa IP durante 15 minutos. La sesión dura 7 días, usa una cookie firmada `HttpOnly`, `Secure` y `SameSite=Strict`, y se cierra al cambiar la contraseña.
- **Aislamiento:** los productos se sirven con `Content-Security-Policy: sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-downloads`. Así, el JavaScript de un producto no puede usar la sesión del panel. Los archivos llevan `Access-Control-Allow-Origin: *` para que carguen las tipografías.
- **Enlaces:** los campos de tipo enlace solo aceptan direcciones `https://`.
- **Subidas:** se validan tipo, tamaño y nombre en el servidor, no solo en el navegador.

## Decisiones

| Decisión | Motivo |
|---|---|
| Productos subidos desde el panel, no carpetas en el código | Agregar un producto no exige programar ni volver a desplegar |
| HTML con `{{campos}}` | Sirve cualquier página, sin aprender un sistema propio |
| Versiones por producto | Un cambio no afecta lo ya vendido |
| Una sola contraseña | Solo hay un administrador por ahora |
| Hono en el backend y HTML, CSS y JavaScript simples en las pantallas | Es liviano y no hay nada que compilar. Reemplaza a Astro, previsto al inicio |
| Cloudflare para todo | Un solo proveedor, y su plan gratis permite empezar sin costo |
