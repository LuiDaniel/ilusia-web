import { ErrorNegocio } from "../comun/errores";

/**
 * "Entrar con GitHub" (OAuth). GitHub solo nos dice quién es la persona; quién puede entrar al
 * panel lo decide siempre la lista de correos (`ADMIN_EMAILS`), igual que antes.
 */

const URL_AUTORIZAR = "https://github.com/login/oauth/authorize";
const URL_TOKEN = "https://github.com/login/oauth/access_token";
const URL_CORREOS = "https://api.github.com/user/emails";

export type CorreoGithub = { email: string; primary: boolean; verified: boolean };

export function rutaRetornoGithub(urlSitio: string): string {
  return `${urlSitio.replace(/\/+$/, "")}/admin/github/retorno`;
}

export function urlDeAutorizacion(idCliente: string, urlSitio: string, estado: string): string {
  const parametros = new URLSearchParams({
    client_id: idCliente,
    redirect_uri: rutaRetornoGithub(urlSitio),
    scope: "user:email",
    state: estado,
    allow_signup: "false",
  });
  return `${URL_AUTORIZAR}?${parametros.toString()}`;
}

/**
 * De los correos de la cuenta de GitHub, usa solo los **verificados**. Prefiere uno que esté en
 * la lista de administradores; si ninguno lo está, devuelve el principal (para que el panel
 * diga "tu correo no tiene acceso" y no "no hay sesión").
 */
export function elegirCorreo(
  correos: CorreoGithub[],
  esAdministrador: (correo: string) => boolean,
): string | null {
  const verificados = correos
    .filter((c) => c.verified && typeof c.email === "string" && c.email.includes("@"))
    .map((c) => ({ ...c, email: c.email.trim().toLowerCase() }));
  if (verificados.length === 0) return null;
  const permitido = verificados.find((c) => esAdministrador(c.email));
  if (permitido) return permitido.email;
  return (verificados.find((c) => c.primary) ?? verificados[0])?.email ?? null;
}

const fallo = () => new ErrorNegocio("github", "No se pudo verificar tu cuenta de GitHub.");

/** Cambia el código que devuelve GitHub por los correos verificados de la cuenta. */
export async function obtenerCorreosDeGithub(
  codigo: string,
  credenciales: { idCliente: string; secretoCliente: string; urlSitio: string },
  descargar: typeof fetch = fetch,
): Promise<CorreoGithub[]> {
  const respuestaToken = await descargar(URL_TOKEN, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({
      client_id: credenciales.idCliente,
      client_secret: credenciales.secretoCliente,
      code: codigo,
      redirect_uri: rutaRetornoGithub(credenciales.urlSitio),
    }),
  });
  if (!respuestaToken.ok) throw fallo();
  const cuerpoToken = (await respuestaToken.json()) as { access_token?: unknown };
  if (typeof cuerpoToken.access_token !== "string") throw fallo();

  const respuestaCorreos = await descargar(URL_CORREOS, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${cuerpoToken.access_token}`,
      "user-agent": "ilusia-panel",
    },
  });
  if (!respuestaCorreos.ok) throw fallo();
  const correos: unknown = await respuestaCorreos.json();
  if (!Array.isArray(correos)) throw fallo();
  return correos.filter(
    (c): c is CorreoGithub =>
      !!c && typeof c === "object" && typeof (c as CorreoGithub).email === "string",
  );
}
