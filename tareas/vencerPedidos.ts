/**
 * Tarea programada (cron, cada hora): cancela los pedidos que no se pagaron a tiempo y marca
 * como vencidos los regalos Básico cuya vigencia terminó (docs/base-de-datos.md §8.9).
 *
 * Corre FUERA de Next.js (manejador `scheduled` de custom-worker.ts): por eso no importa
 * `servidor/` ni `db/cliente.ts` (llevan "server-only") y recibe la base D1 como argumento.
 */
import { and, eq, inArray, isNotNull, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as esquema from "../db/esquema";

const { auditoria, pedidos, regalos } = esquema;

/** Tope por corrida: si hubiera más, la siguiente hora sigue (cuida el CPU del Worker). */
const MAXIMO_POR_CORRIDA = 200;

export type ResultadoVencimientos = { pedidosCancelados: number; regalosVencidos: number };

export async function vencerPendientes(
  d1: D1Database,
  ahoraMs: number,
): Promise<ResultadoVencimientos> {
  const bd = drizzle(d1, { schema: esquema });
  const ahora = new Date(ahoraMs);

  const candidatos = await bd
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(and(eq(pedidos.estado, "pendiente_pago"), lte(pedidos.vencePagoEn, ahora)))
    .limit(MAXIMO_POR_CORRIDA);

  let cancelados: { id: string }[] = [];
  if (candidatos.length > 0) {
    // La condición de estado se repite: si el administrador confirmó el pago justo ahora, gana él.
    // Solo se audita lo que de verdad cambió (lo que devuelve el UPDATE).
    cancelados = await bd
      .update(pedidos)
      .set({ estado: "cancelado", canceladoEn: ahora })
      .where(
        and(
          inArray(
            pedidos.id,
            candidatos.map((p) => p.id),
          ),
          eq(pedidos.estado, "pendiente_pago"),
        ),
      )
      .returning({ id: pedidos.id });
    if (cancelados.length > 0) {
      await bd.insert(auditoria).values(
        cancelados.map((p) => ({
          actor: "sistema",
          accion: "pedido.vencer",
          entidad: "pedido",
          entidadId: p.id,
          cambios: { antes: { estado: "pendiente_pago" }, despues: { estado: "cancelado" } },
        })),
      );
    }
  }

  const regalosVencidos = await bd
    .update(regalos)
    .set({ estado: "vencido" })
    .where(
      and(eq(regalos.estado, "publicado"), isNotNull(regalos.venceEn), lte(regalos.venceEn, ahora)),
    )
    .returning({ id: regalos.id });

  return { pedidosCancelados: cancelados.length, regalosVencidos: regalosVencidos.length };
}
