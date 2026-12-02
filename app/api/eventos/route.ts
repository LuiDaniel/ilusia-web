import { getCloudflareContext } from "@opennextjs/cloudflare";
import { origenPermitido } from "../../../servidor/comun/origen";
import { registrarEventoPublico } from "../../../servidor/eventos/acciones";
import { esquemaEventoPublico } from "../../../servidor/eventos/esquemas";

const TAMANO_MAXIMO_BYTES = 1024;

export const dynamic = "force-dynamic";

/** Registra `vio_demo` y `escribio_nombre`. Solo POST, mismo origen, validado con Zod. */
export async function POST(request: Request) {
  if (!origenPermitido(request.headers.get("origin"), request.headers.get("host"))) {
    return new Response(null, { status: 403 });
  }

  const largo = Number(request.headers.get("content-length") ?? "0");
  if (largo > TAMANO_MAXIMO_BYTES) return new Response(null, { status: 413 });

  // La IP solo se usa como clave temporal del límite de intentos; nunca se guarda.
  const { env } = getCloudflareContext();
  if (env.LIMITE_FORMULARIOS) {
    const ip = request.headers.get("cf-connecting-ip") ?? "local";
    const { success } = await env.LIMITE_FORMULARIOS.limit({ key: `eventos:${ip}` });
    if (!success) return new Response(null, { status: 429 });
  }

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }

  const evento = esquemaEventoPublico.safeParse(cuerpo);
  if (!evento.success) return new Response(null, { status: 400 });

  try {
    await registrarEventoPublico(evento.data);
  } catch (error) {
    // Sin datos personales en el log: solo el tipo de evento.
    console.error(`No se pudo registrar el evento ${evento.data.tipo}`, error);
    return new Response(null, { status: 500 });
  }
  return new Response(null, { status: 204 });
}
