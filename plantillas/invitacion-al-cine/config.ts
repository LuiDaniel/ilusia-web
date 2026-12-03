import type { ConfigPlantilla } from "../../lib/plantillas";

/**
 * Invitación al cine: un boleto animado con el botón «Acepto».
 * Boleto dibujado con CSS propio. Sin pósters, logos ni nombres de cadenas de cine: el
 * comprador puede escribir el nombre de la película como texto libre (docs/negocio.md §1.8).
 */
export const config: ConfigPlantilla = {
  slug: "invitacion-al-cine",
  nombre: "Invitación al cine",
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
      clave: "pelicula",
      tipo: "texto",
      etiqueta: "Película",
      max: 40,
      ayuda: "Opcional. Si la dejas vacía, el boleto dice «Tú eliges la película».",
    },
    {
      clave: "fecha",
      tipo: "fecha",
      etiqueta: "Día de la cita",
    },
    {
      clave: "hora",
      tipo: "hora",
      etiqueta: "Hora",
    },
    {
      clave: "lugar",
      tipo: "texto",
      etiqueta: "Lugar",
      max: 40,
      placeholder: "El cine de siempre",
    },
    {
      clave: "mensaje",
      tipo: "texto_largo",
      etiqueta: "Lo que aparece cuando acepta",
      max: 200,
      ayuda: "Si lo dejas vacío, dice «¡Es una cita! Yo invito la canchita 🍿».",
    },
  ],
  demo: {
    para: "Ana",
    de: "Luis",
    pelicula: "",
    fecha: "2027-02-14",
    hora: "19:30",
    lugar: "El cine de siempre",
    mensaje: "¡Es una cita! Yo invito la canchita 🍿",
  },
};
