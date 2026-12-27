import { Hono } from "hono";
import { z } from "zod";
import { CATEGORIAS } from "../public/js/categorias.js";
import { almacen } from "./almacen";
import { borrarCarpeta, cuerpoLimitado, errorDeArchivo, extensionDeImagen, leerFormulario, LIMITES, MB, type Archivo } from "./archivos";
import { erroresDeAudio, esquemaCampo, valoresDeEjemplo, type Campo, leerConfiguracion, unirCampos } from "./campos";
import { ErrorPanel, noEncontrado } from "./errores";
import { analizar } from "./plantilla";
import { leerJson, sinTildes, aSlug, validar } from "./util";
import { leerVersion, mostrarVersion, type Version } from "./versiones";

const ESTADOS = ["borrador", "publicado", "oculto", "archivado"] as const;
type Estado = (typeof ESTADOS)[number];

const CAMBIOS: Record<Estado, Estado[]> = {
  borrador: ["publicado", "archivado"],
  publicado: ["oculto", "archivado"],
  oculto: ["publicado", "archivado"],
  archivado: ["borrador"],
};

type Producto = {
  id: string; slug: string; nombre: string; descripcion: string;
  categorias: string; // JSON
  precio: number | null; portada: string | null; estado: Estado; version_actual: number | null;
  orientacion: "vertical" | "horizontal"; solo_link: 0 | 1; creado_en: string; actualizado_en: string;
};

/* ---------- Validación ---------- */

const esquemaDatos = z.object({
  nombre: z.string("Escribe el nombre.").trim().min(1, "Escribe el nombre.").max(60, "El nombre admite hasta 60 caracteres."),
  slug: z.string("Escribe la dirección.").max(60, "La dirección admite hasta 60 caracteres.")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "La dirección solo admite minúsculas, números y guiones."),
  descripcion: z.string("La descripción debe ser texto.").trim().max(300, "La descripción admite hasta 300 caracteres."),
  categorias: z.array(z.enum(CATEGORIAS as [string, ...string[]], "Esa categoría no está en la lista."), "Envía la lista de categorías.")
    .transform((lista) => [...new Set(lista)]).refine((lista) => lista.length <= 8, "Un producto admite hasta 8 categorías."),
  precio: z.int("El precio va en centavos, sin decimales.").min(0, "El precio no puede ser negativo.").max(99_999_999, "El precio es demasiado alto.").nullable(),
  orientacion: z.enum(["vertical", "horizontal"], "Elige vertical u horizontal."),
  solo_link: z.boolean("Indica si se ve solo con el link."),
});
const esquemaCrear = esquemaDatos.partial().required({ nombre: true });
const esquemaEditar = esquemaDatos.partial();

const slugRepetido = () => new ErrorPanel(409, "slug_repetido", "Esa dirección ya la usa otro producto.");
const esRepetido = (e: unknown) => e instanceof Error && /UNIQUE constraint failed: productos\.slug/.test(e.message);

/* ---------- Lectura ---------- */

async function buscar(env: Env, id: string): Promise<Producto> {
  const p = await env.DB.prepare("SELECT * FROM productos WHERE id = ?").bind(id).first<Producto>();
  if (!p) throw noEncontrado();
  return p;
}

const versionActual = async (env: Env, p: Producto): Promise<Version | null> =>
  p.version_actual === null ? null : leerVersion(env, p.id, p.version_actual);

function faltantes(p: Producto): string[] {
  const f: string[] = [];
  if (p.precio === null) f.push("Pon el precio.");
  if (!p.portada) f.push("Sube la portada.");
  if (p.version_actual === null) f.push("Sube el archivo index.html.");
  return f;
}

const resumen = ({ portada, categorias, solo_link, ...p }: Producto) => ({ ...p, solo_link: solo_link === 1, categorias: JSON.parse(categorias) as string[], portada: portada && `/portadas/${p.id}/${portada}` });

async function detalle(env: Env, id: string) {
  const p = await buscar(env, id);
  const v = await versionActual(env, p);
  return {
    ...resumen(p),
    campos: v?.campos ?? [],
    archivos: v?.archivos.map(({ nombre, tam }) => ({ nombre, tam })) ?? [],
    faltantes: faltantes(p),
  };
}

/* ---------- Rutas ---------- */

export const productos = new Hono<{ Bindings: Env }>();

productos.get("/", async (c) => {
  const estado = c.req.query("estado");
  if (estado && !ESTADOS.includes(estado as Estado)) throw new ErrorPanel(400, "datos", "Ese estado no existe.");
  const consulta = estado
    ? c.env.DB.prepare("SELECT * FROM productos WHERE estado = ? ORDER BY actualizado_en DESC").bind(estado)
    : c.env.DB.prepare("SELECT * FROM productos WHERE estado <> 'archivado' ORDER BY actualizado_en DESC");
  const { results } = await consulta.all<Producto>();
  const texto = sinTildes(c.req.query("buscar")?.trim() ?? "");
  return c.json({ productos: results.filter((p) => sinTildes(p.nombre).includes(texto)).map(resumen) });
});

productos.post("/", async (c) => {
  const datos = validar(esquemaCrear, await leerJson(c.req));
  const id = crypto.randomUUID();
  const ahora = new Date().toISOString();
  const base = datos.slug ?? (aSlug(datos.nombre, 50) || "producto");
  // Si el slug salió del nombre y ya existe, se prueba con -2, -3...
  for (let n = 1; ; n++) {
    try {
      await c.env.DB.prepare(`INSERT INTO productos (id, slug, nombre, descripcion, categorias, precio, creado_en, actualizado_en, orientacion, solo_link)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?8, ?9)`)
        .bind(id, n === 1 ? base : `${base}-${n}`, datos.nombre, datos.descripcion ?? "", JSON.stringify(datos.categorias ?? []), datos.precio ?? null, ahora, datos.orientacion ?? "vertical", Number(datos.solo_link ?? false)).run();
      break;
    } catch (e) {
      if (!esRepetido(e)) throw e;
      if (datos.slug || n >= 20) throw slugRepetido();
    }
  }
  return c.json(await detalle(c.env, id), 201);
});

productos.get("/:id", async (c) => c.json(await detalle(c.env, c.req.param("id"))));

productos.patch("/:id", async (c) => {
  const { categorias, solo_link, ...cambios } = validar(esquemaEditar, await leerJson(c.req));
  const p = { ...(await buscar(c.env, c.req.param("id"))), ...cambios, ...(categorias && { categorias: JSON.stringify(categorias) }), ...(solo_link !== undefined && { solo_link: Number(solo_link) }) };
  if (p.estado === "publicado" && p.precio === null) {
    throw new ErrorPanel(409, "incompleto", "Un producto publicado necesita precio. Ocúltalo primero.");
  }
  try {
    await c.env.DB.prepare(`UPDATE productos SET slug = ?, nombre = ?, descripcion = ?, categorias = ?, precio = ?, orientacion = ?, solo_link = ?, actualizado_en = ? WHERE id = ?`)
      .bind(p.slug, p.nombre, p.descripcion, p.categorias, p.precio, p.orientacion, p.solo_link, new Date().toISOString(), p.id).run();
  } catch (e) {
    throw esRepetido(e) ? slugRepetido() : e;
  }
  return c.json(await detalle(c.env, p.id));
});

productos.delete("/:id", async (c) => {
  const p = await buscar(c.env, c.req.param("id"));
  const conVentas = () => new ErrorPanel(409, "con_ventas", "Este producto tiene pedidos. Archívalo para quitarlo de la tienda.");
  const pedido = await c.env.DB.prepare(`SELECT 1 FROM pedidos WHERE producto_id = ? AND estado IN ('pendiente','pagado') LIMIT 1`).bind(p.id).first();
  if (pedido) throw conVentas();
  try {
    await c.env.DB.prepare("DELETE FROM productos WHERE id = ?").bind(p.id).run();
  } catch (e) {
    // Queda alguna página de un pedido rechazado, o acaba de entrar uno nuevo.
    throw e instanceof Error && /FOREIGN KEY/.test(e.message) ? conVentas() : e;
  }
  await borrarCarpeta(c.env, `productos/${p.id}/`);
  return c.json({ ok: true });
});

productos.post("/:id/estado", async (c) => {
  const { estado } = validar(z.object({ estado: z.enum(ESTADOS, "Ese estado no existe.") }), await leerJson(c.req));
  const p = await buscar(c.env, c.req.param("id"));
  if (!CAMBIOS[p.estado].includes(estado)) {
    throw new ErrorPanel(409, "cambio_no_permitido", `Un producto ${p.estado} no puede pasar a ${estado}.`);
  }
  if (estado === "publicado" && faltantes(p).length) {
    throw new ErrorPanel(409, "incompleto", "Falta completar el producto para publicarlo.", faltantes(p));
  }
  await c.env.DB.prepare("UPDATE productos SET estado = ?, actualizado_en = ? WHERE id = ?")
    .bind(estado, new Date().toISOString(), p.id).run();
  return c.json(await detalle(c.env, p.id));
});

productos.put("/:id/portada", async (c) => {
  const p = await buscar(c.env, c.req.param("id"));
  const datos = await cuerpoLimitado(c.req.raw, LIMITES.portada, "La portada pesa más de 2 MB.");
  const extension = extensionDeImagen(datos);
  if (!extension) throw new ErrorPanel(415, "tipo", "La portada debe ser una imagen JPG, PNG o WebP.");
  const nombre = `${crypto.randomUUID()}.${extension}`;
  const ruta = (n: string) => `productos/${p.id}/portada/${n}`;
  await almacen(c.env).guardar(ruta(nombre), datos);
  await c.env.DB.prepare("UPDATE productos SET portada = ?, actualizado_en = ? WHERE id = ?")
    .bind(nombre, new Date().toISOString(), p.id).run();
  if (p.portada) await almacen(c.env).borrar([ruta(p.portada)]);
  return c.json(await detalle(c.env, p.id));
});

const carpetaArchivos = (id: string) => `productos/${id}/archivos/`;

/**
 * Guarda un archivo suelto: el cuerpo es el archivo. Así los videos se suben de uno en uno.
 * Queda sin usar hasta que una versión lo incluya en "subidos".
 */
productos.post("/:id/archivos", async (c) => {
  const p = await buscar(c.env, c.req.param("id"));
  const nombre = c.req.query("nombre") ?? "";
  const tam = Number(c.req.header("Content-Length") ?? NaN);
  if (!c.req.raw.body || !Number.isInteger(tam)) throw new ErrorPanel(411, "datos", `${nombre || "El archivo"}: está vacío o no se pudo leer.`);
  const error = errorDeArchivo({ nombre, tam });
  if (error) throw new ErrorPanel(400, "archivos", error);
  const id = crypto.randomUUID();
  await almacen(c.env).guardar(carpetaArchivos(p.id) + id, c.req.raw.body);
  return c.json({ id }, 201);
});

/** Borra lo que se subió hace más de un día y ninguna versión usa: subidas que quedaron a medias. */
async function borrarSobrantes(env: Env, id: string) {
  const { results } = await env.DB.prepare("SELECT archivos FROM versiones WHERE producto_id = ?").bind(id).all<{ archivos: string }>();
  const usados = new Set(results.flatMap((v) => (JSON.parse(v.archivos) as Archivo[]).map((a) => a.clave)));
  const guardados = await almacen(env).listar(carpetaArchivos(id));
  const sobran = guardados.filter((o) => !usados.has(o.clave) && Date.now() - o.subido > 24 * 60 * 60 * 1000).map((o) => o.clave);
  if (sobran.length) await almacen(env).borrar(sobran);
}

const esquemaSubidos = z.array(z.object({ nombre: z.string(), tam: z.int().min(0), id: z.uuid().optional() }), "Envía la lista de archivos subidos.");

/**
 * Crea una versión nueva. Los archivos que no se envían se conservan.
 * Formulario: "archivos" (uno o varios), "subidos" (JSON con los que ya se guardaron sueltos) y "quitar" (nombres).
 * Con ?simular=1 solo revisa e informa los cambios; ahí los "subidos" todavía no necesitan su id.
 */
productos.post("/:id/versiones", async (c) => {
  const p = await buscar(c.env, c.req.param("id"));
  const formulario = await leerFormulario(c.req.raw, LIMITES.formulario + MB, "Los archivos suman más de 15 MB. Súbelos de uno en uno.");
  const subidos = formulario.getAll("archivos").filter((f): f is File => typeof f !== "string");
  const quitar = new Set(formulario.getAll("quitar").filter((n) => typeof n === "string"));
  const simular = Boolean(c.req.query("simular"));
  const textoSubidos = formulario.get("subidos");
  const sueltos = validar(esquemaSubidos, typeof textoSubidos === "string" ? await leerJson({ json: async () => JSON.parse(textoSubidos) }) : []);
  if (!subidos.length && !sueltos.length && !quitar.size) throw new ErrorPanel(400, "datos", "Elige al menos un archivo.");

  const anterior = await versionActual(c.env, p);
  const guardados = await Promise.all(sueltos.map(async ({ nombre, tam, id }) => {
    const clave = carpetaArchivos(p.id) + id;
    // El tamaño que cuenta es el real, no el que dice el navegador.
    return { nombre, clave, tam: simular ? tam : id ? (await almacen(c.env).tam(clave)) ?? undefined : undefined };
  }));
  const nuevos = subidos.map((archivo) => ({ archivo, nombre: archivo.name, tam: archivo.size, clave: carpetaArchivos(p.id) + crypto.randomUUID() }));
  const recibidos: Archivo[] = [...nuevos.map(({ nombre, tam, clave }) => ({ nombre, tam, clave })), ...guardados.map((g) => ({ ...g, tam: Number(g.tam || 0) }))];
  const nombres = new Set(recibidos.map((a) => a.nombre));
  const errores = recibidos.map(errorDeArchivo).filter((e) => e !== null);
  errores.push(...guardados.filter((g) => g.tam === undefined).map((g) => `${g.nombre}: no terminó de subir. Vuelve a intentarlo.`));
  if (sueltos.some((s) => s.nombre === "index.html" || s.nombre === "campos.json")) errores.push("El index.html y el campos.json se envían en \"archivos\".");
  if (nombres.size < recibidos.length) errores.push("Hay archivos con el mismo nombre.");

  const conservados = (anterior?.archivos ?? []).filter((a) => !nombres.has(a.nombre) && !quitar.has(a.nombre));
  const lista = [...conservados, ...recibidos];
  if (lista.length > LIMITES.cantidad) errores.push(`Un producto admite hasta ${LIMITES.cantidad} archivos.`);
  if (lista.reduce((s, a) => s + a.tam, 0) > LIMITES.producto) errores.push(`Los archivos suman más de ${LIMITES.producto / MB} MB.`);
  if (!lista.some((a) => a.nombre === "index.html")) errores.push("Falta el archivo index.html.");

  const antes = anterior?.campos ?? [];
  let campos = antes;
  const enviado = (nombre: string) => subidos.find((f) => f.name === nombre);
  const leer = async (f: File) => {
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(await f.arrayBuffer());
    } catch {
      errores.push(`${f.name}: guárdalo con codificación UTF-8.`);
      return null;
    }
  };
  const guardado = async (lista: Archivo[] = []) => {
    const a = lista.find((x) => x.nombre === "campos.json");
    const objeto = a && (await almacen(c.env).leer(a.clave));
    return objeto ? new Response(objeto.cuerpo).text() : "{}";
  };
  const indice = enviado("index.html"), configuracion = enviado("campos.json");
  if ((indice || configuracion) && !errores.length) {
    let nombres = antes.map((x) => x.nombre);
    const html = indice && (await leer(indice));
    if (typeof html === "string") {
      const r = await analizar(html);
      errores.push(...r.errores.map((e) => `index.html: ${e}`));
      nombres = r.campos;
    }
    const nueva = configuracion ? await leer(configuracion) : null;
    if (!errores.length) {
      const previa = leerConfiguracion(await guardado(anterior?.archivos), antes.map((x) => x.nombre)).config;
      const { config, errores: malos } = leerConfiguracion(nueva ?? await guardado(conservados), nombres);
      // Un archivo que ya estaba puede nombrar campos que el index.html dejó de usar.
      if (configuracion) errores.push(...malos.map((e) => `campos.json: ${e}`));
      campos = unirCampos(nombres, antes, config, previa);
    }
  }
  if (!errores.length) errores.push(...erroresDeAudio(campos, lista));
  if (errores.length) throw new ErrorPanel(400, "archivos", "No se subió nada. Corrige esto y vuelve a intentar.", errores);

  const diferencias = {
    agregados: campos.filter((x) => !antes.some((a) => a.nombre === x.nombre)).map((x) => x.nombre),
    quitados: antes.filter((x) => !campos.some((a) => a.nombre === x.nombre)).map((x) => x.nombre),
  };
  if (simular) return c.json({ diferencias });

  const ahora = new Date().toISOString();
  try {
    await Promise.all(nuevos.map((n) => almacen(c.env).guardar(n.clave, n.archivo)));
    await c.env.DB.batch([
      c.env.DB.prepare(`INSERT INTO versiones (producto_id, numero, campos, archivos, creado_en)
        SELECT ?1, COALESCE(MAX(numero), 0) + 1, ?2, ?3, ?4 FROM versiones WHERE producto_id = ?1`)
        .bind(p.id, JSON.stringify(campos), JSON.stringify(lista), ahora),
      c.env.DB.prepare(`UPDATE productos SET actualizado_en = ?2,
        version_actual = (SELECT MAX(numero) FROM versiones WHERE producto_id = ?1) WHERE id = ?1`).bind(p.id, ahora),
    ]);
  } catch (e) {
    if (nuevos.length) await almacen(c.env).borrar(nuevos.map((n) => n.clave)).catch(() => {});
    throw e;
  }
  await borrarSobrantes(c.env, p.id).catch((e) => console.warn("No se borraron los sobrantes", e));
  return c.json({ ...(await detalle(c.env, p.id)), diferencias }, 201);
});

productos.put("/:id/campos", async (c) => {
  const campos = validar(z.array(esquemaCampo, "Envía la lista de campos."), await leerJson(c.req));
  const p = await buscar(c.env, c.req.param("id"));
  const actual = await versionActual(c.env, p);
  const nombres = (lista: Campo[]) => lista.map((x) => x.nombre).sort().join();
  if (!actual || nombres(campos) !== nombres(actual.campos)) {
    throw new ErrorPanel(409, "campos_distintos", "Los campos no coinciden con los del index.html. Recarga la página.");
  }
  const sinCancion = erroresDeAudio(campos, actual.archivos);
  if (sinCancion.length) throw new ErrorPanel(400, "datos", "Revisa la canción por defecto.", sinCancion);
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE versiones SET campos = ? WHERE producto_id = ? AND numero = ?").bind(JSON.stringify(campos), p.id, actual.numero),
    c.env.DB.prepare("UPDATE productos SET actualizado_en = ? WHERE id = ?").bind(new Date().toISOString(), p.id),
  ]);
  return c.json(await detalle(c.env, p.id));
});

productos.get("/:id/vista", async (c) => {
  const p = await buscar(c.env, c.req.param("id"));
  const v = await versionActual(c.env, p);
  if (!v) throw noEncontrado("La vista previa");
  return mostrarVersion(c.env, v, valoresDeEjemplo(v.campos));
});
