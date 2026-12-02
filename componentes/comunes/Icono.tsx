export type NombreIcono =
  | "check"
  | "guion"
  | "chat"
  | "candado"
  | "reloj"
  | "billetera"
  | "flecha"
  | "cerrar"
  | "mas"
  | "regalo"
  | "lapiz"
  | "enviar"
  | "calendario"
  | "ojo";

/** Ícono decorativo del sprite de `Simbolos`. El tamaño lo da el CSS del contenedor. */
export function Icono({ nombre, className }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false">
      <use href={`#i-${nombre}`} />
    </svg>
  );
}
