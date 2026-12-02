import "server-only";
import type { BatchItem } from "drizzle-orm/batch";
import { type Bd, obtenerBd } from "../../db/cliente";
import { auditoria } from "../../db/esquema";
import type { Cambios } from "../../lib/diferencias";

/**
 * Toda acción del panel deja una fila en `auditoria` (docs/arquitectura.md §2.6, regla 3).
 * Se guarda en el MISMO lote que el cambio (D1 ejecuta un lote como una sola transacción),
 * así nunca queda un cambio sin su registro ni un registro sin su cambio.
 */

export type EntradaAuditoria = {
  actor: string;
  /** Por ejemplo `producto.actualizar`, `categoria.crear`. */
  accion: string;
  entidad: string;
  entidadId: string | null;
  cambios: Cambios | null;
};

/** La consulta de auditoría, lista para sumarla a un lote. */
export function consultaAuditoria(bd: Bd, entrada: EntradaAuditoria): BatchItem<"sqlite"> {
  return bd.insert(auditoria).values({
    actor: entrada.actor,
    accion: entrada.accion,
    entidad: entrada.entidad,
    entidadId: entrada.entidadId,
    cambios: entrada.cambios,
  });
}

/**
 * Ejecuta varias consultas como una sola transacción de D1. Si una falla, ninguna se aplica.
 * `lote` no puede estar vacío.
 */
export async function ejecutarLote(bd: Bd, lote: BatchItem<"sqlite">[]): Promise<void> {
  const [primera, ...resto] = lote;
  if (!primera) return;
  await bd.batch([primera, ...resto]);
}

/** Atajo: obtiene la base de datos del Worker actual. */
export const baseDeDatos = (): Bd => obtenerBd();
