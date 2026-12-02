"use client";

import { useId } from "react";
import { useEstadoFormulario, valorDelCampo } from "./contextoFormulario";

/** Campo de varias líneas. */
export function CampoArea({
  nombre,
  etiqueta,
  inicial,
  ayuda,
  maximo,
  filas = 4,
  requerido = false,
}: {
  nombre: string;
  etiqueta: string;
  inicial?: string;
  ayuda?: string;
  maximo?: number;
  filas?: number;
  requerido?: boolean;
}) {
  const id = useId();
  const estado = useEstadoFormulario();
  const error = estado.errores[nombre];
  const valor = valorDelCampo(estado, nombre, inicial);

  return (
    <div className={`campo-admin${error ? " campo-admin--error" : ""}`}>
      <label htmlFor={id}>
        {etiqueta}
        {requerido && <span className="campo-admin__req"> *</span>}
      </label>
      <textarea
        id={id}
        name={nombre}
        rows={filas}
        defaultValue={typeof valor === "string" ? valor : ""}
        maxLength={maximo}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined}
      />
      {ayuda && !error && (
        <p className="campo-admin__ayuda" id={`${id}-ayuda`}>
          {ayuda}
        </p>
      )}
      {error && (
        <p className="campo-admin__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
