import { almacen } from "./almacen";
import { extensionDeAudio, extensionDeImagen, LIMITES, leerFormulario } from "./archivos";
import { errorDeCampo, validarDatos, type Campo, type ErrorDeCampo } from "./campos";
import { ErrorPanel } from "./errores";
import type { Version } from "./versiones";

export const carpeta = (paginaId: string) => `paginas/${paginaId}/`;

/** Campos que el cliente llena con un archivo. */
export const esArchivo = (c: Campo) => c.tipo === "foto" || c.tipo === "audio";

/**
 * Lee el formulario del cliente: "datos" (JSON con los textos), "foto:<campo>" (imágenes),
 * "audio:<campo>" (canciones) y "quitar" (campos de foto o audio a vaciar). `previos` son los datos ya guardados, al editar.
 */
export async function recibirDatos(peticion: Request, version: Version, previos: Record<string, string> = {}) {
  const conAudio = version.campos.some((c) => c.tipo === "audio" && c.recibe !== false);
  const formulario = conAudio
    ? await leerFormulario(peticion, LIMITES.formulario + 200_000, "La canción y las fotos suman más de 15 MB. Prueba con una canción más liviana.")
    : await leerFormulario(peticion, LIMITES.fotos + 200_000, "Las fotos suman más de 12 MB.");
  const quitar = new Set(formulario.getAll("quitar"));
  const archivos: Record<string, string> = {};
  const nuevas: { nombre: string; contenido: ArrayBuffer }[] = [];
  const errores: ErrorDeCampo[] = [];

  for (const c of version.campos.filter(esArchivo)) {
    const mal = (mensaje: string) => { errores.push(errorDeCampo(c, mensaje)); archivos[c.nombre] = ""; };
    const cerrado = c.recibe === false; // no se le pide al cliente: solo se conserva lo que ya tenía
    const archivo = cerrado ? null : formulario.get(`${c.tipo}:${c.nombre}`);
    if (archivo && typeof archivo !== "string" && archivo.size) {
      const esFoto = c.tipo === "foto";
      if (archivo.size > LIMITES[esFoto ? "foto" : "audio"]) { mal(esFoto ? "la foto pesa más de 2 MB" : "la canción pesa más de 10 MB"); continue; }
      const contenido = await archivo.arrayBuffer();
      const extension = esFoto ? extensionDeImagen(contenido) : extensionDeAudio(contenido);
      if (!extension) { mal(esFoto ? "la foto debe ser JPG, PNG o WebP" : "la canción debe ser MP3 o M4A"); continue; }
      const nombre = `${crypto.randomUUID()}.${extension}`;
      nuevas.push({ nombre, contenido });
      archivos[c.nombre] = nombre;
    } else if (previos[c.nombre] && (cerrado || !quitar.has(c.nombre))) {
      archivos[c.nombre] = previos[c.nombre]!;
    }
  }

  const crudo = formulario.get("datos");
  let textos: unknown;
  try {
    textos = JSON.parse(typeof crudo === "string" ? crudo : "{}");
  } catch {
    throw new ErrorPanel(400, "datos", "Los datos no son un JSON válido.");
  }
  const r = validarDatos(version.campos, textos, new Set(Object.keys(archivos)));
  errores.push(...r.errores);
  if (errores.length) {
    throw new ErrorPanel(400, "datos", "Revisa los datos.", errores.map((e) => e.completo),
      Object.fromEntries(errores.map((e) => [e.campo, e.mensaje])));
  }
  return { formulario, datos: { ...r.valores, ...archivos }, nuevas };
}

export async function guardarArchivos(env: Env, paginaId: string, nuevas: { nombre: string; contenido: ArrayBuffer }[]) {
  await Promise.all(nuevas.map((n) => almacen(env).guardar(carpeta(paginaId) + n.nombre, n.contenido)));
}

export async function borrarArchivos(env: Env, paginaId: string, nombres: string[]) {
  if (nombres.length) await almacen(env).borrar(nombres.map((n) => carpeta(paginaId) + n));
}

/** Los datos guardados, con cada foto o audio convertido en su dirección. */
export function valoresParaMostrar(version: Version, paginaId: string, datos: Record<string, string>) {
  return Object.fromEntries(version.campos.map((c) => {
    const valor = datos[c.nombre] ?? "";
    return [c.nombre, esArchivo(c) && valor ? `/fotos/${paginaId}/${valor}` : valor];
  }));
}
