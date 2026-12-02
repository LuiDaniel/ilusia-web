import { calcularInsignia, type Insignia, idsMasPedidos } from "../../lib/insignias";
import {
  campanaVisible,
  diasHasta,
  elegirCampana,
  nombreCorto,
  textoCuentaRegresiva,
} from "../../lib/temporada";
import type { CampanaTienda } from "../campanas/consultas";
import { type ProductoTienda, paraInsignia } from "../productos/mapeo";

export type TarjetaProducto = ProductoTienda & { insignia: Insignia | null };

export type BannerTemporada = {
  titulo: string;
  subtitulo: string;
  ctaTexto: string;
  ctaUrl: string;
};

export type Vitrina = {
  tarjetas: TarjetaProducto[];
  /** Null cuando no hay ninguna campaña visible hoy (la sección se oculta). */
  banner: BannerTemporada | null;
};

/**
 * Junta productos y campañas en lo que se muestra hoy: cada producto con su insignia y el
 * banner de la próxima fecha especial. Es lógica pura: no toca la base de datos.
 */
export function prepararVitrina(datos: {
  productos: readonly ProductoTienda[];
  campanas: readonly CampanaTienda[];
  minimoMasPedido: number;
  ahoraMs: number;
}): Vitrina {
  const { productos, campanas, minimoMasPedido, ahoraMs } = datos;

  // Campañas visibles de la más cercana a la más lejana: el producto toma la insignia de la primera.
  const visibles = campanas
    .filter((c) => campanaVisible(c, ahoraMs))
    .sort((a, b) => a.fechaEventoMs - b.fechaEventoMs);

  const temporadaPorProducto = new Map<string, string>();
  for (const campana of visibles) {
    for (const productoId of campana.productoIds) {
      if (!temporadaPorProducto.has(productoId)) {
        temporadaPorProducto.set(productoId, nombreCorto(campana.nombre));
      }
    }
  }

  const masPedidos = idsMasPedidos(productos.map(paraInsignia), minimoMasPedido);

  const tarjetas = productos.map((producto) => ({
    ...producto,
    insignia: calcularInsignia(paraInsignia(producto), {
      ahoraMs,
      temporada: temporadaPorProducto.get(producto.id) ?? null,
      masPedidos,
    }),
  }));

  const elegida = elegirCampana(campanas, ahoraMs);
  const banner = elegida
    ? {
        titulo: textoCuentaRegresiva(elegida.nombre, diasHasta(elegida.fechaEventoMs, ahoraMs)),
        subtitulo: elegida.textoBanner,
        ctaTexto: elegida.ctaTexto,
        ctaUrl: elegida.ctaUrl,
      }
    : null;

  return { tarjetas, banner };
}
