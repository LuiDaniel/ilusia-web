import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { productos } from "./catalogo";
import { booleano, enLista, fechaMs, idTexto, marcasDeTiempo } from "./comunes";
import { medios } from "./soporte";
import { clientes } from "./ventas";

export const UBICACIONES_ANUNCIO = [
  "barra_superior",
  "banner_inicio",
  "hero",
  "ficha_producto",
] as const;
export const ESTILOS_ANUNCIO = ["normal", "acento", "oscuro"] as const;

/** Todo lo promocional que se enciende y apaga desde el panel. */
export const anuncios = sqliteTable(
  "anuncios",
  {
    id: idTexto(),
    ubicacion: text("ubicacion", { enum: UBICACIONES_ANUNCIO }).notNull(),
    titulo: text("titulo").notNull(),
    texto: text("texto"),
    ctaTexto: text("cta_texto"),
    ctaUrl: text("cta_url"),
    productoId: text("producto_id").references(() => productos.id),
    imagenId: text("imagen_id").references(() => medios.id),
    estilo: text("estilo", { enum: ESTILOS_ANUNCIO }).notNull().default("normal"),
    iniciaEn: fechaMs("inicia_en"),
    terminaEn: fechaMs("termina_en"),
    /** Si hay varios en la misma ubicación, gana el de mayor prioridad. */
    prioridad: integer("prioridad").notNull().default(0),
    /** Interruptor manual. */
    activo: booleano("activo").notNull().default(true),
    ...marcasDeTiempo(),
  },
  (t) => [
    index("anuncios_ubicacion_activo").on(t.ubicacion, t.activo),
    check("anuncios_ubicacion_ck", enLista(t.ubicacion, UBICACIONES_ANUNCIO)),
    check("anuncios_estilo_ck", enLista(t.estilo, ESTILOS_ANUNCIO)),
  ],
);

/** Fechas especiales (San Valentín, Día de la Madre…). Alimentan el banner con cuenta regresiva. */
export const campanas = sqliteTable(
  "campanas",
  {
    id: idTexto(),
    slug: text("slug").notNull(),
    nombre: text("nombre").notNull(),
    /** Instante UTC del inicio del día del evento en Lima (00:00 de Lima). */
    fechaEvento: fechaMs("fecha_evento").notNull(),
    mostrarDesde: fechaMs("mostrar_desde").notNull(),
    textoBanner: text("texto_banner").notNull(),
    ctaTexto: text("cta_texto").notNull(),
    ctaUrl: text("cta_url").notNull(),
    activa: booleano("activa").notNull().default(true),
    ...marcasDeTiempo(),
  },
  (t) => [uniqueIndex("campanas_slug_unico").on(t.slug)],
);

/** Productos que se destacan durante la campaña (insignia de temporada). */
export const campanaProductos = sqliteTable(
  "campana_productos",
  {
    campanaId: text("campana_id")
      .notNull()
      .references(() => campanas.id),
    productoId: text("producto_id")
      .notNull()
      .references(() => productos.id),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.campanaId, t.productoId] })],
);

/** Textos editables de la tienda (clave → valor), para cambiar copys sin deploy. */
export const contenido = sqliteTable("contenido", {
  clave: text("clave").primaryKey(),
  valor: text("valor", { mode: "json" }).$type<unknown>().notNull(),
  actualizadoEn: fechaMs("actualizado_en")
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});

export const preguntas = sqliteTable(
  "preguntas",
  {
    id: idTexto(),
    pregunta: text("pregunta").notNull(),
    respuesta: text("respuesta").notNull(),
    orden: integer("orden").notNull().default(0),
    activa: booleano("activa").notNull().default(true),
    ...marcasDeTiempo(),
  },
  (t) => [index("preguntas_activa_orden").on(t.activa, t.orden)],
);

/** Nunca se inventan: un testimonio solo se puede activar con consentimiento registrado. */
export const testimonios = sqliteTable(
  "testimonios",
  {
    id: idTexto(),
    clienteId: text("cliente_id").references(() => clientes.id),
    nombreMostrado: text("nombre_mostrado").notNull(),
    texto: text("texto"),
    videoId: text("video_id").references(() => medios.id),
    consentimiento: booleano("consentimiento").notNull().default(false),
    consentimientoEn: fechaMs("consentimiento_en"),
    activo: booleano("activo").notNull().default(false),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [check("testimonios_consentimiento_ck", sql`${t.activo} = 0 OR ${t.consentimiento} = 1`)],
);

/** Configuración del negocio (una fila por clave): WhatsApp, datos de pago, plazos… */
export const ajustes = sqliteTable("ajustes", {
  clave: text("clave").primaryKey(),
  valor: text("valor", { mode: "json" }).$type<unknown>().notNull(),
  actualizadoEn: fechaMs("actualizado_en")
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
});
