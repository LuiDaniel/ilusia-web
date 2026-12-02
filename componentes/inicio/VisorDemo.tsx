"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatearSolesCorto } from "../../lib/formatos";
import { enlaceWhatsapp, mensajeLoQuiero } from "../../lib/whatsapp";
import type { TarjetaProducto } from "../../servidor/tienda/vitrina";
import { registrarEvento } from "../comunes/analitica";
import { Icono } from "../comunes/Icono";
import { useNombre } from "../comunes/NombreProvider";
import { VistaPrevia } from "../vistas-previas/VistaPrevia";

/**
 * Ventana con la demo en grande (un `<dialog>` nativo): se cierra con la X, "Seguir viendo",
 * Esc o tocando fuera. "Lo quiero" abre WhatsApp con el producto y el nombre escrito.
 */
export function VisorDemo({
  producto,
  numeroWhatsapp,
  alCerrar,
}: {
  producto: TarjetaProducto | null;
  numeroWhatsapp: string | null;
  alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const { nombreMostrado } = useNombre();

  useEffect(() => {
    const elemento = dialogo.current;
    if (!elemento) return;
    if (producto && !elemento.open) {
      elemento.showModal();
      registrarEvento("vio_demo", producto.slug);
    } else if (!producto && elemento.open) {
      elemento.close();
    }
  }, [producto]);

  return (
    // Esc ya cierra el diálogo con el teclado; tocar fuera es solo una comodidad con el mouse.
    // biome-ignore lint/a11y/useKeyWithClickEvents: el teclado cierra con Esc (nativo)
    <dialog
      ref={dialogo}
      className="visor"
      aria-labelledby="visor-titulo"
      onClose={alCerrar}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) alCerrar();
      }}
    >
      <button className="visor__cerrar" type="button" aria-label="Cerrar demo" onClick={alCerrar}>
        <Icono nombre="cerrar" />
      </button>
      {producto && (
        <div className="visor__cuerpo">
          <div className="telefono">
            <div className="pantalla">
              <VistaPrevia clave={producto.vistaPrevia} />
            </div>
          </div>
          <div className="visor__info">
            <p className="etiqueta">Vista previa</p>
            <h2 id="visor-titulo">{producto.nombre}</h2>
            <p>{producto.descripcionCorta}</p>
            {producto.desdeCentimos !== null && (
              <p className="visor__precio">desde {formatearSolesCorto(producto.desdeCentimos)}</p>
            )}
            <div className="visor__acciones">
              <a
                className="btn"
                href={enlaceWhatsapp(
                  numeroWhatsapp,
                  mensajeLoQuiero(producto.nombre, nombreMostrado),
                )}
                target="_blank"
                rel="noopener"
              >
                Lo quiero
              </a>
              <button className="btn-sec" type="button" onClick={alCerrar}>
                Seguir viendo
              </button>
            </div>
            <Link className="visor__ficha" href={`/p/${producto.slug}`}>
              Ver todos los detalles
            </Link>
          </div>
        </div>
      )}
    </dialog>
  );
}
