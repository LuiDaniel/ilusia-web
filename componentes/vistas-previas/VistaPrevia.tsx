import type { ComponentType } from "react";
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
 * Para agregar una: crear `EscenaXxx.tsx`, su CSS en `estilos/escenas.css` y registrarla aquí.
 * El panel (fase 2) valida que la clave exista en esta lista.
 */
const ESCENAS = {
  flores: EscenaFlores,
  enamorada: EscenaEnamorada,
  carta: EscenaCarta,
  mes: EscenaMesversario,
  cumple: EscenaCumpleanos,
  cine: EscenaCine,
  cofre: EscenaCofre,
  mama: EscenaMama,
} satisfies Record<string, ComponentType<PropiedadesEscena>>;

export type ClaveVistaPrevia = keyof typeof ESCENAS;

export const CLAVES_VISTA_PREVIA = Object.keys(ESCENAS) as ClaveVistaPrevia[];

export function esClaveVistaPrevia(clave: string): clave is ClaveVistaPrevia {
  return clave in ESCENAS;
}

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
