import type { CSSProperties } from "react";

export type GloboCielo = {
  /** Posición horizontal y vertical, en %. */
  x: number;
  y: number;
  /** Escala del globo (1 = 44×100 px). */
  s: number;
  /** Segundos que tarda en subir y bajar. */
  t: number;
  /** Opacidad. */
  o: number;
  /** Desenfoque en px (los más lejanos). */
  b?: number;
  /** Retraso de la animación en segundos (negativo = ya empezó). */
  d?: number;
  /** Globo color enlace en vez de coral. */
  claro?: boolean;
};

type EstiloVariables = CSSProperties & Record<`--${string}`, string | number>;

/** Globos coral que flotan en el fondo del hero y del llamado final. Decorativos. */
export function GlobosFlotantes({ globos }: { globos: GloboCielo[] }) {
  return (
    <div className="cielo" aria-hidden="true">
      {globos.map((g) => {
        const estilo: EstiloVariables = {
          "--x": `${g.x}%`,
          "--y": `${g.y}%`,
          "--s": g.s,
          "--t": `${g.t}s`,
          "--o": g.o,
          ...(g.b ? { "--b": `${g.b}px` } : {}),
          ...(g.d ? { "--d": `${g.d}s` } : {}),
          ...(g.claro ? { "--globo": "var(--enlace)" } : {}),
        };
        return (
          <svg
            key={`${g.x}-${g.y}`}
            className="globo-flotante"
            style={estilo}
            aria-hidden="true"
            focusable="false"
          >
            <use href="#globo" />
          </svg>
        );
      })}
    </div>
  );
}
