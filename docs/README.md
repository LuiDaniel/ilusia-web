# Ilusia — Documentación del proyecto

> **Ilusia** · Detalles digitales personalizados: tarjetas animadas, invitaciones, flores, mensajes y páginas hechas a medida para cumpleaños, aniversarios y fechas especiales. Hecho en Perú.

Esta carpeta explica **qué es Ilusia, cómo funciona y cómo se construye**. Está pensada para leerse en orden la primera vez y para consultarse después mientras se programa.

## Índice

### Producto
| # | Documento | De qué trata |
|---|---|---|
| 1 | [negocio.md](negocio.md) | Qué vendemos, a quién, precios, fechas clave, servicio VIP y temas legales |
| 3 | [flujo-de-compra.md](flujo-de-compra.md) | Desde que alguien ve un producto hasta que se abre el regalo, y cómo se cobra |
| 6 | [pagina-de-ventas.md](pagina-de-ventas.md) | Secciones, textos y comportamiento de la página principal |
| 7 | [diseno-ui.md](diseno-ui.md) | La maqueta aprobada: tokens, mini demos, interacciones y cómo pasarla a código |

### Técnica
| # | Documento | De qué trata |
|---|---|---|
| 2 | [arquitectura.md](arquitectura.md) | Cloudflare + Next.js: capas, carpetas, rutas, caché, archivos y decisiones |
| 8 | [base-de-datos.md](base-de-datos.md) | Todas las tablas de D1, reglas, crons, migraciones y copias |
| 9 | [panel-admin.md](panel-admin.md) | El panel para manejar toda la tienda: productos, anuncios, pedidos, VIP, métricas |
| 4 | [plantillas.md](plantillas.md) | Cómo se crea un producto (una plantilla) y qué reglas cumple |
| 10 | [infraestructura.md](infraestructura.md) | Configuración de Cloudflare, secretos, scripts, CI/CD, dominio, costos y respaldos |
| 11 | [calidad-y-seguridad.md](calidad-y-seguridad.md) | Reglas de código, pruebas, seguridad, privacidad, rendimiento y "terminado" |
| — | [guia-cloudflare.md](guia-cloudflare.md) | Guía paso a paso para poner Ilusia en GitHub y Cloudflare (una sola vez) |

### Plan
| # | Documento | De qué trata |
|---|---|---|
| 5 | [roadmap.md](roadmap.md) | Fases, tareas, criterios de salida y estado actual |

**Otros:**
- Identidad visual (logo, colores, tipografías): [../ILUSIA-MARCA.md](../ILUSIA-MARCA.md)
- Maqueta de la página de ventas: [../diseno/pagina-de-ventas.html](../diseno/pagina-de-ventas.html)
- Guía para trabajar con Claude Code: [../CLAUDE.md](../CLAUDE.md)

---

## La idea en 30 segundos

1. Ilusia tiene un **catálogo de productos**: cada producto es una **plantilla** animada (flores amarillas, "¿quieres ser mi enamorada?", invitación al cine, mesversario…).
2. En la tienda, la persona **escribe el nombre de quien recibirá el regalo y ve todas las demos con ese nombre**.
3. Compra (Yape/Plin al inicio) y recibe un **link para personalizarlo**: nombres, mensaje, fecha, fotos, música.
4. Al publicar, obtiene un **link privado** (opcionalmente con pregunta secreta) para enviarlo por WhatsApp.
5. Todo se maneja desde un **panel de administrador**: productos, precios, anuncios, campañas, textos, pedidos y regalos.
6. Además existe un **servicio VIP**: páginas 100 % a medida.

## La regla más importante

> **Un producto no es una página web aparte. Es una plantilla que se rellena con datos distintos en cada compra.**

- El **código** de todas las plantillas vive en **un solo repositorio** y se publica en **un solo Worker** de Cloudflare.
- Cada **compra** es **una fila en la base de datos** (nombres, mensaje, fotos, clave).
- 50 productos y 5,000 ventas = 1 repo, 1 deploy, 50 carpetas de plantillas y 5,000 filas.

## Tecnologías en una línea

**Next.js 16 + React 19 + TypeScript** sobre **Cloudflare Workers** (OpenNext), con **D1** (base de datos), **R2** (archivos), **Access** (panel), **Turnstile** (anti-spam), **Drizzle** (ORM), **Zod** (validación), **Biome**, **Vitest** y **Playwright**.

## Glosario

| Palabra | Significado |
|---|---|
| **Producto** | Algo del catálogo que se puede comprar (ej. "Flores amarillas"). Fila en `productos`. |
| **Plantilla** | El código animado de un producto. Una carpeta en `plantillas/`. |
| **Mini demo / vista previa** | La versión pequeña en CSS que se ve en el catálogo. `componentes/vistas-previas/`. |
| **Demo** | La plantilla con datos de ejemplo y marca de agua "Vista previa" (`/demo/[slug]`). |
| **Nivel** | Básico, Plus o VIP. Define qué puede personalizar el comprador (tabla `niveles`). |
| **Pedido** | Una compra: quién, qué, cuánto y en qué estado. |
| **Pago** | Un cobro registrado de un pedido (un VIP puede tener adelanto y saldo). |
| **Regalo** | La página final personalizada que recibe la persona (`/para/[codigo]`). |
| **Link de edición** | Link secreto del **comprador** para personalizar su regalo (`/editar/[token]`). |
| **Link del regalo** | Link que el comprador **comparte**. No permite editar. |
| **Pregunta secreta** | Clave opcional para abrir el regalo (ej. *"¿Dónde fue nuestra primera cita?"*). |
| **Anuncio** | Mensaje promocional programable (barra superior, banner, hero, ficha). |
| **Campaña** | Fecha especial con cuenta regresiva y productos destacados (San Valentín…). |
| **Contenido** | Textos de la tienda editables desde el panel. |
| **Insignia** | Etiqueta en una tarjeta: Nuevo, Más pedido, Temporada o manual. Siempre basada en datos reales. |
