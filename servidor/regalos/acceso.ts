import "server-only";
import { cookies } from "next/headers";
import { hashToken } from "../../lib/hash";
import { obtenerPimienta } from "../comun/secretos";

/** Cuánto dura el acceso tras responder bien (en el mismo navegador). */
const DURACION_ACCESO_S = 7 * 24 * 60 * 60;

const nombreCookie = (codigo: string) => `ilusia_acceso_${codigo}`;

/**
 * Firma del acceso a un regalo con pregunta secreta. Depende del hash de la respuesta: si el
 * comprador cambia la respuesta, los accesos anteriores dejan de valer.
 */
async function firma(codigo: string, respuestaHash: string): Promise<string> {
  return hashToken(`acceso:${codigo}:${respuestaHash}`, await obtenerPimienta());
}

export async function tieneAcceso(codigo: string, respuestaHash: string): Promise<boolean> {
  const valor = (await cookies()).get(nombreCookie(codigo))?.value;
  return valor !== undefined && valor === (await firma(codigo, respuestaHash));
}

/** Solo desde una Server Action (las páginas no pueden escribir cookies). */
export async function darAcceso(codigo: string, respuestaHash: string): Promise<void> {
  (await cookies()).set(nombreCookie(codigo), await firma(codigo, respuestaHash), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: `/`,
    maxAge: DURACION_ACCESO_S,
  });
}
