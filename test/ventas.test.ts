import { env } from "cloudflare:workers";
import { beforeAll, expect, it } from "vitest";
import { almacen } from "../src/almacen";
import { OFICIAL } from "../src/compartir";
import { limpiar } from "../src/limpieza";
import { entrar, formulario, ORIGEN, pagina, pedir, PNG } from "./ayuda";

let api: Awaited<ReturnType<typeof entrar>>["api"];
let producto: string;
const DIA = 24 * 3600 * 1000;
const HTML = pagina("<h1>{{nombre}}</h1><p>{{mensaje}}</p><img src='{{foto}}'>");

beforeAll(async () => {
  ({ api } = await entrar());
  producto = (await api("POST", "", { nombre: "Regalo", precio: 2500 })).datos.id;
  await api("PUT", `/${producto}/portada`, PNG);
  await api("POST", `/${producto}/versiones`, formulario({ "index.html": HTML }));
  const { campos } = (await api("GET", `/${producto}`)).datos;
  await api("PUT", `/${producto}/campos`, campos.map((x: any) => ({ ...x, obligatorio: x.nombre !== "foto" })));
  expect((await api("POST", `/${producto}/estado`, { estado: "publicado" })).estado).toBe(200);
});

function cuerpo(datos: unknown, extra: Record<string, string | Uint8Array> = {}) {
  const f = new FormData();
  f.append("datos", JSON.stringify(datos));
  for (const [k, v] of Object.entries({ cliente: "Leo", contacto: "+591 700-12345", ...extra })) {
    if (typeof v === "string") f.append(k, v); else f.append(k, new File([v], "foto.jpg"));
  }
  return f;
}
let ip = 0;
const enviar = async (f: FormData, IP = `10.0.0.${++ip}`) => {
  const r = await pedir("/api/tienda/productos/regalo/pedidos", { method: "POST", headers: { Origin: ORIGEN, "CF-Connecting-IP": IP }, body: f });
  return { estado: r.status, datos: (await r.json()) as any };
};
async function comprar(datos: unknown = { nombre: "Ana María", mensaje: "Hola" }, extra = {}) {
  const r = await enviar(cuerpo(datos, extra));
  expect(r.estado).toBe(201);
  const id = (await api("GET", `pedidos?buscar=${r.datos.pedido}`)).datos.pedidos[0].id as string;
  const conClave = async (metodo: string, ruta = "", body?: FormData, clave = r.datos.clave) => {
    const x = await pedir(`/api/editar/${r.datos.codigo}${ruta}`, { method: metodo, headers: { Authorization: `Bearer ${clave}` }, ...(body ? { body } : {}) });
    const texto = await x.text();
    return { estado: x.status, datos: (x.headers.get("Content-Type")!.includes("json") ? JSON.parse(texto) : texto) as any };
  };
  return { ...r.datos, id, conClave } as { id: string; codigo: string; clave: string; pedido: string; link_editar: string; conClave: typeof conClave };
}
const ver = async (ruta: string) => { const r = await pedir(ruta); return { estado: r.status, texto: await r.text(), cabeceras: r.headers }; };
const fotos = async () => (await almacen(env).listar("paginas/")).length;

it("un celular de Perú sin código de país se guarda con +51", async () => {
  for (const [escrito, guardado] of [["900 000 001", "+51900000001"], ["+51 900 000 002", "+51900000002"], ["+591 700-12345", "+59170012345"]]) {
    const { id } = await comprar(undefined, { contacto: escrito });
    expect((await api("GET", `pedidos/${id}`)).datos.contacto).toBe(guardado);
  }
});

it("el link de un producto lleva su nombre y portada para compartirlo", async () => {
  const { texto } = await ver("/p/regalo");
  expect(texto).toContain("<title>Regalo · Diluzes</title>");
  expect(texto).toMatch(/<meta property="og:image" content="https:\/\/ilusia\.test\/portadas\/[^"]+">/);
  const datos = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(texto)![1]!);
  expect(datos).toMatchObject({ "@type": "Product", name: "Regalo", offers: { price: "25.00", priceCurrency: "PEN", url: `${OFICIAL}/p/regalo` } });
  const falta = await ver("/p/secreto");
  expect(falta.texto).not.toContain("og:title");
  expect(falta.cabeceras.get("X-Robots-Tag")).toBe("noindex");
});

it("la descripción de un producto no puede meter código en la página", async () => {
  const malo = `</script><script>alert(1)</script>"><img src=x>`;
  await api("PATCH", `/${producto}`, { descripcion: malo });
  const { texto } = await ver("/p/regalo");
  expect(texto).not.toContain("<script>alert(1)");
  expect(texto).not.toContain("<img src=x>");
  expect(JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(texto)![1]!).description).toBe(malo);
  await api("PATCH", `/${producto}`, { descripcion: "" });
});

it("el mapa del sitio lista solo lo que está a la venta", async () => {
  const oculto = (await api("POST", "", { nombre: "Borrador secreto", precio: 100 })).datos;
  const { texto, cabeceras } = await ver("/sitemap.xml");
  expect(cabeceras.get("Content-Type")).toContain("xml");
  expect(texto).toContain(`<loc>${OFICIAL}/p/regalo</loc>`);
  expect(texto).toContain(`<loc>${OFICIAL}/regalos</loc>`);
  expect(texto).not.toContain(oculto.slug);
});

it("un producto solo con link se puede comprar, pero no sale en el catálogo ni en Google", async () => {
  const enCatalogo = async () => JSON.parse((await ver("/api/tienda/productos")).texto).productos.some((p: any) => p.slug === "regalo");
  expect((await api("GET", `/${producto}`)).datos.solo_link).toBe(false);
  expect((await ver("/p/regalo")).cabeceras.get("X-Robots-Tag")).toBeNull();
  expect((await api("PATCH", `/${producto}`, { solo_link: "si" })).estado).toBe(400);
  expect((await api("PATCH", `/${producto}`, { solo_link: true })).datos.solo_link).toBe(true);
  await api("PATCH", `/${producto}`, { precio: 2500 }); // otro cambio no lo toca
  expect(await enCatalogo()).toBe(false);
  expect((await ver("/sitemap.xml")).texto).not.toContain("/p/regalo");
  const pagina = await ver("/p/regalo");
  expect([pagina.estado, pagina.cabeceras.get("X-Robots-Tag")]).toEqual([200, "noindex"]);
  await comprar();
  await api("PATCH", `/${producto}`, { solo_link: false });
  expect(await enCatalogo()).toBe(true);
  expect((await api("POST", "", { nombre: "Privado", solo_link: true })).datos.solo_link).toBe(true);
});

it("el link de un regalo lleva imagen al compartirlo y no sale en Google", async () => {
  const { id, codigo } = await comprar();
  await api("POST", `pedidos/${id}/confirmar`);
  const { estado, texto, cabeceras } = await ver(`/r/${codigo}`);
  expect(estado).toBe(200);
  expect(texto).toContain(`<meta property="og:image" content="${ORIGEN}/img/compartir-diluzes.jpg">`);
  expect(cabeceras.get("X-Robots-Tag")).toBe("noindex");
  expect(cabeceras.get("Content-Security-Policy")).toContain("sandbox");
});

it("la orientación elegida en el panel llega a la tienda, a la edición y al pedido", async () => {
  const { id, conClave } = await comprar();
  expect((await conClave("GET")).datos.orientacion).toBe("vertical");
  expect((await api("PATCH", `/${producto}`, { orientacion: "diagonal" })).estado).toBe(400);
  expect((await api("PATCH", `/${producto}`, { orientacion: "horizontal" })).datos.orientacion).toBe("horizontal");
  expect(JSON.parse((await ver("/api/tienda/productos/regalo")).texto).orientacion).toBe("horizontal");
  expect((await conClave("GET")).datos.orientacion).toBe("horizontal");
  expect((await api("GET", `pedidos/${id}`)).datos.pagina.orientacion).toBe("horizontal");
  await api("PATCH", `/${producto}`, { precio: 2500 }); // otro cambio no la toca
  expect((await api("GET", `/${producto}`)).datos.orientacion).toBe("horizontal");
  await api("PATCH", `/${producto}`, { orientacion: "vertical" });
});

it("la tienda solo muestra lo publicado y nada interno", async () => {
  await api("POST", "", { nombre: "Secreto" });
  const { productos } = JSON.parse((await ver("/api/tienda/productos")).texto);
  expect(productos).toEqual([{ slug: "regalo", nombre: "Regalo", descripcion: "", categorias: [], precio: 2500, portada: expect.stringMatching(/^\/portadas\//), orientacion: "vertical" }]);
  expect((await ver("/api/tienda/productos/secreto")).estado).toBe(404);
  expect((await ver("/api/tienda/productos/secreto/demo")).estado).toBe(404);
  expect(JSON.parse((await ver("/api/tienda/productos/regalo")).texto).campos).toHaveLength(3);
  expect((await ver("/api/tienda/productos/regalo/demo")).texto).toContain("VISTA PREVIA"); // que nadie grabe la demo limpia
});

it("la vista en vivo usa ejemplos para lo que falta y lleva marca de agua", async () => {
  const r = await pedir("/api/tienda/productos/regalo/vista", { method: "POST", body: JSON.stringify({ nombre: "<b>Ana</b>" }) });
  const html = await r.text();
  expect(html).toContain("<h1>&#60;b&#62;Ana");
  expect(html).toContain("<p>Mensaje</p>");
  expect(html).toContain("VISTA PREVIA");
});

it("recorre la venta completa: pedido, pago y link", async () => {
  const v = await comprar(undefined, { "foto:foto": PNG });
  expect(v.codigo).toMatch(/^ana-maria-[a-z2-9]{10}$/);
  expect(v.link_editar).toBe(`${ORIGEN}/editar/${v.codigo}#${v.clave}`);
  expect((await ver(`/r/${v.codigo}`)).estado).toBe(404);
  expect((await v.conClave("GET")).datos).toMatchObject({ estado: "pendiente", link: null, precio: 2500, contacto: "+59170012345" });
  expect((await v.conClave("GET", "/vista")).datos).toContain("VISTA PREVIA");

  const pago = await api("POST", `pedidos/${v.id}/confirmar`);
  expect(pago.datos).toMatchObject({ estado: "pagado", contacto: "+59170012345", pagina: { estado: "activa" } });
  expect(JSON.stringify(pago.datos)).not.toContain("clave");
  const dias = (Date.parse(pago.datos.pagina.vence_en) - Date.now()) / DIA;
  expect(dias).toBeGreaterThan(364);
  expect(dias).toBeLessThan(367);
  expect((await api("POST", `pedidos/${v.id}/confirmar`)).estado).toBe(409);
  expect((await api("POST", `pedidos/${v.id}/rechazar`, {})).estado).toBe(409);

  const r = await ver(`/r/${v.codigo}`);
  expect(r.estado).toBe(200);
  expect(r.texto).toContain("<h1>Ana María</h1>");
  expect(r.texto).not.toContain("VISTA PREVIA");
  expect(r.cabeceras.get("X-Robots-Tag")).toBe("noindex");
  expect(r.cabeceras.get("Content-Security-Policy")).not.toContain("allow-same-origin");
  const foto = /src="(\/fotos\/[^"]+)"/.exec(r.texto)![1]!;
  expect((await ver(foto)).estado).toBe(200);
  expect((await v.conClave("GET")).datos.link).toBe(`${ORIGEN}/r/${v.codigo}`);

  await api("POST", `pedidos/${v.id}/pagina`, { estado: "bloqueada" });
  expect([(await ver(`/r/${v.codigo}`)).estado, (await ver(foto)).estado, (await v.conClave("GET")).estado]).toEqual([404, 404, 403]);
  await api("POST", `pedidos/${v.id}/pagina`, { estado: "activa" });
  expect((await ver(`/r/${v.codigo}`)).estado).toBe(200);
});

it("explica qué corregir en cada campo y no guarda nada", async () => {
  const antes = await fotos();
  const r = await enviar(cuerpo({ nombre: "x".repeat(41), otro: "se ignora" }, { "foto:foto": new TextEncoder().encode("no soy foto") }));
  expect(r.estado).toBe(400);
  expect(Object.keys(r.datos.error.campos).sort()).toEqual(["foto", "mensaje", "nombre"]);
  expect((await enviar(cuerpo({ nombre: "Ana", mensaje: "x" }, { contacto: "abc" }))).datos.error.detalles).toEqual(["Escribe un número de WhatsApp válido."]);
  expect((await enviar(cuerpo({ nombre: "Ana", mensaje: "x" }, { "foto:foto": new Uint8Array(2 * 1024 * 1024 + 1) }))).datos.error.campos.foto).toMatch(/2 MB/);
  expect(await fotos()).toBe(antes);
});

it("el cliente edita solo con su clave y cambia sus fotos", async () => {
  const v = await comprar(undefined, { "foto:foto": PNG });
  const otro = await comprar();
  expect((await v.conClave("GET", "", undefined, otro.clave)).estado).toBe(401);
  expect((await ver(`/api/editar/${v.codigo}`)).estado).toBe(401);

  const antes = await fotos();
  const sinFoto = await v.conClave("PUT", "", cuerpo({ nombre: "Eva", mensaje: "Nuevo" }));
  expect(sinFoto.datos.datos.foto).toMatch(/^\/fotos\//);
  const conFoto = await v.conClave("PUT", "", cuerpo({ nombre: "Eva", mensaje: "Nuevo" }, { "foto:foto": PNG }));
  expect(conFoto.datos.datos.foto).not.toBe(sinFoto.datos.datos.foto);
  expect(await fotos()).toBe(antes);
  expect((await v.conClave("PUT", "", cuerpo({ nombre: "", mensaje: "x" }))).estado).toBe(400);
  const quitada = await v.conClave("PUT", "", cuerpo({ nombre: "Eva", mensaje: "Nuevo" }, { quitar: "foto" }));
  expect(quitada.datos.datos).toEqual({ nombre: "Eva", mensaje: "Nuevo", foto: "" });
  expect(await fotos()).toBe(antes - 1);

  const nueva = (await api("POST", `pedidos/${v.id}/clave`)).datos.link_editar.split("#")[1];
  expect((await v.conClave("GET")).estado).toBe(401);
  expect((await v.conClave("GET", "", undefined, nueva)).estado).toBe(200);
});

it("una página vendida conserva su versión y protege al producto", async () => {
  const v = await comprar();
  await api("POST", `pedidos/${v.id}/confirmar`);
  await api("POST", `/${producto}/versiones`, formulario({ "index.html": pagina("<h2>{{nombre}}</h2>{{mensaje}}<img src='{{foto}}'>") }));
  await api("POST", `/${producto}/estado`, { estado: "oculto" });
  expect((await ver(`/r/${v.codigo}`)).texto).toContain("<h1>Ana María</h1>");
  expect((await enviar(cuerpo({ nombre: "a", mensaje: "b" }))).estado).toBe(404);
  await api("POST", `/${producto}/estado`, { estado: "publicado" });
  expect((await api("DELETE", `/${producto}`)).estado).toBe(409);
});

it("permite corregir un rechazo y exige sesión para ver pedidos", async () => {
  const v = await comprar();
  expect((await api("POST", `pedidos/${v.id}/rechazar`, { nota: "No llegó" })).datos).toMatchObject({ estado: "rechazado", nota: "No llegó" });
  expect((await api("GET", "pedidos?estado=rechazado")).datos.pedidos).toHaveLength(1);
  expect((await api("POST", `pedidos/${v.id}/pagina`, { estado: "activa" })).estado).toBe(409);
  expect((await api("POST", `pedidos/${v.id}/confirmar`)).datos).toMatchObject({ estado: "pagado", nota: "" });
  expect((await ver("/api/admin/pedidos")).estado).toBe(401);
  expect((await ver(`/api/admin/pedidos/${v.id}`)).estado).toBe(401);
});

it("limita los pedidos seguidos desde una misma conexión", async () => {
  const f = () => cuerpo({ nombre: "Ana", mensaje: "x" });
  for (let i = 0; i < 10; i++) expect((await enviar(f(), "9.9.9.9")).estado).toBe(201);
  expect((await enviar(f(), "9.9.9.9")).estado).toBe(429);
  expect((await enviar(f(), "9.9.9.8")).estado).toBe(201);
});

it("vence, se renueva y se limpia a su tiempo", async () => {
  const pagada = await comprar(undefined, { "foto:foto": PNG });
  await api("POST", `pedidos/${pagada.id}/confirmar`);
  const sinPagar = await comprar(undefined, { "foto:foto": PNG });
  const poner = (dias: number) => env.DB.prepare("UPDATE paginas SET vence_en = ? WHERE codigo = ?").bind(new Date(Date.now() + dias * DIA).toISOString(), pagada.codigo).run();

  await poner(-1);
  expect((await ver(`/r/${pagada.codigo}`)).estado).toBe(410);
  expect((await pagada.conClave("GET")).estado).toBe(410);
  const renovada = await api("POST", `pedidos/${pagada.id}/renovar`);
  expect(Date.parse(renovada.datos.pagina.vence_en)).toBeGreaterThan(Date.now() + 364 * DIA);
  expect((await ver(`/r/${pagada.codigo}`)).estado).toBe(200);

  const antes = await fotos();
  await limpiar(env);
  expect(await fotos()).toBe(antes);

  await env.DB.prepare("UPDATE pedidos SET creado_en = ? WHERE id = ?").bind(new Date(Date.now() - 15 * DIA).toISOString(), sinPagar.id).run();
  await poner(-31);
  expect(await limpiar(env)).toBe(2);
  expect(await fotos()).toBe(antes - 2);
  expect((await api("GET", `pedidos/${pagada.id}`)).datos).toMatchObject({ estado: "pagado", pagina: null });
  expect((await api("GET", `pedidos/${sinPagar.id}`)).datos).toMatchObject({ estado: "cancelado", pagina: null });
  expect((await api("POST", `pedidos/${sinPagar.id}/confirmar`)).estado).toBe(409);
});
