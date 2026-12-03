# 5. Roadmap

**Meta:** vender en **San Valentín 2027 (14 de febrero)**. La tienda debe estar en línea y anunciándose desde el **24 de enero de 2027**.

Cada fase tiene un **objetivo**, sus **tareas** y un **criterio de salida**: no se pasa a la siguiente sin cumplirlo. Las fechas son orientativas.

---

## Estado actual (2 de diciembre de 2026)

- ✅ Documentación completa (esta carpeta) y manual de marca.
- ✅ Maqueta aprobada de la página de ventas: [../diseno/pagina-de-ventas.html](../diseno/pagina-de-ventas.html).
- ✅ **Fase 0, parte de código, terminada** (todo lo que no necesita cuentas): git, OpenNext + Wrangler, Drizzle, Biome, Vitest, Playwright, layout con fuentes, `estilos/base.css` con los tokens, página "Muy pronto" y workflows de GitHub Actions. `npm run revisar`, `npm run test` y `npm run build` pasan; el E2E pasa contra el Worker local.
- ✅ **Next.js 16.4 compila con TypeScript 7.0** (verificado con `next build`; no hace falta `typescript@5`).
- ✅ Tamaño del Worker medido: ~992 KiB comprimido en la Fase 0 y **~1.3 MiB con la tienda completa** (la documentación de Cloudflare de dic. 2026 indica un límite de 64 MiB sin comprimir en el plan gratis). Se vuelve a medir en cada fase.
- 🔒 **Modo sin tarjeta** (decisión del 1 dic): se trabaja solo con Workers gratis, D1 y KV. R2 y Access quedan preparados y apagados; ver "Pendiente de activar" abajo. La caché de OpenNext usa KV (incremental) + D1 (etiquetas).
- ✅ **Publicado en Cloudflare (2 dic)**: D1 y KV creados, migraciones y semilla aplicadas en preview y producción, y la tienda en línea en https://ilusia-preview.lui-daniel-dev.workers.dev y https://ilusia.lui-daniel-dev.workers.dev (el panel queda cerrado allí hasta configurar «Entrar con GitHub»).
- ⏳ **Falta para cerrar la Fase 0**: subir el código a GitHub, cargar el token y las variables en GitHub y activar los workflows (`CLOUDFLARE_LISTO`), Turnstile y Web Analytics. Pasos en [guia-cloudflare.md](guia-cloudflare.md).
- ✅ **Fase 1, parte de código, terminada** (autorizada el 1 dic aunque la Fase 0 siga abierta por falta de cuentas): esquema completo de D1 (23 tablas + migraciones), semilla con los datos de la maqueta, la página de ventas leyendo todo desde D1, ficha `/p/[slug]`, demo `/demo/[slug]`, caché por etiquetas, SEO y eventos. Se desarrolló y probó en local contra el Worker real (D1 y KV simulados): 77 pruebas unitarias y 36 E2E pasan.
- ✅ **Fase 2, parte de código, terminada** (con la limitación de «sin tarjeta»): acceso con doble verificación que **falla cerrado**, **Productos**, **Categorías**, **Preguntas**, **Contenido**, **Anuncios**, **Campañas**, **Ajustes** (WhatsApp, redes y reglas) y **Actividad**. Probada con 189 pruebas unitarias y 49 E2E (13 del panel, incluidos los flujos 4 y 5).
- ⏳ **Falta para cerrar la Fase 2**: crear la OAuth App de GitHub, cargar los secretos y probar el login en preview (sin tarjeta), y **Medios** (R2, requiere tarjeta; pendiente de decidir alternativa). Hasta entonces el panel solo abre en local; en preview y producción queda cerrado a propósito.
- ✅ **Lighthouse en preview (2 dic)**, inicio: celular 95 / 96 / 100 / 100 y escritorio 99 / 96 / 100 / 100 (rendimiento / accesibilidad / buenas prácticas / SEO). En celular: LCP 2.7 s, TBT 60 ms, CLS 0. Accesibilidad pierde puntos por el contraste de textos decorativos dentro de las mini demos (`enamorada__si`, `enamorada__no`, `escena__script`) a mitad de su animación.
- ✅ **CPU por solicitud (2 dic, `wrangler tail`)**: con las páginas dinámicas gastaba **23–69 ms** (límite gratis: 10 ms). Se pasó la tienda a **ISR bajo demanda + intercepción de caché** (decisión 21 de [arquitectura.md](arquitectura.md#211-registro-de-decisiones)): ahora **3–6 ms** por visita; solo la primera visita de cada página tras vencer (una vez por hora) cuesta 40–330 ms. Los cambios del panel se ven al instante.
- ⏳ **Falta para cerrar la Fase 1**: la imagen Open Graph de 1200 × 630.
- ✅ **Fase 3, parte de código, terminada** (2 dic): pedido en línea con Turnstile, página de pago, panel de **Pedidos** (confirmar pago, links, cancelar, reembolsar, pedido manual), **Clientes**, **Resumen** con ventas, datos de pago en Ajustes, sistema de plantillas con **Flores amarillas** y **¿Quieres ser mi enamorada?**, regalo `/para/[codigo]` con «Toca para abrir» y contador, editor `/editar/[token]` y cron horario de vencimientos. Probado en local (unitarias + E2E del flujo 2).
- ✅ **Fase 5, en curso** (2 dic): las cuatro plantillas de San Valentín (**Carta en sobre**, **Mesversario**, **Invitación al cine**, **Cofre secreto**) las páginas legales (privacidad, términos y reembolsos, editables en el panel) y el borrado de datos personales de un cliente desde **Clientes**. De paso se arregló la búsqueda de Clientes, que fallaba en el Worker (`ESCAPE` mal escrito). Faltan las tareas que no son de código (dominio, campaña, restauración, celulares reales).
- ✅ **Fase 4, parte de código, terminada** (2 dic): fotos del plan Plus (en KV), música por enlace, pregunta secreta, límites por nivel, crons diarios y E2E del flujo 3. La biblioteca de música propia espera archivos libres de derechos.
- ⏳ **Falta para vender en producción**: cargar con `wrangler secret put` `HASH_PIMIENTA`, `TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` (sin ellos el pedido en línea queda apagado y la ficha ofrece solo WhatsApp), el login del panel y los datos de Yape/Plin en Ajustes.

---

## Pendiente de activar (requiere tarjeta)

Preparado en la configuración pero **desactivado**. Activar **antes de la Fase 2**:

| Qué | Estado hoy | Cómo activarlo | Para qué lo necesita el proyecto |
|---|---|---|---|
| **R2** (`ilusia-publico`, `ilusia-privado`) | `r2_buckets` comentado en `wrangler.jsonc` | [guia-cloudflare.md](guia-cloudflare.md), "Activar R2 y Access" | Medios del panel (fase 2), fotos de regalos (fase 4) |
| **Caché en R2** (opcional) | La caché usa KV | Cambiar `open-next.config.ts` si conviene (decisión 11) | Mayor consistencia que KV |
| **Cloudflare Access** (Zero Trust) | Reemplazado por «Entrar con GitHub» (decisión 20); Access queda opcional | [guia-cloudflare.md](guia-cloudflare.md) | Ya no es necesario |
| **Workers Paid** (opcional) | Plan gratis: 10 ms de CPU por solicitud | Plan de pago | Solo si Next.js supera el CPU del plan gratis |

---

## Fase 0: Fundaciones · 1–7 dic

**Objetivo:** un repositorio profesional que ya se publica en Cloudflare.

- [x] `git init` (rama `main`, `origin` apuntando a `LuiDaniel/ilusia-web`)
- [ ] Subir a GitHub (privado) y proteger `main`: **lo haces tú**, ver [guia-cloudflare.md](guia-cloudflare.md) (A)
- [x] Agregar OpenNext (`@opennextjs/cloudflare`), `wrangler.jsonc`, `open-next.config.ts`
- [x] Biome, Vitest y Playwright configurados; scripts de [infraestructura.md](infraestructura.md#104-scripts-del-proyecto)
- [x] Drizzle + `drizzle.config.ts` + `db/cliente.ts`
- [x] Cloudflare: D1 (`ilusia`, `ilusia-preview`) con migraciones y semilla, KV (`ILUSIA_CACHE`, `ILUSIA_CACHE_PREVIEW`)
- [ ] Cloudflare: Turnstile y Web Analytics
- [ ] ⏸️ Cloudflare: R2 (`ilusia-publico`, `ilusia-privado`) y Access: **aplazados hasta tener tarjeta** (antes de la Fase 2)
- [x] GitHub Actions: revisar + test + build en cada PR; deploy a preview y a producción (listos; se encienden con la variable `CLOUDFLARE_LISTO`)
- [x] `app/layout.tsx` con fuentes, metadatos y `estilos/base.css` (tokens de la maqueta)
- [x] Página "Muy pronto" hecha y verificada en local (ya reemplazada por la tienda de la Fase 1; si hace falta una portada mientras tanto, se recupera del historial de git)
- [x] Página publicada a mano (`npm run deploy:preview` y `npm run deploy`) el 2 dic: [preview](https://ilusia-preview.lui-daniel-dev.workers.dev) y [producción](https://ilusia.lui-daniel-dev.workers.dev). Producción usa la dirección `workers.dev` en `URL_SITIO` hasta tener el dominio (fase 5)

**Sale cuando:** un `git push` a `main` publica automáticamente y el CI está en verde.

## Fase 1: Tienda pública con base de datos · 8–17 dic

**Objetivo:** la página de ventas de la maqueta, funcionando con datos reales de D1.

- [x] Esquema completo de [base-de-datos.md](base-de-datos.md) (23 tablas) + primera migración (`0001_esquema_completo.sql`)
- [x] Semilla: categorías, niveles, 8 productos con las mini demos, campañas, preguntas y contenido de la maqueta (`npm run db:semilla:*`, repetible)
- [x] `estilos/inicio.css` y `estilos/escenas.css` desde la maqueta (más `ficha.css`); revisados contra la maqueta con capturas
- [x] Componentes de [diseno-ui.md §7.9](diseno-ui.md#79-de-la-maqueta-al-código): secciones, mini demos, `Simbolos`, `Logo`, `NombreProvider`
- [x] Inicio (`/`) leyendo productos, precios, niveles, campaña activa, anuncios, contenido y preguntas desde D1
- [x] Ficha `/p/[slug]` y demo `/demo/[slug]`
- [x] Caché con revalidación por etiquetas (`servidor/comun/cache.ts`; la invalidación real la dispara el panel en la fase 2)
- [x] SEO: metadatos, Open Graph, `sitemap.ts`, `robots.ts` (pendiente: imagen Open Graph 1200 × 630)
- [x] Eventos: `vio_demo`, `escribio_nombre` (sin datos personales)
- [x] Pruebas: unitarias de temporada e insignias; E2E del flujo 1
- [x] Medir en preview: Lighthouse ≥ 90 (✅ 95 en celular) y CPU por solicitud (23–69 ms)
- [x] Bajar el CPU por solicitud a 10 ms o menos: ISR + intercepción de caché, 3–6 ms (decisión 21)

> Diferencias con la maqueta, anotadas en [diseno-ui.md](diseno-ui.md#diferencias-de-la-versión-en-código-respecto-a-la-maqueta-fase-1): la insignia «San Valentín» solo sale con la campaña visible, y no se enlazan páginas legales que aún no existen.

**Sale cuando:** la tienda en preview se ve igual que la maqueta, en celular y escritorio, con Lighthouse ≥ 90.

## Fase 2: Panel de administrador · 18–31 dic

**Objetivo:** manejar toda la tienda sin tocar código. Ver [panel-admin.md](panel-admin.md).

- [x] Verificación del JWT de Cloudflare Access + roles + `auditoria` (código y pruebas; **falla cerrado**: sin Access solo abre en local)
- [x] Login «Entrar con GitHub» (OAuth + sesión firmada), sin tarjeta; código y pruebas listos
- [ ] Crear la OAuth App en GitHub, cargar los secretos y probar el login en preview (lo haces tú; pasos en [guia-cloudflare.md](guia-cloudflare.md), «Login del panel»)
- [ ] ⏸️ Access de Zero Trust: opcional, solo si algún día hay tarjeta
- [x] Diseño base del panel (menú, tablas, formularios, estados vacíos) usable en celular
- [x] Productos (formulario completo, precios por nivel, validación de plantilla, vista previa, reordenar con subir/bajar, archivar)
- [x] Categorías, Preguntas, Contenido (textos editables con límite de caracteres)
- [ ] ⏸️ Medios (subida a R2, conversión a WebP, texto alternativo): **aplazado hasta activar R2**
- [x] Anuncios (4 ubicaciones, programación por fechas) y Campañas (cuenta regresiva + productos + duplicar para el año siguiente)
- [x] Revalidación de la tienda al guardar
- [x] Registro de actividad
- [x] **Ajustes** básicos (WhatsApp, redes y reglas): no estaba en la lista, pero sin ellos el número de WhatsApp de la tienda no se podía cambiar
- [x] E2E: flujos 4 y 5

**Sale cuando:** puedes crear un producto, programar un anuncio y cambiar un texto del inicio, y verlo publicado sin deploy. **Verificado en local** (E2E contra el Worker real); falta repetirlo en preview con Access.

## Fase 3: Pedidos, pagos y regalos · 1–12 ene

**Objetivo:** vender de punta a punta con Yape/Plin. Ver [flujo-de-compra.md](flujo-de-compra.md).

- [x] Formulario de pedido con Turnstile → `/pedido/[numero]` con monto y números de Yape/Plin (el **QR** espera a R2)
- [x] Admin: pedidos, confirmar pago (con n.º de operación único), generar y enviar links por WhatsApp, cancelar, crear pedido manual (además: reembolsar, notas y «generar link nuevo»)
- [x] Ajustes: WhatsApp y datos de pago
- [x] Sistema de plantillas (`plantillas/index.ts`, tipos, carga dinámica)
- [x] **Plantilla 1: Flores amarillas** y **Plantilla 2: ¿Quieres ser mi enamorada?** completas
- [x] Regalo `/para/[codigo]`: "Toca para abrir", estados (no existe, en preparación, vencido), contador de aperturas
- [x] Editor mínimo (`/editar/[token]`) para campos de texto, con vista previa, guardado automático del borrador y "Publicar"
- [x] Crons: vencer pedidos sin pago (y, de paso, vencer regalos Básico)
- [x] Clientes y Resumen básico en el panel (ventas de hoy, semana y mes; lo más vendido)
- [x] E2E: flujo 2 (sin fotos)

**Sale cuando:** una persona real compra, paga con Yape, personaliza y su pareja abre el regalo en el celular. **Verificado en local** (E2E del flujo 2 contra el Worker real); falta la compra real en producción, que necesita Turnstile, `HASH_PIMIENTA` y el login del panel configurados.

## Fase 4: Editor completo y plan Plus · 13–22 ene

**Objetivo:** que el plan Plus valga lo que cuesta.

- [x] Subida de fotos (compresión en el navegador; **en KV mientras no haya R2**, decisión 26; `/api/subidas` y `/api/fotos/[id]` con firma)
- [x] Música: enlace de YouTube/Spotify (la **biblioteca libre de derechos** espera los archivos de audio con su licencia)
- [x] Pregunta secreta (PBKDF2 + pimienta, verificación en el servidor, límite por regalo e IP y por regalo, cookie firmada)
- [x] Aviso "Tu regalo fue abierto" en el editor (adelantado a la fase 3)
- [x] Límites por nivel leídos de `niveles.limites` (fotos, música, pregunta, aviso de apertura y si vence)
- [x] Crons: ~~vencer regalos~~ (hecho en la fase 3), `ventas_30d`, métricas diarias, borrar eventos > 90 días y limpieza de fotos huérfanas (en KV)
- [x] Insignias automáticas (Nuevo, Más pedido, Temporada): la lógica ya existía; ahora el cron diario llena `ventas_30d`
- [x] E2E: flujo 3

**Sale cuando:** un regalo Plus con fotos, música y pregunta secreta funciona en Android y iPhone. **Verificado en local** en Chrome de escritorio (E2E del flujo 3 contra el Worker real); falta probarlo en un Android y un iPhone reales.

## Fase 5: Lanzamiento de San Valentín · 23 ene – 14 feb

**Objetivo:** vender.

- [x] Plantillas: **Carta en sobre**, **Mesversario**, **Invitación al cine**, **Cofre secreto** (con E2E de punta a punta; falta probarlas en celulares reales)
- [ ] Campaña "San Valentín 2027" cargada en el panel (lo haces tú en /admin/campanas; la semilla ya trae una de ejemplo)
- [x] Panel: **borrar los datos personales** de un cliente a su pedido (lo promete la política de privacidad)
- [x] Páginas legales: privacidad, términos y reembolsos (`/legal/...`, editables en **Contenido**; conviene que las revise un abogado o contador)
- [ ] Dominio `ilusia.pe` + `medios.ilusia.pe` + Access en el dominio final
- [ ] Workers Paid activado si el tamaño o el CPU lo requieren (ver [infraestructura.md](infraestructura.md#107-costos-y-límites))
- [ ] Prueba de restauración de la base de datos
- [ ] Revisión final en celulares reales + Lighthouse
- [ ] **24 de enero:** tienda pública y videos en TikTok/Instagram

**Sale cuando:** está publicada y recibiendo pedidos.

> **Plan B si hay retraso:** lanzar con las fases 0 a 3 (personalización solo de textos y 2 plantillas). El plan Plus se activa cuando termine la fase 4. Mejor vender a tiempo con menos que llegar tarde con todo.

## Fase 6: Crecimiento · desde marzo

- [ ] Pasarela de pagos (Mercado Pago o Culqi) con webhooks y entrega automática del link
- [ ] VIP completo en el panel (tablero, pagos parciales, archivos)
- [ ] Testimonios con consentimiento y sección de reacciones
- [ ] Cupones de descuento
- [ ] Panel: embudo y métricas por producto
- [ ] Plantillas del **Día de la Madre**, listas a mediados de abril
- [ ] Renovación de regalos vencidos
- [ ] Más roles en el panel
- [ ] Formalización: RUC, comprobantes y Libro de Reclamaciones

---

## Decisiones pendientes

| Decisión | Fecha límite |
|---|---|
| Precios finales de Básico y Plus | Antes de la fase 5 |
| Dominio `.pe` o `.com` | Antes de la fase 5 |
| Pasarela: Mercado Pago o Culqi | Fase 6 |
| ¿El regalo Básico vence al año o nunca? | Antes de la fase 3 (hoy: 1 año, ajustable en el panel) |
