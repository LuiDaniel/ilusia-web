import type { ReactNode } from "react";

/** Título de cada pantalla del panel, con un lugar para el botón principal ("+ Nuevo"). */
export function EncabezadoAdmin({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  acciones?: ReactNode;
}) {
  return (
    <header className="admin__encabezado">
      <div>
        <h1>{titulo}</h1>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {acciones && <div className="admin__encabezado-acciones">{acciones}</div>}
    </header>
  );
}
