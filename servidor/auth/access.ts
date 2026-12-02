import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { headers } from "next/headers";
import { cache } from "react";
import { type Modulo, puede, type Rol } from "../../lib/permisos";
import { ErrorNegocio } from "../comun/errores";
import { interpretarAdministradores } from "./administradores";
import { type Acceso, decidirAcceso } from "./decision";
import { crearObtenerClavesAccess, verificarJwtAccess } from "./jwt";

export type Administrador = { correo: string; rol: Rol; via: "access" | "local" };

/**
 * Evalúa quién hace la petición actual (una sola vez por petición).
 * Lee los secretos del Worker (`ADMIN_EMAILS`, `ADMIN_ROLES`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`)
 * y el token de Cloudflare Access. Ver `decidirAcceso` para las reglas.
 */
export const evaluarAcceso = cache(async (): Promise<Acceso> => {
  const { env } = await getCloudflareContext({ async: true });
  const pedido = await headers();

  const dominioEquipo = env.ACCESS_TEAM_DOMAIN?.trim() ?? "";
  const aud = env.ACCESS_AUD?.trim() ?? "";
  const accessConfigurado = dominioEquipo !== "" && aud !== "";

  let correoVerificado: string | null = null;
  const token = pedido.get("cf-access-jwt-assertion");
  if (accessConfigurado && token) {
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
