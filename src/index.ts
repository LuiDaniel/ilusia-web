import { Hono, type Context } from "hono";
import { acceso, conSesion, mismoOrigen } from "./acceso";
import { archivos } from "./archivos";
import { ErrorPanel } from "./errores";
import { limpiar } from "./limpieza";
import { editar, publico } from "./paginas";
import { pedidos } from "./pedidos";
import { escapar } from "./plantilla";
import { productos } from "./productos";
import { libro, reclamos } from "./reclamos";
import { resumenEnVenta, tienda } from "./tienda";

const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
  c.header("X-Content-Type-Options", "nosniff");
});
app.use("/api/*", mismoOrigen);
app.route("/api/admin", acceso);
app.use("/api/admin/productos/*", conSesion);
app.route("/api/admin/productos", productos);
app.use("/api/admin/pedidos/*", conSesion);
app.route("/api/admin/pedidos", pedidos);
app.use("/api/admin/reclamos/*", conSesion);
app.route("/api/admin/reclamos", reclamos);
app.route("/api/libro", libro);
app.route("/api/tienda", tienda);
app.route("/api/editar", editar);
app.route("/", publico);
app.route("/", archivos);

// Direcciones con datos variables: todas usan el mismo archivo de public/.
const pantalla = (archivo: string) => async (c: Context<{ Bindings: Env }>) => {
  const r = await c.env.ASSETS.fetch(new URL(archivo, c.req.url));
  return new Response(r.body, r);
};
/** Para que WhatsApp y las redes muestren nombre, texto e imagen al compartir un link. La imagen necesita la dirección completa. */
function conTarjeta(c: Context, r: Response, t: { titulo?: string; nombre: string; descripcion: string; imagen: string }) {
  const datos = { "og:type": "website", "og:site_name": "Ilusia", "og:title": t.nombre, "og:description": t.descripcion, "og:image": new URL(t.imagen, c.req.url).href };
  const etiquetas = Object.entries(datos).filter(([, v]) => v).map(([n, v]) => `<meta property="${n}" content="${escapar(v)}">`).join("");
  return new HTMLRewriter()
    .on("title", { element(el) { if (t.titulo) el.setInnerContent(t.titulo); } })
    .on("head", { element(el) { el.append(etiquetas, { html: true }); } })
    .transform(r);
}
// Estas dos pasan por aquí gracias a "run_worker_first" en wrangler.jsonc; el resto de public/ se sirve directo.
for (const ruta of ["/", "/regalos"]) {
  app.get(ruta, async (c) => conTarjeta(c, await pantalla(ruta)(c), {
    nombre: "Ilusia: un regalo que se abre con un link", descripcion: "Páginas y sorpresas digitales con su nombre, sus fotos y tus palabras.", imagen: "/img/compartir.png",
  }));
}
app.get("/p/:slug", async (c) => {
  const [r, p] = await Promise.all([pantalla("/producto")(c), resumenEnVenta(c.env, c.req.param("slug"))]);
  if (!p) return r;
  return conTarjeta(c, r, { titulo: `${p.nombre} · Ilusia`, nombre: p.nombre, descripcion: p.descripcion, imagen: p.portada });
});
app.get("/crear/:slug", pantalla("/crear"));
app.get("/editar/:codigo", pantalla("/editar"));
app.get("/admin", (c) => c.redirect("/admin/productos"));
app.get("/admin/productos/:id", pantalla("/admin/producto"));
app.get("/admin/pedidos/:id", pantalla("/admin/pedido"));
app.get("/admin/reclamos/:id", pantalla("/admin/reclamo"));

app.notFound(async (c) => {
  if (!c.req.path.startsWith("/api/") && c.req.header("Accept")?.includes("text/html")) {
    const r = await c.env.ASSETS.fetch(new URL("/404", c.req.url));
    return new Response(r.body, { status: 404, headers: r.headers });
  }
  return c.json({ error: { codigo: "no_encontrado", mensaje: "Esta dirección no existe.", detalles: [], campos: {} } }, 404);
});

app.onError((e, c) => {
  if (e instanceof ErrorPanel) {
    return c.json({ error: { codigo: e.codigo, mensaje: e.message, detalles: e.detalles, campos: e.campos } }, e.estado);
  }
  console.error(e);
  return c.json({ error: { codigo: "interno", mensaje: "Algo falló en el servidor. Inténtalo de nuevo.", detalles: [], campos: {} } }, 500);
});

export default {
  fetch: app.fetch,
  scheduled: (_evento, env, ctx) => ctx.waitUntil(limpiar(env)),
} satisfies ExportedHandler<Env>;
