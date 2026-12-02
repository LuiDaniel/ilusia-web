import "server-only";
import { obtenerBd } from "../../db/cliente";
import { contenido } from "../../db/esquema";
import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { cachear, ETIQUETAS } from "../comun/cache";
import { interpretarContenido } from "./interpretar";

/** Todos los textos editables de la tienda, validados (con respaldo si alguno falla). */
export function obtenerContenido(): Promise<ContenidoTienda> {
  return cachear(["contenido", "tienda"], [ETIQUETAS.contenido], async () => {
    const bd = obtenerBd();
    const filas = await bd
      .select({ clave: contenido.clave, valor: contenido.valor })
      .from(contenido);
    return interpretarContenido(filas, (mensaje) => console.warn(mensaje));
  });
}
