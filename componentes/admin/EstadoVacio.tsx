import type { ReactNode } from "react";

/** Cada lista vacía explica qué va ahí y ofrece crear el primero (docs/panel-admin.md §9.4). */
export function EstadoVacio({
  titulo,
  texto,
  accion,
}: {
  titulo: string;
  texto: string;
  accion?: ReactNode;
}) {
  return (
    <div className="estado-vacio">
      <h2>{titulo}</h2>
      <p>{texto}</p>
      {accion}
    </div>
  );
}
