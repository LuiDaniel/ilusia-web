import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { enLista, fechaMs, idTexto } from "./comunes";

/** Dónde vive el archivo. `kv`: fotos de regalos mientras no haya R2 (decisión 26). */
export const BUCKETS_MEDIO = ["publico", "privado", "kv"] as const;
export const TIPOS_MIME_MEDIO = [
  "image/webp",
  "image/jpeg",
  "image/png",
  "video/mp4",
  "audio/mp4",
] as const;
export const DUENOS_MEDIO = ["admin", "regalo", "pedido", "vip"] as const;
export const TIPOS_EVENTO = [
  "vio_demo",
  "escribio_nombre",
  "pidio",
  "abrio_regalo",
  "compartio",
] as const;

/** Un archivo guardado en R2 o, mientras no haya R2, en KV (fotos de regalos). */
export const medios = sqliteTable(
  "medios",
  {
    id: idTexto(),
    bucket: text("bucket", { enum: BUCKETS_MEDIO }).notNull(),
    clave: text("clave").notNull(),
    tipoMime: text("tipo_mime", { enum: TIPOS_MIME_MEDIO }).notNull(),
    bytes: integer("bytes").notNull(),
    ancho: integer("ancho"),
    alto: integer("alto"),
    alt: text("alt"),
    dueno: text("dueno", { enum: DUENOS_MEDIO }).notNull(),
    creadoEn: fechaMs("creado_en")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("medios_clave_unico").on(t.clave),
    check("medios_bucket_ck", enLista(t.bucket, BUCKETS_MEDIO)),
    check("medios_tipo_mime_ck", enLista(t.tipoMime, TIPOS_MIME_MEDIO)),
    check("medios_dueno_ck", enLista(t.dueno, DUENOS_MEDIO)),
  ],
);

/** Analítica propia, sin datos personales. Se resume cada día en `metricas_diarias`. */
export const eventos = sqliteTable(
  "eventos",
  {
    id: idTexto(),
    tipo: text("tipo", { enum: TIPOS_EVENTO }).notNull(),
    productoId: text("producto_id"),
    /** Identificador aleatorio por visita (no es una cookie de rastreo). */
    sesion: text("sesion").notNull(),
    datos: text("datos", { mode: "json" }).$type<Record<string, string | number | boolean>>(),
    creadoEn: fechaMs("creado_en")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("eventos_tipo_fecha").on(t.tipo, t.creadoEn),
    check("eventos_tipo_ck", enLista(t.tipo, TIPOS_EVENTO)),
  ],
);

export const metricasDiarias = sqliteTable(
  "metricas_diarias",
  {
    /** Día en hora de Lima, formato AAAA-MM-DD. */
    fecha: text("fecha").notNull(),
    productoId: text("producto_id").notNull(),
    vistasDemo: integer("vistas_demo").notNull().default(0),
    pedidos: integer("pedidos").notNull().default(0),
    ventas: integer("ventas").notNull().default(0),
    ingresosCentimos: integer("ingresos_centimos").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.fecha, t.productoId] })],
);

/** Todo cambio hecho desde el panel deja una fila aquí. */
export const auditoria = sqliteTable(
  "auditoria",
  {
    id: idTexto(),
    /** Correo del administrador, `sistema` o `webhook`. */
    actor: text("actor").notNull(),
    /** Por ejemplo `producto.actualizar`, `pedido.confirmar_pago`. */
    accion: text("accion").notNull(),
    entidad: text("entidad").notNull(),
    entidadId: text("entidad_id"),
    cambios: text("cambios", { mode: "json" }).$type<{
      antes?: Record<string, unknown>;
      despues?: Record<string, unknown>;
    }>(),
    creadoEn: fechaMs("creado_en")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index("auditoria_entidad").on(t.entidad, t.entidadId),
    index("auditoria_fecha").on(t.creadoEn),
  ],
);
