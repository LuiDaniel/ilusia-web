/**
 * Textos de la tienda que se editan desde el panel (tabla `contenido`).
 * Son los de la maqueta aprobada. Sirven de semilla y de respaldo si una clave falta
 * o no pasa la validación (así la tienda nunca queda con un hueco).
 */

import { type PaginaLegal, PRIVACIDAD, REEMBOLSOS, TERMINOS } from "./textosLegales";

export const ICONOS_CONTENIDO = [
  "billetera",
  "reloj",
  "candado",
  "regalo",
  "lapiz",
  "enviar",
] as const;
export type IconoContenido = (typeof ICONOS_CONTENIDO)[number];

export type ContenidoTienda = {
  "inicio.hero.etiqueta": { texto: string };
  "inicio.hero.titulo": { texto: string; acento: string };
  "inicio.hero.bajada": { texto: string };
  "inicio.garantias": { items: { icono: IconoContenido; texto: string }[] };
  "inicio.pasos": { items: { icono: IconoContenido; titulo: string; texto: string }[] };
  "inicio.vip.titulo": { texto: string };
  "inicio.vip.bajada": { texto: string };
  "inicio.final.titulo": { texto: string };
  "pie.lema": { texto: string };
  "legal.privacidad": PaginaLegal;
  "legal.terminos": PaginaLegal;
  "legal.reembolsos": PaginaLegal;
};

export type ClaveContenido = keyof ContenidoTienda;

export const CONTENIDO_INICIAL: ContenidoTienda = {
  "inicio.hero.etiqueta": { texto: "Detalles digitales · Hecho en Perú" },
  "inicio.hero.titulo": { texto: "Regala una ilusión.", acento: "ilusión" },
  "inicio.hero.bajada": {
    texto:
      "Flores, cartas, invitaciones y sorpresas animadas con su nombre. Lo personalizas en minutos y se lo envías por WhatsApp.",
  },
  "inicio.garantias": {
    items: [
      { icono: "billetera", texto: "Yape o Plin" },
      { icono: "reloj", texto: "Listo en minutos" },
      { icono: "candado", texto: "Solo lo ve quien tiene el link" },
    ],
  },
  "inicio.pasos": {
    items: [
      {
        icono: "regalo",
        titulo: "Elige tu detalle",
        texto: "Mira cada demo con su nombre antes de pagar.",
      },
      {
        icono: "lapiz",
        titulo: "Personalízalo",
        texto: "Nombres, mensaje, fotos y música. Lo ves en vivo mientras escribes.",
      },
      {
        icono: "enviar",
        titulo: "Envíale el link",
        texto: "Por WhatsApp o donde quieras. Te avisamos cuando lo abra.",
      },
    ],
  },
  "inicio.vip.titulo": { texto: "Tu historia, hecha película." },
  "inicio.vip.bajada": {
    texto:
      "¿Tienen una historia que no cabe en una plantilla? La convertimos en una experiencia única: escenas, música, fotos y sorpresas diseñadas solo para ustedes.",
  },
  "inicio.final.titulo": { texto: "¿A quién vas a hacer sonreír hoy?" },
  "pie.lema": { texto: "Detalles que se abren con el corazón. Hecho en Perú." },
  "legal.privacidad": PRIVACIDAD,
  "legal.terminos": TERMINOS,
  "legal.reembolsos": REEMBOLSOS,
};
