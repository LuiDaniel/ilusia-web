import "server-only";
import { eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { anuncios } from "../../db/esquema";
import { cachear, ETIQUETAS } from "../comun/cache";

export type AnuncioTienda = {
  id: string;
  ubicacion: "barra_superior" | "banner_inicio" | "hero" | "ficha_producto";
  titulo: string;
  texto: string | null;
  ctaTexto: string | null;
  ctaUrl: string | null;
  productoId: string | null;
  estilo: "normal" | "acento" | "oscuro";
  activo: boolean;
  iniciaEnMs: number | null;
  terminaEnMs: number | null;
  prioridad: number;
};

/** Anuncios encendidos. Cuál se muestra (por fechas y prioridad) lo decide `lib/anuncios.ts`. */
export function listarAnunciosEncendidos(): Promise<AnuncioTienda[]> {
  return cachear(["anuncios", "encendidos"], [ETIQUETAS.anuncios], async () => {
    const bd = obtenerBd();
    const filas = await bd.select().from(anuncios).where(eq(anuncios.activo, true));
    return filas.map((a) => ({
      id: a.id,
      ubicacion: a.ubicacion,
      titulo: a.titulo,
      texto: a.texto,
      ctaTexto: a.ctaTexto,
      ctaUrl: a.ctaUrl,
      productoId: a.productoId,
      estilo: a.estilo,
      activo: a.activo,
      iniciaEnMs: a.iniciaEn ? a.iniciaEn.getTime() : null,
      terminaEnMs: a.terminaEn ? a.terminaEn.getTime() : null,
      prioridad: a.prioridad,
    }));
  });
}
