import { LOGO_HILO, LOGO_I_PALITO, LOGO_LETRAS, LOGO_VIEWBOX } from "./logoDatos";

/**
 * El logo de Ilusia en su versión crema (para el degradado atardecer y fondos oscuros).
 * Con `animado`, el globo sube al cargar y baila al pasar el mouse (CSS de la barra).
 * Manual de marca: no cambiar el color del globo, no deformar, no quitar el globo.
 */
export function LogoSvg({
  animado = false,
  decorativo = false,
  className,
}: {
  animado?: boolean;
  /** Si el logo va dentro de un enlace que ya tiene `aria-label`. */
  decorativo?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={LOGO_VIEWBOX}
      role={decorativo ? undefined : "img"}
      aria-hidden={decorativo ? true : undefined}
    >
      <title>Ilusia</title>
      <g className={animado ? "logo__globo" : undefined}>
        <g transform="rotate(10 20 28)">
          <ellipse cx="20" cy="26" rx="19" ry="23" fill="#FF7A5C" />
          <path
            d="M10 17Q12 9 19 7"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path d="M16 52h8l-4-4z" fill="#FF7A5C" />
        </g>
      </g>
      <path d={LOGO_HILO} fill="none" stroke="#FFF8F3" strokeWidth="3" strokeLinecap="round" />
      <path d={LOGO_I_PALITO} fill="#FFF8F3" />
      <path d={LOGO_LETRAS} fill="#FFF8F3" />
    </svg>
  );
}
