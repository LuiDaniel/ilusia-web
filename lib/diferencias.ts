/**
 * Qué cambió entre dos versiones de un registro, para la auditoría
 * (docs/base-de-datos.md: `{ "antes": {…}, "despues": {…} }` solo con los campos cambiados).
 */

export type Cambios = {
  antes: Record<string, unknown>;
  despues: Record<string, unknown>;
};

function iguales(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Devuelve los campos que cambiaron, o null si no cambió nada. */
export function diferencias(
  antes: Record<string, unknown>,
  despues: Record<string, unknown>,
): Cambios | null {
  const resultado: Cambios = { antes: {}, despues: {} };
  const claves = new Set([...Object.keys(antes), ...Object.keys(despues)]);

  for (const clave of [...claves].sort()) {
    if (iguales(antes[clave], despues[clave])) continue;
    resultado.antes[clave] = antes[clave] ?? null;
    resultado.despues[clave] = despues[clave] ?? null;
  }

  return Object.keys(resultado.despues).length === 0 ? null : resultado;
}
