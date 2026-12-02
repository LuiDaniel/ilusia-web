import { msAFechaLima } from "../../lib/fechas";
import type { EntradaCampana } from "./esquemas";

/** Valores iniciales del formulario de edición (todo como texto). */
export function aValoresFormularioCampana(c: EntradaCampana): Record<string, string | string[]> {
  const valores: Record<string, string | string[]> = {
    nombre: c.nombre,
    slug: c.slug,
    fecha_evento: msAFechaLima(c.fechaEventoMs),
    mostrar_desde: msAFechaLima(c.mostrarDesdeMs),
    texto_banner: c.textoBanner,
    cta_texto: c.ctaTexto,
    cta_url: c.ctaUrl,
    productos: c.productos,
  };
  if (c.activa) valores.activa = "on";
  return valores;
}
