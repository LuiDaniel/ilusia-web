import { dinero, escapar, fecha } from "./comun.js";
import { NEGOCIO } from "./config.js";

const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);
/** "2027-01-15" a "15 ene 2027", sin que la zona horaria la mueva un día. */
export const soloFecha = (dia) => fecha(`${dia}T12:00:00`);

/** La hoja completa, por partes. Sirve para verla, imprimirla y enviarla como texto. */
function partes(r) {
  return [
    ["Proveedor", [["Nombre", NEGOCIO.titular], ["RUC", NEGOCIO.ruc], ["Dirección", NEGOCIO.direccion], ["Tienda", `Diluzes, ${location.host}`]]],
    ["1. Consumidor", [["Nombre", r.nombre], ["Documento", `${r.documento_tipo} ${r.documento}`], ["Domicilio", r.domicilio], ["Teléfono", r.telefono], ["Correo", r.correo],
      ...(r.menor ? [["Madre, padre o apoderado", r.apoderado_nombre], ["Su domicilio", r.apoderado_domicilio], ["Su teléfono", r.apoderado_telefono], ["Su correo", r.apoderado_correo]] : [])]],
    ["2. Lo que contrató", [["Tipo", mayuscula(r.bien)], ["Código de pedido", r.pedido], ["Monto reclamado", r.monto && dinero(Math.round(Number(r.monto) * 100))], ["Descripción", r.descripcion]]],
    [`3. Detalle ${r.tipo === "queja" ? "de la queja" : "del reclamo"}`, [["Tipo", mayuscula(r.tipo)], ["Qué pasó", r.detalle], ["Qué pide", r.solicitud], ["Conformidad", "El consumidor confirmó en la página que los datos de esta hoja son correctos."]]],
    ["4. Respuesta del proveedor", r.respondido_en ? [["Fecha", fecha(r.respondido_en)], ["Respuesta", r.respuesta]] : [["Estado", `Pendiente. Se responderá a más tardar el ${soloFecha(r.responder_hasta)}.`]]],
  ].map(([titulo, datos]) => [titulo, datos.filter(([, v]) => v)]);
}
const NOTAS = [
  "El proveedor debe dar respuesta en un plazo no mayor a quince (15) días hábiles, el cual es improrrogable.",
  "La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una denuncia ante el Indecopi.",
];

export const pintarHoja = (r) => `<article class="hoja-reclamo"><header><h2>Hoja de Reclamación</h2><p><b>N.º ${escapar(r.numero)}</b><span>${fecha(r.creado_en, true)}</span></p></header>
  ${partes(r).map(([titulo, datos]) => `<section><h3>${titulo}</h3><dl>${datos.map(([k, v]) => `<dt>${k}</dt><dd>${escapar(v)}</dd>`).join("")}</dl></section>`).join("")}
  <footer>${NOTAS.map((n) => `<p>${n}</p>`).join("")}</footer></article>`;

export const hojaEnTexto = (r) => [`HOJA DE RECLAMACIÓN N.º ${r.numero}`, fecha(r.creado_en, true),
  ...partes(r).map(([titulo, datos]) => `\n${titulo.toUpperCase()}\n${datos.map(([k, v]) => `${k}: ${v}`).join("\n")}`), `\n${NOTAS.join("\n")}`].join("\n");
