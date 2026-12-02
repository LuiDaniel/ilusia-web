/** El nombre que la persona escribe en "¿Para quién es?" (docs/diseno-ui.md §7.5). */

export const NOMBRE_POR_DEFECTO = "Ana";
export const NOMBRE_LARGO_MAXIMO = 20;
export const CLAVE_NOMBRE_SESION = "ilusia-nombre";

/** Espacios simples, sin espacio al inicio y como máximo 20 caracteres. */
export function limpiarNombre(texto: string): string {
  return texto.replace(/\s+/g, " ").replace(/^\s/, "").slice(0, NOMBRE_LARGO_MAXIMO);
}

/** Lo que se muestra en las escenas: el nombre escrito o el de ejemplo. */
export function nombreAMostrar(nombre: string): string {
  return nombre.trim() || NOMBRE_POR_DEFECTO;
}

/** Escala del globo del campo: crece con cada letra hasta las 12 primeras. */
export function factorInflado(nombre: string): number {
  return Number((1 + Math.min(nombre.trim().length, 12) * 0.045).toFixed(3));
}
