// Servicio VIP: arma el mensaje y lo abre en WhatsApp. Aquí no se guarda nada.
import { $, whatsapp } from "./comun.js";
import { NEGOCIO } from "./config.js";
import { grabarNombre } from "./tarjeta.js";

grabarNombre($("para"));
const hoy = new Date();
$("fecha").min = [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].map((n) => String(n).padStart(2, "0")).join("-");

const PEDIDOS = { ocasion: "Elige una ocasión.", para: "Escribe para quién es.", historia: "Cuéntanos un poco cómo te la imaginas.", cliente: "Escribe tu nombre." };
const elegida = () => $("ocasion").querySelector(":checked")?.value ?? "";
const valor = (id) => (id === "ocasion" ? elegida() : $(id).value.trim());

function marcar(id, error) {
  $(`error-${id}`).textContent = error;
  if (id === "ocasion") return;
  if (error) $(id).setAttribute("aria-invalid", "true"); else $(id).removeAttribute("aria-invalid");
}
for (const id of Object.keys(PEDIDOS)) $(id).addEventListener("input", () => marcar(id, ""));

function mensaje() {
  const [a, m, d] = valor("fecha").split("-").map(Number);
  const fecha = a ? new Date(a, m - 1, d).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }) : "";
  return ["Hola, quiero una página VIP de Diluzes.", "",
    ...[["Soy", valor("cliente")], ["Ocasión", valor("ocasion")], ["Para", valor("para")], ["Fecha", fecha],
      ["Presupuesto", valor("presupuesto") && `${NEGOCIO.moneda} ${valor("presupuesto").replace(/^S\/\.?\s*/i, "")}`]].filter(([, v]) => v).map(([t, v]) => `*${t}:* ${v}`),
    "", "*Mi idea:*", valor("historia")].join("\n");
}

$("formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const faltan = Object.keys(PEDIDOS).filter((id) => !valor(id));
  for (const id of Object.keys(PEDIDOS)) marcar(id, faltan.includes(id) ? PEDIDOS[id] : "");
  if (faltan.length) return (faltan[0] === "ocasion" ? $("ocasion").querySelector("input") : $(faltan[0])).focus();
  const link = whatsapp(mensaje(), NEGOCIO.whatsapp);
  const otra = window.open(link, "_blank");
  if (otra) otra.opener = null; else location.href = link; // si el navegador no deja abrir otra pestaña
  const abrir = Object.assign(document.createElement("a"), { href: link, target: "_blank", rel: "noopener", textContent: "Ábrelo aquí" });
  $("nota").replaceChildren("Tu mensaje está listo: solo falta enviarlo en WhatsApp. ¿No se abrió? ", abrir, ".");
});
