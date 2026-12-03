PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_medios` (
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
	CONSTRAINT "medios_bucket_ck" CHECK("__new_medios"."bucket" IN ('publico', 'privado', 'kv')),
	CONSTRAINT "medios_tipo_mime_ck" CHECK("__new_medios"."tipo_mime" IN ('image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'audio/mp4')),
	CONSTRAINT "medios_dueno_ck" CHECK("__new_medios"."dueno" IN ('admin', 'regalo', 'pedido', 'vip'))
);
--> statement-breakpoint
INSERT INTO `__new_medios`("id", "bucket", "clave", "tipo_mime", "bytes", "ancho", "alto", "alt", "dueno", "creado_en") SELECT "id", "bucket", "clave", "tipo_mime", "bytes", "ancho", "alto", "alt", "dueno", "creado_en" FROM `medios`;--> statement-breakpoint
DROP TABLE `medios`;--> statement-breakpoint
ALTER TABLE `__new_medios` RENAME TO `medios`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `medios_clave_unico` ON `medios` (`clave`);--> statement-breakpoint
ALTER TABLE `regalos` ADD `musica` text;