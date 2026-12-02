/**
 * Campañas de temporada (San Valentín, Día de la Madre…) y su cuenta regresiva.
 * Todo se calcula con milisegundos UTC; los días se cuentan en hora de Lima
 * (UTC-5 todo el año, Perú no usa horario de verano).
 */

const MS_DIA = 24 * 60 * 60 * 1000;
const DESFASE_LIMA_MS = -5 * 60 * 60 * 1000;

export type CampanaTemporada = {
  nombre: string;
  /** Instante UTC de las 00:00 de Lima del día del evento. */
  fechaEventoMs: number;
  /** Desde cuándo se muestra el banner. */
  mostrarDesdeMs: number;
  activa: boolean;
};

/** Instante UTC de las 00:00 de Lima del día al que pertenece `ms`. */
export function inicioDiaLima(ms: number): number {
  const enLima = ms + DESFASE_LIMA_MS;
  return Math.floor(enLima / MS_DIA) * MS_DIA - DESFASE_LIMA_MS;
}

/** Instante UTC de las 00:00 de Lima de una fecha de calendario (mes de 1 a 12). */
export function fechaLimaMs(anio: number, mes: number, dia: number): number {
  return Date.UTC(anio, mes - 1, dia) - DESFASE_LIMA_MS;
}

/** Días de calendario (en Lima) que faltan para el evento. 0 = hoy, negativo = ya pasó. */
export function diasHasta(fechaEventoMs: number, ahoraMs: number): number {
  return Math.round((inicioDiaLima(fechaEventoMs) - inicioDiaLima(ahoraMs)) / MS_DIA);
}

/** Visible desde `mostrarDesde` hasta el final del día del evento (desaparece al día siguiente). */
export function campanaVisible(campana: CampanaTemporada, ahoraMs: number): boolean {
  if (!campana.activa) return false;
  const finMs = inicioDiaLima(campana.fechaEventoMs) + MS_DIA;
  return ahoraMs >= campana.mostrarDesdeMs && ahoraMs < finMs;
}

/** De las campañas visibles hoy, la del evento más cercano. */
export function elegirCampana<T extends CampanaTemporada>(
  campanas: readonly T[],
  ahoraMs: number,
): T | null {
  const visibles = campanas.filter((c) => campanaVisible(c, ahoraMs));
  if (visibles.length === 0) return null;
  return visibles.reduce((a, b) => (b.fechaEventoMs < a.fechaEventoMs ? b : a));
}

/** "Faltan 12 días para San Valentín", "Falta 1 día…", "¡Hoy es…!". */
export function textoCuentaRegresiva(nombre: string, dias: number): string {
  if (dias <= 0) return `¡Hoy es ${nombre}!`;
  if (dias === 1) return `Falta 1 día para ${nombre}`;
  return `Faltan ${dias} días para ${nombre}`;
}

/** Quita el artículo inicial ("el Día de la Madre" → "Día de la Madre") para usarlo en insignias. */
export function nombreCorto(nombre: string): string {
  return nombre.replace(/^(el|la|los|las)\s+/i, "");
}
