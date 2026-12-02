import { z } from "zod";
import { casilla } from "../comun/camposZod";

export const MAXIMO_PREGUNTA = 120;
export const MAXIMO_RESPUESTA = 600;

export const esquemaPregunta = z.object({
  pregunta: z
    .string()
    .trim()
    .min(1, "Escribe la pregunta.")
    .max(MAXIMO_PREGUNTA, `Máximo ${MAXIMO_PREGUNTA} caracteres.`),
  respuesta: z
    .string()
    .trim()
    .min(1, "Escribe la respuesta.")
    .max(MAXIMO_RESPUESTA, `Máximo ${MAXIMO_RESPUESTA} caracteres.`),
  activa: casilla,
});

export type EntradaPregunta = z.infer<typeof esquemaPregunta>;
