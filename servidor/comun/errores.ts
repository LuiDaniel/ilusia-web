/**
 * Error del negocio con un mensaje que SÍ se puede mostrar a la persona (en español, sin
 * detalles técnicos). Cualquier otro error se registra y se muestra un mensaje genérico:
 * nunca se muestran trazas (docs/calidad-y-seguridad.md §11.1).
 */
export class ErrorNegocio extends Error {
  constructor(
    readonly codigo: string,
    mensajeParaElUsuario: string,
  ) {
    super(mensajeParaElUsuario);
    this.name = "ErrorNegocio";
  }
}

export const MENSAJE_ERROR_GENERICO = "Algo salió mal. Inténtalo de nuevo en un momento.";

export function mensajeSeguro(error: unknown): string {
  return error instanceof ErrorNegocio ? error.message : MENSAJE_ERROR_GENERICO;
}
