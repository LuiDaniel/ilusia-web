import { almacen } from "./almacen";
import type { Archivo } from "./archivos";
import type { Campo } from "./campos";
import { noEncontrado } from "./errores";
import { rellenar } from "./plantilla";

export type Version = { producto_id: string; numero: number; campos: Campo[]; archivos: Archivo[] };

export async function leerVersion(env: Env, productoId: string, numero: number): Promise<Version | null> {
  const v = await env.DB.prepare("SELECT campos, archivos FROM versiones WHERE producto_id = ? AND numero = ?")
    .bind(productoId, numero).first<{ campos: string; archivos: string }>();
  return v && { producto_id: productoId, numero, campos: JSON.parse(v.campos), archivos: JSON.parse(v.archivos) };
}

export async function mostrarVersion(env: Env, v: Version, valores: Record<string, string>, opciones?: { marcaDeAgua: boolean }) {
  const indice = v.archivos.find((a) => a.nombre === "index.html");
  const objeto = indice && (await almacen(env).leer(indice.clave));
  if (!objeto) throw noEncontrado("Esa página");
  return rellenar(await new Response(objeto.cuerpo).text(), valores, `/archivos/${v.producto_id}/v${v.numero}/`, opciones);
}
