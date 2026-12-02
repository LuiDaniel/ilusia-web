"use client";

import Link from "next/link";
import { lanzarConfeti } from "./confeti";
import { LogoSvg } from "./LogoSvg";

/** Logo de la barra superior: lleva al inicio y, al tocarlo, el globo revienta en confeti. */
export function Logo() {
  return (
    <Link
      className="logo"
      href="/"
      aria-label="Ilusia, ir al inicio"
      onClick={(evento) => lanzarConfeti(evento.currentTarget)}
    >
      <LogoSvg animado decorativo />
    </Link>
  );
}
