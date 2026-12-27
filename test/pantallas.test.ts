import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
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
  expect((await abrir("/admin")).destino).toBe("/admin/productos");
});

it("el inicio y el catálogo llevan imagen para compartir y el icono existe", async () => {
  for (const [ruta, script] of [["/", "inicio"], ["/regalos", "regalos"], ["/vip", "vip"]]) {
    const r = await abrir(ruta!);
    expect(r.estado).toBe(200);
    expect(r.texto).toContain(`/js/${script}.js"`);
    expect(r.texto).toContain(`<meta property="og:image" content="${ORIGEN}/img/compartir.jpg">`);
    expect(r.texto).toContain('<meta property="og:image:width" content="1200">');
    expect(r.texto).toContain(`<link rel="canonical" href="${ORIGEN}${ruta}">`);
    expect(r.texto.match(/<meta name="description"/g)).toHaveLength(1);
  }
  for (const archivo of ["icono.svg", "icono-180.png", "compartir.jpg"]) {
    expect((await env.ASSETS.fetch(`${ORIGEN}/img/${archivo}`)).headers.get("Content-Type")).toMatch(/^image/);
  }
});

it("una categoría del catálogo cuenta como la misma página para Google", async () => {
  expect((await abrir("/regalos?categoria=Amor")).texto).toContain(`<link rel="canonical" href="${ORIGEN}/regalos">`);
});

it("robots.txt deja entrar a los buscadores y señala el mapa del sitio", async () => {
  const { estado, texto } = await abrir("/robots.txt");
  expect(estado).toBe(200);
  expect(texto).not.toContain("Disallow");
  expect(texto).toContain(`Sitemap: ${ORIGEN}/sitemap.xml`);
});

it("todas las páginas de la tienda llevan el link al Libro de Reclamaciones", async () => {
  const link = 'href="/libro-de-reclamaciones"';
  for (const ruta of ["/", "/regalos", "/vip", "/p/algo", "/crear/algo", "/editar/algo", "/no-existe"]) {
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
  expect((await abrir("/sitemap.xml")).texto).toContain(`<loc>${ORIGEN}/vip</loc>`);
  expect(await (await env.ASSETS.fetch(`${ORIGEN}/condiciones`)).text()).toContain('id="vip"');
});

it("una dirección inexistente muestra la página 404 y la API responde JSON", async () => {
  const r = await abrir("/no-existe");
  expect(r.estado).toBe(404);
  expect(r.texto).toContain("No encontramos esta página");
  expect(JSON.parse((await abrir("/api/no-existe")).texto).error.codigo).toBe("no_encontrado");
});
