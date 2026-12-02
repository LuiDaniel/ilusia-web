"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { regalos } from "../../db/esquema";
import { esCodigoRegaloValido } from "../../lib/codigos";
import { baseDeDatos } from "../comun/auditoria";

/**
 * Suma una apertura al regalo (`veces_abierto`, primera y última vez). Lo llama la pantalla
 * «Toca para abrir»; el navegador evita contar dos veces en la misma pestaña. No guarda nada de
 * quien abre (ni IP ni navegador): la IP solo es la clave temporal del límite de envíos.
 * Nunca falla hacia la persona: si algo sale mal, el regalo se abre igual.
 */
export async function registrarApertura(codigo: string): Promise<void> {
  if (typeof codigo !== "string" || !esCodigoRegaloValido(codigo)) return;
  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.LIMITE_FORMULARIOS) {
      const ip = (await headers()).get("cf-connecting-ip") ?? "local";
      const { success } = await env.LIMITE_FORMULARIOS.limit({ key: `aperturas:${ip}` });
      if (!success) return;
    }

    const ahora = new Date();
    await baseDeDatos()
      .update(regalos)
      .set({
        vecesAbierto: sql`${regalos.vecesAbierto} + 1`,
        abiertoPrimeraVezEn: sql`COALESCE(${regalos.abiertoPrimeraVezEn}, ${ahora.getTime()})`,
        ultimoAbiertoEn: ahora,
        // Abrir no es editar: la fecha de última edición queda como estaba.
        actualizadoEn: sql`${regalos.actualizadoEn}`,
      })
      .where(
        and(
          eq(regalos.codigo, codigo),
          eq(regalos.estado, "publicado"),
          or(isNull(regalos.venceEn), gt(regalos.venceEn, ahora)),
        ),
      );
  } catch (error) {
    console.error("No se pudo registrar una apertura", error);
  }
}
