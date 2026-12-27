-- Cómo se mira el regalo: decide si la tienda dibuja el celular de pie o acostado.
ALTER TABLE productos ADD COLUMN orientacion TEXT NOT NULL DEFAULT 'vertical' CHECK (orientacion IN ('vertical','horizontal'));
