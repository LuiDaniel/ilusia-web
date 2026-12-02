import { CONTENIDO_INICIAL, type ContenidoTienda } from "../../lib/contenidoInicial";
import { CLAVES_CONTENIDO, ESQUEMAS_CONTENIDO } from "./esquemas";

export type FilaContenido = { clave: string; valor: unknown };

/**
 * Junta las filas de la tabla `contenido` en un objeto completo.
 * Una clave que falta o no pasa la validación se reemplaza por el texto inicial de la maqueta,
 * y se avisa por `alAdvertir` (sin datos personales) para poder corregirla en el panel.
 */
export function interpretarContenido(
  filas: readonly FilaContenido[],
  alAdvertir: (mensaje: string) => void = () => {},
): ContenidoTienda {
  const porClave = new Map(filas.map((f) => [f.clave, f.valor]));
  const resultado: Record<string, unknown> = {};

  for (const clave of CLAVES_CONTENIDO) {
    if (!porClave.has(clave)) {
      resultado[clave] = CONTENIDO_INICIAL[clave];
      continue;
    }
    const analisis = ESQUEMAS_CONTENIDO[clave].safeParse(porClave.get(clave));
    if (analisis.success) {
      resultado[clave] = analisis.data;
    } else {
      alAdvertir(`El contenido "${clave}" no es válido; se usa el texto inicial.`);
      resultado[clave] = CONTENIDO_INICIAL[clave];
    }
  }
  return resultado as ContenidoTienda;
}
