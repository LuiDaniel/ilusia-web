import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import { CATEGORIAS } from "../public/js/categorias.js";
import { MOMENTOS, conMomento, delReino, enMomento } from "../public/js/momentos.js";
import { OFICIAL } from "../src/compartir";
import { ORIGEN, pedir } from "./ayuda";

const abrir = async (ruta: string) => {
  const r = await pedir(ruta, { headers: { Accept: "text/html" }, redirect: "manual" });
  return { estado: r.status, texto: await r.text(), destino: r.headers.get("Location") };
};

it("cada dirección abre su pantalla", async () => {
  for (const [ruta, script] of [
    ["/p/algo", "producto"], ["/crear/algo", "crear"], ["/editar/algo", "editar"],
    ["/admin/productos/x", "admin-producto"], ["/admin/pedidos/x", "admin-pedido"],
    ["/admin/reclamos/1", "admin-reclamo"],
  ]) {
    const r = await abrir(ruta!);
    expect(r.estado).toBe(200);
    expect(r.texto).toContain(`/js/${script}.js"`);
  }
  expect((await abrir("/admin")).destino).toBe("/admin/resumen");
  // Estas se sirven directo. Todas las del panel llevan la misma barra.
  for (const [ruta, script] of [["resumen", "admin-resumen"], ["yape", "admin-yape"], ["productos", "admin-productos"], ["pedidos", "admin-pedidos"], ["reclamos", "admin-reclamos"], ["avisos", "admin-avisos"], ["producto", "admin-producto"], ["pedido", "admin-pedido"], ["reclamo", "admin-reclamo"]]) {
    const texto = await (await env.ASSETS.fetch(`${ORIGEN}/admin/${ruta}`)).text();
    expect(texto, ruta).toContain(`/js/${script}.js"`);
    for (const destino of ["resumen", "productos", "pedidos"]) expect(texto, ruta).toMatch(new RegExp(`<a href="/admin/${destino}"( aria-current="\\w+")?><svg`));
  }
});

it("el inicio y el catálogo llevan imagen para compartir y el icono existe", async () => {
  for (const [ruta, script] of [["/", "inicio"], ["/regalos", "regalos"], ["/vip", "vip"]]) {
    const r = await abrir(ruta!);
    expect(r.estado).toBe(200);
    expect(r.texto).toContain(`/js/${script}.js"`);
    expect(r.texto).toContain(`<meta property="og:image" content="${ORIGEN}/img/compartir-diluzes.jpg">`);
    expect(r.texto).toContain('<meta property="og:image:width" content="1200">');
    expect(r.texto).toContain(`<link rel="canonical" href="${OFICIAL}${ruta}">`);
    expect(r.texto.match(/<meta name="description"/g)).toHaveLength(1);
  }
  for (const archivo of ["img/icono.svg", "img/icono-180.png", "img/icono-192.png", "img/compartir-diluzes.jpg", "favicon.ico"]) {
    expect((await env.ASSETS.fetch(`${ORIGEN}/${archivo}`)).headers.get("Content-Type")).toMatch(/^image/);
  }
});

it("una categoría del catálogo cuenta como la misma página para Google", async () => {
  expect((await abrir("/regalos?categoria=Amor")).texto).toContain(`<link rel="canonical" href="${OFICIAL}/regalos">`);
});

it("robots.txt deja entrar a los buscadores y señala el mapa del sitio", async () => {
  const { estado, texto } = await abrir("/robots.txt");
  expect(estado).toBe(200);
  expect(texto).not.toContain("Disallow");
  expect(texto).toContain(`Sitemap: ${OFICIAL}/sitemap.xml`);
});

it("todas las páginas de la tienda llevan el link al Libro de Reclamaciones", async () => {
  const link = 'href="/libro-de-reclamaciones"';
  for (const ruta of ["/", "/regalos", "/reino", "/vip", "/p/algo", "/crear/algo", "/editar/algo", "/no-existe"]) {
    const { texto } = await abrir(ruta);
    expect(texto, ruta).toContain(link);
    expect(texto, ruta).toContain('class="opcion-vip" href="/vip"');
  }
  // Estas se sirven directo, sin pasar por el servidor.
  for (const [ruta, script] of [["/mis-pedidos", "pedidos"], ["/privacidad", "legal"], ["/condiciones", "legal"], ["/libro-de-reclamaciones", "libro"]]) {
    const r = await env.ASSETS.fetch(ORIGEN + ruta);
    expect(r.status, ruta).toBe(200);
    const texto = await r.text();
    expect(texto, ruta).toContain(link);
    expect(texto, ruta).toContain(`/js/${script}.js"`);
  }
});

it("la tarjeta del servicio VIP está en el inicio y en el catálogo", async () => {
  for (const ruta of ["/", "/regalos"]) expect((await abrir(ruta)).texto, ruta).toContain('href="/vip"');
  expect((await abrir("/sitemap.xml")).texto).toContain(`<loc>${OFICIAL}/vip</loc>`);
  expect(await (await env.ASSETS.fetch(`${ORIGEN}/condiciones`)).text()).toContain('id="vip"');
});

it("el cuadro medieval está en el inicio y su video llega por partes, como lo pide el iPhone", async () => {
  const { texto } = await abrir("/");
  const videos = [...texto.matchAll(/<source src="([^"]+)"/g)].map((m) => m[1]!);
  expect(videos).toHaveLength(2);
  for (const video of videos) {
    const entero = await pedir(video);
    const bytes = new Uint8Array(await entero.arrayBuffer());
    expect([entero.status, entero.headers.get("Content-Type"), entero.headers.get("Accept-Ranges")]).toEqual([200, "video/mp4", "bytes"]);
    const parte = await pedir(video, { headers: { Range: "bytes=4-7" } });
    expect([parte.status, parte.headers.get("Content-Range"), await parte.text()]).toEqual([206, `bytes 4-7/${bytes.length}`, "ftyp"]);
    expect((await pedir(video, { headers: { Range: `bytes=${bytes.length}-` } })).status).toBe(416);
  }
  expect((await pedir("/video/no-existe.mp4")).status).toBe(404);
});

it("El Reino abre su página, con su imagen al compartir y una escena por momento", async () => {
  const { estado, texto } = await abrir("/reino?momento=perdoname");
  expect(estado).toBe(200);
  expect(texto).toContain('/js/mundo.js"');
  expect(texto).toContain(`<meta property="og:image" content="${ORIGEN}/img/compartir-reino.jpg">`);
  expect(texto).toContain(`<link rel="canonical" href="${OFICIAL}/reino">`);
  expect((await abrir("/sitemap.xml")).texto).toContain(`<loc>${OFICIAL}/reino</loc>`);
  expect((await abrir("/")).texto.match(/href="\/reino"/g)).toHaveLength(2);
  for (const m of MOMENTOS) {
    for (const c of m.categorias) expect(CATEGORIAS, m.nombre).toContain(c);
    expect((await env.ASSETS.fetch(`${ORIGEN}/img/momento-${m.id}.webp`)).status, m.nombre).toBe(200);
  }
  const p = { categorias: ["Medieval", "Perdón"] };
  expect([delReino(p), delReino({ categorias: ["Perdón"] })]).toEqual([true, false]);
  expect(MOMENTOS.filter((m) => enMomento(p, m)).map((m) => m.id)).toEqual(["perdoname"]);
  const [juntos] = MOMENTOS;
  expect(conMomento(["Medieval"], juntos, true)).toEqual(["Medieval", "Románticos"]);
  expect(conMomento(["Medieval", "Pareja"], juntos, true)).toEqual(["Medieval", "Pareja"]);
  expect(conMomento(["Románticos", "Medieval", "Pareja"], juntos, false)).toEqual(["Medieval"]);
});

it("una dirección inexistente muestra la página 404 y la API responde JSON", async () => {
  const r = await abrir("/no-existe");
  expect(r.estado).toBe(404);
  expect(r.texto).toContain("No encontramos esta página");
  expect(JSON.parse((await abrir("/api/no-existe")).texto).error.codigo).toBe("no_encontrado");
});
