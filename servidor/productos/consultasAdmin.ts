import "server-only";
import { and, asc, count, eq, inArray, isNull, type SQL, sql } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { categorias, productoCategorias, productoPrecios, productos } from "../../db/esquema";
import { patronLike } from "../../lib/busqueda";
import { calcularPagina, type Pagina } from "../../lib/paginacion";
import type { NivelConPrecio } from "./esquemas";
import type { ProductoEditable } from "./formulario";

export type FiltrosProductos = {
  estado?: string;
  busqueda?: string;
  pagina: number;
};

export type ProductoDeLista = {
  id: string;
  slug: string;
  nombre: string;
  estado: string;
  vistaPrevia: string;
  orden: number;
  ventas30d: number;
  destacado: boolean;
  precios: Partial<Record<NivelConPrecio, { centimos: number; activo: boolean }>>;
};

const ESTADOS_FILTRABLES = ["borrador", "activo", "pausado", "archivado"] as const;

/** Productos del panel, con filtros por estado y búsqueda, paginados de 25 en 25. */
export async function listarProductosAdmin(
  filtros: FiltrosProductos,
): Promise<{ filas: ProductoDeLista[]; pagina: Pagina }> {
  const bd = obtenerBd();

  const condiciones: SQL[] = [];
  const estado = ESTADOS_FILTRABLES.find((e) => e === filtros.estado);
  if (estado) condiciones.push(eq(productos.estado, estado));
  else condiciones.push(sql`${productos.estado} != 'archivado'`); // Sin filtro: no se muestran los archivados.
  const texto = filtros.busqueda?.trim();
  if (texto) {
    const patron = patronLike(texto);
    condiciones.push(
      sql`(${productos.nombre} LIKE ${patron} ESCAPE '\\' OR ${productos.slug} LIKE ${patron} ESCAPE '\\')`,
    );
  }
  const donde = and(...condiciones);

  const [{ total } = { total: 0 }] = await bd
    .select({ total: count() })
    .from(productos)
    .where(donde);
  const pagina = calcularPagina(total, filtros.pagina);

  const filas = await bd
    .select({
      id: productos.id,
      slug: productos.slug,
      nombre: productos.nombre,
      estado: productos.estado,
      vistaPrevia: productos.vistaPrevia,
      orden: productos.orden,
      ventas30d: productos.ventas30d,
      destacado: productos.destacado,
    })
    .from(productos)
    .where(donde)
    .orderBy(asc(productos.orden), asc(productos.nombre))
    .limit(pagina.limite)
    .offset(pagina.desplazamiento);

  const precios =
    filas.length === 0
      ? []
      : await bd
          .select()
          .from(productoPrecios)
          .where(
            inArray(
              productoPrecios.productoId,
              filas.map((f) => f.id),
            ),
          );

  return {
    pagina,
    filas: filas.map((fila) => {
      const susPrecios: ProductoDeLista["precios"] = {};
      for (const p of precios) {
        if (p.productoId !== fila.id) continue;
        if (p.nivel === "basico" || p.nivel === "plus") {
          susPrecios[p.nivel] = { centimos: p.precioCentimos, activo: p.activo };
        }
      }
      return { ...fila, precios: susPrecios };
    }),
  };
}

/** Un producto completo para el formulario de edición (cualquier estado). */
export async function obtenerProductoEditable(id: string): Promise<ProductoEditable | null> {
  const bd = obtenerBd();
  const [producto] = await bd.select().from(productos).where(eq(productos.id, id)).limit(1);
  if (!producto) return null;

  const [relaciones, precios] = await Promise.all([
    bd
      .select({ categoriaId: productoCategorias.categoriaId })
      .from(productoCategorias)
      .where(eq(productoCategorias.productoId, id)),
    bd.select().from(productoPrecios).where(eq(productoPrecios.productoId, id)),
  ]);

  return {
    id: producto.id,
    nombre: producto.nombre,
    slug: producto.slug,
    descripcionCorta: producto.descripcionCorta,
    descripcion: producto.descripcion,
    categorias: relaciones.map((r) => r.categoriaId),
    plantilla: producto.plantilla,
    vistaPrevia: producto.vistaPrevia,
    tipo: producto.tipo,
    estado: producto.estado,
    destacado: producto.destacado,
    insigniaManual: producto.insigniaManual,
    nuevoHastaMs: producto.nuevoHasta ? producto.nuevoHasta.getTime() : null,
    seoTitulo: producto.seoTitulo,
    seoDescripcion: producto.seoDescripcion,
    precios: precios.flatMap((p) =>
      p.nivel === "basico" || p.nivel === "plus"
        ? [
            {
              nivel: p.nivel,
              precioCentimos: p.precioCentimos,
              precioAntesCentimos: p.precioAntesCentimos,
              activo: p.activo,
            },
          ]
        : [],
    ),
    activadoEnMs: producto.activadoEn ? producto.activadoEn.getTime() : null,
    archivadoEnMs: producto.archivadoEn ? producto.archivadoEn.getTime() : null,
  };
}

/** Todas las categorías para elegirlas en el formulario (las apagadas se marcan). */
export async function listarCategoriasParaFormulario(): Promise<
  { id: string; nombre: string; activa: boolean }[]
> {
  const bd = obtenerBd();
  return bd
    .select({ id: categorias.id, nombre: categorias.nombre, activa: categorias.activa })
    .from(categorias)
    .orderBy(asc(categorias.orden), asc(categorias.nombre));
}

/** ¿Hay algún producto sin archivar? Sirve para el estado vacío de la lista. */
export async function hayProductos(): Promise<boolean> {
  const bd = obtenerBd();
  const [{ total } = { total: 0 }] = await bd
    .select({ total: count() })
    .from(productos)
    .where(and(isNull(productos.archivadoEn)));
  return total > 0;
}

/** Productos no archivados, para elegirlos en otros formularios (anuncios, campañas). */
export async function listarProductosParaElegir(): Promise<
  { id: string; nombre: string; estado: string }[]
> {
  const bd = obtenerBd();
  return bd
    .select({ id: productos.id, nombre: productos.nombre, estado: productos.estado })
    .from(productos)
    .where(sql`${productos.estado} != 'archivado'`)
    .orderBy(asc(productos.orden), asc(productos.nombre));
}
