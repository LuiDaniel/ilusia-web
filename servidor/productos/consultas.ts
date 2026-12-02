import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { categorias, productoCategorias, productoPrecios, productos } from "../../db/esquema";
import { cachear, ETIQUETAS, etiquetaProducto } from "../comun/cache";
import {
  construirProductos,
  type FilaCategoriaDeProducto,
  type FilaPrecio,
  type FilaProducto,
  type ProductoTienda,
} from "./mapeo";

export type CategoriaTienda = { id: string; slug: string; nombre: string };

const soloActivos = and(eq(productos.estado, "activo"), isNull(productos.archivadoEn));

async function leerProductosActivos(filtroSlug?: string): Promise<ProductoTienda[]> {
  const bd = obtenerBd();
  const condicion = filtroSlug ? and(soloActivos, eq(productos.slug, filtroSlug)) : soloActivos;

  const filas = await bd
    .select({
      id: productos.id,
      slug: productos.slug,
      vistaPrevia: productos.vistaPrevia,
      nombre: productos.nombre,
      descripcionCorta: productos.descripcionCorta,
      descripcion: productos.descripcion,
      destacado: productos.destacado,
      insigniaManual: productos.insigniaManual,
      nuevoHasta: productos.nuevoHasta,
      orden: productos.orden,
      ventas30d: productos.ventas30d,
      seoTitulo: productos.seoTitulo,
      seoDescripcion: productos.seoDescripcion,
    })
    .from(productos)
    .where(condicion)
    .orderBy(asc(productos.orden), asc(productos.nombre));

  if (filas.length === 0) return [];
  const ids = filas.map((f) => f.id);

  const precios = await bd
    .select({
      productoId: productoPrecios.productoId,
      nivel: productoPrecios.nivel,
      precioCentimos: productoPrecios.precioCentimos,
      precioAntesCentimos: productoPrecios.precioAntesCentimos,
      activo: productoPrecios.activo,
    })
    .from(productoPrecios)
    .where(inArray(productoPrecios.productoId, ids));

  const relaciones = await bd
    .select({ productoId: productoCategorias.productoId, categoriaSlug: categorias.slug })
    .from(productoCategorias)
    .innerJoin(categorias, eq(categorias.id, productoCategorias.categoriaId))
    .where(and(inArray(productoCategorias.productoId, ids), eq(categorias.activa, true)))
    .orderBy(asc(categorias.orden));

  const filasProducto: FilaProducto[] = filas.map(({ nuevoHasta, ...resto }) => ({
    ...resto,
    nuevoHastaMs: nuevoHasta ? nuevoHasta.getTime() : null,
  }));
  const filasPrecio: FilaPrecio[] = precios;
  const filasCategoria: FilaCategoriaDeProducto[] = relaciones;

  return construirProductos(filasProducto, filasPrecio, filasCategoria);
}

/** Productos `activo` de la tienda, ordenados como el catálogo. */
export function listarProductosActivos(): Promise<ProductoTienda[]> {
  return cachear(["productos", "activos"], [ETIQUETAS.productos], () => leerProductosActivos());
}

/** Un producto activo por su slug, o null si no existe o no está activo. */
export function obtenerProductoActivo(slug: string): Promise<ProductoTienda | null> {
  return cachear(
    ["productos", "slug", slug],
    [ETIQUETAS.productos, etiquetaProducto(slug)],
    async () => (await leerProductosActivos(slug))[0] ?? null,
  );
}

/** Categorías activas en el orden de los chips de filtro. */
export function listarCategoriasActivas(): Promise<CategoriaTienda[]> {
  return cachear(["categorias", "activas"], [ETIQUETAS.categorias], async () => {
    const bd = obtenerBd();
    return bd
      .select({ id: categorias.id, slug: categorias.slug, nombre: categorias.nombre })
      .from(categorias)
      .where(eq(categorias.activa, true))
      .orderBy(asc(categorias.orden));
  });
}
