/**
 * Cuánto tiempo llevan juntos, contado en hora de Lima (plantilla Mesversario).
 * Archivo puro: se usa en el navegador para el contador en vivo.
 */
import { fechaLimaAMs } from "./fechas";

const DESFASE_LIMA_MS = -5 * 60 * 60 * 1000;
const MS_HORA = 60 * 60 * 1000;
const MS_DIA = 24 * MS_HORA;

export type TiempoJuntos = {
  /** Días completos desde las 00:00 (Lima) del día en que empezó. */
  dias: number;
  /** Meses de calendario completos. */
  meses: number;
  /** Días que sobran después de esos meses. */
  diasDelMes: number;
  /** Horas, minutos y segundos del día en curso (para el contador en vivo). */
  horas: number;
  minutos: number;
  segundos: number;
  /** Hoy se cumple un mes más (mismo día del mes; el 31 cae el último día en meses cortos). */
  esMesversario: boolean;
};

/** Último día del mes (mes de 0 a 11). */
function diasDelMesDe(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
}

/** Fecha de Lima (año, mes 0-11, día) de un instante. */
function partesLima(ms: number) {
  const f = new Date(ms + DESFASE_LIMA_MS);
  return { anio: f.getUTCFullYear(), mes: f.getUTCMonth(), dia: f.getUTCDate() };
}

/**
 * "2026-01-14" + ahora → tiempo juntos. Null si la fecha no es válida o aún no llega.
 * Los meses se cuentan como en el calendario: del 31 de enero al 28 de febrero es un mes.
 */
export function tiempoJuntos(desde: string, ahoraMs: number): TiempoJuntos | null {
  const inicio = fechaLimaAMs(desde);
  if (inicio === null || ahoraMs < inicio) return null;

  const a = partesLima(inicio);
  const h = partesLima(ahoraMs);

  // Meses completos: cuántas veces se llegó al «mismo día» (ajustado al fin de mes).
  let meses = (h.anio - a.anio) * 12 + (h.mes - a.mes);
  const diaAjustadoHoy = Math.min(a.dia, diasDelMesDe(h.anio, h.mes));
  if (h.dia < diaAjustadoHoy) meses -= 1;

  // Día en que se cumplió el último mes, para contar los días sobrantes.
  const anioUltimo = a.anio + Math.floor((a.mes + meses) / 12);
  const mesUltimo = (a.mes + meses) % 12;
  const diaUltimo = Math.min(a.dia, diasDelMesDe(anioUltimo, mesUltimo));
  const ultimoMs = Date.UTC(anioUltimo, mesUltimo, diaUltimo) - DESFASE_LIMA_MS;

  const transcurrido = ahoraMs - inicio;
  const delDia = transcurrido % MS_DIA;
  return {
    dias: Math.floor(transcurrido / MS_DIA),
    meses,
    diasDelMes: Math.floor((ahoraMs - ultimoMs) / MS_DIA),
    horas: Math.floor(delDia / MS_HORA),
    minutos: Math.floor((delDia % MS_HORA) / 60_000),
    segundos: Math.floor((delDia % 60_000) / 1000),
    esMesversario: meses > 0 && h.dia === diaAjustadoHoy,
  };
}
