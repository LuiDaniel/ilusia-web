"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { pedidos, regalos } from "../../db/esquema";
import { sumarDias } from "../../lib/fechas";
import { esquemaDatosPlantilla } from "../../lib/plantillas";
import { configDe } from "../../plantillas";
import { obtenerAjustes } from "../ajustes/consultas";
import { baseDeDatos, ejecutarLote } from "../comun/auditoria";
import { urlSitio } from "../comun/entorno";
import { ErrorNegocio, mensajeSeguro } from "../comun/errores";
import { erroresDe } from "../comun/formularios";
import { regaloPorToken } from "./editor";

export type ResultadoEditor = {
  ok: boolean;
  mensaje: string | null;
  /** clave del campo → mensaje. */
  errores: Record<string, string>;
  /** Estado del regalo después de guardar. */
  estado?: "borrador" | "publicado";
  /** Link del regalo (`/para/…`), al publicar. */
  enlace?: string;
};

const esquemaEntrada = z.object({
  token: z.string().max(100),
  datos: z.record(z.string().max(40), z.string().max(2000)),
  publicar: z.boolean(),
});

const LINK_INVALIDO =
  "Este link de edición ya no funciona. Pídenos uno nuevo por WhatsApp con tu número de pedido.";

/**
 * Guarda el regalo desde el editor del comprador (docs/flujo-de-compra.md §3.4).
 * - Borrador: acepta campos a medias (guardado automático).
 * - Publicar: exige los campos requeridos, deja el regalo en línea y el pedido en «publicado».
 *   La vigencia (si el nivel vence) empieza a contar en la PRIMERA publicación.
 * Quien edita no es un administrador: no se escribe en `auditoria`.
 */
export async function guardarRegalo(entrada: unknown): Promise<ResultadoEditor> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.LIMITE_FORMULARIOS) {
      const ip = (await headers()).get("cf-connecting-ip") ?? "local";
      const { success } = await env.LIMITE_FORMULARIOS.limit({ key: `editor:${ip}` });
      if (!success) {
        return {
          ok: false,
          mensaje: "Guardaste muchas veces seguidas. Espera un minuto e inténtalo otra vez.",
          errores: {},
        };
      }
    }

    const leido = esquemaEntrada.safeParse(entrada);
    if (!leido.success) return { ok: false, mensaje: LINK_INVALIDO, errores: {} };
    const { token, publicar } = leido.data;

    const regalo = await regaloPorToken(token);
    if (!regalo) return { ok: false, mensaje: LINK_INVALIDO, errores: {} };
    if (regalo.estado === "despublicado" || regalo.estado === "vencido") {
      throw new ErrorNegocio(
        "no_editable",
        "Este regalo ya no está en línea. Escríbenos por WhatsApp y lo revisamos.",
      );
    }

    const config = configDe(regalo.plantilla);
    if (!config) {
      throw new ErrorNegocio("sin_plantilla", "Estamos terminando este diseño. Vuelve pronto.");
    }

    // Un regalo ya publicado no vuelve a borrador: sus cambios exigen lo mismo que publicar.
    const yaPublicado = regalo.estado === "publicado";
    const exigir = publicar || yaPublicado;
    const validado = esquemaDatosPlantilla(config, { exigirRequeridos: exigir }).safeParse(
      leido.data.datos,
    );
    if (!validado.success) {
      return {
        ok: false,
        mensaje: exigir
          ? "Completa los campos marcados para publicar."
          : "Revisa los campos marcados.",
        errores: erroresDe(validado.error),
      };
    }

    const bd = baseDeDatos();
    const ahora = new Date();
    const estado = exigir ? "publicado" : "borrador";

    if (!exigir) {
      await bd
        .update(regalos)
        .set({ datos: validado.data })
        .where(and(eq(regalos.id, regalo.regaloId), eq(regalos.estado, "borrador")));
      return { ok: true, mensaje: "Borrador guardado.", errores: {}, estado };
    }

    let venceEn = regalo.venceEn;
    // Si vence lo dice el nivel (`limites.dias_vigencia`: null = permanente); cuántos días,
    // Ajustes (editable en el panel).
    if (!regalo.publicadoEn && regalo.limites.dias_vigencia !== null) {
      const { diasVigenciaBasico } = await obtenerAjustes();
      venceEn = new Date(sumarDias(ahora.getTime(), diasVigenciaBasico));
    }

    await ejecutarLote(bd, [
      bd
        .update(regalos)
        .set({
          datos: validado.data,
          estado: "publicado",
          publicadoEn: regalo.publicadoEn ?? ahora,
          venceEn,
        })
        .where(eq(regalos.id, regalo.regaloId)),
      bd
        .update(pedidos)
        .set({ estado: "publicado" })
        .where(and(eq(pedidos.id, regalo.pedidoId), eq(pedidos.estado, "pagado"))),
    ]);

    return {
      ok: true,
      mensaje: yaPublicado
        ? "Cambios publicados. Ya se ven en el regalo."
        : "¡Tu regalo está listo! 🎉",
      errores: {},
      estado,
      enlace: `${await urlSitio()}/para/${regalo.codigo}`,
    };
  } catch (error) {
    if (!(error instanceof ErrorNegocio)) console.error("No se pudo guardar un regalo", error);
    return { ok: false, mensaje: mensajeSeguro(error), errores: {} };
  }
}
