import { Hono } from "hono";
import { avisarVenta, soles } from "./avisos";
import { ErrorPanel, noEncontrado } from "./errores";

const ORDENES = "https://api.mercadopago.com/v1/orders";

type Orden = {
  id: string; status: string; status_detail?: string; external_reference?: string;
  total_paid_amount?: string; currency?: string; checkout_url?: string;
};

export function sumarDuracion(env: Env, desde: Date) {
  const vence = new Date(desde);
  vence.setUTCMonth(vence.getUTCMonth() + env.DURACION_MESES);
  return vence.toISOString();
}

/** El dinero llegó: activa el link y empieza a contar la duración. Devuelve false si el pedido ya no espera pago. */
export async function confirmarPago(env: Env, pedidoId: string, orden = "") {
  const ahora = new Date();
  const [r] = await env.DB.batch([
    env.DB.prepare(`UPDATE pedidos SET estado = 'pagado', nota = '', resuelto_en = ?2, pagado_con = ?3
      WHERE id = ?1 AND estado IN ('pendiente','rechazado') AND EXISTS (SELECT 1 FROM paginas WHERE pedido_id = ?1)`)
      .bind(pedidoId, ahora.toISOString(), orden),
    env.DB.prepare(`UPDATE paginas SET estado = 'activa', vence_en = ?2 WHERE pedido_id = ?1 AND estado = 'pendiente'
      AND EXISTS (SELECT 1 FROM pedidos WHERE id = ?1 AND estado = 'pagado')`).bind(pedidoId, sumarDuracion(env, ahora)),
  ]);
  return r!.meta.changes > 0;
}

/* ---------- Tarjeta: Checkout Pro de Mercado Pago ---------- */

/** Con las dos claves puestas y si el producto no está en SIN_TARJETA (wrangler.jsonc). */
export async function aceptaTarjeta(env: Env, productoId: string | null) {
  if (!env.MP_TOKEN || !env.MP_FIRMA) return false;
  const slug = await env.DB.prepare("SELECT slug FROM productos WHERE id = ?").bind(productoId).first<string>("slug");
  return !(env.SIN_TARJETA as string[]).includes(slug ?? "");
}

async function mercadoPago(env: Env, ruta: string, cuerpo?: object): Promise<Orden | null> {
  const r = await fetch(ORDENES + ruta, {
    method: cuerpo ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${env.MP_TOKEN}`,
      ...(cuerpo ? { "Content-Type": "application/json", "X-Idempotency-Key": crypto.randomUUID() } : {}),
    },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
    signal: AbortSignal.timeout(10_000),
  });
  if (!cuerpo && (r.status === 400 || r.status === 404)) return null; // esa orden no existe
  if (!r.ok) throw new Error(`Mercado Pago respondió ${r.status}: ${(await r.text()).slice(0, 500)}`);
  return r.json();
}
const consultar = (env: Env, orden: string) => mercadoPago(env, `/${encodeURIComponent(orden)}`);

/** Lleva a nuestro pedido lo que dice Mercado Pago. Se puede repetir: el resultado es el mismo. */
async function aplicar(env: Env, o: Orden) {
  const p = await env.DB.prepare("SELECT id, codigo, producto_nombre, precio, pagado_con FROM pedidos WHERE id = ?").bind(o.external_reference ?? "")
    .first<{ id: string; codigo: string; producto_nombre: string; precio: number; pagado_con: string }>();
  if (!p) return;
  const ruta = `/admin/pedidos/${p.id}`;
  // Esto se repite cada vez que se consulta la orden: solo se avisa cuando la nota es nueva.
  const anotar = async (nota: string) => {
    const r = await env.DB.prepare("UPDATE pedidos SET nota = ?1 WHERE id = ?2 AND nota <> ?1").bind(nota, p.id).run();
    if (r.meta.changes) avisarVenta(env, { titulo: "Revisa un pago con tarjeta", texto: `Pedido ${p.codigo}. ${nota}`, ruta });
  };
  if (o.status === "processed" && o.status_detail === "accredited") {
    const completo = (o.currency ?? "PEN") === "PEN" && Math.round(Number(o.total_paid_amount) * 100) >= p.precio;
    if (completo && (await confirmarPago(env, p.id, o.id))) {
      return avisarVenta(env, { titulo: `Te pagaron ${soles(p.precio)} con tarjeta`, texto: `${p.producto_nombre}, código ${p.codigo}. Su link ya está activo.`, ruta });
    }
    // Se vuelve a leer: otro aviso pudo confirmar este mismo pago hace un instante.
    const usada = await env.DB.prepare("SELECT pagado_con FROM pedidos WHERE id = ?").bind(p.id).first<string>("pagado_con");
    // Pagó dos veces, pagó de menos o el pedido ya se había cancelado.
    if (usada !== o.id) await anotar(`Llegó un pago con tarjeta que no se usó (${o.id}). Revísalo en Mercado Pago y devuélvelo si corresponde.`);
  } else if (p.pagado_con === o.id && (["refunded", "charged_back"].includes(o.status) || o.status_detail === "partially_refunded")) {
    await anotar("Mercado Pago devolvió este pago o el cliente lo reclamó a su banco. Si corresponde, bloquea el link.");
  }
}

/** Pregunta cómo va el último pago abierto, por si su aviso no llegó. */
export async function revisarCobro(env: Env, orden: string): Promise<"" | "revision" | "fallo"> {
  const o = orden && env.MP_TOKEN ? await consultar(env, orden) : null;
  if (!o) return "";
  await aplicar(env, o);
  return ["processing", "action_required"].includes(o.status) ? "revision" : o.status === "failed" ? "fallo" : "";
}

/** Abre el pago y devuelve la dirección de Mercado Pago donde el cliente escribe su tarjeta. */
export async function abrirCobro(env: Env, pedidoId: string, correo: string, volver: string) {
  const p = await env.DB.prepare("SELECT producto_id, producto_nombre, precio, estado, cobro FROM pedidos WHERE id = ?").bind(pedidoId)
    .first<{ producto_id: string | null; producto_nombre: string; precio: number; estado: string; cobro: string }>();
  if (!p || !(await aceptaTarjeta(env, p.producto_id))) throw new ErrorPanel(409, "sin_tarjeta", "Este pedido no se puede pagar con tarjeta.");
  const yaPagado = () => new ErrorPanel(409, "cambio_no_permitido", "Este pedido ya no espera un pago. Recarga la página.");
  if (!["pendiente", "rechazado"].includes(p.estado)) throw yaPagado();
  try {
    // Un pago ya abierto se retoma: así nadie paga dos veces.
    const previa = p.cobro ? await consultar(env, p.cobro) : null;
    if (previa) {
      await aplicar(env, previa);
      if (previa.status === "processed") throw yaPagado();
      if (["processing", "action_required"].includes(previa.status)) throw new ErrorPanel(409, "en_revision", "Mercado Pago todavía está revisando tu pago anterior. No pagues de nuevo.");
      if (previa.status === "created" && previa.checkout_url) return previa.checkout_url;
    }
    const total = (p.precio / 100).toFixed(2);
    const nueva = await mercadoPago(env, "", {
      type: "online", processing_mode: "manual", capture_mode: "automatic_async",
      total_amount: total, external_reference: pedidoId, expiration_time: "P1D",
      payer: { email: correo },
      items: [{ title: p.producto_nombre.slice(0, 256), quantity: 1, unit_price: total }],
      config: {
        statement_descriptor: "DILUZES",
        online: { success_url: volver, failure_url: volver, pending_url: volver, auto_return: "approved" },
        // Solo tarjetas: Yape se cobra por WhatsApp, sin comisión. Va por nombre porque Mercado Pago lo cuenta como tarjeta de débito.
        payment_method: { not_allowed_types: ["atm", "ticket", "bank_transfer"], not_allowed_ids: ["yape", "pagoefectivo_atm", "paycash"] },
      },
    });
    if (!nueva?.checkout_url?.startsWith("https://")) throw new Error("Mercado Pago no devolvió la dirección del pago.");
    await env.DB.prepare("UPDATE pedidos SET cobro = ? WHERE id = ?").bind(nueva.id, pedidoId).run();
    return nueva.checkout_url;
  } catch (e) {
    if (e instanceof ErrorPanel) throw e;
    console.error(e);
    throw new ErrorPanel(502, "mercado_pago", "No pudimos abrir el pago con tarjeta. Prueba en un momento o paga con Yape o Plin.");
  }
}

/** Comprueba que el aviso lo envió Mercado Pago: HMAC-SHA256 con la clave secreta de la aplicación. */
async function firmaValida(clave: string, firma: string, peticion: string, id: string) {
  const { ts, v1 = "" } = Object.fromEntries(firma.split(",").map((x) => x.split("=").map((y) => y.trim()))) as Record<string, string | undefined>;
  if (!ts || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const texto = [id && `id:${id.toLowerCase()}`, peticion && `request-id:${peticion}`, `ts:${ts}`].filter(Boolean).join(";") + ";";
  const bytes = (t: string) => new TextEncoder().encode(t);
  const llave = await crypto.subtle.importKey("raw", bytes(clave), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", llave, Uint8Array.from(v1.match(/../g)!, (h) => parseInt(h, 16)), bytes(texto));
}

export const pagos = new Hono<{ Bindings: Env }>();

/** Aviso de Mercado Pago. No se cree lo que trae: solo se usa el número de orden para preguntarle a su API. */
pagos.post("/mercadopago", async (c) => {
  if (!c.env.MP_TOKEN || !c.env.MP_FIRMA) throw noEncontrado("Esa dirección");
  const { "data.id": id = "", type: tipo } = c.req.query();
  if (!(await firmaValida(c.env.MP_FIRMA, c.req.header("x-signature") ?? "", c.req.header("x-request-id") ?? "", id))) {
    throw new ErrorPanel(401, "firma", "La firma del aviso no es válida.");
  }
  // Si algo falla aquí, responde 500 y Mercado Pago vuelve a avisar más tarde.
  const orden = tipo === "order" && id ? await consultar(c.env, id) : null;
  if (orden) await aplicar(c.env, orden);
  return c.json({ ok: true });
});
