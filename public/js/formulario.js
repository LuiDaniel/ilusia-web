// Formulario del cliente: se dibuja a partir de los campos de cada producto.
import { $, escapar } from "./comun.js";
import { revisarAudio } from "./audio.js";
import { reducir } from "./foto.js";
import { crearTelefono } from "./telefono.js";

const comoDatos = (blob) => new Promise((listo) => {
  const lector = new FileReader();
  lector.onload = () => listo(lector.result);
  lector.readAsDataURL(blob);
});

export function crearFormulario(raiz, campos, datos = {}, alCambiar = () => {}) {
  const fotos = {}; // campo → { blob, url } elegida ahora
  const audios = {}; // igual, para canciones
  const quitadas = new Set();
  const esArchivo = (c) => c.tipo === "foto" || c.tipo === "audio";
  let preparando = 0;
  let enviados = []; // fotos y canciones del último envío
  const idDe = (n) => `campo-${n}`;

  const control = (c) => {
    const id = idDe(c.nombre);
    const comun = `id="${id}" data-campo="${c.nombre}" aria-describedby="error-${id}"`;
    const valor = escapar(datos[c.nombre] ?? "");
    if (c.tipo === "foto") return `<div class="foto"><i ${valor ? "hidden" : ""}>${icono("foto")}</i><img alt="Tu foto" ${valor ? `src="${valor}"` : "hidden"}>
      <div><b>${valor ? "Cambiar la foto" : "Elegir una foto"}</b><span class="suave">JPG o PNG</span></div><input ${comun} type="file" accept="image/*"></div>
      <button class="enlace" type="button" data-quitar="${c.nombre}" ${valor && !c.obligatorio ? "" : "hidden"}>Quitar foto</button>`;
    if (c.tipo === "audio") return `<div class="foto"><i>${icono("nota")}</i>
      <div><b>${valor ? "Cambiar la canción" : "Elegir una canción"}</b><span class="suave" data-archivo>MP3 o M4A, hasta 10 MB</span></div><input ${comun} type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"></div>
      <audio controls preload="none" aria-label="Escuchar la canción" ${valor ? `src="${valor}"` : "hidden"}></audio>
      <p class="ayuda" data-nota hidden>En la vista previa la oirás después de enviarla.</p>
      ${c.ejemplo ? `<p class="ayuda" data-defecto ${valor ? "hidden" : ""}>Si no subes una, suena la de la demo.</p>` : ""}
      <button class="enlace" type="button" data-quitar="${c.nombre}" ${valor && !c.obligatorio ? "" : "hidden"}>Quitar canción</button>`;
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
  const mostrarAudio = (caja, url, archivo = "MP3 o M4A, hasta 10 MB") => {
    const audio = caja.querySelector("audio");
    audio.pause();
    if (url) audio.src = url; else audio.removeAttribute("src");
    audio.hidden = !url;
    caja.querySelector("b").textContent = url ? "Cambiar la canción" : "Elegir una canción";
    caja.querySelector("[data-archivo]").textContent = archivo;
    caja.querySelector("[data-nota]").hidden = !url;
    caja.querySelector("[data-defecto]")?.toggleAttribute("hidden", Boolean(url));
    caja.querySelector("[data-quitar]").hidden = !url;
  };
  const olvidarAudio = (nombre) => { if (audios[nombre]) URL.revokeObjectURL(audios[nombre].url); delete audios[nombre]; };
  const elegirAudio = async (nombre, archivo, input) => {
    const url = URL.createObjectURL(archivo);
    const error = await revisarAudio(archivo, url).catch(() => "No se pudo leer esa canción. Prueba con otro archivo MP3 o M4A.");
    if (error) {
      URL.revokeObjectURL(url);
      input.value = "";
      return ponerError(nombre, error); // se queda la que ya estaba
    }
    olvidarAudio(nombre);
    audios[nombre] = { blob: archivo, url };
    quitadas.delete(nombre);
    mostrarAudio(input.closest(".campo"), url, archivo.name);
    alCambiar();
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
      if (campos.find((c) => c.nombre === nombre).tipo === "audio") return await elegirAudio(nombre, archivo, e.target);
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
    olvidarAudio(nombre);
    quitadas.add(nombre);
    const caja = e.target.closest(".campo");
    if (caja.querySelector("audio")) mostrarAudio(caja, ""); else mostrarFoto(caja, "");
    caja.querySelector("input").value = "";
    caja.querySelector("input").focus();
    alCambiar();
  });

  const tieneArchivo = (n) => Boolean(fotos[n] || audios[n] || (datos[n] && !quitadas.has(n)));
  const textos = () => Object.fromEntries(campos.filter((c) => !esArchivo(c)).map((c) => [c.nombre, telefonos[c.nombre]?.valor ?? $(idDe(c.nombre)).value]));
  return {
    textos,
    get preparando() { return preparando > 0; },
    get conCancion() { return Object.keys(audios).length > 0; },
    fotos: () => Object.fromEntries(Object.entries(fotos).map(([n, f]) => [n, f.url])),
    datosParaEnviar() {
      const f = new FormData();
      enviados = [...Object.values(fotos), ...Object.values(audios)];
      f.append("datos", JSON.stringify(textos()));
      for (const [n, { blob }] of Object.entries(fotos)) f.append(`foto:${n}`, blob, "foto.jpg");
      for (const [n, { blob }] of Object.entries(audios)) f.append(`audio:${n}`, blob, "cancion");
      for (const n of quitadas) f.append("quitar", n);
      return f;
    },
    /** Tras guardar: `nuevos` son los datos del servidor. Lo ya subido no se vuelve a enviar con el siguiente cambio. */
    guardado(nuevos) {
      datos = nuevos;
      quitadas.clear();
      for (const lista of [fotos, audios]) for (const [n, x] of Object.entries(lista)) if (enviados.includes(x)) delete lista[n];
      raiz.querySelectorAll("[data-nota]").forEach((el) => { el.hidden = true; });
    },
    /** Lo obligatorio que falta y los WhatsApp mal escritos, para señalarlo todo junto antes de enviar. El servidor lo vuelve a revisar. */
    faltantes() {
      const t = textos();
      const malos = Object.entries(telefonos).filter(([, x]) => x.error).map(([n, x]) => [n, x.error]);
      return Object.fromEntries([...campos.filter((c) => c.obligatorio && !(esArchivo(c) ? tieneArchivo(c.nombre) : t[c.nombre].trim()))
        .map((c) => [c.nombre, { foto: "Sube una foto.", audio: "Sube una canción." }[c.tipo] ?? "Completa este dato."]), ...malos]);
    },
    mostrarErrores(errores) {
      for (const c of campos) ponerError(c.nombre, errores[c.nombre] ?? "");
      const primero = campos.find((c) => errores[c.nombre]);
      if (primero) $(idDe(primero.nombre)).focus();
    },
  };
}
