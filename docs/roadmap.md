# 5. Roadmap

**Meta:** vender en **San Valentín 2027 (14 de febrero)**. La tienda debe estar en línea y anunciándose desde el **24 de enero de 2027**.

Cada fase tiene un **objetivo**, sus **tareas** y un **criterio de salida**: no se pasa a la siguiente sin cumplirlo. Las fechas son orientativas.

---

## Estado actual (1 de diciembre de 2026)

- ✅ Documentación completa (esta carpeta) y manual de marca.
- ✅ Maqueta aprobada de la página de ventas: [../diseno/pagina-de-ventas.html](../diseno/pagina-de-ventas.html).
- ✅ Instalados en el repositorio: Next.js 16, React 19, TypeScript, sus tipos y los archivos de marca (`public/marca/`, `app/icon.svg`).
- ✅ Creados: `package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore`, `.dev.vars.example`, `CLAUDE.md`.
- ⚠️ Pendiente de verificar: Next.js 16 con **TypeScript 7**. Si el build falla por TypeScript, instalar `typescript@5`.
- ⏳ Aún no hay código de la app (`app/layout.tsx`, páginas, componentes).

---

## Fase 0: Fundaciones · 1–7 dic

**Objetivo:** un repositorio profesional que ya se publica en Cloudflare.

- [ ] `git init`, repositorio privado en GitHub y protección de `main`
- [ ] Agregar OpenNext (`@opennextjs/cloudflare`), `wrangler.jsonc`, `open-next.config.ts`
- [ ] Biome, Vitest y Playwright configurados; scripts de [infraestructura.md](infraestructura.md#104-scripts-del-proyecto)
- [ ] Drizzle + `drizzle.config.ts` + `db/cliente.ts`
- [ ] Cloudflare: D1 (`ilusia`, `ilusia-preview`), R2 (3 buckets), Turnstile, Web Analytics
- [ ] GitHub Actions: revisar + test + build en cada PR; deploy a preview y a producción
- [ ] `app/layout.tsx` con fuentes, metadatos y `estilos/base.css` (tokens de la maqueta)
- [ ] Página "Próximamente" publicada en `ilusia-preview` y en `*.workers.dev`

**Sale cuando:** un `git push` a `main` publica automáticamente y el CI está en verde.

## Fase 1: Tienda pública con base de datos · 8–17 dic

**Objetivo:** la página de ventas de la maqueta, funcionando con datos reales de D1.

- [ ] Esquema completo de [base-de-datos.md](base-de-datos.md) (todas las tablas, aunque algunas se usen después) + primera migración
- [ ] Semilla: categorías, niveles, 8 productos con las mini demos, preguntas y contenido de la maqueta
- [ ] `estilos/inicio.css` y `estilos/escenas.css` desde la maqueta
- [ ] Componentes de [diseno-ui.md §7.9](diseno-ui.md#79-de-la-maqueta-al-código): secciones, mini demos, `Simbolos`, `Logo`, `NombreProvider`
- [ ] Inicio (`/`) leyendo productos, precios, niveles, campaña activa, anuncios, contenido y preguntas desde D1
- [ ] Ficha `/p/[slug]` y demo `/demo/[slug]`
- [ ] Caché con revalidación por etiquetas
- [ ] SEO: metadatos, Open Graph, `sitemap.ts`, `robots.ts`
- [ ] Eventos: `vio_demo`, `escribio_nombre`
- [ ] Pruebas: unitarias de temporada e insignias; E2E del flujo 1

**Sale cuando:** la tienda en preview se ve igual que la maqueta, en celular y escritorio, con Lighthouse ≥ 90.

## Fase 2: Panel de administrador · 18–31 dic

**Objetivo:** manejar toda la tienda sin tocar código. Ver [panel-admin.md](panel-admin.md).

- [ ] Cloudflare Access + verificación del JWT + roles + `auditoria`
- [ ] Diseño base del panel (menú, tablas, formularios, estados vacíos) usable en celular
- [ ] Productos (formulario completo, precios por nivel, validación de plantilla, vista previa, reordenar)
- [ ] Categorías, Preguntas, Contenido (textos editables)
- [ ] Medios (subida a R2, conversión a WebP, texto alternativo)
- [ ] Anuncios (4 ubicaciones, programación por fechas) y Campañas (cuenta regresiva + productos)
- [ ] Revalidación de la tienda al guardar
- [ ] Registro de actividad
- [ ] E2E: flujos 4 y 5

**Sale cuando:** puedes crear un producto, programar un anuncio y cambiar un texto del inicio, y verlo publicado sin deploy.

## Fase 3: Pedidos, pagos y regalos · 1–12 ene

**Objetivo:** vender de punta a punta con Yape/Plin. Ver [flujo-de-compra.md](flujo-de-compra.md).

- [ ] Formulario de pedido con Turnstile → `/pedido/[numero]` con QR y monto
- [ ] Admin: pedidos, confirmar pago (con n.º de operación único), generar y enviar links por WhatsApp, cancelar, crear pedido manual
- [ ] Ajustes: WhatsApp y datos de pago
- [ ] Sistema de plantillas (`plantillas/index.ts`, tipos, carga dinámica)
- [ ] **Plantilla 1: Flores amarillas** y **Plantilla 2: ¿Quieres ser mi enamorada?** completas
- [ ] Regalo `/para/[codigo]`: "Toca para abrir", estados (no existe, en preparación, vencido), contador de aperturas
- [ ] Editor mínimo (`/editar/[token]`) para campos de texto, con vista previa y "Publicar"
- [ ] Crons: vencer pedidos sin pago
- [ ] Clientes y Resumen básico en el panel
- [ ] E2E: flujo 2 (sin fotos)

**Sale cuando:** una persona real compra, paga con Yape, personaliza y su pareja abre el regalo en el celular.

## Fase 4: Editor completo y plan Plus · 13–22 ene

**Objetivo:** que el plan Plus valga lo que cuesta.

- [ ] Subida de fotos (compresión en el navegador, R2 privado, `/api/medios`)
- [ ] Música: biblioteca libre de derechos + enlace de YouTube/Spotify
- [ ] Pregunta secreta (PBKDF2, verificación en el servidor, rate limiting)
- [ ] Aviso "Tu regalo fue abierto" en el editor
- [ ] Límites por nivel leídos de `niveles.limites`
- [ ] Crons: vencer regalos, `ventas_30d`, métricas diarias, limpieza de R2
- [ ] Insignias automáticas (Nuevo, Más pedido, Temporada)
- [ ] E2E: flujo 3

**Sale cuando:** un regalo Plus con fotos, música y pregunta secreta funciona en Android y iPhone.

## Fase 5: Lanzamiento de San Valentín · 23 ene – 14 feb

**Objetivo:** vender.

- [ ] Plantillas: **Carta en sobre**, **Mesversario**, **Invitación al cine**, **Cofre secreto**
- [ ] Campaña "San Valentín 2027" cargada en el panel
- [ ] Páginas legales: privacidad, términos y reembolsos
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
