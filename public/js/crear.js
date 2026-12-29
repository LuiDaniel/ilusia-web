import { $, api, avisar, crearCelular, ErrorApi, mostrarError, ocupado, parteDeRuta, precio, quitarAviso } from "./comun.js";
import { crearFormulario } from "./formulario.js";
import { crearHoja } from "./hoja.js";
import { recordarPedido } from "./mis-pedidos.js";
import { crearTelefono } from "./telefono.js";

const slug = encodeURIComponent(parteDeRuta(1));
const vista = crearCelular($("vista"), { conGrande: true });
let formulario;
let enviado = false;
let tocado = false;

let turno = 0;
async function actualizarVista() {
  const este = ++turno;
  try {
    let html = await api("POST", `/tienda/productos/${slug}/vista`, { json: formulario.textos() });
    if (este !== turno) return;
    // El servidor marca cada foto de ejemplo con #campo; aquí se cambia por la elegida, sin subirla.
    for (const [campo, url] of Object.entries(formulario.fotos())) {
      html = html.replace(new RegExp(`data:image/svg\\+xml,[^"#\\s]*#${campo}(?![a-z0-9_])`, "g"), () => url);
    }
    vista.html(html);
  } catch (e) {
    console.warn("No se pudo actualizar la vista previa", e);
  }
}
let espera;
const alCambiar = () => { tocado = true; clearTimeout(espera); espera = setTimeout(actualizarVista, 500); };

try {
  const p = await api("GET", `/tienda/productos/${slug}`);
  document.title = `Personalizar ${p.nombre} · Diluzes`;
  $("producto").textContent = `${p.nombre}, ${precio(p.precio)}`;
  $("resumen-barra").textContent = p.nombre;
  $("volver").href = `/p/${slug}`;
  if (p.precio === 0) {
    $("enviar").innerHTML = `${icono("regalo")}Crear mi regalo gratis`;
    $("nota-pago").textContent = "No te pediremos ningún pago. En el siguiente paso recibes el link para compartir, y después aún puedes corregir tu regalo.";
  }
  formulario = crearFormulario($("campos"), p.campos, {}, alCambiar);
  vista.orientar(p.orientacion);
  $("contenido").hidden = false;
  crearHoja();
  actualizarVista();
} catch (e) {
  mostrarError($("alerta-carga"), e);
}

const telefono = crearTelefono($("contacto"));
const CONTACTO = { cliente: "Escribe tu nombre.", contacto: "Escribe tu WhatsApp para poder avisarte." };
const errorDeContacto = (id, texto) => {
  $(`error-${id}`).textContent = texto;
  if (texto) $(id).setAttribute("aria-invalid", "true"); else $(id).removeAttribute("aria-invalid");
};
for (const id of Object.keys(CONTACTO)) $(id).addEventListener("input", () => errorDeContacto(id, ""));

function faltaAlgo() {
  const errores = Object.keys(CONTACTO).map((id) => [id, !$(id).value.trim() ? CONTACTO[id] : id === "contacto" ? telefono.error : ""]);
  for (const [id, error] of errores) errorDeContacto(id, error);
  const primero = errores.find(([, error]) => error);
  if (primero) $(primero[0]).focus();
  const faltantes = formulario.faltantes();
  formulario.mostrarErrores(faltantes); // enfoca el primero: queda más arriba que los datos de contacto
  return Boolean(primero) || Object.keys(faltantes).length > 0;
}

$("formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  if (faltaAlgo()) return;
  ocupado($("enviar"), $("alerta"), async () => {
    if (formulario.preparando) throw new ErrorApi(0, { mensaje: "Espera un momento: estamos preparando tu archivo." });
    if (formulario.conCancion) avisar("Subiendo tu canción. No cierres esta página", { fijo: true });
    const cuerpo = formulario.datosParaEnviar();
    cuerpo.append("cliente", $("cliente").value);
    cuerpo.append("contacto", `+${telefono.valor}`);
    try {
      const r = await api("POST", `/tienda/productos/${slug}/pedidos`, { cuerpo });
      enviado = true;
      recordarPedido(r); // antes de cambiar de página: si se sale, ya está guardado
      location.replace(`/editar/${r.codigo}#${r.clave}`);
    } catch (error) {
      quitarAviso();
      formulario.mostrarErrores(error.campos ?? {});
      throw error;
    }
  });
});
addEventListener("beforeunload", (e) => { if (tocado && !enviado) e.preventDefault(); });
