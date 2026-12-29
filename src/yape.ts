import { Hono } from "hono";
import { almacen } from "./almacen";
import { cuerpoLimitado, extensionDeImagen, LIMITES, servir } from "./archivos";
import { ErrorPanel, noEncontrado } from "./errores";

// El QR de Yape que ve el cliente al pagar. La imagen va en R2 y su nombre, en la tabla ajustes.
const ruta = (nombre: string) => `tienda/yape/${nombre}`;
const actual = (env: Env) => env.DB.prepare("SELECT valor FROM ajustes WHERE clave = 'qr_yape'").first<string>("valor");

/** Su dirección, o null si todavía no se subió. */
export async function qrDeYape(env: Env) {
  const nombre = await actual(env);
  return nombre && `/yape/${nombre}`;
}

export const yape = new Hono<{ Bindings: Env }>();

yape.get("/", async (c) => c.json({ qr: await qrDeYape(c.env) }));

yape.put("/", async (c) => {
  const datos = await cuerpoLimitado(c.req.raw, LIMITES.portada, "La imagen pesa más de 2 MB.");
  const extension = extensionDeImagen(datos);
  if (!extension) throw new ErrorPanel(415, "tipo", "El QR debe ser una imagen JPG, PNG o WebP.");
  const previo = await actual(c.env);
  const nombre = `${crypto.randomUUID()}.${extension}`;
  await almacen(c.env).guardar(ruta(nombre), datos);
  await c.env.DB.prepare("INSERT INTO ajustes (clave, valor) VALUES ('qr_yape', ?1) ON CONFLICT (clave) DO UPDATE SET valor = ?1").bind(nombre).run();
  if (previo) await almacen(c.env).borrar([ruta(previo)]);
  return c.json({ qr: await qrDeYape(c.env) });
});

yape.delete("/", async (c) => {
  const previo = await actual(c.env);
  await c.env.DB.prepare("DELETE FROM ajustes WHERE clave = 'qr_yape'").run();
  if (previo) await almacen(c.env).borrar([ruta(previo)]);
  return c.json({ qr: null });
});

export const imagenDeYape = new Hono<{ Bindings: Env }>();
imagenDeYape.get("/yape/:nombre", (c) => {
  const { nombre } = c.req.param();
  if (!/^[0-9a-f-]+\.(jpg|png|webp)$/.test(nombre)) throw noEncontrado("Ese archivo");
  return servir(c.env, ruta(nombre), nombre, c.req.raw);
});
