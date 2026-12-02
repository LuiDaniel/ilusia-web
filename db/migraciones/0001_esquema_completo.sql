CREATE TABLE `categorias` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`nombre` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categorias_slug_unico` ON `categorias` (`slug`);--> statement-breakpoint
CREATE TABLE `niveles` (
	`clave` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`bajada` text NOT NULL,
	`beneficios` text NOT NULL,
	`limites` text NOT NULL,
	`recomendado` integer DEFAULT false NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	CONSTRAINT "niveles_clave_ck" CHECK("niveles"."clave" IN ('basico', 'plus', 'vip'))
);
--> statement-breakpoint
CREATE TABLE `producto_categorias` (
	`producto_id` text NOT NULL,
	`categoria_id` text NOT NULL,
	PRIMARY KEY(`producto_id`, `categoria_id`),
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `producto_categorias_categoria` ON `producto_categorias` (`categoria_id`);--> statement-breakpoint
CREATE TABLE `producto_precios` (
	`producto_id` text NOT NULL,
	`nivel` text NOT NULL,
	`precio_centimos` integer NOT NULL,
	`precio_antes_centimos` integer,
	`activo` integer DEFAULT true NOT NULL,
	PRIMARY KEY(`producto_id`, `nivel`),
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nivel`) REFERENCES `niveles`(`clave`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "producto_precios_nivel_ck" CHECK("producto_precios"."nivel" IN ('basico', 'plus', 'vip')),
	CONSTRAINT "producto_precios_monto_ck" CHECK("producto_precios"."precio_centimos" >= 0)
);
--> statement-breakpoint
CREATE TABLE `productos` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`plantilla` text NOT NULL,
	`vista_previa` text NOT NULL,
	`nombre` text NOT NULL,
	`descripcion_corta` text NOT NULL,
	`descripcion` text NOT NULL,
	`tipo` text DEFAULT 'ligera' NOT NULL,
	`estado` text DEFAULT 'borrador' NOT NULL,
	`destacado` integer DEFAULT false NOT NULL,
	`insignia_manual` text,
	`nuevo_hasta` integer,
	`orden` integer DEFAULT 0 NOT NULL,
	`portada_id` text,
	`demo_datos` text DEFAULT '{}' NOT NULL,
	`seo_titulo` text,
	`seo_descripcion` text,
	`ventas_30d` integer DEFAULT 0 NOT NULL,
	`ventas_total` integer DEFAULT 0 NOT NULL,
	`activado_en` integer,
	`archivado_en` integer,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL,
	FOREIGN KEY (`portada_id`) REFERENCES `medios`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "productos_tipo_ck" CHECK("productos"."tipo" IN ('ligera', 'cinematografica')),
	CONSTRAINT "productos_estado_ck" CHECK("productos"."estado" IN ('borrador', 'activo', 'pausado', 'archivado'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `productos_slug_unico` ON `productos` (`slug`);--> statement-breakpoint
CREATE INDEX `productos_estado_destacado_orden` ON `productos` (`estado`,`destacado`,`orden`);--> statement-breakpoint
CREATE INDEX `productos_ventas_30d` ON `productos` (`ventas_30d`);--> statement-breakpoint
CREATE TABLE `regalo_medios` (
	`regalo_id` text NOT NULL,
	`medio_id` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`regalo_id`, `medio_id`),
	FOREIGN KEY (`regalo_id`) REFERENCES `regalos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`medio_id`) REFERENCES `medios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `regalos` (
	`id` text PRIMARY KEY NOT NULL,
	`pedido_id` text NOT NULL,
	`codigo` text NOT NULL,
	`plantilla` text NOT NULL,
	`nivel` text NOT NULL,
	`datos` text DEFAULT '{}' NOT NULL,
	`pregunta` text,
	`respuesta_hash` text,
	`estado` text DEFAULT 'borrador' NOT NULL,
	`publicado_en` integer,
	`vence_en` integer,
	`veces_abierto` integer DEFAULT 0 NOT NULL,
	`abierto_primera_vez_en` integer,
	`ultimo_abierto_en` integer,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL,
	FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "regalos_estado_ck" CHECK("regalos"."estado" IN ('borrador', 'publicado', 'despublicado', 'vencido'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `regalos_pedido_unico` ON `regalos` (`pedido_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `regalos_codigo_unico` ON `regalos` (`codigo`);--> statement-breakpoint
CREATE INDEX `regalos_estado_vence` ON `regalos` (`estado`,`vence_en`);--> statement-breakpoint
CREATE TABLE `vip_proyectos` (
	`id` text PRIMARY KEY NOT NULL,
	`cliente_id` text NOT NULL,
	`pedido_id` text,
	`titulo` text NOT NULL,
	`estado` text DEFAULT 'consulta' NOT NULL,
	`brief` text NOT NULL,
	`presupuesto_centimos` integer,
	`fecha_entrega` integer,
	`carpeta` text,
	`notas` text DEFAULT '' NOT NULL,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL,
	FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "vip_proyectos_estado_ck" CHECK("vip_proyectos"."estado" IN ('consulta', 'propuesta', 'adelanto', 'produccion', 'revision', 'entregado', 'cancelado'))
);
--> statement-breakpoint
CREATE INDEX `vip_proyectos_estado` ON `vip_proyectos` (`estado`);--> statement-breakpoint
CREATE TABLE `auditoria` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`accion` text NOT NULL,
	`entidad` text NOT NULL,
	`entidad_id` text,
	`cambios` text,
	`creado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `auditoria_entidad` ON `auditoria` (`entidad`,`entidad_id`);--> statement-breakpoint
CREATE INDEX `auditoria_fecha` ON `auditoria` (`creado_en`);--> statement-breakpoint
CREATE TABLE `eventos` (
	`id` text PRIMARY KEY NOT NULL,
	`tipo` text NOT NULL,
	`producto_id` text,
	`sesion` text NOT NULL,
	`datos` text,
	`creado_en` integer NOT NULL,
	CONSTRAINT "eventos_tipo_ck" CHECK("eventos"."tipo" IN ('vio_demo', 'escribio_nombre', 'pidio', 'abrio_regalo', 'compartio'))
);
--> statement-breakpoint
CREATE INDEX `eventos_tipo_fecha` ON `eventos` (`tipo`,`creado_en`);--> statement-breakpoint
CREATE TABLE `medios` (
	`id` text PRIMARY KEY NOT NULL,
	`bucket` text NOT NULL,
	`clave` text NOT NULL,
	`tipo_mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`ancho` integer,
	`alto` integer,
	`alt` text,
	`dueno` text NOT NULL,
	`creado_en` integer NOT NULL,
	CONSTRAINT "medios_bucket_ck" CHECK("medios"."bucket" IN ('publico', 'privado')),
	CONSTRAINT "medios_tipo_mime_ck" CHECK("medios"."tipo_mime" IN ('image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'audio/mp4')),
	CONSTRAINT "medios_dueno_ck" CHECK("medios"."dueno" IN ('admin', 'regalo', 'pedido', 'vip'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `medios_clave_unico` ON `medios` (`clave`);--> statement-breakpoint
CREATE TABLE `metricas_diarias` (
	`fecha` text NOT NULL,
	`producto_id` text NOT NULL,
	`vistas_demo` integer DEFAULT 0 NOT NULL,
	`pedidos` integer DEFAULT 0 NOT NULL,
	`ventas` integer DEFAULT 0 NOT NULL,
	`ingresos_centimos` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`fecha`, `producto_id`)
);
--> statement-breakpoint
CREATE TABLE `ajustes` (
	`clave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `anuncios` (
	`id` text PRIMARY KEY NOT NULL,
	`ubicacion` text NOT NULL,
	`titulo` text NOT NULL,
	`texto` text,
	`cta_texto` text,
	`cta_url` text,
	`producto_id` text,
	`imagen_id` text,
	`estilo` text DEFAULT 'normal' NOT NULL,
	`inicia_en` integer,
	`termina_en` integer,
	`prioridad` integer DEFAULT 0 NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`imagen_id`) REFERENCES `medios`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "anuncios_ubicacion_ck" CHECK("anuncios"."ubicacion" IN ('barra_superior', 'banner_inicio', 'hero', 'ficha_producto')),
	CONSTRAINT "anuncios_estilo_ck" CHECK("anuncios"."estilo" IN ('normal', 'acento', 'oscuro'))
);
--> statement-breakpoint
CREATE INDEX `anuncios_ubicacion_activo` ON `anuncios` (`ubicacion`,`activo`);--> statement-breakpoint
CREATE TABLE `campana_productos` (
	`campana_id` text NOT NULL,
	`producto_id` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`campana_id`, `producto_id`),
	FOREIGN KEY (`campana_id`) REFERENCES `campanas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `campanas` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`nombre` text NOT NULL,
	`fecha_evento` integer NOT NULL,
	`mostrar_desde` integer NOT NULL,
	`texto_banner` text NOT NULL,
	`cta_texto` text NOT NULL,
	`cta_url` text NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `campanas_slug_unico` ON `campanas` (`slug`);--> statement-breakpoint
CREATE TABLE `contenido` (
	`clave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `preguntas` (
	`id` text PRIMARY KEY NOT NULL,
	`pregunta` text NOT NULL,
	`respuesta` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `preguntas_activa_orden` ON `preguntas` (`activa`,`orden`);--> statement-breakpoint
CREATE TABLE `testimonios` (
	`id` text PRIMARY KEY NOT NULL,
	`cliente_id` text,
	`nombre_mostrado` text NOT NULL,
	`texto` text,
	`video_id` text,
	`consentimiento` integer DEFAULT false NOT NULL,
	`consentimiento_en` integer,
	`activo` integer DEFAULT false NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`video_id`) REFERENCES `medios`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "testimonios_consentimiento_ck" CHECK("testimonios"."activo" = 0 OR "testimonios"."consentimiento" = 1)
);
--> statement-breakpoint
CREATE TABLE `clientes` (
	`id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`whatsapp` text NOT NULL,
	`email` text,
	`notas` text,
	`creado_en` integer NOT NULL,
	`actualizado_en` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clientes_whatsapp_unico` ON `clientes` (`whatsapp`);--> statement-breakpoint
CREATE TABLE `cupones` (
	`id` text PRIMARY KEY NOT NULL,
	`codigo` text NOT NULL,
	`tipo` text NOT NULL,
	`valor` integer NOT NULL,
	`minimo_centimos` integer DEFAULT 0 NOT NULL,
	`usos_max` integer,
	`usos` integer DEFAULT 0 NOT NULL,
	`inicia_en` integer,
	`termina_en` integer,
	`activo` integer DEFAULT true NOT NULL,
	`creado_en` integer NOT NULL,
	CONSTRAINT "cupones_tipo_ck" CHECK("cupones"."tipo" IN ('porcentaje', 'monto'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cupones_codigo_unico` ON `cupones` (`codigo`);--> statement-breakpoint
CREATE TABLE `pagos` (
	`id` text PRIMARY KEY NOT NULL,
	`pedido_id` text NOT NULL,
	`metodo` text NOT NULL,
	`monto_centimos` integer NOT NULL,
	`estado` text DEFAULT 'pendiente' NOT NULL,
	`referencia` text,
	`comprobante_id` text,
	`datos_proveedor` text,
	`registrado_por` text NOT NULL,
	`creado_en` integer NOT NULL,
	`aprobado_en` integer,
	FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`comprobante_id`) REFERENCES `medios`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "pagos_metodo_ck" CHECK("pagos"."metodo" IN ('yape', 'plin', 'transferencia', 'mercadopago', 'culqi')),
	CONSTRAINT "pagos_estado_ck" CHECK("pagos"."estado" IN ('pendiente', 'aprobado', 'rechazado', 'reembolsado')),
	CONSTRAINT "pagos_monto_ck" CHECK("pagos"."monto_centimos" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pagos_metodo_referencia_unico` ON `pagos` (`metodo`,`referencia`);--> statement-breakpoint
CREATE INDEX `pagos_pedido` ON `pagos` (`pedido_id`);--> statement-breakpoint
CREATE TABLE `pedidos` (
	`id` text PRIMARY KEY NOT NULL,
	`numero` integer NOT NULL,
	`cliente_id` text NOT NULL,
	`producto_id` text NOT NULL,
	`nivel` text NOT NULL,
	`estado` text DEFAULT 'pendiente_pago' NOT NULL,
	`subtotal_centimos` integer NOT NULL,
	`descuento_centimos` integer DEFAULT 0 NOT NULL,
	`total_centimos` integer NOT NULL,
	`cupon_id` text,
	`nombre_para` text,
	`token_acceso_hash` text NOT NULL,
	`token_edicion_hash` text,
	`origen` text,
	`notas_internas` text,
	`vence_pago_en` integer NOT NULL,
	`creado_en` integer NOT NULL,
	`pagado_en` integer,
	`cancelado_en` integer,
	`actualizado_en` integer NOT NULL,
	FOREIGN KEY (`cliente_id`) REFERENCES `clientes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`nivel`) REFERENCES `niveles`(`clave`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`cupon_id`) REFERENCES `cupones`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "pedidos_estado_ck" CHECK("pedidos"."estado" IN ('pendiente_pago', 'pagado', 'publicado', 'cancelado', 'reembolsado')),
	CONSTRAINT "pedidos_nivel_ck" CHECK("pedidos"."nivel" IN ('basico', 'plus', 'vip')),
	CONSTRAINT "pedidos_montos_ck" CHECK("pedidos"."subtotal_centimos" >= 0 AND "pedidos"."descuento_centimos" >= 0 AND "pedidos"."total_centimos" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `pedidos_numero_unico` ON `pedidos` (`numero`);--> statement-breakpoint
CREATE INDEX `pedidos_estado_creado` ON `pedidos` (`estado`,`creado_en`);--> statement-breakpoint
CREATE INDEX `pedidos_cliente` ON `pedidos` (`cliente_id`);--> statement-breakpoint
CREATE INDEX `pedidos_producto` ON `pedidos` (`producto_id`);