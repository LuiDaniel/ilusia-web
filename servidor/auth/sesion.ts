import { codificarBase64Url, decodificarBase64Url } from "./base64url";

/**
 * Sesión del panel con "Entrar con GitHub": una cookie firmada con HMAC-SHA256.
 * Dentro solo van el correo y el vencimiento; nada secreto. Si alguien cambia una letra,
 * la firma deja de coincidir y la sesión se descarta.
 */

export const NOMBRE_COOKIE_SESION = "ilusia_sesion";
export const NOMBRE_COOKIE_ESTADO = "ilusia_oauth";
/** La sesión dura 8 horas; después hay que volver a entrar con GitHub. */
export const DURACION_SESION_MS = 8 * 60 * 60 * 1000;
/** El paso por GitHub debe terminar en 10 minutos. */
export const DURACION_ESTADO_S = 10 * 60;
/** El secreto de las cookies debe ser largo; si no, el login queda apagado. */
export const LARGO_MINIMO_SECRETO = 32;

const ALGORITMO = { name: "HMAC", hash: "SHA-256" } as const;
const codificador = new TextEncoder();

async function claveHmac(secreto: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", codificador.encode(secreto), ALGORITMO, false, [
    "sign",
    "verify",
  ]);
}

export async function firmarSesion(
  datos: { correo: string; expiraMs: number },
  secreto: string,
): Promise<string> {
  const carga = codificarBase64Url(codificador.encode(JSON.stringify(datos)));
  const firma = await crypto.subtle.sign(
    ALGORITMO,
    await claveHmac(secreto),
    codificador.encode(carga),
  );
  return `${carga}.${codificarBase64Url(firma)}`;
}

/** Devuelve el correo de la sesión, o null si falta, está alterada o venció. */
export async function verificarSesion(
  token: string | undefined,
  secreto: string,
  ahoraMs: number,
): Promise<string | null> {
  if (!token || secreto.length < LARGO_MINIMO_SECRETO) return null;
  const partes = token.split(".");
  if (partes.length !== 2) return null;
  const [carga = "", firma = ""] = partes;
  try {
    const valida = await crypto.subtle.verify(
      ALGORITMO,
      await claveHmac(secreto),
      decodificarBase64Url(firma),
      codificador.encode(carga),
    );
    if (!valida) return null;
    const datos: unknown = JSON.parse(new TextDecoder().decode(decodificarBase64Url(carga)));
    if (!datos || typeof datos !== "object") return null;
    const { correo, expiraMs } = datos as { correo?: unknown; expiraMs?: unknown };
    if (typeof correo !== "string" || !correo.includes("@")) return null;
    if (typeof expiraMs !== "number" || expiraMs <= ahoraMs) return null;
    return correo.trim().toLowerCase();
  } catch {
    return null;
  }
}

/** Texto aleatorio para el parámetro `state` de OAuth (protege contra enlaces falsos). */
export function crearEstadoOauth(): string {
  return codificarBase64Url(crypto.getRandomValues(new Uint8Array(24)));
}

/** Compara dos textos sin que el tiempo de respuesta revele cuántas letras coinciden. */
export function textosIguales(a: string, b: string): boolean {
  const x = codificador.encode(a);
  const y = codificador.encode(b);
  let diferencia = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    diferencia |= (x[i] ?? 0) ^ (y[i] ?? 0);
  }
  return diferencia === 0;
}
