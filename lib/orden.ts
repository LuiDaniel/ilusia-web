/**
 * Reordenar listas (productos, categorías, preguntas) con botones "subir" y "bajar".
 * Devuelve el id → nuevo número de orden (1, 2, 3…) solo de los elementos que cambian de lugar.
 */

export type Direccion = "subir" | "bajar";

export function moverEnLista(
  idsEnOrden: readonly string[],
  id: string,
  direccion: Direccion,
): string[] {
  const lista = [...idsEnOrden];
  const posicion = lista.indexOf(id);
  if (posicion === -1) return lista;
  const destino = direccion === "subir" ? posicion - 1 : posicion + 1;
  if (destino < 0 || destino >= lista.length) return lista;
  const [movido] = lista.splice(posicion, 1);
  if (movido === undefined) return lista;
  lista.splice(destino, 0, movido);
  return lista;
}

/** Los cambios de `orden` necesarios para pasar de la lista vieja a la nueva. */
export function cambiosDeOrden(
  antes: readonly string[],
  despues: readonly string[],
): { id: string; orden: number }[] {
  const cambios: { id: string; orden: number }[] = [];
  despues.forEach((id, indice) => {
    if (antes[indice] !== id) cambios.push({ id, orden: indice + 1 });
  });
  return cambios;
}
