import "server-only";
import { and, count, desc, eq, gte, inArray, isNotNull, sql, sum } from "drizzle-orm";
import { pedidos, productos } from "../../db/esquema";
import { iniciosDePeriodoLima } from "../../lib/fechas";
import type { EstadoPedido } from "../../lib/pedidos";
import { baseDeDatos } from "../comun/auditoria";

/** Un pedido cuenta como venta si se pagó y no se devolvió el dinero. */
const VENDIDOS: EstadoPedido[] = ["pagado", "publicado"];

export type Periodo = { pedidos: number; totalCentimos: number };
export type VentasResumen = {
  hoy: Periodo;
  semana: Periodo;
  mes: Periodo;
  masVendidos: { producto: string; pedidos: number }[];
};

/** Ventas de hoy, de la semana y del mes (hora de Lima) y los más vendidos del mes. */
export async function obtenerVentas(ahoraMs: number): Promise<VentasResumen> {
  const bd = baseDeDatos();
  const inicios = iniciosDePeriodoLima(ahoraMs);
  const vendidoDesde = (desde: number) =>
    and(
      inArray(pedidos.estado, VENDIDOS),
      isNotNull(pedidos.pagadoEn),
      gte(pedidos.pagadoEn, new Date(desde)),
    );

  const periodo = async (desde: number): Promise<Periodo> => {
    const [fila] = await bd
      .select({ pedidos: count(), total: sum(pedidos.totalCentimos) })
      .from(pedidos)
      .where(vendidoDesde(desde));
    return { pedidos: fila?.pedidos ?? 0, totalCentimos: Number(fila?.total ?? 0) };
  };

  const [hoy, semana, mes, masVendidos] = await Promise.all([
    periodo(inicios.hoy),
    periodo(inicios.semana),
    periodo(inicios.mes),
    bd
      .select({ producto: productos.nombre, pedidos: count() })
      .from(pedidos)
      .innerJoin(productos, eq(productos.id, pedidos.productoId))
      .where(vendidoDesde(inicios.mes))
      .groupBy(productos.id)
      .orderBy(desc(count()), sql`${productos.nombre}`)
      .limit(5),
  ]);
  return { hoy, semana, mes, masVendidos };
}
