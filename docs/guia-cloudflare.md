# Guía: poner Ilusia en internet (GitHub + Cloudflare)

Esta guía es para **una sola vez**. Está escrita para no programadores: cada paso dice **dónde** hacer clic o **qué comando** pegar. Los comandos se pegan en la terminal (PowerShell) estando dentro de la carpeta del proyecto (`D:\GALALE\ilusia`).

> Las pantallas de GitHub y Cloudflare cambian de vez en cuando. Si un botón tiene otro nombre, busca el más parecido. Si te trabas, pregúntame con una captura.

**Orden:** A) GitHub → B) Cuenta de Cloudflare → C) Crear la base de datos y la caché → D) Primer deploy → E) Conectar GitHub con Cloudflare → F) Turnstile y Web Analytics.

> **Modo sin tarjeta.** Por ahora usamos solo lo que Cloudflare ofrece gratis sin pedir tarjeta: Workers, D1 y KV. **No actives R2 ni Zero Trust (Access)** todavía: están preparados en la configuración pero apagados. Cuando tengas tarjeta, mira la sección "Activar R2 y Access" al final.

---

## A. GitHub (repositorio privado)

El repositorio `LuiDaniel/ilusia-web` ya está conectado como `origin` en tu carpeta local, pero **todavía no se ha subido nada**.

1. Entra a <https://github.com/LuiDaniel/ilusia-web>. Debe existir y ser **privado** (Settings → General → abajo, "Danger Zone" muestra si es privado; si no, "Change visibility").
2. Sube el código (lo haces tú, yo no hago push sin tu permiso):
   ```powershell
   git push -u origin main
   ```
   La primera vez GitHub abre una ventana para iniciar sesión.
3. Cuando ya esté subido, **protege `main`**: GitHub → *Settings* → *Branches* → *Add branch ruleset* (o *Add classic branch protection rule*):
   - Nombre: `proteger-main`, rama objetivo: `main`.
   - Marca **Require a pull request before merging**.
   - Marca **Require status checks to pass** y agrega `calidad` (aparece en la lista después de que el CI corra una vez; ver paso E.4).
   - Marca **Block force pushes**.

   > Mientras trabajes solo, puedes dejar `0` aprobaciones requeridas. Lo importante es que nada entre a `main` sin el CI en verde.

---

## B. Cuenta de Cloudflare

1. Crea la cuenta en <https://dash.cloudflare.com/sign-up> con tu correo. Confirma el correo.
2. No necesitas dominio todavía. Ilusia se publicará primero en una dirección `*.workers.dev` gratuita.
3. Entra a **Workers & Pages**. Cloudflare te pedirá elegir un **subdominio de workers.dev** (por ejemplo `ilusia`). Será parte de tus URLs: `https://ilusia.TU-SUBDOMINIO.workers.dev`. Anótalo.
4. **No actives R2 ni Zero Trust todavía** (pueden pedir tarjeta). Si al crear la cuenta Cloudflare te pide una tarjeta para algo de lo que usamos (Workers, D1, KV), detente y avísame.
5. Anota tu **Account ID**: en el panel, menú *Workers & Pages* → a la derecha aparece "Account ID" (o en la URL del panel). Lo usarás en el paso E.

---

## C. Crear la base de datos y la caché

1. Inicia sesión en Wrangler (la herramienta de Cloudflare del proyecto):
   ```powershell
   npx wrangler login
   ```
   Se abre el navegador: pulsa **Allow**. Comprueba con `npx wrangler whoami`.
2. Crea las dos bases de datos:
   ```powershell
   npx wrangler d1 create ilusia
   npx wrangler d1 create ilusia-preview
   ```
   Cada comando imprime un bloque con un **`database_id`** (una cadena larga con guiones). **Cópialo.**
3. Crea los dos espacios de caché (KV):
   ```powershell
   npx wrangler kv namespace create ILUSIA_CACHE
   npx wrangler kv namespace create ILUSIA_CACHE_PREVIEW
   ```
   Cada comando imprime un **`id`** (32 letras y números). **Cópialo.** (Si te pregunta si quiere agregarlo a `wrangler.jsonc` automáticamente, responde que **no**: lo haremos a mano.)
4. Abre `wrangler.jsonc` y reemplaza los marcadores (todos son públicos, **no son secretos**, pueden ir en el repositorio):
   - Los **dos** `00000000-0000-0000-0000-000000000000` de arriba (los de `database_name: "ilusia"`, bindings `DB` y `NEXT_TAG_CACHE_D1`) → el id de `ilusia`.
   - Los **dos** de dentro de `env.preview` (`database_name: "ilusia-preview"`) → el id de `ilusia-preview`.
   - El `id` de `kv_namespaces` de arriba (`00000…`) → el id de `ILUSIA_CACHE`.
   - El `id` de `kv_namespaces` dentro de `env.preview` → el id de `ILUSIA_CACHE_PREVIEW`.
5. Crea las tablas y carga los datos de la tienda en las bases (migraciones y semilla; la semilla se puede repetir sin problema):
   ```powershell
   npm run db:migrar:preview
   npm run db:semilla:preview
   npm run db:migrar:remoto
   npm run db:semilla:remoto
   ```
   Si pregunta "continue?", responde `y`.
6. Regenera los tipos y comprueba que todo sigue bien:
   ```powershell
   npm run cf:tipos
   npm run revisar
   ```

---

## D. Primer deploy (a mano, para verificar)

1. Preview:
   ```powershell
   npm run deploy:preview
   ```
   Al final imprime una URL como `https://ilusia-preview.TU-SUBDOMINIO.workers.dev`. Ábrela en el celular y en la compu: debe verse la página **"Muy pronto"**.
2. Producción:
   ```powershell
   npm run deploy
   ```
   Imprime `https://ilusia.TU-SUBDOMINIO.workers.dev`. Ábrela.
3. Anota las dos URLs (las usarás en el paso E).

> **Límites del plan gratis** (según la documentación de Cloudflare a dic. 2026): 100 mil solicitudes al día y **10 ms de CPU por solicitud**. Ese último es el más delicado para Next.js: las páginas que vienen de la caché gastan poco, pero una página que se arma al momento puede pasarse y dar error 1102. Lo medimos en preview. Si pasa, la solución es el plan **Workers Paid** (~US$ 5 al mes), que también necesita tarjeta.

---

## E. Conectar GitHub con Cloudflare (deploy automático)

GitHub necesita permiso para publicar por ti. Usa un **token** con permisos mínimos.

1. En Cloudflare: icono de perfil (arriba a la derecha) → *My Profile* → *API Tokens* → **Create Token**.
2. Elige la plantilla **Edit Cloudflare Workers** → *Use template*.
3. Revisa que incluya (agrégalos si faltan, con *Add more*): **Account → D1 → Edit** y **Account → Workers R2 Storage → Edit**. En *Account Resources* elige **tu cuenta**. Mantén los permisos de zona solo si la plantilla los exige.
4. *Continue to summary* → *Create Token*. **Copia el token ahora** (no se vuelve a mostrar). Trátalo como una contraseña: no lo pegues en chats, correos ni archivos del proyecto.
5. En GitHub: repositorio → *Settings* → *Secrets and variables* → *Actions*.
   - Pestaña **Secrets** → *New repository secret*:
     - `CLOUDFLARE_API_TOKEN` = el token del paso 4.
     - `CLOUDFLARE_ACCOUNT_ID` = tu Account ID (paso B.5).
   - Pestaña **Variables** → *New repository variable*:
     - `URL_PREVIEW` = la URL de preview (sin `/` al final).
     - `URL_PRODUCCION` = la URL de producción (sin `/` al final).
     - `CLOUDFLARE_LISTO` = `true` ← **esta es la que enciende los deploys automáticos**. Créala al final.
6. Prueba el flujo completo conmigo: haremos un cambio pequeño en una rama, abrirás un Pull Request, verás el CI en verde y el preview publicado, y al unirlo a `main` se publicará producción.
7. Con el CI ya corrido una vez, vuelve al paso A.3 y agrega `calidad` como check obligatorio de `main`.

**Cumples el criterio de salida de la Fase 0** cuando un cambio que entra a `main` se publica solo y el CI queda en verde.

---

## E2. Login del panel con GitHub (sin tarjeta)

Esto reemplaza a Cloudflare Access (decisión 20). Solo entra quien inicie sesión con GitHub **y** tenga un correo verificado que esté en `ADMIN_EMAILS`. Hazlo una vez por entorno (preview y producción).

1. **Crear la OAuth App** en GitHub: foto de perfil → *Settings* → *Developer settings* → *OAuth Apps* → **New OAuth App**.
   - *Application name*: `Ilusia panel (preview)` (y otra `Ilusia panel` para producción).
   - *Homepage URL*: la URL del entorno, por ejemplo `https://ilusia-preview.lui-daniel-dev.workers.dev`.
   - *Authorization callback URL*: esa misma URL + `/admin/github/retorno`, por ejemplo `https://ilusia-preview.lui-daniel-dev.workers.dev/admin/github/retorno`. Tiene que ser exacta.
   - Pulsa *Register application*, luego **Generate a new client secret** y copia el *Client ID* y el *Client secret* (el secreto solo se muestra una vez).
2. **Crear el secreto de sesión** (texto aleatorio largo). En PowerShell:
   ```powershell
   -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | ForEach-Object {[char]$_})
   ```
   Copia el resultado. **Cada entorno debe tener el suyo.**
3. **Cargar los secretos** (cada comando te pide pegar el valor; no lo escribas en archivos del proyecto). Para preview:
   ```powershell
   npx wrangler secret put GITHUB_CLIENT_ID --env preview
   npx wrangler secret put GITHUB_CLIENT_SECRET --env preview
   npx wrangler secret put SESION_SECRETO --env preview
   npx wrangler secret put ADMIN_EMAILS --env preview
   ```
   `ADMIN_EMAILS` es tu correo **de GitHub** (uno verificado en tu cuenta). Para producción, los mismos comandos sin `--env preview` y con los valores de la otra OAuth App.
4. **Publicar de nuevo** (`npm run deploy:preview`) y abrir `/admin` en la URL de preview: debe aparecer **Entrar con GitHub**. Al pulsarlo, GitHub te pide autorizar y vuelves al panel.
5. Si ves «Tu correo no tiene acceso», el correo verificado de tu GitHub no coincide con `ADMIN_EMAILS`. Si ves «El panel todavía no está habilitado», falta algún secreto (o `SESION_SECRETO` tiene menos de 32 letras).

---

## F. Turnstile y Web Analytics (anti-spam y visitas)

Se necesitan desde la Fase 3 (pedidos) pero conviene crearlos ya.

**Turnstile**
1. Cloudflare → *Turnstile* → **Add widget**.
2. Nombre: `ilusia`. Dominios: agrega los de `workers.dev` que usas (preview y producción) y `localhost`; cuando compres el dominio, agrega `ilusia.pe`.
3. Modo: *Managed*. Crea el widget.
4. Copia la **Site Key** (pública) y la **Secret Key**.
5. La Secret Key va como secreto del Worker (en la Fase 3 te daré el momento exacto):
   ```powershell
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put TURNSTILE_SECRET_KEY --env preview
   ```
   Cada comando te pide pegar el valor. **No** lo escribas en archivos del proyecto.

**Web Analytics**
1. Cloudflare → *Analytics & Logs* → *Web Analytics* → *Add a site*.
2. Con `workers.dev` no se puede activar la medición automática; la dejamos lista para cuando tengas dominio (`ilusia.pe`), en la Fase 5.

---

## Activar R2 y Access (cuando tengas tarjeta; antes de la Fase 2)

**R2 (archivos)**
1. Cloudflare → *R2 Object Storage* → activar el plan (el gratis no cobra dentro de sus límites).
2. Crear los buckets:
   ```powershell
   npx wrangler r2 bucket create ilusia-publico
   npx wrangler r2 bucket create ilusia-privado
   ```
3. En `wrangler.jsonc`, descomenta el bloque `r2_buckets` (arriba y en `env.preview`), luego `npm run cf:tipos` y `npm run revisar`.
4. Dime y reviso con ustedes la caché: hoy usa KV; podemos pasarla a R2 si conviene (decisión 11 de `arquitectura.md`).

**Access (opcional; ya no es necesario: el panel usa «Entrar con GitHub», sección E2)**
1. Cloudflare → *Zero Trust* → crear la organización (pide tarjeta aunque el plan sea gratis). Anota el nombre del equipo: tu dominio será `https://<equipo>.cloudflareaccess.com`.
2. *Access → Applications → Add an application → Self-hosted*. Dominio: el de preview (`ilusia-preview.<cuenta>.workers.dev`), ruta `admin*`. Repite para producción (y luego `ilusia.pe/admin*`). Política **Allow** solo para tus correos (login con código al correo).
3. Copia el **Audience tag** de cada aplicación (es distinto en preview y en producción).
4. Carga los secretos del panel, **uno por uno y para cada entorno** (cada comando te pide pegar el valor; no lo escribas en archivos del proyecto):
   ```powershell
   npx wrangler secret put ADMIN_EMAILS
   npx wrangler secret put ADMIN_ROLES
   npx wrangler secret put ACCESS_TEAM_DOMAIN
   npx wrangler secret put ACCESS_AUD
   npx wrangler secret put ADMIN_EMAILS --env preview
   npx wrangler secret put ADMIN_ROLES --env preview
   npx wrangler secret put ACCESS_TEAM_DOMAIN --env preview
   npx wrangler secret put ACCESS_AUD --env preview
   ```
   - `ADMIN_EMAILS`: tu correo (varios, separados por comas).
   - `ADMIN_ROLES`: déjalo vacío al inicio (todos son dueño). Con más personas: `tu@correo.com:dueno,ana@correo.com:editor`.
   - `ACCESS_TEAM_DOMAIN`: `https://<equipo>.cloudflareaccess.com`.
   - `ACCESS_AUD`: el Audience tag del paso 3 (el de ese entorno).
5. Prueba: abre `/admin` en preview. Debe pedirte el código por correo y luego mostrar el panel. Si ves «El panel todavía no está habilitado», falta algún secreto; si ves «Tu correo no tiene acceso», el correo no está en `ADMIN_EMAILS`.
6. Mientras Access no esté configurado, el panel está **cerrado** en preview y producción a propósito. En tu computadora (`npm run dev`) sí abre, sin clave, con el primer correo de `.dev.vars`.

---

## Pendiente para más adelante (no hacer ahora)

| Cuándo | Qué |
|---|---|
| Cuando tengas tarjeta | **Activar R2 y Access** (ver sección anterior). El panel de la Fase 2 ya está construido y probado en local; sin Access queda cerrado en preview y producción. Con R2 se agrega **Medios** (portadas e imágenes). |
| Fase 3 | Secretos: `HASH_PIMIENTA`, `ADMIN_EMAILS`, `ADMIN_ROLES`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `TURNSTILE_SECRET_KEY`. |
| Fase 5 | Comprar dominio, conectarlo a Cloudflare, `medios.ilusia.pe`, HSTS, Web Analytics. |

## Si algo sale mal

- **Volver a la versión anterior del sitio:** `npx wrangler rollback` (producción) o `npx wrangler rollback --env preview`.
- **El CI falla en GitHub:** abre la pestaña *Actions*, entra al run en rojo y copia el mensaje del paso que falló; pásamelo.
- **Se filtró un token por error:** en Cloudflare → *API Tokens* → *Roll* o *Delete* ese token, y crea otro.
