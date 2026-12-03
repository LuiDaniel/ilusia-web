"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { regalos } from "../../db/esquema";
import {
  hashRespuesta,
  MAXIMO_PREGUNTA,
  MAXIMO_RESPUESTA,
  MINIMO_RESPUESTA,
  normalizarRespuesta,
} from "../../lib/clave";
import { leerEnlaceMusica, MAXIMO_ENLACE_MUSICA } from "../../lib/musica";
import { baseDeDatos } from "../comun/auditoria";
import { ErrorNegocio, mensajeSeguro } from "../comun/errores";
import { obtenerPimienta } from "../comun/secretos";
import type { ResultadoEditor } from "./accionesEditor";
import { regaloPorToken } from "./editor";
import { quitarFoto } from "./fotos";

const esquemaEntrada = z.object({
  token: z.string().max(100),
  pregunta: z.string().max(MAXIMO_PREGUNTA * 2),
  respuesta: z.string().max(MAXIMO_RESPUESTA * 2),
  quitarPregunta: z.boolean(),
  musica: z.string().max(MAXIMO_ENLACE_MUSICA * 2),
});

/**
 * Extras del plan Plus en el editor: pregunta secreta y música (docs/flujo-de-compra.md §3.4).
 * Se guardan al momento, esté el regalo en borrador o publicado. Lo que el nivel no permite
 * (`niveles.limites`) se rechaza aquí, no solo se oculta en la pantalla.
 * La respuesta solo se guarda como PBKDF2 (lib/clave.ts) y nunca vuelve al navegador.
 */
export async function guardarExtrasPlus(entrada: unknown): Promise<ResultadoEditor> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    if (env.LIMITE_FORMULARIOS) {
      const ip = (await headers()).get("cf-connecting-ip") ?? "local";
      const { success } = await env.LIMITE_FORMULARIOS.limit({ key: `editor:${ip}` });
      if (!success) {
        return { ok: false, mensaje: "Espera un minuto e inténtalo otra vez.", errores: {} };
      }
    }

    const leido = esquemaEntrada.safeParse(entrada);
    if (!leido.success) throw new ErrorNegocio("invalido", "Revisa lo que escribiste.");
    const e = leido.data;

    const regalo = await regaloPorToken(e.token);
    if (!regalo) {
      throw new ErrorNegocio("sin_link", "Este link de edición ya no funciona. Escríbenos.");
    }
    if (regalo.estado === "despublicado" || regalo.estado === "vencido") {
      throw new ErrorNegocio("no_editable", "Este regalo ya no está en línea. Escríbenos.");
    }

    const errores: Record<string, string> = {};
    const cambios: Partial<typeof regalos.$inferInsert> = {};

    // Pregunta secreta.
    const pregunta = e.pregunta.trim();
    const respuesta = e.respuesta.trim();
    if (e.quitarPregunta || (pregunta === "" && respuesta === "")) {
      cambios.pregunta = null;
      cambios.respuestaHash = null;
    } else if (!regalo.limites.pregunta_secreta) {
      errores.pregunta = "La pregunta secreta es del plan Plus.";
    } else {
      if (pregunta.length < 3 || pregunta.length > MAXIMO_PREGUNTA) {
        errores.pregunta = `Escribe una pregunta de 3 a ${MAXIMO_PREGUNTA} caracteres.`;
      }
      const cambiaPregunta = pregunta !== (regalo.pregunta ?? "");
      if (respuesta === "") {
        // Sin respuesta nueva se conserva la guardada, salvo que la pregunta sea otra.
        if (!regalo.tieneRespuesta || cambiaPregunta) {
          errores.respuesta = "Escribe la respuesta.";
        }
      } else if (
        respuesta.length > MAXIMO_RESPUESTA ||
        normalizarRespuesta(respuesta).length < MINIMO_RESPUESTA
      ) {
        errores.respuesta = `La respuesta debe tener de ${MINIMO_RESPUESTA} a ${MAXIMO_RESPUESTA} letras o números.`;
      }
      if (!errores.pregunta && !errores.respuesta) {
        cambios.pregunta = pregunta;
        if (respuesta !== "") {
          cambios.respuestaHash = await hashRespuesta(respuesta, await obtenerPimienta());
        }
      }
    }

    // Música.
    const enlace = e.musica.trim();
    if (enlace === "") {
      cambios.musica = null;
    } else if (!regalo.limites.musica) {
      errores.musica = "La música es del plan Plus.";
    } else {
      const musica = leerEnlaceMusica(enlace);
      if (!musica) errores.musica = "Pega un enlace de YouTube o de Spotify.";
      else cambios.musica = musica;
    }

    if (Object.keys(errores).length > 0) {
      return { ok: false, mensaje: "Revisa los campos marcados.", errores };
    }

    await baseDeDatos().update(regalos).set(cambios).where(eq(regalos.id, regalo.regaloId));
    return {
      ok: true,
      mensaje: regalo.estado === "publicado" ? "Guardado. Ya se ve en el regalo." : "Guardado.",
      errores: {},
    };
  } catch (error) {
    if (!(error instanceof ErrorNegocio)) console.error("No se pudieron guardar los extras", error);
    return { ok: false, mensaje: mensajeSeguro(error), errores: {} };
  }
}

/** Quita una foto del regalo desde el editor. */
export async function quitarFotoDelRegalo(
  token: unknown,
  medioId: unknown,
): Promise<ResultadoEditor> {
  try {
    if (typeof token !== "string" || typeof medioId !== "string") {
      throw new ErrorNegocio("invalido", "No se pudo quitar la foto.");
    }
    const regalo = await regaloPorToken(token);
    if (!regalo) throw new ErrorNegocio("sin_link", "Este link de edición ya no funciona.");
    await quitarFoto(regalo.regaloId, medioId);
    return { ok: true, mensaje: "Foto quitada.", errores: {} };
  } catch (error) {
    if (!(error instanceof ErrorNegocio)) console.error("No se pudo quitar una foto", error);
    return { ok: false, mensaje: mensajeSeguro(error), errores: {} };
  }
}
