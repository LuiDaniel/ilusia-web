import type { ContenidoTienda } from "../../lib/contenidoInicial";
import { type GloboCielo, GlobosFlotantes } from "../comunes/GlobosFlotantes";
import { Personalizador } from "./Personalizador";

const GLOBOS: GloboCielo[] = [
  { x: 8, y: 20, s: 0.7, t: 9, o: 0.7 },
  { x: 84, y: 12, s: 0.9, t: 8, o: 0.85, d: -4 },
  { x: 72, y: 62, s: 0.45, t: 11, o: 0.4, b: 1, d: -6, claro: true },
];

/** Cierre de la página: repite el personalizador (con el mismo nombre que el del hero). */
export function LlamadoFinal({ titulo }: { titulo: ContenidoTienda["inicio.final.titulo"] }) {
  return (
    <section className="seccion final" aria-labelledby="titulo-final">
      <GlobosFlotantes globos={GLOBOS} />
      <div className="contenedor">
        <h2 id="titulo-final">{titulo.texto}</h2>
        <Personalizador idCampo="nombre-final" conEtiqueta={false} conAyuda={false} />
      </div>
    </section>
  );
}
