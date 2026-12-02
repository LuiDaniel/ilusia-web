import type { ProductoParaInsignia } from "../../lib/insignias";

export type NivelClave = "basico" | "plus" | "vip";

export type FilaProducto = {
  id: string;
  slug: string;
  vistaPrevia: string;
  nombre: string;
  descripcionCorta: string;
  descripcion: string;
  destacado: boolean;
  insigniaManual: string | null;
  nuevoHastaMs: number | null;
  orden: number;
  ventas30d: number;
  seoTitulo: string | null;
  seoDescripcion: string | null;
};

export type FilaPrecio = {
  productoId: string;
  nivel: NivelClave;
  precioCentimos: number;
  precioAntesCentimos: number | null;
  activo: boolean;
};

export type FilaCategoriaDeProducto = { productoId: string; categoriaSlug: string };

export type PrecioNivel = { centimos: number; antesCentimos: number | null };

/** Un producto listo para mostrar en la tienda. Solo datos simples (se guarda en caché). */
export type ProductoTienda = FilaProducto & {
  categorias: string[];
  precios: Partial<Record<NivelClave, PrecioNivel>>;
  /** El precio activo más bajo del producto, o null si no tiene ninguno. */
  desdeCentimos: number | null;
};

export function paraInsignia(p: ProductoTienda): ProductoParaInsignia {
  return {
    id: p.id,
    insigniaManual: p.insigniaManual,
    nuevoHastaMs: p.nuevoHastaMs,
    ventas30d: p.ventas30d,
  };
}

/** Junta productos con sus precios activos y sus categorías. Orden: `orden` y luego nombre. */
export function construirProductos(
  productos: readonly FilaProducto[],
  precios: readonly FilaPrecio[],
  categorias: readonly FilaCategoriaDeProducto[],
): ProductoTienda[] {
  return [...productos]
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es"))
    .map((producto) => {
      const susPrecios: ProductoTienda["precios"] = {};
      for (const precio of precios) {
        if (precio.productoId !== producto.id || !precio.activo) continue;
        susPrecios[precio.nivel] = {
          centimos: precio.precioCentimos,
          antesCentimos: precio.precioAntesCentimos,
        };
      }
      const montos = Object.values(susPrecios).map((p) => p.centimos);
      return {
        ...producto,
        categorias: categorias
          .filter((c) => c.productoId === producto.id)
          .map((c) => c.categoriaSlug),
        precios: susPrecios,
        desdeCentimos: montos.length > 0 ? Math.min(...montos) : null,
      };
    });
}
