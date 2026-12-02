/** Parte un título en tres trozos para resaltar una palabra: "Regala una [ilusión]." */
export function partirAcento(
  texto: string,
  acento: string,
): { antes: string; acento: string; despues: string } {
  const indice = acento ? texto.indexOf(acento) : -1;
  if (indice === -1) return { antes: texto, acento: "", despues: "" };
  return {
    antes: texto.slice(0, indice),
    acento,
    despues: texto.slice(indice + acento.length),
  };
}
