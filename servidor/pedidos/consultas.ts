import "server-only";
import { and, eq } from "drizzle-orm";
import { niveles, pedidos, productos } from "../../db/esquema";
import { esTokenValido } from "../../lib/codigos";
import { hashToken } from "../../lib/hash";
import type { EstadoPedido } from "../../lib/pedidos";
import { obtenerAjustes } from "../ajustes/consultas";
import type { DatoDePago } from "../ajustes/interpretar";
import { baseDeDatos } from "../comun/auditoria";
import { obtenerPimienta } from "../comun/secretos";

export type PedidoComprador = {
  numero: number;
  estado: EstadoPedido;
  producto: string;
  nivel: string;
  totalCentimos: number;
  vencePagoEnMs: number;
  pagos: DatoDePago[];
  whatsappTienda: string | null;
};

/**
 * El pedido tal como lo ve quien compró, solo si el token es el suyo. Sin token correcto
 * devuelve null (la página responde 404 y no revela si el número existe).
 * No incluye datos personales: ni nombre ni WhatsApp del cliente.
 */
export async function obtenerPedidoComprador(
  numero: number,
  token: string,
): Promise<PedidoComprador | null> {
  if (!esTokenValido(token)) return null;
  const hash = await hashToken(token, await obtenerPimienta());

  const bd = baseDeDatos();
  const [fila] = await bd
    .select({
      numero: pedidos.numero,
      estado: pedidos.estado,
      producto: productos.nombre,
      nivel: niveles.nombre,
      totalCentimos: pedidos.totalCentimos,
      vencePagoEn: pedidos.vencePagoEn,
    })
    .from(pedidos)
    .innerJoin(productos, eq(productos.id, pedidos.productoId))
    .innerJoin(niveles, eq(niveles.clave, pedidos.nivel))
    .where(and(eq(pedidos.numero, numero), eq(pedidos.tokenAccesoHash, hash)))
    .limit(1);
  if (!fila) return null;

  const ajustes = await obtenerAjustes();
  return {
    numero: fila.numero,
    estado: fila.estado,
    producto: fila.producto,
    nivel: fila.nivel,
    totalCentimos: fila.totalCentimos,
    vencePagoEnMs: fila.vencePagoEn.getTime(),
    pagos: ajustes.pagos,
    whatsappTienda: ajustes.whatsapp,
  };
}
