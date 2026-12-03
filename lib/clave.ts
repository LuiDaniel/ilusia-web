/**
 * Pregunta secreta de un regalo (docs/calidad-y-seguridad.md §11.4): la respuesta nunca se guarda,
 * solo su PBKDF2-SHA256 (Web Crypto) con sal propia y la pimienta del servidor.
 * Archivo puro: funciona igual en el Worker y en las pruebas.
 */

export const MAXIMO_PREGUNTA = 80;
export const MAXIMO_RESPUESTA = 40;
export const MINIMO_RESPUESTA = 2;

/**
 * Iteraciones de PBKDF2. Bajas a propósito por el límite de 10 ms de CPU del plan gratis de
 * Workers; la defensa principal es el límite de intentos (LIMITE_CLAVE) y la pimienta, que no
 * está en la base: sin ella, una copia filtrada de la base no sirve para adivinar.
 */
export const ITERACIONES = 10_000;
const PREFIJO = "pbkdf2-sha256";

/**
 * Lo que la persona escribe se compara sin importar mayúsculas, tildes, espacios de más ni
 * signos: «  ¡En el Parque Kennedy! » = «en el parque kennedy».
 */
export function normalizarRespuesta(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const aHex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

function deHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!/^(?:[0-9a-f]{2})+$/.test(hex)) return null;
  return Uint8Array.from(hex.match(/../g) ?? [], (par) => Number.parseInt(par, 16));
}

async function derivar(
  respuesta: string,
  pimienta: string,
  sal: Uint8Array<ArrayBuffer>,
  iteraciones: number,
): Promise<Uint8Array> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(`${normalizarRespuesta(respuesta)}\u0000${pimienta}`),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteraciones },
    material,
    256,
  );
  return new Uint8Array(bits);
}

/** `pbkdf2-sha256$<iteraciones>$<sal>$<hash>` (hex). */
export async function hashRespuesta(respuesta: string, pimienta: string): Promise<string> {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivar(respuesta, pimienta, sal, ITERACIONES);
  return `${PREFIJO}$${ITERACIONES}$${aHex(sal)}$${aHex(hash)}`;
}

/** Compara en tiempo constante. Un hash con formato raro nunca coincide. */
export async function verificarRespuesta(
  respuesta: string,
  guardado: string,
  pimienta: string,
): Promise<boolean> {
  const [prefijo, iteracionesTexto, salHex, hashHex] = guardado.split("$");
  const iteraciones = Number(iteracionesTexto);
  const sal = deHex(salHex ?? "");
  const esperado = deHex(hashHex ?? "");
  if (prefijo !== PREFIJO || !Number.isInteger(iteraciones) || iteraciones < 1000) return false;
  if (!sal || !esperado || iteraciones > 100_000) return false;

  const calculado = await derivar(respuesta, pimienta, sal, iteraciones);
  if (calculado.length !== esperado.length) return false;
  let diferencia = 0;
  for (let i = 0; i < calculado.length; i++) diferencia |= (calculado[i] ?? 0) ^ (esperado[i] ?? 0);
  return diferencia === 0;
}
