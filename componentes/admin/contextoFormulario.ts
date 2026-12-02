"use client";

import { createContext, useContext } from "react";
import { ESTADO_INICIAL, type EstadoFormulario } from "../../servidor/comun/formularios";

/** El estado del formulario (errores y valores) que leen los campos hijos. */
export const ContextoFormulario = createContext<EstadoFormulario>(ESTADO_INICIAL);

export function useEstadoFormulario(): EstadoFormulario {
  return useContext(ContextoFormulario);
}

/** Lo que mostrar en un campo: lo último que se envió o, si no hay, el valor inicial. */
export function valorDelCampo(
  estado: EstadoFormulario,
  nombre: string,
  inicial: string | string[] | undefined,
): string | string[] | undefined {
  return nombre in estado.valores ? estado.valores[nombre] : inicial;
}
