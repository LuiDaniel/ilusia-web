"use server";

import { correrAccionDeFila } from "../comun/accion";
import { borrarDatosCliente } from "./borrar";

const RUTA = "/admin/clientes";

/** «Borrar datos personales» de la lista de clientes (solo el dueño; ver borrar.ts). */
export async function borrarCliente(datos: FormData): Promise<void> {
  await correrAccionDeFila("clientes", RUTA, async (admin) => {
    const { pedidos, regalos, fotos } = await borrarDatosCliente(
      String(datos.get("id") ?? ""),
      admin,
    );
    const detalle = [
      `${pedidos} ${pedidos === 1 ? "pedido anonimizado" : "pedidos anonimizados"}`,
      `${regalos} ${regalos === 1 ? "regalo despublicado" : "regalos despublicados"}`,
      `${fotos} ${fotos === 1 ? "foto borrada" : "fotos borradas"}`,
    ].join(", ");
    return {
      redirigirA: `${RUTA}?ok=${encodeURIComponent(`Datos del cliente borrados: ${detalle}.`)}`,
    };
  });
}
