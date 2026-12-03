import type { CSSProperties } from "react";
import { fechaLarga, type PropsPlantilla, valorParaMostrar } from "../../lib/plantillas";
import { config } from "./config";
import e from "./Plantilla.module.css";

type ConRetraso = CSSProperties & { "--d": string };

/** Una flor de 8 pétalos centrada en (0, 0). */
function Flor({
  x,
  y,
  escala,
  retraso,
}: {
  x: number;
  y: number;
  escala: number;
  retraso: number;
}) {
  const estilo: ConRetraso = { "--d": `${retraso}s` };
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <g className={e.flor} style={estilo}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((giro) => (
          <ellipse
            key={giro}
            cx="0"
            cy="-13"
            rx="7"
            ry="13"
            transform={`rotate(${giro})`}
            fill="#FFD23F"
          />
        ))}
        {[22, 67, 112, 157, 202, 247, 292, 337].map((giro) => (
          <ellipse
            key={giro}
            cx="0"
            cy="-10"
            rx="5"
            ry="10"
            transform={`rotate(${giro})`}
            fill="#FFB703"
          />
        ))}
        <circle r="7" fill="#8A4B08" />
        <circle r="3.5" cx="-2" cy="-2" fill="#B5651D" />
      </g>
    </g>
  );
}

/** Ramo de flores amarillas que florece y revela el mensaje (docs/plantillas.md). */
export default function FloresAmarillas({ datos, modo, fotos = [] }: PropsPlantilla) {
  const ver = (clave: string) => valorParaMostrar(datos, config, clave, modo);
  const para = ver("para");
  const de = ver("de");
  const mensaje = ver("mensaje");
  const fecha = fechaLarga(ver("fecha"));

  return (
    <div className={`${e.lienzo} ${modo === "regalo" ? e.completo : ""}`}>
      <div className={e.contenido}>
        <svg
          className={e.ramo}
          viewBox="0 0 240 230"
          role="img"
          aria-label="Un ramo de flores amarillas"
        >
          <g
            className={e.tallos}
            fill="none"
            stroke="#4E8A4F"
            strokeWidth="3.5"
            strokeLinecap="round"
          >
            <path d="M120 228C120 180 120 130 120 82" />
            <path d="M120 228C112 180 82 140 66 104" />
            <path d="M120 228C128 180 158 140 174 104" />
            <path d="M120 228C110 196 98 170 90 150" />
            <path d="M120 228C130 196 142 170 150 150" />
          </g>
          <g className={e.hojas} fill="#5E9E5A">
            <ellipse cx="102" cy="186" rx="15" ry="5" transform="rotate(-32 102 186)" />
            <ellipse cx="138" cy="186" rx="15" ry="5" transform="rotate(32 138 186)" />
          </g>
          <Flor x={90} y={146} escala={0.95} retraso={1.5} />
          <Flor x={150} y={146} escala={0.95} retraso={1.65} />
          <Flor x={66} y={100} escala={1.15} retraso={1.2} />
          <Flor x={174} y={100} escala={1.15} retraso={1.35} />
          <Flor x={120} y={74} escala={1.4} retraso={1} />
        </svg>

        {para && <p className={e.para}>Para {para}</p>}
        {mensaje && <p className={e.mensaje}>{mensaje}</p>}
        {(de || fecha) && (
          <p className={e.firma}>
            {de && <>Con cariño, {de}</>}
            {fecha && <span className={e.fecha}>{fecha}</span>}
          </p>
        )}
        {fotos.length > 0 && (
          <ul className={e.fotos} aria-label="Fotos">
            {fotos.map((url, i) => {
              const estilo: ConRetraso = { "--d": `${3.8 + i * 0.25}s` };
              return (
                <li key={url} className={e.polaroid} style={estilo}>
                  <img src={url} alt={`Foto ${i + 1}`} loading="lazy" decoding="async" />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
