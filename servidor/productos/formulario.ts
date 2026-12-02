import { centimosASolesCampo } from "../../lib/dinero";
import { msAFechaLima } from "../../lib/fechas";
import { type EntradaProducto, NIVELES_CON_PRECIO } from "./esquemas";

/** Un producto tal como se guarda: lo del formulario más lo que decide el servidor. */
export type ProductoEditable = EntradaProducto & {
  id: string;
  activadoEnMs: number | null;
  archivadoEnMs: number | null;
};

/** Los valores iniciales del formulario de edición (todo como texto). */
export function aValoresFormulario(p: EntradaProducto): Record<string, string | string[]> {
  const valores: Record<string, string | string[]> = {
    nombre: p.nombre,
    slug: p.slug,
    descripcion_corta: p.descripcionCorta,
    descripcion: p.descripcion,
    categorias: p.categorias,
    plantilla: p.plantilla,
    vista_previa: p.vistaPrevia,
    tipo: p.tipo,
    estado: p.estado,
    insignia_manual: p.insigniaManual ?? "",
    nuevo_hasta: p.nuevoHastaMs === null ? "" : msAFechaLima(p.nuevoHastaMs),
    seo_titulo: p.seoTitulo ?? "",
    seo_descripcion: p.seoDescripcion ?? "",
  };
  if (p.destacado) valores.destacado = "on";

  for (const nivel of NIVELES_CON_PRECIO) {
    const precio = p.precios.find((x) => x.nivel === nivel);
    valores[`precio_${nivel}`] = precio ? centimosASolesCampo(precio.precioCentimos) : "";
    valores[`antes_${nivel}`] =
      precio?.precioAntesCentimos != null ? centimosASolesCampo(precio.precioAntesCentimos) : "";
    if (precio?.activo) valores[`activo_${nivel}`] = "on";
  }
  return valores;
}

/**
 * Foto plana del producto para la auditoría: solo lo que el administrador puede cambiar.
 * Las categorías van ordenadas y los precios por nivel para que el orden no cuente como cambio.
 */
export function instantaneaProducto(p: EntradaProducto): Record<string, unknown> {
  const precios: Record<string, unknown> = {};
  for (const precio of [...p.precios].sort((a, b) => a.nivel.localeCompare(b.nivel))) {
    precios[precio.nivel] = {
      precioCentimos: precio.precioCentimos,
      precioAntesCentimos: precio.precioAntesCentimos,
      activo: precio.activo,
    };
  }
  return {
    nombre: p.nombre,
    slug: p.slug,
    descripcionCorta: p.descripcionCorta,
    descripcion: p.descripcion,
    categorias: [...p.categorias].sort(),
    plantilla: p.plantilla,
    vistaPrevia: p.vistaPrevia,
    tipo: p.tipo,
    estado: p.estado,
    destacado: p.destacado,
    insigniaManual: p.insigniaManual,
    nuevoHastaMs: p.nuevoHastaMs,
    seoTitulo: p.seoTitulo,
    seoDescripcion: p.seoDescripcion,
    precios,
  };
}
