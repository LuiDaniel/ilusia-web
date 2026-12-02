"use server";

import { and, asc, eq, inArray, max, ne } from "drizzle-orm";
import { categorias, productoCategorias, productoPrecios, productos } from "../../db/esquema";
import { diferencias } from "../../lib/diferencias";
import { sumarDias } from "../../lib/fechas";
import { cambiosDeOrden, moverEnLista } from "../../lib/orden";
import { correrAccion, correrAccionDeFila, esChoqueUnico } from "../comun/accion";
import { baseDeDatos, consultaAuditoria, ejecutarLote } from "../comun/auditoria";
import { ETIQUETAS, etiquetaProducto, revalidarEtiquetas } from "../comun/cache";
import { ErrorNegocio } from "../comun/errores";
import { type EstadoFormulario, valoresDe } from "../comun/formularios";
import { obtenerProductoEditable } from "./consultasAdmin";
import { type EntradaProducto, interpretarProducto, NIVELES_CON_PRECIO } from "./esquemas";
import { instantaneaProducto } from "./formulario";

const RUTA = "/admin/productos";
const DIAS_COMO_NUEVO = 30;
const MENSAJE_SLUG_REPETIDO = "Ya existe un producto con ese enlace. Cambia el nombre o el enlace.";

type Bd = ReturnType<typeof baseDeDatos>;

async function idsDeCategorias(bd: Bd): Promise<Set<string>> {
  const filas = await bd.select({ id: categorias.id }).from(categorias);
  return new Set(filas.map((f) => f.id));
}

/** Las filas hijas (categorías y precios) de un producto, listas para insertar. */
function filasHijas(id: string, e: EntradaProducto) {
  return {
    categorias: e.categorias.map((categoriaId) => ({ productoId: id, categoriaId })),
    precios: e.precios.map((p) => ({
      productoId: id,
      nivel: p.nivel,
      precioCentimos: p.precioCentimos,
      precioAntesCentimos: p.precioAntesCentimos,
      activo: p.activo,
    })),
  };
}

export async function crearProducto(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("productos", valores, async (admin) => {
    const bd = baseDeDatos();
    const resultado = interpretarProducto(valores, await idsDeCategorias(bd));
    if (!resultado.ok) return { errores: resultado.errores };
    const e = resultado.datos;

    const ahora = new Date();
    const activo = e.estado === "activo";
    // Un producto que sale a la tienda es "Nuevo" durante 30 días, salvo que se indique otra fecha.
    const nuevoHastaMs =
      e.nuevoHastaMs ?? (activo ? sumarDias(ahora.getTime(), DIAS_COMO_NUEVO) : null);
    const [{ ultimo } = { ultimo: 0 }] = await bd
      .select({ ultimo: max(productos.orden) })
      .from(productos);
    const id = crypto.randomUUID();
    const hijas = filasHijas(id, e);

    try {
      await ejecutarLote(bd, [
        bd.insert(productos).values({
          id,
          slug: e.slug,
          plantilla: e.plantilla,
          vistaPrevia: e.vistaPrevia,
          nombre: e.nombre,
          descripcionCorta: e.descripcionCorta,
          descripcion: e.descripcion,
          tipo: e.tipo,
          estado: e.estado,
          destacado: e.destacado,
          insigniaManual: e.insigniaManual,
          nuevoHasta: nuevoHastaMs === null ? null : new Date(nuevoHastaMs),
          orden: (ultimo ?? 0) + 1,
          seoTitulo: e.seoTitulo,
          seoDescripcion: e.seoDescripcion,
          activadoEn: activo ? ahora : null,
          archivadoEn: e.estado === "archivado" ? ahora : null,
        }),
        ...(hijas.categorias.length > 0
          ? [bd.insert(productoCategorias).values(hijas.categorias)]
          : []),
        ...(hijas.precios.length > 0 ? [bd.insert(productoPrecios).values(hijas.precios)] : []),
        consultaAuditoria(bd, {
          actor: admin.correo,
          accion: "producto.crear",
          entidad: "producto",
          entidadId: id,
          cambios: { antes: {}, despues: instantaneaProducto({ ...e, nuevoHastaMs }) },
        }),
      ]);
    } catch (error) {
      if (esChoqueUnico(error, "productos.slug"))
        return { errores: { slug: MENSAJE_SLUG_REPETIDO } };
      throw error;
    }

    revalidarEtiquetas([ETIQUETAS.productos, etiquetaProducto(e.slug)]);
    return { redirigirA: `${RUTA}/${id}?ok=${encodeURIComponent("Producto creado.")}` };
  });
}

export async function actualizarProducto(
  _anterior: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const valores = valoresDe(datos);
  return correrAccion("productos", valores, async (admin) => {
    const id = typeof valores.id === "string" ? valores.id : "";
    const bd = baseDeDatos();
    const resultado = interpretarProducto(valores, await idsDeCategorias(bd));
    if (!resultado.ok) return { errores: resultado.errores };
    const e = resultado.datos;

    const actual = await obtenerProductoEditable(id);
    if (!actual) throw new ErrorNegocio("no_existe", "Ese producto ya no existe.");

    const ahora = new Date();
    const activo = e.estado === "activo";
    const primeraActivacion = activo && actual.activadoEnMs === null;
    const nuevoHastaMs =
      e.nuevoHastaMs ?? (primeraActivacion ? sumarDias(ahora.getTime(), DIAS_COMO_NUEVO) : null);

    const despues: EntradaProducto = { ...e, nuevoHastaMs };
    const cambios = diferencias(instantaneaProducto(actual), instantaneaProducto(despues));
    if (!cambios) return { mensaje: "No había cambios." };

    const hijas = filasHijas(id, e);
    try {
      await ejecutarLote(bd, [
        bd
          .update(productos)
          .set({
            slug: e.slug,
            plantilla: e.plantilla,
            vistaPrevia: e.vistaPrevia,
            nombre: e.nombre,
            descripcionCorta: e.descripcionCorta,
            descripcion: e.descripcion,
            tipo: e.tipo,
            estado: e.estado,
            destacado: e.destacado,
            insigniaManual: e.insigniaManual,
            nuevoHasta: nuevoHastaMs === null ? null : new Date(nuevoHastaMs),
            seoTitulo: e.seoTitulo,
            seoDescripcion: e.seoDescripcion,
            activadoEn: primeraActivacion
              ? ahora
              : actual.activadoEnMs === null
                ? null
                : new Date(actual.activadoEnMs),
            archivadoEn:
              e.estado === "archivado" ? new Date(actual.archivadoEnMs ?? ahora.getTime()) : null,
          })
          .where(eq(productos.id, id)),
        bd.delete(productoCategorias).where(eq(productoCategorias.productoId, id)),
        ...(hijas.categorias.length > 0
          ? [bd.insert(productoCategorias).values(hijas.categorias)]
          : []),
        // Solo Básico y Plus: el formulario no maneja otros niveles y no debe borrarlos.
        bd
          .delete(productoPrecios)
          .where(
            and(
              eq(productoPrecios.productoId, id),
              inArray(productoPrecios.nivel, [...NIVELES_CON_PRECIO]),
            ),
          ),
        ...(hijas.precios.length > 0 ? [bd.insert(productoPrecios).values(hijas.precios)] : []),
        consultaAuditoria(bd, {
          actor: admin.correo,
          accion: "producto.actualizar",
          entidad: "producto",
          entidadId: id,
          cambios,
        }),
      ]);
    } catch (error) {
      if (esChoqueUnico(error, "productos.slug"))
        return { errores: { slug: MENSAJE_SLUG_REPETIDO } };
      throw error;
    }

    // Si cambió el enlace, se invalidan los dos: el viejo deja de existir y el nuevo aparece.
    revalidarEtiquetas([
      ETIQUETAS.productos,
      etiquetaProducto(e.slug),
      ...(e.slug !== actual.slug ? [etiquetaProducto(actual.slug)] : []),
    ]);
    return { mensaje: "Guardado." };
  });
}

/** Sube o baja un producto en el orden del catálogo (entre los no archivados). */
export async function moverProducto(datos: FormData): Promise<void> {
  await correrAccionDeFila("productos", RUTA, async (admin) => {
    const id = String(datos.get("id") ?? "");
    const direccion = datos.get("direccion") === "subir" ? "subir" : "bajar";

    const bd = baseDeDatos();
    const filas = await bd
      .select({ id: productos.id })
      .from(productos)
      .where(ne(productos.estado, "archivado"))
      .orderBy(asc(productos.orden), asc(productos.nombre));
    const antes = filas.map((f) => f.id);
    const despues = moverEnLista(antes, id, direccion);
    const cambios = cambiosDeOrden(antes, despues);
    if (cambios.length === 0) return;

    await ejecutarLote(bd, [
      ...cambios.map((c) =>
        bd.update(productos).set({ orden: c.orden }).where(eq(productos.id, c.id)),
      ),
      consultaAuditoria(bd, {
        actor: admin.correo,
        accion: "producto.reordenar",
        entidad: "producto",
        entidadId: id,
        cambios: { antes: { orden: antes }, despues: { orden: despues } },
      }),
    ]);
    revalidarEtiquetas([ETIQUETAS.productos]);
  });
}

async function cambiarEstado(
  datos: FormData,
  nuevo: "archivado" | "borrador",
  accion: string,
  admin: { correo: string },
): Promise<{ redirigirA: string }> {
  const id = String(datos.get("id") ?? "");
  const bd = baseDeDatos();
  const [actual] = await bd.select().from(productos).where(eq(productos.id, id)).limit(1);
  if (!actual) throw new ErrorNegocio("no_existe", "Ese producto ya no existe.");

  await ejecutarLote(bd, [
    bd
      .update(productos)
      .set({ estado: nuevo, archivadoEn: nuevo === "archivado" ? new Date() : null })
      .where(eq(productos.id, id)),
    consultaAuditoria(bd, {
      actor: admin.correo,
      accion,
      entidad: "producto",
      entidadId: id,
      cambios: { antes: { estado: actual.estado }, despues: { estado: nuevo } },
    }),
  ]);
  revalidarEtiquetas([ETIQUETAS.productos, etiquetaProducto(actual.slug)]);

  // Archivar lleva a la lista; sacar del archivo lleva al producto, que vuelve como borrador.
  const aviso =
    nuevo === "archivado" ? "Producto archivado." : "Producto fuera del archivo (borrador).";
  const destino = nuevo === "archivado" ? RUTA : `${RUTA}/${id}`;
  return { redirigirA: `${destino}?ok=${encodeURIComponent(aviso)}` };
}

/** Archivar es un borrado lógico: el producto sale de la tienda pero no se pierde nada. */
export async function archivarProducto(datos: FormData): Promise<void> {
  await correrAccionDeFila("productos", RUTA, (admin) =>
    cambiarEstado(datos, "archivado", "producto.archivar", admin),
  );
}

/** Saca un producto del archivo: vuelve como borrador (hay que activarlo a propósito). */
export async function restaurarProducto(datos: FormData): Promise<void> {
  await correrAccionDeFila("productos", RUTA, (admin) =>
    cambiarEstado(datos, "borrador", "producto.restaurar", admin),
  );
}
