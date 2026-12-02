"use server";

import { ajustes } from "../../db/esquema";
import { diferencias } from "../../lib/diferencias";
import { correrAccion } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, revalidarEtiquetas } from "../comun/cache";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { leerAjustesAdmin } from "./consultasAdmin";
import { interpretarAjustesAdmin } from "./esquemasAdmin";

/** Guarda los ajustes del negocio (solo el dueño). El WhatsApp de aquí es el de toda la tienda. */
export async function guardarAjustes(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("ajustes", valores, async (admin) => {
    const resultado = interpretarAjustesAdmin(valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const nuevo = resultado.datos;

    const actual = await leerAjustesAdmin();
    const cambios = diferencias({ ...actual }, { ...nuevo });
    if (!cambios) return { mensaje: "No había cambios." };

    const filas: { clave: string; valor: unknown }[] = [
      { clave: "whatsapp", valor: nuevo.whatsapp },
      { clave: "redes", valor: { tiktok: nuevo.tiktok, instagram: nuevo.instagram } },
      { clave: "mas_pedido.minimo_ventas", valor: nuevo.masPedidoMinimoVentas },
      { clave: "vip.desde_centimos", valor: nuevo.vipDesdeCentimos },
      { clave: "pedidos.horas_para_pagar", valor: nuevo.horasParaPagar },
      { clave: "regalos.dias_vigencia_basico", valor: nuevo.diasVigenciaBasico },
      { clave: "pago.yape", valor: { numero: nuevo.yapeNumero, titular: nuevo.yapeTitular } },
      { clave: "pago.plin", valor: { numero: nuevo.plinNumero, titular: nuevo.plinTitular } },
    ];

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      ...filas.map((f) =>
        bd
          .insert(ajustes)
          .values(f)
          .onConflictDoUpdate({
            target: ajustes.clave,
            set: { valor: f.valor, actualizadoEn: new Date() },
          }),
      ),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "ajustes.actualizar",
        entidad: "ajustes",
        entidadId: null,
        cambios,
      }),
    ]);
    revalidarEtiquetas([ETIQUETAS.ajustes]);
    return { mensaje: "Guardado. La tienda se actualiza en segundos." };
  });
}
