import { env } from "cloudflare:workers";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { aceptaTarjeta } from "../src/pagos";
import { entrar, formulario, ORIGEN, pagina, pedir, PNG } from "./ayuda";

// Mercado Pago de mentira: guarda las órdenes aquí y responde como su API. Ninguna prueba sale a internet.
type Orden = Record<string, any>;
let ordenes: Record<string, Orden>, enviadas: Orden[], mensajes: string[], caido: boolean;
let api: Awaited<ReturnType<typeof entrar>>["api"];

async function publicar(nombre: string) {
  const { id } = (await api("POST", "", { nombre, precio: 6900 })).datos;
  await api("PUT", `/${id}/portada`, PNG);
  await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("<h1>{{nombre}}</h1>") }));
  expect((await api("POST", `/${id}/estado`, { estado: "publicado" })).estado).toBe(200);
}
beforeAll(async () => {
  ({ api } = await entrar());
  await publicar("Tarjeta");
  await publicar("Invitacion Avengers Doomsday"); // está en SIN_TARJETA
});
beforeEach(() => {
  ordenes = {}; enviadas = []; mensajes = []; caido = false;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url, o) => {
    const { pathname, host } = new URL(String(url));
    if (host === "api.telegram.org") {
      mensajes.push(JSON.parse(String(o!.body)).text);
      return Response.json({ ok: true, result: {} });
    }
    expect(host).toBe("api.mercadopago.com");
    expect(new Headers(o?.headers).get("Authorization")).toBe("Bearer token-solo-para-pruebas");
    if (caido) return new Response("caído", { status: 503 });
    if (o?.method === "POST") {
      expect(new Headers(o.headers).get("X-Idempotency-Key")).toMatch(/^[0-9a-f-]{36}$/);
      const cuerpo = JSON.parse(String(o.body)), id = `ORD${Object.keys(ordenes).length + 1}`;
      enviadas.push(cuerpo);
      ordenes[id] = { id, status: "created", status_detail: "created", currency: "PEN", total_paid_amount: "0.00", external_reference: cuerpo.external_reference, checkout_url: `https://www.mercadopago.com.pe/checkout/${id}` };
      return Response.json(ordenes[id], { status: 201 });
    }
    const orden = ordenes[pathname.split("/").pop()!];
    return orden ? Response.json(orden) : new Response("{}", { status: 404 });
  });
});
afterEach(() => vi.restoreAllMocks());

let ip = 0;
async function comprar(slug = "tarjeta") {
  const f = new FormData();
  for (const [k, v] of Object.entries({ datos: '{"nombre":"Ana"}', cliente: "Leo", contacto: "987654321" })) f.append(k, v);
  const v = (await (await pedir(`/api/tienda/productos/${slug}/pedidos`, { method: "POST", headers: { Origin: ORIGEN, "CF-Connecting-IP": `10.1.0.${++ip}` }, body: f })).json()) as any;
  const id = (await api("GET", `pedidos?buscar=${v.pedido}`)).datos.pedidos[0].id as string;
  const conClave = async (metodo: string, ruta = "", json?: unknown, clave = v.clave) => {
    const r = await pedir(`/api/editar/${v.codigo}${ruta}`, { method: metodo, headers: { Authorization: `Bearer ${clave}`, "CF-Connecting-IP": `10.2.0.${++ip}` }, ...(json ? { body: JSON.stringify(json) } : {}) });
    return { estado: r.status, datos: (await r.json()) as any };
  };
  return { ...v, id, conClave, pagar: () => conClave("POST", "/tarjeta", { correo: "ana@example.com" }), panel: async () => (await api("GET", `pedidos/${id}`)).datos };
}
const pagada = (id: string, extra = {}) => Object.assign(ordenes[id]!, { status: "processed", status_detail: "accredited", total_paid_amount: "69.00" }, extra);

async function avisar(id: string, { clave = "firma-solo-para-pruebas", tipo = "order" } = {}) {
  const texto = new TextEncoder().encode(`id:${id.toLowerCase()};request-id:abc;ts:1742505638683;`);
  const llave = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const v1 = [...new Uint8Array(await crypto.subtle.sign("HMAC", llave, texto))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return (await pedir(`/api/pagos/mercadopago?data.id=${id}&type=${tipo}`, { method: "POST", headers: { "x-signature": `ts=1742505638683,v1=${v1}`, "x-request-id": "abc" }, body: "{}" })).status;
}
const abre = async (codigo: string) => (await pedir(`/r/${codigo}`)).status;

it("cobra con tarjeta y activa el link cuando Mercado Pago avisa", async () => {
  const v = await comprar();
  expect((await v.conClave("GET")).datos).toMatchObject({ tarjeta: true, cobro: "", link: null });
  expect((await v.pagar()).datos).toEqual({ url: "https://www.mercadopago.com.pe/checkout/ORD1" });
  expect(enviadas[0]).toMatchObject({
    total_amount: "69.00", external_reference: v.id, payer: { email: "ana@example.com" },
    items: [{ title: "Tarjeta", quantity: 1, unit_price: "69.00" }],
    config: { online: { success_url: `${ORIGEN}/editar/${v.codigo}` }, payment_method: { not_allowed_types: ["atm", "ticket", "bank_transfer"], not_allowed_ids: ["yape", "pagoefectivo_atm", "paycash"] } },
  });
  expect(JSON.stringify(enviadas)).not.toContain(v.clave);

  expect(await avisar("ORD1")).toBe(200); // abrió el pago, pero todavía no paga
  expect(await abre(v.codigo)).toBe(404);
  pagada("ORD1");
  expect(await avisar("ORD1")).toBe(200);
  expect(await abre(v.codigo)).toBe(200);
  expect(await avisar("ORD1")).toBe(200); // Mercado Pago puede repetir el aviso
  expect(await v.panel()).toMatchObject({ estado: "pagado", pagado_con: "ORD1", nota: "" });
  expect((await v.pagar()).estado).toBe(409);
});

it("si el aviso no llega, lo confirma al volver a la página", async () => {
  const v = await comprar();
  await v.pagar();
  pagada("ORD1");
  expect((await v.conClave("GET")).datos).toMatchObject({ estado: "pagado", link: `${ORIGEN}/r/${v.codigo}` });
});

it("no se cree avisos falsos ni pagos incompletos", async () => {
  const v = await comprar();
  await v.pagar();
  pagada("ORD1");
  expect(await avisar("ORD1", { clave: "otra-clave" })).toBe(401);
  expect((await pedir("/api/pagos/mercadopago?data.id=ORD1&type=order", { method: "POST", body: '{"data":{"status":"processed"}}' })).status).toBe(401);
  expect(await abre(v.codigo)).toBe(404);
  expect(await avisar("NOEXISTE")).toBe(200);
  expect(await avisar("ORD1", { tipo: "payment" })).toBe(200);
  expect(await abre(v.codigo)).toBe(404);

  for (const malo of [{ total_paid_amount: "1.00" }, { total_paid_amount: undefined }, { currency: "ARS" }]) {
    pagada("ORD1", { currency: "PEN", ...malo });
    await avisar("ORD1");
    expect(await abre(v.codigo)).toBe(404);
  }
  expect((await v.panel()).nota).toContain("ORD1");
  expect((await v.conClave("POST", "/tarjeta", { correo: "ana@example.com" }, "x".repeat(32))).estado).toBe(401);
});

it("retoma el pago abierto, espera el que está en revisión y repite el rechazado", async () => {
  const v = await comprar();
  await v.pagar();
  expect((await v.pagar()).datos.url).toMatch(/ORD1$/);
  ordenes.ORD1!.status = "processing";
  expect((await v.conClave("GET")).datos.cobro).toBe("revision");
  expect((await v.pagar()).datos.error.codigo).toBe("en_revision");
  ordenes.ORD1!.status = "failed";
  expect((await v.conClave("GET")).datos).toMatchObject({ cobro: "fallo", link: null });
  expect((await v.pagar()).datos.url).toMatch(/ORD2$/);
  expect(enviadas).toHaveLength(2);
});

it("avisa en el panel si pagan dos veces o si se devuelve el dinero", async () => {
  const v = await comprar();
  await v.pagar();
  await api("POST", `pedidos/${v.id}/confirmar`); // pagó por Yape
  expect(await v.panel()).toMatchObject({ estado: "pagado", pagado_con: "", nota: "" });
  pagada("ORD1");
  await avisar("ORD1");
  expect((await v.panel()).nota).toMatch(/no se usó \(ORD1\)/);

  const w = await comprar();
  await w.pagar();
  pagada("ORD2");
  await avisar("ORD2");
  ordenes.ORD2!.status = "refunded";
  await avisar("ORD2");
  expect((await w.panel()).nota).toMatch(/devolvió/);
  expect(await abre(w.codigo)).toBe(200); // decide la persona, no el aviso
});

it("le escribe a quien vende una sola vez por cada pago", async () => {
  await env.DB.prepare("INSERT INTO avisos (destino, tipo, datos, creado_en) VALUES ('77', 'telegram', ?, '')").bind(JSON.stringify({ origen: ORIGEN })).run();
  const v = await comprar();
  await v.pagar();
  pagada("ORD1");
  for (let i = 0; i < 3; i++) await avisar("ORD1");
  await v.conClave("GET");
  const link = `${ORIGEN}/admin/pedidos/${v.id}`;
  await vi.waitFor(() => expect(mensajes).toEqual([
    `Nuevo pedido: S/ 69.00\nTarjeta, código ${v.pedido}. Falta el pago.\n${link}`,
    `Te pagaron S/ 69.00 con tarjeta\nTarjeta, código ${v.pedido}. Su link ya está activo.\n${link}`,
  ]));

  ordenes.ORD1!.status = "charged_back";
  for (let i = 0; i < 3; i++) await avisar("ORD1");
  await vi.waitFor(() => expect(mensajes).toHaveLength(3));
  expect(mensajes[2]).toMatch(/^Revisa un pago con tarjeta\n.*reclamó a su banco/);
  await env.DB.prepare("DELETE FROM avisos").run();
});

it("si Mercado Pago falla, la página sigue abriendo", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const v = await comprar();
  await v.pagar();
  caido = true;
  expect((await v.conClave("GET")).estado).toBe(200);
  expect((await v.pagar()).datos.error).toMatchObject({ codigo: "mercado_pago" });
  expect(await avisar("ORD1")).toBe(500); // así vuelve a avisar más tarde
});

it("solo ofrece tarjeta donde corresponde y con un correo válido", async () => {
  const v = await comprar();
  expect((await v.conClave("POST", "/tarjeta", { correo: "ana" })).datos.error.detalles).toEqual(["Escribe un correo válido."]);
  const a = await comprar("invitacion-avengers-doomsday");
  expect((await a.conClave("GET")).datos.tarjeta).toBe(false);
  expect((await a.pagar()).datos.error.codigo).toBe("sin_tarjeta");
  expect(enviadas).toHaveLength(0);

  const id = await env.DB.prepare("SELECT id FROM productos WHERE slug = 'tarjeta'").first<string>("id");
  expect(await aceptaTarjeta(env, id)).toBe(true);
  for (const falta of ["MP_TOKEN", "MP_FIRMA"]) expect(await aceptaTarjeta({ ...env, DB: env.DB, [falta]: undefined }, id)).toBe(false);
});
