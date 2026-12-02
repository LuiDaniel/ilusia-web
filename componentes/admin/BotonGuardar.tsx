"use client";

import { useFormStatus } from "react-dom";

export function BotonGuardar({
  etiqueta = "Guardar",
  etiquetaPendiente = "Guardando…",
  clase = "btn",
}: {
  etiqueta?: string;
  etiquetaPendiente?: string;
  clase?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={clase} type="submit" disabled={pending} aria-disabled={pending}>
      {pending ? etiquetaPendiente : etiqueta}
    </button>
  );
}
