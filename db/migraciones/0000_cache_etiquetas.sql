-- Tabla que usa OpenNext (d1-next-tag-cache) para saber qué etiquetas se revalidaron.
-- Las columnas salen de las consultas del propio adaptador (INSERT/SELECT en revalidations).
-- Se escribe con INSERT sin upsert, por eso la etiqueta es única con ON CONFLICT REPLACE:
-- al revalidar de nuevo la misma etiqueta, la fila se reemplaza en vez de fallar.
-- No va en db/esquema/ porque Drizzle no puede expresar ON CONFLICT REPLACE.
CREATE TABLE IF NOT EXISTS revalidations (
  tag TEXT NOT NULL,
  revalidatedAt INTEGER NOT NULL,
  stale INTEGER,
  expire INTEGER,
  UNIQUE (tag) ON CONFLICT REPLACE
);
