import "server-only";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { anuncios, auditoria, campanas, preguntas, productos } from "../../db/esquema";
import type { Cambios } from "../../lib/diferencias";

export type ResumenAdmin = {
  productosActivos: number;
  productosBorrador: number;
  campanasActivas: number;
  anunciosEncendidos: number;
  preguntasActivas: number;
};

export type ActividadReciente = {
  id: string;
  actor: string;
  accion: string;
  entidad: string;
  entidadId: string | null;
  cambios: Cambios | null;
  creadoEnMs: number;
};

/** Contadores de la pantalla de inicio del panel. */
export async function obtenerResumen(): Promise<ResumenAdmin> {
  const bd = obtenerBd();
  const contar = async (consulta: PromiseLike<{ n: number }[]>) => (await consulta)[0]?.n ?? 0;

  const [
    productosActivos,
    productosBorrador,
    campanasActivas,
    anunciosEncendidos,
    preguntasActivas,
  ] = await Promise.all([
    contar(
      bd
        .select({ n: count() })
        .from(productos)
        .where(and(eq(productos.estado, "activo"), isNull(productos.archivadoEn))),
    ),
    contar(bd.select({ n: count() }).from(productos).where(eq(productos.estado, "borrador"))),
    contar(bd.select({ n: count() }).from(campanas).where(eq(campanas.activa, true))),
    contar(bd.select({ n: count() }).from(anuncios).where(eq(anuncios.activo, true))),
    contar(bd.select({ n: count() }).from(preguntas).where(eq(preguntas.activa, true))),
  ]);

  return {
    productosActivos,
    productosBorrador,
    campanasActivas,
    anunciosEncendidos,
    preguntasActivas,
  };
}

export async function listarActividadReciente(limite = 8): Promise<ActividadReciente[]> {
  const bd = obtenerBd();
  const filas = await bd.select().from(auditoria).orderBy(desc(auditoria.creadoEn)).limit(limite);
  return filas.map((f) => ({
    id: f.id,
    actor: f.actor,
    accion: f.accion,
    entidad: f.entidad,
    entidadId: f.entidadId,
    cambios: f.cambios ? { antes: f.cambios.antes ?? {}, despues: f.cambios.despues ?? {} } : null,
    creadoEnMs: f.creadoEn.getTime(),
  }));
}
