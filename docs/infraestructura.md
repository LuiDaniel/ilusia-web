# 10. Infraestructura y despliegue

Todo corre en **Cloudflare**. El código está en **GitHub** y se publica con **GitHub Actions**.

---

## 10.1 Servicios y bindings

| Servicio | Nombre | Binding en el Worker | Para qué |
|---|---|---|---|
| Worker | `ilusia` / `ilusia-preview` | — | La web completa (Next.js con OpenNext) |
| D1 | `ilusia` / `ilusia-preview` | `DB` | Base de datos |
| R2 *(desactivado hasta tener tarjeta)* | `ilusia-publico` | `R2_PUBLICO` | Portadas, banners |
| R2 *(desactivado)* | `ilusia-privado` | `R2_PRIVADO` | Fotos de regalos, comprobantes, VIP |
| KV | `ILUSIA_CACHE` / `ILUSIA_CACHE_PREVIEW` | `NEXT_INC_CACHE_KV` | Caché incremental de OpenNext (reemplaza a R2 por ahora) |
| D1 | la misma `ilusia` / `ilusia-preview` | `NEXT_TAG_CACHE_D1` | Etiquetas revalidadas (tabla `revalidations`) |
| Rate Limiting | `LIMITE_CLAVE`, `LIMITE_FORMULARIOS` | igual | Intentos de pregunta secreta y envíos de formularios |
| Service binding | el propio Worker | `WORKER_SELF_REFERENCE` | Lo exige OpenNext (el Worker se llama a sí mismo) |
| Cron Triggers | — | — | Ver [base-de-datos.md](base-de-datos.md#89-tareas-programadas-cron-triggers) |
| Access | Aplicación "ilusia admin" | — | Protege `/admin/*` |
| Turnstile | Widget "ilusia" | — | Anti-spam en formularios públicos |
| Web Analytics | Sitio `ilusia.pe` | — | Visitas sin cookies |

### `wrangler.jsonc`

El archivo real está en la raíz del repositorio y sus claves fueron verificadas contra la documentación oficial el 1 de diciembre de 2026. Lo de abajo es solo una referencia resumida; **manda el archivo real**. Diferencias importantes con esta referencia:

- Se agrega `services` con `WORKER_SELF_REFERENCE` (obligatorio en OpenNext).
- `compatibility_date` es `2026-12-01`.
- `"main"` apunta a **`custom-worker.ts`** (fase 3): reutiliza el `fetch` que genera OpenNext (`.open-next/worker.js`) y agrega el manejador `scheduled` ([patrón oficial](https://opennext.js.org/cloudflare/howtos/custom-worker)). Hay **dos crons**: cada hora (`0 * * * *`, vencimientos) y diario a las 08:00 UTC (`0 8 * * *`, ventas, métricas y limpieza); `custom-worker.ts` elige la tarea por `controller.cron`. Las tareas viven en `tareas/` y no pueden importar `servidor/` ni `db/cliente.ts` (llevan `"server-only"`, que falla fuera de Next.js).
- Probar el cron en local: `npx opennextjs-cloudflare build`, luego `npx wrangler dev --test-scheduled` y abrir `http://localhost:8787/__scheduled?cron=0+*+*+*+*` (o `cron=0+8+*+*+*` para las diarias).
- **`MEDIOS_KV`** (fase 4): fotos de los regalos Plus mientras no haya R2. Comparte con la caché el límite gratis de **1 000 escrituras al día** (cada foto subida o borrada es una).
- Wrangler **no hereda** `vars`, `d1_databases`, `r2_buckets` ni `services` dentro de `env.preview`, por eso se repiten ahí.
- El `database_id` de D1 es un marcador (`0000…`) hasta que se cree la base ([guia-cloudflare.md](guia-cloudflare.md)).
- `ratelimits`: el periodo solo puede ser 10 o 60 segundos y `namespace_id` es único por cuenta (preview usa 2001 y 2002).
- **Modo sin tarjeta:** R2 está comentado (preparado, desactivado). La caché de OpenNext usa **KV** (incremental) y **D1** (etiquetas, tabla `revalidations` creada por la migración `0000_cache_etiquetas.sql`). Cola **en memoria** (gratis, usa `WORKER_SELF_REFERENCE`) e **intercepción de caché** activada: las páginas de la tienda se sirven ya armadas desde KV (decisión 21 de arquitectura.md). Vigilar las **1 000 escrituras diarias** de KV del plan gratis.
- KV es eventualmente consistente: un cambio del panel puede tardar hasta ~60 s en verse. Plan gratis de KV: 100 mil lecturas y 1.000 escrituras por día.
- El login del panel («Entrar con GitHub») no se configura en `wrangler.jsonc`: usa los secretos `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `SESION_SECRETO`. Access (opcional) se crea en Zero Trust y se verifica con `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD`.

Referencia original:

```jsonc
{
  "name": "ilusia",
  "main": ".open-next/worker.js",
  "compatibility_date": "<fecha del día en que se crea>",
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  "d1_databases": [
    { "binding": "DB", "database_name": "ilusia", "database_id": "<id>", "migrations_dir": "db/migraciones" }
  ],
  "r2_buckets": [
    { "binding": "R2_PUBLICO", "bucket_name": "ilusia-publico" },
    { "binding": "R2_PRIVADO", "bucket_name": "ilusia-privado" },
    { "binding": "NEXT_INC_CACHE_R2_BUCKET", "bucket_name": "ilusia-cache" }
  ],
  "ratelimits": [
    { "name": "LIMITE_CLAVE", "namespace_id": "1001", "simple": { "limit": 5, "period": 60 } },
    { "name": "LIMITE_FORMULARIOS", "namespace_id": "1002", "simple": { "limit": 10, "period": 60 } }
  ],
  "triggers": { "crons": ["0 * * * *", "0 8 * * *", "10 8 * * *", "20 8 * * *"] },
  "vars": { "ENTORNO": "produccion", "URL_SITIO": "https://ilusia.pe", "URL_MEDIOS": "https://medios.ilusia.pe" },
  "observability": { "enabled": true },
  "env": {
    "preview": {
      "name": "ilusia-preview",
      "vars": { "ENTORNO": "preview", "URL_SITIO": "https://ilusia-preview.<cuenta>.workers.dev" }
      // + sus propios d1_databases y r2_buckets
    }
  }
}
```

> Los crons están en **UTC**: `0 8 * * *` = 03:00 en Lima. Las claves exactas de configuración de OpenNext y del rate limiting deben revisarse en su documentación al momento de implementarlo.

## 10.2 Variables y secretos

| Nombre | Tipo | Ejemplo / nota |
|---|---|---|
| `ENTORNO` | variable | `local`, `preview`, `produccion` |
| `URL_SITIO` | variable | Para enlaces absolutos (WhatsApp, Open Graph) |
| `URL_MEDIOS` | variable | Dominio del bucket público |
| `ADMIN_EMAILS` | secreto | Lista separada por comas |
| `ADMIN_ROLES` | secreto | `correo:dueno,correo2:ventas` |
| `GITHUB_CLIENT_ID` | secreto | Id de la OAuth App de GitHub («Entrar con GitHub») |
| `GITHUB_CLIENT_SECRET` | secreto | Secreto de esa OAuth App |
| `SESION_SECRETO` | secreto | Texto aleatorio de 32+ letras para firmar la cookie de sesión |
| `ACCESS_TEAM_DOMAIN` | secreto | (Opcional, con tarjeta) `https://<equipo>.cloudflareaccess.com` |
| `ACCESS_AUD` | secreto | El "Audience tag" de la aplicación de Access |
| `TURNSTILE_SITE_KEY` | variable | Pública |
| `TURNSTILE_SECRET_KEY` | secreto | |
| `HASH_PIMIENTA` | secreto | Valor aleatorio largo que se suma al cifrado de tokens y respuestas |
| `MERCADOPAGO_*` / `CULQI_*` | secreto | Fase 6 |

- **En local**: un archivo `.dev.vars` (ignorado por git) con los mismos nombres. Se documenta en `.dev.vars.example`; `npm run entorno:local` lo crea si no existe.
  - `ENTORNO=local` en `.dev.vars` habilita el **modo de desarrollo del panel** (solo desde `localhost`, sin Access, con el primer correo de `ADMIN_EMAILS`). En preview y producción `ENTORNO` lo fija `wrangler.jsonc`, y `.dev.vars` nunca se sube a Cloudflare.
  - Wrangler tipa los secretos a partir de `.dev.vars`: por eso `npm run cf:tipos` primero crea ese archivo. Si agregas un secreto nuevo, ponlo también en `.dev.vars.example` y corre `npm run cf:tipos`.
- **En Cloudflare**: `npx wrangler secret put NOMBRE` (y `--env preview` para preview).
- **El número de WhatsApp y los datos de pago NO son variables**: se gestionan en el panel (tabla `ajustes`).

## 10.3 Primera configuración (una sola vez)

1. Crear la cuenta de Cloudflare (y agregar el dominio cuando se compre).
2. `npm install` en el repositorio y `npx wrangler login`.
3. Crear recursos:
   ```bash
   npx wrangler d1 create ilusia
   npx wrangler d1 create ilusia-preview
   npx wrangler r2 bucket create ilusia-publico
   npx wrangler r2 bucket create ilusia-privado
   npx wrangler r2 bucket create ilusia-cache
   ```
   Copiar los `database_id` a `wrangler.jsonc`.
4. **Access**: Zero Trust → Access → Applications → *Self-hosted*, dominio `ilusia.pe/admin*` (y el de preview). Política: *Allow* para los correos de administradores. Copiar el *Audience tag* a `ACCESS_AUD`.
5. **Turnstile**: crear el widget para `ilusia.pe` y el dominio de preview.
6. **Web Analytics**: activar para el dominio.
7. **R2 público**: conectar el subdominio `medios.ilusia.pe` al bucket `ilusia-publico`.
8. Cargar secretos con `wrangler secret put`.
9. Aplicar migraciones y semilla: `npm run db:migrar:remoto` y `npm run db:semilla:remoto`.
10. Primer deploy: `npm run deploy`.

> Guía detallada y en lenguaje sencillo: [guia-cloudflare.md](guia-cloudflare.md). Sin tarjeta se crean solo 2 D1 y 2 KV; los buckets de R2 se crean al activarlo.

## 10.4 Scripts del proyecto

| Script | Qué hace |
|---|---|
| `npm run dev` | Next.js en modo desarrollo, con bindings locales (D1 y R2 simulados) |
| `npm run preview` | Construye con OpenNext y corre el Worker real en local (`wrangler dev`) |
| `npm run build` | Build de Next.js |
| `npm run deploy` | Build con OpenNext + `wrangler deploy` |
| `npm run deploy:preview` | Igual, al entorno preview |
| `npm run revisar` | Biome (formato y lint) + `tsc --noEmit` |
| `npm run revisar:arreglar` | Biome arregla formato y orden de imports |
| `npm run test` | Vitest |
| `npm run test:e2e` | Playwright contra `npm run preview` |
| `npm run db:generar` | `drizzle-kit generate`: crea la migración SQL desde el esquema |
| `npm run db:migrar:local` / `:preview` / `:remoto` | `wrangler d1 migrations apply` |
| `npm run db:reiniciar:local` | **Borra** la base y la caché local de desarrollo y las vuelve a crear con migraciones y semilla (solo datos de prueba; lo usan las pruebas E2E) |
| `npm run entorno:local` | Crea `.dev.vars` desde `.dev.vars.example` si todavía no existe |
| `npm run db:semilla:local` / `:preview` / `:remoto` | Carga los datos iniciales de la tienda (repetible, no pisa ediciones) |
| `npm run cf:tipos` | `wrangler types`: genera los tipos de los bindings |

## 10.5 Flujo de trabajo y CI/CD

```
 rama de trabajo ──► Pull Request ──► GitHub Actions: revisar + test + build ──► deploy a PREVIEW
                                                     │
                                         merge a main ▼
                              migraciones a producción ──► deploy a PRODUCCIÓN ──► prueba de humo
```

- `main` siempre está lista para producción. Se trabaja en ramas (`feat/catalogo-d1`, `fix/visor-iphone`).
- **Cada PR**: Biome, TypeScript, Vitest y build. Si pasa, deploy a **preview** y Playwright contra preview.
- **Merge a `main`**: migraciones D1 a producción → deploy → prueba de humo (carga `/`, una ficha y `/admin` responde con redirección a Access).
- Secretos de GitHub: `CLOUDFLARE_API_TOKEN` (permisos mínimos: Workers, D1, R2) y `CLOUDFLARE_ACCOUNT_ID`.
- Variables de GitHub: `CLOUDFLARE_LISTO` (`true` enciende los deploys automáticos), `URL_PREVIEW` y `URL_PRODUCCION`.
- Workflows: `.github/workflows/ci.yml` (cada PR) y `.github/workflows/produccion.yml` (push a `main`). Hay un solo entorno preview: dos PR abiertos a la vez se pisan.
- **Volver atrás**: `npx wrangler rollback` restaura la versión anterior del Worker. Para la base de datos, D1 Time Travel.

## 10.6 Dominio

- Comprar `ilusia.pe` (o `.com`) y apuntar los DNS a Cloudflare.
- `ilusia.pe` → Worker `ilusia` (ruta personalizada).
- `medios.ilusia.pe` → bucket `ilusia-publico`.
- `www.ilusia.pe` → redirección a `ilusia.pe`.
- HTTPS automático. Activar HSTS cuando todo esté estable.

## 10.7 Costos y límites

Valores aproximados al momento de escribir esto; **revisar la página de precios de Cloudflare antes de lanzar**.

| Servicio | Gratis | Comentario |
|---|---|---|
| Workers Free | ~100 mil solicitudes/día, poco CPU por solicitud, tamaño de Worker limitado (~3 MB comprimido) | Suficiente para desarrollar y para preview |
| **Workers Paid** | **~US$ 5 al mes**: mucho más CPU por solicitud, Worker de hasta ~10 MB, ~10 millones de solicitudes | **Recomendado para producción**: una app Next.js completa suele superar el tamaño o el CPU del plan gratuito |
| D1 | ~5 GB y millones de lecturas al día | Sobra para Ilusia por mucho tiempo |
| R2 | ~10 GB y **descargas gratis** | Las fotos van comprimidas; alcanza para miles de regalos |
| Access | Gratis hasta 50 usuarios | |
| Turnstile, Web Analytics, DNS, SSL | Gratis | |
| Dominio `.pe` / `.com` | Pago anual | |

**Presupuesto realista para producción:** Workers Paid (~US$ 5/mes) + dominio (pago anual). Todo lo demás, gratis.

## 10.8 Monitoreo

- **Workers Observability** (logs y errores) activado.
- Errores del servidor con contexto (ruta, acción, id de entidad), **nunca** con datos personales ni tokens.
- Alerta por correo (Cloudflare Notifications) si sube la tasa de errores del Worker.
- Revisión semanal: errores, pedidos sin confirmar y espacio en D1 y R2.

## 10.9 Copias de seguridad

| Qué | Cómo | Frecuencia |
|---|---|---|
| D1 | Time Travel (restaurar a un minuto exacto) | Automático |
| D1 | `wrangler d1 export` → archivo `.sql` en R2 privado (`respaldos/AAAA-MM-DD.sql`) | Semanal (GitHub Actions) |
| R2 | Los originales de las plantillas están en el repo; las fotos de clientes son reemplazables por el cliente | — |
| Código | GitHub | Cada push |

Probar una restauración **antes del lanzamiento** y una vez por trimestre.
