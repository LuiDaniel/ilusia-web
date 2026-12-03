import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { and, eq, inArray } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import {
  clientes,
  medios,
  pedidos,
  regaloMedios,
  regalos,
  testimonios,
  vipProyectos,
} from "../../db/esquema";
import { esClienteBorrado, NOMBRE_CLIENTE_BORRADO, whatsappBorrado } from "../../lib/clientes";
import { enTrozos } from "../../lib/listas";
import type { Administrador } from "../auth/access";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ErrorNegocio } from "../comun/errores";

export type ResultadoBorrado = { pedidos: number; regalos: number; fotos: number };

/** D1 acepta como mucho 100 parámetros por consulta: las listas `IN (…)` van por partes. */
const TROZO = 90;

/**
 * Borra los datos personales de un cliente a su pedido (derecho de cancelación, Ley 29733).
 *
 * No se borran filas de ventas: se **anonimizan**, para que las cuentas y las métricas sigan
 * cuadrando. Lo que se quita:
 * - Cliente: nombre, WhatsApp, correo y notas.
 * - Pedidos: «para quién», notas internas y los links (acceso y edición dejan de servir).
 *   Un pedido sin pagar se cancela.
 * - Regalos: textos, música, pregunta secreta y fotos (de D1 y de KV); quedan despublicados.
 * - Testimonios (se borran) y proyectos VIP (sin título, brief ni notas).
 *
 * Se conserva: montos, fechas, producto, plan y el n.º de operación del pago (contabilidad).
 * La auditoría registra solo cantidades, nunca los datos borrados.
 */
export async function borrarDatosCliente(
  clienteId: string,
  admin: Administrador,
  ahora = new Date(),
): Promise<ResultadoBorrado> {
  if (admin.rol !== "dueno") {
    throw new ErrorNegocio("sin_permiso", "Solo el dueño puede borrar los datos de un cliente.");
  }
  const bd = baseDeDatos();
  const [cliente] = await bd
    .select({ id: clientes.id, whatsapp: clientes.whatsapp })
    .from(clientes)
    .where(eq(clientes.id, clienteId))
    .limit(1);
  if (!cliente) throw new ErrorNegocio("no_existe", "Ese cliente ya no existe.");
  if (esClienteBorrado(cliente.whatsapp)) {
    throw new ErrorNegocio("ya_borrado", "Los datos de este cliente ya se borraron.");
  }

  const idsPedidos = (
    await bd.select({ id: pedidos.id }).from(pedidos).where(eq(pedidos.clienteId, clienteId))
  ).map((p) => p.id);

  const idsRegalos: string[] = [];
  for (const trozo of enTrozos(idsPedidos, TROZO)) {
    const filas = await bd
      .select({ id: regalos.id })
      .from(regalos)
      .where(inArray(regalos.pedidoId, trozo));
    idsRegalos.push(...filas.map((r) => r.id));
  }

  const fotos: { id: string; clave: string }[] = [];
  for (const trozo of enTrozos(idsRegalos, TROZO)) {
    fotos.push(
      ...(await bd
        .select({ id: medios.id, clave: medios.clave })
        .from(regaloMedios)
        .innerJoin(medios, eq(medios.id, regaloMedios.medioId))
        .where(inArray(regaloMedios.regaloId, trozo))),
    );
  }

  const lote: BatchItem<"sqlite">[] = [
    bd
      .update(clientes)
      .set({
        nombre: NOMBRE_CLIENTE_BORRADO,
        whatsapp: whatsappBorrado(clienteId),
        email: null,
        notas: null,
      })
      .where(eq(clientes.id, clienteId)),
    bd.delete(testimonios).where(eq(testimonios.clienteId, clienteId)),
    bd
      .update(vipProyectos)
      .set({ titulo: "Proyecto borrado", brief: "", notas: "", carpeta: null })
      .where(eq(vipProyectos.clienteId, clienteId)),
  ];

  for (const trozo of enTrozos(idsPedidos, TROZO)) {
    lote.push(
      // Un valor que no es el hash de ningún token: los links viejos dejan de abrir.
      bd
        .update(pedidos)
        .set({
          nombrePara: null,
          notasInternas: null,
          tokenAccesoHash: "borrado",
          tokenEdicionHash: null,
        })
        .where(inArray(pedidos.id, trozo)),
      bd
        .update(pedidos)
        .set({ estado: "cancelado", canceladoEn: ahora })
        .where(and(inArray(pedidos.id, trozo), eq(pedidos.estado, "pendiente_pago"))),
    );
  }
  for (const trozo of enTrozos(idsRegalos, TROZO)) {
    lote.push(
      bd
        .update(regalos)
        .set({
          datos: {},
          musica: null,
          pregunta: null,
          respuestaHash: null,
          estado: "despublicado",
        })
        .where(inArray(regalos.id, trozo)),
      // Primero la relación y después el medio (la clave foránea lo exige).
      bd.delete(regaloMedios).where(inArray(regaloMedios.regaloId, trozo)),
    );
  }
  for (const trozo of enTrozos(
    fotos.map((f) => f.id),
    TROZO,
  )) {
    lote.push(bd.delete(medios).where(inArray(medios.id, trozo)));
  }

  const resultado: ResultadoBorrado = {
    pedidos: idsPedidos.length,
    regalos: idsRegalos.length,
    fotos: fotos.length,
  };
  lote.push(
    consultaAuditoria(bd, {
      actor: admin.correo,
      accion: "cliente.borrar_datos",
      entidad: "cliente",
      entidadId: clienteId,
      // Solo cantidades: la auditoría nunca guarda los datos que se borraron.
      cambios: { antes: {}, despues: { ...resultado } },
    }),
  );
  await ejecutarLote(bd, lote);

  // Los archivos de las fotos, después del lote. Si algo falla aquí, la limpieza diaria borra
  // lo que quede en KV sin fila en `medios` (tareas/diarias.ts).
  if (fotos.length) {
    const { env } = await getCloudflareContext({ async: true });
    const kv = env.MEDIOS_KV;
    if (kv) await Promise.all(fotos.map((f) => kv.delete(f.clave).catch(() => undefined)));
  }
  return resultado;
}
