"use client";

import { type CSSProperties, useState } from "react";
import { type PropsPlantilla, valorParaMostrar } from "../../lib/plantillas";
import { config } from "./config";
import e from "./Plantilla.module.css";

/** Lugares a donde salta el «No» (en % de la zona de botones). */
const LUGARES = [
  { x: 78, y: 18 },
  { x: 12, y: 80 },
  { x: 82, y: 78 },
  { x: 18, y: 14 },
  { x: 50, y: 92 },
  { x: 88, y: 48 },
  { x: 8, y: 46 },
  { x: 62, y: 8 },
];

const TEXTOS_NO = [
  "No",
  "¿Segura?",
  "Piénsalo 🥺",
  "¿De verdad?",
  "Última vez…",
  "Ya no hay opción 😅",
];

const CORAZONES = 14;

type Posicion = CSSProperties & { "--x": string; "--y": string };
type Corazon = CSSProperties & { "--i": number };

/** La pregunta con el botón «No» que se escapa. Solo queda decir que sí. */
export default function QuieresSerMiEnamorada({ datos, modo }: PropsPlantilla) {
  const ver = (clave: string) => valorParaMostrar(datos, config, clave, modo);
  const [escapes, setEscapes] = useState(0);
  const [dijoQueSi, setDijoQueSi] = useState(false);

  const para = ver("para");
  const de = ver("de");
  const pregunta = ver("pregunta") || "¿Quieres ser mi enamorada?";
  const mensaje = ver("mensaje") || "¡Sabía que dirías que sí!";
  // "¿Quieres ser mi enamorada?" → "¿Quieres ser mi enamorada, Ana?"
  const preguntaConNombre = para ? pregunta.replace(/\?$/, `, ${para}?`) : pregunta;

  const escapar = () => setEscapes((n) => n + 1);
  const lugar = LUGARES[(escapes - 1 + LUGARES.length) % LUGARES.length] ?? { x: 70, y: 50 };
  const posicion: Posicion | undefined =
    escapes > 0 ? { "--x": `${lugar.x}%`, "--y": `${lugar.y}%` } : undefined;

  return (
    <div className={`${e.lienzo} ${modo === "regalo" ? e.completo : ""}`}>
      {dijoQueSi ? (
        <div className={e.festejo} role="status">
          <div className={e.lluvia} aria-hidden="true">
            {Array.from({ length: CORAZONES }, (_, i) => {
              const estilo: Corazon = { "--i": i };
              return (
                <span key={i} className={e.mini} style={estilo}>
                  ♥
                </span>
              );
            })}
          </div>
          <svg className={`${e.corazon} ${e.late}`} viewBox="0 0 32 29" aria-hidden="true">
            <path d="M16 28.6S1 19.2 1 9.3C1 4.6 4.6 1 9.1 1c2.9 0 5.5 1.6 6.9 4 1.4-2.4 4-4 6.9-4C27.4 1 31 4.6 31 9.3c0 9.9-15 19.3-15 19.3z" />
          </svg>
          <p className={e.si}>¡Sí! 💖</p>
          <p className={e.mensaje}>{mensaje}</p>
          {de && <p className={e.firma}>— {de}</p>}
        </div>
      ) : (
        <div className={e.pregunta}>
          <svg className={e.corazon} viewBox="0 0 32 29" aria-hidden="true">
            <path d="M16 28.6S1 19.2 1 9.3C1 4.6 4.6 1 9.1 1c2.9 0 5.5 1.6 6.9 4 1.4-2.4 4-4 6.9-4C27.4 1 31 4.6 31 9.3c0 9.9-15 19.3-15 19.3z" />
          </svg>
          <p className={e.texto}>{preguntaConNombre}</p>
          <div className={e.zona}>
            <button className={e.botonSi} type="button" onClick={() => setDijoQueSi(true)}>
              Sí
            </button>
            <button
              className={`${e.botonNo} ${escapes > 0 ? e.suelto : ""} ${escapes >= 6 ? e.chico : ""}`}
              type="button"
              style={posicion}
              onPointerEnter={(ev) => {
                if (ev.pointerType === "mouse") escapar();
              }}
              onPointerDown={(ev) => {
                ev.preventDefault();
                escapar();
              }}
              onClick={escapar}
            >
              {TEXTOS_NO[Math.min(escapes, TEXTOS_NO.length - 1)]}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
