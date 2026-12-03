import "server-only";
import { eq } from "drizzle-orm";
import { regalos } from "../../db/esquema";
import { esCodigoRegaloValido } from "../../lib/codigos";
import { type Musica, musicaGuardada } from "../../lib/musica";
import type { DatosPlantilla } from "../../lib/plantillas";
import { datosGuardados } from "../../lib/plantillas";
import type { ClavePlantilla } from "../../plantillas";
import { configDe, esPlantilla } from "../../plantillas";
import { baseDeDatos } from "../comun/auditoria";
import { tieneAcceso } from "./acceso";

/** Lo que ve quien recibe el regalo. Los casos especiales de docs/flujo-de-compra.md §3.5. */
export type RegaloPublico =
  | { estado: "no_existe" }
  | { estado: "preparando" }
  | { estado: "no_disponible" }
  /** Tiene pregunta secreta y este navegador todavía no respondió bien: no se muestra nada más. */
  | { estado: "pregunta"; pregunta: string }
  | {
      estado: "listo";
      regaloId: string;
      plantilla: ClavePlantilla;
      datos: DatosPlantilla;
      musica: Musica | null;
    };

/**
 * El regalo de un código, sin datos del pedido ni del comprador. Un regalo despublicado se
 * muestra como «no disponible» (igual que uno vencido): no se explica el motivo.
 */
export async function obtenerRegaloPublico(codigo: string, ahora: number): Promise<RegaloPublico> {
  if (!esCodigoRegaloValido(codigo)) return { estado: "no_existe" };

  const [fila] = await baseDeDatos()
    .select({
      id: regalos.id,
      estado: regalos.estado,
      pregunta: regalos.pregunta,
      respuestaHash: regalos.respuestaHash,
      musica: regalos.musica,
      plantilla: regalos.plantilla,
      datos: regalos.datos,
      venceEn: regalos.venceEn,
    })
    .from(regalos)
    .where(eq(regalos.codigo, codigo))
    .limit(1);
  if (!fila) return { estado: "no_existe" };

  if (fila.estado === "borrador") return { estado: "preparando" };
  if (fila.estado !== "publicado") return { estado: "no_disponible" };
  if (fila.venceEn && fila.venceEn.getTime() <= ahora) return { estado: "no_disponible" };

  const config = configDe(fila.plantilla);
  // Plantilla que ya no existe o aún no está lista: mejor «preparando» que una página rota.
  if (!config || !esPlantilla(fila.plantilla)) return { estado: "preparando" };

  if (fila.pregunta && fila.respuestaHash && !(await tieneAcceso(codigo, fila.respuestaHash))) {
    return { estado: "pregunta", pregunta: fila.pregunta };
  }
  return {
    estado: "listo",
    regaloId: fila.id,
    plantilla: fila.plantilla,
    datos: datosGuardados(config, fila.datos),
    musica: musicaGuardada(fila.musica),
  };
}
