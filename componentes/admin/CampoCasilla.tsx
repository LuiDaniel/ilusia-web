"use client";

import { useId } from "react";
import { useEstadoFormulario, valorDelCampo } from "./contextoFormulario";

/** Casilla de verificación (llega como "on" cuando está marcada). */
export function CampoCasilla({
  nombre,
  etiqueta,
  inicial = false,
  ayuda,
}: {
  nombre: string;
  etiqueta: string;
  inicial?: boolean;
  ayuda?: string;
}) {
  const id = useId();
  const estado = useEstadoFormulario();
  const error = estado.errores[nombre];
  // Si ya se envió el formulario, manda lo enviado (una casilla desmarcada no llega).
  const enviado = Object.keys(estado.valores).length > 0;
  const marcada = enviado ? valorDelCampo(estado, nombre, undefined) === "on" : inicial;

  return (
    <div className={`campo-admin campo-admin--casilla${error ? " campo-admin--error" : ""}`}>
      <input id={id} name={nombre} type="checkbox" defaultChecked={marcada} />
      <label htmlFor={id}>{etiqueta}</label>
      {ayuda && <p className="campo-admin__ayuda">{ayuda}</p>}
      {error && <p className="campo-admin__error">{error}</p>}
    </div>
  );
}
