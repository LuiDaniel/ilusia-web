import { enlaceWhatsapp, MENSAJE_GENERAL } from "../../lib/whatsapp";
import { Icono } from "./Icono";

/** Botón flotante "Escríbenos" (solo desde 700 px; en celular está la barra inferior). */
export function BotonWhatsApp({ numeroWhatsapp }: { numeroWhatsapp: string | null }) {
  return (
    <a
      className="flotante"
      href={enlaceWhatsapp(numeroWhatsapp, MENSAJE_GENERAL)}
      target="_blank"
      rel="noopener"
    >
      <Icono nombre="chat" />
      Escríbenos
    </a>
  );
}
