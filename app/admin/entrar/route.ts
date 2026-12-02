import { iniciarLoginGithub } from "../../../servidor/auth/loginGithub";

export const dynamic = "force-dynamic";

/** Paso 1 de "Entrar con GitHub". */
export async function GET() {
  return iniciarLoginGithub();
}
