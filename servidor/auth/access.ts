import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { type Modulo, puede, type Rol } from "../../lib/permisos";
import { ErrorNegocio } from "../comun/errores";
import { interpretarAdministradores } from "./administradores";
import { type Acceso, decidirAcceso } from "./decision";
import { crearObtenerClavesAccess, verificarJwtAccess } from "./jwt";
import { LARGO_MINIMO_SECRETO, NOMBRE_COOKIE_SESION, verificarSesion } from "./sesion";

export type Administrador = { correo: string; rol: Rol; via: "access" | "github" | "local" };

/**
 * Evalúa quién hace la petición actual (una sola vez por petición).
 * Lee los secretos del Worker (`ADMIN_EMAILS`, `ADMIN_ROLES`, `GITHUB_*`, `SESION_SECRETO` y,
 * si existe, `ACCESS_*`), el token de Cloudflare Access y la cookie de sesión de GitHub. Ver `decidirAcceso` para las reglas.
 */
export const evaluarAcceso = cache(async (): Promise<Acceso> => {
  const { env } = await getCloudflareContext({ async: true });
  const pedido = await headers();

  const dominioEquipo = env.ACCESS_TEAM_DOMAIN?.trim() ?? "";
  const aud = env.ACCESS_AUD?.trim() ?? "";
  const accessConfigurado = dominioEquipo !== "" && aud !== "";

  const secretoSesion = env.SESION_SECRETO?.trim() ?? "";
  const githubConfigurado =
    (env.GITHUB_CLIENT_ID?.trim() ?? "") !== "" &&
    (env.GITHUB_CLIENT_SECRET?.trim() ?? "") !== "" &&
    secretoSesion.length >= LARGO_MINIMO_SECRETO;

  let correoVerificado: string | null = null;
  const token = pedido.get("cf-access-jwt-assertion");
  if (!accessConfigurado && githubConfigurado) {
    const galleta = (await cookies()).get(NOMBRE_COOKIE_SESION)?.value;
    correoVerificado = await verificarSesion(galleta, secretoSesion, Date.now());
  } else if (accessConfigurado && token) {
    try {
      const { correo } = await verificarJwtAccess(token, {
        dominioEquipo,
        aud,
        ahoraMs: Date.now(),
        obtenerClaves: crearObtenerClavesAccess(dominioEquipo),
      });
      correoVerificado = correo;
    } catch {
      correoVerificado = null; // Token inválido: se trata como si no hubiera sesión.
    }
  }

  return decidirAcceso({
    entorno: env.ENTORNO,
    host: pedido.get("host"),
    accessConfigurado,
    githubConfigurado,
    correoVerificado,
    administradores: interpretarAdministradores(env.ADMIN_EMAILS, env.ADMIN_ROLES),
  });
});

/** El administrador actual, o null si no puede entrar. */
export async function obtenerAdministrador(): Promise<Administrador | null> {
  const acceso = await evaluarAcceso();
  return acceso.permitido ? { correo: acceso.correo, rol: acceso.rol, via: acceso.via } : null;
}

/**
 * Toda acción del panel empieza aquí (docs/arquitectura.md §2.6, regla 3): verifica que haya un
 * administrador válido y que su rol alcance para el módulo. Lanza `ErrorNegocio` si no.
 */
export async function exigirAdministrador(modulo: Modulo): Promise<Administrador> {
  const administrador = await obtenerAdministrador();
  if (!administrador) throw new ErrorNegocio("sin_acceso", "Tu sesión no tiene acceso al panel.");
  if (!puede(administrador.rol, modulo)) {
    throw new ErrorNegocio("sin_permiso", "Tu rol no tiene permiso para hacer esto.");
  }
  return administrador;
}
