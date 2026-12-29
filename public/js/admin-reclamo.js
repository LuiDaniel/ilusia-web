import { $, api, avisar, escapar, mostrarError, ocupado, parteDeRuta, preguntar, whatsapp } from "./comun.js";
import { contarPendientes } from "./admin.js";
import { hojaEnTexto, pintarHoja, soloFecha } from "./hoja-reclamo.js";

const ruta = `/admin/reclamos/${encodeURIComponent(parteDeRuta(2))}`;
let r;

const correo = (asunto, cuerpo) => `mailto:${encodeURIComponent(r.correo)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
const enlace = (clase, url, texto) => `<a class="boton ${clase}" href="${escapar(url)}" ${url.startsWith("mailto:") ? "" : 'target="_blank" rel="noopener"'}>${texto}</a>`;

function pintar(nuevo) {
  r = nuevo;
  $("titulo").textContent = `Hoja ${r.numero}`;
  document.title = `Hoja ${r.numero} · Diluzes`;
  $("estado").textContent = r.respondido_en ? "Respondido" : "Por responder";
  $("estado").className = `estado ${r.respondido_en ? "pagado" : "pendiente"}`;
  $("hoja").innerHTML = pintarHoja(r);
  $("copia").hidden = !r.copia;
  $("copia-enviar").innerHTML = enlace("claro", correo(`Copia de tu Hoja de Reclamación ${r.numero}`, hojaEnTexto(r)), `${icono("sobre")}Enviarle su copia`);
  $("responder").hidden = Boolean(r.respondido_en);
  $("enviar-respuesta").hidden = !r.respondido_en;
  if (!r.respondido_en) {
    $("plazo").textContent = `Tienes hasta el ${soloFecha(r.responder_hasta)}. Son 15 días hábiles y la ley no permite pasarse.`;
    return;
  }
  const mensaje = `Hola ${r.nombre}:\n\nRespondemos a tu ${r.tipo} N.º ${r.numero}.\n\n${r.respuesta}\n\nDiluzes`;
  $("botones-respuesta").innerHTML = enlace("", correo(`Respuesta a tu ${r.tipo} ${r.numero}`, mensaje), `${icono("sobre")}Enviar por correo`)
    + enlace("claro", whatsapp(mensaje, r.telefono), `${icono("mensaje")}Avisar por WhatsApp`)
    + `<button class="boton claro" type="button" data-copiar="${escapar(mensaje)}">Copiar respuesta</button>`;
}

$("responder").addEventListener("submit", (e) => {
  e.preventDefault();
  ocupado($("guardar"), $("alerta"), async () => {
    const respuesta = $("respuesta").value.trim();
    if (respuesta && (await preguntar({ titulo: "¿Guardar esta respuesta?", texto: "Quedará escrita en la hoja y no se podrá cambiar.", boton: "Guardar respuesta" })) === null) return;
    pintar(await api("POST", `${ruta}/responder`, { json: { respuesta } }));
    avisar("Respuesta guardada");
    contarPendientes();
  });
});
$("imprimir").addEventListener("click", () => print());

try {
  pintar(await api("GET", ruta));
  $("contenido").hidden = false;
} catch (e) { mostrarError($("alerta"), e); }
