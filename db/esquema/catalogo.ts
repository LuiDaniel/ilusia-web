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
import { booleano, enLista, fechaMs, idTexto, marcasDeTiempo } from "./comunes";
import { medios } from "./soporte";

export const TIPOS_PRODUCTO = ["ligera", "cinematografica"] as const;
export const ESTADOS_PRODUCTO = ["borrador", "activo", "pausado", "archivado"] as const;
export const CLAVES_NIVEL = ["basico", "plus", "vip"] as const;

export type BeneficioNivel = { texto: string; incluido: boolean };

/** Lo que permite cada nivel. Fuente de verdad: nunca se escribe "5 fotos" fijo en el código. */
export type LimitesNivel = {
  fotos: number;
  musica: boolean;
  pregunta_secreta: boolean;
  aviso_apertura: boolean;
  dias_vigencia: number | null;
};

export const categorias = sqliteTable(
  "categorias",
  {
    id: idTexto(),
    slug: text("slug").notNull(),
    nombre: text("nombre").notNull(),
    orden: integer("orden").notNull().default(0),
    activa: booleano("activa").notNull().default(true),
    ...marcasDeTiempo(),
  },
  (t) => [uniqueIndex("categorias_slug_unico").on(t.slug)],
);

/** Planes: Básico, Plus y VIP. Alimentan la sección "Planes". */
export const niveles = sqliteTable(
  "niveles",
  {
    clave: text("clave", { enum: CLAVES_NIVEL }).primaryKey(),
    nombre: text("nombre").notNull(),
    bajada: text("bajada").notNull(),
    beneficios: text("beneficios", { mode: "json" }).$type<BeneficioNivel[]>().notNull(),
    limites: text("limites", { mode: "json" }).$type<LimitesNivel>().notNull(),
    recomendado: booleano("recomendado").notNull().default(false),
    orden: integer("orden").notNull().default(0),
    activo: booleano("activo").notNull().default(true),
  },
  (t) => [check("niveles_clave_ck", enLista(t.clave, CLAVES_NIVEL))],
);

export const productos = sqliteTable(
  "productos",
  {
    id: idTexto(),
    slug: text("slug").notNull(),
    /** Clave en `plantillas/index.ts`. El panel valida que exista. */
    plantilla: text("plantilla").notNull(),
    /** Clave de la mini demo en `componentes/vistas-previas/`. */
    vistaPrevia: text("vista_previa").notNull(),
    nombre: text("nombre").notNull(),
    descripcionCorta: text("descripcion_corta").notNull(),
    descripcion: text("descripcion").notNull(),
    tipo: text("tipo", { enum: TIPOS_PRODUCTO }).notNull().default("ligera"),
    estado: text("estado", { enum: ESTADOS_PRODUCTO }).notNull().default("borrador"),
    destacado: booleano("destacado").notNull().default(false),
    insigniaManual: text("insignia_manual"),
    nuevoHasta: fechaMs("nuevo_hasta"),
    orden: integer("orden").notNull().default(0),
    portadaId: text("portada_id").references(() => medios.id),
    demoDatos: text("demo_datos", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    seoTitulo: text("seo_titulo"),
    seoDescripcion: text("seo_descripcion"),
    /** Calculado por un cron diario (fase 4). */
    ventas30d: integer("ventas_30d").notNull().default(0),
    ventasTotal: integer("ventas_total").notNull().default(0),
    activadoEn: fechaMs("activado_en"),
    archivadoEn: fechaMs("archivado_en"),
    ...marcasDeTiempo(),
  },
  (t) => [
    uniqueIndex("productos_slug_unico").on(t.slug),
    index("productos_estado_destacado_orden").on(t.estado, t.destacado, t.orden),
    index("productos_ventas_30d").on(t.ventas30d),
    check("productos_tipo_ck", enLista(t.tipo, TIPOS_PRODUCTO)),
    check("productos_estado_ck", enLista(t.estado, ESTADOS_PRODUCTO)),
  ],
);

export const productoCategorias = sqliteTable(
  "producto_categorias",
  {
    productoId: text("producto_id")
      .notNull()
      .references(() => productos.id),
    categoriaId: text("categoria_id")
      .notNull()
      .references(() => categorias.id),
  },
  (t) => [
    primaryKey({ columns: [t.productoId, t.categoriaId] }),
    index("producto_categorias_categoria").on(t.categoriaId),
  ],
);

export const productoPrecios = sqliteTable(
  "producto_precios",
  {
    productoId: text("producto_id")
      .notNull()
      .references(() => productos.id),
    nivel: text("nivel", { enum: CLAVES_NIVEL })
      .notNull()
      .references(() => niveles.clave),
    precioCentimos: integer("precio_centimos").notNull(),
    precioAntesCentimos: integer("precio_antes_centimos"),
    activo: booleano("activo").notNull().default(true),
  },
  (t) => [
    primaryKey({ columns: [t.productoId, t.nivel] }),
    check("producto_precios_nivel_ck", enLista(t.nivel, CLAVES_NIVEL)),
    check("producto_precios_monto_ck", sql`${t.precioCentimos} >= 0`),
  ],
);
