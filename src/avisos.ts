import { waitUntil } from "cloudflare:workers";
import { Hono } from "hono";
import { z } from "zod";
import { ErrorPanel } from "./errores";
import { azar, leerJson, validar } from "./util";

/** Lo que se avisa a quien vende. No lleva nombre ni teléfono del cliente: pasa por servicios ajenos. */
type Aviso = { titulo: string; texto: string; ruta: string };
type Destino = { destino: string; tipo: "navegador" | "telegram"; datos: string };

export const soles = (centavos: number) => `S/ ${(centavos / 100).toFixed(2)}`;

/** Avisa a todos los destinos sin hacer esperar al cliente. Si falla, el pedido igual está en el panel. */
export const avisarVenta = (env: Env, aviso: Aviso) => waitUntil(repartir(env, aviso).catch(console.error));

async function repartir(env: Env, aviso: Aviso) {
  const { results } = await env.DB.prepare("SELECT destino, tipo, datos FROM avisos").all<Destino>();
  const llegaron = await Promise.all(results.map((d) => entregar(env, d, aviso)));
  return { enviados: llegaron.filter(Boolean).length, fallidos: llegaron.filter((x) => !x).length };
}

async function entregar(env: Env, d: Destino, aviso: Aviso) {
  try {
    const estado = d.tipo === "telegram" ? await alTelegram(env, d, aviso) : await alNavegador(env, d, aviso);
    if (estado >= 200 && estado < 300) return true;
    // Quitó el permiso, o bloqueó el bot: ya no hay a quién avisar.
    if (d.tipo === "telegram" ? estado === 403 : [404, 410].includes(estado)) {
      await env.DB.prepare("DELETE FROM avisos WHERE destino = ?").bind(d.destino).run();
    }
    console.error(`Un aviso por ${d.tipo} no llegó: ${estado}`);
  } catch (e) {
    console.error(`Un aviso por ${d.tipo} no llegó:`, e);
  }
  return false;
}

/* ---------- Notificaciones del navegador (Web Push: RFC 8030, 8291 y 8292) ---------- */

const texto = (t: string) => new TextEncoder().encode(t);
const a64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const de64 = (t: string) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const unir = (...partes: Uint8Array[]) => new Uint8Array(partes.flatMap((p) => [...p]));

/** La llave que identifica a la tienda ante los servicios de avisos. Se crea sola la primera vez. */
async function llaveDeLaTienda(env: Env) {
  const leer = () => env.DB.prepare("SELECT valor FROM ajustes WHERE clave = 'llave_avisos'").first<string>("valor");
  let valor = await leer();
  if (!valor) {
    const par = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const nueva = JSON.stringify(await crypto.subtle.exportKey("jwk", par.privateKey));
    await env.DB.prepare("INSERT OR IGNORE INTO ajustes (clave, valor) VALUES ('llave_avisos', ?)").bind(nueva).run();
    valor = await leer(); // si otra petición la creó a la vez, gana la primera
  }
  const { kty, crv, x, y, d } = JSON.parse(valor!) as { kty: string; crv: string; x: string; y: string; d: string };
  return { privada: { kty, crv, x, y, d }, publica: a64(unir(new Uint8Array([4]), de64(x), de64(y))) };
}

async function derivar(sal: Uint8Array, origen: Uint8Array, info: Uint8Array, largo: number) {
  const llave = await crypto.subtle.importKey("raw", origen, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, llave, largo * 8));
}

/** Cifra el aviso para que solo ese navegador pueda leerlo. */
async function cifrar(mensaje: string, p256dh: string, auth: string) {
  const curva = { name: "ECDH", namedCurve: "P-256" };
  const suya = de64(p256dh);
  const par = (await crypto.subtle.generateKey(curva, true, ["deriveBits"])) as CryptoKeyPair;
  const nuestra = new Uint8Array((await crypto.subtle.exportKey("raw", par.publicKey)) as ArrayBuffer);
  const publica = await crypto.subtle.importKey("raw", suya, curva, false, []);
  // Los tipos de Cloudflare lo llaman `$public`; al ejecutarse es `public`, como en el estándar.
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: publica } as unknown as SubtleCryptoDeriveKeyAlgorithm, par.privateKey, 256));
  const base = await derivar(de64(auth), compartido, unir(texto("WebPush: info\0"), suya, nuestra), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const llave = await crypto.subtle.importKey("raw", await derivar(sal, base, texto("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await derivar(sal, base, texto("Content-Encoding: nonce\0"), 12);
  const cifrado = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, llave, unir(texto(mensaje), new Uint8Array([2])));
  return unir(sal, new Uint8Array([0, 0, 16, 0, nuestra.length]), nuestra, new Uint8Array(cifrado));
}

async function alNavegador(env: Env, d: Destino, aviso: Aviso) {
  const { p256dh, auth, origen } = JSON.parse(d.datos) as { p256dh: string; auth: string; origen: string };
  const { privada, publica } = await llaveDeLaTienda(env);
  const parte = (o: object) => a64(texto(JSON.stringify(o)));
  const pase = `${parte({ typ: "JWT", alg: "ES256" })}.${parte({ aud: new URL(d.destino).origin, exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60, sub: origen })}`;
  const llave = await crypto.subtle.importKey("jwk", privada, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const firma = a64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, texto(pase)));
  const r = await fetch(d.destino, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${pase}.${firma}, k=${publica}`,
      "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
      TTL: String(24 * 60 * 60), Urgency: "high", // si el equipo está apagado, lo guardan un día
    },
    body: await cifrar(JSON.stringify(aviso), p256dh, auth),
    signal: AbortSignal.timeout(10_000),
  });
  return r.status;
}

/* ---------- Telegram ---------- */

type Actualizacion = { message?: { text?: string; chat: { id: number; type: string } } };

async function telegram<T>(env: Env, metodo: string, cuerpo: object = {}) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/${metodo}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(10_000),
  });
  return { estado: r.status, resultado: ((await r.json().catch(() => null)) as { result?: T } | null)?.result };
}

async function alTelegram(env: Env, d: Destino, aviso: Aviso) {
  if (!env.TELEGRAM_TOKEN) return 0;
  const { origen } = JSON.parse(d.datos) as { origen: string };
  return (await telegram(env, "sendMessage", {
    chat_id: d.destino, text: `${aviso.titulo}\n${aviso.texto}\n${origen}${aviso.ruta}`, link_preview_options: { is_disabled: true },
  })).estado;
}

/* ---------- Panel ---------- */

export const avisos = new Hono<{ Bindings: Env }>();

const guardar = (env: Env, destino: string, tipo: Destino["tipo"], datos: object) =>
  env.DB.prepare(`INSERT INTO avisos (destino, tipo, datos, creado_en) VALUES (?1, ?2, ?3, ?4)
    ON CONFLICT (destino) DO UPDATE SET datos = ?3`).bind(destino, tipo, JSON.stringify(datos), new Date().toISOString()).run();

avisos.get("/", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT tipo, count(*) AS n FROM avisos GROUP BY tipo").all<{ tipo: string; n: number }>();
  const cuantos = (tipo: string) => results.find((r) => r.tipo === tipo)?.n ?? 0;
  return c.json({
    llave: (await llaveDeLaTienda(c.env)).publica, navegadores: cuantos("navegador"),
    telegram: !c.env.TELEGRAM_TOKEN ? "sin_bot" : cuantos("telegram") ? "conectado" : "sin_conectar",
  });
});

const esquemaNavegador = z.object({
  endpoint: z.url({ protocol: /^https$/, error: "La dirección de avisos no es válida." }).max(1000),
  keys: z.object({ p256dh: z.string().regex(/^[\w-]{87}$/, "La llave del navegador no es válida."), auth: z.string().regex(/^[\w-]{22}$/, "La llave del navegador no es válida.") }),
});
avisos.post("/navegador", async (c) => {
  const { endpoint, keys } = validar(esquemaNavegador, await leerJson(c.req));
  const datos = { ...keys, origen: new URL(c.req.url).origin };
  const ya = await c.env.DB.prepare("SELECT 1 FROM avisos WHERE destino = ?").bind(endpoint).first();
  await guardar(c.env, endpoint, "navegador", datos);
  if (ya) return c.json({ ok: true });
  const llego = await entregar(c.env, { destino: endpoint, tipo: "navegador", datos: JSON.stringify(datos) },
    { titulo: "Avisos activados", texto: "Aquí verás cada pedido nuevo y cada pago con tarjeta.", ruta: "/admin/pedidos" });
  if (!llego) {
    await c.env.DB.prepare("DELETE FROM avisos WHERE destino = ?").bind(endpoint).run();
    throw new ErrorPanel(502, "aviso", "No pudimos enviarte el primer aviso. Vuelve a intentarlo en un momento.");
  }
  return c.json({ ok: true });
});
avisos.post("/navegador/quitar", async (c) => {
  const { endpoint } = validar(z.object({ endpoint: z.string() }), await leerJson(c.req));
  await c.env.DB.prepare("DELETE FROM avisos WHERE destino = ? AND tipo = 'navegador'").bind(endpoint).run();
  return c.json({ ok: true });
});

const conBot = (env: Env) => {
  if (!env.TELEGRAM_TOKEN) throw new ErrorPanel(409, "sin_bot", "Primero crea tu bot y guarda su clave.");
};
/** Da el link que abre el bot. Su código demuestra que el chat es de quien está en el panel: al bot le puede escribir cualquiera. */
avisos.post("/telegram/enlace", async (c) => {
  conBot(c.env);
  const { resultado } = await telegram<{ username: string }>(c.env, "getMe");
  if (!resultado) throw new ErrorPanel(409, "bot", "Telegram no reconoce la clave del bot. Cópiala otra vez de BotFather y vuelve a guardarla.");
  const codigo = azar(24);
  await c.env.DB.prepare("INSERT INTO ajustes (clave, valor) VALUES ('codigo_telegram', ?1) ON CONFLICT (clave) DO UPDATE SET valor = ?1").bind(codigo).run();
  return c.json({ url: `https://t.me/${resultado.username}?start=${codigo}` });
});
avisos.post("/telegram/conectar", async (c) => {
  conBot(c.env);
  const codigo = await c.env.DB.prepare("SELECT valor FROM ajustes WHERE clave = 'codigo_telegram'").first<string>("valor");
  const { resultado = [] } = await telegram<Actualizacion[]>(c.env, "getUpdates", { offset: -100, allowed_updates: ["message"] });
  const chat = codigo && resultado.find((a) => a.message?.chat.type === "private" && a.message.text === `/start ${codigo}`)?.message?.chat.id;
  if (!chat) throw new ErrorPanel(409, "sin_mensaje", "Todavía no vemos tu mensaje. En Telegram toca Iniciar y vuelve a intentarlo.");
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM avisos WHERE tipo = 'telegram'"),
    c.env.DB.prepare("DELETE FROM ajustes WHERE clave = 'codigo_telegram'"),
  ]);
  const datos = { origen: new URL(c.req.url).origin };
  await guardar(c.env, String(chat), "telegram", datos);
  await entregar(c.env, { destino: String(chat), tipo: "telegram", datos: JSON.stringify(datos) },
    { titulo: "Listo, Telegram está conectado.", texto: "Aquí verás cada pedido nuevo y cada pago con tarjeta.", ruta: "/admin/pedidos" });
  return c.json({ ok: true });
});
avisos.post("/telegram/quitar", async (c) => {
  await c.env.DB.prepare("DELETE FROM avisos WHERE tipo = 'telegram'").run();
  return c.json({ ok: true });
});

avisos.post("/prueba", async (c) =>
  c.json(await repartir(c.env, { titulo: "Aviso de prueba", texto: "Así te avisaremos de cada venta.", ruta: "/admin/pedidos" })));
