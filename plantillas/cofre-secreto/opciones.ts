/** Opciones del cofre secreto. Archivo puro (se prueba sin navegador). */

export type Opcion = { texto: string; correcta: boolean };

const comparable = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/**
 * Las opciones sin repetidas y en un orden que no delata a la correcta. El orden sale de los
 * textos (no del azar) para que el servidor y el navegador muestren lo mismo.
 */
export function mezclarOpciones(respuesta: string, otras: readonly string[]): Opcion[] {
  const vistas = new Set<string>();
  const opciones: Opcion[] = [];
  for (const [texto, correcta] of [
    [respuesta, true],
    ...otras.map((o) => [o, false] as const),
  ] as const) {
    const clave = comparable(texto);
    if (clave === "" || vistas.has(clave)) continue;
    vistas.add(clave);
    opciones.push({ texto: texto.trim(), correcta });
  }
  // FNV-1a de 32 bits: reparte bien aunque los textos se parezcan.
  let semilla = 0x811c9dc5;
  for (const letra of opciones.map((o) => o.texto).join("|")) {
    semilla = Math.imul(semilla ^ (letra.codePointAt(0) ?? 0), 0x01000193) >>> 0;
  }
  const giro = opciones.length > 0 ? semilla % opciones.length : 0;
  return [...opciones.slice(giro), ...opciones.slice(0, giro)];
}
