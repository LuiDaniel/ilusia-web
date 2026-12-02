"use client";

import { useState } from "react";
import { formatearSoles } from "../../lib/formatos";
import { enlaceWhatsapp, mensajeLoQuiero } from "../../lib/whatsapp";
import type { DatosFicha } from "../../servidor/tienda/ficha";
import { Icono } from "../comunes/Icono";
import { useNombre } from "../comunes/NombreProvider";
import { Personalizador } from "../inicio/Personalizador";
import { VistaPrevia } from "../vistas-previas/VistaPrevia";
import { FormularioPedido } from "./FormularioPedido";

/**
 * Ficha del producto: la demo grande con el nombre, el selector de plan con su precio y el
 * botón para pedirlo. Con Turnstile configurado se pide en línea («Pedir mi detalle», fase 3);
 * si no, por WhatsApp.
 */
export function FichaProducto({
  producto,
  niveles,
  numeroWhatsapp,
  sitioTurnstile,
}: Pick<DatosFicha, "producto" | "niveles"> & {
  numeroWhatsapp: string | null;
  /** Clave pública de Turnstile, o null si los pedidos en línea no están habilitados. */
  sitioTurnstile: string | null;
}) {
  const { nombre, nombreMostrado } = useNombre();
  const predeterminado = niveles.find((n) => n.recomendado) ?? niveles[0];
  const [claveElegida, setClaveElegida] = useState(predeterminado?.clave);
  const elegido = niveles.find((n) => n.clave === claveElegida) ?? predeterminado;

  return (
    <div className="ficha__cuerpo">
      <div className="ficha__demo">
        <div className="telefono">
          <div className="pantalla">
            <VistaPrevia clave={producto.vistaPrevia} />
          </div>
        </div>
        <Personalizador idCampo="nombre-ficha" conBoton={false} conAyuda={false} />
      </div>

      <div className="ficha__info">
        {producto.insignia && <p className="etiqueta">{producto.insignia.texto}</p>}
        <h1>{producto.nombre}</h1>
        <p className="ficha__descripcion">{producto.descripcion}</p>

        {niveles.length > 0 && (
          <fieldset className="niveles">
            <legend>Elige tu plan</legend>
            {niveles.map((nivel) => (
              <label key={nivel.clave} className="nivel">
                <input
                  type="radio"
                  name="nivel"
                  value={nivel.clave}
                  checked={nivel.clave === elegido?.clave}
                  onChange={() => setClaveElegida(nivel.clave)}
                />
                <span className="nivel__caja">
                  <span className="nivel__cabeza">
                    <strong>{nivel.nombre}</strong>
                    {nivel.recomendado && <small>Recomendado</small>}
                    <span className="nivel__precio">
                      {nivel.precioAntesCentimos !== null && (
                        <s>{formatearSoles(nivel.precioAntesCentimos)}</s>
                      )}
                      {formatearSoles(nivel.precioCentimos)}
                    </span>
                  </span>
                  <span className="nivel__bajada">{nivel.bajada}</span>
                  <ul>
                    {nivel.beneficios.map((b) => (
                      <li key={b.texto} className={b.incluido ? undefined : "no"}>
                        <Icono nombre={b.incluido ? "check" : "guion"} />
                        {b.texto}
                      </li>
                    ))}
                  </ul>
                </span>
              </label>
            ))}
          </fieldset>
        )}

        <div className="ficha__acciones">
          {sitioTurnstile && elegido && (
            <FormularioPedido
              slug={producto.slug}
              producto={producto.nombre}
              plan={{
                clave: elegido.clave,
                nombre: elegido.nombre,
                precioCentimos: elegido.precioCentimos,
              }}
              nombrePara={nombre}
              sitioTurnstile={sitioTurnstile}
            />
          )}
          <a
            className={sitioTurnstile ? "btn-sec" : "btn"}
            href={enlaceWhatsapp(
              numeroWhatsapp,
              mensajeLoQuiero(producto.nombre, nombreMostrado, elegido?.nombre),
            )}
            target="_blank"
            rel="noopener"
          >
            <Icono nombre="chat" />
            {sitioTurnstile ? "Prefiero pedir por WhatsApp" : "Pedir por WhatsApp"}
          </a>
          <a className="btn-sec" href={`/demo/${producto.slug}`}>
            Ver demo a pantalla completa
          </a>
        </div>
      </div>
    </div>
  );
}
