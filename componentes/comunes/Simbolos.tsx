/**
 * Símbolos SVG compartidos (se definen una vez y se usan con `<use href="#…">`).
 * Origen: diseno/pagina-de-ventas.html. Los íconos son de trazo (`currentColor`, 24×24).
 */

const ANGULOS_PETALOS_GRANDES = [0, 45, 90, 135, 180, 225, 270, 315];
const ANGULOS_PETALOS_CLAROS = [22.5, 112.5, 202.5, 292.5];

type TrazoIcono = { d: string; ancho?: number; redondeado?: boolean };

const trazo = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function Simbolos() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <symbol id="globo" viewBox="-2 0 44 100">
          <g transform="rotate(10 20 28)">
            <ellipse cx="20" cy="26" rx="19" ry="23" style={{ fill: "var(--globo,#FF7A5C)" }} />
            <path
              d="M10 17Q12 9 19 7"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.8"
            />
            <path d="M16 52h8l-4-4z" style={{ fill: "var(--globo,#FF7A5C)" }} />
          </g>
          <path
            d="M16 52C12 60 20 66 16 74C13 80 18 88 17.5 97"
            fill="none"
            style={{ stroke: "var(--hilo,#FFF8F3)" }}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        </symbol>

        <symbol id="flor" viewBox="-24 -24 48 48">
          <g style={{ fill: "var(--petalo,#F7C531)" }}>
            {ANGULOS_PETALOS_GRANDES.map((angulo) => (
              <ellipse key={angulo} rx="6.5" ry="12" cy="-11" transform={`rotate(${angulo})`} />
            ))}
          </g>
          <g style={{ fill: "var(--petalo-claro,#FFDE6B)" }}>
            {ANGULOS_PETALOS_CLAROS.map((angulo) => (
              <ellipse key={angulo} rx="4" ry="8" cy="-7" transform={`rotate(${angulo})`} />
            ))}
          </g>
          <circle r="5.5" style={{ fill: "var(--centro,#9A5B13)" }} />
          <circle r="2.2" cx="-1.6" cy="-1.6" fill="#FFFFFF" opacity="0.3" />
        </symbol>

        <symbol id="corazon" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12 21s-7.5-4.6-9.5-9.2C1.1 8.4 3.2 4.5 7 4.5c2.1 0 3.6 1.1 5 2.9 1.4-1.8 2.9-2.9 5-2.9 3.8 0 5.9 3.9 4.5 7.3C19.5 16.4 12 21 12 21z"
          />
        </symbol>

        {ICONOS.map(({ id, trazos, extra }) => (
          <symbol key={id} id={`i-${id}`} viewBox="0 0 24 24">
            {trazos.map((t) => (
              <path key={t.d} d={t.d} {...trazo} strokeWidth={t.ancho ?? 1.8} />
            ))}
            {extra}
          </symbol>
        ))}
      </defs>
    </svg>
  );
}

const ICONOS: { id: string; trazos: TrazoIcono[]; extra?: React.ReactNode }[] = [
  { id: "check", trazos: [{ d: "M5 12.5l4.5 4.5L19 7", ancho: 2 }] },
  { id: "guion", trazos: [{ d: "M7 12h10", ancho: 2 }] },
  {
    id: "chat",
    trazos: [
      { d: "M4 12a8 8 0 1 1 3.4 6.5L4 20l1.3-3.7A7.9 7.9 0 0 1 4 12z" },
      { d: "M9 10.5c.4 2 2.1 3.7 4.5 4.3" },
    ],
  },
  {
    id: "candado",
    trazos: [{ d: "M8 11V8a4 4 0 0 1 8 0v3M12 15v2" }],
    extra: (
      <rect
        x="5"
        y="11"
        width="14"
        height="9.5"
        rx="2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: "reloj",
    trazos: [{ d: "M12 7.5V12l3 2" }],
    extra: <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" />,
  },
  {
    id: "billetera",
    trazos: [{ d: "M3 10h18M16 14.5h2" }],
    extra: (
      <rect
        x="3"
        y="6"
        width="18"
        height="13"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  { id: "flecha", trazos: [{ d: "M5 12h14M13 6l6 6-6 6", ancho: 2 }] },
  { id: "cerrar", trazos: [{ d: "M6 6l12 12M18 6L6 18", ancho: 2 }] },
  { id: "mas", trazos: [{ d: "M12 5v14M5 12h14", ancho: 2 }] },
  {
    id: "regalo",
    trazos: [
      {
        d: "M4 10h16v3.5H4zM5.5 13.5V20h13v-6.5M12 10v10M12 10c-1.6-3.2-5.2-4-5.2-1.6S10 10 12 10zm0 0c1.6-3.2 5.2-4 5.2-1.6S14 10 12 10z",
      },
    ],
  },
  { id: "lapiz", trazos: [{ d: "M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" }] },
  { id: "enviar", trazos: [{ d: "M20 4L3.5 10.5l6.5 3 3 6.5L20 4zM10 13.5L20 4" }] },
  {
    id: "calendario",
    trazos: [{ d: "M3.5 10h17M8 3v4M16 3v4" }],
    extra: (
      <rect
        x="3.5"
        y="5"
        width="17"
        height="15"
        rx="2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    ),
  },
  {
    id: "ojo",
    trazos: [{ d: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" }],
    extra: <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />,
  },
];
