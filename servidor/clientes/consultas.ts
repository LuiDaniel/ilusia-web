import "server-only";
import { count, desc, eq, max, type SQL, sql } from "drizzle-orm";
import { clientes, pedidos } from "../../db/esquema";
import { patronLike } from "../../lib/busqueda";
import { calcularPagina, type Pagina } from "../../lib/paginacion";
import { baseDeDatos } from "../comun/auditoria";

export type ClienteDeLista = {
  id: string;
  nombre: string;
  whatsapp: string;
  pedidos: number;
  /** Suma de lo pagado (pedidos pagados o publicados). */
  compradoCentimos: number;
  ultimoPedidoMs: number | null;
};

/** Clientes del panel, del que pidió más recientemente al más antiguo, con búsqueda. */
export async function listarClientes(filtros: {
  busqueda?: string;
  pagina: number;
}): Promise<{ filas: ClienteDeLista[]; pagina: Pagina }> {
  const bd = baseDeDatos();
  let donde: SQL | undefined;
  const texto = filtros.busqueda?.trim();
  if (texto) {
    const digitos = texto.replace(/\D/g, "");
    donde = sql`(${clientes.nombre} LIKE ${patronLike(texto)} ESCAPE '\\'${
      digitos.length >= 6 ? sql` OR ${clientes.whatsapp} LIKE ${`%${digitos}%`}` : sql``
    })`;
  }

  const [{ total } = { total: 0 }] = await bd
    .select({ total: count() })
    .from(clientes)
    .where(donde);
  const pagina = calcularPagina(total, filtros.pagina);

  const ultimo = max(pedidos.creadoEn);
  const filas = await bd
    .select({
      id: clientes.id,
      nombre: clientes.nombre,
      whatsapp: clientes.whatsapp,
      pedidos: count(pedidos.id),
      comprado: sql<number>`COALESCE(SUM(CASE WHEN ${pedidos.estado} IN ('pagado', 'publicado') THEN ${pedidos.totalCentimos} END), 0)`,
      ultimo,
    })
    .from(clientes)
    .leftJoin(pedidos, eq(pedidos.clienteId, clientes.id))
    .where(donde)
    .groupBy(clientes.id)
    .orderBy(desc(ultimo), clientes.nombre)
    .limit(pagina.limite)
    .offset(pagina.desplazamiento);

  return {
    filas: filas.map((f) => ({
      id: f.id,
      nombre: f.nombre,
      whatsapp: f.whatsapp,
      pedidos: f.pedidos,
      compradoCentimos: Number(f.comprado),
      ultimoPedidoMs: f.ultimo ? new Date(f.ultimo).getTime() : null,
    })),
    pagina,
  };
}
