"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Musica } from "../../lib/musica";
import { registrarApertura } from "../../servidor/regalos/accionesPublicas";
import { Reproductor } from "./Reproductor";

type Props = { codigo: string; para: string; musica: Musica | null; children: ReactNode };

/**
 * Pantalla «Toca para abrir» (docs/flujo-de-compra.md §3.5): un sobre que se abre al tocarlo.
 * La plantilla recién se monta al abrir, así su animación empieza en ese momento.
 * Cuenta la apertura una sola vez por pestaña.
 */
export function AbrirRegalo({ codigo, para, musica, children }: Props) {
  const [abierto, setAbierto] = useState(false);
  const regalo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (abierto) regalo.current?.focus();
  }, [abierto]);

  const abrir = () => {
    setAbierto(true);
    const clave = `ilusia:abierto:${codigo}`;
    try {
      if (sessionStorage.getItem(clave)) return;
      sessionStorage.setItem(clave, "1");
    } catch {
      // Sin sessionStorage (modo privado estricto): se cuenta igual.
    }
    void registrarApertura(codigo);
  };

  if (abierto) {
    return (
      <div ref={regalo} tabIndex={-1} className="regalo__contenido">
        {children}
        {musica && <Reproductor musica={musica} />}
      </div>
    );
  }

  return (
    <div className="regalo__portada">
      <button type="button" className="sobre" onClick={abrir}>
        <span className="sobre__cuerpo" aria-hidden="true">
          <span className="sobre__solapa" />
          <span className="sobre__sello">♥</span>
        </span>
        <span className="sobre__texto">
          {para ? (
            <>
              Hay algo para ti, <strong>{para}</strong>
            </>
          ) : (
            "Hay algo para ti"
          )}
        </span>
        <span className="sobre__accion">Toca para abrir</span>
      </button>
    </div>
  );
}
