/**
 * Insignias de las tarjetas. Nunca se muestra un dato inventado: todo sale de datos reales
 * (docs/panel-admin.md, "Insignias automáticas").
 * Prioridad: Manual > Temporada > Más pedido > Nuevo (solo se muestra una).
 */

export type ProductoParaInsignia = {
  id: string;
  insigniaManual: string | null;
  nuevoHastaMs: number | null;
  ventas30d: number;
};

export type Insignia = {
  tipo: "manual" | "temporada" | "mas_pedido" | "nuevo";
  texto: string;
};

export type ContextoInsignias = {
  ahoraMs: number;
  /** Nombre corto de la campaña visible hoy a la que pertenece el producto, si hay. */
  temporada: string | null;
  /** Ids entre los más pedidos (ver `idsMasPedidos`). */
  masPedidos: ReadonlySet<string>;
};

/** Los `cuantos` productos con más ventas en 30 días y al menos `minimoVentas` ventas. */
export function idsMasPedidos(
  productos: readonly ProductoParaInsignia[],
  minimoVentas: number,
  cuantos = 3,
): Set<string> {
  return new Set(
    productos
      .filter((p) => p.ventas30d >= minimoVentas && p.ventas30d > 0)
      .sort((a, b) => b.ventas30d - a.ventas30d || a.id.localeCompare(b.id))
      .slice(0, cuantos)
      .map((p) => p.id),
  );
}

export function calcularInsignia(
  producto: ProductoParaInsignia,
  contexto: ContextoInsignias,
): Insignia | null {
  const manual = producto.insigniaManual?.trim();
  if (manual) return { tipo: "manual", texto: manual };
  if (contexto.temporada) return { tipo: "temporada", texto: contexto.temporada };
  if (contexto.masPedidos.has(producto.id)) return { tipo: "mas_pedido", texto: "Más pedido" };
  if (producto.nuevoHastaMs !== null && contexto.ahoraMs <= producto.nuevoHastaMs) {
    return { tipo: "nuevo", texto: "Nuevo" };
  }
  return null;
}
