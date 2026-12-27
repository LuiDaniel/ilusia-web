import { $, api, avisar, crearVista, ErrorApi, escapar, mostrarError, ocupado, parteDeRuta, preguntar } from "./comun.js";
import { NOMBRE_ESTADO } from "./admin.js";
import { GRUPOS } from "./categorias.js";
import { deArrastre, deInput, preparar } from "./carpeta.js";

const TIPOS = { texto: "Texto corto", texto_largo: "Texto largo", fecha: "Fecha", hora: "Hora", foto: "Foto", color: "Color", enlace: "Enlace", whatsapp: "WhatsApp" };
const ICONO_TIPO = { texto: "lapiz", texto_largo: "mensaje", fecha: "fecha", hora: "hora", foto: "foto", color: "color", enlace: "enlace", whatsapp: "llamar" };
const DATOS = ["nombre", "slug", "descripcion"];
const id = encodeURIComponent(parteDeRuta(2));
const ruta = `/admin/productos/${id}`;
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
const leerCategorias = () => casillas.filter((x) => x.checked).map((x) => x.value);
function marcarCategorias(lista = leerCategorias()) {
  for (const x of casillas) { x.checked = lista.includes(x.value); x.disabled = lista.length >= MAXIMO && !x.checked; }
  $("categorias-ayuda").textContent = lista.length >= MAXIMO ? `Ya marcaste ${MAXIMO}, el máximo. Quita una para poner otra.` : `Marca hasta ${MAXIMO}. Llevas ${lista.length}.`;
}
$("grupos").addEventListener("change", () => marcarCategorias());

/* ---------- Pintar ---------- */

function recibir(nuevo, { datos = false, conCampos = false } = {}) {
  p = nuevo;
  if (datos) {
    for (const c of DATOS) $(c).value = p[c];
    $("precio").value = p.precio === null ? "" : (p.precio / 100).toFixed(2);
    marcarCategorias(p.categorias);
    $("orientacion").querySelector(`[value="${p.orientacion}"]`).checked = true;
    vista.orientar(p.orientacion);
    datosCambiados = false;
  }
  if (conCampos) {
    campos = structuredClone(p.campos);
    camposCambiados = false;
    pintarCampos();
  }
  $("titulo").textContent = p.nombre;
  document.title = `${p.nombre} · Ilusia`;
  $("estado").textContent = NOMBRE_ESTADO[p.estado];
  $("estado").className = `estado ${p.estado}`;
  $("cambiar").textContent = { borrador: "Publicar", publicado: "Ocultar", oculto: "Publicar", archivado: "Restaurar" }[p.estado];
  // El turquesa marca el paso que toca: publicar, o guardar si ya está publicado.
  $("cambiar").classList.toggle("claro", p.estado === "publicado");
  $("guardar").classList.toggle("claro", p.estado !== "publicado");
  $("archivar").hidden = p.estado === "archivado";
  $("slug-muestra").textContent = p.slug;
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
        <span><b>${escapar(c.etiqueta)}</b><span class="suave chico">${TIPOS[c.tipo]}${c.obligatorio ? "" : ", opcional"}</span></span>${icono("abrir")}</button>
      <button class="redondo" type="button" data-mover="-1" aria-label="Subir ${c.nombre}" ${i === 0 ? "disabled" : ""}>${icono("arriba")}</button>
      <button class="redondo" type="button" data-mover="1" aria-label="Bajar ${c.nombre}" ${i === campos.length - 1 ? "disabled" : ""}>${icono("abajo")}</button></div>
    <div class="config-cuerpo" id="cuerpo-${i}" ${abierto ? "" : "hidden"}>
      <p class="suave chico">En tu página es <code>{{${c.nombre}}}</code></p>
      <div class="dos">
      <div class="campo"><label for="etiqueta-${i}">Cómo lo ve el cliente</label><input id="etiqueta-${i}" data-prop="etiqueta" maxlength="60" value="${escapar(c.etiqueta)}"></div>
      <div class="campo"><label for="tipo-${i}">Tipo</label><select id="tipo-${i}" data-prop="tipo">${Object.entries(TIPOS).map(([v, t]) => `<option value="${v}" ${v === c.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></div>
      ${c.tipo === "foto" ? "" : `<div class="campo"><label for="ejemplo-${i}">Ejemplo para la demo</label>${ejemplo(c, i)}</div>`}
      ${c.limite === null ? "" : `<div class="campo"><label for="limite-${i}">Máximo de caracteres</label><input id="limite-${i}" data-prop="limite" type="number" min="1" max="5000" value="${c.limite}"></div>`}
      </div>
      <label class="casilla"><input type="checkbox" data-prop="obligatorio" ${c.obligatorio ? "checked" : ""}> Es obligatorio</label></div></fieldset>`;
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
    const json = { ...Object.fromEntries(DATOS.map((c) => [c, $(c).value.trim()])), categorias: leerCategorias(), precio: leerPrecio(), orientacion: leerOrientacion() };
    recibir(await api("PATCH", ruta, { json }), { datos: true });
  }
  if (camposCambiados) recibir(await api("PUT", `${ruta}/campos`, { json: campos }), { conCampos: true });
  actualizarVista();
}
async function cambiarEstado(estado) {
  recibir(await api("POST", `${ruta}/estado`, { json: { estado } }));
  avisar({ publicado: "Ya está en la tienda", oculto: "Ya no se ve en la tienda", archivado: "Producto archivado", borrador: "Restaurado como borrador" }[estado]);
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

$("portada").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  await ocupado(e.target, $("alerta"), async () => {
    recibir(await api("PUT", `${ruta}/portada`, { cuerpo: archivo }));
    avisar("Portada guardada");
  });
  e.target.value = "";
});

const LEIBLES = ["index.html", "campos.json"]; // el servidor los lee: viajan en el formulario

/** Revisa todo, pregunta si los campos cambian, sube los archivos de a tres y crea la versión. */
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
    if ((await preguntar({ titulo: "Los campos cambian", texto, boton: "Subir de todos modos" })) === null) return;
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
  recibir(await api("POST", `${ruta}/versiones`, { cuerpo: formulario(lista) }), { conCampos: true });
  $("omitidos").hidden = !omitidos.length;
  $("omitidos").textContent = `No se subieron, porque Ilusia no usa ese tipo de archivo: ${omitidos.slice(0, 8).join(", ")}${omitidos.length > 8 ? ` y ${omitidos.length - 8} más` : ""}.`;
  actualizarVista();
  avisar(`Versión ${p.version_actual} guardada`);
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
    let listo;
    try { listo = preparar(elegidos, p.archivos.map((a) => a.nombre)); } catch (e) { throw new ErrorApi(400, { mensaje: e.message }); }
    await nuevaVersion(listo);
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
for (const id of ["subir", "subir-sueltos"]) $(id).addEventListener("change", (e) => recibirArchivos(async () => deInput(e.target)));
$("zona-archivos").addEventListener("dragover", (e) => { e.preventDefault(); $("zona-archivos").toggleAttribute("data-encima", true); });
$("zona-archivos").addEventListener("dragleave", (e) => { if (!$("zona-archivos").contains(e.relatedTarget)) $("zona-archivos").toggleAttribute("data-encima", false); });
$("zona-archivos").addEventListener("drop", (e) => {
  e.preventDefault();
  $("zona-archivos").toggleAttribute("data-encima", false);
  const leidos = deArrastre(e.dataTransfer);
  recibirArchivos(() => leidos);
});
$("archivos").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-quitar]");
  if (boton) ocupado(boton, $("alerta-archivos"), () => nuevaVersion({ quitar: [boton.dataset.quitar] }));
});

/* ---------- Edición de campos ---------- */

const EJEMPLOS = { fecha: () => new Date().toISOString().slice(0, 10), hora: () => "20:00", color: () => "#6b1d4a", enlace: () => "https://example.com", whatsapp: () => "51900000000", foto: () => "" };
$("campos").addEventListener("input", (e) => {
  const c = campos[e.target.closest("[data-i]").dataset.i];
  const prop = e.target.dataset.prop;
  camposCambiados = true;
  pintarCambios();
  if (prop === "obligatorio") c.obligatorio = e.target.checked;
  else if (prop === "limite") c.limite = Math.min(5000, Math.max(1, Math.trunc(Number(e.target.value)) || 1));
  else c[prop] = e.target.value;
  if (prop === "tipo") {
    c.ejemplo = EJEMPLOS[c.tipo]?.() ?? c.etiqueta;
    c.limite = c.tipo === "texto" ? 60 : c.tipo === "texto_largo" ? 300 : null;
    const foco = e.target.id;
    pintarCampos();
    $(foco).focus();
  }
});
$("campos").addEventListener("change", (e) => {
  if (["limite", "obligatorio", "etiqueta"].includes(e.target.dataset.prop)) actualizarCabeza(e.target.closest("[data-i]"));
  if (e.target.dataset.prop === "limite") e.target.value = campos[e.target.closest("[data-i]").dataset.i].limite;
});
/* Solo cambia el resumen: volver a pintar todo quitaría el foco de donde se está escribiendo. */
function actualizarCabeza(fila) {
  const c = campos[fila.dataset.i];
  fila.querySelector(".abrir b").textContent = c.etiqueta;
  fila.querySelector(".abrir .suave").textContent = TIPOS[c.tipo] + (c.obligatorio ? "" : ", opcional");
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

for (const c of [...DATOS, "categorias", "precio"]) $(c).addEventListener("input", () => { datosCambiados = true; pintarCambios(); });
$("slug").addEventListener("input", () => { $("slug-muestra").textContent = $("slug").value; });
addEventListener("beforeunload", (e) => { if (datosCambiados || camposCambiados || subiendo) e.preventDefault(); });

try {
  recibir(await api("GET", ruta), { datos: true, conCampos: true });
  $("contenido").hidden = false;
  actualizarVista();
} catch (e) {
  mostrarError($("alerta"), e);
}
