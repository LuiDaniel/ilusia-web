import "server-only";
import { desc, eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { anuncios } from "../../db/esquema";
import type { EntradaAnuncio } from "./esquemas";

export type AnuncioAdmin = EntradaAnuncio & { id: string };

const aAdmin = (a: typeof anuncios.$inferSelect): AnuncioAdmin => ({
  id: a.id,
  ubicacion: a.ubicacion,
  titulo: a.titulo,
  texto: a.texto,
  ctaTexto: a.ctaTexto,
  ctaUrl: a.ctaUrl,
  productoId: a.productoId,
  estilo: a.estilo,
  iniciaEnMs: a.iniciaEn ? a.iniciaEn.getTime() : null,
  terminaEnMs: a.terminaEn ? a.terminaEn.getTime() : null,
  prioridad: a.prioridad,
  activo: a.activo,
});

/** Todos los anuncios (también los apagados), los más recientes primero. */
export async function listarAnunciosAdmin(): Promise<AnuncioAdmin[]> {
  const bd = obtenerBd();
  const filas = await bd.select().from(anuncios).orderBy(desc(anuncios.creadoEn));
  return filas.map(aAdmin);
}

export async function obtenerAnuncioAdmin(id: string): Promise<AnuncioAdmin | null> {
  const bd = obtenerBd();
  const [fila] = await bd.select().from(anuncios).where(eq(anuncios.id, id)).limit(1);
  return fila ? aAdmin(fila) : null;
}
