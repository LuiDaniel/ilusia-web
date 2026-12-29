import { env } from "cloudflare:workers";
import { beforeAll, expect, it, vi } from "vitest";
import { almacen } from "../src/almacen";
import { diaEnPeru } from "../src/util";
import { entrar, formulario, ORIGEN, pagina, pedir, PNG } from "./ayuda";

let api: Awaited<ReturnType<typeof entrar>>["api"];
let cookie: string;
const ids: Record<string, string> = {};
const CELULAR = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";
const COMPUTADORA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36";

async function publicar(nombre: string, precio: number) {
  const { id } = (await api("POST", "", { nombre, precio })).datos;
  await api("PUT", `/${id}/portada`, PNG);
  await api("POST", `/${id}/versiones`, formulario({ "index.html": pagina("<h1>{{nombre}}</h1>") }));
  expect((await api("POST", `/${id}/estado`, { estado: "publicado" })).estado).toBe(200);
  ids[nombre] = id;
}
beforeAll(async () => {
  ({ api, cookie } = await entrar());
  await publicar("Luna", 2500);
  await publicar("Saludo", 0);
});

let ip = 0;
async function comprar(slug: string) {
  const f = new FormData();
  for (const [k, v] of Object.entries({ datos: '{"nombre":"Eva"}', cliente: "Leo", contacto: "900000001" })) f.append(k, v);
  const r = await pedir(`/api/tienda/productos/${slug}/pedidos`, { method: "POST", headers: { Origin: ORIGEN, "CF-Connecting-IP": `10.1.0.${++ip}` }, body: f });
  expect(r.status).toBe(201);
  const datos = (await r.json()) as any;
  const id = (await api("GET", `pedidos?buscar=${datos.pedido}`)).datos.pedidos[0].id as string;
  const editar = async () => (await pedir(`/api/editar/${datos.codigo}`, { headers: { Authorization: `Bearer ${datos.clave}` } })).json() as Promise<any>;
  return { ...datos, id, editar };
}
const visitar = async (ruta: string, { de = "", campana = "", navegador = CELULAR, extra = {} } = {}) =>
  (await pedir("/api/visita", { method: "POST", headers: { Origin: ORIGEN, "User-Agent": navegador, ...extra }, body: JSON.stringify({ ruta, de, campana }) })).status;
const resumen = async (dias = 30) => (await api("GET", `resumen?dias=${dias}`)).datos;

it("el resumen, el espacio y el QR piden contraseña", async () => {
  for (const ruta of ["resumen", "resumen/espacio", "yape"]) expect((await pedir(`/api/admin/${ruta}`)).status, ruta).toBe(401);
  expect((await pedir("/api/admin/yape", { method: "PUT", body: PNG })).status).toBe(401);
  expect((await pedir("/api/admin/yape", { method: "DELETE" })).status).toBe(401);
  expect((await api("GET", "resumen?dias=5")).estado).toBe(400);
});

it("el QR de Yape se sube, lo ve el cliente al pagar, se cambia y se quita", async () => {
  const v = await comprar("luna");
  expect((await v.editar()).yape).toBeNull();
  expect((await api("PUT", "yape", new TextEncoder().encode("no soy imagen"))).estado).toBe(415);

  const { qr } = (await api("PUT", "yape", PNG)).datos;
  expect(qr).toMatch(/^\/yape\/[0-9a-f-]+\.png$/);
  expect((await v.editar()).yape).toBe(qr);
  const imagen = await pedir(qr);
  expect([imagen.status, imagen.headers.get("Content-Type"), (await imagen.arrayBuffer()).byteLength]).toEqual([200, "image/png", PNG.length]);

  const otro = (await api("PUT", "yape", PNG)).datos.qr;
  expect(otro).not.toBe(qr);
  expect([(await pedir(qr)).status, (await pedir(otro)).status]).toEqual([404, 200]);
  expect((await resumen()).ahora.qr).toBe(true);

  expect((await api("DELETE", "yape")).datos.qr).toBeNull();
  expect((await v.editar()).yape).toBeNull();
  expect(await almacen(env).listar("tienda/")).toEqual([]);
  expect((await pedir("/yape/..%2Fproductos.png")).status).toBe(404);
});

it("un regalo gratis se activa solo, sin pedir pago", async () => {
  const v = await comprar("saludo");
  expect(v.estado).toBe("pagado");
  const r = await v.editar();
  expect(r).toMatchObject({ estado: "pagado", precio: 0, link: `${ORIGEN}/r/${v.codigo}` });
  expect((await pedir(`/r/${v.codigo}`)).status).toBe(200);
  expect((await comprar("luna")).estado).toBe("pendiente");
});

it("cuenta visitas de personas, no de robots, ni de quien vende, ni de páginas que no existen", async () => {
  await env.DB.prepare("DELETE FROM visitas").run();
  expect(await visitar("/", { de: "www.google.com" })).toBe(204);
  await visitar("/p/luna", { de: "ilusia.test" }); // siguió navegando
  await visitar("/crear/luna", { de: "ilusia.test" });
  await visitar("/p/luna", { campana: "tiktok", navegador: COMPUTADORA });
  await visitar("/regalos", { navegador: `${CELULAR} Instagram 300.0` });
  await visitar("/editar/eva-abc", { de: "www.mercadopago.com" }); // volvió de pagar: no es otra visita
  // Nada de esto suma.
  await visitar("/", { navegador: "WhatsApp/2.24" });
  await visitar("/", { navegador: "Mozilla/5.0 (compatible; Googlebot/2.1)" });
  await visitar("/", { navegador: "" });
  await visitar("/", { extra: { Cookie: cookie } });
  await visitar("/p/no-existe");
  await visitar("/cualquiera");
  await visitar("/admin/productos");
  expect(await visitar("/", { extra: { Origin: "https://otra.test" } })).toBe(403);
  expect((await pedir("/api/visita", { method: "POST", headers: { "User-Agent": CELULAR }, body: "no soy json" })).status).toBe(204);

  const r = await resumen(7);
  expect(r.total).toMatchObject({ visitas: 3, vistas: 6 });
  expect(r.origenes.map((o: any) => [o.nombre, o.cantidad]).sort()).toEqual([["google", 1], ["instagram", 1], ["tiktok", 1]]);
  expect(r.equipos).toEqual([{ nombre: "celular", cantidad: 2 }, { nombre: "computadora", cantidad: 1 }]);
  expect(r.paginas.find((p: any) => p.nombre === "producto").cantidad).toBe(2);
  expect(r.embudo).toMatchObject({ vieron: 2, empezaron: 1 });
  expect(r.productos.find((p: any) => p.nombre === "Luna").vistas).toBe(2);
  expect(r.visitas_desde).toBe(diaEnPeru());
});

it("cuenta cada vez que se abre un regalo, sin sumarlo a las visitas de la tienda", async () => {
  const v = await comprar("saludo");
  const antes = (await resumen()).total.vistas;
  await pedir(`/r/${v.codigo}`, { headers: { "User-Agent": CELULAR } });
  await pedir(`/r/${v.codigo}`, { headers: { "User-Agent": "WhatsApp/2.24" } });
  await vi.waitFor(async () => expect((await resumen()).abiertos).toBe(1));
  const r = await resumen();
  expect(r.total.vistas).toBe(antes);
  expect(r.productos.find((p: any) => p.nombre === "Saludo").abiertos).toBe(1);
});

it("suma las ventas por día de Perú, por forma de pago y por producto, y las compara", async () => {
  await env.DB.batch(["paginas", "pedidos", "visitas"].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
  const [yape, tarjeta, vieja, pendiente] = [await comprar("luna"), await comprar("luna"), await comprar("luna"), await comprar("luna")];
  await comprar("saludo");
  for (const v of [yape, tarjeta, vieja]) await api("POST", `pedidos/${v.id}/confirmar`);
  await env.DB.prepare("UPDATE pedidos SET pagado_con = 'ORD1' WHERE id = ?").bind(tarjeta.id).run();
  // A las 03:00 UTC en Perú todavía es el día anterior. Hace 10 días queda fuera de los últimos 7 y dentro de los 7 de antes.
  await env.DB.prepare("UPDATE pedidos SET creado_en = ?1, resuelto_en = ?1 WHERE id = ?2").bind(`${diaEnPeru(9)}T03:00:00.000Z`, vieja.id).run();

  const semana = await resumen(7);
  expect(semana.total).toMatchObject({ ingresos: 5000, ventas: 2, gratis: 1, pedidos: 4 });
  expect(semana.anterior).toMatchObject({ ingresos: 2500, ventas: 1, visitas: null });
  expect(semana.pagos.map((p: any) => [p.nombre, p.cantidad, p.total]).sort()).toEqual([["gratis", 1, 0], ["tarjeta", 1, 2500], ["yape", 1, 2500]]);
  expect(semana.estados.find((e: any) => e.nombre === "pendiente")).toMatchObject({ cantidad: 1, total: 2500 });
  expect(semana.productos[0]).toMatchObject({ id: ids.Luna, nombre: "Luna", pedidos: 3, ventas: 2, ingresos: 5000 });
  expect(semana.ahora).toMatchObject({ pendientes: 1, por_cobrar: 2500, activos: 4, por_vencer: 0, clientes: 1, vendido: 7500, productos: { publicado: 2 } });
  expect(semana.embudo).toEqual({ vieron: 0, empezaron: 0, pedidos: 0, pagados: 0 }); // todavía no hay visitas contadas
  expect(semana.recientes[0]).toMatchObject({ producto_nombre: "Saludo", estado: "pagado" });

  const mes = await resumen(30);
  expect(mes.total.ingresos).toBe(7500);
  expect(mes.serie.map((d: any) => [d.dia, d.ingresos])).toEqual([[diaEnPeru(10), 2500], [diaEnPeru(), 5000]]);
  const todo = await resumen(0);
  expect([todo.anterior, todo.total.ingresos]).toEqual([null, 7500]);
  expect(pendiente.estado).toBe("pendiente");
});

it("mide el espacio por producto y lo de los clientes", async () => {
  await almacen(env).guardar("paginas/x/foto.png", new Uint8Array(1000).buffer);
  await almacen(env).guardar("productos/borrado/archivos/a.mp4", new Uint8Array(300).buffer);
  const { archivos, base, grupos } = (await api("GET", "resumen/espacio")).datos;
  const todos = await almacen(env).listar("");
  expect(archivos).toEqual({ usado: todos.reduce((n, a) => n + a.tam, 0), cantidad: todos.length, gratis: 10_000_000_000 });
  expect(grupos.reduce((n: number, g: any) => n + g.tam, 0)).toBe(archivos.usado);
  expect(grupos.find((g: any) => g.tipo === "clientes")).toMatchObject({ tam: 1000, archivos: 1 });
  expect(grupos.find((g: any) => g.tipo === "sueltos")).toMatchObject({ tam: 300 });
  expect(grupos.find((g: any) => g.id === ids.Luna)).toMatchObject({ nombre: "Luna", archivos: 2 });
  expect(base.usado).toBeGreaterThan(0);
});
