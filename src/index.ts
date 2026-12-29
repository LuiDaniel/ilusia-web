import { Hono, type Context } from "hono";
import { acceso, conSesion, mismoOrigen } from "./acceso";
import { archivos } from "./archivos";
import { avisos } from "./avisos";
import { buscadores, conTarjeta } from "./compartir";
import { ErrorPanel } from "./errores";
import { limpiar } from "./limpieza";
import { editar, publico } from "./paginas";
import { pagos } from "./pagos";
import { pedidos } from "./pedidos";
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
app.use("/api/admin/avisos/*", conSesion);
app.route("/api/admin/avisos", avisos);
app.route("/api/pagos", pagos);
app.route("/api/libro", libro);
app.route("/api/tienda", tienda);
app.route("/api/editar", editar);
app.route("/", publico);
app.route("/", buscadores);
app.route("/", archivos);

// Direcciones con datos variables: todas usan el mismo archivo de public/.
const pantalla = (archivo: string) => async (c: Context<{ Bindings: Env }>) => {
  const r = await c.env.ASSETS.fetch(new URL(archivo, c.req.url));
  return new Response(r.body, r);
};
// Estas, menos /p, pasan por aquí gracias a "run_worker_first" en wrangler.jsonc; el resto de public/ se sirve directo.
app.get("/", async (c) => {
  const { origin } = new URL(c.req.url);
  return conTarjeta(c, await pantalla("/")(c), {
    titulo: "Iluzes: regalos digitales personalizados en Perú", nombre: "Iluzes: un regalo que se abre con un link",
    descripcion: "Regala una página web hecha para esa persona: invitaciones, cartas y sorpresas con su nombre, sus fotos y tus palabras. Se envía por WhatsApp.",
    datos: { "@graph": [
      { "@type": "Organization", "@id": `${origin}/#iluzes`, name: "Iluzes", url: `${origin}/`, logo: `${origin}/img/icono-180.png` },
      { "@type": "WebSite", name: "Iluzes", url: `${origin}/`, inLanguage: "es-PE", publisher: { "@id": `${origin}/#iluzes` } },
    ] },
  });
});
app.get("/regalos", async (c) => conTarjeta(c, await pantalla("/regalos")(c), {
  titulo: "Regalos digitales e invitaciones personalizadas · Iluzes",
  descripcion: "Elige un regalo digital, ponle su nombre, sus fotos y tus palabras, y envíalo por WhatsApp con su propio link.",
}));
app.get("/reino", async (c) => conTarjeta(c, await pantalla("/reino")(c), {
  titulo: "El Reino: regalos de caballeros y damas para tu pareja · Iluzes", nombre: "El Reino: amores de leyenda",
  descripcion: "Regalos digitales medievales para cada momento de su historia: un aniversario, un perdón, una propuesta o la distancia.",
  imagen: "/img/compartir-reino.jpg",
}));
app.get("/vip", async (c) => conTarjeta(c, await pantalla("/vip")(c), {
  titulo: "Servicio VIP: una página web hecha solo para esa persona · Iluzes", nombre: "Una página que nadie más tendrá",
  descripcion: "Cuéntanos tu idea y la diseñamos desde cero: un regalo digital o una invitación única, con su propio link.",
}));
app.get("/p/:slug", async (c) => {
  const [r, p] = await Promise.all([pantalla("/producto")(c), resumenEnVenta(c.env, c.req.param("slug"))]);
  if (!p || p.soloLink) r.headers.set("X-Robots-Tag", "noindex");
  if (!p) return r;
  const { origin, pathname } = new URL(c.req.url);
  const descripcion = p.descripcion || `${p.nombre}: personalízalo con tus datos y envíalo por WhatsApp con su propio link.`;
  return conTarjeta(c, r, {
    titulo: `${p.nombre} · Iluzes`, nombre: p.nombre, descripcion, imagen: p.portada,
    datos: {
      "@type": "Product", name: p.nombre, description: descripcion, image: origin + p.portada,
      offers: { "@type": "Offer", url: origin + pathname, price: (p.precio / 100).toFixed(2), priceCurrency: "PEN", availability: "https://schema.org/InStock" },
    },
  });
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
