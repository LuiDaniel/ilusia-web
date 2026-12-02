import type { ZodError } from "zod";

/**
 * Estado que devuelven las Server Actions de formularios (patrón de `useActionState`):
 * los errores se muestran junto a cada campo, y los valores escritos se conservan.
 */
export type EstadoFormulario = {
  ok: boolean;
  /** Aviso general ("Guardado" o un error que no es de un campo). */
  mensaje: string | null;
  /** nombre del campo → mensaje en lenguaje claro. */
  errores: Record<string, string>;
  /** Lo que la persona escribió, para no perderlo al corregir. */
  valores: Record<string, string | string[]>;
};

export const ESTADO_INICIAL: EstadoFormulario = {
  ok: false,
  mensaje: null,
  errores: {},
  valores: {},
};

/** Los campos del formulario como texto. Los que se repiten (casillas) quedan en una lista. */
export function valoresDe(datos: FormData): Record<string, string | string[]> {
  const resultado: Record<string, string | string[]> = {};
  for (const [clave, valor] of datos.entries()) {
    if (typeof valor !== "string") continue; // Los archivos llegan con R2 (medios).
    if (clave.startsWith("$ACTION")) continue; // Campos internos de Next.js.
    const previo = resultado[clave];
    if (previo === undefined) resultado[clave] = valor;
    else resultado[clave] = Array.isArray(previo) ? [...previo, valor] : [previo, valor];
  }
  return resultado;
}

/** Errores de Zod → un mensaje por campo (el primero de cada uno). */
export function erroresDe(error: ZodError): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const problema of error.issues) {
    const campo = problema.path.join(".") || "general";
    if (!(campo in errores)) errores[campo] = problema.message;
  }
  return errores;
}

export function estadoConErrores(
  valores: EstadoFormulario["valores"],
  errores: Record<string, string>,
): EstadoFormulario {
  return { ok: false, mensaje: "Revisa los campos marcados.", errores, valores };
}

export function estadoDeError(
  valores: EstadoFormulario["valores"],
  mensaje: string,
): EstadoFormulario {
  return { ok: false, mensaje, errores: {}, valores };
}

export function estadoGuardado(
  valores: EstadoFormulario["valores"],
  mensaje = "Guardado.",
): EstadoFormulario {
  return { ok: true, mensaje, errores: {}, valores };
}

/** Una casilla marcada llega como "on"; sin marcar no llega. */
export function marcada(valor: string | string[] | undefined): boolean {
  return valor === "on" || (Array.isArray(valor) && valor.includes("on"));
}

/** Siempre una lista, aunque el formulario mande 0 o 1 valor. */
export function comoLista(valor: string | string[] | undefined): string[] {
  if (valor === undefined) return [];
  return Array.isArray(valor) ? valor : [valor];
}

/**
 * Next.js implementa `redirect()` y `notFound()` lanzando errores especiales. Hay que volver a
 * lanzarlos si se atrapó una excepción, para no tragarse la redirección.
 */
export function esInterrupcionDeNext(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: unknown }).digest;
  return (
    typeof digest === "string" &&
    (digest.startsWith("NEXT_REDIRECT") ||
      digest.startsWith("NEXT_HTTP_ERROR_FALLBACK") ||
      digest === "NEXT_NOT_FOUND")
  );
}
