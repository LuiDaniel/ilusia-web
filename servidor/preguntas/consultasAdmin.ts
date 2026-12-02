import "server-only";
import { asc } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { preguntas } from "../../db/esquema";

export type PreguntaAdmin = {
  id: string;
  pregunta: string;
  respuesta: string;
  orden: number;
  activa: boolean;
};

/** Todas las preguntas (también las apagadas), en el orden de la tienda. */
export async function listarPreguntasAdmin(): Promise<PreguntaAdmin[]> {
  const bd = obtenerBd();
  return bd
    .select({
      id: preguntas.id,
      pregunta: preguntas.pregunta,
      respuesta: preguntas.respuesta,
      orden: preguntas.orden,
      activa: preguntas.activa,
    })
    .from(preguntas)
    .orderBy(asc(preguntas.orden), asc(preguntas.pregunta));
}
