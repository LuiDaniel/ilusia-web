import type { ConfigPlantilla } from "../../lib/plantillas";

/**
 * Mesversario: contador del tiempo juntos (días, meses y horas) y sus fotos en línea de tiempo.
 * Corazones y reloj dibujados con CSS propio (sin imágenes ni marcas de terceros).
 */
export const config: ConfigPlantilla = {
  slug: "mesversario",
  nombre: "Mesversario",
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
      clave: "desde",
      tipo: "fecha",
      etiqueta: "¿Desde cuándo están juntos?",
      requerido: true,
      ayuda: "El contador cuenta desde ese día, en hora de Perú.",
    },
    {
      clave: "mensaje",
      tipo: "texto_largo",
      etiqueta: "Tu mensaje",
      max: 400,
      ayuda: "Opcional. Sale debajo del contador.",
    },
  ],
  demo: {
    para: "Ana",
    de: "Luis",
    desde: "2026-01-14",
    mensaje: "Cada mes contigo es mi parte favorita del calendario. Por muchos más 💜",
  },
};
