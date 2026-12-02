import type { CSSProperties } from "react";

type EstiloRetraso = CSSProperties & { "--d": string };

function Flor({
  x,
  y,
  tamano,
  retraso,
}: {
  x: number;
  y: number;
  tamano: number;
  retraso: number;
}) {
  const estilo: EstiloRetraso = { "--d": `${retraso}s` };
  return (
    <use href="#flor" className="flor" x={x} y={y} width={tamano} height={tamano} style={estilo} />
  );
}

/** Ramo de flores amarillas de la escena «Flores amarillas». `completo` trae las 5 flores. */
export function RamoFlores({ completo = true }: { completo?: boolean }) {
  return (
    <svg className="ramo" viewBox="0 0 200 190" aria-hidden="true">
      <path
        d={
          completo
            ? "M100 188C100 150 100 110 100 70M100 188C95 150 70 120 58 92M100 188C105 150 130 120 142 92M100 188C92 160 84 140 80 128M100 188C108 160 116 140 120 128"
            : "M100 188C100 150 100 110 100 70M100 188C95 150 70 120 58 92M100 188C105 150 130 120 142 92"
        }
        fill="none"
        stroke="#4E8A4F"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {completo && (
        <>
          <ellipse cx="86" cy="152" rx="11" ry="4" transform="rotate(-30 86 152)" fill="#5E9E5A" />
          <ellipse cx="114" cy="152" rx="11" ry="4" transform="rotate(30 114 152)" fill="#5E9E5A" />
          <Flor x={60} y={108} tamano={40} retraso={0.5} />
          <Flor x={100} y={108} tamano={40} retraso={0.6} />
        </>
      )}
      <Flor x={33} y={67} tamano={50} retraso={0.3} />
      <Flor x={117} y={67} tamano={50} retraso={0.4} />
      <Flor x={70} y={32} tamano={60} retraso={0.1} />
    </svg>
  );
}
