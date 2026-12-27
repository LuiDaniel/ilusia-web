import { $, api, escapar, fecha, mostrarError } from "./comun.js";
import { soloFecha } from "./hoja-reclamo.js";
import "./admin.js";

const fila = (r) => `<li><div><a href="/admin/reclamos/${r.id}">${escapar(r.nombre)}</a>
    <p class="suave chico">${r.tipo === "queja" ? "Queja" : "Reclamo"} del ${fecha(r.creado_en)}</p></div>
  <code>${r.numero}</code><span class="estado ${r.respondido_en ? "pagado" : "pendiente"}">${r.respondido_en ? "Respondido" : `Hasta el ${soloFecha(r.responder_hasta)}`}</span></li>`;

async function cargar() {
  try {
    const { reclamos } = await api("GET", "/admin/reclamos");
    mostrarError($("alerta"), null);
    const faltan = reclamos.filter((r) => !r.respondido_en).length;
    $("cuantos").textContent = faltan ? `${faltan} por responder` : reclamos.length ? "Todo respondido" : "";
    $("lista").innerHTML = reclamos.length ? `<ul class="filas de-reclamos">${reclamos.map(fila).join("")}</ul>`
      : `<div class="vacio"><h2>Todavía no hay reclamos</h2><p>Si un cliente registra uno, aparecerá aquí con la fecha límite para responderle.</p></div>`;
  } catch (e) { mostrarError($("alerta"), e); }
}
addEventListener("pageshow", cargar);
