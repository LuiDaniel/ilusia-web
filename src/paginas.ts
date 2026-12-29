import { Hono } from "hono";
import { z } from "zod";
import { servir } from "./archivos";
import { conImagen } from "./compartir";
import { paraCliente } from "./campos";
import { borrarArchivos, carpeta, esArchivo, guardarArchivos, recibirDatos, valoresParaMostrar } from "./datos";
import { ErrorPanel, noEncontrado } from "./errores";
import { contarEnvio } from "./limite";
import { abrirCobro, aceptaTarjeta, revisarCobro } from "./pagos";
import { leerJson, sha256, validar } from "./util";
import { leerVersion, mostrarVersion } from "./versiones";
import { contarRegalo } from "./visitas";
import { qrDeYape } from "./yape";

export type Pagina = {
  id: string; codigo: string; pedido_id: string; producto_id: string; version: number; datos: string;
  estado: "pendiente" | "activa" | "bloqueada"; clave_hash: string; vence_en: string | null;
};

const vencida = (p: Pagina) => p.vence_en !== null && p.vence_en <= new Date().toISOString();

export const orientacionDe = async (env: Env, productoId: string) =>
  (await env.DB.prepare("SELECT orientacion FROM productos WHERE id = ?").bind(productoId).first<string>("orientacion")) ?? "vertical";

export async function mostrarPagina(env: Env, p: Pagina, marcaDeAgua = false) {
  const v = await leerVersion(env, p.producto_id, p.version);
  if (!v) throw noEncontrado("Esa página");
  const valores = valoresParaMostrar(v, p.id, JSON.parse(p.datos));
  // Si el cliente no puso su canción, suena la del producto.
  for (const c of v.campos) if (c.tipo === "audio") valores[c.nombre] ||= c.ejemplo;
  return mostrarVersion(env, v, valores, { marcaDeAgua });
}

/* ---------- Lo que ve la persona que recibe el regalo ---------- */

const aviso = (titulo: string, texto: string, estado: number) => new Response(
  `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo} · Diluzes</title><link rel="icon" href="/img/icono.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/tienda.css"></head>`
  + `<body><main class="ancho perdida"><h1>${titulo}</h1><p class="suave">${texto}</p></main></body></html>`,
  { status: estado, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

export const publico = new Hono<{ Bindings: Env }>();

publico.get("/r/:codigo", async (c) => {
  const p = await c.env.DB.prepare("SELECT * FROM paginas WHERE codigo = ?").bind(c.req.param("codigo")).first<Pagina>();
  if (!p || p.estado !== "activa") return aviso("No encontramos esta página", "Revisa que el link esté completo o pídeselo de nuevo a quien te lo envió.", 404);
  if (vencida(p)) return aviso("Esta página ya venció", "Quien te la envió puede escribirnos para renovarla.", 410);
  contarRegalo(c, p.producto_id);
  return conImagen(c, await mostrarPagina(c.env, p), `/archivos/${p.producto_id}/v${p.version}/`);
});

// También entrega las canciones de los clientes.
publico.get("/fotos/:id/:nombre", async (c) => {
  const { id, nombre } = c.req.param();
  if (!/^[0-9a-f-]+\.(jpg|png|webp|mp3|m4a)$/.test(nombre)) throw noEncontrado("Ese archivo");
  const p = await c.env.DB.prepare("SELECT * FROM paginas WHERE id = ?").bind(id).first<Pagina>();
  if (!p || p.estado === "bloqueada" || vencida(p)) throw noEncontrado("Ese archivo");
  return servir(c.env, carpeta(id) + nombre, nombre, c.req.raw, "private, max-age=3600");
});

/* ---------- Edición con la clave secreta: Authorization: Bearer <clave> ---------- */

export const editar = new Hono<{ Bindings: Env }>();

async function conClave(env: Env, codigo: string, autorizacion: string | undefined): Promise<Pagina> {
  const clave = /^Bearer (\w{32})$/.exec(autorizacion ?? "")?.[1] ?? "";
  const p = await env.DB.prepare("SELECT * FROM paginas WHERE codigo = ? AND clave_hash = ?")
    .bind(codigo, await sha256(clave)).first<Pagina>();
  if (!p) throw new ErrorPanel(401, "clave", "Este link para editar no es válido.");
  if (p.estado === "bloqueada") throw new ErrorPanel(403, "bloqueada", "Esta página está desactivada. Escríbenos para ayudarte.");
  if (vencida(p)) throw new ErrorPanel(410, "vencida", "Esta página ya venció.");
  return p;
}

editar.get("/:codigo", async (c) => {
  const autorizacion = c.req.header("Authorization");
  let p = await conClave(c.env, c.req.param("codigo"), autorizacion);
  let cobro = "";
  if (p.estado === "pendiente") {
    const orden = await c.env.DB.prepare("SELECT cobro FROM pedidos WHERE id = ?").bind(p.pedido_id).first<string>("cobro");
    // Si Mercado Pago no responde, la página se muestra igual.
    if (orden) cobro = await revisarCobro(c.env, orden).catch((e) => { console.error(e); return ""; });
    if (orden) p = await conClave(c.env, p.codigo, autorizacion);
  }
  const [v, orientacion, tarjeta, yape, pedido] = await Promise.all([
    leerVersion(c.env, p.producto_id, p.version),
    orientacionDe(c.env, p.producto_id),
    aceptaTarjeta(c.env, p.producto_id),
    qrDeYape(c.env),
    c.env.DB.prepare("SELECT codigo, producto_nombre, precio, estado, contacto FROM pedidos WHERE id = ?").bind(p.pedido_id)
      .first<{ codigo: string; producto_nombre: string; precio: number; estado: string; contacto: string }>(),
  ]);
  if (!v || !pedido) throw noEncontrado("Esa página");
  return c.json({
    pedido: pedido.codigo, producto: pedido.producto_nombre, precio: pedido.precio, estado: pedido.estado,
    tarjeta, cobro, // si puede pagar con tarjeta y cómo va el pago que abrió: "", "revision" o "fallo"
    yape, // la imagen del QR, o null si todavía no se subió: ahí el pago se coordina por WhatsApp
    contacto: pedido.contacto, // para que el cliente se envíe su link a su propio WhatsApp
    link: p.estado === "activa" ? `${new URL(c.req.url).origin}/r/${p.codigo}` : null,
    vence_en: p.vence_en, orientacion, campos: paraCliente(v.campos), datos: valoresParaMostrar(v, p.id, JSON.parse(p.datos)),
  });
});

editar.post("/:codigo/tarjeta", async (c) => {
  const p = await conClave(c.env, c.req.param("codigo"), c.req.header("Authorization"));
  const { correo } = validar(z.object({ correo: z.string("Escribe tu correo.").trim().max(128, "Ese correo es muy largo.").pipe(z.email("Escribe un correo válido.")) }), await leerJson(c.req));
  await contarEnvio(c.env, `tarjeta:${c.req.header("CF-Connecting-IP") ?? "local"}`, "Hiciste muchos intentos seguidos. Vuelve a probar en una hora.");
  // Vuelve sin la clave de edición: Mercado Pago no tiene por qué verla. El navegador la recuerda (Mis pedidos).
  return c.json({ url: await abrirCobro(c.env, p.pedido_id, correo, `${new URL(c.req.url).origin}/editar/${p.codigo}`) });
});

editar.get("/:codigo/vista", async (c) => {
  const p = await conClave(c.env, c.req.param("codigo"), c.req.header("Authorization"));
  return mostrarPagina(c.env, p, p.estado !== "activa");
});

editar.put("/:codigo", async (c) => {
  const p = await conClave(c.env, c.req.param("codigo"), c.req.header("Authorization"));
  const v = await leerVersion(c.env, p.producto_id, p.version);
  if (!v) throw noEncontrado("Esa página");
  const previos = JSON.parse(p.datos) as Record<string, string>;
  const { datos, nuevas } = await recibirDatos(c.req.raw, v, previos);
  const nombresNuevos = nuevas.map((n) => n.nombre);
  try {
    await guardarArchivos(c.env, p.id, nuevas);
    // Si otra pestaña guardó antes, no se pisan sus cambios ni se pierden sus archivos.
    const r = await c.env.DB.prepare("UPDATE paginas SET datos = ?, actualizado_en = ? WHERE id = ? AND datos = ?")
      .bind(JSON.stringify(datos), new Date().toISOString(), p.id, p.datos).run();
    if (!r.meta.changes) throw new ErrorPanel(409, "cambio_simultaneo", "La página cambió mientras guardabas. Vuelve a cargarla.");
  } catch (e) {
    await borrarArchivos(c.env, p.id, nombresNuevos).catch(() => {});
    throw e;
  }
  const usados = new Set(Object.values(datos));
  await borrarArchivos(c.env, p.id, v.campos.filter(esArchivo).map((x) => previos[x.nombre]).filter((n): n is string => Boolean(n) && !usados.has(n!)));
  return c.json({ datos: valoresParaMostrar(v, p.id, datos) });
});
