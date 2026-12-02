import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import * as esquema from "./esquema";

/** Crea el cliente de Drizzle sobre una base D1 ya conocida (útil en pruebas y en crons). */
export function crearCliente(bd: D1Database) {
  return drizzle(bd, { schema: esquema });
}

export type Bd = ReturnType<typeof crearCliente>;

/**
 * Obtiene el cliente de la base de datos del Worker actual (binding `DB`).
 * Solo debe llamarse desde `servidor/`, nunca desde un componente.
 */
export function obtenerBd(): Bd {
  const { env } = getCloudflareContext();
  return crearCliente(env.DB);
}
