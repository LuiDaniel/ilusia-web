// Lo que leen WhatsApp, las redes y Google: imagen al compartir, dirección oficial, datos del producto, mapa del sitio.
import { Hono, type Context } from "hono";
import { escapar } from "./plantilla";
import { enVentaParaMapa } from "./tienda";

type Contexto = Context<{ Bindings: Env }>;
/** La única dirección que se le da a Google: la tienda también abre con www y en workers.dev, y no deben competir. */
export const OFICIAL = "https://diluzes.com";
/** Mide 1200 × 630. Si cambia el dibujo, conviene cambiar el nombre: WhatsApp recuerda la anterior. */
const IMAGEN = "/img/compartir-diluzes.jpg";
const CON_MEDIDAS = { "og:image:type": "image/jpeg", "og:image:width": "1200", "og:image:height": "630" };

const etiqueta = (nombre: string, valor: string) =>
  `<meta ${nombre.startsWith("og:") ? "property" : "name"}="${nombre}" content="${escapar(valor)}">`;

export type Tarjeta = { titulo: string; nombre?: string; descripcion: string; imagen?: string; datos?: object };

/** Completa el <head> de una página pública. Las direcciones van completas porque así las piden. */
export function conTarjeta(c: Contexto, r: Response, t: Tarjeta) {
  const { origin, pathname } = new URL(c.req.url);
  const direccion = OFICIAL + pathname; // sin "?categoria=": para Google es una sola página
  const metas = {
    description: t.descripcion,
    "og:type": "website", "og:site_name": "Diluzes", "og:locale": "es_PE", "og:url": direccion,
    "og:title": t.nombre ?? t.titulo, "og:description": t.descripcion,
    "og:image": new URL(t.imagen ?? IMAGEN, origin).href, ...(t.imagen ? {} : CON_MEDIDAS), "og:image:alt": t.nombre ?? t.titulo,
    "twitter:card": "summary_large_image",
  };
  const extra = Object.entries(metas).map(([n, v]) => etiqueta(n, v)).join("")
    + `<link rel="canonical" href="${escapar(direccion)}">`
    // "<" escrito así no puede cerrar el <script> antes de tiempo.
    + (t.datos ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...t.datos }).replace(/</g, "\\u003c")}</script>` : "");
  return new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(t.titulo); } })
    .on('meta[name="description"]', { element(el) { el.remove(); } })
    .on("head", { element(el) { el.append(extra, { html: true }); } })
    .transform(r);
}

/** El link de un regalo: si su HTML no trae imagen para compartir, lleva la de Diluzes. */
export function conImagen(c: Contexto, r: Response, carpeta: string) {
  const { origin } = new URL(c.req.url);
  let tiene = false;
  return new HTMLRewriter()
    .on('meta[property="og:image"]', {
      element(el) {
        const valor = el.getAttribute("content");
        if (!valor || !URL.canParse(valor, origin + carpeta)) { el.remove(); return; }
        tiene = true;
        el.setAttribute("content", new URL(valor, origin + carpeta).href);
      },
    })
    .on("head", {
      element(el) {
        el.onEndTag((fin) => {
          if (tiene) return;
          fin.before(Object.entries({ "og:image": origin + IMAGEN, ...CON_MEDIDAS }).map(([n, v]) => etiqueta(n, v)).join(""), { html: true });
        });
      },
    })
    .transform(r);
}

export const buscadores = new Hono<{ Bindings: Env }>();

// Lo privado no se nombra aquí: lleva "noindex", y Google solo puede leerlo si se le deja entrar.
buscadores.get("/robots.txt", (c) => c.text(`User-agent: *\nAllow: /\n\nSitemap: ${OFICIAL}/sitemap.xml\n`));

buscadores.get("/sitemap.xml", async (c) => {
  const paginas = [
    { ruta: "/" }, { ruta: "/regalos" }, { ruta: "/reino" }, { ruta: "/vip" },
    ...(await enVentaParaMapa(c.env)).map((p) => ({ ruta: `/p/${encodeURIComponent(p.slug)}`, fecha: p.actualizado_en.slice(0, 10) })),
  ] as { ruta: string; fecha?: string }[];
  const urls = paginas.map((p) => `<url><loc>${escapar(OFICIAL + p.ruta)}</loc>${p.fecha ? `<lastmod>${p.fecha}</lastmod>` : ""}</url>`);
  return c.body(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>\n`, 200, { "Content-Type": "application/xml; charset=utf-8" });
});
