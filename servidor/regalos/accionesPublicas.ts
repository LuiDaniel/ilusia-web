"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { regalos } from "../../db/esquema";
import { MAXIMO_RESPUESTA, verificarRespuesta } from "../../lib/clave";
import { esCodigoRegaloValido } from "../../lib/codigos";
import { baseDeDatos } from "../comun/auditoria";
import { obtenerPimienta } from "../comun/secretos";
import { darAcceso } from "./acceso";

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

export type ResultadoPregunta = { ok: boolean; mensaje: string | null };

const MUCHOS_INTENTOS = "Demasiados intentos. Espera unos minutos e inténtalo otra vez.";

/**
 * Comprueba la respuesta a la pregunta secreta EN EL SERVIDOR (docs/flujo-de-compra.md §3.5).
 * Límite de intentos (LIMITE_CLAVE): por regalo e IP, y por regalo en total, para frenar la
 * fuerza bruta aunque venga de muchas IP. Si acierta, deja una cookie firmada y la página
 * muestra el regalo. Nunca dice si el regalo existe o no.
 */
export async function responderPregunta(
  codigo: unknown,
  respuesta: unknown,
): Promise<ResultadoPregunta> {
  if (typeof codigo !== "string" || !esCodigoRegaloValido(codigo)) {
    return { ok: false, mensaje: "Esa no es la respuesta." };
  }
  if (typeof respuesta !== "string" || respuesta.trim() === "") {
    return { ok: false, mensaje: "Escribe tu respuesta." };
  }
  if (respuesta.length > MAXIMO_RESPUESTA * 2) {
    return { ok: false, mensaje: "Esa no es la respuesta." };
  }

  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.LIMITE_CLAVE) {
      const ip = (await headers()).get("cf-connecting-ip") ?? "local";
      const [porIp, porRegalo] = await Promise.all([
        env.LIMITE_CLAVE.limit({ key: `clave:${codigo}:${ip}` }),
        env.LIMITE_CLAVE.limit({ key: `clave-total:${codigo}` }),
      ]);
      if (!porIp.success || !porRegalo.success) return { ok: false, mensaje: MUCHOS_INTENTOS };
    }

    const [fila] = await baseDeDatos()
      .select({ respuestaHash: regalos.respuestaHash })
      .from(regalos)
      .where(and(eq(regalos.codigo, codigo), eq(regalos.estado, "publicado")))
      .limit(1);
    if (!fila?.respuestaHash) return { ok: false, mensaje: "Esa no es la respuesta." };

    const correcta = await verificarRespuesta(
      respuesta,
      fila.respuestaHash,
      await obtenerPimienta(),
    );
    if (!correcta) return { ok: false, mensaje: "Esa no es la respuesta. Inténtalo otra vez." };

    await darAcceso(codigo, fila.respuestaHash);
    return { ok: true, mensaje: null };
  } catch (error) {
    console.error("No se pudo comprobar una respuesta", error);
    return { ok: false, mensaje: "Algo salió mal. Inténtalo de nuevo en un momento." };
  }
}
