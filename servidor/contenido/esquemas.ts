import { z } from "zod";
import {
  type ClaveContenido,
  type ContenidoTienda,
  ICONOS_CONTENIDO,
} from "../../lib/contenidoInicial";

/**
 * Esquema Zod de cada texto editable. El panel (fase 2) genera su formulario a partir de aquí.
 * Los límites de caracteres evitan que un texto largo rompa el diseño.
 */
const icono = z.enum(ICONOS_CONTENIDO);
const texto = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "Este texto no puede quedar vacío.")
    .max(max, `Máximo ${max} caracteres.`);

export const MAXIMO_TEXTO_LEGAL = 12_000;

/** Página legal: título, fecha de actualización y el texto (formato de lib/textoLegal.ts). */
const paginaLegal = z.object({
  titulo: texto(60),
  actualizado: texto(40),
  texto: texto(MAXIMO_TEXTO_LEGAL),
});

export const ESQUEMAS_CONTENIDO = {
  "inicio.hero.etiqueta": z.object({ texto: texto(60) }),
  "inicio.hero.titulo": z.object({
    texto: texto(60),
    acento: z.string().trim().max(30, "Máximo 30 caracteres."),
  }),
  "inicio.hero.bajada": z.object({ texto: texto(220) }),
  "inicio.garantias": z.object({
    items: z
      .array(z.object({ icono, texto: texto(48) }))
      .min(1)
      .max(4),
  }),
  "inicio.pasos": z.object({
    items: z
      .array(z.object({ icono, titulo: texto(40), texto: texto(120) }))
      .min(1)
      .max(4),
  }),
  "inicio.vip.titulo": z.object({ texto: texto(60) }),
  "inicio.vip.bajada": z.object({ texto: texto(260) }),
  "inicio.final.titulo": z.object({ texto: texto(70) }),
  "pie.lema": z.object({ texto: texto(100) }),
  "legal.privacidad": paginaLegal,
  "legal.terminos": paginaLegal,
  "legal.reembolsos": paginaLegal,
} satisfies { [K in ClaveContenido]: z.ZodType<ContenidoTienda[K]> };

export const CLAVES_CONTENIDO = Object.keys(ESQUEMAS_CONTENIDO) as ClaveContenido[];
