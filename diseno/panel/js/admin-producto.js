import { $, api, avisar, crearVista, ErrorApi, escapar, mostrarError, ocupado, parteDeRuta, preguntar } from "./comun.js";
import { NOMBRE_ESTADO } from "./admin.js";

const TIPOS = { texto: "Texto corto", texto_largo: "Texto largo", fecha: "Fecha", hora: "Hora", foto: "Foto", color: "Color", enlace: "Enlace" };
const ICONO_TIPO = { texto: "lapiz", texto_largo: "mensaje", fecha: "fecha", hora: "hora", foto: "foto", color: "color", enlace: "enlace" };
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

/* ---------- Categorías: texto separado por comas, con atajos a las que ya existen ---------- */

const leerCategorias = () => $("categorias").value.split(",").map((c) => c.trim()).filter(Boolean);
function marcarUsadas() {
  const puestas = leerCategorias();
  $("usadas").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", puestas.includes(b.value)));
}
async function cargarUsadas() {
  const { productos } = await api("GET", "/admin/productos");
  const usadas = [...new Set(productos.flatMap((x) => x.categorias))].sort((a, b) => a.localeCompare(b));
  $("usadas").innerHTML = usadas.map((c) => `<button type="button" value="${escapar(c)}">${escapar(c)}</button>`).join("");
  $("usadas").hidden = !usadas.length;
  marcarUsadas();
}
$("categorias").addEventListener("input", marcarUsadas);
$("usadas").addEventListener("click", (e) => {
  const c = e.target.closest("button")?.value;
  if (!c) return;
  const puestas = leerCategorias();
  $("categorias").value = (puestas.includes(c) ? puestas.filter((x) => x !== c) : [...puestas, c]).join(", ");
  datosCambiados = true;
  pintarCambios();
  marcarUsadas();
});

/* ---------- Pintar ---------- */

function recibir(nuevo, { datos = false, conCampos = false } = {}) {
  p = nuevo;
  if (datos) {
    for (const c of DATOS) $(c).value = p[c];
    $("precio").value = p.precio === null ? "" : (p.precio / 100).toFixed(2).replace(".", ",");
    $("categorias").value = p.categorias.join(", ");
    marcarUsadas();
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
  const hay = p.version_actual !== null;
  $("sin-vista").hidden = hay;
  $("vista").hidden = $("vista-ayuda").hidden = !hay;
  pintarCambios();
}
const actualizarVista = () => { if (p.version_actual) vista.direccion(`/api${ruta}/vista?${Date.now()}`); };

function ejemplo(c, i) {
  const comun = `id="ejemplo-${i}" data-prop="ejemplo"`;
  if (c.tipo === "texto_largo") return `<textarea ${comun} maxlength="${c.limite}">${escapar(c.ejemplo)}</textarea>`;
  const tipo = { fecha: "date", hora: "time", color: "color", enlace: "url" }[c.tipo] ?? "text";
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

function leerPrecio() {
  const t = $("precio").value.trim().replace(",", ".");
  if (!t) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) throw new ErrorApi(400, { mensaje: "Escribe el precio solo con números, por ejemplo 25 o 25,50." });
  return Math.round(Number(t) * 100);
}

async function guardar() {
  if (datosCambiados) {
    const json = { ...Object.fromEntries(DATOS.map((c) => [c, $(c).value.trim()])), categorias: leerCategorias(), precio: leerPrecio() };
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

async function nuevaVersion(formulario) {
  if (p.campos.length) {
    const { diferencias: d } = await api("POST", `${ruta}/versiones?simular=1`, { cuerpo: formulario });
    if (d.agregados.length || d.quitados.length) {
      const texto = [d.agregados.length && `Se agregan: ${d.agregados.join(", ")}.`, d.quitados.length && `Se quitan: ${d.quitados.join(", ")}.`].filter(Boolean).join(" ");
      if ((await preguntar({ titulo: "Los campos cambian", texto, boton: "Subir de todos modos" })) === null) return;
    }
  }
  // Guarda antes la configuración pendiente, para no perderla.
  if (camposCambiados) recibir(await api("PUT", `${ruta}/campos`, { json: campos }), { conCampos: true });
  recibir(await api("POST", `${ruta}/versiones`, { cuerpo: formulario }), { conCampos: true });
  actualizarVista();
  avisar(`Versión ${p.version_actual} guardada`);
}
$("subir").addEventListener("change", async (e) => {
  const f = new FormData();
  for (const a of e.target.files) f.append("archivos", a);
  if (e.target.files.length) await ocupado(e.target, $("alerta-archivos"), () => nuevaVersion(f));
  e.target.value = "";
});
$("archivos").addEventListener("click", (e) => {
  const boton = e.target.closest("[data-quitar]");
  if (!boton) return;
  const f = new FormData();
  f.append("quitar", boton.dataset.quitar);
  ocupado(boton, $("alerta-archivos"), () => nuevaVersion(f));
});

/* ---------- Edición de campos ---------- */

const EJEMPLOS = { fecha: () => new Date().toISOString().slice(0, 10), hora: () => "20:00", color: () => "#6b1d4a", enlace: () => "https://example.com", foto: () => "" };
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
addEventListener("beforeunload", (e) => { if (datosCambiados || camposCambiados) e.preventDefault(); });

try {
  recibir(await api("GET", ruta), { datos: true, conCampos: true });
  $("contenido").hidden = false;
  actualizarVista();
  await cargarUsadas();
} catch (e) {
  mostrarError($("alerta"), e);
}
