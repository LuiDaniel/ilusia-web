import { borrarCarpeta } from "./archivos";
import { carpeta } from "./datos";

const DIA = 24 * 60 * 60 * 1000;
const ESPERA_PAGO = 14; // días que se guarda un pedido sin pagar o rechazado
const GRACIA = 30; // días que se guarda una página vencida, por si se renueva
const LIBRO = 2 * 366; // días que la ley obliga a guardar cada hoja de reclamación
const LOTE = 100; // por día; lo que sobra se hace al día siguiente

/** Borra datos personales, fotos y audios que ya no hacen falta. Los pedidos quedan como registro de ventas. */
export async function limpiar(env: Env, ahora = Date.now()) {
  const hace = (dias: number) => new Date(ahora - dias * DIA).toISOString();
  await env.DB.batch([
    env.DB.prepare("UPDATE pedidos SET estado = 'cancelado', resuelto_en = ? WHERE estado = 'pendiente' AND creado_en < ?")
      .bind(new Date(ahora).toISOString(), hace(ESPERA_PAGO)),
    // Un rechazo todavía se puede corregir; al cancelarlo ya no.
    env.DB.prepare("UPDATE pedidos SET estado = 'cancelado' WHERE estado = 'rechazado' AND resuelto_en < ?").bind(hace(ESPERA_PAGO)),
    env.DB.prepare("DELETE FROM reclamos WHERE respondido_en IS NOT NULL AND creado_en < ?").bind(hace(LIBRO)),
    env.DB.prepare("DELETE FROM limite_pedidos WHERE desde < ?").bind(ahora - DIA),
    env.DB.prepare("DELETE FROM intentos_acceso WHERE bloqueado_hasta <= ?").bind(ahora),
  ]);
  const { results } = await env.DB.prepare(`SELECT id FROM paginas
    WHERE vence_en < ? OR pedido_id IN (SELECT id FROM pedidos WHERE estado = 'cancelado') LIMIT ?`)
    .bind(hace(GRACIA), LOTE).all<{ id: string }>();
  for (const { id } of results) {
    await borrarCarpeta(env, carpeta(id));
    await env.DB.prepare("DELETE FROM paginas WHERE id = ?").bind(id).run();
  }
  return results.length;
}
