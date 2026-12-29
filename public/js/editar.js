import { $, api, avisar, crearCelular, ErrorApi, escapar, fecha, linkCopiable, mostrarError, ocupado, parteDeRuta, precio, quitarAviso, whatsapp } from "./comun.js";
import { NEGOCIO } from "./config.js";
import { crearFormulario } from "./formulario.js";
import { crearHoja } from "./hoja.js";
import { leerPedidos, recordarPedido } from "./mis-pedidos.js";

const ruta = `/editar/${encodeURIComponent(parteDeRuta(1))}`;
// Al volver de Mercado Pago el link viene sin su clave: la recuerda este navegador.
const vuelta = new URLSearchParams(location.search).get("status");
const clave = location.hash.slice(1) || leerPedidos().find((p) => p.codigo === parteDeRuta(1))?.clave || "";
if (clave && (vuelta || !location.hash)) history.replaceState(null, "", `${location.pathname}#${clave}`);
const vista = crearCelular($("vista"), { conGrande: true });
let formulario;
let cambiado = false;

function guardarLink(r, recordado) {
  const texto = `Mi pedido ${r.pedido} en Diluzes (${r.producto}). Con este link lo veo y lo edito, es solo para mí: ${location.href}`;
  return `<section class="bloque"><h2>No pierdas tu pedido</h2>
  <p>${recordado ? 'Si te sales, lo encuentras en <a href="/mis-pedidos">Mis pedidos</a>, en este mismo dispositivo. ' : ""}Para abrirlo desde cualquier otro, guarda este link. Es secreto: no se lo envíes a quien recibirá el regalo.</p>
  <div><a class="boton claro" target="_blank" rel="noopener" href="${escapar(whatsapp(texto, r.contacto))}">Guardar en mi WhatsApp</a></div>
  ${linkCopiable(location.href, "Link para editar")}</section>`;
}

const conTarjeta = `<form class="medio" id="tarjeta" novalidate><h3>Con tarjeta</h3>
  <div class="campo"><label for="correo">Tu correo</label><input id="correo" type="email" maxlength="128" autocomplete="email" inputmode="email" aria-describedby="correo-ayuda alerta-tarjeta">
    <p class="ayuda" id="correo-ayuda">Lo pide Mercado Pago. Ahí escribes tu tarjeta; nosotros no la vemos.</p></div>
  <div class="alerta" id="alerta-tarjeta" role="alert" hidden></div>
  <div><button class="boton claro"><svg class="ico" aria-hidden="true"><use href="#i-pago"/></svg>Pagar con tarjeta</button></div>
  <p class="suave">Tu link se activa apenas se aprueba el pago.</p></form>`;

/** Con el QR (se sube en el panel) el cliente paga de una vez. No se muestra ningún número de teléfono. */
function conQr(r) {
  const escribir = (texto) => escapar(whatsapp(`Hola, ${texto} mi pedido ${r.pedido} (${r.producto}). Total: ${precio(r.precio)}.`, NEGOCIO.whatsapp));
  const externo = 'target="_blank" rel="noopener"';
  return `<div class="medio">${r.tarjeta ? "<h3>Con Yape o Plin</h3>" : ""}
    <div class="con-qr"><img src="${escapar(r.yape)}" alt="Código QR de Yape para pagar tu pedido">
      <ol><li><b>Escanea el QR</b> con Yape o Plin.</li><li><b>Paga ${precio(r.precio)}.</b></li><li><b>Envíanos la captura</b> por WhatsApp para activar tu link.</li></ol></div>
    <div class="botones">${NEGOCIO.whatsapp ? `<a class="boton" ${externo} href="${escribir("ya pagué con Yape o Plin")}">${icono("mensaje")}Ya pagué, enviar captura</a>` : ""}
      <a class="boton claro" id="guardar-qr" download="qr-yape-diluzes.${r.yape.split(".").pop()}" href="${escapar(r.yape)}">${icono("bajar")}Guardar QR</a></div>
    <p class="suave">¿Estás en el mismo celular? Guarda el QR y ábrelo desde tu app de pago. ${NEGOCIO.whatsapp ? `Si no te deja, <a ${externo} href="${escribir("necesito ayuda para pagar con Yape o Plin")}">escríbenos</a> y te ayudamos.` : ""}</p></div>`;
}

/** Sin QR, Yape y Plin se coordinan por WhatsApp: ahí se le dice al cliente a dónde pagar. */
function conYape(r) {
  if (r.yape) return conQr(r);
  if (!NEGOCIO.whatsapp) return "<p>Te escribiremos por WhatsApp para coordinar el pago.</p>";
  const mensaje = `Hola, quiero pagar con Yape o Plin mi pedido ${r.pedido} (${r.producto}). Total: ${precio(r.precio)}.`;
  return `<div class="medio">${r.tarjeta ? "<h3>Con Yape o Plin</h3>" : ""}<p>Escríbenos por WhatsApp y te decimos a dónde pagar. El mensaje ya lleva tu código.</p>
    <div><a class="boton" target="_blank" rel="noopener" href="${escapar(whatsapp(mensaje, NEGOCIO.whatsapp))}">${icono("mensaje")}Pagar con Yape o Plin</a></div>
    <p class="suave">Cuando confirmemos tu pago, aquí aparecerá el link para compartir.</p></div>`;
}

function pagar(r) {
  const enRevision = r.cobro === "revision";
  return `<section class="bloque"><h2>${enRevision ? "Estamos esperando tu pago" : "Falta el pago"}</h2>
    <div><p class="suave">Tu código de pedido</p><p class="codigo">${escapar(r.pedido)}</p></div>
    <p class="precio">Total: ${precio(r.precio)}</p>
    ${enRevision ? "<p>Mercado Pago está revisando tu pago con tarjeta. No pagues de nuevo: cuando lo apruebe, aquí aparecerá el link para compartir.</p>"
      : (r.cobro === "fallo" ? '<p class="alerta">Tu pago con tarjeta no se aprobó. Prueba con otra tarjeta o paga con Yape o Plin.</p>' : "")
        + conYape(r) + (r.tarjeta ? conTarjeta : "")}</section>`;
}

const listo = (r) => `<section class="bloque"><h2>Este es el link para compartir</h2>${linkCopiable(r.link, "Link para compartir")}
  <div class="botones"><a class="boton" target="_blank" rel="noopener" href="${escapar(whatsapp(`Tengo algo para ti: ${r.link}`))}">Enviar por WhatsApp</a>
  <a class="boton claro" target="_blank" rel="noopener" href="${escapar(r.link)}">Abrir</a></div>
  <p class="suave">Disponible hasta el ${fecha(r.vence_en)}.</p></section>`;

const actualizarVista = async () => vista.html(await api("GET", `${ruta}/vista`, { clave }));

try {
  if (vuelta && !clave) throw new ErrorApi(0, { mensaje: "Para ver tu regalo, abre el link secreto que guardaste al hacer el pedido. Si no lo tienes, escríbenos por WhatsApp y te damos otro." });
  let r = await api("GET", ruta, { clave });
  // Mercado Pago puede tardar unos segundos en registrar un pago que ya aprobó.
  for (let i = 0; vuelta === "approved" && !r.link && i < 5; i++) {
    avisar("Confirmando tu pago…", { fijo: true });
    await new Promise((listo) => setTimeout(listo, 3000));
    r = await api("GET", ruta, { clave });
  }
  if (vuelta === "approved") quitarAviso();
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

$("resumen").addEventListener("submit", (e) => {
  e.preventDefault();
  ocupado(e.target.querySelector("button"), $("alerta-tarjeta"), async () => {
    const { url } = await api("POST", `${ruta}/tarjeta`, { clave, json: { correo: $("correo").value } });
    location.assign(url);
  });
});
/** En iPhone, "descargar" lo manda a Archivos; compartirlo sí ofrece guardarlo en Fotos, donde lo buscan las apps de pago. */
$("resumen").addEventListener("click", async (e) => {
  const enlace = e.target.closest("#guardar-qr");
  if (!enlace || !/iPhone|iPad/.test(navigator.userAgent) || !navigator.canShare) return;
  e.preventDefault();
  try {
    const imagen = await (await fetch(enlace.href)).blob();
    await navigator.share({ files: [new File([imagen], `qr-yape-diluzes.${imagen.type.split("/")[1]}`, { type: imagen.type })] });
  } catch (error) {
    if (error.name !== "AbortError") window.open(enlace.href, "_blank", "noopener"); // ahí se guarda manteniéndolo presionado
  }
});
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
