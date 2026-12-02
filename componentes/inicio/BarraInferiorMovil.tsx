"use client";

import { useEffect, useState } from "react";
import { enlaceWhatsapp, MENSAJE_GENERAL } from "../../lib/whatsapp";
import { Icono } from "../comunes/Icono";

/** Barra fija inferior en celular: aparece cuando el hero sale de la pantalla. */
export function BarraInferiorMovil({ numeroWhatsapp }: { numeroWhatsapp: string | null }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero || !("IntersectionObserver" in window)) return;
    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada) setVisible(!entrada.isIntersecting);
    });
    observador.observe(hero);
    return () => observador.disconnect();
  }, []);

  return (
    <div className={`barra-movil${visible ? " visible" : ""}`}>
      <a className="btn" href="#detalles">
        Ver detalles
      </a>
      <a
        className="btn-sec"
        href={enlaceWhatsapp(numeroWhatsapp, MENSAJE_GENERAL)}
        target="_blank"
        rel="noopener"
        aria-label="Escribir por WhatsApp"
      >
        <Icono nombre="chat" />
      </a>
    </div>
  );
}
