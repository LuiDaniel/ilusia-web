import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { campanaProductos, campanas } from "../../db/esquema";
import type { EntradaCampana } from "./esquemas";

export type CampanaAdmin = EntradaCampana & { id: string };

type Fila = typeof campanas.$inferSelect;

const aAdmin = (c: Fila, productos: string[]): CampanaAdmin => ({
  id: c.id,
  nombre: c.nombre,
  slug: c.slug,
  fechaEventoMs: c.fechaEvento.getTime(),
  mostrarDesdeMs: c.mostrarDesde.getTime(),
  textoBanner: c.textoBanner,
  ctaTexto: c.ctaTexto,
  ctaUrl: c.ctaUrl,
  activa: c.activa,
  productos,
});

/** Todas las campañas (también las apagadas), la fiesta más lejana primero. */
export async function listarCampanasAdmin(): Promise<CampanaAdmin[]> {
  const bd = obtenerBd();
  const [filas, relaciones] = await Promise.all([
    bd.select().from(campanas).orderBy(desc(campanas.fechaEvento)),
    bd
      .select({ campanaId: campanaProductos.campanaId, productoId: campanaProductos.productoId })
      .from(campanaProductos)
      .orderBy(asc(campanaProductos.orden)),
  ]);
  return filas.map((c) =>
    aAdmin(
      c,
      relaciones.filter((r) => r.campanaId === c.id).map((r) => r.productoId),
    ),
  );
}

export async function obtenerCampanaAdmin(id: string): Promise<CampanaAdmin | null> {
  const bd = obtenerBd();
  const [fila] = await bd.select().from(campanas).where(eq(campanas.id, id)).limit(1);
  if (!fila) return null;
  const relaciones = await bd
    .select({ productoId: campanaProductos.productoId })
    .from(campanaProductos)
    .where(eq(campanaProductos.campanaId, id))
    .orderBy(asc(campanaProductos.orden));
  return aAdmin(
    fila,
    relaciones.map((r) => r.productoId),
  );
}
