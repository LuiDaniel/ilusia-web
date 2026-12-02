/**
 * Hash de tokens con HMAC-SHA-256 y una "pimienta" secreta (HASH_PIMIENTA) como clave.
 * En la base solo se guarda el hash: si alguien la copiara, no podría armar los links
 * (docs/calidad-y-seguridad.md §11.4). Funciona igual en Workers, Node y el navegador.
 */

const codificador = new TextEncoder();

function aHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashToken(token: string, pimienta: string): Promise<string> {
  if (pimienta.length < 32) throw new Error("La pimienta debe tener 32 caracteres o más.");
  const clave = await crypto.subtle.importKey(
    "raw",
    codificador.encode(pimienta),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return aHex(await crypto.subtle.sign("HMAC", clave, codificador.encode(token)));
}
