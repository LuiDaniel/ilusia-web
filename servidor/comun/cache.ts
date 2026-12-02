import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Etiquetas de caché de la tienda (docs/arquitectura.md §2.7).
 * Al guardar algo en el panel se revalida la etiqueta que corresponde.
 */
export const ETIQUETAS = {
  productos: "productos",
  categorias: "categorias",
  campanas: "campanas",
  anuncios: "anuncios",
  contenido: "contenido",
  preguntas: "preguntas",
  niveles: "niveles",
  ajustes: "ajustes",
} as const;

export const etiquetaProducto = (slug: string) => `producto:${slug}`;

/** Respaldo por si alguna revalidación falla: la tienda se refresca sola cada hora. */
const SEGUNDOS_RESPALDO = 3600;

/**
 * Guarda en la caché de datos de Next.js (KV en Cloudflare) el resultado de una consulta.
 * `clave` debe incluir todo lo que cambie el resultado (por ejemplo el slug).
 * El resultado debe ser JSON simple: nada de `Date`, usar milisegundos.
 */
export function cachear<R>(
  clave: readonly string[],
  etiquetas: readonly string[],
  consulta: () => Promise<R>,
): Promise<R> {
  return unstable_cache(consulta, [...clave], {
    tags: [...etiquetas],
    revalidate: SEGUNDOS_RESPALDO,
  })();
}

/** Invalida las etiquetas indicadas; la tienda se regenera en la siguiente visita. */
export function revalidarEtiquetas(etiquetas: readonly string[]): void {
  for (const etiqueta of etiquetas) revalidateTag(etiqueta, "max");
}
