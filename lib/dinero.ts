/**
 * El dinero se escribe en soles ("12.50") en el panel y se guarda en céntimos enteros
 * (docs/base-de-datos.md §8.1). Nunca se usan decimales de punto flotante para guardar.
 */

/** Convierte "12", "12.5" o "12,50" a céntimos. Devuelve null si no es un monto válido. */
export function solesACentimos(texto: string): number | null {
  const limpio = texto
    .trim()
    .replace(/^S\/\s*/i, "")
    .replace(",", ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(limpio)) return null;
  const [soles = "0", decimales = ""] = limpio.split(".");
  return Number(soles) * 100 + Number(decimales.padEnd(2, "0"));
}

/** Céntimos a texto para un campo de formulario: 1250 → "12.50". */
export function centimosASolesCampo(centimos: number): string {
  if (!Number.isSafeInteger(centimos) || centimos < 0) {
    throw new RangeError("El monto debe ser un entero de céntimos no negativo.");
  }
  return `${Math.trunc(centimos / 100)}.${String(centimos % 100).padStart(2, "0")}`;
}
