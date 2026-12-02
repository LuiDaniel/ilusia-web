import { msAFechaHoraLima } from "../../lib/fechas";
import type { EntradaAnuncio } from "./esquemas";

/** Valores iniciales del formulario de edición (todo como texto). */
export function aValoresFormularioAnuncio(a: EntradaAnuncio): Record<string, string | string[]> {
  const valores: Record<string, string | string[]> = {
    ubicacion: a.ubicacion,
    titulo: a.titulo,
    texto: a.texto ?? "",
    cta_texto: a.ctaTexto ?? "",
    cta_url: a.ctaUrl ?? "",
    producto_id: a.productoId ?? "",
    estilo: a.estilo,
    inicia_en: a.iniciaEnMs === null ? "" : msAFechaHoraLima(a.iniciaEnMs),
    termina_en: a.terminaEnMs === null ? "" : msAFechaHoraLima(a.terminaEnMs),
    prioridad: String(a.prioridad),
  };
  if (a.activo) valores.activo = "on";
  return valores;
}
