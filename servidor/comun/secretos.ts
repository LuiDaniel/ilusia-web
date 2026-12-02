import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { ErrorNegocio } from "./errores";

/**
 * Secretos del negocio. Fuera de local **fallan cerrado**: sin el secreto configurado, la función
 * que lo necesita se niega a trabajar en vez de usar un valor inseguro.
 * Se cargan con `npx wrangler secret put NOMBRE [--env preview]` (docs/guia-cloudflare.md).
 */

/** Solo para desarrollo local: nunca protege nada real. */
const PIMIENTA_LOCAL = "pimienta-solo-para-desarrollo-local-no-usar-en-produccion";

/** Claves de prueba oficiales de Turnstile: siempre aprueban. Solo en local. */
const TURNSTILE_PRUEBA = {
  sitio: "1x00000000000000000000AA",
  secreta: "1x0000000000000000000000000000000AA",
};

export type ClavesTurnstile = { sitio: string; secreta: string };

async function entorno() {
  const { env } = await getCloudflareContext({ async: true });
  return env;
}

export async function esEntornoLocal(): Promise<boolean> {
  return (await entorno()).ENTORNO === "local";
}

/** Pimienta para el hash de los tokens de pedido y de edición (`HASH_PIMIENTA`, 32+ letras). */
export async function obtenerPimienta(): Promise<string> {
  const env = await entorno();
  const pimienta = env.HASH_PIMIENTA ?? "";
  if (pimienta.length >= 32) return pimienta;
  if (env.ENTORNO === "local") return PIMIENTA_LOCAL;
  console.error("Falta HASH_PIMIENTA (32 letras o más): los pedidos están deshabilitados.");
  throw new ErrorNegocio(
    "sin_configurar",
    "Los pedidos en línea todavía no están habilitados. Escríbenos por WhatsApp.",
  );
}

/**
 * Claves de Turnstile, o null si no están configuradas (entonces la tienda ofrece pedir por
 * WhatsApp en lugar del formulario). En local, sin claves, usa las de prueba.
 */
export async function obtenerTurnstile(): Promise<ClavesTurnstile | null> {
  const env = await entorno();
  const sitio = env.TURNSTILE_SITE_KEY ?? "";
  const secreta = env.TURNSTILE_SECRET_KEY ?? "";
  if (sitio && secreta) return { sitio, secreta };
  if (env.ENTORNO === "local") return TURNSTILE_PRUEBA;
  return null;
}

/** ¿Se puede pedir en línea? Hace falta Turnstile y la pimienta (o estar en local). */
export async function pedidosEnLineaHabilitados(): Promise<boolean> {
  const env = await entorno();
  if (env.ENTORNO === "local") return true;
  return (
    (env.HASH_PIMIENTA ?? "").length >= 32 &&
    Boolean(env.TURNSTILE_SITE_KEY) &&
    Boolean(env.TURNSTILE_SECRET_KEY)
  );
}
