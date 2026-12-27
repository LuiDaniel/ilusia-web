CREATE TABLE pedidos (
  id              TEXT PRIMARY KEY,
  codigo          TEXT NOT NULL UNIQUE,      -- corto, para identificar el pago
  producto_id     TEXT REFERENCES productos(id) ON DELETE SET NULL,
  producto_nombre TEXT NOT NULL,             -- copia: no cambia si se edita el producto
  precio          INTEGER NOT NULL,          -- copia, en centavos
  cliente         TEXT NOT NULL,
  contacto        TEXT NOT NULL,
  estado          TEXT NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente','pagado','rechazado','cancelado')),
  nota            TEXT NOT NULL DEFAULT '',
  creado_en       TEXT NOT NULL,
  resuelto_en     TEXT
);

CREATE INDEX pedidos_por_estado ON pedidos (estado, creado_en DESC);
CREATE INDEX pedidos_por_producto ON pedidos (producto_id);

CREATE TABLE paginas (
  id             TEXT PRIMARY KEY,
  codigo         TEXT NOT NULL UNIQUE,       -- el del link: /r/ana-x7k2p9m4qa
  pedido_id      TEXT NOT NULL UNIQUE REFERENCES pedidos(id),
  producto_id    TEXT NOT NULL,
  version        INTEGER NOT NULL,
  datos          TEXT NOT NULL,              -- JSON: valor de cada campo; en las fotos, el archivo
  estado         TEXT NOT NULL DEFAULT 'pendiente'
                 CHECK (estado IN ('pendiente','activa','bloqueada')),
  clave_hash     TEXT NOT NULL,              -- SHA-256 de la clave para editar
  vence_en       TEXT,                       -- vacío hasta confirmar el pago
  creado_en      TEXT NOT NULL,
  actualizado_en TEXT NOT NULL,
  -- Impide borrar una versión que alguien compró.
  FOREIGN KEY (producto_id, version) REFERENCES versiones(producto_id, numero)
);

CREATE INDEX paginas_por_version ON paginas (producto_id, version);
CREATE INDEX paginas_por_vencimiento ON paginas (vence_en);

CREATE TABLE limite_pedidos (
  ip       TEXT PRIMARY KEY,
  desde    INTEGER NOT NULL,                 -- milisegundos
  cantidad INTEGER NOT NULL
);
