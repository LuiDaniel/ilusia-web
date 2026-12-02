import { z } from "zod";
import { esSlugValido, generarSlug } from "../../lib/slug";
import { casilla } from "../comun/camposZod";

const MAXIMO_NOMBRE = 40;

export const esquemaCategoria = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(1, "Escribe el nombre de la categoría.")
      .max(MAXIMO_NOMBRE, `Máximo ${MAXIMO_NOMBRE} caracteres.`),
    slug: z.string().trim().max(80, "Máximo 80 caracteres."),
    activa: casilla,
  })
  .transform((v, contexto) => {
    // Sin slug escrito, se genera desde el nombre.
    const slug = v.slug === "" ? generarSlug(v.nombre) : v.slug;
    if (!esSlugValido(slug)) {
      contexto.addIssue({
        code: "custom",
        path: ["slug"],
        message: "Usa solo letras minúsculas sin tilde, números y guiones (ej. mama-y-papa).",
      });
      return z.NEVER;
    }
    return { nombre: v.nombre, slug, activa: v.activa };
  });

export type EntradaCategoria = z.infer<typeof esquemaCategoria>;
