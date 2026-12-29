import type { z } from "zod";
import { ErrorPanel } from "./errores";

export function validar<T extends z.ZodType>(esquema: T, datos: unknown): z.output<T> {
  const r = esquema.safeParse(datos);
  if (r.success) return r.data;
  throw new ErrorPanel(400, "datos", "Revisa los datos.", [...new Set(r.error.issues.map((i) => i.message))]);
}

export const leerJson = (peticion: { json(): Promise<unknown> }) =>
  peticion.json().catch(() => { throw new ErrorPanel(400, "datos", "La petición no es un JSON válido."); });

/** AAAA-MM-DD en hora de Perú (UTC-5, sin cambio de hora). `menos` cuenta días hacia atrás. */
export const diaEnPeru = (menos = 0) => new Date(Date.now() - (5 + 24 * menos) * 3600 * 1000).toISOString().slice(0, 10);

export const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const aSlug = (t: string, largo: number) =>
  sinTildes(t).replace(/[^a-z0-9]+/g, "-").replace(/^-/, "").slice(0, largo).replace(/-$/, "");

/** Texto al azar sin caracteres que se confundan (0/o, 1/i/l). Unos 5 bits por letra. */
export function azar(largo: number): string {
  const letras = "abcdefghjkmnpqrstuvwxyz23456789";
  let texto = "";
  while (texto.length < largo) {
    for (const b of crypto.getRandomValues(new Uint8Array(largo))) {
      if (b < letras.length * 8 && texto.length < largo) texto += letras[b % letras.length];
    }
  }
  return texto;
}

export async function sha256(texto: string): Promise<string> {
  const datos = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(datos), (b) => b.toString(16).padStart(2, "0")).join("");
}
