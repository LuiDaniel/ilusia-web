-- Cuántas veces se abre cada página, en totales por día (src/visitas.ts). Nada identifica a una persona: ni IP ni cookies.
CREATE TABLE visitas (
  dia         TEXT NOT NULL,             -- AAAA-MM-DD, hora de Perú
  pagina      TEXT NOT NULL,             -- inicio, regalos, producto, crear… y "regalo" cuando alguien abre uno ya vendido
  producto_id TEXT NOT NULL DEFAULT '',  -- solo en producto, crear y regalo
  -- Estos tres solo se llenan al llegar desde fuera de la tienda.
  origen      TEXT NOT NULL DEFAULT '',  -- google, tiktok, instagram, facebook, whatsapp, youtube, otro o directo
  lugar       TEXT NOT NULL DEFAULT '',  -- región del Perú, o código del país si es otro
  equipo      TEXT NOT NULL DEFAULT '',  -- celular o computadora
  vistas      INTEGER NOT NULL DEFAULT 0,
  entradas    INTEGER NOT NULL DEFAULT 0, -- de esas, cuántas llegaron desde fuera: son las "visitas" del panel
  PRIMARY KEY (dia, pagina, producto_id, origen, lugar, equipo)
) WITHOUT ROWID;
