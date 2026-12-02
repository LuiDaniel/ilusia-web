/**
 * Convierte lo que se escribe en un buscador en un patrón seguro para `LIKE … ESCAPE '\'`:
 * los comodines `%` y `_` y la barra se escriben literalmente (si no, buscar "100%" o "_"
 * encontraría todo).
 */
export function patronLike(texto: string): string {
  const limpio = texto
    .trim()
    .slice(0, 80)
    .replace(/[\\%_]/g, (c) => `\\${c}`);
  return `%${limpio}%`;
}
