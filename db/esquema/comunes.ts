import { type SQL, sql } from "drizzle-orm";
import { integer, text } from "drizzle-orm/sqlite-core";

/** Clave primaria de texto con UUID (docs/base-de-datos.md §8.1). */
export const idTexto = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

/** Fecha guardada como milisegundos UTC. Las columnas terminan en `_en`. */
export const fechaMs = (nombre: string) => integer(nombre, { mode: "timestamp_ms" });

/** `creado_en` y `actualizado_en`, presentes en casi todas las tablas. */
export const marcasDeTiempo = () => ({
  creadoEn: fechaMs("creado_en")
    .notNull()
    .$defaultFn(() => new Date()),
  actualizadoEn: fechaMs("actualizado_en")
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});

/** Booleano de SQLite (0/1). */
export const booleano = (nombre: string) => integer(nombre, { mode: "boolean" });

/**
 * Condición CHECK para una columna con lista cerrada de valores.
 * Los valores son constantes del código (nunca datos de usuarios).
 */
export function enLista(columna: unknown, valores: readonly string[]): SQL {
  const lista = valores.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");
  return sql`${columna} IN (${sql.raw(lista)})`;
}
