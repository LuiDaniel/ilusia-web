import "server-only";
import { asc, eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { preguntas } from "../../db/esquema";
import { cachear, ETIQUETAS } from "../comun/cache";

export type PreguntaTienda = { id: string; pregunta: string; respuesta: string };

export function listarPreguntasActivas(): Promise<PreguntaTienda[]> {
  return cachear(["preguntas", "activas"], [ETIQUETAS.preguntas], async () => {
    const bd = obtenerBd();
    return bd
      .select({ id: preguntas.id, pregunta: preguntas.pregunta, respuesta: preguntas.respuesta })
      .from(preguntas)
      .where(eq(preguntas.activa, true))
      .orderBy(asc(preguntas.orden));
  });
}
