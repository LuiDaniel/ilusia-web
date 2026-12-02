"use server";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { rutaPedido } from "../../lib/pedidos";
import { validar } from "../comun/accion";
import "../comun/camposZod";
import { ErrorNegocio, mensajeSeguro } from "../comun/errores";
import {
  type EstadoFormulario,
  estadoConErrores,
  estadoDeError,
  valoresDe,
} from "../comun/formularios";
import { obtenerTurnstile } from "../comun/secretos";
import { verificarTurnstile } from "../comun/turnstile";
import { crearPedido } from "./crear";
import { esquemaPedidoPublico } from "./esquemas";

/**
 * «Pedir mi detalle» desde la ficha (docs/flujo-de-compra.md §3.2). Orden de las defensas:
 * límite de envíos por IP → validación → Turnstile → precio leído de la base.
 * La IP solo sirve de clave temporal para el límite; no se guarda en ningún lado.
 */
export async function pedirDetalle(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  // El token de Turnstile no se devuelve al formulario: solo sirve una vez.
  const { "cf-turnstile-response": _t, ...visibles } = valores;
  let destino: string;

  try {
    const cabeceras = await headers();
    const ip = cabeceras.get("cf-connecting-ip");

    const { env } = await getCloudflareContext({ async: true });
    if (env.LIMITE_FORMULARIOS) {
      const { success } = await env.LIMITE_FORMULARIOS.limit({ key: `pedidos:${ip ?? "local"}` });
      if (!success) {
        return estadoDeError(visibles, "Hiciste muchos pedidos seguidos. Espera un minuto.");
      }
    }

    const resultado = validar(esquemaPedidoPublico, valores);
    if (!resultado.ok) return estadoConErrores(visibles, resultado.errores);
    const entrada = resultado.datos;

    const turnstile = await obtenerTurnstile();
    if (!turnstile) {
      throw new ErrorNegocio(
        "sin_configurar",
        "Los pedidos en línea todavía no están habilitados. Escríbenos por WhatsApp.",
      );
    }
    const humano = await verificarTurnstile(
      entrada["cf-turnstile-response"],
      turnstile.secreta,
      ip,
    );
    if (!humano) {
      return estadoDeError(
        visibles,
        "No pudimos comprobar que no eres un robot. Espera a que aparezca el visto bueno e inténtalo otra vez.",
      );
    }

    const pedido = await crearPedido({
      producto: { slug: entrada.producto },
      nivel: entrada.nivel,
      nombre: entrada.nombre,
      whatsapp: entrada.whatsapp,
      nombrePara: entrada.nombre_para,
      sesion: entrada.sesion,
    });
    destino = rutaPedido(pedido.numero, pedido.tokenAcceso);
  } catch (error) {
    if (!(error instanceof ErrorNegocio)) console.error("No se pudo crear un pedido", error);
    return estadoDeError(visibles, mensajeSeguro(error));
  }
  redirect(destino);
}
