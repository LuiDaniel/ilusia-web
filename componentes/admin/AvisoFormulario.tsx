"use client";

import { useEstadoFormulario } from "./contextoFormulario";

/** "Guardado." o el error general del formulario. Se anuncia a lectores de pantalla. */
export function AvisoFormulario() {
  const { mensaje, ok } = useEstadoFormulario();
  if (!mensaje) return <div className="aviso aviso--vacio" role="status" aria-live="polite" />;
  return (
    <div
      className={`aviso ${ok ? "aviso--ok" : "aviso--error"}`}
      role={ok ? "status" : "alert"}
      aria-live={ok ? "polite" : "assertive"}
    >
      {mensaje}
    </div>
  );
}
