// Pone tus datos de config.js en las páginas legales. La línea que se queda sin dato no se muestra.
import { NEGOCIO } from "./config.js";
import { whatsapp } from "./comun.js";

for (const el of document.querySelectorAll("[data-negocio]")) {
  const valor = NEGOCIO[el.dataset.negocio];
  if (valor) el.textContent = valor;
  else (el.closest("[data-linea]") ?? el).hidden = true;
}
for (const a of document.querySelectorAll("[data-escribir]")) {
  if (NEGOCIO.whatsapp) a.href = whatsapp(a.dataset.escribir, NEGOCIO.whatsapp);
}
for (const a of document.querySelectorAll("[data-correo]")) {
  if (NEGOCIO.correo) a.href = `mailto:${NEGOCIO.correo}`;
}
