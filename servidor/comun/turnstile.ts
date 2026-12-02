import "server-only";
import { z } from "zod";

const URL_VERIFICAR = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const esquemaRespuesta = z.object({ success: z.boolean() });

/**
 * Verifica en el servidor la respuesta de Turnstile (anti-spam invisible). Un token solo sirve
 * una vez y vence a los 5 minutos. Si Cloudflare no responde, se rechaza (falla cerrado).
 */
export async function verificarTurnstile(
  respuesta: string,
  secreta: string,
  ip: string | null,
): Promise<boolean> {
  if (!respuesta || respuesta.length > 2048) return false;
  const cuerpo = new FormData();
  cuerpo.append("secret", secreta);
  cuerpo.append("response", respuesta);
  if (ip) cuerpo.append("remoteip", ip);

  try {
    const r = await fetch(URL_VERIFICAR, {
      method: "POST",
      body: cuerpo,
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return false;
    const datos = esquemaRespuesta.safeParse(await r.json());
    return datos.success && datos.data.success;
  } catch (error) {
    console.error("No se pudo verificar Turnstile", error);
    return false;
  }
}
