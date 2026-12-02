"use client";

import { useId } from "react";
import { useEstadoFormulario, valorDelCampo } from "./contextoFormulario";

/** Lista desplegable con opciones `{ valor, texto }`. */
export function CampoSelect({
  nombre,
  etiqueta,
  opciones,
  inicial,
  ayuda,
  vacio,
}: {
  nombre: string;
  etiqueta: string;
  opciones: { valor: string; texto: string }[];
  inicial?: string;
  ayuda?: string;
  /** Texto de la opción vacía (ej. "Ninguno"). Sin él, no hay opción vacía. */
  vacio?: string;
}) {
  const id = useId();
  const estado = useEstadoFormulario();
  const error = estado.errores[nombre];
  const valor = valorDelCampo(estado, nombre, inicial);

  return (
    <div className={`campo-admin${error ? " campo-admin--error" : ""}`}>
      <label htmlFor={id}>{etiqueta}</label>
      <select
        id={id}
        name={nombre}
        defaultValue={typeof valor === "string" ? valor : ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined}
      >
        {vacio !== undefined && <option value="">{vacio}</option>}
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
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
