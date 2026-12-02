import "server-only";
import { and, count, desc, gte, lt, type SQL, sql } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { auditoria } from "../../db/esquema";
import { patronLike } from "../../lib/busqueda";
import type { Cambios } from "../../lib/diferencias";
import { fechaLimaAMs, sumarDias } from "../../lib/fechas";
import { calcularPagina, type Pagina } from "../../lib/paginacion";

export type FiltrosActividad = {
  /** Parte del correo de quien hizo el cambio. */
  actor?: string;
  /** Parte de la acción (por ejemplo `producto.` o `crear`). */
  accion?: string;
  /** AAAA-MM-DD en hora de Lima, inclusive. */
  desde?: string;
  hasta?: string;
  pagina: number;
};

export type FilaActividad = {
  id: string;
  actor: string;
  accion: string;
  entidad: string;
  entidadId: string | null;
  cambios: Cambios | null;
  creadoEnMs: number;
};

/** Registro de auditoría con filtros por persona, acción y fecha (25 por página). */
export async function listarActividad(
  filtros: FiltrosActividad,
): Promise<{ filas: FilaActividad[]; pagina: Pagina }> {
  const bd = obtenerBd();
  const condiciones: SQL[] = [];

  const actor = filtros.actor?.trim();
  if (actor) condiciones.push(sql`${auditoria.actor} LIKE ${patronLike(actor)} ESCAPE '\\'`);
  const accion = filtros.accion?.trim();
  if (accion) condiciones.push(sql`${auditoria.accion} LIKE ${patronLike(accion)} ESCAPE '\\'`);

  const desdeMs = filtros.desde ? fechaLimaAMs(filtros.desde) : null;
  if (desdeMs !== null) condiciones.push(gte(auditoria.creadoEn, new Date(desdeMs)));
  const hastaMs = filtros.hasta ? fechaLimaAMs(filtros.hasta) : null;
  // «Hasta» incluye todo ese día: se corta en la medianoche siguiente.
  if (hastaMs !== null) condiciones.push(lt(auditoria.creadoEn, new Date(sumarDias(hastaMs, 1))));

  const donde = condiciones.length > 0 ? and(...condiciones) : undefined;
  const [{ total } = { total: 0 }] = await bd
    .select({ total: count() })
    .from(auditoria)
    .where(donde);
  const pagina = calcularPagina(total, filtros.pagina);

  const filas = await bd
    .select()
    .from(auditoria)
    .where(donde)
    .orderBy(desc(auditoria.creadoEn))
    .limit(pagina.limite)
    .offset(pagina.desplazamiento);

  return {
    pagina,
    filas: filas.map((f) => ({
      id: f.id,
      actor: f.actor,
      accion: f.accion,
      entidad: f.entidad,
      entidadId: f.entidadId,
      cambios: f.cambios
        ? { antes: f.cambios.antes ?? {}, despues: f.cambios.despues ?? {} }
        : null,
      creadoEnMs: f.creadoEn.getTime(),
    })),
  };
}
