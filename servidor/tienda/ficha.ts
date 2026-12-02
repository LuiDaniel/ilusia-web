import "server-only";
import { elegirAnuncio } from "../../lib/anuncios";
import { obtenerAjustes } from "../ajustes/consultas";
import type { AjustesTienda } from "../ajustes/interpretar";
import { type AnuncioTienda, listarAnunciosEncendidos } from "../anuncios/consultas";
import { listarCampanasActivas } from "../campanas/consultas";
import { listarNivelesActivos, type NivelTienda } from "../niveles/consultas";
import { listarProductosActivos } from "../productos/consultas";
import { prepararVitrina, type TarjetaProducto } from "./vitrina";

export type DatosFicha = {
  producto: TarjetaProducto;
  relacionados: TarjetaProducto[];
  /** Solo los niveles que este producto ofrece, con su precio. */
  niveles: (NivelTienda & { precioCentimos: number; precioAntesCentimos: number | null })[];
  ajustes: AjustesTienda;
  anuncio: AnuncioTienda | null;
};

const MAXIMO_RELACIONADOS = 3;

/** Datos de la ficha `/p/[slug]`. Devuelve null si el producto no existe o no está activo. */
export async function obtenerDatosFicha(slug: string, ahoraMs: number): Promise<DatosFicha | null> {
  const [productos, campanas, niveles, ajustes, anuncios] = await Promise.all([
    listarProductosActivos(),
    listarCampanasActivas(),
    listarNivelesActivos(),
    obtenerAjustes(),
    listarAnunciosEncendidos(),
  ]);

  const { tarjetas } = prepararVitrina({
    productos,
    campanas,
    minimoMasPedido: ajustes.masPedidoMinimoVentas,
    ahoraMs,
  });
  const producto = tarjetas.find((t) => t.slug === slug);
  if (!producto) return null;

  // "También te puede gustar": de la misma categoría, en el orden del catálogo.
  const relacionados = tarjetas
    .filter(
      (t) => t.id !== producto.id && t.categorias.some((c) => producto.categorias.includes(c)),
    )
    .slice(0, MAXIMO_RELACIONADOS);

  const nivelesDelProducto = niveles.flatMap((nivel) => {
    const precio = producto.precios[nivel.clave];
    return precio
      ? [{ ...nivel, precioCentimos: precio.centimos, precioAntesCentimos: precio.antesCentimos }]
      : [];
  });

  return {
    producto,
    relacionados,
    niveles: nivelesDelProducto,
    ajustes,
    // Un anuncio de ficha puede ser de un producto concreto o de todos (sin producto).
    anuncio: elegirAnuncio(
      anuncios.filter((a) => a.productoId === null || a.productoId === producto.id),
      "ficha_producto",
      ahoraMs,
    ),
  };
}
