import { z } from "zod";
import { enlaceSeguro } from "../../lib/enlaces";
import { fechaLimaAMs, sumarDias } from "../../lib/fechas";
import { esSlugValido, generarSlug } from "../../lib/slug";
import { casilla, listaDeTextos } from "../comun/camposZod";
import { erroresDe } from "../comun/formularios";

const DIAS_ANTES_POR_DEFECTO = 30;

const campos = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre de la campaña.")
    .max(60, "Máximo 60 caracteres."),
  slug: z.string().trim().max(80, "Máximo 80 caracteres."),
  fecha_evento: z.string().trim().min(1, "Elige la fecha de la fiesta."),
  mostrar_desde: z.string().trim(),
  texto_banner: z
    .string()
    .trim()
    .min(1, "Escribe el texto del banner.")
    .max(120, "Máximo 120 caracteres."),
  cta_texto: z
    .string()
    .trim()
    .min(1, "Escribe el texto del botón.")
    .max(40, "Máximo 40 caracteres."),
  cta_url: z
    .string()
    .trim()
    .min(1, "Escribe el enlace del botón.")
    .max(300, "Máximo 300 caracteres."),
  activa: casilla,
  productos: listaDeTextos,
});

export type EntradaCampana = {
  nombre: string;
  slug: string;
  fechaEventoMs: number;
  mostrarDesdeMs: number;
  textoBanner: string;
  ctaTexto: string;
  ctaUrl: string;
  activa: boolean;
  /** Ids de los productos que llevan la insignia de temporada, en orden. */
  productos: string[];
};

export type ResultadoCampana =
  | { ok: true; datos: EntradaCampana }
  | { ok: false; errores: Record<string, string> };

/** Valida el formulario de campaña. Sin «mostrar desde», se muestra 30 días antes de la fiesta. */
export function interpretarCampana(
  valores: Record<string, string | string[]>,
  idsProductosValidos: ReadonlySet<string>,
): ResultadoCampana {
  const analisis = campos.safeParse(valores);
  if (!analisis.success) return { ok: false, errores: erroresDe(analisis.error) };
  const c = analisis.data;
  const errores: Record<string, string> = {};

  const slug = c.slug === "" ? generarSlug(c.nombre) : c.slug;
  if (!esSlugValido(slug)) {
    errores.slug =
      "Usa solo letras minúsculas sin tilde, números y guiones (ej. san-valentin-2027).";
  }

  const fechaEventoMs = fechaLimaAMs(c.fecha_evento);
  if (fechaEventoMs === null && !errores.fecha_evento)
    errores.fecha_evento = "Elige una fecha válida.";

  let mostrarDesdeMs: number | null = null;
  if (c.mostrar_desde === "") {
    if (fechaEventoMs !== null) mostrarDesdeMs = sumarDias(fechaEventoMs, -DIAS_ANTES_POR_DEFECTO);
  } else {
    mostrarDesdeMs = fechaLimaAMs(c.mostrar_desde);
    if (mostrarDesdeMs === null) errores.mostrar_desde = "Elige una fecha válida.";
  }
  if (fechaEventoMs !== null && mostrarDesdeMs !== null && mostrarDesdeMs > fechaEventoMs) {
    errores.mostrar_desde = "El banner debe empezar antes (o el mismo día) de la fiesta.";
  }

  if (enlaceSeguro(c.cta_url, "") !== c.cta_url) {
    errores.cta_url =
      "Usa una ruta de la tienda (por ejemplo /?cat=pareja#detalles) o un enlace que empiece con https://.";
  }

  if (c.productos.some((id) => !idsProductosValidos.has(id))) {
    errores.productos = "Algún producto elegido ya no existe. Recarga la página.";
  }

  if (Object.keys(errores).length > 0 || fechaEventoMs === null || mostrarDesdeMs === null) {
    return { ok: false, errores };
  }

  return {
    ok: true,
    datos: {
      nombre: c.nombre,
      slug,
      fechaEventoMs,
      mostrarDesdeMs,
      textoBanner: c.texto_banner,
      ctaTexto: c.cta_texto,
      ctaUrl: c.cta_url,
      activa: c.activa,
      productos: c.productos,
    },
  };
}
