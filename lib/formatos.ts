/**
 * Convierte céntimos enteros a texto en soles: 1200 → "S/ 12.00".
 * El dinero siempre se guarda en céntimos (docs/base-de-datos.md §8.1).
 */
export function formatearSoles(centimos: number): string {
  if (!Number.isSafeInteger(centimos)) {
    throw new RangeError("El monto debe ser un número entero de céntimos.");
  }
  const signo = centimos < 0 ? "-" : "";
  const absoluto = Math.abs(centimos);
  const soles = Math.trunc(absoluto / 100);
  const resto = String(absoluto % 100).padStart(2, "0");
  return `${signo}S/ ${soles.toLocaleString("en-US")}.${resto}`;
}

/** Como `formatearSoles` pero sin decimales cuando son soles exactos: 1200 → "S/ 12", 1250 → "S/ 12.50". */
export function formatearSolesCorto(centimos: number): string {
  const completo = formatearSoles(centimos);
  return centimos % 100 === 0 ? completo.slice(0, -3) : completo;
}
