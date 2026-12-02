# Guía: poner Ilusia en internet (GitHub + Cloudflare)

Esta guía es para **una sola vez**. Está escrita para no programadores: cada paso dice **dónde** hacer clic o **qué comando** pegar. Los comandos se pegan en la terminal (PowerShell) estando dentro de la carpeta del proyecto (`D:\GALALE\ilusia`).

> Las pantallas de GitHub y Cloudflare cambian de vez en cuando. Si un botón tiene otro nombre, busca el más parecido. Si te trabas, pregúntame con una captura.

**Orden:** A) GitHub → B) Cuenta de Cloudflare → C) Crear la base de datos y los archivos → D) Primer deploy → E) Conectar GitHub con Cloudflare → F) Turnstile y Web Analytics.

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
4. **R2** (archivos): menú *R2 Object Storage* → *Purchase R2 Plan / Activar*. El plan gratis no cobra dentro de sus límites, pero Cloudflare **puede pedir una tarjeta** para activarlo. Si no quieres poner tarjeta todavía, avísame y dejamos R2 para después (la caché de OpenNext lo necesita, así que lo veríamos juntos).
5. Anota tu **Account ID**: en el panel, menú *Workers & Pages* → a la derecha aparece "Account ID" (o en la URL del panel). Lo usarás en el paso E.

---

## C. Crear la base de datos y los buckets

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
3. Crea los buckets de archivos (4):
   ```powershell
   npx wrangler r2 bucket create ilusia-publico
   npx wrangler r2 bucket create ilusia-privado
   npx wrangler r2 bucket create ilusia-cache
   npx wrangler r2 bucket create ilusia-cache-preview
   ```
4. Abre `wrangler.jsonc` y reemplaza los dos `00000000-0000-0000-0000-000000000000`:
   - El de arriba (producción, `database_name: "ilusia"`) → el id de `ilusia`.
   - El de dentro de `env.preview` (`database_name: "ilusia-preview"`) → el id de `ilusia-preview`.

   > El `database_id` **no es un secreto**: puede ir en el repositorio.
5. Regenera los tipos y comprueba que todo sigue bien:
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

> Si el deploy falla con un error de **tamaño** del Worker ("exceeds size limit"), avísame: significaría que necesitamos el plan **Workers Paid** (~US$ 5 al mes). Hoy mide ~1 MB comprimido, el límite gratis es ~3 MB.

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

## Pendiente para más adelante (no hacer ahora)

| Cuándo | Qué |
|---|---|
| Fase 2 | **Cloudflare Access** para proteger `/admin` (Zero Trust → Access → Applications). Te guío entonces. |
| Fase 3 | Secretos: `HASH_PIMIENTA`, `ADMIN_EMAILS`, `ADMIN_ROLES`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `TURNSTILE_SECRET_KEY`. |
| Fase 5 | Comprar dominio, conectarlo a Cloudflare, `medios.ilusia.pe`, HSTS, Web Analytics. |

## Si algo sale mal

- **Volver a la versión anterior del sitio:** `npx wrangler rollback` (producción) o `npx wrangler rollback --env preview`.
- **El CI falla en GitHub:** abre la pestaña *Actions*, entra al run en rojo y copia el mensaje del paso que falló; pásamelo.
- **Se filtró un token por error:** en Cloudflare → *API Tokens* → *Roll* o *Delete* ese token, y crea otro.
