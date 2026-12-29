import { $, api, avisar, escapar, fecha, preguntar, whatsapp } from "./comun.js";
import { NEGOCIO } from "./config.js";
import { leerPedidos, linkDe, olvidarPedido } from "./mis-pedidos.js";

const ESTADOS = {
  pendiente: ["espera", "Falta confirmar el pago"],
  pagado: ["listo", "Listo para compartir"],
  rechazado: ["mal", "No pudimos confirmar tu pago"],
};
/* Sin conexión se puede seguir entrando al pedido; con un error del servidor, se explica cuál. */
const PROBLEMAS = {
  clave: "Este pedido ya no está disponible, o te dimos un link nuevo para verlo.",
  vencida: "Esta página ya venció. Escríbenos si quieres renovarla.",
  bloqueada: "Esta página está desactivada. Escríbenos para ayudarte.",
};

function pintar() {
  const lista = leerPedidos();
  $("vacio").hidden = lista.length > 0;
  $("nota").hidden = !lista.length;
  $("lista").innerHTML = lista.map((p) => `<li class="bloque" data-codigo="${escapar(p.codigo)}">
    <div><h2>${escapar(p.producto)}</h2><p class="suave">Pedido ${escapar(p.pedido)}, ${fecha(p.desde)}</p></div>
    <p class="marca-estado" role="status">Buscando cómo va…</p>
    <div class="botones"><a class="boton" href="${escapar(linkDe(p))}">Ver mi pedido</a><button class="boton claro" type="button" data-quitar>Quitar de aquí</button></div></li>`).join("");
  for (const p of lista) consultar(p);
}
async function consultar(p) {
  const li = [...$("lista").children].find((x) => x.dataset.codigo === p.codigo), marca = li.querySelector(".marca-estado");
  try {
    const r = await api("GET", `/editar/${encodeURIComponent(p.codigo)}`, { clave: p.clave });
    const [tono, texto] = ESTADOS[r.estado] ?? ["mal", "Pedido cancelado"];
    marca.dataset.estado = tono;
    marca.textContent = texto;
    if (r.link) li.querySelector("[data-quitar]").insertAdjacentHTML("beforebegin", `<button class="boton claro" type="button" data-copiar="${escapar(r.link)}">Copiar link del regalo</button>`);
  } catch (e) {
    marca.dataset.estado = "mal";
    marca.textContent = PROBLEMAS[e.codigo] ?? "No pudimos ver cómo va. Revisa tu conexión.";
    if (PROBLEMAS[e.codigo]) li.querySelector("a").hidden = true;
  }
}
$("lista").addEventListener("click", async (e) => {
  if (!e.target.closest("[data-quitar]")) return;
  const { codigo } = e.target.closest("li").dataset;
  const si = await preguntar({ titulo: "¿Quitar este pedido de aquí?", texto: "No se cancela: solo deja de aparecer en este dispositivo. Para volver a verlo necesitarás tu link.", boton: "Quitar" });
  if (si === null) return;
  olvidarPedido(codigo);
  pintar();
  avisar("Quitado de este dispositivo");
});
if (NEGOCIO.whatsapp) {
  for (const a of document.querySelectorAll("[data-ayuda]")) {
    a.href = whatsapp("Hola, no encuentro mi pedido de Diluzes. ¿Me ayudas?", NEGOCIO.whatsapp);
    a.hidden = false;
  }
}
addEventListener("pageshow", (e) => { if (e.persisted) pintar(); });
pintar();
