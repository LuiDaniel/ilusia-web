import "server-only";
import { and, asc, count, eq, isNull } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { categorias, productoCategorias, productos } from "../../db/esquema";

export type CategoriaAdmin = {
  id: string;
  slug: string;
  nombre: string;
  orden: number;
  activa: boolean;
  /** Productos (no archivados) que la usan. */
  productos: number;
};

/** Todas las categorías (también las apagadas) en el orden de los chips. */
export async function listarCategoriasAdmin(): Promise<CategoriaAdmin[]> {
  const bd = obtenerBd();
  const filas = await bd
    .select()
    .from(categorias)
    .orderBy(asc(categorias.orden), asc(categorias.nombre));
  const usos = await bd
    .select({ categoriaId: productoCategorias.categoriaId, n: count() })
    .from(productoCategorias)
    .innerJoin(productos, eq(productos.id, productoCategorias.productoId))
    .where(and(isNull(productos.archivadoEn)))
    .groupBy(productoCategorias.categoriaId);
  const porId = new Map(usos.map((u) => [u.categoriaId, u.n]));

  return filas.map((c) => ({
    id: c.id,
    slug: c.slug,
    nombre: c.nombre,
    orden: c.orden,
    activa: c.activa,
    productos: porId.get(c.id) ?? 0,
  }));
}
