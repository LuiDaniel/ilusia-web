import { getCloudflareContext } from "@opennextjs/cloudflare";
import { detectarTipoFoto, LADO_MAXIMO_FOTO, MAXIMO_BYTES_FOTO } from "../../../lib/fotos";
import { origenPermitido } from "../../../servidor/comun/origen";
import { regaloPorToken } from "../../../servidor/regalos/editor";
import { contarFotos, guardarFoto } from "../../../servidor/regalos/fotos";

export const dynamic = "force-dynamic";

const respuesta = (status: number, mensaje: string) =>
  Response.json({ mensaje }, { status, headers: { "Cache-Control": "no-store" } });

function medida(valor: FormDataEntryValue | null): number | null {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 && n <= LADO_MAXIMO_FOTO ? n : null;
}

/**
 * Sube UNA foto del editor (plan Plus). Defensas: mismo origen → límite de envíos → token de
 * edición → límite de fotos del nivel → tamaño → tipo real por sus bytes.
 * El token viaja en el cuerpo, nunca en la dirección.
 */
export async function POST(request: Request) {
  if (!origenPermitido(request.headers.get("origin"), request.headers.get("host"))) {
    return respuesta(403, "No permitido.");
  }
  const largo = Number(request.headers.get("content-length") ?? "0");
  if (largo > MAXIMO_BYTES_FOTO + 4096) return respuesta(413, "La foto pesa demasiado.");

  const { env } = await getCloudflareContext({ async: true });
  if (env.LIMITE_FORMULARIOS) {
    const ip = request.headers.get("cf-connecting-ip") ?? "local";
    const { success } = await env.LIMITE_FORMULARIOS.limit({ key: `subidas:${ip}` });
    if (!success) return respuesta(429, "Subiste muchas fotos seguidas. Espera un minuto.");
  }

  let datos: FormData;
  try {
    datos = await request.formData();
  } catch {
    return respuesta(400, "No llegó la foto.");
  }
  const token = datos.get("token");
  const archivo = datos.get("foto");
  if (typeof token !== "string" || !(archivo instanceof File)) {
    return respuesta(400, "No llegó la foto.");
  }

  const regalo = await regaloPorToken(token);
  if (!regalo) return respuesta(403, "Este link de edición ya no funciona.");
  if (regalo.estado === "despublicado" || regalo.estado === "vencido") {
    return respuesta(403, "Este regalo ya no está en línea.");
  }
  const maximo = regalo.limites.fotos;
  if (maximo <= 0) return respuesta(403, "Las fotos son del plan Plus.");
  if ((await contarFotos(regalo.regaloId)) >= maximo) {
    return respuesta(409, `Tu plan permite ${maximo} fotos. Quita una para subir otra.`);
  }

  if (archivo.size > MAXIMO_BYTES_FOTO) return respuesta(413, "La foto pesa demasiado.");
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  const tipo = detectarTipoFoto(bytes);
  if (!tipo) return respuesta(415, "Ese archivo no es una foto JPG o WebP.");

  try {
    const foto = await guardarFoto({
      regaloId: regalo.regaloId,
      bytes,
      tipo,
      ancho: medida(datos.get("ancho")),
      alto: medida(datos.get("alto")),
    });
    return Response.json(foto, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("No se pudo guardar una foto", error);
    return respuesta(500, "No pudimos guardar la foto. Inténtalo otra vez.");
  }
}
