CREATE TABLE productos (
  id             TEXT PRIMARY KEY,
  slug           TEXT NOT NULL UNIQUE,
  nombre         TEXT NOT NULL,
  descripcion    TEXT NOT NULL DEFAULT '',
  categoria      TEXT NOT NULL DEFAULT '',
  precio         INTEGER CHECK (precio >= 0),  -- en centavos; vacío mientras sea borrador
  portada        TEXT,                         -- nombre del archivo en R2
  estado         TEXT NOT NULL DEFAULT 'borrador'
                 CHECK (estado IN ('borrador','publicado','oculto','archivado')),
  version_actual INTEGER,                      -- vacío hasta la primera subida
  creado_en      TEXT NOT NULL,
  actualizado_en TEXT NOT NULL
);

CREATE INDEX productos_por_estado ON productos (estado, actualizado_en DESC);

CREATE TABLE versiones (
  producto_id TEXT NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
  numero      INTEGER NOT NULL,
  campos      TEXT NOT NULL,  -- JSON: configuración de cada campo
  archivos    TEXT NOT NULL,  -- JSON: nombre, tamaño y clave en R2 de cada archivo
  creado_en   TEXT NOT NULL,
  PRIMARY KEY (producto_id, numero)
);

CREATE TABLE intentos_acceso (
  ip              TEXT PRIMARY KEY,
  fallos          INTEGER NOT NULL,
  bloqueado_hasta INTEGER NOT NULL DEFAULT 0  -- milisegundos
);
