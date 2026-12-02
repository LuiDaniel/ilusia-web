import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, type SQL, sql } from "drizzle-orm";
import {
  clientes,
  niveles,
  pagos,
  pedidos,
  productoPrecios,
  productos,
  regalos,
} from "../../db/esquema";
import { patronLike } from "../../lib/busqueda";
import { calcularPagina, type Pagina } from "../../lib/paginacion";
import { ESTADOS_PEDIDO, type EstadoPedido, leerNumeroPedido } from "../../lib/pedidos";
import { baseDeDatos } from "../comun/auditoria";

export type FiltrosPedidos = {
  estado?: string;
  busqueda?: string;
  /** Id del cliente (desde Clientes): así su WhatsApp no viaja en la dirección. */
  cliente?: string;
  pagina: number;
};

export type PedidoDeLista = {
  id: string;
  numero: number;
  estado: EstadoPedido;
  cliente: string;
  producto: string;
  nivel: string;
  totalCentimos: number;
  creadoEnMs: number;
  vencePagoEnMs: number;
};

/** Pedidos del panel, del más nuevo al más antiguo, con filtro por estado y búsqueda. */
export async function listarPedidosAdmin(
  filtros: FiltrosPedidos,
): Promise<{ filas: PedidoDeLista[]; pagina: Pagina }> {
  const bd = baseDeDatos();
  const condiciones: SQL[] = [];
  const estado = ESTADOS_PEDIDO.find((e) => e === filtros.estado);
  if (estado) condiciones.push(eq(pedidos.estado, estado));
  if (filtros.cliente) condiciones.push(eq(pedidos.clienteId, filtros.cliente));

  const texto = filtros.busqueda?.trim();
  if (texto) {
    const numero = leerNumeroPedido(texto);
    const patron = patronLike(texto);
    const digitos = texto.replace(/\D/g, "");
    const porTexto = sql`(${clientes.nombre} LIKE ${patron} ESCAPE '\\'${
      digitos.length >= 6 ? sql` OR ${clientes.whatsapp} LIKE ${`%${digitos}%`}` : sql``
    }${numero !== null ? sql` OR ${pedidos.numero} = ${numero}` : sql``})`;
    condiciones.push(porTexto);
  }
  const donde = condiciones.length > 0 ? and(...condiciones) : undefined;

  const [{ total } = { total: 0 }] = await bd
    .select({ total: count() })
    .from(pedidos)
    .innerJoin(clientes, eq(clientes.id, pedidos.clienteId))
    .where(donde);
  const pagina = calcularPagina(total, filtros.pagina);

  const filas = await bd
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      estado: pedidos.estado,
      cliente: clientes.nombre,
      producto: productos.nombre,
      nivel: niveles.nombre,
      totalCentimos: pedidos.totalCentimos,
      creadoEn: pedidos.creadoEn,
      vencePagoEn: pedidos.vencePagoEn,
    })
    .from(pedidos)
    .innerJoin(clientes, eq(clientes.id, pedidos.clienteId))
    .innerJoin(productos, eq(productos.id, pedidos.productoId))
    .innerJoin(niveles, eq(niveles.clave, pedidos.nivel))
    .where(donde)
    .orderBy(desc(pedidos.numero))
    .limit(pagina.limite)
    .offset(pagina.desplazamiento);

  return {
    filas: filas.map(({ creadoEn, vencePagoEn, ...f }) => ({
      ...f,
      creadoEnMs: creadoEn.getTime(),
      vencePagoEnMs: vencePagoEn.getTime(),
    })),
    pagina,
  };
}

export type PagoDePedido = {
  id: string;
  metodo: string;
  montoCentimos: number;
  estado: string;
  referencia: string | null;
  registradoPor: string;
  creadoEnMs: number;
};

export type PedidoDetalle = PedidoDeLista & {
  clienteId: string;
  whatsapp: string;
  productoId: string;
  nivelClave: string;
  nombrePara: string | null;
  notasInternas: string | null;
  pagadoEnMs: number | null;
  canceladoEnMs: number | null;
  tieneLinkEdicion: boolean;
  pagos: PagoDePedido[];
  regalo: { codigo: string; estado: string; vecesAbierto: number; venceEnMs: number | null } | null;
};

/** Todo lo de un pedido para su pantalla de detalle. */
export async function obtenerPedidoAdmin(id: string): Promise<PedidoDetalle | null> {
  const bd = baseDeDatos();
  const [p] = await bd
    .select({
      id: pedidos.id,
      numero: pedidos.numero,
      estado: pedidos.estado,
      cliente: clientes.nombre,
      clienteId: clientes.id,
      whatsapp: clientes.whatsapp,
      producto: productos.nombre,
      productoId: productos.id,
      nivel: niveles.nombre,
      nivelClave: pedidos.nivel,
      totalCentimos: pedidos.totalCentimos,
      nombrePara: pedidos.nombrePara,
      notasInternas: pedidos.notasInternas,
      tokenEdicionHash: pedidos.tokenEdicionHash,
      creadoEn: pedidos.creadoEn,
      vencePagoEn: pedidos.vencePagoEn,
      pagadoEn: pedidos.pagadoEn,
      canceladoEn: pedidos.canceladoEn,
    })
    .from(pedidos)
    .innerJoin(clientes, eq(clientes.id, pedidos.clienteId))
    .innerJoin(productos, eq(productos.id, pedidos.productoId))
    .innerJoin(niveles, eq(niveles.clave, pedidos.nivel))
    .where(eq(pedidos.id, id))
    .limit(1);
  if (!p) return null;

  const [filasPagos, [regalo]] = await Promise.all([
    bd.select().from(pagos).where(eq(pagos.pedidoId, id)).orderBy(asc(pagos.creadoEn)),
    bd
      .select({
        codigo: regalos.codigo,
        estado: regalos.estado,
        vecesAbierto: regalos.vecesAbierto,
        venceEn: regalos.venceEn,
      })
      .from(regalos)
      .where(eq(regalos.pedidoId, id))
      .limit(1),
  ]);

  const { tokenEdicionHash, creadoEn, vencePagoEn, pagadoEn, canceladoEn, ...resto } = p;
  return {
    ...resto,
    creadoEnMs: creadoEn.getTime(),
    vencePagoEnMs: vencePagoEn.getTime(),
    pagadoEnMs: pagadoEn?.getTime() ?? null,
    canceladoEnMs: canceladoEn?.getTime() ?? null,
    tieneLinkEdicion: tokenEdicionHash !== null,
    pagos: filasPagos.map((g) => ({
      id: g.id,
      metodo: g.metodo,
      montoCentimos: g.montoCentimos,
      estado: g.estado,
      referencia: g.referencia,
      registradoPor: g.registradoPor,
      creadoEnMs: g.creadoEn.getTime(),
    })),
    regalo: regalo
      ? {
          codigo: regalo.codigo,
          estado: regalo.estado,
          vecesAbierto: regalo.vecesAbierto,
          venceEnMs: regalo.venceEn?.getTime() ?? null,
        }
      : null,
  };
}

/** Cuántos pedidos esperan que se confirme su pago (contador del menú y del resumen). */
export async function contarPorConfirmar(): Promise<number> {
  const bd = baseDeDatos();
  const [{ total } = { total: 0 }] = await bd
    .select({ total: count() })
    .from(pedidos)
    .where(and(eq(pedidos.estado, "pendiente_pago"), sql`${pedidos.vencePagoEn} > ${Date.now()}`));
  return total;
}

/** Productos que se pueden vender a mano, con los planes que ofrecen. */
export async function listarProductosVendibles(): Promise<
  { id: string; nombre: string; niveles: string[] }[]
> {
  const bd = baseDeDatos();
  const filas = await bd
    .select({ id: productos.id, nombre: productos.nombre })
    .from(productos)
    .where(and(eq(productos.estado, "activo"), isNull(productos.archivadoEn)))
    .orderBy(asc(productos.orden), asc(productos.nombre));
  if (filas.length === 0) return [];
  const precios = await bd
    .select({ productoId: productoPrecios.productoId, nivel: productoPrecios.nivel })
    .from(productoPrecios)
    .where(
      and(
        inArray(
          productoPrecios.productoId,
          filas.map((f) => f.id),
        ),
        eq(productoPrecios.activo, true),
      ),
    );
  return filas.map((f) => ({
    ...f,
    niveles: precios.filter((p) => p.productoId === f.id && p.nivel !== "vip").map((p) => p.nivel),
  }));
}
