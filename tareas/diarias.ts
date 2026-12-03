/**
 * Tareas diarias (cron 08:00 UTC = 03:00 Lima; docs/base-de-datos.md §8.9):
 * 1. `ventas_30d` y `ventas_total` de cada producto (alimentan la insignia «Más pedido»).
 * 2. `metricas_diarias` del día anterior (hora de Lima).
 * 3. Borrar `eventos` de más de 90 días.
 * 4. Borrar de KV las fotos huérfanas (sin fila en `medios`) de más de un día.
 *
 * Corre FUERA de Next.js: sin "server-only"; recibe los bindings como argumentos.
 * SQL directo y en lote para gastar poco CPU.
 */
import { msAFechaLima, sumarDias } from "../lib/fechas";

const MS_DIA = 24 * 60 * 60 * 1000;
const DIAS_EVENTOS = 90;
/** Una foto recién subida tiene su fila un instante después: no se toca hasta pasado un día. */
const EDAD_MINIMA_HUERFANA_MS = MS_DIA;

export type ResultadoDiarias = {
  productos: number;
  metricas: string;
  eventosBorrados: number;
  fotosHuerfanas: number;
};

/** Estados en los que un pedido cuenta como venta (igual que servidor/pedidos/ventas.ts). */
const VENDIDO = "estado IN ('pagado', 'publicado') AND pagado_en IS NOT NULL";

export async function correrDiarias(
  d1: D1Database,
  medios: KVNamespace | undefined,
  ahoraMs: number,
): Promise<ResultadoDiarias> {
  const hace30 = ahoraMs - 30 * MS_DIA;

  // Día anterior en hora de Lima: [inicio, fin).
  const ayer = msAFechaLima(sumarDias(ahoraMs, -1));
  const inicioAyer = Date.parse(`${ayer}T05:00:00Z`); // 00:00 en Lima = 05:00 UTC.
  const finAyer = inicioAyer + MS_DIA;

  const [ventas, , borrados] = await d1.batch([
    d1
      .prepare(
        `UPDATE productos SET
           ventas_30d = (SELECT COUNT(*) FROM pedidos p
                         WHERE p.producto_id = productos.id AND ${VENDIDO} AND p.pagado_en >= ?1),
           ventas_total = (SELECT COUNT(*) FROM pedidos p
                           WHERE p.producto_id = productos.id AND ${VENDIDO})`,
      )
      .bind(hace30),
    d1
      .prepare(
        `INSERT INTO metricas_diarias (fecha, producto_id, vistas_demo, pedidos, ventas, ingresos_centimos)
         SELECT ?1, pr.id,
           (SELECT COUNT(*) FROM eventos e WHERE e.producto_id = pr.id AND e.tipo = 'vio_demo'
              AND e.creado_en >= ?2 AND e.creado_en < ?3),
           (SELECT COUNT(*) FROM pedidos p WHERE p.producto_id = pr.id
              AND p.creado_en >= ?2 AND p.creado_en < ?3),
           (SELECT COUNT(*) FROM pedidos p WHERE p.producto_id = pr.id AND ${VENDIDO}
              AND p.pagado_en >= ?2 AND p.pagado_en < ?3),
           (SELECT COALESCE(SUM(p.total_centimos), 0) FROM pedidos p WHERE p.producto_id = pr.id
              AND ${VENDIDO} AND p.pagado_en >= ?2 AND p.pagado_en < ?3)
         FROM productos pr
         WHERE true
         ON CONFLICT (fecha, producto_id) DO UPDATE SET
           vistas_demo = excluded.vistas_demo, pedidos = excluded.pedidos,
           ventas = excluded.ventas, ingresos_centimos = excluded.ingresos_centimos`,
      )
      .bind(ayer, inicioAyer, finAyer),
    d1.prepare("DELETE FROM eventos WHERE creado_en < ?1").bind(ahoraMs - DIAS_EVENTOS * MS_DIA),
  ]);

  const fotosHuerfanas = medios ? await limpiarFotosHuerfanas(d1, medios, ahoraMs) : 0;

  return {
    productos: ventas?.meta.changes ?? 0,
    metricas: ayer,
    eventosBorrados: borrados?.meta.changes ?? 0,
    fotosHuerfanas,
  };
}

/** Recorre `foto/…` en KV y borra lo que no tiene fila en `medios` (y ya tiene un día). */
async function limpiarFotosHuerfanas(
  d1: D1Database,
  medios: KVNamespace,
  ahoraMs: number,
): Promise<number> {
  let borradas = 0;
  let cursor: string | undefined;
  do {
    // De a 100: D1 acepta como mucho 100 parámetros por consulta.
    const pagina = await medios.list<{ creado?: number }>({ prefix: "foto/", cursor, limit: 100 });
    const claves = pagina.keys;
    if (claves.length > 0) {
      const marcadores = claves.map((_, i) => `?${i + 1}`).join(",");
      const { results } = await d1
        .prepare(`SELECT clave FROM medios WHERE clave IN (${marcadores})`)
        .bind(...claves.map((k) => k.name))
        .all<{ clave: string }>();
      const conFila = new Set(results.map((r) => r.clave));
      for (const k of claves) {
        const creado = k.metadata?.creado ?? 0;
        if (!conFila.has(k.name) && ahoraMs - creado > EDAD_MINIMA_HUERFANA_MS) {
          await medios.delete(k.name);
          borradas++;
        }
      }
    }
    cursor = pagina.list_complete ? undefined : pagina.cursor;
  } while (cursor);
  return borradas;
}
