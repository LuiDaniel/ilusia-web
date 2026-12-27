import { $, api, avisar, crearCelular, ErrorApi, escapar, fecha, linkCopiable, mostrarError, ocupado, parteDeRuta, precio, quitarAviso, whatsapp } from "./comun.js";
import { NEGOCIO } from "./config.js";
import { crearFormulario } from "./formulario.js";
import { crearHoja } from "./hoja.js";
import { recordarPedido } from "./mis-pedidos.js";

const ruta = `/editar/${encodeURIComponent(parteDeRuta(1))}`;
const clave = location.hash.slice(1);
const vista = crearCelular($("vista"), { conGrande: true });
let formulario;
let cambiado = false;

function guardarLink(r, recordado) {
  const texto = `Mi pedido ${r.pedido} en Ilusia (${r.producto}). Con este link lo veo y lo edito, es solo para mí: ${location.href}`;
  return `<section class="bloque"><h2>No pierdas tu pedido</h2>
  <p>${recordado ? 'Si te sales, lo encuentras en <a href="/mis-pedidos">Mis pedidos</a>, en este mismo dispositivo. ' : ""}Para abrirlo desde cualquier otro, guarda este link. Es secreto: no se lo envíes a quien recibirá el regalo.</p>
  <div><a class="boton claro" target="_blank" rel="noopener" href="${escapar(whatsapp(texto, r.contacto))}">Guardar en mi WhatsApp</a></div>
  ${linkCopiable(location.href, "Link para editar")}</section>`;
}

/** Yape y Plin con su botón para copiar. Si comparten número, van juntos. */
function numerosDePago() {
  const cifras = (n) => String(n ?? "").replace(/\D/g, "").replace(/^51(?=9\d{8}$)/, "");
  const yape = cifras(NEGOCIO.yape), plin = cifras(NEGOCIO.plin);
  const lista = yape && yape === plin ? [["Yape o Plin", yape]] : [["Yape", yape], ["Plin", plin]].filter(([, n]) => n);
  if (!lista.length) return "";
  return `<ul class="pagos">${lista.map(([nombre, n]) => `<li><span>${nombre}</span><b>${n.replace(/(\d{3})(?=\d)/g, "$1 ")}</b>
    <button class="boton claro" type="button" data-copiar="${n}" aria-label="Copiar el número de ${nombre}">Copiar</button></li>`).join("")}</ul>
    ${NEGOCIO.titular ? `<p>A nombre de <strong>${escapar(NEGOCIO.titular)}</strong></p>` : ""}`;
}

function pagar(r) {
  const mensaje = `Hola, hice el pedido ${r.pedido} (${r.producto}) y quiero enviar mi comprobante de pago.`;
  return `<section class="bloque"><h2>Falta el pago</h2>
    <div><p class="suave">Tu código de pedido</p><p class="codigo">${escapar(r.pedido)}</p></div>
    <p class="precio">Total: ${precio(r.precio)}</p>
    ${numerosDePago()}
    ${NEGOCIO.datosDePago ? `<p style="white-space:pre-line">${escapar(NEGOCIO.datosDePago)}</p>` : ""}
    ${NEGOCIO.qr ? `<img class="qr" src="${escapar(NEGOCIO.qr)}" alt="Código QR para pagar">` : ""}
    ${NEGOCIO.whatsapp ? `<p>Cuando pagues, envíanos la captura con tu código. Cuando lo confirmemos, aquí aparecerá el link para compartir.</p>
      <div><a class="boton" target="_blank" rel="noopener" href="${escapar(whatsapp(mensaje, NEGOCIO.whatsapp))}">Enviar comprobante</a></div>`
      : `<p>Te escribiremos por WhatsApp para coordinar el pago. Cuando lo confirmemos, aquí aparecerá el link para compartir.</p>`}</section>`;
}

const listo = (r) => `<section class="bloque"><h2>Este es el link para compartir</h2>${linkCopiable(r.link, "Link para compartir")}
  <div class="botones"><a class="boton" target="_blank" rel="noopener" href="${escapar(whatsapp(`Tengo algo para ti: ${r.link}`))}">Enviar por WhatsApp</a>
  <a class="boton claro" target="_blank" rel="noopener" href="${escapar(r.link)}">Abrir</a></div>
  <p class="suave">Disponible hasta el ${fecha(r.vence_en)}.</p></section>`;

const actualizarVista = async () => vista.html(await api("GET", `${ruta}/vista`, { clave }));

try {
  const r = await api("GET", ruta, { clave });
  $("titulo").textContent = r.estado === "pagado" ? "Tu regalo está listo" : r.estado === "rechazado" ? "No pudimos confirmar tu pago" : "Recibimos tu pedido";
  const recordado = recordarPedido({ codigo: parteDeRuta(1), clave, pedido: r.pedido, producto: r.producto });
  $("resumen").innerHTML = (r.link ? listo(r) : pagar(r)) + guardarLink(r, recordado);
  formulario = crearFormulario($("campos"), r.campos, r.datos, () => { cambiado = true; });
  $("formulario").hidden = !r.campos.length;
  $("resumen-barra").textContent = r.producto;
  vista.orientar(r.orientacion);
  $("contenido").hidden = false;
  crearHoja();
  await actualizarVista();
} catch (e) {
  mostrarError($("alerta-carga"), e);
}

$("formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const faltantes = formulario.faltantes();
  formulario.mostrarErrores(faltantes);
  if (Object.keys(faltantes).length) return;
  ocupado($("guardar"), $("alerta"), async () => {
    if (formulario.preparando) throw new ErrorApi(0, { mensaje: "Espera un momento: estamos preparando tu archivo." });
    if (formulario.conCancion) avisar("Subiendo tu canción. No cierres esta página", { fijo: true });
    try {
      formulario.guardado((await api("PUT", ruta, { clave, cuerpo: formulario.datosParaEnviar() })).datos);
    } catch (error) {
      quitarAviso();
      formulario.mostrarErrores(error.campos ?? {});
      throw error;
    }
    cambiado = false;
    avisar("Cambios guardados");
    await actualizarVista();
  });
});
addEventListener("beforeunload", (e) => { if (cambiado) e.preventDefault(); });
addEventListener("hashchange", () => location.reload());
