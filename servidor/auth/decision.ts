import type { Rol } from "../../lib/permisos";
import type { Administradores } from "./administradores";

export type DatosAcceso = {
  /** Variable `ENTORNO`: `local`, `preview` o `produccion`. */
  entorno: string | undefined;
  /** Encabezado `Host` de la petición. */
  host: string | null;
  /** ¿Están `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD` configurados? */
  accessConfigurado: boolean;
  /** ¿Está configurado "Entrar con GitHub" (id, secreto y secreto de sesión)? */
  githubConfigurado: boolean;
  /**
   * Correo ya verificado: del token de Access (si Access está configurado) o de la cookie de
   * sesión firmada (si lo está GitHub). Null si no hay nada o no es válido.
   */
  correoVerificado: string | null;
  administradores: Administradores;
};

export type MotivoDenegado =
  | "login_no_configurado"
  | "sin_sesion"
  | "sin_sesion_github"
  | "no_autorizado"
  | "sin_administradores";

export type Acceso =
  | { permitido: true; correo: string; rol: Rol; via: "access" | "github" | "local" }
  | { permitido: false; motivo: MotivoDenegado };

const HOST_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/**
 * Decide quién entra al panel. Principio: ante la duda, se niega.
 *
 * 1. Con un inicio de sesión configurado (Access o GitHub): hace falta una sesión válida y que
 *    el correo esté en la lista.
 * 2. Sin ninguno: solo se permite en desarrollo local (`ENTORNO=local`) Y desde localhost, con el
 *    primer administrador de la lista. En preview y producción el panel queda cerrado hasta que
 *    se configure uno.
 */
export function decidirAcceso(datos: DatosAcceso): Acceso {
  const { entorno, host, accessConfigurado, githubConfigurado, correoVerificado, administradores } =
    datos;

  if (administradores.size === 0) return { permitido: false, motivo: "sin_administradores" };

  if (accessConfigurado || githubConfigurado) {
    if (!correoVerificado) {
      return { permitido: false, motivo: accessConfigurado ? "sin_sesion" : "sin_sesion_github" };
    }
    const rol = administradores.get(correoVerificado);
    if (!rol) return { permitido: false, motivo: "no_autorizado" };
    return {
      permitido: true,
      correo: correoVerificado,
      rol,
      via: accessConfigurado ? "access" : "github",
    };
  }

  const esLocal = entorno === "local" && host !== null && HOST_LOCAL.test(host);
  if (!esLocal) return { permitido: false, motivo: "login_no_configurado" };

  const [correo, rol] = [...administradores][0] ?? [];
  if (!correo || !rol) return { permitido: false, motivo: "sin_administradores" };
  return { permitido: true, correo, rol, via: "local" };
}
