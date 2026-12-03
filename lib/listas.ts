/** Parte una lista en trozos de `tamano` como máximo (por ejemplo, para listas `IN (…)` en D1). */
export function enTrozos<T>(lista: readonly T[], tamano: number): T[][] {
  if (!Number.isInteger(tamano) || tamano < 1) throw new RangeError("tamano debe ser ≥ 1");
  const trozos: T[][] = [];
  for (let i = 0; i < lista.length; i += tamano) trozos.push(lista.slice(i, i + tamano));
  return trozos;
}
