import type { CSSProperties } from "react";
import { Nombre } from "../comunes/Nombre";

type EstiloRetraso = CSSProperties & { "--d": string };

const flores: { x: number; y: number; tamano: number; retraso: number }[] = [
  { x: 36, y: 74, tamano: 52, retraso: 0.3 },
  { x: 112, y: 74, tamano: 52, retraso: 0.4 },
  { x: 68, y: 40, tamano: 64, retraso: 0.1 },
];

export function EscenaMama({ activa = true }: { activa?: boolean }) {
  return (
    <div className={`escena escena--mama${activa ? " activa" : ""}`}>
      <svg className="ramo" viewBox="0 0 200 170" aria-hidden="true" focusable="false">
        <path
          d="M100 168C100 140 100 110 100 76M100 168C94 140 74 116 62 100M100 168C106 140 126 116 138 100"
          fill="none"
          stroke="#5E8F5A"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {flores.map((f) => {
          const estilo: EstiloRetraso = { "--d": `${f.retraso}s` };
          return (
            <use
              key={`${f.x}-${f.y}`}
              href="#flor"
              className="flor"
              x={f.x}
              y={f.y}
              width={f.tamano}
              height={f.tamano}
              style={estilo}
            />
          );
        })}
      </svg>
      <p className="escena__script">
        Feliz día, <Nombre />
      </p>
      <p className="escena__nota">Gracias por todo, mamá</p>
    </div>
  );
}
