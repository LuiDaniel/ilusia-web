"use server";

import { eq } from "drizzle-orm";
import { campanaProductos, campanas } from "../../db/esquema";
import { diferencias } from "../../lib/diferencias";
import { correrAccion, correrAccionDeFila, esChoqueUnico } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, revalidarEtiquetas } from "../comun/cache";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { listarProductosParaElegir } from "../productos/consultasAdmin";
import { obtenerCampanaAdmin } from "./consultasAdmin";
import { duplicarParaElAnioSiguiente } from "./duplicar";
import { type EntradaCampana, interpretarCampana } from "./esquemas";

const RUTA = "/admin/campanas";
const ETIQUETAS_AFECTADAS = [ETIQUETAS.campanas];
const MENSAJE_SLUG_REPETIDO = "Ya existe una campaña con ese enlace. Cambia el nombre o el enlace.";

type Bd = ReturnType<typeof baseDeDatos>;

const aFila = (e: EntradaCampana) => ({
  slug: e.slug,
  nombre: e.nombre,
  fechaEvento: new Date(e.fechaEventoMs),
  mostrarDesde: new Date(e.mostrarDesdeMs),
  textoBanner: e.textoBanner,
  ctaTexto: e.ctaTexto,
  ctaUrl: e.ctaUrl,
  activa: e.activa,
});

const filasProductos = (campanaId: string, productos: string[]) =>
  productos.map((productoId, orden) => ({ campanaId, productoId, orden }));

async function idsDeProductos(): Promise<Set<string>> {
  return new Set((await listarProductosParaElegir()).map((p) => p.id));
}

/** Inserta una campaña con sus productos y su auditoría, en un solo lote. */
async function insertarCampana(
  bd: Bd,
  admin: { correo: string },
  id: string,
  e: EntradaCampana,
  accion: string,
) {
  const hijas = filasProductos(id, e.productos);
  await ejecutarLote(bd, [
    bd.insert(campanas).values({ id, ...aFila(e) }),
    ...(hijas.length > 0 ? [bd.insert(campanaProductos).values(hijas)] : []),
    consultaAuditoria(bd, {
      actor: admin.correo,
      accion,
      entidad: "campana",
      entidadId: id,
      cambios: { antes: {}, despues: { ...e } },
    }),
  ]);
}

export async function crearCampana(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("campanas", valores, async (admin) => {
    const resultado = interpretarCampana(valores, await idsDeProductos());
    if (!resultado.ok) return { errores: resultado.errores };

    const id = crypto.randomUUID();
    try {
      await insertarCampana(baseDeDatos(), admin, id, resultado.datos, "campana.crear");
    } catch (error) {
      if (esChoqueUnico(error, "campanas.slug"))
        return { errores: { slug: MENSAJE_SLUG_REPETIDO } };
      throw error;
    }
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { redirigirA: `${RUTA}/${id}?ok=${encodeURIComponent("Campaña creada.")}` };
  });
}

export async function actualizarCampana(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("campanas", valores, async (admin) => {
    const id = typeof valores.id === "string" ? valores.id : "";
    const resultado = interpretarCampana(valores, await idsDeProductos());
    if (!resultado.ok) return { errores: resultado.errores };

    const actual = await obtenerCampanaAdmin(id);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa campaña ya no existe.");
    const { id: _id, ...sinId } = actual;
    const cambios = diferencias({ ...sinId }, { ...resultado.datos });
    if (!cambios) return { mensaje: "No había cambios." };

    const bd = baseDeDatos();
    const hijas = filasProductos(id, resultado.datos.productos);
    try {
      await ejecutarLote(bd, [
        bd.update(campanas).set(aFila(resultado.datos)).where(eq(campanas.id, id)),
        bd.delete(campanaProductos).where(eq(campanaProductos.campanaId, id)),
        ...(hijas.length > 0 ? [bd.insert(campanaProductos).values(hijas)] : []),
        consultaAuditoria(bd, {
          actor: admin.correo,
          accion: "campana.actualizar",
          entidad: "campana",
          entidadId: id,
          cambios,
        }),
      ]);
    } catch (error) {
      if (esChoqueUnico(error, "campanas.slug"))
        return { errores: { slug: MENSAJE_SLUG_REPETIDO } };
      throw error;
    }
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { mensaje: "Guardado." };
  });
}

/** Enciende o apaga una campaña (las apagadas nunca se muestran). */
export async function alternarCampana(datos: FormData): Promise<void> {
  await correrAccionDeFila("campanas", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const actual = await obtenerCampanaAdmin(id);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa campaña ya no existe.");

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd.update(campanas).set({ activa: !actual.activa }).where(eq(campanas.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: actual.activa ? "campana.apagar" : "campana.encender",
        entidad: "campana",
        entidadId: id,
        cambios: { antes: { activa: actual.activa }, despues: { activa: !actual.activa } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}

/** «Duplicar campaña del año pasado»: copia con las fechas un año después, apagada para revisarla. */
export async function duplicarCampana(datos: FormData): Promise<void> {
  await correrAccionDeFila("campanas", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const actual = await obtenerCampanaAdmin(id);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa campaña ya no existe.");

    const { id: _id, ...entrada } = actual;
    const copia = duplicarParaElAnioSiguiente(entrada);
    const nuevoId = crypto.randomUUID();
    try {
      await insertarCampana(baseDeDatos(), admin, nuevoId, copia, "campana.duplicar");
    } catch (error) {
      if (esChoqueUnico(error, "campanas.slug")) {
        throw new ErrorNegocio("slug_repetido", "Ya existe la campaña del año siguiente.");
      }
      throw error;
    }
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}
