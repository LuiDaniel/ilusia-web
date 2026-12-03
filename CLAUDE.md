# Ilusia — Guía para Claude Code

Ilusia es una tienda peruana de **detalles digitales personalizados**: tarjetas, invitaciones y sorpresas animadas que el comprador personaliza con el nombre de alguien y envía por WhatsApp. Incluye un **panel de administrador** para manejar toda la tienda y un servicio **VIP** de páginas a medida.

## Antes de programar, lee

1. `docs/README.md`: índice, la idea y el glosario.
2. `docs/roadmap.md`: **en qué fase estamos** y qué tareas tiene. Trabaja la fase actual, en orden.
3. El documento técnico de lo que vas a tocar:
   - `docs/arquitectura.md`: capas, carpetas, rutas, caché.
   - `docs/base-de-datos.md`: tablas y reglas.
   - `docs/panel-admin.md`: el panel.
   - `docs/plantillas.md`: plantillas de productos.
   - `docs/infraestructura.md`: Cloudflare, scripts, CI/CD.
   - `docs/calidad-y-seguridad.md`: reglas de código, pruebas, seguridad y definición de terminado.
4. Para cualquier cosa visual: `diseno/pagina-de-ventas.html` (maqueta aprobada), `docs/diseno-ui.md` e `ILUSIA-MARCA.md`.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript estricto · Cloudflare Workers vía OpenNext (`@opennextjs/cloudflare`) · D1 + Drizzle ORM · R2 · Cloudflare Access (panel) · Turnstile · Zod · CSS propio con tokens · Biome · Vitest · Playwright · GitHub Actions.

## Reglas que no se rompen

- **Código en español**: rutas, tablas, columnas, componentes y variables (`productos`, `precio_centimos`, `TarjetaProducto`). Sin tildes ni ñ en identificadores (`cumpleanos`, `dueno`). Textos al usuario en español de Perú, con tildes.
- **Capas**: componente → Server Action / Route Handler (valida con Zod y verifica permisos) → `servidor/<dominio>/` (negocio) → `db/` (Drizzle) → D1. Los componentes nunca consultan la base de datos. `servidor/` importa `"server-only"`.
- **Dinero en céntimos enteros. Fechas en UTC** (ms), mostradas en `America/Lima`.
- **Server Components por defecto**; `"use client"` solo donde hace falta y lo más abajo posible.
- **Estilos**: CSS propio en `estilos/` con los tokens de la maqueta. **No usar Tailwind** ni librerías de UI. Sin colores sueltos fuera de las mini demos y plantillas.
- **Toda acción del panel** verifica al administrador (`servidor/auth/access.ts`) y escribe en `auditoria`.
- **Esquema**: cambiar `db/esquema/` → `npm run db:generar` → revisar el SQL → migrar en local. Nunca editar una migración aplicada.
- **Nada inventado ante el cliente**: ni testimonios, ni cifras, ni insignias "Más pedido" sin datos reales.
- **Sin marcas ajenas** en plantillas, mini demos ni textos (Marvel, Disney, etc.). Música solo libre de derechos.
- **Secretos** solo en `.dev.vars` (local) o `wrangler secret`. Nunca en el código, el repo ni los logs.
- **Privacidad**: datos personales mínimos; nunca en URLs, logs ni eventos de analítica.
- **Accesibilidad y movimiento**: elementos reales (`button`, `a`, `label`, `dialog`), foco visible, `prefers-reduced-motion`.

## Comandos (ver `docs/infraestructura.md` §10.4)

```bash
npm run dev               # desarrollo (antes, una vez: npm run db:migrar:local && npm run db:semilla:local)
npm run preview           # Worker real en local (OpenNext + wrangler)
npm run revisar           # Biome + TypeScript
npm run test              # Vitest
npm run test:e2e          # Playwright
npm run db:generar        # nueva migración desde el esquema
npm run db:migrar:local   # aplicar migraciones a D1 local
npm run db:semilla:local   # cargar los datos de la tienda en D1 local (repetible)
npm run deploy:preview    # publicar en preview
```

> Los scripts de semilla (`db:semilla:*`) llegan en la fase 1.

## Estado y avisos

- Ver la sección **"Estado actual"** de `docs/roadmap.md`.
- Instalado: Next.js 16.4, React 19.3 y **TypeScript 7.0** (verificado: compila y `tsc --noEmit` funciona; no hace falta `typescript@5`).
- **Windows:** OpenNext funciona en Windows nativo (con avisos); el CI corre en Linux. Usa **PowerShell** (no Git Bash) para `npm run test`: Git Bash escribe la ruta como `d:` en minúscula y Vitest falla con "failed to find the current suite".
- Drizzle: se usa la línea estable 0.45/0.31 a propósito (decisión 10 en `docs/arquitectura.md`).
- Cuentas (GitHub, Cloudflare): ver `docs/guia-cloudflare.md`. Los workflows de deploy se encienden con la variable `CLOUDFLARE_LISTO`.
- **Modo sin tarjeta:** solo Workers gratis, D1 y KV. **R2 y Access están preparados pero desactivados** (ver "Pendiente de activar" en `docs/roadmap.md`). No escribir código que dependa de R2 (`R2_PUBLICO`, `R2_PRIVADO`) ni de Access hasta activarlos. La caché de OpenNext usa KV + D1 (decisión 11).
- **Panel (`/admin`)**: en local abre solo con `npm run dev` (necesita `.dev.vars`: `npm run entorno:local`). En preview y producción **queda cerrado hasta configurar «Entrar con GitHub»** (o Access, opcional; decisión 20; falla cerrado, `servidor/auth/decision.ts`). Toda acción del panel pasa por `correrAccion` / `correrAccionDeFila` (verifica el rol), guarda el cambio y su fila de `auditoria` en un solo lote de D1 y revalida la tienda.
- Las pruebas E2E (`npm run test:e2e`) **reinician la base local** (`db:reiniciar:local`: solo datos de desarrollo) y corren el panel después de la tienda.
- Plan gratis de Workers: **10 ms de CPU por solicitud**. La tienda usa **ISR bajo demanda + intercepción de caché** (3–6 ms por visita; decisión 21): páginas nuevas de la tienda con `revalidate` y `generateStaticParams` vacío, nunca `force-dynamic`. Medir el CPU en preview con `wrangler tail` y vigilar las 1 000 escrituras diarias de KV.
- **Fase 3:** el Worker entra por `custom-worker.ts` (envuelve el de OpenNext y agrega el cron horario de `tareas/`; nada en `tareas/` importa `"server-only"`). `/pedido`, `/para` y `/editar` son dinámicas a propósito (decisión 24). Los tokens solo se guardan como hash (`HASH_PIMIENTA`); sin ella o sin Turnstile fuera de local, el pedido en línea se apaga.
- **Fase 4:** las fotos de regalos viven en **KV** (`MEDIOS_KV`) mientras no haya R2 (decisión 26) y se entregan con firma. La pregunta secreta usa PBKDF2 + pimienta (`lib/clave.ts`). Lo que permite cada plan sale de `niveles.limites`, nunca fijo en el código.
- **Fase 5:** las páginas legales son `contenido` editable (`lib/textosLegales.ts` = texto inicial; formato en `lib/textoLegal.ts`). Describen solo lo que el código hace: si cambia qué datos se guardan o cómo se reembolsa, actualizarlas. El Cofre secreto es un juego (la respuesta llega al navegador); la protección real es la pregunta secreta Plus.
- Las claves exactas de configuración de OpenNext, Wrangler, rate limiting y Access cambian con el tiempo: **verificarlas en la documentación oficial** antes de escribirlas; lo de `docs/infraestructura.md` es una referencia.
- Una app Next.js completa probablemente necesite **Workers Paid** (~US$ 5/mes) en producción por tamaño y CPU. Medir el tamaño del Worker en la fase 0.

## Al terminar una tarea

Cumplir la **definición de terminado** (`docs/calidad-y-seguridad.md` §11.8), marcar la tarea en `docs/roadmap.md` y actualizar la documentación que haya cambiado. Si cambia una decisión, agregar una fila al registro de decisiones de `docs/arquitectura.md`.
