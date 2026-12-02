"use client";

import { type ReactNode, useActionState } from "react";
import { ESTADO_INICIAL, type EstadoFormulario } from "../../servidor/comun/formularios";
import { AvisoFormulario } from "./AvisoFormulario";
import { BotonGuardar } from "./BotonGuardar";
import { ContextoFormulario } from "./contextoFormulario";

/**
 * Formulario del panel: Server Action + Zod (docs/panel-admin.md §9.4). Los errores salen junto
 * a cada campo, los valores escritos se conservan y hay un aviso "Guardado".
 */
export function FormularioAdmin({
  accion,
  children,
  etiquetaBoton = "Guardar",
  etiquetaPendiente = "Guardando…",
  sinBoton = false,
  clase,
}: {
  accion: (anterior: EstadoFormulario, datos: FormData) => Promise<EstadoFormulario>;
  children: ReactNode;
  etiquetaBoton?: string;
  etiquetaPendiente?: string;
  sinBoton?: boolean;
  clase?: string;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);

  return (
    <ContextoFormulario.Provider value={estado}>
      <form action={enviar} className={`formulario${clase ? ` ${clase}` : ""}`} noValidate>
        {children}
        <AvisoFormulario />
        {!sinBoton && (
          <BotonGuardar etiqueta={etiquetaBoton} etiquetaPendiente={etiquetaPendiente} />
        )}
      </form>
    </ContextoFormulario.Provider>
  );
}
