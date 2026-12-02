import { esRol, type Rol } from "../../lib/permisos";

/** correo (en minúsculas) → rol. Viene de los secretos `ADMIN_EMAILS` y `ADMIN_ROLES`. */
export type Administradores = ReadonlyMap<string, Rol>;

const lista = (texto: string | undefined) =>
  (texto ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

/**
 * Lee la lista de administradores.
 * - `ADMIN_EMAILS`: quién puede entrar (lista separada por comas).
 * - `ADMIN_ROLES`: `correo:rol,correo2:rol` (roles: dueno, editor, ventas).
 *
 * Reglas (por seguridad, ante la duda se niega el acceso):
 * - Si `ADMIN_ROLES` está vacío, todos los de `ADMIN_EMAILS` son `dueno` (estado inicial: solo tú).
 * - Si `ADMIN_ROLES` tiene contenido, solo entra quien aparece ahí con un rol válido y además
 *   está en `ADMIN_EMAILS`.
 */
export function interpretarAdministradores(
  adminEmails: string | undefined,
  adminRoles: string | undefined,
): Administradores {
  const permitidos = lista(adminEmails);
  const mapa = new Map<string, Rol>();
  const rolesDeclarados = lista(adminRoles);

  if (rolesDeclarados.length === 0) {
    for (const correo of permitidos) mapa.set(correo, "dueno");
    return mapa;
  }

  for (const par of rolesDeclarados) {
    const [correo, rol] = par.split(":").map((x) => x.trim());
    if (correo && rol && esRol(rol) && permitidos.includes(correo)) mapa.set(correo, rol);
  }
  return mapa;
}
