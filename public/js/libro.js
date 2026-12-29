import { $, api, ocupado } from "./comun.js";
import { hojaEnTexto, pintarHoja, soloFecha } from "./hoja-reclamo.js";
import { crearTelefono } from "./telefono.js";
import "./legal.js";

const form = $("formulario");
const telefono = crearTelefono($("telefono"));
const campo = (nombre) => form.elements[nombre];
const primero = (nombre) => (campo(nombre) instanceof RadioNodeList ? campo(nombre)[0] : campo(nombre));

// Cada campo tiene debajo un lugar para su error, unido a él para los lectores de pantalla.
for (const p of form.querySelectorAll("[data-error]")) {
  p.className = "error";
  p.id = `error-${p.dataset.error}`;
  const el = campo(p.dataset.error);
  for (const x of el instanceof RadioNodeList ? el : [el]) x.setAttribute("aria-describedby", p.id);
}
function errorEn(nombre, texto) {
  const p = $(`error-${nombre}`);
  if (!p) return;
  p.textContent = texto;
  const el = campo(nombre);
  for (const x of el instanceof RadioNodeList ? el : [el]) if (texto) x.setAttribute("aria-invalid", "true"); else x.removeAttribute("aria-invalid");
}
form.addEventListener("input", (e) => { if (e.target.name) errorEn(e.target.name, ""); });

const mostrarApoderado = () => { $("apoderado").hidden = !campo("menor").checked; };
campo("menor").addEventListener("change", mostrarApoderado);
mostrarApoderado(); // el navegador puede recordar la casilla al volver

form.addEventListener("submit", (e) => {
  e.preventDefault();
  ocupado($("enviar"), $("alerta"), async () => {
    const json = Object.fromEntries(new FormData(form));
    for (const n of ["menor", "copia", "conforme"]) json[n] = campo(n).checked;
    if (json.telefono.trim()) json.telefono = `+${telefono.valor}`;
    for (const p of form.querySelectorAll("[data-error]")) errorEn(p.dataset.error, "");
    try {
      constancia(await api("POST", "/libro", { json }));
    } catch (error) {
      for (const [n, t] of Object.entries(error.campos ?? {})) errorEn(n, t);
      const mal = [...form.querySelectorAll("[data-error]")].find((p) => p.textContent);
      if (mal) setTimeout(() => { // después de mostrar el aviso, que también mueve la página
        const el = primero(mal.dataset.error);
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "center" });
      });
      throw error;
    }
  });
});

function constancia(r) {
  $("registro").hidden = true;
  $("listo").hidden = false;
  $("listo-texto").textContent = `Tu número es ${r.numero}. Te responderemos a ${r.correo} a más tardar el ${soloFecha(r.responder_hasta)}.`
    + (r.copia ? " También te enviaremos ahí una copia." : "");
  $("hoja").innerHTML = pintarHoja(r);
  $("copiar").dataset.copiar = hojaEnTexto(r);
  document.title = `Hoja de Reclamación ${r.numero} · Diluzes`; // es el nombre del PDF al guardarlo
  scrollTo({ top: 0, behavior: "instant" });
  $("listo-titulo").focus();
}
$("imprimir").addEventListener("click", () => print());
