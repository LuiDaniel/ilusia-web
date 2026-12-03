"use client";

import { useState } from "react";
import { type PropsPlantilla, valorParaMostrar } from "../../lib/plantillas";
import { config } from "./config";
import { mezclarOpciones, type Opcion } from "./opciones";
import e from "./Plantilla.module.css";

/** Cofre secreto: elegir la respuesta correcta lo abre; las demás lo sacuden. */
export default function CofreSecreto({ datos, modo, fotos = [] }: PropsPlantilla) {
  const ver = (clave: string) => valorParaMostrar(datos, config, clave, modo);
  const [descartadas, setDescartadas] = useState<string[]>([]);
  const [sacudidas, setSacudidas] = useState(0);
  const [abierto, setAbierto] = useState(false);

  const para = ver("para");
  const de = ver("de");
  const pregunta = ver("pregunta");
  const mensaje = ver("mensaje");
  const opciones = mezclarOpciones(ver("respuesta"), [ver("otra1"), ver("otra2")]);

  const elegir = (opcion: Opcion) => {
    if (opcion.correcta) {
      setAbierto(true);
      return;
    }
    setDescartadas((d) => [...d, opcion.texto]);
    setSacudidas((n) => n + 1);
  };

  return (
    <div className={`${e.lienzo} ${modo === "regalo" ? e.completo : ""}`}>
      <div className={e.contenido}>
        {para && <p className={e.para}>{para}</p>}

        {/* La clave cambia con cada error: así la sacudida se repite. */}
        <div
          key={sacudidas}
          className={`${e.cofre} ${abierto ? e.abierto : ""} ${sacudidas > 0 && !abierto ? e.sacude : ""}`}
          aria-hidden="true"
        >
          <div className={e.luz} />
          <div className={e.tapa} />
          <div className={e.caja}>
            <svg className={e.candado} viewBox="0 0 24 28" aria-hidden="true">
              <path
                d="M6 12V8a6 6 0 0 1 12 0v4"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
              />
              <rect x="2" y="12" width="20" height="15" rx="3" fill="currentColor" />
            </svg>
          </div>
        </div>

        {abierto ? (
          <div className={e.tesoro} role="status">
            <p className={e.exito}>¡Lo abriste! 💚</p>
            {mensaje && <p className={e.mensaje}>{mensaje}</p>}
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
          <fieldset className={e.preguntaGrupo}>
            <legend className={e.pregunta}>{pregunta || "¿Cuál es nuestro secreto?"}</legend>
            <p className={e.ayuda}>Solo se abre con la respuesta correcta.</p>
            <div className={e.opciones}>
              {opciones.map((opcion) => {
                const fallo = descartadas.includes(opcion.texto);
                return (
                  <button
                    key={opcion.texto}
                    className={`${e.opcion} ${fallo ? e.fallo : ""}`}
                    type="button"
                    disabled={fallo}
                    onClick={() => elegir(opcion)}
                  >
                    {opcion.texto}
                    {fallo && <span className={e.no}> · No es esa 🙈</span>}
                  </button>
                );
              })}
            </div>
            <p className={e.aviso} aria-live="polite">
              {sacudidas > 0 ? "¡Casi! Intenta otra vez." : ""}
            </p>
          </fieldset>
        )}
      </div>
    </div>
  );
}
