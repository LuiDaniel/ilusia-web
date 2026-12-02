"use client";

import { useNombre } from "./NombreProvider";

/** El nombre escrito (o "Ana") dentro de una escena. Se actualiza mientras se escribe. */
export function Nombre() {
  const { nombreMostrado } = useNombre();
  return <span>{nombreMostrado}</span>;
}
