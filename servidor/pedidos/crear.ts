import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { clientes, eventos, niveles, pedidos, productoPrecios, productos } from "../../db/esquema";
import { generarToken } from "../../lib/codigos";
import { hashToken } from "../../lib/hash";
import { obtenerAjustes } from "../ajustes/consultas";
import { esChoqueUnico } from "../comun/accion";
import { baseDeDatos, consultaAuditoria } from "../comun/auditoria";
import { ErrorNegocio } from "../comun/errores";
import { obtenerPimienta } from "../comun/secretos";

const MS_HORA = 60 * 60 * 1000;
const INTENTOS_NUMERO = 3;

export type NuevoPedido = {
  producto: { id: string } | { slug: string };
  nivel: "basico" | "plus";
  nombre: string;
  /** Ya normalizado (`51` + 9 dígitos). */
  whatsapp: string;
  nombrePara: string | null;
  /** Correo del administrador si lo crea el panel (queda en `auditoria`). */
  creadoPor?: string;
  /** Identificador aleatorio de la visita, para el evento `pidio` (sin datos personales). */
  sesion?: string;
};

export type PedidoCreado = { id: string; numero: number; tokenAcceso: string };

/**
 * Crea un pedido `pendiente_pago` (docs/flujo-de-compra.md §3.2):
 * - el precio se lee de la base y se COPIA al pedido (nunca se confía en el formulario);
 * - el cliente se reconoce por su WhatsApp (si ya existe, se actualiza su nombre);
 * - el número correlativo se calcula en la misma sentencia y, si dos pedidos chocan, se reintenta;
 * - del token de acceso solo se guarda el hash.
 */
export async function crearPedido(entrada: NuevoPedido): Promise<PedidoCreado> {
  const bd = baseDeDatos();
  const filtroProducto =
    "id" in entrada.producto
      ? eq(productos.id, entrada.producto.id)
      : eq(productos.slug, entrada.producto.slug);

  const [producto] = await bd
    .select({
      id: productos.id,
      nombre: productos.nombre,
      precioCentimos: productoPrecios.precioCentimos,
    })
    .from(productos)
    .innerJoin(
      productoPrecios,
      and(
        eq(productoPrecios.productoId, productos.id),
        eq(productoPrecios.nivel, entrada.nivel),
        eq(productoPrecios.activo, true),
      ),
    )
    .innerJoin(niveles, and(eq(niveles.clave, productoPrecios.nivel), eq(niveles.activo, true)))
    .where(and(filtroProducto, eq(productos.estado, "activo"), isNull(productos.archivadoEn)))
    .limit(1);

  if (!producto) {
    throw new ErrorNegocio(
      "producto_no_disponible",
      "Ese detalle o ese plan ya no está disponible. Elige otro o escríbenos por WhatsApp.",
    );
  }

  const [ajustes, pimienta] = await Promise.all([obtenerAjustes(), obtenerPimienta()]);
  const tokenAcceso = generarToken();
  const tokenAccesoHash = await hashToken(tokenAcceso, pimienta);
  const ahora = Date.now();

  const [cliente] = await bd
    .insert(clientes)
    .values({ nombre: entrada.nombre, whatsapp: entrada.whatsapp })
    .onConflictDoUpdate({
      target: clientes.whatsapp,
      set: { nombre: entrada.nombre, actualizadoEn: new Date(ahora) },
    })
    .returning({ id: clientes.id });
  if (!cliente) throw new Error("No se pudo guardar el cliente.");

  for (let intento = 1; intento <= INTENTOS_NUMERO; intento++) {
    const id = crypto.randomUUID();
    const valores = {
      id,
      numero: sql<number>`(SELECT COALESCE(MAX(${pedidos.numero}), 0) + 1 FROM ${pedidos})`,
      clienteId: cliente.id,
      productoId: producto.id,
      nivel: entrada.nivel,
      subtotalCentimos: producto.precioCentimos,
      descuentoCentimos: 0,
      totalCentimos: producto.precioCentimos,
      nombrePara: entrada.nombrePara,
      tokenAccesoHash,
      vencePagoEn: new Date(ahora + ajustes.horasParaPagar * MS_HORA),
    };

    try {
      const extras = [];
      if (entrada.creadoPor) {
        extras.push(
          consultaAuditoria(bd, {
            actor: entrada.creadoPor,
            accion: "pedido.crear_manual",
            entidad: "pedido",
            entidadId: id,
            // Sin WhatsApp ni nombres en la auditoría: basta con el producto y el plan.
            cambios: { antes: {}, despues: { producto: producto.nombre, nivel: entrada.nivel } },
          }),
        );
      }
      if (entrada.sesion) {
        extras.push(
          bd
            .insert(eventos)
            .values({ tipo: "pidio", productoId: producto.id, sesion: entrada.sesion }),
        );
      }
      const [creado] = await bd
        .batch([
          bd.insert(pedidos).values(valores).returning({ numero: pedidos.numero }),
          ...extras,
        ])
        .then(([filas]) => filas);
      if (!creado) throw new Error("No se pudo crear el pedido.");
      return { id, numero: creado.numero, tokenAcceso };
    } catch (error) {
      // Dos pedidos al mismo tiempo pueden calcular el mismo número: se vuelve a intentar.
      if (intento < INTENTOS_NUMERO && esChoqueUnico(error, "pedidos.numero")) continue;
      throw error;
    }
  }
  throw new Error("No se pudo asignar un número de pedido.");
}
