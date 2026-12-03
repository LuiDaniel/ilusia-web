/**
 * Fotos de los regalos Plus. El navegador las achica y comprime antes de subirlas
 * (componentes/editor/FotosPlus.tsx); el servidor vuelve a comprobar tipo y tamaño.
 * Archivo puro: se usa en el navegador, en el servidor y en las pruebas.
 */

/** Lado mayor después de achicar (px). */
export const LADO_MAXIMO_FOTO = 1600;
/** Tope por foto ya comprimida: ~150–400 KB es lo normal. */
export const MAXIMO_BYTES_FOTO = 800 * 1024;

export type TipoFoto = "image/webp" | "image/jpeg";

/** Tipo REAL por los primeros bytes (no se confía en el nombre ni en lo que dice el navegador). */
export function detectarTipoFoto(bytes: Uint8Array): TipoFoto | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  const texto = (desde: number, hasta: number) =>
    String.fromCharCode(...Array.from(bytes.subarray(desde, hasta)));
  if (bytes.length >= 12 && texto(0, 4) === "RIFF" && texto(8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

/** Medidas para achicar sin deformar: el lado mayor queda en `LADO_MAXIMO_FOTO` como mucho. */
export function medidasAchicadas(ancho: number, alto: number): { ancho: number; alto: number } {
  const mayor = Math.max(ancho, alto);
  if (mayor <= LADO_MAXIMO_FOTO) return { ancho, alto };
  const escala = LADO_MAXIMO_FOTO / mayor;
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
}
