"use server";

import { asc, eq, max } from "drizzle-orm";
import { categorias } from "../../db/esquema";
import { diferencias } from "../../lib/diferencias";
import { cambiosDeOrden, type Direccion, moverEnLista } from "../../lib/orden";
import { correrAccion, correrAccionDeFila, esChoqueUnico, validar } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, revalidarEtiquetas } from "../comun/cache";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { esquemaCategoria } from "./esquemas";

const RUTA = "/admin/categorias";
// Los chips de filtro y las categorías de cada tarjeta salen de estas dos etiquetas.
const ETIQUETAS_AFECTADAS = [ETIQUETAS.categorias, ETIQUETAS.productos];

const MENSAJE_SLUG_REPETIDO =
  "Ya existe una categoría con ese enlace. Cambia el nombre o el enlace.";

export async function crearCategoria(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("categorias", valores, async (admin) => {
    const resultado = validar(esquemaCategoria, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const entrada = resultado.datos;

    const bd = baseDeDatos();
    const [{ ultimo } = { ultimo: 0 }] = await bd
      .select({ ultimo: max(categorias.orden) })
      .from(categorias);
    const id = crypto.randomUUID();

    try {
      await ejecutarLote(bd, [
        bd.insert(categorias).values({ id, ...entrada, orden: (ultimo ?? 0) + 1 }),
        consultaAuditoria(bd, {
          actor: admin.correo,
          accion: "categoria.crear",
          entidad: "categoria",
          entidadId: id,
          cambios: { antes: {}, despues: entrada },
        }),
      ]);
    } catch (error) {
      if (esChoqueUnico(error, "categorias.slug"))
        return { errores: { slug: MENSAJE_SLUG_REPETIDO } };
      throw error;
    }

    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { redirigirA: `${RUTA}?ok=${encodeURIComponent("Categoría creada.")}` };
  });
}

export async function actualizarCategoria(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("categorias", valores, async (admin) => {
    const id = typeof valores.id === "string" ? valores.id : "";
    const resultado = validar(esquemaCategoria, valores);
    if (!resultado.ok) return { errores: resultado.errores };
    const entrada = resultado.datos;

    const bd = baseDeDatos();
    const [actual] = await bd.select().from(categorias).where(eq(categorias.id, id)).limit(1);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa categoría ya no existe.");

    const cambios = diferencias(
      { nombre: actual.nombre, slug: actual.slug, activa: actual.activa },
      entrada,
    );
    if (!cambios) return { mensaje: "No había cambios." };

    try {
      await ejecutarLote(bd, [
        bd.update(categorias).set(entrada).where(eq(categorias.id, id)),
        consultaAuditoria(bd, {
          actor: admin.correo,
          accion: "categoria.actualizar",
          entidad: "categoria",
          entidadId: id,
          cambios,
        }),
      ]);
    } catch (error) {
      if (esChoqueUnico(error, "categorias.slug"))
        return { errores: { slug: MENSAJE_SLUG_REPETIDO } };
      throw error;
    }

    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { mensaje: "Guardado." };
  });
}

/** Sube o baja una categoría en el orden de los chips. */
export async function moverCategoria(datos: FormData): Promise<void> {
  await correrAccionDeFila("categorias", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const direccion = datos.get("direccion") === "subir" ? "subir" : ("bajar" satisfies Direccion);

    const bd = baseDeDatos();
    const filas = await bd
      .select({ id: categorias.id })
      .from(categorias)
      .orderBy(asc(categorias.orden), asc(categorias.nombre));
    const antes = filas.map((f) => f.id);
    const despues = moverEnLista(antes, id, direccion);
    const cambios = cambiosDeOrden(antes, despues);
    if (cambios.length === 0) return;

    await ejecutarLote(bd, [
      ...cambios.map((c) =>
        bd.update(categorias).set({ orden: c.orden }).where(eq(categorias.id, c.id)),
      ),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "categoria.reordenar",
        entidad: "categoria",
        entidadId: id,
        cambios: { antes: { orden: antes }, despues: { orden: despues } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}

/** Enciende o apaga una categoría (no se borra: docs/panel-admin.md §9.4). */
export async function alternarCategoria(datos: FormData): Promise<void> {
  await correrAccionDeFila("categorias", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const bd = baseDeDatos();
    const [actual] = await bd.select().from(categorias).where(eq(categorias.id, id)).limit(1);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa categoría ya no existe.");

    await ejecutarLote(bd, [
      bd.update(categorias).set({ activa: !actual.activa }).where(eq(categorias.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: actual.activa ? "categoria.apagar" : "categoria.encender",
        entidad: "categoria",
        entidadId: id,
        cambios: { antes: { activa: actual.activa }, despues: { activa: !actual.activa } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}
