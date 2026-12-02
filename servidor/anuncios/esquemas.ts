import { z } from "zod";
import { ESTILOS_ANUNCIO, UBICACIONES_ANUNCIO } from "../../db/esquema/tienda";
import { enlaceSeguro } from "../../lib/enlaces";
import { fechaHoraLimaAMs } from "../../lib/fechas";
import { casilla } from "../comun/camposZod";
import { erroresDe } from "../comun/formularios";

const campos = z.object({
  ubicacion: z.enum(UBICACIONES_ANUNCIO, "Elige dónde se muestra."),
  titulo: z.string().trim().min(1, "Escribe el título.").max(80, "Máximo 80 caracteres."),
  texto: z.string().trim().max(160, "Máximo 160 caracteres."),
  cta_texto: z.string().trim().max(30, "Máximo 30 caracteres."),
  cta_url: z.string().trim().max(300, "Máximo 300 caracteres."),
  producto_id: z.string().trim(),
  estilo: z.enum(ESTILOS_ANUNCIO, "Elige el estilo."),
  inicia_en: z.string().trim(),
  termina_en: z.string().trim(),
  prioridad: z.string().trim(),
  activo: casilla,
});

export type EntradaAnuncio = {
  ubicacion: (typeof UBICACIONES_ANUNCIO)[number];
  titulo: string;
  texto: string | null;
  ctaTexto: string | null;
  ctaUrl: string | null;
  productoId: string | null;
  estilo: (typeof ESTILOS_ANUNCIO)[number];
  iniciaEnMs: number | null;
  terminaEnMs: number | null;
  prioridad: number;
  activo: boolean;
};

export type ResultadoAnuncio =
  | { ok: true; datos: EntradaAnuncio }
  | { ok: false; errores: Record<string, string> };

const vacioANulo = (texto: string) => (texto === "" ? null : texto);

/**
 * Valida el formulario de anuncio. Reglas entre campos: el botón lleva texto Y enlace; el enlace
 * es una ruta interna o https; el fin va después del inicio.
 */
export function interpretarAnuncio(
  valores: Record<string, string | string[]>,
  /** Ids de productos que existen (para rechazar ids inventados). */
  idsProductosValidos: ReadonlySet<string>,
): ResultadoAnuncio {
  const analisis = campos.safeParse(valores);
  if (!analisis.success) return { ok: false, errores: erroresDe(analisis.error) };
  const c = analisis.data;
  const errores: Record<string, string> = {};

  if (c.cta_texto !== "" && c.cta_url === "")
    errores.cta_url = "Si hay texto del botón, escribe también el enlace.";
  if (c.cta_url !== "" && c.cta_texto === "")
    errores.cta_texto = "Si hay enlace, escribe también el texto del botón.";
  if (c.cta_url !== "" && enlaceSeguro(c.cta_url, "") !== c.cta_url) {
    errores.cta_url =
      "Usa una ruta de la tienda (por ejemplo /p/flores-amarillas) o un enlace que empiece con https://.";
  }

  if (c.producto_id !== "" && !idsProductosValidos.has(c.producto_id)) {
    errores.producto_id = "Ese producto ya no existe.";
  }

  let iniciaEnMs: number | null = null;
  if (c.inicia_en !== "") {
    iniciaEnMs = fechaHoraLimaAMs(c.inicia_en);
    if (iniciaEnMs === null) errores.inicia_en = "Elige una fecha y hora válidas.";
  }
  let terminaEnMs: number | null = null;
  if (c.termina_en !== "") {
    terminaEnMs = fechaHoraLimaAMs(c.termina_en);
    if (terminaEnMs === null) errores.termina_en = "Elige una fecha y hora válidas.";
  }
  if (iniciaEnMs !== null && terminaEnMs !== null && terminaEnMs <= iniciaEnMs) {
    errores.termina_en = "El fin debe ser después del inicio.";
  }

  let prioridad = 0;
  if (c.prioridad !== "") {
    prioridad = Number(c.prioridad);
    if (!Number.isInteger(prioridad) || prioridad < 0 || prioridad > 100) {
      errores.prioridad = "Escribe un número entero de 0 a 100.";
    }
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };

  return {
    ok: true,
    datos: {
      ubicacion: c.ubicacion,
      titulo: c.titulo,
      texto: vacioANulo(c.texto),
      ctaTexto: vacioANulo(c.cta_texto),
      ctaUrl: vacioANulo(c.cta_url),
      productoId: vacioANulo(c.producto_id),
      estilo: c.estilo,
      iniciaEnMs,
      terminaEnMs,
      prioridad,
      activo: c.activo,
    },
  };
}
