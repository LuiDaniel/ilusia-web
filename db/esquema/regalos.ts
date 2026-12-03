import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { enLista, fechaMs, idTexto, marcasDeTiempo } from "./comunes";
import { medios } from "./soporte";
import { clientes, pedidos } from "./ventas";

export const ESTADOS_REGALO = ["borrador", "publicado", "despublicado", "vencido"] as const;
export const ESTADOS_VIP = [
  "consulta",
  "propuesta",
  "adelanto",
  "produccion",
  "revision",
  "entregado",
  "cancelado",
] as const;

/** La página final personalizada que recibe la persona (`/para/[codigo]`). 1 pedido = 1 regalo. */
export const regalos = sqliteTable(
  "regalos",
  {
    id: idTexto(),
    pedidoId: text("pedido_id")
      .notNull()
      .references(() => pedidos.id),
    /** 8 a 10 caracteres sin ambiguos, por ejemplo `k7x2mq9f`. */
    codigo: text("codigo").notNull(),
    /** Copiada del producto al crearse: si el producto cambia de plantilla, el regalo no se rompe. */
    plantilla: text("plantilla").notNull(),
    /** Copiado del pedido. */
    nivel: text("nivel").notNull(),
    datos: text("datos", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    /** Plus: `{ servicio, id }` de YouTube o Spotify (lib/musica.ts). Nunca la URL pegada. */
    musica: text("musica", { mode: "json" }).$type<Record<string, string>>(),
    pregunta: text("pregunta"),
    /** PBKDF2 (Web Crypto) de la respuesta normalizada. */
    respuestaHash: text("respuesta_hash"),
    estado: text("estado", { enum: ESTADOS_REGALO }).notNull().default("borrador"),
    publicadoEn: fechaMs("publicado_en"),
    /** Vacío = permanente. */
    venceEn: fechaMs("vence_en"),
    vecesAbierto: integer("veces_abierto").notNull().default(0),
    abiertoPrimeraVezEn: fechaMs("abierto_primera_vez_en"),
    ultimoAbiertoEn: fechaMs("ultimo_abierto_en"),
    ...marcasDeTiempo(),
  },
  (t) => [
    uniqueIndex("regalos_pedido_unico").on(t.pedidoId),
    uniqueIndex("regalos_codigo_unico").on(t.codigo),
    index("regalos_estado_vence").on(t.estado, t.venceEn),
    check("regalos_estado_ck", enLista(t.estado, ESTADOS_REGALO)),
  ],
);

/** Fotos del regalo, en orden. */
export const regaloMedios = sqliteTable(
  "regalo_medios",
  {
    regaloId: text("regalo_id")
      .notNull()
      .references(() => regalos.id),
    medioId: text("medio_id")
      .notNull()
      .references(() => medios.id),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.regaloId, t.medioId] })],
);

/** Proyectos a medida del servicio VIP. */
export const vipProyectos = sqliteTable(
  "vip_proyectos",
  {
    id: idTexto(),
    clienteId: text("cliente_id")
      .notNull()
      .references(() => clientes.id),
    /** Se crea al aceptar la propuesta. */
    pedidoId: text("pedido_id").references(() => pedidos.id),
    titulo: text("titulo").notNull(),
    estado: text("estado", { enum: ESTADOS_VIP }).notNull().default("consulta"),
    /** Lo que contó el cliente. */
    brief: text("brief").notNull(),
    presupuestoCentimos: integer("presupuesto_centimos"),
    fechaEntrega: fechaMs("fecha_entrega"),
    /** Por ejemplo `vip/ana-y-luis-aniversario`. */
    carpeta: text("carpeta"),
    notas: text("notas").notNull().default(""),
    ...marcasDeTiempo(),
  },
  (t) => [
    index("vip_proyectos_estado").on(t.estado),
    check("vip_proyectos_estado_ck", enLista(t.estado, ESTADOS_VIP)),
  ],
);
