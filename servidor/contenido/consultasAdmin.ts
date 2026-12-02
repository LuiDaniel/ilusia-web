import "server-only";
import { obtenerBd } from "../../db/cliente";
import { contenido } from "../../db/esquema";
import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { interpretarContenido } from "./interpretar";

/** Los textos tal como están ahora (sin caché), con el texto inicial donde falte o no sea válido. */
export async function leerContenidoActual(): Promise<ContenidoTienda> {
  const bd = obtenerBd();
  const filas = await bd.select({ clave: contenido.clave, valor: contenido.valor }).from(contenido);
  return interpretarContenido(filas);
}
