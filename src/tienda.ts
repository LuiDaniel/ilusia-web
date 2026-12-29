import { Hono } from "hono";
import { z } from "zod";
import { avisarVenta, soles } from "./avisos";
import { paraCliente, validarDatos, valoresDeEjemplo } from "./campos";
import { borrarArchivos, guardarArchivos, recibirDatos } from "./datos";
import { noEncontrado } from "./errores";
import { contarEnvio } from "./limite";
import { confirmarPago } from "./pagos";
import { aSlug, azar, leerJson, sha256, validar } from "./util";
import { leerVersion, mostrarVersion, type Version } from "./versiones";

type EnVenta = {
  id: string; slug: string; nombre: string; descripcion: string; categorias: string;
  precio: number; portada: string; version_actual: number; orientacion: string; solo_link: number;
};

const esquemaContacto = z.object({
  cliente: z.string("Escribe tu nombre.").trim().min(1, "Escribe tu nombre.").max(60, "Tu nombre admite hasta 60 caracteres."),
  contacto: z.string("Escribe tu número de WhatsApp.").transform((t) => t.replace(/[\s().-]/g, ""))
    .refine((t) => /^\+?\d{7,15}$/.test(t), "Escribe un número de WhatsApp válido.")
    .transform((t) => (/^9\d{8}$/.test(t) ? `+51${t}` : t)), // celular de Perú sin código: sin él, el link de WhatsApp no abre
});

const tarjeta = (p: EnVenta) => ({
  slug: p.slug, nombre: p.nombre, descripcion: p.descripcion, categorias: JSON.parse(p.categorias) as string[],
  precio: p.precio, portada: `/portadas/${p.id}/${p.portada}`, orientacion: p.orientacion,
});

/** Lo que se ve al compartir el link de un producto. */
export async function resumenEnVenta(env: Env, slug: string) {
  const p = await env.DB.prepare("SELECT * FROM productos WHERE slug = ? AND estado = 'publicado'").bind(slug).first<EnVenta>();
  return p && { ...tarjeta(p), soloLink: p.solo_link === 1 };
}

/** Los productos del catálogo, para el mapa del sitio. */
export const enVentaParaMapa = async (env: Env) =>
  (await env.DB.prepare("SELECT slug, actualizado_en FROM productos WHERE estado = 'publicado' AND solo_link = 0 ORDER BY creado_en DESC").all<{ slug: string; actualizado_en: string }>()).results;

async function enVenta(env: Env, slug: string): Promise<{ p: EnVenta; v: Version }> {
  const p = await env.DB.prepare("SELECT * FROM productos WHERE slug = ? AND estado = 'publicado'").bind(slug).first<EnVenta>();
  const v = p && (await leerVersion(env, p.id, p.version_actual));
  if (!p || !v) throw noEncontrado();
  return { p, v };
}

/** El link empieza con el nombre de la persona, si la plantilla lo pide. */
function codigoDePagina(v: Version, datos: Record<string, string>, slug: string) {
  const campo = v.campos.find((c) => c.tipo === "texto" && /nombre|para/.test(c.nombre) && datos[c.nombre]);
  const inicio = (campo && aSlug(datos[campo.nombre]!, 20)) || aSlug(slug, 20);
  return `${inicio}-${azar(10)}`;
}

export const tienda = new Hono<{ Bindings: Env }>();

tienda.get("/productos", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT * FROM productos WHERE estado = 'publicado' AND solo_link = 0 ORDER BY creado_en DESC").all<EnVenta>();
  return c.json({ productos: results.map(tarjeta) });
});

tienda.get("/productos/:slug", async (c) => {
  const { p, v } = await enVenta(c.env, c.req.param("slug"));
  return c.json({ ...tarjeta(p), campos: paraCliente(v.campos) });
});

tienda.get("/productos/:slug/demo", async (c) => {
  const { v } = await enVenta(c.env, c.req.param("slug"));
  return mostrarVersion(c.env, v, valoresDeEjemplo(v.campos), { marcaDeAgua: true });
});

// Vista en vivo mientras el cliente escribe: lo que falta o está mal se muestra con el ejemplo.
tienda.post("/productos/:slug/vista", async (c) => {
  const { v } = await enVenta(c.env, c.req.param("slug"));
  const { valores } = validarDatos(v.campos, await leerJson(c.req), new Set());
  return mostrarVersion(c.env, v, { ...valoresDeEjemplo(v.campos), ...valores }, { marcaDeAgua: true });
});

tienda.post("/productos/:slug/pedidos", async (c) => {
  const { p, v } = await enVenta(c.env, c.req.param("slug"));
  const { formulario, datos, nuevas } = await recibirDatos(c.req.raw, v);
  const { cliente, contacto } = validar(esquemaContacto, { cliente: formulario.get("cliente"), contacto: formulario.get("contacto") });
  await contarEnvio(c.env, c.req.header("CF-Connecting-IP") ?? "local", "Hiciste muchos pedidos seguidos. Vuelve a probar en una hora.");

  const [pedidoId, paginaId] = [crypto.randomUUID(), crypto.randomUUID()];
  const pedido = azar(6).toUpperCase();
  const codigo = codigoDePagina(v, datos, p.slug);
  const clave = azar(32);
  const ahora = new Date().toISOString();
  try {
    await guardarArchivos(c.env, paginaId, nuevas);
    await c.env.DB.batch([
      c.env.DB.prepare(`INSERT INTO pedidos (id, codigo, producto_id, producto_nombre, precio, cliente, contacto, creado_en)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(pedidoId, pedido, p.id, p.nombre, p.precio, cliente, contacto, ahora),
      c.env.DB.prepare(`INSERT INTO paginas (id, codigo, pedido_id, producto_id, version, datos, clave_hash, creado_en, actualizado_en)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)`)
        .bind(paginaId, codigo, pedidoId, p.id, v.numero, JSON.stringify(datos), await sha256(clave), ahora),
    ]);
  } catch (e) {
    await borrarArchivos(c.env, paginaId, nuevas.map((n) => n.nombre)).catch(() => {});
    throw e;
  }
  // Un regalo gratis no espera ningún pago: su link se activa de una vez.
  const gratis = p.precio === 0 && (await confirmarPago(c.env, pedidoId));
  avisarVenta(c.env, {
    titulo: gratis ? "Nuevo regalo gratis" : `Nuevo pedido: ${soles(p.precio)}`,
    texto: `${p.nombre}, código ${pedido}. ${gratis ? "Su link ya está activo." : "Falta el pago."}`, ruta: `/admin/pedidos/${pedidoId}`,
  });
  const { origin } = new URL(c.req.url);
  return c.json({
    pedido, producto: p.nombre, precio: p.precio, estado: gratis ? "pagado" : "pendiente", codigo, clave,
    link_editar: `${origin}/editar/${codigo}#${clave}`,
  }, 201);
});
