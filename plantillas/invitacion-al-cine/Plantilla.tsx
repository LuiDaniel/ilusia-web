"use client";

import { useState } from "react";
import {
  fechaLarga,
  horaLegible,
  type PropsPlantilla,
  valorParaMostrar,
} from "../../lib/plantillas";
import { config } from "./config";
import e from "./Plantilla.module.css";

/** Invitación al cine: el boleto flota; al tocar «Acepto», es una cita. */
export default function InvitacionAlCine({ datos, modo, fotos = [] }: PropsPlantilla) {
  const ver = (clave: string) => valorParaMostrar(datos, config, clave, modo);
  const [acepto, setAcepto] = useState(false);

  const para = ver("para");
  const de = ver("de");
  const pelicula = ver("pelicula") || "Tú eliges la película";
  const fecha = fechaLarga(ver("fecha"));
  const hora = horaLegible(ver("hora"));
  const lugar = ver("lugar");
  const mensaje = ver("mensaje") || "¡Es una cita! Yo invito la canchita 🍿";

  const cuando = [fecha && `el ${fecha}`, hora && `a las ${hora}`].filter(Boolean).join(" ");

  return (
    <div className={`${e.lienzo} ${modo === "regalo" ? e.completo : ""}`}>
      <div className={e.foco} aria-hidden="true" />
      <div className={e.contenido}>
        {para && <p className={e.para}>{para},</p>}
        <p className={e.invita}>¿Vamos al cine?</p>

        <div className={`${e.boleto} ${acepto ? e.sellado : ""}`}>
          <div className={e.cuerpo}>
            <p className={e.etiqueta}>Admite dos</p>
            <p className={e.pelicula}>{pelicula}</p>
            <dl className={e.datos}>
              {fecha && (
                <div>
                  <dt>Día</dt>
                  <dd>{fecha}</dd>
                </div>
              )}
              {hora && (
                <div>
                  <dt>Hora</dt>
                  <dd>{hora}</dd>
                </div>
              )}
              {lugar && (
                <div>
                  <dt>Lugar</dt>
                  <dd>{lugar}</dd>
                </div>
              )}
            </dl>
          </div>
          <div className={e.talon} aria-hidden="true">
            <span>N.º 001</span>
          </div>
          {acepto && (
            <p className={e.sello} aria-hidden="true">
              Aceptado
            </p>
          )}
        </div>

        {acepto ? (
          <div className={e.respuesta} role="status">
            <p className={e.cita}>{mensaje}</p>
            {cuando && (
              <p className={e.cuando}>
                {/* «p. m.» ya termina en punto: no repetirlo. */}
                Nos vemos {cuando}
                {cuando.endsWith(".") ? "" : "."}
              </p>
            )}
            {de && <p className={e.firma}>— {de}</p>}
            {fotos.length > 0 && (
              <ul className={e.fotos} aria-label="Fotos">
                {fotos.map((url, i) => (
                  <li key={url}>
                    <img src={url} alt={`Foto ${i + 1}`} loading="lazy" decoding="async" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <>
            <button className={e.acepto} type="button" onClick={() => setAcepto(true)}>
              Acepto 🍿
            </button>
            {de && <p className={e.de}>Te invita {de}</p>}
          </>
        )}
      </div>
    </div>
  );
}
