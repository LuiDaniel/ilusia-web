import { CLAVES_VISTA_PREVIA } from "../../../lib/vistasPrevias";
import { type ClavePlantilla, PLANTILLAS } from "../../../plantillas";

export const OPCIONES_PLANTILLA = (Object.keys(PLANTILLAS) as ClavePlantilla[]).map((clave) => ({
  valor: clave,
  texto: `${PLANTILLAS[clave].nombre}${PLANTILLAS[clave].completa ? "" : " (plantilla pendiente)"}`,
}));

const NOMBRES_VISTA_PREVIA: Record<(typeof CLAVES_VISTA_PREVIA)[number], string> = {
  flores: "Flores amarillas",
  enamorada: "¿Quieres ser mi enamorada?",
  carta: "Carta en sobre",
  mes: "Mesversario",
  cumple: "Cumpleaños",
  cine: "Invitación al cine",
  cofre: "Cofre secreto",
  mama: "Para mamá",
};

export const OPCIONES_VISTA_PREVIA = CLAVES_VISTA_PREVIA.map((clave) => ({
  valor: clave,
  texto: NOMBRES_VISTA_PREVIA[clave],
}));

export const OPCIONES_TIPO = [
  { valor: "ligera", texto: "Ligera (menos de 1 MB)" },
  { valor: "cinematografica", texto: "Cinematográfica (hasta 8 MB)" },
];

export const OPCIONES_ESTADO = [
  { valor: "borrador", texto: "Borrador (no se ve en la tienda)" },
  { valor: "activo", texto: "Activo (visible en la tienda)" },
  { valor: "pausado", texto: "Pausado (oculto por ahora)" },
  { valor: "archivado", texto: "Archivado" },
];

export const ETIQUETAS_ESTADO: Record<string, string> = {
  borrador: "Borrador",
  activo: "Activo",
  pausado: "Pausado",
  archivado: "Archivado",
};
