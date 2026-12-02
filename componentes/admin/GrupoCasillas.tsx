"use client";

import { useEstadoFormulario, valorDelCampo } from "./contextoFormulario";

/** Varias casillas con el mismo nombre (por ejemplo las categorías de un producto). */
export function GrupoCasillas({
  nombre,
  leyenda,
  opciones,
  iniciales = [],
  ayuda,
}: {
  nombre: string;
  leyenda: string;
  opciones: { valor: string; texto: string }[];
  iniciales?: string[];
  ayuda?: string;
}) {
  const estado = useEstadoFormulario();
  const error = estado.errores[nombre];
  const enviado = Object.keys(estado.valores).length > 0;
  const valor = valorDelCampo(estado, nombre, undefined);
  const marcadas = enviado ? (Array.isArray(valor) ? valor : valor ? [valor] : []) : iniciales;

  return (
    <fieldset className={`grupo-casillas${error ? " campo-admin--error" : ""}`}>
      <legend>{leyenda}</legend>
      {ayuda && !error && <p className="campo-admin__ayuda">{ayuda}</p>}
      <div className="grupo-casillas__lista">
        {opciones.map((opcion) => (
          <label key={opcion.valor} className="grupo-casillas__opcion">
            <input
              type="checkbox"
              name={nombre}
              value={opcion.valor}
              defaultChecked={marcadas.includes(opcion.valor)}
            />
            {opcion.texto}
          </label>
        ))}
      </div>
      {error && <p className="campo-admin__error">{error}</p>}
    </fieldset>
  );
}
