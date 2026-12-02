import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { pedidos, productos, regalos } from "../../db/esquema";
import { esTokenValido } from "../../lib/codigos";
import { hashToken } from "../../lib/hash";
import type { EstadoPedido } from "../../lib/pedidos";
import { baseDeDatos } from "../comun/auditoria";
import { obtenerPimienta } from "../comun/secretos";

/** Estados del pedido en los que su link de edición funciona. */
const EDITABLES: EstadoPedido[] = ["pagado", "publicado"];

export type RegaloDelEditor = {
  regaloId: string;
  pedidoId: string;
  estadoPedido: EstadoPedido;
  producto: string;
  nivel: string;
  codigo: string;
  plantilla: string;
  estado: "borrador" | "publicado" | "despublicado" | "vencido";
  datos: Record<string, unknown>;
  publicadoEn: Date | null;
  venceEn: Date | null;
  vecesAbierto: number;
  abiertoPrimeraVezEn: Date | null;
};

/**
 * El regalo que corresponde a un link de edición (`/editar/[token]`), o null si el token no
 * existe, fue reemplazado o el pedido ya no está pagado (cancelado, reembolsado).
 * Del token solo se compara su hash (docs/calidad-y-seguridad.md).
 */
export async function regaloPorToken(token: string): Promise<RegaloDelEditor | null> {
  if (!esTokenValido(token)) return null;
  const hash = await hashToken(token, await obtenerPimienta());

  const [fila] = await baseDeDatos()
    .select({
      regaloId: regalos.id,
      pedidoId: pedidos.id,
      estadoPedido: pedidos.estado,
      producto: productos.nombre,
      nivel: pedidos.nivel,
      codigo: regalos.codigo,
      plantilla: regalos.plantilla,
      estado: regalos.estado,
      datos: regalos.datos,
      publicadoEn: regalos.publicadoEn,
      venceEn: regalos.venceEn,
      vecesAbierto: regalos.vecesAbierto,
      abiertoPrimeraVezEn: regalos.abiertoPrimeraVezEn,
    })
    .from(pedidos)
    .innerJoin(regalos, eq(regalos.pedidoId, pedidos.id))
    .innerJoin(productos, eq(productos.id, pedidos.productoId))
    .where(and(eq(pedidos.tokenEdicionHash, hash), inArray(pedidos.estado, EDITABLES)))
    .limit(1);
  return fila ?? null;
}
