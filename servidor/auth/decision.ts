import type { Rol } from "../../lib/permisos";
import type { Administradores } from "./administradores";

export type DatosAcceso = {
  /** Variable `ENTORNO`: `local`, `preview` o `produccion`. */
  entorno: string | undefined;
  /** Encabezado `Host` de la petición. */
  host: string | null;
  /** ¿Están `ACCESS_TEAM_DOMAIN` y `ACCESS_AUD` configurados? */
  accessConfigurado: boolean;
  /** Correo del token de Access ya verificado, o null si no hay token o no es válido. */
  correoVerificado: string | null;
  administradores: Administradores;
};

export type MotivoDenegado =
  | "access_no_configurado"
  | "sin_sesion"
  | "no_autorizado"
  | "sin_administradores";

export type Acceso =
  | { permitido: true; correo: string; rol: Rol; via: "access" | "local" }
  | { permitido: false; motivo: MotivoDenegado };

const HOST_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/**
 * Decide quién entra al panel. Principio: ante la duda, se niega.
 *
 * 1. Con Access configurado: hace falta un token válido y que el correo esté en la lista.
 * 2. Sin Access: solo se permite en desarrollo local (`ENTORNO=local`) Y desde localhost, con el
 *    primer administrador de la lista. En preview y producción el panel queda cerrado hasta que
 *    se configure Access.
 */
export function decidirAcceso(datos: DatosAcceso): Acceso {
  const { entorno, host, accessConfigurado, correoVerificado, administradores } = datos;

  if (administradores.size === 0) return { permitido: false, motivo: "sin_administradores" };

  if (accessConfigurado) {
    if (!correoVerificado) return { permitido: false, motivo: "sin_sesion" };
    const rol = administradores.get(correoVerificado);
    if (!rol) return { permitido: false, motivo: "no_autorizado" };
    return { permitido: true, correo: correoVerificado, rol, via: "access" };
  }

  const esLocal = entorno === "local" && host !== null && HOST_LOCAL.test(host);
  if (!esLocal) return { permitido: false, motivo: "access_no_configurado" };

  const [correo, rol] = [...administradores][0] ?? [];
  if (!correo || !rol) return { permitido: false, motivo: "sin_administradores" };
  return { permitido: true, correo, rol, via: "local" };
}
