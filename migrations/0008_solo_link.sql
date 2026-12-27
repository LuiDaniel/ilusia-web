-- Productos que no salen en el catálogo ni en Google, por ejemplo las páginas VIP: se abren solo con su link.
ALTER TABLE productos ADD COLUMN solo_link INTEGER NOT NULL DEFAULT 0 CHECK (solo_link IN (0, 1));
