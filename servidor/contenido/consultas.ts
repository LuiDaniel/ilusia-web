import "server-only";
import { obtenerBd } from "../../db/cliente";
import { contenido } from "../../db/esquema";
import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { cachear, ETIQUETAS } from "../comun/cache";
import { interpretarContenido } from "./interpretar";

/**
 * Todos los textos editables de la tienda, validados (con respaldo si alguno falla).
 * La caché guarda las filas tal cual y se interpretan después: así una clave nueva del código
 * (por ejemplo, las páginas legales) toma su texto inicial aunque la caché sea de antes.
 */
export async function obtenerContenido(): Promise<ContenidoTienda> {
  const filas = await cachear(["contenido", "filas"], [ETIQUETAS.contenido], async () =>
    obtenerBd().select({ clave: contenido.clave, valor: contenido.valor }).from(contenido),
  );
  return interpretarContenido(filas, (mensaje) => console.warn(mensaje));
}
