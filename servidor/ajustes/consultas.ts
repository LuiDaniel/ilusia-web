import "server-only";
import { obtenerBd } from "../../db/cliente";
import { ajustes } from "../../db/esquema";
import { cachear, ETIQUETAS } from "../comun/cache";
import { type AjustesTienda, interpretarAjustes } from "./interpretar";

export function obtenerAjustes(): Promise<AjustesTienda> {
  return cachear(["ajustes", "tienda"], [ETIQUETAS.ajustes], async () => {
    const bd = obtenerBd();
    const filas = await bd.select({ clave: ajustes.clave, valor: ajustes.valor }).from(ajustes);
    return interpretarAjustes(filas);
  });
}
