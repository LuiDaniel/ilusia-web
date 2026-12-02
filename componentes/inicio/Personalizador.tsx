"use client";

import { registrarEvento } from "../comunes/analitica";
import { useNombre } from "../comunes/NombreProvider";

/**
 * El campo "¿Para quién es?": al escribir, el nombre se reemplaza en todas las escenas, en el
 * teléfono y en el visor. Hay uno en el hero y otro al final; comparten el mismo nombre.
 */
export function Personalizador({
  idCampo,
  conEtiqueta = true,
  conAyuda = true,
  conBoton = true,
}: {
  idCampo: string;
  conEtiqueta?: boolean;
  conAyuda?: boolean;
  /** El botón "Ver detalles" baja al catálogo; en la ficha no hace falta. */
  conBoton?: boolean;
}) {
  const { nombre, cambiarNombre } = useNombre();

  function irAlCatalogo() {
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("detalles")?.scrollIntoView({ behavior: reducir ? "auto" : "smooth" });
  }

  return (
    <form
      className="personalizador"
      onSubmit={(evento) => {
        evento.preventDefault();
        irAlCatalogo();
      }}
    >
      <label htmlFor={idCampo} className={conEtiqueta ? undefined : "oculto"}>
        ¿Para quién es?
      </label>
      <div className="campo">
        <svg className="campo__globo" viewBox="-2 0 44 100" aria-hidden="true" focusable="false">
          <g className="inflable">
            <use href="#globo" />
          </g>
        </svg>
        <input
          id={idCampo}
          name="nombre"
          type="text"
          autoComplete="off"
          maxLength={20}
          placeholder="Escribe su nombre"
          value={nombre}
          onChange={(evento) => {
            cambiarNombre(evento.target.value);
            // Solo avisa que escribió algo; el nombre nunca se envía.
            if (evento.target.value.trim()) registrarEvento("escribio_nombre");
          }}
        />
        {conBoton && (
          <button className="btn" type="submit">
            Ver detalles
          </button>
        )}
      </div>
      {conAyuda && <small>Escribe su nombre y mira cómo queda cada detalle.</small>}
    </form>
  );
}
