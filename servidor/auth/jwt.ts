import { ErrorNegocio } from "../comun/errores";

/**
 * Verifica el token firmado que Cloudflare Access envía en `Cf-Access-Jwt-Assertion`
 * (docs/panel-admin.md §9.1: doble verificación). Usa Web Crypto, sin librerías.
 * Comprueba: firma RS256, emisor, audiencia, vencimiento y que traiga un correo.
 */

export type ClaveJwk = JsonWebKey & { kid?: string };

export type OpcionesJwt = {
  /** `https://<equipo>.cloudflareaccess.com` */
  dominioEquipo: string;
  /** "Audience tag" de la aplicación de Access. */
  aud: string;
  ahoraMs: number;
  /** Devuelve las claves públicas de Access. `forzar` ignora la caché (clave rotada). */
  obtenerClaves: (forzar: boolean) => Promise<ClaveJwk[]>;
};

const TOLERANCIA_RELOJ_S = 60;
const ALGORITMO = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" } as const;

const rechazo = () => new ErrorNegocio("acceso_token_invalido", "No se pudo verificar tu sesión.");

function decodificarBase64Url(texto: string): Uint8Array<ArrayBuffer> {
  const base64 = texto.replace(/-/g, "+").replace(/_/g, "/");
  const relleno = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binario = atob(relleno);
  const bytes = new Uint8Array(new ArrayBuffer(binario.length));
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

function leerJson(parte: string): Record<string, unknown> {
  try {
    const valor: unknown = JSON.parse(new TextDecoder().decode(decodificarBase64Url(parte)));
    if (valor && typeof valor === "object" && !Array.isArray(valor)) {
      return valor as Record<string, unknown>;
    }
  } catch {
    // Cae en el rechazo de abajo.
  }
  throw rechazo();
}

const sinBarraFinal = (url: string) => url.replace(/\/+$/, "");

export async function verificarJwtAccess(
  token: string,
  opciones: OpcionesJwt,
): Promise<{ correo: string }> {
  const partes = token.split(".");
  if (partes.length !== 3) throw rechazo();
  const [parteCabecera = "", parteCarga = "", parteFirma = ""] = partes;

  const cabecera = leerJson(parteCabecera);
  if (cabecera.alg !== "RS256" || typeof cabecera.kid !== "string") throw rechazo();

  // Primero con la caché; si la clave no aparece, una vez más sin caché (pudo rotarse).
  let clave = (await opciones.obtenerClaves(false)).find((k) => k.kid === cabecera.kid);
  if (!clave) clave = (await opciones.obtenerClaves(true)).find((k) => k.kid === cabecera.kid);
  if (!clave) throw rechazo();

  let firmaValida = false;
  try {
    const clavePublica = await crypto.subtle.importKey("jwk", clave, ALGORITMO, false, ["verify"]);
    firmaValida = await crypto.subtle.verify(
      ALGORITMO,
      clavePublica,
      decodificarBase64Url(parteFirma),
      new TextEncoder().encode(`${parteCabecera}.${parteCarga}`),
    );
  } catch {
    throw rechazo();
  }
  if (!firmaValida) throw rechazo();

  const carga = leerJson(parteCarga);
  const ahoraS = Math.floor(opciones.ahoraMs / 1000);

  if (
    typeof carga.iss !== "string" ||
    sinBarraFinal(carga.iss) !== sinBarraFinal(opciones.dominioEquipo)
  ) {
    throw rechazo();
  }
  const audiencias = Array.isArray(carga.aud) ? carga.aud : [carga.aud];
  if (!audiencias.includes(opciones.aud)) throw rechazo();
  if (typeof carga.exp !== "number" || carga.exp <= ahoraS - TOLERANCIA_RELOJ_S) throw rechazo();
  if (typeof carga.nbf === "number" && carga.nbf > ahoraS + TOLERANCIA_RELOJ_S) throw rechazo();
  if (typeof carga.email !== "string" || !carga.email.includes("@")) throw rechazo();

  return { correo: carga.email.trim().toLowerCase() };
}

// ---- Claves públicas de Access (con caché en memoria del Worker) ----------------------------------

const VIGENCIA_CACHE_MS = 60 * 60 * 1000;
let cache: { dominio: string; claves: ClaveJwk[]; hastaMs: number } | null = null;

/** Descarga las claves de `https://<equipo>.cloudflareaccess.com/cdn-cgi/access/certs`. */
export function crearObtenerClavesAccess(
  dominioEquipo: string,
  descargar: typeof fetch = fetch,
  ahoraMs: () => number = Date.now,
) {
  const dominio = sinBarraFinal(dominioEquipo);
  return async (forzar: boolean): Promise<ClaveJwk[]> => {
    if (!forzar && cache && cache.dominio === dominio && cache.hastaMs > ahoraMs()) {
      return cache.claves;
    }
    // Solo se descargan claves de un dominio de Access (el valor viene de un secreto, pero se valida).
    if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i.test(dominio)) throw rechazo();

    const respuesta = await descargar(`${dominio}/cdn-cgi/access/certs`);
    if (!respuesta.ok) throw rechazo();
    const cuerpo: unknown = await respuesta.json();
    const claves =
      cuerpo && typeof cuerpo === "object" && Array.isArray((cuerpo as { keys?: unknown }).keys)
        ? ((cuerpo as { keys: ClaveJwk[] }).keys ?? [])
        : [];
    cache = { dominio, claves, hastaMs: ahoraMs() + VIGENCIA_CACHE_MS };
    return claves;
  };
}
