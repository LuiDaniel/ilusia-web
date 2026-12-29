import { Hono, type Context, type MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { ErrorPanel } from "./errores";

type App = { Bindings: Env };

const COOKIE = "__Host-ilusia";
const DURACION = 7 * 24 * 60 * 60; // segundos
const MAX_FALLOS = 5;
const BLOQUEO = 15 * 60 * 1000;

const bytes = (texto: string) => new TextEncoder().encode(texto);

function secretos(env: Env) {
  if ((env.CLAVE_PANEL ?? "").length < 16 || (env.SECRETO_SESION ?? "").length < 16) {
    console.error("CLAVE_PANEL y SECRETO_SESION deben existir y tener al menos 16 caracteres.");
    throw new ErrorPanel(500, "sin_configurar", "El panel no está configurado.");
  }
  // Al cambiar la contraseña se cierran todas las sesiones.
  return crypto.subtle.importKey(
    "raw", bytes(`${env.SECRETO_SESION}\n${env.CLAVE_PANEL}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"],
  );
}

async function mismaClave(a: string, b: string) {
  const [x, y] = await Promise.all([a, b].map((t) => crypto.subtle.digest("SHA-256", bytes(t))));
  return crypto.subtle.timingSafeEqual(x!, y!);
}

async function crearSesion(c: Context<App>) {
  const vence = String(Math.floor(Date.now() / 1000) + DURACION);
  const firma = await crypto.subtle.sign("HMAC", await secretos(c.env), bytes(vence));
  const texto = btoa(String.fromCharCode(...new Uint8Array(firma)));
  setCookie(c, COOKIE, `${vence}.${texto}`, { path: "/", httpOnly: true, secure: true, sameSite: "Strict", maxAge: DURACION });
}

export async function haySesion(c: Context<App>) {
  const [vence, firma] = (getCookie(c, COOKIE) ?? "").split(".");
  if (!vence || !firma || !/^\d+$/.test(vence) || Number(vence) * 1000 < Date.now()) return false;
  try {
    const datos = Uint8Array.from(atob(firma), (x) => x.charCodeAt(0));
    return await crypto.subtle.verify("HMAC", await secretos(c.env), datos, bytes(vence));
  } catch (e) {
    if (e instanceof ErrorPanel) throw e;
    return false;
  }
}

/** Rechaza cambios pedidos desde otra web. */
export const mismoOrigen: MiddlewareHandler<App> = async (c, next) => {
  const origen = c.req.header("Origin");
  if (!["GET", "HEAD"].includes(c.req.method) && origen !== undefined && origen !== new URL(c.req.url).origin) {
    throw new ErrorPanel(403, "origen", "La petición viene de otra página.");
  }
  await next();
};

export const conSesion: MiddlewareHandler<App> = async (c, next) => {
  if (!(await haySesion(c))) throw new ErrorPanel(401, "sin_sesion", "Entra al panel para continuar.");
  await next();
};

export const acceso = new Hono<App>();

acceso.post("/entrar", async (c) => {
  await secretos(c.env);
  const ip = c.req.header("CF-Connecting-IP") ?? "local";
  const ahora = Date.now();
  const bloqueado = () => new ErrorPanel(429, "bloqueado", "Demasiados intentos. Vuelve a probar en 15 minutos.");

  const previo = await c.env.DB.prepare("SELECT bloqueado_hasta FROM intentos_acceso WHERE ip = ?")
    .bind(ip).first<{ bloqueado_hasta: number }>();
  if (previo && previo.bloqueado_hasta > ahora) throw bloqueado();

  const cuerpo = await c.req.json<{ clave?: unknown }>().catch(() => null);
  const clave = cuerpo?.clave;
  if (typeof clave !== "string" || !clave) throw new ErrorPanel(400, "datos", "Escribe tu contraseña.");

  if (await mismaClave(clave, c.env.CLAVE_PANEL)) {
    await c.env.DB.prepare("DELETE FROM intentos_acceso WHERE ip = ?").bind(ip).run();
    await crearSesion(c);
    return c.json({ ok: true });
  }

  // Un bloqueo ya cumplido reinicia la cuenta.
  const fila = await c.env.DB.prepare(`
    INSERT INTO intentos_acceso (ip, fallos) VALUES (?1, 1)
    ON CONFLICT (ip) DO UPDATE SET
      fallos = CASE WHEN bloqueado_hasta > 0 AND bloqueado_hasta <= ?2 THEN 1 ELSE fallos + 1 END,
      bloqueado_hasta = CASE
        WHEN bloqueado_hasta > 0 AND bloqueado_hasta <= ?2 THEN 0
        WHEN fallos + 1 >= ?3 THEN ?4 ELSE 0 END
    RETURNING bloqueado_hasta`)
    .bind(ip, ahora, MAX_FALLOS, ahora + BLOQUEO).first<{ bloqueado_hasta: number }>();
  if (fila && fila.bloqueado_hasta > ahora) throw bloqueado();
  throw new ErrorPanel(401, "clave", "La contraseña no es correcta. Inténtalo de nuevo.");
});

acceso.post("/salir", (c) => {
  deleteCookie(c, COOKIE, { path: "/", secure: true });
  return c.json({ ok: true });
});

acceso.get("/sesion", async (c) => c.json({ activa: await haySesion(c) }));
