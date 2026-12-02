import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ZodType } from "zod";
import type { Modulo } from "../../lib/permisos";
import { type Administrador, exigirAdministrador } from "../auth/access";
import "./camposZod"; // Activa los mensajes de Zod en español para todas las acciones.
import { ErrorNegocio, mensajeSeguro } from "./errores";
import {
  type EstadoFormulario,
  erroresDe,
  esInterrupcionDeNext,
  estadoConErrores,
  estadoDeError,
  estadoGuardado,
} from "./formularios";

/**
 * Cómo termina una acción de formulario: con errores de campos, con una redirección o con un aviso.
 */
export type ResultadoAccion = {
  errores?: Record<string, string>;
  redirigirA?: string;
  mensaje?: string;
};

type Valores = EstadoFormulario["valores"];

/**
 * Envoltorio de TODA Server Action de formulario del panel:
 * 1) verifica al administrador y su rol para el módulo,
 * 2) ejecuta el trabajo,
 * 3) convierte los errores del negocio en avisos en español (los demás se registran y se
 *    muestran como un mensaje genérico, sin trazas ni datos).
 */
export async function correrAccion(
  modulo: Modulo,
  valores: Valores,
  trabajo: (administrador: Administrador) => Promise<ResultadoAccion>,
): Promise<EstadoFormulario> {
  let resultado: ResultadoAccion;
  try {
    const administrador = await exigirAdministrador(modulo);
    resultado = await trabajo(administrador);
  } catch (error) {
    if (esInterrupcionDeNext(error)) throw error;
    if (!(error instanceof ErrorNegocio)) console.error("Error en una acción del panel", error);
    return estadoDeError(valores, mensajeSeguro(error));
  }

  if (resultado.errores) return estadoConErrores(valores, resultado.errores);
  if (resultado.redirigirA) redirect(resultado.redirigirA);
  return estadoGuardado(valores, resultado.mensaje);
}

/** El trabajo de una fila puede devolver `{ redirigirA }` para llevar a otra pantalla. */
function destinoDe(resultado: unknown): string | undefined {
  if (resultado && typeof resultado === "object" && "redirigirA" in resultado) {
    const destino = (resultado as { redirigirA?: unknown }).redirigirA;
    if (typeof destino === "string") return destino;
  }
  return undefined;
}

/**
 * Para botones sueltos de una fila (subir, bajar, encender, archivar).
 * - Si sale bien: refresca la pantalla actual (`rutaDeVuelta`) o, si el trabajo devuelve
 *   `redirigirA`, lleva a esa pantalla (por ejemplo la lista, con un aviso).
 * - Si falla: vuelve a `rutaDeVuelta` con `?error=…` para mostrarlo.
 */
export async function correrAccionDeFila(
  modulo: Modulo,
  rutaDeVuelta: string,
  trabajo: (administrador: Administrador) => Promise<unknown>,
): Promise<void> {
  let falla: string | null = null;
  let destino: string | undefined;
  try {
    destino = destinoDe(await trabajo(await exigirAdministrador(modulo)));
  } catch (error) {
    if (esInterrupcionDeNext(error)) throw error;
    if (!(error instanceof ErrorNegocio)) console.error("Error en una acción del panel", error);
    falla = mensajeSeguro(error);
  }
  if (falla) redirect(`${rutaDeVuelta}?error=${encodeURIComponent(falla)}`);
  if (destino) redirect(destino);
  // Sin esto, la lista en pantalla seguiría mostrando lo de antes de la acción.
  revalidatePath(rutaDeVuelta);
}

/** Valida con Zod y devuelve los datos limpios o los errores por campo. */
export function validar<T>(
  esquema: ZodType<T>,
  valores: Valores,
): { ok: true; datos: T } | { ok: false; errores: Record<string, string> } {
  const analisis = esquema.safeParse(valores);
  return analisis.success
    ? { ok: true, datos: analisis.data }
    : { ok: false, errores: erroresDe(analisis.error) };
}

/**
 * ¿El error de D1 es un choque de valor único en esa columna (por ejemplo `productos.slug`)?
 * Drizzle envuelve el error original, por eso se revisa también `cause`.
 */
export function esChoqueUnico(error: unknown, columna: string): boolean {
  const textos: string[] = [];
  let actual: unknown = error;
  for (let i = 0; i < 4 && actual; i++) {
    textos.push(actual instanceof Error ? actual.message : String(actual));
    actual = (actual as { cause?: unknown }).cause;
  }
  return textos.some((t) => /UNIQUE constraint failed/i.test(t) && t.includes(columna));
}
