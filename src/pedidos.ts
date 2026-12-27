import { Hono } from "hono";
import { z } from "zod";
import { valoresParaMostrar } from "./datos";
import { ErrorPanel, noEncontrado } from "./errores";
import { mostrarPagina, orientacionDe, type Pagina } from "./paginas";
import { azar, leerJson, sha256, sinTildes, validar } from "./util";
import { leerVersion } from "./versiones";

const ESTADOS = ["pendiente", "pagado", "rechazado", "cancelado"];

type Pedido = {
  id: string; codigo: string; producto_id: string | null; producto_nombre: string; precio: number;
  cliente: string; contacto: string; estado: string; nota: string; creado_en: string; resuelto_en: string | null;
};

async function buscar(env: Env, id: string): Promise<Pedido> {
  const p = await env.DB.prepare("SELECT * FROM pedidos WHERE id = ?").bind(id).first<Pedido>();
  if (!p) throw noEncontrado("Ese pedido");
  return p;
}
const paginaDe = (env: Env, pedidoId: string) =>
  env.DB.prepare("SELECT * FROM paginas WHERE pedido_id = ?").bind(pedidoId).first<Pagina>();

async function detalle(env: Env, id: string, origen: string) {
  const pedido = await buscar(env, id);
  const p = await paginaDe(env, id);
  const v = p && (await leerVersion(env, p.producto_id, p.version));
  return {
    ...pedido,
    // null: ya se limpió porque venció o nunca se pagó.
    pagina: p && v ? {
      codigo: p.codigo, estado: p.estado, vence_en: p.vence_en, version: p.version, orientacion: await orientacionDe(env, p.producto_id), link: `${origen}/r/${p.codigo}`,
      campos: v.campos.map(({ nombre, etiqueta, tipo }) => ({ nombre, etiqueta, tipo })),
      datos: valoresParaMostrar(v, p.id, JSON.parse(p.datos)),
    } : null,
  };
}
const origen = (c: { req: { url: string } }) => new URL(c.req.url).origin;

function sumarDuracion(env: Env, desde: Date) {
  const vence = new Date(desde);
  vence.setUTCMonth(vence.getUTCMonth() + env.DURACION_MESES);
  return vence.toISOString();
}

export const pedidos = new Hono<{ Bindings: Env }>();

/** Hasta 100 por respuesta; con ?antes=<creado_en del último> se piden los siguientes. */
pedidos.get("/", async (c) => {
  const { estado = "", buscar: texto = "", antes = "9999" } = c.req.query();
  if (estado && !ESTADOS.includes(estado)) throw new ErrorPanel(400, "datos", "Ese estado no existe.");
  const { results } = await c.env.DB.prepare(`SELECT * FROM pedidos
    WHERE (?1 = '' OR estado = ?1) AND creado_en < ?2 ORDER BY creado_en DESC LIMIT ?3`)
    .bind(estado, antes, texto ? 1000 : 100).all<Pedido>();
  const buscado = sinTildes(texto.trim());
  return c.json({ pedidos: results.filter((p) => [p.codigo, p.cliente, p.contacto].some((t) => sinTildes(t).includes(buscado))).slice(0, 100) });
});

pedidos.get("/:id", async (c) => c.json(await detalle(c.env, c.req.param("id"), origen(c))));

pedidos.get("/:id/vista", async (c) => {
  const p = await paginaDe(c.env, c.req.param("id"));
  if (!p) throw noEncontrado("Esa página");
  return mostrarPagina(c.env, p);
});

/** El dinero llegó: activa el link y empieza a contar la duración. También corrige un rechazo por error. */
pedidos.post("/:id/confirmar", async (c) => {
  const { id } = await buscar(c.env, c.req.param("id"));
  const ahora = new Date();
  const [r] = await c.env.DB.batch([
    c.env.DB.prepare(`UPDATE pedidos SET estado = 'pagado', nota = '', resuelto_en = ?2
      WHERE id = ?1 AND estado IN ('pendiente','rechazado') AND EXISTS (SELECT 1 FROM paginas WHERE pedido_id = ?1)`).bind(id, ahora.toISOString()),
    c.env.DB.prepare(`UPDATE paginas SET estado = 'activa', vence_en = ?2 WHERE pedido_id = ?1 AND estado = 'pendiente'
      AND EXISTS (SELECT 1 FROM pedidos WHERE id = ?1 AND estado = 'pagado')`).bind(id, sumarDuracion(c.env, ahora)),
  ]);
  if (!r!.meta.changes) throw new ErrorPanel(409, "cambio_no_permitido", "Este pedido ya está pagado o fue cancelado.");
  return c.json(await detalle(c.env, id, origen(c)));
});

pedidos.post("/:id/rechazar", async (c) => {
  const { nota } = validar(z.object({ nota: z.string().trim().max(300, "La nota admite hasta 300 caracteres.").default("") }), await leerJson(c.req));
  const { id } = await buscar(c.env, c.req.param("id"));
  const r = await c.env.DB.prepare("UPDATE pedidos SET estado = 'rechazado', nota = ?, resuelto_en = ? WHERE id = ? AND estado = 'pendiente'")
    .bind(nota, new Date().toISOString(), id).run();
  if (!r.meta.changes) throw new ErrorPanel(409, "cambio_no_permitido", "Solo se puede rechazar un pedido pendiente.");
  return c.json(await detalle(c.env, id, origen(c)));
});

/** Desactiva o reactiva el link de un pedido pagado, por ejemplo tras una devolución. */
pedidos.post("/:id/pagina", async (c) => {
  const { estado } = validar(z.object({ estado: z.enum(["activa", "bloqueada"], "Elige activa o bloqueada.") }), await leerJson(c.req));
  const { id } = await buscar(c.env, c.req.param("id"));
  const r = await c.env.DB.prepare("UPDATE paginas SET estado = ? WHERE pedido_id = ? AND estado <> 'pendiente'").bind(estado, id).run();
  if (!r.meta.changes) throw new ErrorPanel(409, "cambio_no_permitido", "Confirma primero el pago.");
  return c.json(await detalle(c.env, id, origen(c)));
});

/** Suma otro plazo. Si ya venció, cuenta desde hoy. */
pedidos.post("/:id/renovar", async (c) => {
  const { id } = await buscar(c.env, c.req.param("id"));
  const p = await paginaDe(c.env, id);
  if (!p?.vence_en) throw new ErrorPanel(409, "cambio_no_permitido", "Solo se puede renovar una página pagada que siga guardada.");
  const vence = sumarDuracion(c.env, new Date(Math.max(Date.now(), Date.parse(p.vence_en))));
  // Comparar el valor leído evita sumar dos veces por un doble clic.
  await c.env.DB.prepare("UPDATE paginas SET vence_en = ? WHERE id = ? AND vence_en = ?").bind(vence, p.id, p.vence_en).run();
  return c.json(await detalle(c.env, id, origen(c)));
});

/** Para el cliente que perdió su link de edición. El anterior deja de funcionar. */
pedidos.post("/:id/clave", async (c) => {
  const p = await paginaDe(c.env, c.req.param("id"));
  if (!p) throw noEncontrado("Esa página");
  const clave = azar(32);
  await c.env.DB.prepare("UPDATE paginas SET clave_hash = ? WHERE id = ?").bind(await sha256(clave), p.id).run();
  return c.json({ link_editar: `${origen(c)}/editar/${p.codigo}#${clave}` });
});
