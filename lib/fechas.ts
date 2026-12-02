/**
 * Las fechas se guardan en milisegundos UTC y se muestran en hora de Lima (UTC-5 todo el año).
 * Los campos `datetime-local` y `date` de los formularios del panel están en hora de Lima.
 */

const DESFASE_LIMA_MS = -5 * 60 * 60 * 1000;
const MS_DIA = 24 * 60 * 60 * 1000;

const PATRON_FECHA_HORA = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const PATRON_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

function aMs(a: number, m: number, d: number, h: number, min: number): number | null {
  const fecha = new Date(Date.UTC(a, m - 1, d, h, min));
  // Rechaza fechas que JavaScript "corrige" (31 de febrero, hora 25…).
  if (
    fecha.getUTCFullYear() !== a ||
    fecha.getUTCMonth() !== m - 1 ||
    fecha.getUTCDate() !== d ||
    fecha.getUTCHours() !== h ||
    fecha.getUTCMinutes() !== min
  ) {
    return null;
  }
  return fecha.getTime() - DESFASE_LIMA_MS;
}

/** "2027-02-14T20:30" (hora de Lima) → ms UTC. Null si está vacío o es inválido. */
export function fechaHoraLimaAMs(texto: string): number | null {
  const m = PATRON_FECHA_HORA.exec(texto.trim());
  if (!m) return null;
  return aMs(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]));
}

/** "2027-02-14" → ms UTC de las 00:00 de Lima de ese día. */
export function fechaLimaAMs(texto: string): number | null {
  const m = PATRON_FECHA.exec(texto.trim());
  if (!m) return null;
  return aMs(Number(m[1]), Number(m[2]), Number(m[3]), 0, 0);
}

function enLima(ms: number): Date {
  return new Date(ms + DESFASE_LIMA_MS);
}

const dos = (n: number) => String(n).padStart(2, "0");

/** ms UTC → "2027-02-14T20:30" para un campo `datetime-local`. */
export function msAFechaHoraLima(ms: number): string {
  const f = enLima(ms);
  return `${f.getUTCFullYear()}-${dos(f.getUTCMonth() + 1)}-${dos(f.getUTCDate())}T${dos(f.getUTCHours())}:${dos(f.getUTCMinutes())}`;
}

/** ms UTC → "2027-02-14" para un campo `date`. */
export function msAFechaLima(ms: number): string {
  return msAFechaHoraLima(ms).slice(0, 10);
}

/** Para mostrar en tablas: "14/02/2027 8:30 p. m." en hora de Lima. */
export function formatearFechaHoraLima(ms: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(ms));
}

export function formatearFechaLima(ms: number): string {
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(ms));
}

/** Suma días de calendario a un instante (sirve para "30 días antes" y "mismo día del año siguiente"). */
export function sumarDias(ms: number, dias: number): number {
  return ms + dias * MS_DIA;
}

/** Mismo día y hora del año siguiente (o anterior), para duplicar la campaña del año pasado. */
export function sumarAnios(ms: number, anios: number): number {
  const f = enLima(ms);
  const destino = Date.UTC(
    f.getUTCFullYear() + anios,
    f.getUTCMonth(),
    f.getUTCDate(),
    f.getUTCHours(),
    f.getUTCMinutes(),
  );
  return destino - DESFASE_LIMA_MS;
}

export type IniciosDePeriodo = { hoy: number; semana: number; mes: number };

/** Inicio (00:00 de Lima, en ms UTC) de hoy, de la semana (lunes) y del mes, para el Resumen. */
export function iniciosDePeriodoLima(ahoraMs: number): IniciosDePeriodo {
  const f = enLima(ahoraMs);
  const hoy = Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate()) - DESFASE_LIMA_MS;
  const diasDesdeLunes = (f.getUTCDay() + 6) % 7;
  const mes = Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), 1) - DESFASE_LIMA_MS;
  return { hoy, semana: hoy - diasDesdeLunes * MS_DIA, mes };
}
