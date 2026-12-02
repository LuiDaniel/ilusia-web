import "server-only";
import { obtenerBd } from "../../db/cliente";
import { ajustes } from "../../db/esquema";
import { type AjustesEditables, leerAjustesEditables } from "./esquemasAdmin";

/** Los ajustes tal como están ahora (sin caché), con valores por defecto donde falten. */
export async function leerAjustesAdmin(): Promise<AjustesEditables> {
  const bd = obtenerBd();
  const filas = await bd.select({ clave: ajustes.clave, valor: ajustes.valor }).from(ajustes);
  return leerAjustesEditables(filas);
}
