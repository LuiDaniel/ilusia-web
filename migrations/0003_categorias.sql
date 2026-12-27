-- Un producto puede estar en varias categorías: lista JSON de nombres.
ALTER TABLE productos ADD COLUMN categorias TEXT NOT NULL DEFAULT '[]';
UPDATE productos SET categorias = json_array(categoria) WHERE categoria <> '';
ALTER TABLE productos DROP COLUMN categoria;
