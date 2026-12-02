import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { ESTADOS_PEDIDO } from "../../lib/pedidos";
import { CLAVES_NIVEL, niveles, productos } from "./catalogo";
import { booleano, enLista, fechaMs, idTexto, marcasDeTiempo } from "./comunes";
import { medios } from "./soporte";

// Fuente única de los estados del pedido: lib/pedidos.ts (también la usan las reglas puras).
export { ESTADOS_PEDIDO };
export const METODOS_PAGO = ["yape", "plin", "transferencia", "mercadopago", "culqi"] as const;
export const ESTADOS_PAGO = ["pendiente", "aprobado", "rechazado", "reembolsado"] as const;
export const TIPOS_CUPON = ["porcentaje", "monto"] as const;

export const clientes = sqliteTable(
  "clientes",
  {
    id: idTexto(),
    nombre: text("nombre").notNull(),
    /** Normalizado: `51` + 9 dígitos. */
    whatsapp: text("whatsapp").notNull(),
    email: text("email"),
    /** Notas internas. */
    notas: text("notas"),
    ...marcasDeTiempo(),
  },
  (t) => [uniqueIndex("clientes_whatsapp_unico").on(t.whatsapp)],
);

/** Cupones de descuento (fase 6). */
export const cupones = sqliteTable(
  "cupones",
  {
    id: idTexto(),
    /** En mayúsculas. */
    codigo: text("codigo").notNull(),
    tipo: text("tipo", { enum: TIPOS_CUPON }).notNull(),
    valor: integer("valor").notNull(),
    minimoCentimos: integer("minimo_centimos").notNull().default(0),
    usosMax: integer("usos_max"),
    usos: integer("usos").notNull().default(0),
    iniciaEn: fechaMs("inicia_en"),
    terminaEn: fechaMs("termina_en"),
    activo: booleano("activo").notNull().default(true),
    creadoEn: fechaMs("creado_en")
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("cupones_codigo_unico").on(t.codigo),
    check("cupones_tipo_ck", enLista(t.tipo, TIPOS_CUPON)),
  ],
);

export const pedidos = sqliteTable(
  "pedidos",
  {
    id: idTexto(),
    /**
     * Número correlativo para hablar con el cliente (`ILU-0042`).
     * SQLite solo autoincrementa claves primarias, así que se asigna al crear el pedido
     * con `COALESCE(MAX(numero), 0) + 1` en la misma sentencia (fase 3).
     */
    numero: integer("numero").notNull(),
    clienteId: text("cliente_id")
      .notNull()
      .references(() => clientes.id),
    productoId: text("producto_id")
      .notNull()
      .references(() => productos.id),
    nivel: text("nivel", { enum: CLAVES_NIVEL })
      .notNull()
      .references(() => niveles.clave),
    estado: text("estado", { enum: ESTADOS_PEDIDO }).notNull().default("pendiente_pago"),
    /** Precio al momento de comprar: se copia, no se referencia. */
    subtotalCentimos: integer("subtotal_centimos").notNull(),
    descuentoCentimos: integer("descuento_centimos").notNull().default(0),
    totalCentimos: integer("total_centimos").notNull(),
    cuponId: text("cupon_id").references(() => cupones.id),
    /** El nombre que escribió en la tienda (se precarga en el editor). */
    nombrePara: text("nombre_para"),
    tokenAccesoHash: text("token_acceso_hash").notNull(),
    /** Se crea al confirmar el pago. */
    tokenEdicionHash: text("token_edicion_hash"),
    origen: text("origen", { mode: "json" }).$type<{
      utm_source?: string;
      utm_campaign?: string;
      pagina_entrada?: string;
    }>(),
    notasInternas: text("notas_internas"),
    vencePagoEn: fechaMs("vence_pago_en").notNull(),
    creadoEn: fechaMs("creado_en")
      .notNull()
      .$defaultFn(() => new Date()),
    pagadoEn: fechaMs("pagado_en"),
    canceladoEn: fechaMs("cancelado_en"),
    actualizadoEn: fechaMs("actualizado_en")
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date()),
  },
  (t) => [
    uniqueIndex("pedidos_numero_unico").on(t.numero),
    index("pedidos_estado_creado").on(t.estado, t.creadoEn),
    index("pedidos_cliente").on(t.clienteId),
    index("pedidos_producto").on(t.productoId),
    check("pedidos_estado_ck", enLista(t.estado, ESTADOS_PEDIDO)),
    check("pedidos_nivel_ck", enLista(t.nivel, CLAVES_NIVEL)),
    check(
      "pedidos_montos_ck",
      sql`${t.subtotalCentimos} >= 0 AND ${t.descuentoCentimos} >= 0 AND ${t.totalCentimos} >= 0`,
    ),
  ],
);

/** Un pedido puede tener varios pagos (VIP: adelanto y saldo; reintentos de pasarela). */
export const pagos = sqliteTable(
  "pagos",
  {
    id: idTexto(),
    pedidoId: text("pedido_id")
      .notNull()
      .references(() => pedidos.id),
    metodo: text("metodo", { enum: METODOS_PAGO }).notNull(),
    montoCentimos: integer("monto_centimos").notNull(),
    estado: text("estado", { enum: ESTADOS_PAGO }).notNull().default("pendiente"),
    /** N.º de operación o ID de la pasarela. Único por método. */
    referencia: text("referencia"),
    comprobanteId: text("comprobante_id").references(() => medios.id),
    datosProveedor: text("datos_proveedor", { mode: "json" }).$type<Record<string, unknown>>(),
    /** Correo del administrador o `webhook`. */
    registradoPor: text("registrado_por").notNull(),
    creadoEn: fechaMs("creado_en")
      .notNull()
      .$defaultFn(() => new Date()),
    aprobadoEn: fechaMs("aprobado_en"),
  },
  (t) => [
    // Evita registrar dos veces el mismo Yape. Las referencias vacías (NULL) no chocan entre sí.
    uniqueIndex("pagos_metodo_referencia_unico").on(t.metodo, t.referencia),
    index("pagos_pedido").on(t.pedidoId),
    check("pagos_metodo_ck", enLista(t.metodo, METODOS_PAGO)),
    check("pagos_estado_ck", enLista(t.estado, ESTADOS_PAGO)),
    check("pagos_monto_ck", sql`${t.montoCentimos} >= 0`),
  ],
);
