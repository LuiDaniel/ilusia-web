import { $, api, crearCelular, escapar, mostrarError, parteDeRuta, precio } from "./comun.js";

const TIPOS = {
  texto: ["lapiz", "Texto corto"], texto_largo: ["mensaje", "Texto largo"], foto: ["foto", "Desde tu celular"], audio: ["nota", "Desde tu celular"],
  fecha: ["fecha", "Día, mes y año"], hora: ["hora", "Hora"], color: ["color", "A tu gusto"], enlace: ["enlace", "Link"], whatsapp: ["llamar", "Número de WhatsApp"],
};
const slug = encodeURIComponent(parteDeRuta(1));
try {
  const p = await api("GET", `/tienda/productos/${slug}`);
  document.title = `${p.nombre} · Diluzes`;
  $("nombre").textContent = $("nombre-barra").textContent = p.nombre;
  $("precio").textContent = $("precio-barra").textContent = precio(p.precio);
  $("descripcion").textContent = p.descripcion;
  $("descripcion").hidden = !p.descripcion;
  document.querySelectorAll("[data-crear]").forEach((a) => { a.href = `/crear/${slug}`; });
  const demo = `/api/tienda/productos/${slug}/demo`;
  $("demo").href = demo;
  $("campos").innerHTML = p.campos.map((c) => `<li>${icono(TIPOS[c.tipo][0])}${escapar(c.etiqueta)} <span>${TIPOS[c.tipo][1]}</span></li>`).join("");
  $("campos").parentElement.hidden = !p.campos.length;
  $("contenido").hidden = false;
  $("contenido").classList.toggle("en-grande", p.orientacion === "horizontal");
  const vista = crearCelular($("vista"));
  vista.orientar(p.orientacion);
  vista.direccion(demo);
} catch (e) {
  mostrarError($("alerta"), e);
}
