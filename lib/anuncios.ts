/** Qué anuncio se muestra en cada ubicación (docs/panel-admin.md, "Anuncios"). */

export type AnuncioProgramable = {
  ubicacion: string;
  activo: boolean;
  iniciaEnMs: number | null;
  terminaEnMs: number | null;
  prioridad: number;
};

/** Encendido, ya empezó y todavía no terminó. */
export function anuncioVigente(anuncio: AnuncioProgramable, ahoraMs: number): boolean {
  if (!anuncio.activo) return false;
  if (anuncio.iniciaEnMs !== null && ahoraMs < anuncio.iniciaEnMs) return false;
  if (anuncio.terminaEnMs !== null && ahoraMs >= anuncio.terminaEnMs) return false;
  return true;
}

/** Si hay varios vigentes en la misma ubicación, gana el de mayor prioridad (luego el más reciente). */
export function elegirAnuncio<T extends AnuncioProgramable>(
  anuncios: readonly T[],
  ubicacion: string,
  ahoraMs: number,
): T | null {
  const candidatos = anuncios
    .filter((a) => a.ubicacion === ubicacion && anuncioVigente(a, ahoraMs))
    .sort((a, b) => b.prioridad - a.prioridad || (b.iniciaEnMs ?? 0) - (a.iniciaEnMs ?? 0));
  return candidatos[0] ?? null;
}

export type EstadoAnuncio = "apagado" | "programado" | "vigente" | "terminado";

/** El estado de un anuncio para mostrarlo en el panel. */
export function estadoAnuncio(anuncio: AnuncioProgramable, ahoraMs: number): EstadoAnuncio {
  if (!anuncio.activo) return "apagado";
  if (anuncio.iniciaEnMs !== null && ahoraMs < anuncio.iniciaEnMs) return "programado";
  if (anuncio.terminaEnMs !== null && ahoraMs >= anuncio.terminaEnMs) return "terminado";
  return "vigente";
}
