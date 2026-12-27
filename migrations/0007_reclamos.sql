-- Libro de Reclamaciones: una fila por hoja. La numeración es correlativa y no se repite.
CREATE TABLE reclamos (
  numero        INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo          TEXT NOT NULL CHECK (tipo IN ('reclamo','queja')),
  datos         TEXT NOT NULL,               -- JSON: lo que escribió el cliente
  creado_en     TEXT NOT NULL,
  respuesta     TEXT,
  respondido_en TEXT
);
