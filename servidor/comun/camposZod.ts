import { z } from "zod";
import { comoLista, marcada } from "./formularios";

// Respaldo: cualquier mensaje de validación que no tenga texto propio sale en español.
z.config(z.locales.es());

/**
 * Casillas y listas de formularios. Una casilla sin marcar NO llega en el formulario, así que
 * la clave puede faltar: por eso `.optional()` (en Zod 4, `z.undefined()` dentro de un `union`
 * no vuelve opcional a la clave).
 */
const entradaDeFormulario = z.union([z.string(), z.array(z.string())]).optional();

/** Una casilla de verificación: true si llegó marcada ("on"). */
export const casilla = entradaDeFormulario.transform((v) => marcada(v));

/** Varias casillas con el mismo nombre (o ninguna): siempre una lista de textos. */
export const listaDeTextos = entradaDeFormulario.transform((v) => comoLista(v));
