import "server-only";
import { asc, eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { campanaProductos, campanas } from "../../db/esquema";
import { cachear, ETIQUETAS } from "../comun/cache";

export type CampanaTienda = {
  id: string;
  nombre: string;
  fechaEventoMs: number;
  mostrarDesdeMs: number;
  activa: boolean;
  textoBanner: string;
  ctaTexto: string;
  ctaUrl: string;
  /** Productos destacados durante la campaña (llevan la insignia de temporada). */
  productoIds: string[];
};

/** Campañas encendidas. Si están visibles hoy lo decide `lib/temporada.ts` al mostrar. */
export function listarCampanasActivas(): Promise<CampanaTienda[]> {
  return cachear(["campanas", "activas"], [ETIQUETAS.campanas, ETIQUETAS.productos], async () => {
    const bd = obtenerBd();
    const filas = await bd
      .select()
      .from(campanas)
      .where(eq(campanas.activa, true))
      .orderBy(asc(campanas.fechaEvento));
    const relaciones = await bd
      .select({ campanaId: campanaProductos.campanaId, productoId: campanaProductos.productoId })
      .from(campanaProductos)
      .orderBy(asc(campanaProductos.orden));

    return filas.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      fechaEventoMs: c.fechaEvento.getTime(),
      mostrarDesdeMs: c.mostrarDesde.getTime(),
      activa: c.activa,
      textoBanner: c.textoBanner,
      ctaTexto: c.ctaTexto,
      ctaUrl: c.ctaUrl,
      productoIds: relaciones.filter((r) => r.campanaId === c.id).map((r) => r.productoId),
    }));
  });
}
