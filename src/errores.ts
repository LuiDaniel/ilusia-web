import type { ContentfulStatusCode } from "hono/utils/http-status";

/** Error previsto: su mensaje se puede mostrar tal cual en el panel. */
export class ErrorPanel extends Error {
  constructor(
    readonly estado: ContentfulStatusCode,
    readonly codigo: string,
    mensaje: string,
    readonly detalles: string[] = [],
    /** Qué corregir en cada campo del formulario del cliente. */
    readonly campos: Record<string, string> = {},
  ) {
    super(mensaje);
  }
}

export const noEncontrado = (que = "Ese producto") => new ErrorPanel(404, "no_encontrado", `${que} no existe.`);
