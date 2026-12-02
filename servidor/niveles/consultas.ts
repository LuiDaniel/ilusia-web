import "server-only";
import { asc, eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { type BeneficioNivel, niveles } from "../../db/esquema";
import { cachear, ETIQUETAS } from "../comun/cache";

export type NivelTienda = {
  clave: "basico" | "plus" | "vip";
  nombre: string;
  bajada: string;
  beneficios: BeneficioNivel[];
  recomendado: boolean;
};

/** Planes activos (Básico, Plus, VIP) en el orden de la sección "Planes". */
export function listarNivelesActivos(): Promise<NivelTienda[]> {
  return cachear(["niveles", "activos"], [ETIQUETAS.niveles], async () => {
    const bd = obtenerBd();
    const filas = await bd
      .select({
        clave: niveles.clave,
        nombre: niveles.nombre,
        bajada: niveles.bajada,
        beneficios: niveles.beneficios,
        recomendado: niveles.recomendado,
      })
      .from(niveles)
      .where(eq(niveles.activo, true))
      .orderBy(asc(niveles.orden));
    return filas;
  });
}
