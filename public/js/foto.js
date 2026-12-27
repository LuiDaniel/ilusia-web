/** Reduce una foto y, al volver a dibujarla, elimina la ubicación que guardan los celulares. */
export async function reducir(archivo, { lado = 1600, maximo = 2 * 1024 * 1024 } = {}) {
  const imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  for (const calidad of [0.85, 0.6, 0.35]) {
    const blob = await new Promise((listo) => lienzo.toBlob(listo, "image/jpeg", calidad));
    if (blob && blob.size <= maximo) return blob;
  }
  throw new Error("muy pesada");
}
