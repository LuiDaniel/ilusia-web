import type { ConfigPlantilla } from "../../lib/plantillas";

/**
 * Carta en sobre: el sobre se abre, la carta sale y se escribe sola.
 * Sobre y papel dibujados con CSS propio (sin imágenes ni marcas de terceros).
 */
export const config: ConfigPlantilla = {
  slug: "carta-en-sobre",
  nombre: "Carta en sobre",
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
      clave: "mensaje",
      tipo: "texto_largo",
      etiqueta: "Tu carta",
      max: 600,
      requerido: true,
      ayuda: "Se escribe sola, letra por letra. Puedes usar varios párrafos.",
    },
    {
      clave: "despedida",
      tipo: "opcion",
      etiqueta: "Despedida",
      opciones: ["Con amor", "Con cariño", "Te quiere", "Siempre tuyo", "Siempre tuya"],
      requerido: true,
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
      clave: "fecha",
      tipo: "fecha",
      etiqueta: "Fecha de la carta",
      ayuda: "Opcional. Sale arriba, como en una carta de verdad.",
    },
  ],
  demo: {
    para: "Ana",
    mensaje:
      "Hay cosas que no sé decir en voz alta, así que te las escribo.\n\nGracias por tu paciencia, por tus abrazos largos y por reírte de mis chistes malos. Contigo todo es más bonito.",
    despedida: "Con amor",
    de: "Luis",
    fecha: "2027-02-14",
  },
};
