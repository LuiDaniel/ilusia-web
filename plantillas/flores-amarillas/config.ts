import type { ConfigPlantilla } from "../../lib/plantillas";

/**
 * Flores amarillas: un ramo que florece y revela el mensaje.
 * Ilustración propia en SVG (sin imágenes ni marcas de terceros).
 * Fotos y canción (plan Plus) llegan en la fase 4.
 */
export const config: ConfigPlantilla = {
  slug: "flores-amarillas",
  nombre: "Flores amarillas",
  tipo: "ligera",
  campos: [
    {
      clave: "para",
      tipo: "texto",
      etiqueta: "¿Para quién es?",
      max: 30,
      requerido: true,
      placeholder: "Ana",
    },
    {
      clave: "de",
      tipo: "texto",
      etiqueta: "¿De parte de quién?",
      max: 30,
      requerido: true,
      placeholder: "Luis",
    },
    {
      clave: "mensaje",
      tipo: "texto_largo",
      etiqueta: "Tu mensaje",
      max: 400,
      requerido: true,
      ayuda: "Lo que quieres que lea cuando florezca el ramo.",
    },
    {
      clave: "fecha",
      tipo: "fecha",
      etiqueta: "Fecha especial",
      ayuda: "Por ejemplo, el día en que se conocieron.",
    },
  ],
  demo: {
    para: "Ana",
    de: "Luis",
    mensaje: "Porque cada día contigo florece algo nuevo. Te quiero 💛",
    fecha: "2024-09-21",
  },
};
