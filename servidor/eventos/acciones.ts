import "server-only";
import { and, eq } from "drizzle-orm";
import { obtenerBd } from "../../db/cliente";
import { eventos, productos } from "../../db/esquema";
import type { EventoPublico } from "./esquemas";

/**
 * Guarda un evento de analítica. Sin datos personales: solo el tipo, el producto (si es un
 * producto activo conocido) y el identificador aleatorio de la visita.
 */
export async function registrarEventoPublico(evento: EventoPublico): Promise<void> {
  const bd = obtenerBd();

  let productoId: string | null = null;
  if (evento.producto) {
    const [fila] = await bd
      .select({ id: productos.id })
      .from(productos)
      .where(and(eq(productos.slug, evento.producto), eq(productos.estado, "activo")))
      .limit(1);
    productoId = fila?.id ?? null;
    // Un slug que no existe se ignora en silencio: no vale la pena avisar a quien lo mandó.
    if (!productoId) return;
  }

  await bd.insert(eventos).values({ tipo: evento.tipo, productoId, sesion: evento.sesion });
}
