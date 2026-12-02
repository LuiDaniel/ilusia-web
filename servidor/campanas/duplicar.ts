import { sumarAnios } from "../../lib/fechas";
import type { EntradaCampana } from "./esquemas";

/** El enlace de la campaña del año siguiente: `san-valentin-2027` → `san-valentin-2028`. */
export function slugDelAnioSiguiente(slug: string): string {
  const coincidencia = /^(.*)-(\d{4})$/.exec(slug);
  if (!coincidencia) return `${slug}-copia`;
  return `${coincidencia[1]}-${Number(coincidencia[2]) + 1}`;
}

/** Cambia el año de un nombre si lo trae: «San Valentín 2027» → «San Valentín 2028». */
function nombreDelAnioSiguiente(nombre: string): string {
  return nombre.replace(/\b(20\d{2})\b/, (anio) => String(Number(anio) + 1));
}

/**
 * «Duplicar campaña del año pasado»: mismas palabras y productos, fechas un año después.
 * Queda apagada para que se revise antes de encenderla.
 */
export function duplicarParaElAnioSiguiente(campana: EntradaCampana): EntradaCampana {
  return {
    ...campana,
    nombre: nombreDelAnioSiguiente(campana.nombre),
    slug: slugDelAnioSiguiente(campana.slug),
    fechaEventoMs: sumarAnios(campana.fechaEventoMs, 1),
    mostrarDesdeMs: sumarAnios(campana.mostrarDesdeMs, 1),
    activa: false,
    productos: [...campana.productos],
  };
}
