import { z } from "zod";
import { ESTADOS_PRODUCTO, TIPOS_PRODUCTO } from "../../db/esquema/catalogo";
import { solesACentimos } from "../../lib/dinero";
import { fechaLimaAMs } from "../../lib/fechas";
import { esSlugValido, generarSlug } from "../../lib/slug";
import { esClaveVistaPrevia } from "../../lib/vistasPrevias";
import { esPlantilla } from "../../plantillas";
import { casilla, listaDeTextos } from "../comun/camposZod";
import { erroresDe } from "../comun/formularios";

export const MAXIMO_DESCRIPCION_CORTA = 80;
export const MAXIMO_DESCRIPCION = 1200;
export const MAXIMO_INSIGNIA_MANUAL = 24;

/** Niveles que se pueden poner a la venta por producto (el VIP es a medida, sin precio por producto). */
export const NIVELES_CON_PRECIO = ["basico", "plus"] as const;
export type NivelConPrecio = (typeof NIVELES_CON_PRECIO)[number];

const textoOpcional = (maximo: number) =>
  z.string().trim().max(maximo, `Máximo ${maximo} caracteres.`);

/** Los campos del formulario, ya con el tipo correcto pero todavía sin las reglas entre campos. */
const esquemaCampos = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre del producto.")
    .max(80, "Máximo 80 caracteres."),
  slug: z.string().trim().max(80, "Máximo 80 caracteres."),
  descripcion_corta: textoOpcional(MAXIMO_DESCRIPCION_CORTA),
  descripcion: textoOpcional(MAXIMO_DESCRIPCION),
  categorias: listaDeTextos,
  plantilla: z.string().refine(esPlantilla, "Elige una plantilla de la lista."),
  vista_previa: z.string().refine(esClaveVistaPrevia, "Elige una mini demo de la lista."),
  tipo: z.enum(TIPOS_PRODUCTO, "Elige el tipo."),
  estado: z.enum(ESTADOS_PRODUCTO, "Elige el estado."),
  destacado: casilla,
  insignia_manual: textoOpcional(MAXIMO_INSIGNIA_MANUAL),
  nuevo_hasta: z.string().trim(),
  seo_titulo: textoOpcional(70),
  seo_descripcion: textoOpcional(160),
  precio_basico: z.string().trim(),
  antes_basico: z.string().trim(),
  activo_basico: casilla,
  precio_plus: z.string().trim(),
  antes_plus: z.string().trim(),
  activo_plus: casilla,
});

export type PrecioEntrada = {
  nivel: NivelConPrecio;
  precioCentimos: number;
  precioAntesCentimos: number | null;
  activo: boolean;
};

export type EntradaProducto = {
  nombre: string;
  slug: string;
  descripcionCorta: string;
  descripcion: string;
  /** Ids de las categorías elegidas. */
  categorias: string[];
  plantilla: string;
  vistaPrevia: string;
  tipo: (typeof TIPOS_PRODUCTO)[number];
  estado: (typeof ESTADOS_PRODUCTO)[number];
  destacado: boolean;
  insigniaManual: string | null;
  nuevoHastaMs: number | null;
  seoTitulo: string | null;
  seoDescripcion: string | null;
  precios: PrecioEntrada[];
};

export type ResultadoProducto =
  | { ok: true; datos: EntradaProducto }
  | { ok: false; errores: Record<string, string> };

const vacioANulo = (texto: string) => (texto === "" ? null : texto);

/**
 * Valida el formulario de producto: tipos con Zod y reglas entre campos
 * (docs/panel-admin.md, "Validaciones"): un producto ACTIVO necesita al menos un precio activo,
 * una categoría y la descripción corta.
 */
export function interpretarProducto(
  valores: Record<string, string | string[]>,
  /** Ids de categorías que existen (para rechazar ids inventados). */
  idsCategoriasValidos: ReadonlySet<string>,
): ResultadoProducto {
  const analisis = esquemaCampos.safeParse(valores);
  if (!analisis.success) return { ok: false, errores: erroresDe(analisis.error) };
  const c = analisis.data;
  const errores: Record<string, string> = {};

  const slug = c.slug === "" ? generarSlug(c.nombre) : c.slug;
  if (!esSlugValido(slug)) {
    errores.slug =
      "Usa solo letras minúsculas sin tilde, números y guiones (ej. flores-amarillas).";
  }

  if (c.categorias.some((id) => !idsCategoriasValidos.has(id))) {
    errores.categorias = "Alguna categoría elegida ya no existe. Recarga la página.";
  }

  const precios: PrecioEntrada[] = [];
  for (const nivel of NIVELES_CON_PRECIO) {
    const textoPrecio = c[`precio_${nivel}`];
    const textoAntes = c[`antes_${nivel}`];
    const activo = c[`activo_${nivel}`];

    if (textoPrecio === "") {
      if (activo) errores[`precio_${nivel}`] = "Escribe el precio o desmarca «Ofrecer este plan».";
      continue;
    }
    const centimos = solesACentimos(textoPrecio);
    if (centimos === null || centimos <= 0) {
      errores[`precio_${nivel}`] = "Escribe un monto en soles, por ejemplo 12.50.";
      continue;
    }

    let antes: number | null = null;
    if (textoAntes !== "") {
      antes = solesACentimos(textoAntes);
      if (antes === null)
        errores[`antes_${nivel}`] = "Escribe un monto en soles, por ejemplo 18.00.";
      else if (antes <= centimos)
        errores[`antes_${nivel}`] = "El precio de antes debe ser mayor que el precio actual.";
    }
    precios.push({ nivel, precioCentimos: centimos, precioAntesCentimos: antes, activo });
  }

  let nuevoHastaMs: number | null = null;
  if (c.nuevo_hasta !== "") {
    nuevoHastaMs = fechaLimaAMs(c.nuevo_hasta);
    if (nuevoHastaMs === null) errores.nuevo_hasta = "Elige una fecha válida.";
  }

  if (c.estado === "activo") {
    if (!precios.some((p) => p.activo) && !errores.precio_basico && !errores.precio_plus) {
      errores.precio_basico = "Un producto activo necesita al menos un precio activo.";
    }
    if (c.categorias.length === 0 && !errores.categorias) {
      errores.categorias = "Un producto activo necesita al menos una categoría.";
    }
    if (c.descripcion_corta === "") {
      errores.descripcion_corta = "Un producto activo necesita la descripción corta.";
    }
  }

  if (Object.keys(errores).length > 0) return { ok: false, errores };

  return {
    ok: true,
    datos: {
      nombre: c.nombre,
      slug,
      descripcionCorta: c.descripcion_corta,
      descripcion: c.descripcion,
      categorias: c.categorias,
      plantilla: c.plantilla,
      vistaPrevia: c.vista_previa,
      tipo: c.tipo,
      estado: c.estado,
      destacado: c.destacado,
      insigniaManual: vacioANulo(c.insignia_manual),
      nuevoHastaMs,
      seoTitulo: vacioANulo(c.seo_titulo),
      seoDescripcion: vacioANulo(c.seo_descripcion),
      precios,
    },
  };
}
