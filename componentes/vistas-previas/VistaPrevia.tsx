import type { ComponentType } from "react";
import { type ClaveVistaPrevia, esClaveVistaPrevia } from "../../lib/vistasPrevias";
import { EscenaCarta } from "./EscenaCarta";
import { EscenaCine } from "./EscenaCine";
import { EscenaCofre } from "./EscenaCofre";
import { EscenaCumpleanos } from "./EscenaCumpleanos";
import { EscenaEnamorada } from "./EscenaEnamorada";
import { EscenaFlores } from "./EscenaFlores";
import { EscenaMama } from "./EscenaMama";
import { EscenaMesversario } from "./EscenaMesversario";

type PropiedadesEscena = { activa?: boolean };

/**
 * Registro de mini demos. La clave es la columna `productos.vista_previa`.
 * Para agregar una: crear `EscenaXxx.tsx`, su CSS en `estilos/escenas.css`, sumar la clave en
 * `lib/vistasPrevias.ts` y registrarla aquí (el compilador avisa si falta alguna).
 */
const ESCENAS: Record<ClaveVistaPrevia, ComponentType<PropiedadesEscena>> = {
  flores: EscenaFlores,
  enamorada: EscenaEnamorada,
  carta: EscenaCarta,
  mes: EscenaMesversario,
  cumple: EscenaCumpleanos,
  cine: EscenaCine,
  cofre: EscenaCofre,
  mama: EscenaMama,
};

export { esClaveVistaPrevia };

/**
 * La mini demo de un producto, a partir de su clave. Si la clave no existe muestra una escena
 * neutra en vez de romper la tienda.
 */
export function VistaPrevia({ clave, activa = true }: { clave: string; activa?: boolean }) {
  if (!esClaveVistaPrevia(clave)) {
    return (
      <div className="escena escena--neutra">
        <p className="escena__nota">Vista previa no disponible</p>
      </div>
    );
  }
  const Escena = ESCENAS[clave];
  return <Escena activa={activa} />;
}
