"use server";

import { contenido } from "../../db/esquema";
import type { ClaveContenido } from "../../lib/contenidoInicial";
import { diferencias } from "../../lib/diferencias";
import { correrAccion } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, revalidarEtiquetas } from "../comun/cache";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, erroresDe, valoresDe } from "../comun/formularios";
import { aplicarValores, camposDe } from "./campos";
import { leerContenidoActual } from "./consultasAdmin";
import { CLAVES_CONTENIDO, ESQUEMAS_CONTENIDO } from "./esquemas";

/** Guarda un texto de la tienda (la clave llega en el campo oculto `clave`). */
export async function guardarContenido(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("contenido", valores, async (admin) => {
    const clave = valores.clave;
    if (typeof clave !== "string" || !(CLAVES_CONTENIDO as string[]).includes(clave)) {
      throw new ErrorNegocio("clave_invalida", "No se reconoce ese texto.");
    }
    const claveValida = clave as ClaveContenido;

    const todo = await leerContenidoActual();
    const actual = todo[claveValida];
    const campos = camposDe(claveValida, actual as never);
    const nuevo = aplicarValores(actual, campos, valores);

    const analisis = ESQUEMAS_CONTENIDO[claveValida].safeParse(nuevo);
    if (!analisis.success) return { errores: erroresDe(analisis.error) };

    const cambios = diferencias(
      { valor: actual as unknown as Record<string, unknown> },
      { valor: analisis.data as unknown as Record<string, unknown> },
    );
    if (!cambios) return { mensaje: "No había cambios." };

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd
        .insert(contenido)
        .values({ clave: claveValida, valor: analisis.data })
        .onConflictDoUpdate({
          target: contenido.clave,
          set: { valor: analisis.data, actualizadoEn: new Date() },
        }),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "contenido.actualizar",
        entidad: "contenido",
        entidadId: claveValida,
        cambios,
      }),
    ]);
    revalidarEtiquetas([ETIQUETAS.contenido]);
    return { mensaje: "Guardado. La tienda se actualiza en segundos." };
  });
}
