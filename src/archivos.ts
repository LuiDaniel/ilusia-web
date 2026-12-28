import { Hono } from "hono";
import { almacen, type Tramo } from "./almacen";
import { ErrorPanel, noEncontrado } from "./errores";
import { AISLAMIENTO } from "./plantilla";

export const MB = 1024 * 1024;
export const LIMITES = { archivo: 15 * MB, producto: 40 * MB, formulario: 15 * MB, indice: 1 * MB, portada: 2 * MB, cantidad: 150, foto: 2 * MB, fotos: 12 * MB, audio: 10 * MB };

const TIPOS: Record<string, string> = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", svg: "image/svg+xml", gif: "image/gif",
  mp3: "audio/mpeg", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm", woff2: "font/woff2", woff: "font/woff",
};
const tipoDe = (nombre: string) => TIPOS[/\.([a-z0-9]+)$/i.exec(nombre)?.[1]?.toLowerCase() ?? ""];

/** Un archivo sin cambios entre versiones se comparte: ambas apuntan a la misma clave. */
export type Archivo = { nombre: string; tam: number; clave: string };

/** El nombre puede llevar carpetas: assets/video/fondo.mp4 */
export function errorDeArchivo({ nombre, tam }: { nombre: string; tam: number }): string | null {
  if (nombre.length > 200 || /[\\\u0000-\u001f%?#]/.test(nombre) || nombre.split("/").some((parte) => !parte || parte.startsWith("."))) return `${nombre}: cambia el nombre; no uses \\ % ? # ni empieces con punto.`;
  if (!tipoDe(nombre) && nombre !== "campos.json") return `${nombre}: ese tipo de archivo no se admite.`;
  if (nombre === "index.html" && tam > LIMITES.indice) return `${nombre}: pesa más de 1 MB. Pasa las imágenes a archivos aparte.`;
  if (tam > LIMITES.archivo) return `${nombre}: pesa más de ${LIMITES.archivo / MB} MB.`;
  return null;
}

/** Reconoce la imagen por su contenido, no por su nombre. */
export function extensionDeImagen(datos: ArrayBuffer): "jpg" | "png" | "webp" | null {
  const inicio = String.fromCharCode(...new Uint8Array(datos.slice(0, 12)));
  if (inicio.startsWith("\xff\xd8\xff")) return "jpg";
  if (inicio.startsWith("\x89PNG\r\n\x1a\n")) return "png";
  if (inicio.startsWith("RIFF") && inicio.slice(8) === "WEBP") return "webp";
  return null;
}

/** Igual, para canciones. Un M4A y un video MP4 empiezan igual; los videos los descarta el navegador al elegirlos. */
export function extensionDeAudio(datos: ArrayBuffer): "mp3" | "m4a" | null {
  const b = new Uint8Array(datos.slice(0, 12));
  const inicio = String.fromCharCode(...b);
  if (inicio.startsWith("ID3") || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0 && (b[1]! & 0x06) !== 0)) return "mp3";
  if (/^ftyp(M4A|M4B|mp4|iso|dash)/.test(inicio.slice(4))) return "m4a";
  return null;
}

/** Los celulares piden el audio y el video por partes. Se atiende un solo tramo; sin tramo pedido, undefined. */
export function tramoPedido(peticion: Request): ((tam: number) => Tramo | null) | undefined {
  const [, desde = "", hasta = ""] = /^bytes=(\d*)-(\d*)$/.exec(peticion.headers.get("Range") ?? "") ?? [];
  if (!desde && !hasta) return undefined;
  return (tam) => {
    const inicio = desde ? Number(desde) : Math.max(0, tam - Number(hasta));
    const fin = desde && hasta ? Math.min(Number(hasta), tam - 1) : tam - 1;
    return inicio > fin ? null : { offset: inicio, length: fin - inicio + 1 };
  };
}
const rango = ({ offset, length }: Tramo, tam: number) => `bytes ${offset}-${offset + length - 1}/${tam}`;

export async function servir(env: Env, clave: string, nombre: string, peticion: Request, cache = "public, max-age=31536000, immutable"): Promise<Response> {
  const objeto = await almacen(env).leer(clave, tramoPedido(peticion));
  if (!objeto) throw noEncontrado("Ese archivo");
  const parte = objeto.tramo;
  if (parte === null) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${objeto.tam}` } });

  const cabeceras = new Headers({
    "Content-Type": tipoDe(nombre) ?? "application/octet-stream",
    "Content-Length": String(parte?.length ?? objeto.tam),
    "Cache-Control": cache,
    "Accept-Ranges": "bytes",
    ETag: objeto.etag,
    "Access-Control-Allow-Origin": "*",
    "Content-Security-Policy": AISLAMIENTO,
    "X-Content-Type-Options": "nosniff",
  });
  if (parte) cabeceras.set("Content-Range", rango(parte, objeto.tam));
  return new Response(objeto.cuerpo, { status: parte ? 206 : 200, headers: cabeceras });
}

export const archivos = new Hono<{ Bindings: Env }>();

archivos.get("/archivos/:id/:version{v[0-9]+}/:nombre{.+}", async (c) => {
  const { id, version, nombre } = c.req.param();
  const fila = await c.env.DB.prepare("SELECT archivos FROM versiones WHERE producto_id = ? AND numero = ?")
    .bind(id, Number(version.slice(1))).first<{ archivos: string }>();
  const archivo = fila && (JSON.parse(fila.archivos) as Archivo[]).find((a) => a.nombre === nombre);
  // El index.html solo se entrega ya rellenado, y campos.json es solo para el panel.
  if (!archivo || nombre === "index.html" || nombre === "campos.json") throw noEncontrado("Ese archivo");
  return servir(c.env, archivo.clave, nombre, c.req.raw);
});

archivos.get("/portadas/:id/:nombre", (c) => {
  const { id, nombre } = c.req.param();
  if (!/^[0-9a-f-]+$/.test(id) || !/^[0-9a-f-]+\.(jpg|png|webp)$/.test(nombre)) throw noEncontrado("Ese archivo");
  return servir(c.env, `productos/${id}/portada/${nombre}`, nombre, c.req.raw);
});

// Los videos de la propia tienda (public/video). Cloudflare los entrega enteros y el iPhone solo reproduce los que llegan por partes.
archivos.get("/video/:nombre", async (c) => {
  const r = await c.env.ASSETS.fetch(new URL(c.req.path, c.req.url));
  if (r.status !== 200 || !r.headers.get("Content-Type")?.startsWith("video/")) throw noEncontrado("Ese video");
  const cabeceras = new Headers({ "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" });
  const elegir = tramoPedido(c.req.raw);
  if (!elegir) return new Response(r.body, { headers: cabeceras });
  const datos = await r.arrayBuffer(), tramo = elegir(datos.byteLength);
  if (!tramo) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${datos.byteLength}` } });
  cabeceras.set("Content-Range", rango(tramo, datos.byteLength));
  return new Response(datos.slice(tramo.offset, tramo.offset + tramo.length), { status: 206, headers: cabeceras });
});

export async function borrarCarpeta(env: Env, prefix: string) {
  const lugar = almacen(env);
  await lugar.borrar((await lugar.listar(prefix)).map((o) => o.clave));
}

/** Lee el cuerpo sin pasar del límite, aunque Content-Length mienta. */
export async function cuerpoLimitado(peticion: Request, limite: number, mensaje: string): Promise<ArrayBuffer> {
  const grande = () => new ErrorPanel(413, "muy_grande", mensaje);
  if (Number(peticion.headers.get("Content-Length") ?? 0) > limite) throw grande();
  if (!peticion.body) return new ArrayBuffer(0);
  const partes: Uint8Array[] = [];
  let total = 0;
  for await (const parte of peticion.body as ReadableStream<Uint8Array>) {
    total += parte.byteLength;
    if (total > limite) throw grande();
    partes.push(parte);
  }
  return new Blob(partes).arrayBuffer();
}

export async function leerFormulario(peticion: Request, limite: number, mensaje: string): Promise<FormData> {
  const cuerpo = await cuerpoLimitado(peticion, limite, mensaje);
  return new Response(cuerpo, { headers: { "Content-Type": peticion.headers.get("Content-Type") ?? "" } })
    .formData().catch(() => { throw new ErrorPanel(400, "datos", "No se recibió un formulario válido."); });
}
