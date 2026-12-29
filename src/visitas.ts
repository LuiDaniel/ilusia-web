import { waitUntil } from "cloudflare:workers";
import { Hono, type Context } from "hono";
import { haySesion } from "./acceso";
import { diaEnPeru } from "./util";

type App = { Bindings: Env };

/** Lo que se cuenta. El panel y las direcciones que no existen no suman. */
const PAGINAS: Record<string, string> = {
  "/": "inicio", "/regalos": "regalos", "/reino": "reino", "/vip": "vip", "/mis-pedidos": "mis-pedidos",
  "/condiciones": "legales", "/privacidad": "legales", "/libro-de-reclamaciones": "legales",
};
const CON_PRODUCTO: Record<string, string> = { p: "producto", crear: "crear" };

/** WhatsApp, Google y otros abren los links para leerlos: no son personas. */
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|^whatsapp|telegram|curl|wget|python|okhttp|node/i;

/** Sirve para el dominio del que viene, el ?utm_source= del link y el navegador propio de cada app. */
const FUENTES: [string, RegExp][] = [
  ["tiktok", /tiktok|musical_?ly|bytedance/i], ["instagram", /instagram|^ig$/i],
  ["facebook", /facebook|messenger|\bFB(AN|AV)\b|^fb$|(^|\.)fb\.(com|me)$/i], ["whatsapp", /whatsapp|^wa(\.me)?$/i],
  ["youtube", /youtube|youtu\.be/i], ["google", /(^|\.)google\.|^google/i],
];
const fuente = (texto: string) => FUENTES.find(([, r]) => r.test(texto))?.[0];

function deDonde(campana: string, dominio: string, navegador: string) {
  if (campana) return fuente(campana) ?? "otro";
  if (dominio) return fuente(dominio) ?? "otro";
  return fuente(navegador) ?? "directo"; // los links de WhatsApp suelen llegar sin decir de dónde vienen
}

const sumar = (env: Env, pagina: string, productoId = "", llegada?: { origen: string; lugar: string; equipo: string }) =>
  env.DB.prepare(`INSERT INTO visitas (dia, pagina, producto_id, origen, lugar, equipo, vistas, entradas) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 1, ?7)
    ON CONFLICT (dia, pagina, producto_id, origen, lugar, equipo) DO UPDATE SET vistas = vistas + 1, entradas = entradas + ?7`)
    .bind(diaEnPeru(), pagina, productoId, llegada?.origen ?? "", llegada?.lugar ?? "", llegada?.equipo ?? "", llegada ? 1 : 0).run();

/** Ni robots ni quien vende, que entra a su tienda con la sesión del panel abierta. */
async function esCliente(c: Context<App>) {
  const navegador = c.req.header("User-Agent") ?? "";
  return navegador !== "" && !ROBOT.test(navegador) && !(await haySesion(c));
}

/** Alguien abrió un regalo ya vendido. No hace esperar a quien lo recibe. */
export const contarRegalo = (c: Context<App>, productoId: string) =>
  waitUntil((async () => { if (c.req.method === "GET" && (await esCliente(c))) await sumar(c.env, "regalo", productoId); })().catch(console.error));

export const visitas = new Hono<App>();

/** Lo envía cada página de la tienda al abrirse (public/js/piezas.js). Responde lo mismo, cuente o no. */
visitas.post("/", async (c) => {
  const listo = c.body(null, 204);
  if (!(await esCliente(c))) return listo;
  // Sin esto, una sola persona podría gastar lo que la base permite escribir por día.
  if (c.env.LIMITE_VISITAS && !(await c.env.LIMITE_VISITAS.limit({ key: c.req.header("CF-Connecting-IP") ?? "local" })).success) return listo;
  const cuerpo = await c.req.json<Record<string, unknown>>().catch(() => null);
  const texto = (x: unknown) => (typeof x === "string" ? x.slice(0, 200) : "");
  const ruta = texto(cuerpo?.ruta), dominio = texto(cuerpo?.de), campana = texto(cuerpo?.campana);

  const [, tipo = "", slug = ""] = /^\/(p|crear|editar)\/([^/]+)\/?$/.exec(ruta) ?? [];
  const pagina = tipo === "editar" ? "pedido" : CON_PRODUCTO[tipo] ?? PAGINAS[ruta];
  if (!pagina) return listo;
  let productoId = "";
  if (CON_PRODUCTO[tipo]) {
    productoId = (await c.env.DB.prepare("SELECT id FROM productos WHERE slug = ? AND estado = 'publicado'").bind(slug).first<string>("id")) ?? "";
    if (!productoId) return listo;
  }
  // Volver a un pedido, por ejemplo desde Mercado Pago, no es una visita nueva a la tienda.
  if (dominio === new URL(c.req.url).host || pagina === "pedido") { await sumar(c.env, pagina, productoId); return listo; }
  const { country = "", region = "" } = (c.req.raw.cf ?? {}) as { country?: string; region?: string };
  const navegador = c.req.header("User-Agent")!;
  await sumar(c.env, pagina, productoId, {
    origen: deDonde(campana, dominio, navegador),
    lugar: country === "PE" ? region || "PE" : country,
    equipo: /Mobi|Android|iPhone|iPad/i.test(navegador) ? "celular" : "computadora",
  });
  return listo;
});
