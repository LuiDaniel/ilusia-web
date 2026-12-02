import type { NextRequest } from "next/server";
import { terminarLoginGithub } from "../../../../servidor/auth/loginGithub";

export const dynamic = "force-dynamic";

/** Paso 2 de "Entrar con GitHub": GitHub vuelve aquí con `code` y `state`. */
export async function GET(pedido: NextRequest) {
  return terminarLoginGithub(pedido);
}
