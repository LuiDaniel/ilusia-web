# 2. Arquitectura

> Plataforma **todo en Cloudflare**: la web (Next.js), la base de datos (D1), los archivos (R2), la protección del panel (Access), el anti-spam (Turnstile) y las tareas programadas (Cron Triggers). Un solo proveedor, uso comercial permitido y plan gratuito para empezar.

## 2.1 Resumen

```
                      Visitantes (celular, casi siempre desde WhatsApp / TikTok)
                                          │
                                          ▼
┌──────────────────────────────────── Cloudflare ─────────────────────────────────────┐
│                                                                                     │
│  CDN + DNS (ilusia.pe)                                                              │
│      │                                                                              │
│      ├── Archivos estáticos (JS, CSS, fuentes, íconos) ── servidos desde el borde   │
│      │                                                                              │
│      └── Worker "ilusia" = Next.js 16 adaptado con OpenNext                         │
│              │                                                                      │
│              ├── /             tienda (catálogo, fichas, demos)   ← caché + ISR     │
│              ├── /para/…       regalos                             ← dinámico       │
│              ├── /editar/…     editor del comprador                ← dinámico       │
│              ├── /admin/…      panel  ◄── Cloudflare Access (solo correos admin)    │
│              └── /api/…        webhooks, subida de archivos, medios privados        │
│                     │                                                               │
│        ┌────────────┼──────────────┬──────────────────┬─────────────────┐           │
│        ▼            ▼              ▼                  ▼                 ▼           │
│   D1 (SQLite)   R2 público    R2 privado         Turnstile      Cron Triggers       │
│   datos         portadas,     fotos de regalos,  anti-spam en   vencimientos,       │
│                 banners       comprobantes       formularios    "más pedido", etc.  │
└─────────────────────────────────────────────────────────────────────────────────────┘
                                          ▲
                                          │ git push
                              GitHub (1 repositorio) ── GitHub Actions (pruebas + deploy)
```

## 2.2 Qué va en cada lugar

| Cosa | Dónde vive | Por qué |
|---|---|---|
| Código de la web, del panel y de las **plantillas** | **Repositorio** (GitHub) | Es código: se versiona, se revisa y se publica con cada deploy. |
| Productos, categorías, precios, anuncios, campañas, textos editables, preguntas frecuentes | **D1** | Se gestionan desde el panel, sin tocar código. |
| Pedidos, pagos, clientes, regalos, proyectos VIP | **D1** | Datos del negocio que cambian todo el tiempo. |
| Portadas de productos, banners, imágenes de anuncios | **R2 público** | Imágenes públicas, cacheadas en el borde, sin costo de salida. |
| Fotos de regalos, comprobantes de pago, archivos VIP | **R2 privado** | Solo se entregan a través del Worker, después de verificar permisos. |
| Logo, íconos, fuentes, música libre de derechos | **Repositorio** (`public/`) | Fijos; los usa todo el sitio. |
| Claves secretas | **Secrets de Cloudflare** (`wrangler secret`) | Nunca en el código ni en el repositorio. |

> **Las plantillas son código, no datos.** La base de datos guarda *qué* productos existen, su precio y su estado, y los *datos* con los que se rellena cada regalo. El *cómo se ve* vive en `plantillas/`.

## 2.3 Tecnologías

| Capa | Elección | Motivo |
|---|---|---|
| Framework | **Next.js 16** (App Router) + **React 19** + **TypeScript** (modo estricto) | Server Components, Server Actions, rutas dinámicas, ISR. |
| Adaptador | **OpenNext para Cloudflare** (`@opennextjs/cloudflare`) | Ejecuta Next.js en Cloudflare Workers con soporte de ISR, caché y bindings. |
| Base de datos | **Cloudflare D1** (SQLite) | Integrada al Worker (sin conexión externa), sin pausas por inactividad, copias automáticas (Time Travel). |
| ORM y migraciones | **Drizzle ORM** + **drizzle-kit** | Esquema tipado en TypeScript, consultas seguras y migraciones SQL versionadas. |
| Validación | **Zod** | Un solo esquema valida formularios, Server Actions, webhooks y JSON de plantillas. |
| Archivos | **Cloudflare R2** | Compatible con S3, sin costo por descarga. |
| Acceso al panel | **Cloudflare Access** (Zero Trust) | Login por correo con código, sin programar autenticación. El Worker además verifica el token de Access. |
| Anti-spam | **Cloudflare Turnstile** | Gratis y sin CAPTCHA molesto. En formularios de pedido y de pregunta secreta. |
| Límite de intentos | **Rate Limiting de Workers** | Frena fuerza bruta en la pregunta secreta y abuso de formularios. |
| Tareas programadas | **Cron Triggers** | Cancelar pedidos sin pagar, vencer regalos, recalcular "más pedido". |
| Estilos | **CSS propio** por capas (`estilos/`) con los tokens de la marca | La maqueta aprobada ya está en CSS; se reutiliza sin traducirla. |
| Fuentes | `next/font/google`: Sora, Inter, Great Vibes | Servidas desde el propio sitio, sin parpadeo. |
| Formato y lint | **Biome** | Una sola herramienta, rápida, para formato y reglas. |
| Pruebas | **Vitest** (lógica) + **Playwright** (flujos en navegador) | Ver [calidad-y-seguridad.md](calidad-y-seguridad.md). |
| CI/CD | **GitHub Actions** → `wrangler deploy` | Revisión automática en cada cambio; deploy a *preview* y a *producción*. |
| Analítica | **Cloudflare Web Analytics** + tabla propia de `eventos` | Visitas sin cookies + eventos del negocio (abrió demo, escribió nombre, pidió). |

## 2.4 Estructura del repositorio

```
ilusia/
├─ app/
│  ├─ (tienda)/                      ← páginas públicas con la barra y el pie de la tienda
│  │  ├─ page.tsx                    ← página de ventas (inicio)
│  │  ├─ p/[slug]/page.tsx           ← ficha de producto
│  │  ├─ demo/[slug]/page.tsx        ← demo a pantalla completa
│  │  ├─ pedido/[numero]/page.tsx    ← "paga con Yape" y estado del pedido
│  │  └─ legal/[pagina]/page.tsx     ← privacidad, términos, reembolsos
│  ├─ para/[codigo]/page.tsx         ← el regalo (sin la barra de la tienda)
│  ├─ editar/[token]/page.tsx        ← editor del comprador
│  ├─ admin/                         ← panel (protegido por Access)
│  │  ├─ layout.tsx                  ← menú lateral + verificación de Access
│  │  ├─ page.tsx                    ← resumen
│  │  ├─ productos/  categorias/  anuncios/  campanas/  contenido/
│  │  ├─ pedidos/  regalos/  clientes/  vip/  preguntas/  testimonios/
│  │  ├─ medios/  ajustes/  actividad/
│  ├─ api/
│  │  ├─ medios/[...clave]/route.ts  ← entrega archivos privados de R2 con permisos
│  │  ├─ subidas/route.ts            ← subida de fotos (editor y panel)
│  │  └─ webhooks/[proveedor]/route.ts ← pasarelas de pago (fase 6)
│  ├─ layout.tsx  icon.svg  robots.ts  sitemap.ts
├─ componentes/
│  ├─ comunes/                       ← Logo, Simbolos (SVG), Nombre, Boton, Dialogo…
│  ├─ inicio/                        ← secciones de la página de ventas
│  ├─ vistas-previas/                ← mini demos CSS del catálogo
│  ├─ editor/                        ← formulario generado desde config.ts de cada plantilla
│  └─ admin/                         ← tabla, formulario, subidor de imágenes, filtros…
├─ servidor/                         ← LÓGICA DE NEGOCIO (solo se ejecuta en el servidor)
│  ├─ productos/   consultas.ts  acciones.ts  esquemas.ts
│  ├─ pedidos/     consultas.ts  acciones.ts  esquemas.ts
│  ├─ regalos/  anuncios/  campanas/  contenido/  clientes/  vip/  medios/  metricas/
│  ├─ auth/        access.ts     ← verificación del token de Cloudflare Access
│  └─ comun/       errores.ts  auditoria.ts  dinero.ts  fechas.ts  codigos.ts  hash.ts
├─ db/
│  ├─ esquema/                       ← tablas de Drizzle, un archivo por dominio
│  ├─ migraciones/                   ← SQL generado por drizzle-kit (versionado)
│  ├─ semilla.ts                     ← datos iniciales (categorías, niveles, productos de ejemplo)
│  └─ cliente.ts                     ← obtiene D1 del contexto de Cloudflare
├─ plantillas/                       ← plantillas de productos (ver plantillas.md)
├─ vip/                              ← proyectos VIP a medida
├─ estilos/                          ← base.css (tokens), proximamente.css, inicio.css, escenas.css, admin.css
├─ lib/                              ← utilidades sin acceso a datos (formatos, whatsapp, temporada)
├─ public/                           ← marca/, musica/
├─ pruebas/                          ← e2e de Playwright
├─ diseno/                           ← maquetas HTML aprobadas (referencia visual)
├─ docs/                             ← esta documentación
├─ wrangler.jsonc                    ← bindings: D1, R2, rate limit, crons, variables
├─ open-next.config.ts  next.config.ts  drizzle.config.ts  biome.json  tsconfig.json
└─ CLAUDE.md                         ← guía para trabajar con Claude Code en este repo
```

## 2.5 Rutas

| Ruta | Quién | Render | Notas |
|---|---|---|---|
| `/` | Todos | Dinámica; **datos** en caché con etiquetas | La página se arma en cada visita con datos de la caché (KV). Se invalidan al guardar productos, anuncios o contenido en el panel. |
| `/p/[slug]` | Todos | Estática + revalidación | Una por producto activo. SEO propio. |
| `/demo/[slug]` | Todos | Estática | Datos de demo del producto + marca de agua. |
| `/pedido/[numero]?t=…` | Comprador | Dinámica | Instrucciones de pago y estado. Requiere el token del pedido. |
| `/editar/[token]` | Comprador | Dinámica, `noindex` | Editor con vista previa en vivo. |
| `/para/[codigo]` | Destinatario | Dinámica, `noindex`, sin caché | Pregunta secreta en el servidor, contador de aperturas. |
| `/admin/**` | Administradores | Dinámica | Protegida por Access **y** verificada en el servidor. |
| `/api/medios/**` | Según permiso | Dinámica | Archivos privados de R2. |
| `/api/webhooks/**` | Pasarela | Dinámica | Firma verificada; idempotente. |

## 2.6 Capas del código

```
 Componente (UI)  ──►  Server Action / Route Handler  ──►  servidor/<dominio>  ──►  db (Drizzle)  ──►  D1
                          valida con Zod                    reglas del negocio        consultas
                          verifica permisos                 auditoría
```

Reglas:
1. **Los componentes nunca consultan la base de datos directamente.** Llaman a funciones de `servidor/`.
2. **Toda entrada se valida con Zod** en el borde: Server Actions, rutas de API y webhooks.
3. **Toda acción del panel verifica al administrador** (`servidor/auth/access.ts`) y queda en `auditoria`.
4. **Dinero en céntimos enteros** (`1200` = S/ 12.00). Nunca decimales.
5. **Fechas en UTC** en la base de datos; se muestran en hora de Lima (`America/Lima`).
6. `servidor/` lleva `import "server-only"` para que nunca termine en el navegador.

## 2.7 Caché y rendimiento

- **Páginas públicas** (`/`, `/p/[slug]`, `/demo/[slug]`): **ISR bajo demanda** (decisión 21). Nada se arma en el build (`generateStaticParams` vacío); cada página se arma en su primera visita, se guarda en KV y las siguientes visitas la reciben ya armada gracias a la **intercepción de caché** de OpenNext (sin arrancar Next.js: 3–6 ms de CPU). El inicio vive en `app/(tienda)/inicio/[vista]` y `next.config.ts` reescribe `/` hacia `/inicio/principal`. Las páginas se renuevan cada hora (`revalidate = 3600`) por lo que depende de la fecha (campañas, anuncios programados, insignias) y **al instante** cuando el panel guarda algo: `revalidarEtiquetas` vence las etiquetas con `revalidateTag(etiqueta, { expire: 0 })`. Los **datos** salen de `unstable_cache` (`servidor/comun/cache.ts`) con etiquetas (`productos`, `producto:<slug>`, `anuncios`, `contenido`, `campanas`, etc.) y un respaldo de un día. OpenNext guarda páginas y datos en KV, las etiquetas en D1 (tabla `revalidations`) y renueva con la cola en memoria (`WORKER_SELF_REFERENCE`). El filtro `/?cat=` se aplica en el navegador.
- **`sitemap.xml` y `robots.txt`**: dinámicos (pocos pedidos, datos desde la caché).
- **Regalos y editor**: siempre dinámicos. Los datos se leen de D1 por clave única (rápido).
- **Imágenes públicas**: R2 detrás de un subdominio propio (`medios.ilusia.pe`) con caché larga. Se suben ya optimizadas (WebP, máx. 1600 px).
- **Presupuesto**: ver [calidad-y-seguridad.md](calidad-y-seguridad.md#116-rendimiento).

## 2.8 Archivos (R2)

| Bucket | Contenido | Acceso | Ruta de la clave |
|---|---|---|---|
| `ilusia-publico` | Portadas, galerías de producto, banners, imágenes de anuncios | Público vía `medios.ilusia.pe` | `productos/<id>/<uuid>.webp`, `anuncios/<id>/<uuid>.webp` |
| `ilusia-privado` | Fotos de regalos, comprobantes de pago, material VIP | Solo vía `/api/medios/…` | `regalos/<regalo_id>/<uuid>.webp`, `comprobantes/<pedido_id>/<uuid>.webp`, `vip/<proyecto_id>/…` |
| `ilusia-cache` | Caché incremental de OpenNext | Interno | Lo gestiona OpenNext |

Cada archivo tiene su fila en la tabla `medios` (tipo, tamaño, dimensiones, texto alternativo, dueño).

## 2.9 Plantillas y VIP

- Cada plantilla es una carpeta en `plantillas/` registrada en `plantillas/index.ts` y cargada con `import()` dinámico (ver [plantillas.md](plantillas.md)).
- La tabla `productos` guarda `plantilla` (la clave de la carpeta). Al crear o editar un producto, el panel **valida que la plantilla exista** en el registro.
- Los proyectos VIP viven en `vip/` y usan la misma ruta `/para/[codigo]`, con `regalos.plantilla = "vip/<carpeta>"`.

## 2.10 Entornos

| Entorno | Dónde | Base de datos | Uso |
|---|---|---|---|
| **Local** | `npm run dev` (Next) y `npm run preview` (Worker local con Wrangler) | D1 local (SQLite en `.wrangler/`) | Desarrollo |
| **Preview** | `ilusia-preview.<cuenta>.workers.dev` | D1 `ilusia-preview` | Probar cada cambio antes de producción |
| **Producción** | `ilusia.pe` | D1 `ilusia` | Clientes reales |

Detalle de configuración, secretos y despliegue en [infraestructura.md](infraestructura.md).

## 2.11 Registro de decisiones

| # | Decisión | Alternativas descartadas | Motivo |
|---|---|---|---|
| 1 | Hosting en **Cloudflare Workers** | Vercel Hobby, Netlify | Vercel Hobby no permite uso comercial. Cloudflare sí, con red global, sin costo de salida y todo en un solo lugar. |
| 2 | Base de datos **D1** | Supabase, Neon | Integrada al Worker, sin pausas por inactividad, copias automáticas. El volumen de Ilusia cabe con holgura en SQLite. |
| 3 | **Drizzle ORM** | Prisma, SQL a mano | Ligero en Workers, tipado completo, migraciones SQL legibles. |
| 4 | **Cloudflare Access** para el panel | Auth propia, Auth.js, Better Auth | Cero código de login que mantener ni asegurar. Si algún día hay clientes con cuenta, se agrega una librería de auth solo para ellos. |
| 5 | **CSS propio** | Tailwind | La maqueta aprobada ya está en CSS con tokens de marca. |
| 6 | **Mini demos en CSS** para el catálogo | Videos en loop | Livianas, nítidas y personalizables en vivo con el nombre. |
| 7 | **Pago manual con Yape/Plin** primero | Pasarela desde el día 1 | Cero comisión y cero trámites para validar el negocio. La pasarela llega en la fase 6. |
| 8 | **Dinero en céntimos enteros** | Decimales | Evita errores de redondeo. |
| 9 | Nombres de código **en español** | Inglés | El equipo y el negocio hablan español; el panel de D1 se lee directo. |

| 10 | **Drizzle estable** (`drizzle-orm` 0.45 + `drizzle-kit` 0.31), no la línea 1.0 RC | Drizzle 1.0 RC | 1 dic 2026. La 0.31 genera archivos `.sql` planos que `wrangler d1 migrations apply` lee; la 1.0 cambia a carpetas por migración y no está verificada con Wrangler. Reevaluar cuando salga la 1.0 estable. |
| 11 | **Caché de OpenNext sin R2**: incremental en **KV** + etiquetas en **D1**, sin cola | R2 + cola de Durable Objects (lo que OpenNext recomienda para sitios pequeños) | 1 dic 2026. Aún no hay tarjeta para activar R2. KV y D1 no mencionan tarjeta en su documentación de precios. Costo: KV es eventualmente consistente (hasta ~60 s) y la doc de OpenNext no lo recomienda; es aceptable porque los cambios del panel no son críticos al segundo. La cola solo se necesita con revalidación por tiempo, que no usamos. Reevaluar al activar R2. **Actualizado por la 21:** ahora hay cola en memoria (gratis) porque las páginas se renuevan por tiempo. |
| 12 | **Caché separada para preview** (namespace KV `ILUSIA_CACHE_PREVIEW`) | Compartir `ILUSIA_CACHE` | Preview y producción tienen builds distintos; compartir caché serviría páginas equivocadas. |
| 13 | **TypeScript 7** se mantiene | `typescript@5` | 1 dic 2026. `next build` y `tsc --noEmit` funcionan con 7.0.2. |

| 14 | ~~Reemplazada por la 21~~ **Páginas de la tienda dinámicas + datos cacheados con etiquetas** (`unstable_cache`) | Prerenderizar en el build (ISR) | 1 dic 2026. El build no tiene acceso a la base real, y prerenderizar hornearía la semilla local en producción. Costo: cada visita arma el HTML (CPU). Si el plan gratis (10 ms de CPU por solicitud) no alcanza, se evalúa Workers Paid o ISR con ruta en blanco (`generateStaticParams` vacío). **Medir en preview.** |
| 15 | **Enlaces editables solo `https` o rutas internas** (`lib/enlaces.ts`) | Aceptar cualquier URL | Los botones de campañas y anuncios los edita el panel; evita `javascript:` y redirecciones a otros sitios. |
| 16 | **Eventos de analítica sin datos personales**: solo `vio_demo` y `escribio_nombre`, con tipo, producto e id de visita; nunca el nombre | Registrar el nombre | Privacidad (Ley 29733) y `docs/calidad-y-seguridad.md` §11.5. |

| 20 | **Login del panel con «Entrar con GitHub»** (OAuth + cookie firmada con HMAC); Access queda como opción futura | Cloudflare Access (pide tarjeta), contraseña propia, login por correo con código | 2 dic 2026. Access y R2 piden tarjeta y no la habrá. GitHub es gratis y sin tarjeta, no guarda contraseñas, y la lista `ADMIN_EMAILS` sigue mandando (solo se aceptan correos **verificados** de GitHub). Código en `servidor/auth/{github,sesion,loginGithub}.ts` con pruebas. Si hay tarjeta, Access se enciende solo con sus secretos y tiene prioridad. |
| 17 | **El panel falla cerrado**: sin Access configurado solo abre en local (`ENTORNO=local` y `localhost`) | Abrirlo con clave simple o dejarlo abierto mientras no haya Access | 1 dic 2026. No hay tarjeta para Access todavía; un panel público sin protección es el peor riesgo. El modo local permite construir y probar todo sin exponer nada. Decisión en `servidor/auth/decision.ts`, con pruebas. |
| 18 | **Cada cambio del panel es un lote de D1**: el cambio y su fila de `auditoria` se ejecutan juntos (`db.batch`, una transacción) y luego se revalidan las etiquetas | Escribir y auditar por separado | 1 dic 2026. Nunca queda un cambio sin registro ni un registro sin cambio. |
| 21 | **Tienda con ISR bajo demanda + intercepción de caché + cola en memoria** (reemplaza a la 14). Páginas renovadas cada hora y al instante por etiquetas (`expire: 0`) | Workers Paid (pide tarjeta); seguir dinámicas; prerenderizar en el build | 2 dic 2026. Medido en preview con `wrangler tail`: dinámicas gastaban **23–69 ms** de CPU por visita (límite gratis: 10 ms); con ISR, 10–21 ms; con intercepción, **3–6 ms**. La primera visita de cada página tras vencer cuesta 40–330 ms (una vez por hora por página). Límite a vigilar: KV gratis permite **1 000 escrituras al día**; cada renovación escribe, por eso la renovación por tiempo es de 1 hora y no menos (~17 páginas × 24 = ~410 al día como máximo, más los cambios del panel). Los datos tienen respaldo de 1 día por la misma razón. El inicio se reescribe a `/inicio/principal` porque una ruta sin parámetro se prerenderizaría en el build. Apagar la intercepción si algún día se usa PPR. |
| 22 | **Tokens de pedido y de edición guardados solo como hash** (HMAC-SHA256 con `HASH_PIMIENTA`). «Reenviar link» = **generar uno nuevo** (el anterior deja de funcionar) | Guardar el token en claro para poder reenviarlo | 2 dic 2026. Si la base se filtra, no sirve para entrar a ningún pedido ni editar ningún regalo. Sin `HASH_PIMIENTA` ni Turnstile fuera de local, el pedido en línea **se apaga** (falla cerrado) y la ficha ofrece WhatsApp. |
| 23 | **Cron con `custom-worker.ts`** que envuelve el Worker de OpenNext; las tareas en `tareas/` reciben la base D1 como argumento | Un Worker aparte solo para crons | 2 dic 2026. Un solo deploy y la misma base. `tareas/` no importa nada con `"server-only"`. |
| 24 | **`/pedido`, `/para` y `/editar` son dinámicas** (`force-dynamic`, sin caché) aunque pasen los 10 ms de CPU del plan gratis | Cachearlas | 2 dic 2026. Muestran datos privados o que cambian al instante (estado del pago, regalo recién editado). Tienen poco tráfico frente a la tienda; si Cloudflare empieza a cortarlas por CPU, es la señal para Workers Paid. |
| 25 | **Sin QR de Yape/Plin por ahora**: la página de pago muestra número y titular | Subir el QR como imagen | 2 dic 2026. Guardar la imagen necesita R2 (tarjeta). Se agrega cuando R2 esté activo. |
| 26 | **Fotos de regalos en Workers KV** (`MEDIOS_KV`) mientras no haya R2; se entregan por `/api/fotos/<id>?f=<firma>` (HMAC) | Esperar a R2 (pide tarjeta); guardarlas en D1 | 2 dic 2026. Gratis y sin tarjeta: 1 GB (~5 000 fotos de ~200 KB). El navegador las achica a 1 600 px y las comprime (WebP/JPEG). La firma solo la recibe quien ya puede ver el regalo, así que el id solo no alcanza. Límite a vigilar: **1 000 escrituras al día** compartidas con la caché. Al activar R2 se migran (`medios.bucket` dice dónde está cada una). |
| 27 | **Música solo por enlace de YouTube/Spotify** con sus reproductores oficiales (YouTube en `youtube-nocookie.com`) | Subir audio | 2 dic 2026. No guardamos canciones comerciales (negocio.md). La biblioteca propia libre de derechos llega cuando haya archivos con licencia. El reproductor recibe solo el dominio como referrer (`strict-origin`): YouTube lo exige y la ruta con el token nunca sale. |
| 28 | **Pregunta secreta con PBKDF2 de 10 000 iteraciones + pimienta** y acceso por cookie firmada (7 días) | 100 000 iteraciones | 2 dic 2026. El plan gratis da 10 ms de CPU por solicitud. La defensa real es el límite de intentos (5 por minuto por regalo e IP y por regalo) y la pimienta, que no está en la base. La cookie depende del hash de la respuesta: si el comprador la cambia, los accesos anteriores caducan. |
| 29 | **Páginas legales como contenido editable** (legal.privacidad, legal.terminos, legal.reembolsos) con un formato mínimo propio (##  subtítulo, -  lista) que se pinta con elementos React | Páginas fijas en el código; Markdown completo o HTML | 2 dic 2026. El dueño las corrige sin deploy y nunca se inyecta HTML. Además, la caché de contenido guarda las **filas crudas** y se validan después (servidor/contenido/consultas.ts): una clave nueva del código toma su texto inicial aunque la caché sea de antes del deploy. |
| 30 | **El Cofre secreto es un juego**: la respuesta viaja al navegador con la plantilla y se elige entre opciones | Verificarla en el servidor como la pregunta secreta | 2 dic 2026. Opciones en vez de escribir (nadie se queda trabado por una tilde). Para proteger un regalo de verdad está la pregunta secreta del plan Plus (decisión 28); el editor lo avisa. |
| 19 | **Formularios con Server Actions + Zod + `useActionState`**, con errores junto al campo y mensajes en español (`z.locales.es()` como respaldo) | Una librería de formularios | 1 dic 2026. Menos dependencias; funciona sin JavaScript para los botones de fila. |

> Nueva decisión importante = nueva fila aquí, con fecha si cambia una anterior.
