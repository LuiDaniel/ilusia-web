"use server";

import { eq } from "drizzle-orm";
import { anuncios } from "../../db/esquema";
import { diferencias } from "../../lib/diferencias";
import { correrAccion, correrAccionDeFila } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, revalidarEtiquetas } from "../comun/cache";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { listarProductosParaElegir } from "../productos/consultasAdmin";
import { obtenerAnuncioAdmin } from "./consultasAdmin";
import { type EntradaAnuncio, interpretarAnuncio } from "./esquemas";

const RUTA = "/admin/anuncios";
const ETIQUETAS_AFECTADAS = [ETIQUETAS.anuncios];

const aFila = (e: EntradaAnuncio) => ({
  ubicacion: e.ubicacion,
  titulo: e.titulo,
  texto: e.texto,
  ctaTexto: e.ctaTexto,
  ctaUrl: e.ctaUrl,
  productoId: e.productoId,
  estilo: e.estilo,
  iniciaEn: e.iniciaEnMs === null ? null : new Date(e.iniciaEnMs),
  terminaEn: e.terminaEnMs === null ? null : new Date(e.terminaEnMs),
  prioridad: e.prioridad,
  activo: e.activo,
});

export async function crearAnuncio(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("anuncios", valores, async (admin) => {
    const productos = new Set((await listarProductosParaElegir()).map((p) => p.id));
    const resultado = interpretarAnuncio(valores, productos);
    if (!resultado.ok) return { errores: resultado.errores };

    const bd = baseDeDatos();
    const id = crypto.randomUUID();
    await ejecutarLote(bd, [
      bd.insert(anuncios).values({ id, ...aFila(resultado.datos) }),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "anuncio.crear",
        entidad: "anuncio",
        entidadId: id,
        cambios: { antes: {}, despues: { ...resultado.datos } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { redirigirA: `${RUTA}?ok=${encodeURIComponent("Anuncio creado.")}` };
  });
}

export async function actualizarAnuncio(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("anuncios", valores, async (admin) => {
    const id = typeof valores.id === "string" ? valores.id : "";
    const productos = new Set((await listarProductosParaElegir()).map((p) => p.id));
    const resultado = interpretarAnuncio(valores, productos);
    if (!resultado.ok) return { errores: resultado.errores };

    const actual = await obtenerAnuncioAdmin(id);
    if (!actual) throw new ErrorNegocio("no_existe", "Ese anuncio ya no existe.");
    const { id: _id, ...sinId } = actual;
    const cambios = diferencias({ ...sinId }, { ...resultado.datos });
    if (!cambios) return { mensaje: "No había cambios." };

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd.update(anuncios).set(aFila(resultado.datos)).where(eq(anuncios.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "anuncio.actualizar",
        entidad: "anuncio",
        entidadId: id,
        cambios,
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { mensaje: "Guardado." };
  });
}

/** Enciende o apaga un anuncio (interruptor manual; las fechas siguen mandando además). */
export async function alternarAnuncio(datos: FormData): Promise<void> {
  await correrAccionDeFila("anuncios", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const actual = await obtenerAnuncioAdmin(id);
    if (!actual) throw new ErrorNegocio("no_existe", "Ese anuncio ya no existe.");

    const bd = baseDeDatos();
    await ejecutarLote(bd, [
      bd.update(anuncios).set({ activo: !actual.activo }).where(eq(anuncios.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: actual.activo ? "anuncio.apagar" : "anuncio.encender",
        entidad: "anuncio",
        entidadId: id,
        cambios: { antes: { activo: actual.activo }, despues: { activo: !actual.activo } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}
