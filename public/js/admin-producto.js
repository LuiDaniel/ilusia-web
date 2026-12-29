import { $, api, avisar, crearVista, ErrorApi, escapar, linkCopiable, mostrarError, ocupado, parteDeRuta, preguntar } from "./comun.js";
import { NOMBRE_ESTADO } from "./admin.js";
import { GRUPOS } from "./categorias.js";
import { deArrastre, deInput, preparar } from "./carpeta.js";
import { leerFicha } from "./ficha.js";
import { reducir } from "./foto.js";
import { MOMENTOS, conMomento, delReino, enMomento } from "./momentos.js";

const TIPOS = { texto: "Texto corto", texto_largo: "Texto largo", fecha: "Fecha", hora: "Hora", foto: "Foto", audio: "Música", color: "Color", enlace: "Enlace", whatsapp: "WhatsApp" };
const ICONO_TIPO = { texto: "lapiz", texto_largo: "mensaje", fecha: "fecha", hora: "hora", foto: "foto", audio: "nota", color: "color", enlace: "enlace", whatsapp: "llamar" };
const DATOS = ["nombre", "slug", "descripcion"];
let ruta = `/admin/productos/${encodeURIComponent(parteDeRuta(2))}`; // "nuevo" mientras no se crea
const vista = crearVista($("vista"), { conTamanos: true });

let p; // lo último que respondió el servidor
let campos = []; // copia que se edita en pantalla
let datosCambiados = false;
let camposCambiados = false;
const abiertos = new Set(); // campos desplegados

function pintarCambios() {
  const si = datosCambiados || camposCambiados;
  $("barra-guardar").toggleAttribute("data-cambios", si);
  const texto = si ? "Cambios sin guardar" : "Todo guardado";
  if ($("guardado").textContent !== texto) $("guardado").textContent = texto;
}

const peso = (b) => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace(".", ",")} MB`);

/* ---------- Categorías: se marcan de la lista fija ---------- */

const MAXIMO = 8;
$("grupos").innerHTML = GRUPOS.map((g) => `<div role="group" aria-label="${g.titulo}"><p>${g.titulo}</p><div>${g.categorias
  .map(([nombre, dibujo, tono]) => `<label data-tono="${tono}"><input type="checkbox" value="${nombre}"><span>${icono(dibujo)}${nombre}</span></label>`).join("")}</div></div>`).join("");
const casillas = [...$("grupos").querySelectorAll("input")];
// Con "Medieval" marcada salen los momentos de El Reino por su nombre. No se guardan aparte: marcan y desmarcan sus categorías.
$("grupos").firstElementChild.insertAdjacentHTML("beforeend", `<div id="momentos" role="group" aria-labelledby="momentos-titulo" hidden><p id="momentos-titulo">¿En qué momentos sale?</p><div>${MOMENTOS
  .map((m) => `<label><input type="checkbox" value="${m.id}"><span>${m.nombre}</span></label>`).join("")}</div><p class="nota" id="momentos-ayuda" role="status"></p></div>`);
const casillasMomento = [...$("momentos").querySelectorAll("input")];
const leerCategorias = () => casillas.filter((x) => x.checked).map((x) => x.value);
function marcarCategorias(lista = leerCategorias()) {
  for (const x of casillas) { x.checked = lista.includes(x.value); x.disabled = lista.length >= MAXIMO && !x.checked; }
  $("categorias-ayuda").textContent = lista.length >= MAXIMO ? `Ya marcaste ${MAXIMO}, el máximo. Quita una para poner otra.` : `Marca hasta ${MAXIMO}. Llevas ${lista.length}.`;
  const producto = { categorias: lista };
  $("momentos").hidden = !delReino(producto);
  casillasMomento.forEach((x, i) => { x.checked = enMomento(producto, MOMENTOS[i]); x.disabled = lista.length >= MAXIMO && !x.checked; });
  $("momentos-ayuda").textContent = casillasMomento.some((x) => x.checked) ? "Cada momento marca su categoría en la lista de abajo." : "Elige al menos uno para que salga en su carta del reino.";
}
$("grupos").addEventListener("change", (e) => {
  const i = casillasMomento.indexOf(e.target);
  marcarCategorias(i < 0 ? undefined : conMomento(leerCategorias(), MOMENTOS[i], e.target.checked));
});

/* ---------- Pintar ---------- */

/** Pone en el formulario los datos que vengan. */
function llenar(d) {
  for (const c of DATOS) if (c in d) $(c).value = d[c];
  if ("precio" in d) $("precio").value = d.precio === null ? "" : (d.precio / 100).toFixed(2);
  if (d.categorias) marcarCategorias(d.categorias);
  if ("solo_link" in d) $("solo-link").checked = d.solo_link;
  if (d.orientacion) {
    $("orientacion").querySelector(`[value="${d.orientacion}"]`).checked = true;
    vista.orientar(d.orientacion);
  }
}

function recibir(nuevo, { datos = false, conCampos = false } = {}) {
  p = nuevo;
  if (datos) {
    llenar(p);
    datosCambiados = false;
  }
  if (conCampos) {
    campos = structuredClone(p.campos);
    camposCambiados = false;
    pintarCampos();
  }
  $("titulo").textContent = p.nombre;
  document.title = `${p.nombre} · Diluzes`;
  $("estado").textContent = NOMBRE_ESTADO[p.estado];
  $("estado").className = `estado ${p.estado}`;
  $("cambiar").textContent = { borrador: "Publicar", publicado: "Ocultar", oculto: "Publicar", archivado: "Restaurar" }[p.estado];
  // El turquesa marca el paso que toca: publicar, o guardar si ya está publicado.
  $("cambiar").classList.toggle("claro", p.estado === "publicado");
  $("guardar").classList.toggle("claro", p.estado !== "publicado");
  $("archivar").hidden = p.estado === "archivado";
  $("slug-muestra").textContent = p.slug;
  $("link-privado").hidden = !(p.solo_link && p.estado === "publicado");
  $("link-privado").innerHTML = linkCopiable(`${location.origin}/p/${p.slug}`, "Link para enviar al cliente");
  $("faltan").hidden = !p.faltantes.length || p.estado === "archivado";
  $("faltan").innerHTML = `<strong>Para publicarlo</strong><ul>${[["Precio", p.precio !== null], ["Portada", p.portada], ["Archivo index.html", p.version_actual !== null]]
    .map(([t, listo]) => `<li class="${listo ? "listo" : ""}">${icono(listo ? "listo" : "mas")}${t}<span class="oculto">${listo ? ": listo" : ": falta"}</span></li>`).join("")}</ul>`;
  $("portada-actual").hidden = $("portada-cambiar").hidden = !p.portada;
  if (p.portada) $("portada-actual").src = p.portada;
  $("version").textContent = p.version_actual ? `Versión ${p.version_actual}. Cada cambio crea otra; lo ya vendido conserva la suya.` : "";
  $("archivos").innerHTML = p.archivos.map((a) => `<li>${icono("archivo")}<span>${escapar(a.nombre)}</span><span class="suave chico">${peso(a.tam)}</span>
    ${a.nombre === "index.html" ? "" : `<button class="enlace" type="button" data-quitar="${escapar(a.nombre)}" aria-label="Quitar ${escapar(a.nombre)}">Quitar</button>`}</li>`).join("");
  const cuantos = p.archivos.length;
  $("total").hidden = !cuantos;
  $("total").innerHTML = `<b>${cuantos === 1 ? "1 archivo" : `${cuantos} archivos`}, ${peso(p.archivos.reduce((s, a) => s + a.tam, 0))} en total</b> <span class="suave chico">(máximo 40 MB)</span>`;
  const hay = p.version_actual !== null;
  $("sin-vista").hidden = hay;
  $("vista").hidden = $("vista-ayuda").hidden = !hay;
  pintarCambios();
}
const actualizarVista = () => { if (p.version_actual) vista.direccion(`/api${ruta}/vista?${Date.now()}`); };

function ejemplo(c, i) {
  const comun = `id="ejemplo-${i}" data-prop="ejemplo"`;
  if (c.tipo === "texto_largo") return `<textarea ${comun} maxlength="${c.limite}">${escapar(c.ejemplo)}</textarea>`;
  const tipo = { fecha: "date", hora: "time", color: "color", enlace: "url", whatsapp: "tel" }[c.tipo] ?? "text";
  return `<input ${comun} type="${tipo}" value="${escapar(c.ejemplo)}" ${c.tipo === "texto" ? `maxlength="${c.limite}"` : ""}>`;
}

/** Un audio puede recibir la canción del cliente o sonar siempre igual. */
const opcionesDeAudio = (c, i) => `<label class="casilla"><input type="checkbox" data-prop="recibe" ${c.recibe ? "checked" : ""}> El cliente puede subir su canción</label>
  <div class="campo"><label for="ejemplo-${i}">Canción por defecto</label><select id="ejemplo-${i}" data-prop="ejemplo"><option value="">Ninguna</option>${p.archivos
    .filter((a) => /\.(mp3|m4a)$/i.test(a.nombre)).map((a) => `<option ${a.nombre === c.ejemplo ? "selected" : ""}>${escapar(a.nombre)}</option>`).join("")}</select>
  <p class="suave chico">Suena en la demo, y en el regalo si el cliente no sube la suya. Para agregar otra, súbela en los archivos.</p></div>`;
const resumenDeCampo = (c) => TIPOS[c.tipo] + (c.recibe === false ? ", siempre la misma" : c.obligatorio ? "" : ", opcional");

function pintarCampos() {
  $("campos-ayuda").textContent = !p.version_actual ? "Aparecerán al subir un index.html con marcas como {{nombre}}."
    : campos.length ? "El cliente los verá en este orden. Toca uno para ajustarlo."
    : "Este index.html no tiene marcas como {{nombre}}: todos recibirán la misma página.";
  $("campos").innerHTML = campos.map((c, i) => {
    const abierto = abiertos.has(c.nombre);
    return `<fieldset class="config" data-i="${i}">
    <legend class="oculto">Campo ${c.nombre}</legend>
    <div class="config-cabeza">
      <button class="abrir" type="button" aria-expanded="${abierto}" aria-controls="cuerpo-${i}">${icono(ICONO_TIPO[c.tipo])}
        <span><b>${escapar(c.etiqueta)}</b><span class="suave chico">${resumenDeCampo(c)}</span></span>${icono("abrir")}</button>
      <button class="redondo" type="button" data-mover="-1" aria-label="Subir ${c.nombre}" ${i === 0 ? "disabled" : ""}>${icono("arriba")}</button>
      <button class="redondo" type="button" data-mover="1" aria-label="Bajar ${c.nombre}" ${i === campos.length - 1 ? "disabled" : ""}>${icono("abajo")}</button></div>
    <div class="config-cuerpo" id="cuerpo-${i}" ${abierto ? "" : "hidden"}>
      <p class="suave chico">En tu página es <code>{{${c.nombre}}}</code></p>
      <div class="dos">
      <div class="campo"><label for="etiqueta-${i}">Cómo lo ve el cliente</label><input id="etiqueta-${i}" data-prop="etiqueta" maxlength="60" value="${escapar(c.etiqueta)}"></div>
      <div class="campo"><label for="tipo-${i}">Tipo</label><select id="tipo-${i}" data-prop="tipo">${Object.entries(TIPOS).map(([v, t]) => `<option value="${v}" ${v === c.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      ${["foto", "audio"].includes(c.tipo) ? "" : `<div class="campo"><label for="ejemplo-${i}">Ejemplo para la demo</label>${ejemplo(c, i)}</div>`}
      ${c.limite === null ? "" : `<div class="campo"><label for="limite-${i}">Máximo de caracteres</label><input id="limite-${i}" data-prop="limite" type="number" min="1" max="5000" value="${c.limite}"></div>`}
      </div>
      ${c.tipo === "audio" ? opcionesDeAudio(c, i) : ""}
      <label class="casilla" ${c.recibe === false ? "hidden" : ""}><input type="checkbox" data-prop="obligatorio" ${c.obligatorio ? "checked" : ""}> Es obligatorio</label></div></fieldset>`;
  }).join("");
}

/* ---------- Guardar ---------- */

const leerOrientacion = () => $("orientacion").querySelector(":checked").value;
$("orientacion").addEventListener("change", () => { datosCambiados = true; pintarCambios(); vista.orientar(leerOrientacion()); });

function leerPrecio() {
  const t = $("precio").value.trim().replace(",", ".");
  if (!t) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) throw new ErrorApi(400, { mensaje: "Escribe el precio solo con números, por ejemplo 25 o 25.50." });
  return Math.round(Number(t) * 100);
}

async function guardar() {
  if (datosCambiados) {
    const json = { ...Object.fromEntries(DATOS.map((c) => [c, $(c).value.trim()])), categorias: leerCategorias(), precio: leerPrecio(), orientacion: leerOrientacion(), solo_link: $("solo-link").checked };
    recibir(await api("PATCH", ruta, { json }), { datos: true });
  }
  if (camposCambiados) recibir(await api("PUT", `${ruta}/campos`, { json: campos }), { conCampos: true });
  actualizarVista();
}
async function cambiarEstado(estado) {
  recibir(await api("POST", `${ruta}/estado`, { json: { estado } }));
  avisar({ publicado: p.solo_link ? "Ya se puede abrir con su link" : "Ya está en la tienda", oculto: "Ya no se ve en la tienda", archivado: "Producto archivado", borrador: "Restaurado como borrador" }[estado]);
}

$("guardar").addEventListener("click", () => ocupado($("guardar"), $("alerta"), async () => { await guardar(); avisar("Guardado"); }));
$("cambiar").addEventListener("click", () => ocupado($("cambiar"), $("alerta"), async () => {
  await guardar();
  await cambiarEstado({ borrador: "publicado", publicado: "oculto", oculto: "publicado", archivado: "borrador" }[p.estado]);
}));
$("archivar").addEventListener("click", () => ocupado($("archivar"), $("alerta"), () => cambiarEstado("archivado")));
$("borrar").addEventListener("click", async () => {
  const si = await preguntar({ titulo: `¿Borrar “${p.nombre}”?`, texto: "Se borrarán también sus archivos. No se puede deshacer.", boton: "Borrar producto", peligro: true });
  if (si === null) return;
  ocupado($("borrar"), $("alerta"), async () => {
    await api("DELETE", ruta);
    datosCambiados = camposCambiados = false;
    location.replace("/admin/productos");
  });
});

/* ---------- Portada y archivos ---------- */

const PESO_PORTADA = 500 * 1024;

async function subirPortada(archivo) {
  // WhatsApp no muestra imágenes muy pesadas al compartir. Si no se puede leer, el servidor explica por qué.
  const ligera = archivo.type === "image/jpeg" && archivo.size <= PESO_PORTADA;
  const cuerpo = ligera ? archivo : await reducir(archivo, { maximo: PESO_PORTADA }).catch(() => archivo);
  recibir(await api("PUT", `${ruta}/portada`, { cuerpo }));
}
$("portada").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  await ocupado(e.target, $("alerta"), async () => { await subirPortada(archivo); avisar("Portada guardada"); });
  e.target.value = "";
});

const LEIBLES = ["index.html", "campos.json"]; // el servidor los lee: viajan en el formulario

/** Revisa todo, pregunta si los campos cambian, sube los archivos de a tres y crea la versión. Devuelve false si se canceló. */
async function nuevaVersion({ archivos = [], quitar = [], omitidos = [] }) {
  const formulario = (subidos) => {
    const f = new FormData();
    for (const a of archivos) if (LEIBLES.includes(a.nombre)) f.append("archivos", a.archivo, a.nombre);
    if (subidos.length) f.append("subidos", JSON.stringify(subidos));
    for (const n of quitar) f.append("quitar", n);
    return f;
  };
  const sueltos = archivos.filter((a) => !LEIBLES.includes(a.nombre));
  const lista = sueltos.map(({ nombre, archivo }) => ({ nombre, tam: archivo.size }));
  const { diferencias: d } = await api("POST", `${ruta}/versiones?simular=1`, { cuerpo: formulario(lista) });
  if (p.campos.length && (d.agregados.length || d.quitados.length)) {
    const texto = [d.agregados.length && `Se agregan: ${d.agregados.join(", ")}.`, d.quitados.length && `Se quitan: ${d.quitados.join(", ")}.`].filter(Boolean).join(" ");
    if ((await preguntar({ titulo: "Los campos cambian", texto, boton: "Subir de todos modos" })) === null) return false;
  }
  let hechos = 0;
  const pendientes = lista.map((_, i) => i);
  const contar = () => { if (sueltos.length) $("avance").textContent = `Subiendo ${hechos} de ${sueltos.length} archivos…`; };
  const turno = async () => {
    for (let i; (i = pendientes.shift()) !== undefined;) {
      const { nombre, archivo } = sueltos[i];
      try {
        lista[i].id = (await api("POST", `${ruta}/archivos?nombre=${encodeURIComponent(nombre)}`, { cuerpo: archivo })).id;
      } catch (e) {
        pendientes.length = 0; // los demás turnos ya no siguen
        throw e;
      }
      hechos++;
      contar();
    }
  };
  contar();
  await Promise.all([turno(), turno(), turno()]);
  // Guarda antes la configuración pendiente, para no perderla.
  if (camposCambiados) recibir(await api("PUT", `${ruta}/campos`, { json: campos }), { conCampos: true });
  const nuevo = await api("POST", `${ruta}/versiones`, { cuerpo: formulario(lista) });
  // La música nueva se muestra abierta, para decidir de una vez si el cliente puede poner la suya.
  for (const c of nuevo.campos) if (c.tipo === "audio" && d.agregados.includes(c.nombre)) abiertos.add(c.nombre);
  recibir(nuevo, { conCampos: true });
  $("omitidos").hidden = !omitidos.length;
  $("omitidos").textContent = `No se subieron, porque Diluzes no usa ese tipo de archivo: ${omitidos.slice(0, 8).join(", ")}${omitidos.length > 8 ? ` y ${omitidos.length - 8} más` : ""}.`;
  actualizarVista();
  avisar(`Versión ${p.version_actual} guardada`);
  return true;
}

/** Ordena lo elegido y lee su ficha.json. Si algo está mal, avisa antes de subir nada. */
async function abrirCarpeta(elegidos, actuales) {
  let carpeta;
  try { carpeta = preparar(elegidos, actuales); } catch (e) { throw new ErrorApi(400, { mensaje: e.message }); }
  const { datos, errores } = carpeta.ficha ? leerFicha(await carpeta.ficha.text()) : { datos: {}, errores: [] };
  if (errores.length) throw new ErrorApi(400, { mensaje: "No se subió nada. Corrige ficha.json y vuelve a intentar.", detalles: errores });
  return { ...carpeta, datos };
}

const ROTULOS = { nombre: "nombre", descripcion: "descripción", precio: "precio", categorias: "categorías", orientacion: "cómo se mira" };

/**
 * Llena el formulario con los datos de la ficha; se guardan con el botón de siempre.
 * Lo que ya tenía otro valor solo se cambia si la persona acepta. La dirección no se toca: rompería los links compartidos.
 */
async function usarFicha(datos) {
  let precioActual;
  try { precioActual = leerPrecio(); } catch { precioActual = NaN; }
  const actual = { nombre: $("nombre").value.trim(), descripcion: $("descripcion").value.trim(), precio: precioActual, categorias: leerCategorias(), orientacion: leerOrientacion() };
  const comparable = (v) => JSON.stringify(Array.isArray(v) ? [...v].sort() : v);
  const vacio = (v) => v === null || v.length === 0;
  const distintos = Object.keys(ROTULOS).filter((c) => c in datos && comparable(datos[c]) !== comparable(actual[c]));
  const ocupados = distintos.filter((c) => !vacio(actual[c]));
  const todos = !ocupados.length || (await preguntar({
    titulo: "¿Usar los datos de la carpeta?", boton: "Usar los de la carpeta",
    texto: `Su ficha.json trae otros datos en: ${ocupados.map((c) => ROTULOS[c]).join(", ")}. Si cancelas, se queda lo que ya tienes en el panel.`,
  })) !== null;
  const usar = todos ? distintos : distintos.filter((c) => !ocupados.includes(c));
  if (!usar.length) return;
  llenar(Object.fromEntries(usar.map((c) => [c, datos[c]])));
  datosCambiados = true;
  pintarCambios();
  avisar("Datos llenados. Revísalos y guarda");
}

let subiendo = false;
async function recibirArchivos(leer) {
  if (subiendo) return;
  subiendo = true;
  $("zona-archivos").toggleAttribute("data-subiendo", true);
  $("subir").disabled = $("subir-sueltos").disabled = true;
  mostrarError($("alerta-archivos"), null);
  try {
    const elegidos = await leer();
    if (!elegidos.length) return;
    const { datos, portada, ...carpeta } = await abrirCarpeta(elegidos, p.archivos.map((a) => a.nombre));
    if (carpeta.archivos.length && !(await nuevaVersion(carpeta))) return;
    await usarFicha(datos);
    if (portada && !p.portada) await subirPortada(portada);
  } catch (e) {
    mostrarError($("alerta-archivos"), e);
  } finally {
    subiendo = false;
    $("zona-archivos").toggleAttribute("data-subiendo", false);
    $("subir").disabled = $("subir-sueltos").disabled = false;
    $("subir").value = $("subir-sueltos").value = "";
    $("avance").textContent = "";
  }
}

/** `alRecibir` obtiene una función que entrega los archivos elegidos o arrastrados. */
function crearZona(zona, entradas, alRecibir) {
  for (const x of entradas) x.addEventListener("change", () => alRecibir(async () => deInput(x)));
  zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.toggleAttribute("data-encima", true); });
  zona.addEventListener("dragleave", (e) => { if (!zona.contains(e.relatedTarget)) zona.toggleAttribute("data-encima", false); });
  zona.addEventListener("drop", (e) => {
    e.preventDefault();
    zona.toggleAttribute("data-encima", false);
    const leidos = deArrastre(e.dataTransfer);
    alRecibir(() => leidos);
  });
}
crearZona($("zona-archivos"), [$("subir"), $("subir-sueltos")], recibirArchivos);
$("archivos").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-quitar]");
  if (boton) ocupado(boton, $("alerta-archivos"), () => nuevaVersion({ quitar: [boton.dataset.quitar] }));
});

/* ---------- Edición de campos ---------- */

const EJEMPLOS = { fecha: () => new Date().toISOString().slice(0, 10), hora: () => "20:00", color: () => "#6b1d4a", enlace: () => "https://example.com", whatsapp: () => "51900000000", foto: () => "", audio: () => "" };
$("campos").addEventListener("input", (e) => {
  const c = campos[e.target.closest("[data-i]").dataset.i];
  const prop = e.target.dataset.prop;
  camposCambiados = true;
  pintarCambios();
  if (prop === "obligatorio") c.obligatorio = e.target.checked;
  else if (prop === "recibe") {
    c.recibe = e.target.checked;
    e.target.closest(".config-cuerpo").querySelector('[data-prop="obligatorio"]').closest("label").hidden = !c.recibe;
  }
  else if (prop === "limite") c.limite = Math.min(5000, Math.max(1, Math.trunc(Number(e.target.value)) || 1));
  else c[prop] = e.target.value;
  if (prop === "tipo") {
    c.ejemplo = EJEMPLOS[c.tipo]?.() ?? c.etiqueta;
    c.recibe = c.tipo === "audio" ? true : undefined;
    c.limite = c.tipo === "texto" ? 60 : c.tipo === "texto_largo" ? 300 : null;
    const foco = e.target.id;
    pintarCampos();
    $(foco).focus();
  }
});
$("campos").addEventListener("change", (e) => {
  if (["limite", "obligatorio", "etiqueta", "recibe"].includes(e.target.dataset.prop)) actualizarCabeza(e.target.closest("[data-i]"));
  if (e.target.dataset.prop === "limite") e.target.value = campos[e.target.closest("[data-i]").dataset.i].limite;
});
/* Solo cambia el resumen: volver a pintar todo quitaría el foco de donde se está escribiendo. */
function actualizarCabeza(fila) {
  const c = campos[fila.dataset.i];
  fila.querySelector(".abrir b").textContent = c.etiqueta;
  fila.querySelector(".abrir .suave").textContent = resumenDeCampo(c);
}
$("campos").addEventListener("click", (e) => {
  const boton = e.target.closest(".abrir");
  if (!boton) return;
  const { nombre } = campos[boton.closest("[data-i]").dataset.i];
  const abrir = !abiertos.delete(nombre);
  if (abrir) abiertos.add(nombre);
  boton.setAttribute("aria-expanded", abrir);
  $(boton.getAttribute("aria-controls")).hidden = !abrir;
});
$("campos").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-mover]");
  if (!boton) return;
  const i = Number(boton.closest("[data-i]").dataset.i);
  const j = i + Number(boton.dataset.mover);
  [campos[i], campos[j]] = [campos[j], campos[i]];
  camposCambiados = true;
  pintarCambios();
  pintarCampos();
  const fila = $("campos").querySelector(`[data-i="${j}"]`);
  (fila.querySelector(`[data-mover="${boton.dataset.mover}"]:enabled`) ?? fila.querySelector("[data-mover]:enabled")).focus();
});

for (const c of [...DATOS, "categorias", "precio", "solo-link"]) $(c).addEventListener("input", () => { datosCambiados = true; pintarCambios(); });
$("slug").addEventListener("input", () => { $("slug-muestra").textContent = $("slug").value; });
addEventListener("beforeunload", (e) => { if (datosCambiados || camposCambiados || subiendo) e.preventDefault(); });

/* ---------- Empezar ---------- */

function mostrar(producto) {
  recibir(producto, { datos: true, conCampos: true });
  $("nuevo").hidden = true;
  $("contenido").hidden = false;
  actualizarVista();
}

async function crear(datos) {
  const producto = await api("POST", "/admin/productos", { json: datos }).catch((e) => {
    if (e.codigo === "slug_repetido") e.message += " Si es el mismo producto, ábrelo desde la lista y sube ahí la carpeta.";
    throw e;
  });
  ruta = `/admin/productos/${producto.id}`;
  history.replaceState(null, "", ruta);
  mostrar(producto);
}

/** Sin ficha.json, el nombre sale de la carpeta: "nuestra-cancion" pasa a "Nuestra cancion". */
function nombreDeCarpeta(elegidos) {
  const partes = elegidos[0].ruta.split("/");
  const nombre = partes.length > 1 && partes[0] !== "pagina" ? partes[0].replace(/[-_]+/g, " ").trim().slice(0, 60) : "";
  return nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1) : "Producto nuevo";
}

if (parteDeRuta(2) === "nuevo") {
  document.title = "Producto nuevo · Diluzes";
  $("nuevo").hidden = false;
  crearZona($("zona-nuevo"), [$("subir-nuevo")], (leer) => ocupado($("subir-nuevo"), $("alerta"), async () => {
    const elegidos = await leer();
    if (!elegidos.length) return;
    try {
      const { datos, archivos } = await abrirCarpeta(elegidos, []);
      if (!archivos.some((a) => a.nombre === "index.html")) throw new ErrorApi(400, { mensaje: "Elige la carpeta del producto, con su index.html." });
      await crear({ nombre: nombreDeCarpeta(elegidos), ...datos });
    } finally {
      $("subir-nuevo").value = "";
    }
    await recibirArchivos(async () => elegidos);
  }));
  $("a-mano").addEventListener("submit", (e) => {
    e.preventDefault();
    ocupado($("crear"), $("alerta"), () => crear({ nombre: $("nombre-nuevo").value.trim() }));
  });
} else {
  try {
    mostrar(await api("GET", ruta));
  } catch (e) {
    mostrarError($("alerta"), e);
  }
}
