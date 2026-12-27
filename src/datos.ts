import { almacen } from "./almacen";
import { extensionDeImagen, LIMITES, leerFormulario } from "./archivos";
import { errorDeCampo, validarDatos, type ErrorDeCampo } from "./campos";
import { ErrorPanel } from "./errores";
import type { Version } from "./versiones";

export const carpeta = (paginaId: string) => `paginas/${paginaId}/`;

/**
 * Lee el formulario del cliente: "datos" (JSON con los textos), "foto:<campo>" (imágenes)
 * y "quitar" (campos de foto a vaciar). `previos` son los datos ya guardados, al editar.
 */
export async function recibirDatos(peticion: Request, version: Version, previos: Record<string, string> = {}) {
  const formulario = await leerFormulario(peticion, LIMITES.fotos + 200_000, "Las fotos suman más de 12 MB.");
  const quitar = new Set(formulario.getAll("quitar"));
  const fotos: Record<string, string> = {};
  const nuevas: { nombre: string; contenido: ArrayBuffer }[] = [];
  const errores: ErrorDeCampo[] = [];

  for (const c of version.campos.filter((x) => x.tipo === "foto")) {
    const mal = (mensaje: string) => errores.push(errorDeCampo(c, mensaje));
    const archivo = formulario.get(`foto:${c.nombre}`);
    if (archivo && typeof archivo !== "string" && archivo.size) {
      if (archivo.size > LIMITES.foto) { mal("la foto pesa más de 2 MB"); fotos[c.nombre] = ""; continue; }
      const contenido = await archivo.arrayBuffer();
      const extension = extensionDeImagen(contenido);
      if (!extension) { mal("la foto debe ser JPG, PNG o WebP"); fotos[c.nombre] = ""; continue; }
      const nombre = `${crypto.randomUUID()}.${extension}`;
      nuevas.push({ nombre, contenido });
      fotos[c.nombre] = nombre;
    } else if (previos[c.nombre] && !quitar.has(c.nombre)) {
      fotos[c.nombre] = previos[c.nombre]!;
    }
  }

  const crudo = formulario.get("datos");
  let textos: unknown;
  try {
    textos = JSON.parse(typeof crudo === "string" ? crudo : "{}");
  } catch {
    throw new ErrorPanel(400, "datos", "Los datos no son un JSON válido.");
  }
  const r = validarDatos(version.campos, textos, new Set(Object.keys(fotos)));
  errores.push(...r.errores);
  if (errores.length) {
    throw new ErrorPanel(400, "datos", "Revisa los datos.", errores.map((e) => e.completo),
      Object.fromEntries(errores.map((e) => [e.campo, e.mensaje])));
  }
  return { formulario, datos: { ...r.valores, ...fotos }, nuevas };
}

export async function guardarFotos(env: Env, paginaId: string, nuevas: { nombre: string; contenido: ArrayBuffer }[]) {
  await Promise.all(nuevas.map((n) => almacen(env).guardar(carpeta(paginaId) + n.nombre, n.contenido)));
}

export async function borrarFotos(env: Env, paginaId: string, nombres: string[]) {
  if (nombres.length) await almacen(env).borrar(nombres.map((n) => carpeta(paginaId) + n));
}

/** Los datos guardados, con cada foto convertida en su dirección. */
export function valoresParaMostrar(version: Version, paginaId: string, datos: Record<string, string>) {
  return Object.fromEntries(version.campos.map((c) => {
    const valor = datos[c.nombre] ?? "";
    return [c.nombre, c.tipo === "foto" && valor ? `/fotos/${paginaId}/${valor}` : valor];
  }));
}
