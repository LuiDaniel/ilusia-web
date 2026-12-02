import type { ConfigPlantilla } from "../../lib/plantillas";

/**
 * ¿Quieres ser mi enamorada?: la pregunta con un botón «No» que se escapa.
 * Corazones dibujados en SVG/CSS propios (sin imágenes ni marcas de terceros).
 */
export const config: ConfigPlantilla = {
  slug: "quieres-ser-mi-enamorada",
  nombre: "¿Quieres ser mi enamorada?",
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
      clave: "pregunta",
      tipo: "opcion",
      etiqueta: "La pregunta",
      opciones: [
        "¿Quieres ser mi enamorada?",
        "¿Quieres ser mi enamorado?",
        "¿Quieres ser mi novia?",
        "¿Quieres ser mi novio?",
        "¿Quieres ser mi San Valentín?",
      ],
      requerido: true,
    },
    {
      clave: "mensaje",
      tipo: "texto_largo",
      etiqueta: "Lo que aparece cuando dice que sí",
      max: 300,
      ayuda: "Si lo dejas vacío, dice «¡Sabía que dirías que sí!».",
    },
  ],
  demo: {
    para: "Ana",
    de: "Luis",
    pregunta: "¿Quieres ser mi enamorada?",
    mensaje: "Prometo hacerte reír todos los días. Te quiero 💖",
  },
};
