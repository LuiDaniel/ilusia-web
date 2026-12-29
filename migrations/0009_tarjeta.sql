-- Pago con tarjeta en Mercado Pago. Guardan el número de su orden (ORD...).
ALTER TABLE pedidos ADD COLUMN cobro TEXT NOT NULL DEFAULT '';      -- la última que abrió el cliente, pagada o no
ALTER TABLE pedidos ADD COLUMN pagado_con TEXT NOT NULL DEFAULT ''; -- la que activó el link; vacío si se confirmó a mano
