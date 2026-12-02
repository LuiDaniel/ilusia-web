"use server";

import { asc, eq, max } from "drizzle-orm";
import { preguntas } from "../../db/esquema";
import { diferencias } from "../../lib/diferencias";
import { cambiosDeOrden, moverEnLista } from "../../lib/orden";
import { correrAccion, correrAccionDeFila, validar } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, revalidarEtiquetas } from "../comun/cache";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { esquemaPregunta } from "./esquemas";

const RUTA = "/admin/preguntas";
const ETIQUETAS_AFECTADAS = [ETIQUETAS.preguntas];

export async function crearPregunta(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("preguntas", valores, async (admin) => {
    const resultado = validar(esquemaPregunta, valores);
    if (!resultado.ok) return { errores: resultado.errores };

    const bd = baseDeDatos();
    const [{ ultimo } = { ultimo: 0 }] = await bd
      .select({ ultimo: max(preguntas.orden) })
      .from(preguntas);
    const id = crypto.randomUUID();

    await ejecutarLote(bd, [
      bd.insert(preguntas).values({ id, ...resultado.datos, orden: (ultimo ?? 0) + 1 }),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pregunta.crear",
        entidad: "pregunta",
        entidadId: id,
        cambios: { antes: {}, despues: resultado.datos },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { redirigirA: `${RUTA}?ok=${encodeURIComponent("Pregunta creada.")}` };
  });
}

export async function actualizarPregunta(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("preguntas", valores, async (admin) => {
    const id = typeof valores.id === "string" ? valores.id : "";
    const resultado = validar(esquemaPregunta, valores);
    if (!resultado.ok) return { errores: resultado.errores };

    const bd = baseDeDatos();
    const [actual] = await bd.select().from(preguntas).where(eq(preguntas.id, id)).limit(1);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa pregunta ya no existe.");

    const cambios = diferencias(
      { pregunta: actual.pregunta, respuesta: actual.respuesta, activa: actual.activa },
      resultado.datos,
    );
    if (!cambios) return { mensaje: "No había cambios." };

    await ejecutarLote(bd, [
      bd.update(preguntas).set(resultado.datos).where(eq(preguntas.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pregunta.actualizar",
        entidad: "pregunta",
        entidadId: id,
        cambios,
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
    return { mensaje: "Guardado." };
  });
}

export async function moverPregunta(datos: FormData): Promise<void> {
  await correrAccionDeFila("preguntas", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const direccion = datos.get("direccion") === "subir" ? "subir" : "bajar";

    const bd = baseDeDatos();
    const filas = await bd
      .select({ id: preguntas.id })
      .from(preguntas)
      .orderBy(asc(preguntas.orden), asc(preguntas.pregunta));
    const antes = filas.map((f) => f.id);
    const despues = moverEnLista(antes, id, direccion);
    const cambios = cambiosDeOrden(antes, despues);
    if (cambios.length === 0) return;

    await ejecutarLote(bd, [
      ...cambios.map((c) =>
        bd.update(preguntas).set({ orden: c.orden }).where(eq(preguntas.id, c.id)),
      ),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "pregunta.reordenar",
        entidad: "pregunta",
        entidadId: id,
        cambios: { antes: { orden: antes }, despues: { orden: despues } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}

export async function alternarPregunta(datos: FormData): Promise<void> {
  await correrAccionDeFila("preguntas", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const bd = baseDeDatos();
    const [actual] = await bd.select().from(preguntas).where(eq(preguntas.id, id)).limit(1);
    if (!actual) throw new ErrorNegocio("no_existe", "Esa pregunta ya no existe.");

    await ejecutarLote(bd, [
      bd.update(preguntas).set({ activa: !actual.activa }).where(eq(preguntas.id, id)),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: actual.activa ? "pregunta.apagar" : "pregunta.encender",
        entidad: "pregunta",
        entidadId: id,
        cambios: { antes: { activa: actual.activa }, despues: { activa: !actual.activa } },
      }),
    ]);
    revalidarEtiquetas(ETIQUETAS_AFECTADAS);
  });
}
