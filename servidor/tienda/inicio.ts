import "server-only";
import { elegirAnuncio } from "../../lib/anuncios";
import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { obtenerAjustes } from "../ajustes/consultas";
import type { AjustesTienda } from "../ajustes/interpretar";
import { type AnuncioTienda, listarAnunciosEncendidos } from "../anuncios/consultas";
import { listarCampanasActivas } from "../campanas/consultas";
import { obtenerContenido } from "../contenido/consultas";
import { listarNivelesActivos, type NivelTienda } from "../niveles/consultas";
import { listarPreguntasActivas, type PreguntaTienda } from "../preguntas/consultas";
import {
  type CategoriaTienda,
  listarCategoriasActivas,
  listarProductosActivos,
} from "../productos/consultas";
import { type BannerTemporada, prepararVitrina, type TarjetaProducto } from "./vitrina";

export type PlanTienda = NivelTienda & {
  /** "desde" en céntimos: el precio más bajo entre los productos activos (VIP: ajuste del panel). */
  desdeCentimos: number | null;
};

export type DatosInicio = {
  contenido: ContenidoTienda;
  ajustes: AjustesTienda;
  categorias: CategoriaTienda[];
  tarjetas: TarjetaProducto[];
  /** Los productos destacados, que rotan en el teléfono del hero. */
  destacados: TarjetaProducto[];
  banner: BannerTemporada | null;
  planes: PlanTienda[];
  preguntas: PreguntaTienda[];
  /** Anuncio de la ubicación `banner_inicio` (la barra superior la lee el layout). */
  anuncioBanner: AnuncioTienda | null;
  /** Anuncio de la ubicación `hero`: un mensaje destacado bajo el título del inicio. */
  anuncioHero: AnuncioTienda | null;
};

/** Todo lo que necesita la página de inicio, leído de D1 (con caché por etiquetas). */
export async function obtenerDatosInicio(ahoraMs: number): Promise<DatosInicio> {
  const [contenido, ajustes, categorias, productos, campanas, niveles, preguntas, anuncios] =
    await Promise.all([
      obtenerContenido(),
      obtenerAjustes(),
      listarCategoriasActivas(),
      listarProductosActivos(),
      listarCampanasActivas(),
      listarNivelesActivos(),
      listarPreguntasActivas(),
      listarAnunciosEncendidos(),
    ]);

  const { tarjetas, banner } = prepararVitrina({
    productos,
    campanas,
    minimoMasPedido: ajustes.masPedidoMinimoVentas,
    ahoraMs,
  });

  const planes: PlanTienda[] = niveles.map((nivel) => {
    if (nivel.clave === "vip") return { ...nivel, desdeCentimos: ajustes.vipDesdeCentimos };
    const montos = productos
      .map((p) => p.precios[nivel.clave]?.centimos)
      .filter((m): m is number => m !== undefined);
    return { ...nivel, desdeCentimos: montos.length > 0 ? Math.min(...montos) : null };
  });

  // Solo se muestran los chips de categorías que tienen al menos un producto.
  const conProductos = categorias.filter((c) =>
    tarjetas.some((t) => t.categorias.includes(c.slug)),
  );

  return {
    contenido,
    ajustes,
    categorias: conProductos,
    tarjetas,
    destacados: tarjetas.filter((t) => t.destacado),
    banner,
    planes,
    preguntas,
    anuncioBanner: elegirAnuncio(anuncios, "banner_inicio", ahoraMs),
    anuncioHero: elegirAnuncio(anuncios, "hero", ahoraMs),
  };
}
