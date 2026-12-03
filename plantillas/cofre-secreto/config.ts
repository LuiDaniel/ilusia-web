import type { ConfigPlantilla } from "../../lib/plantillas";

/**
 * Cofre secreto: se abre solo si eligen la respuesta que ustedes dos saben.
 * Cofre y candado dibujados con CSS/SVG propios (sin imágenes ni marcas de terceros).
 *
 * Es un JUEGO: la respuesta viaja al navegador con la plantilla. Para proteger el regalo de
 * verdad está la pregunta secreta del plan Plus, que se verifica en el servidor (decisión 28).
 */
export const config: ConfigPlantilla = {
  slug: "cofre-secreto",
  nombre: "Cofre secreto",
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
      tipo: "texto",
      etiqueta: "La pregunta del cofre",
      max: 80,
      requerido: true,
      placeholder: "¿Dónde fue nuestra primera cita?",
    },
    {
      clave: "respuesta",
      tipo: "texto",
      etiqueta: "La respuesta correcta",
      max: 40,
      requerido: true,
      ayuda: "Sale mezclada con las otras opciones. Es un juego: no la uses para algo privado.",
    },
    {
      clave: "otra1",
      tipo: "texto",
      etiqueta: "Una respuesta equivocada",
      max: 40,
      requerido: true,
    },
    {
      clave: "otra2",
      tipo: "texto",
      etiqueta: "Otra respuesta equivocada",
      max: 40,
      ayuda: "Opcional.",
    },
    {
      clave: "mensaje",
      tipo: "texto_largo",
      etiqueta: "Lo que hay dentro del cofre",
      max: 400,
      requerido: true,
    },
  ],
  demo: {
    para: "Ana",
    de: "Luis",
    pregunta: "¿Dónde fue nuestra primera cita?",
    respuesta: "En el malecón",
    otra1: "En el cine",
    otra2: "En una pollería",
    mensaje: "Sabía que te acordarías 💚 Ese día supe que quería pasar muchos más contigo.",
  },
};
