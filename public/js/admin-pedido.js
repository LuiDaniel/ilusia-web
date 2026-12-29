import { $, api, avisar, crearVista, escapar, fecha, linkCopiable, mostrarError, ocupado, parteDeRuta, precio, preguntar, whatsapp } from "./comun.js";
import { contarPendientes, NOMBRE_ESTADO } from "./admin.js";

const ruta = `/admin/pedidos/${encodeURIComponent(parteDeRuta(2))}`;
const vista = crearVista($("vista"));
let p;

const filas = (pares) => pares.filter(([, v]) => v).map(([k, v]) => `<dt>${escapar(k)}</dt><dd>${v}</dd>`).join("");
const boton = (accion, texto, clase = "") => `<button class="boton ${clase}" type="button" data-accion="${accion}">${texto}</button>`;

function valor({ nombre, tipo }) {
  const v = p.pagina.datos[nombre];
  if (!v) return '<span class="suave">Sin llenar</span>';
  if (tipo === "foto") return `<a href="${escapar(v)}" target="_blank" rel="noopener"><img src="${escapar(v)}" alt="Foto enviada"></a>`;
  if (tipo === "audio") return `<audio controls preload="none" src="${escapar(v)}" aria-label="Canción enviada"></audio>`;
  return escapar(v);
}

/** Lo que toca hacer con el pedido según su estado. */
function ahora(g, vencida) {
  const externo = (clase, url, texto) => `<a class="boton ${clase}" target="_blank" rel="noopener" href="${escapar(url)}">${texto}</a>`;
  const escribir = externo("claro", whatsapp(`Hola ${p.cliente}, te escribimos de Diluzes por tu pedido ${p.codigo}.`, p.contacto), `${icono("mensaje")}Escribir por WhatsApp`);
  const bloque = (titulo, texto, botones) => `<div><h2>${titulo}</h2><p class="suave">${texto}</p></div><div class="botones">${botones}</div>`;
  if (g && p.estado === "pendiente") return bloque(`¿Ya recibiste ${precio(p.precio)}?`, "Confirma aquí solo Yape y Plin: los pagos con tarjeta se confirman solos. El link del regalo se activa en ese momento.", boton("confirmar", `${icono("listo")}Confirmar pago`) + escribir + boton("rechazar", "Rechazar", "peligro"));
  if (g && p.estado === "rechazado") return bloque("Lo rechazaste", "Si el pago llegó después, todavía puedes confirmarlo.", boton("confirmar", `${icono("listo")}Confirmar pago`) + escribir);
  if (g?.estado === "activa" && !vencida) {
    const mensaje = `Hola ${p.cliente}, tu regalo ya está listo. Este es el link para compartirlo: ${g.link}`;
    return `<div><h2>El regalo está listo</h2><p class="suave">Envíale este link a tu cliente para que lo comparta.</p></div>${linkCopiable(g.link, "Link del regalo")}
      <div class="botones">${externo("", whatsapp(mensaje, p.contacto), `${icono("enviar")}Enviar al cliente`)}${externo("claro", g.link, "Abrir")}</div>`;
  }
  const [titulo, texto] = !g ? ["Este pedido ya terminó", "Su página se borró porque venció o nunca se pagó."]
    : vencida ? ["La página venció", "Puedes renovarla más abajo si tu cliente la quiere de nuevo."]
    : g.estado === "bloqueada" ? ["El link está bloqueado", "Nadie puede abrir el regalo hasta que lo reactives, más abajo."]
    : ["Pedido cancelado", "No hay nada pendiente."];
  return bloque(titulo, texto, escribir);
}

function pintar(nuevo) {
  p = nuevo;
  const g = p.pagina;
  $("titulo").textContent = `Pedido ${p.codigo}`;
  document.title = `Pedido ${p.codigo} · Diluzes`;
  $("estado").textContent = NOMBRE_ESTADO[p.estado];
  $("estado").className = `estado ${p.estado}`;
  $("datos-pedido").innerHTML = filas([
    ["Producto", p.producto_id ? `<a href="/admin/productos/${p.producto_id}">${escapar(p.producto_nombre)}</a>` : escapar(p.producto_nombre)],
    ["Precio", precio(p.precio)], ["Cliente", escapar(p.cliente)], ["WhatsApp", escapar(p.contacto)],
    ["Recibido", fecha(p.creado_en, true)], [NOMBRE_ESTADO[p.estado], p.resuelto_en && fecha(p.resuelto_en, true)], ["Se pagó con", p.pagado_con ? `Tarjeta, en Mercado Pago (${escapar(p.pagado_con)})` : p.estado === "pagado" && p.precio > 0 && "Yape o Plin, confirmado a mano"], ["Nota", escapar(p.nota)],
  ]);
  $("datos-pagina").innerHTML = g ? filas(g.campos.map((c) => [c.etiqueta, valor(c)])) || "<dd>Este producto no tiene campos.</dd>" : "<dd>Los datos ya se borraron.</dd>";

  const vencida = g?.vence_en && Date.parse(g.vence_en) <= Date.now();
  $("ahora").innerHTML = ahora(g, vencida);
  $("pagina").hidden = !g;
  if (g) {
    $("estado-pagina").innerHTML = filas([["Estado", `<span class="estado ${vencida ? "" : g.estado}">${vencida ? "Vencida" : NOMBRE_ESTADO[g.estado]}</span>`], [vencida ? "Venció" : "Vence", g.vence_en && fecha(g.vence_en)]]);
    $("acciones-pagina").innerHTML = (g.vence_en ? boton("renovar", "Renovar", "claro") : "") + boton("clave", "Nuevo link para editar", "claro")
      + (g.estado === "activa" ? boton("bloquear", "Bloquear link", "peligro") : g.estado === "bloqueada" ? boton("activar", "Reactivar link", "claro") : "");
  }
  if (g) vista.orientar(g.orientacion);
  $("sin-vista").hidden = Boolean(g);
  $("vista").hidden = !g;
}

const ACCIONES = {
  async confirmar() {
    if ((await preguntar({ titulo: `¿Recibiste ${precio(p.precio)}?`, texto: "El link del regalo se activará ahora mismo.", boton: "Sí, confirmar pago" })) === null) return;
    pintar(await api("POST", `${ruta}/confirmar`));
    avisar("Pago confirmado");
    contarPendientes();
  },
  async rechazar() {
    const nota = await preguntar({ titulo: "¿Rechazar este pedido?", texto: "Podrás corregirlo durante 14 días.", campo: { etiqueta: "Motivo (solo lo ves tú)", maximo: 300 }, boton: "Rechazar pedido", peligro: true });
    if (nota === null) return;
    pintar(await api("POST", `${ruta}/rechazar`, { json: { nota } }));
    contarPendientes();
  },
  async renovar() {
    if ((await preguntar({ titulo: "¿Renovar la página?", texto: "Se sumará otro plazo completo a su vencimiento.", boton: "Renovar" })) === null) return;
    pintar(await api("POST", `${ruta}/renovar`));
    avisar(`Ahora vence el ${fecha(p.pagina.vence_en)}`);
  },
  async bloquear() {
    if ((await preguntar({ titulo: "¿Bloquear el link?", texto: "Nadie podrá abrir el regalo hasta que lo reactives.", boton: "Bloquear link", peligro: true })) === null) return;
    pintar(await api("POST", `${ruta}/pagina`, { json: { estado: "bloqueada" } }));
  },
  async activar() { pintar(await api("POST", `${ruta}/pagina`, { json: { estado: "activa" } })); },
  async clave() {
    if ((await preguntar({ titulo: "¿Crear otro link para editar?", texto: "El que tiene el cliente dejará de funcionar.", boton: "Crear link" })) === null) return;
    const { link_editar: link } = await api("POST", `${ruta}/clave`);
    $("nueva-clave").innerHTML = `<div class="pila"><p><strong>Envíaselo solo al cliente.</strong> No se volverá a mostrar.</p>${linkCopiable(link, "Link para editar")}</div>`;
  },
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-accion]");
  if (b) ocupado(b, $("alerta"), ACCIONES[b.dataset.accion]);
});

try {
  pintar(await api("GET", ruta));
  $("contenido").hidden = false;
  if (p.pagina) vista.direccion(`/api${ruta}/vista`);
} catch (e) {
  mostrarError($("alerta"), e);
}
