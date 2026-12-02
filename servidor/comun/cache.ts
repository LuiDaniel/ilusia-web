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

/**
 * Respaldo de los DATOS por si alguna revalidación por etiqueta falla. Los datos solo cambian
 * desde el panel (que revalida sus etiquetas), así que basta con un día. Lo que depende de la
 * hora (campañas, anuncios programados, insignias) se calcula al armar la PÁGINA, que se
 * renueva cada hora (ver las páginas de app/(tienda) y docs/arquitectura.md, decisión 21).
 * Cada renovación escribe en KV, y el plan gratis permite 1 000 escrituras al día.
 */
const SEGUNDOS_RESPALDO = 86_400;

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

/**
 * Vence YA las etiquetas indicadas: la siguiente visita arma la página de nuevo con los datos
 * nuevos. Con "max" se serviría una vez más la copia anterior (por ejemplo, la ficha de un
 * producto recién archivado). `{ expire: 0 }` sirve tanto en Server Actions como en crons.
 */
export function revalidarEtiquetas(etiquetas: readonly string[]): void {
  for (const etiqueta of etiquetas) revalidateTag(etiqueta, { expire: 0 });
}
