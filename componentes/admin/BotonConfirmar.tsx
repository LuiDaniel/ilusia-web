"use client";

import { useRef } from "react";

/**
 * Botón con confirmación antes de una acción irreversible (docs/panel-admin.md §9.1):
 * abre un `<dialog>` nativo. Al confirmar envía un formulario con la Server Action.
 */
export function BotonConfirmar({
  accion,
  campos,
  texto,
  titulo,
  mensaje,
  textoConfirmar = "Sí, continuar",
  peligro = false,
}: {
  accion: (datos: FormData) => Promise<void>;
  /** Campos ocultos que viajan con la acción (por ejemplo `{ id: "…" }`). */
  campos: Record<string, string>;
  texto: string;
  titulo: string;
  mensaje: string;
  textoConfirmar?: string;
  peligro?: boolean;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        className={`btn-tabla${peligro ? " btn-tabla--peligro" : ""}`}
        onClick={() => dialogo.current?.showModal()}
      >
        {texto}
      </button>
      <dialog
        ref={dialogo}
        className="confirmar"
        aria-labelledby={`confirmar-${campos.id ?? texto}`}
      >
        <form action={accion} onSubmit={() => dialogo.current?.close()}>
          {Object.entries(campos).map(([nombre, valor]) => (
            <input key={nombre} type="hidden" name={nombre} value={valor} />
          ))}
          <h2 id={`confirmar-${campos.id ?? texto}`}>{titulo}</h2>
          <p>{mensaje}</p>
          <div className="confirmar__acciones">
            <button type="button" className="btn-sec" onClick={() => dialogo.current?.close()}>
              Cancelar
            </button>
            <button type="submit" className={peligro ? "btn btn--peligro" : "btn"}>
              {textoConfirmar}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
