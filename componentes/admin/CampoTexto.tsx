"use client";

import { useId } from "react";
import { useEstadoFormulario, valorDelCampo } from "./contextoFormulario";

/** Campo de una línea con su etiqueta, ayuda y el error del servidor junto al campo. */
export function CampoTexto({
  nombre,
  etiqueta,
  inicial,
  ayuda,
  tipo = "text",
  maximo,
  placeholder,
  requerido = false,
  paso,
  minimo,
}: {
  nombre: string;
  etiqueta: string;
  inicial?: string;
  ayuda?: string;
  tipo?: "text" | "number" | "date" | "datetime-local" | "url" | "tel";
  maximo?: number;
  placeholder?: string;
  requerido?: boolean;
  paso?: string;
  minimo?: string;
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
      <input
        id={id}
        name={nombre}
        type={tipo}
        defaultValue={typeof valor === "string" ? valor : ""}
        maxLength={maximo}
        placeholder={placeholder}
        step={paso}
        min={minimo}
        autoComplete="off"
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
