-- Avisos de pedidos y pagos para quien vende (src/avisos.ts).
CREATE TABLE avisos (
  destino   TEXT PRIMARY KEY,  -- dirección que da el navegador, o número del chat de Telegram
  tipo      TEXT NOT NULL CHECK (tipo IN ('navegador','telegram')),
  datos     TEXT NOT NULL,     -- JSON: dirección de la tienda y, si es un navegador, sus llaves
  creado_en TEXT NOT NULL
);
-- Lo que la tienda genera sola: la llave con que firma sus avisos y el código para enlazar Telegram.
CREATE TABLE ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);
