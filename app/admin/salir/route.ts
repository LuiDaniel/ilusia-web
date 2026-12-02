import { cerrarSesionGithub } from "../../../servidor/auth/loginGithub";

export const dynamic = "force-dynamic";

/** Cierra la sesión del panel (solo POST: un enlace no puede cerrarla). */
export async function POST() {
  return cerrarSesionGithub();
}
