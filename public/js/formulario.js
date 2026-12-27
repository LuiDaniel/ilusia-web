// Formulario del cliente: se dibuja a partir de los campos de cada producto.
import { $, escapar } from "./comun.js";
import { crearTelefono } from "./telefono.js";

const LADO = 1600;
const MAXIMO = 2 * 1024 * 1024;

/** Reduce la foto y, al volver a dibujarla, elimina la ubicación que guardan los celulares. */
async function reducir(archivo) {
  const imagen = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  const ctx = lienzo.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  for (const calidad of [0.85, 0.6, 0.35]) {
    const blob = await new Promise((listo) => lienzo.toBlob(listo, "image/jpeg", calidad));
    if (blob && blob.size <= MAXIMO) return blob;
  }
  throw new Error("muy pesada");
}
const comoDatos = (blob) => new Promise((listo) => {
  const lector = new FileReader();
  lector.onload = () => listo(lector.result);
  lector.readAsDataURL(blob);
});

export function crearFormulario(raiz, campos, datos = {}, alCambiar = () => {}) {
  const fotos = {}; // campo → { blob, url } elegida ahora
  const quitadas = new Set();
  let preparando = 0;
  const idDe = (n) => `campo-${n}`;

  const control = (c) => {
    const id = idDe(c.nombre);
    const comun = `id="${id}" data-campo="${c.nombre}" aria-describedby="error-${id}"`;
    const valor = escapar(datos[c.nombre] ?? "");
    if (c.tipo === "foto") return `<div class="foto"><i ${valor ? "hidden" : ""}>${icono("foto")}</i><img alt="Tu foto" ${valor ? `src="${valor}"` : "hidden"}>
      <div><b>${valor ? "Cambiar la foto" : "Elegir una foto"}</b><span class="suave">JPG o PNG</span></div><input ${comun} type="file" accept="image/*"></div>
      <button class="enlace" type="button" data-quitar="${c.nombre}" ${valor && !c.obligatorio ? "" : "hidden"}>Quitar foto</button>`;
    if (c.tipo === "texto_largo") return `<textarea ${comun} maxlength="${c.limite}" placeholder="${c.ejemplo ? `Ej.: ${escapar(c.ejemplo)}` : ""}">${valor}</textarea>
      <p class="ayuda" data-cuenta></p>`;
    if (c.tipo === "color") return `<input ${comun} type="color" value="${valor || escapar(c.ejemplo)}">`;
    if (c.tipo === "whatsapp") return `<input ${comun} type="tel" maxlength="25" autocomplete="off">`;
    const tipo = { fecha: "date", hora: "time", enlace: "url" }[c.tipo] ?? "text";
    return `<input ${comun} type="${tipo}" value="${valor}" ${c.limite ? `maxlength="${c.limite}"` : ""}
      ${tipo === "text" || tipo === "url" ? `placeholder="${c.ejemplo ? `Ej.: ${escapar(c.ejemplo)}` : ""}"` : ""} autocomplete="off">`;
  };
  raiz.innerHTML = campos.map((c) => `<div class="campo"><label for="${idDe(c.nombre)}">${escapar(c.etiqueta)}${c.obligatorio ? "" : " <span>(opcional)</span>"}</label>
    ${control(c)}<p class="error" id="error-${idDe(c.nombre)}"></p></div>`).join("") || `<p class="suave">Este regalo no necesita datos.</p>`;

  const telefonos = Object.fromEntries(campos.filter((c) => c.tipo === "whatsapp").map((c) => [c.nombre, crearTelefono($(idDe(c.nombre)), datos[c.nombre])]));

  const mostrarFoto = (caja, url) => {
    const img = caja.querySelector("img");
    if (url) img.src = url;
    img.hidden = !url;
    caja.querySelector("i").hidden = Boolean(url);
    caja.querySelector("b").textContent = url ? "Cambiar la foto" : "Elegir una foto";
    caja.querySelector("[data-quitar]").hidden = !url;
  };
  const contar = (el) => {
    const cuenta = el.closest(".campo").querySelector("[data-cuenta]");
    if (cuenta) cuenta.textContent = `${el.value.length} de ${el.maxLength} caracteres`;
  };
  raiz.querySelectorAll("textarea").forEach(contar);

  const ponerError = (nombre, texto) => {
    const el = $(idDe(nombre));
    if (!el) return;
    $(`error-${idDe(nombre)}`).textContent = texto;
    if (texto) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  };

  raiz.addEventListener("input", (e) => {
    const nombre = e.target.dataset.campo;
    if (!nombre || e.target.type === "file") return;
    contar(e.target);
    ponerError(nombre, "");
    alCambiar();
  });
  raiz.addEventListener("change", async (e) => {
    const nombre = e.target.dataset.campo;
    const archivo = e.target.type === "file" && e.target.files[0];
    if (!archivo) return;
    ponerError(nombre, "");
    preparando++;
    try {
      const blob = await reducir(archivo);
      fotos[nombre] = { blob, url: await comoDatos(blob) };
      quitadas.delete(nombre);
      mostrarFoto(e.target.closest(".campo"), fotos[nombre].url);
      alCambiar();
    } catch {
      e.target.value = "";
      ponerError(nombre, "No se pudo leer esa imagen. Prueba con una foto JPG o PNG.");
    } finally {
      preparando--;
    }
  });
  raiz.addEventListener("click", (e) => {
    const nombre = e.target.dataset.quitar;
    if (!nombre) return;
    delete fotos[nombre];
    quitadas.add(nombre);
    const caja = e.target.closest(".campo");
    mostrarFoto(caja, "");
    caja.querySelector("input").value = "";
    caja.querySelector("input").focus();
    alCambiar();
  });

  const tieneFoto = (n) => Boolean(fotos[n] || (datos[n] && !quitadas.has(n)));
  const textos = () => Object.fromEntries(campos.filter((c) => c.tipo !== "foto").map((c) => [c.nombre, telefonos[c.nombre]?.valor ?? $(idDe(c.nombre)).value]));
  return {
    textos,
    get preparando() { return preparando > 0; },
    fotos: () => Object.fromEntries(Object.entries(fotos).map(([n, f]) => [n, f.url])),
    datosParaEnviar() {
      const f = new FormData();
      f.append("datos", JSON.stringify(textos()));
      for (const [n, { blob }] of Object.entries(fotos)) f.append(`foto:${n}`, blob, "foto.jpg");
      for (const n of quitadas) f.append("quitar", n);
      return f;
    },
    /** Lo obligatorio que falta y los WhatsApp mal escritos, para señalarlo todo junto antes de enviar. El servidor lo vuelve a revisar. */
    faltantes() {
      const t = textos();
      const malos = Object.entries(telefonos).filter(([, x]) => x.error).map(([n, x]) => [n, x.error]);
      return Object.fromEntries([...campos.filter((c) => c.obligatorio && !(c.tipo === "foto" ? tieneFoto(c.nombre) : t[c.nombre].trim()))
        .map((c) => [c.nombre, c.tipo === "foto" ? "Sube una foto." : "Completa este dato."]), ...malos]);
    },
    mostrarErrores(errores) {
      for (const c of campos) ponerError(c.nombre, errores[c.nombre] ?? "");
      const primero = campos.find((c) => errores[c.nombre]);
      if (primero) $(idDe(primero.nombre)).focus();
    },
  };
}
