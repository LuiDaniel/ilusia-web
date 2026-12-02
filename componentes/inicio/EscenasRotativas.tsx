"use client";

import { useEffect, useState } from "react";
import { VistaPrevia } from "../vistas-previas/VistaPrevia";

const SEGUNDOS_POR_ESCENA = 4.5;

/**
 * Las demos que rotan dentro del teléfono del hero, con fundido. Con movimiento reducido
 * se queda en la primera.
 */
export function EscenasRotativas({ claves }: { claves: string[] }) {
  const [activa, setActiva] = useState(0);

  useEffect(() => {
    if (claves.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const reloj = setInterval(
      () => setActiva((actual) => (actual + 1) % claves.length),
      SEGUNDOS_POR_ESCENA * 1000,
    );
    return () => clearInterval(reloj);
  }, [claves.length]);

  return (
    <>
      {claves.map((clave, indice) => (
        <VistaPrevia key={clave} clave={clave} activa={indice === activa} />
      ))}
    </>
  );
}
