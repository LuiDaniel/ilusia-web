// Revisa la canción que elige el cliente antes de subirla.
const MAXIMO = 10 * 1024 * 1024;

/** Devuelve qué está mal, o "" si sirve. `url` es la dirección local del archivo. */
export async function revisarAudio(archivo, url) {
  if (archivo.size > MAXIMO) return `Esa canción pesa ${(archivo.size / 1048576).toFixed(1).replace(".", ",")} MB y el máximo es 10 MB. Prueba con un MP3 más liviano.`;
  const b = new Uint8Array(await archivo.slice(0, 12).arrayBuffer());
  const inicio = String.fromCharCode(...b);
  const mp3 = inicio.startsWith("ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0);
  if (!mp3 && !/^ftyp(M4A|M4B|mp4|iso|dash)/.test(inicio.slice(4))) return "Ese archivo no sirve. Elige una canción en MP3 o M4A.";
  // Un <video> también lee audios, y así se distingue un video MP4 de una canción M4A.
  return new Promise((listo) => {
    const medio = document.createElement("video");
    const terminar = (error) => { clearTimeout(espera); medio.removeAttribute("src"); medio.load(); listo(error); };
    const espera = setTimeout(() => terminar(""), 5000); // algunos celulares no leen nada hasta que se toca reproducir
    medio.onloadedmetadata = () => terminar(medio.videoWidth ? "Eso es un video. Elige una canción en MP3 o M4A." : "");
    medio.onerror = () => terminar("No se pudo leer esa canción. Prueba con otro archivo MP3 o M4A.");
    medio.preload = "metadata";
    medio.src = url;
  });
}
