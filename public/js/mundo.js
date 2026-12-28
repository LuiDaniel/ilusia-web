// El Reino: la tienda medieval. Los momentos están en momentos.js; el aspecto, en mundo.css.
import { $, api, escapar, mostrarError, precio } from "./comun.js";
import { NEGOCIO } from "./config.js";
import { MOMENTOS, delReino, enMomento } from "./momentos.js";

const quieto = matchMedia("(prefers-reduced-motion: reduce)");
let productos = [], cargado = false;
let actual = MOMENTOS.find((m) => m.id === new URLSearchParams(location.search).get("momento")) ?? null;

// Cada carta tiene cuatro dibujos propios: escena, título de oro, placa "Entrar" y el adorno que sale del borde.
const dibujo = (tipo, m, clase, alt = "") => `<img class="${clase}" src="/img/${tipo}-${m.id}.webp" alt="${escapar(alt)}" loading="lazy">`;
$("momentos").innerHTML = MOMENTOS.map((m) => `<li><button class="momento" type="button" value="${m.id}">
  ${dibujo("momento", m, "pintura")}
  <span class="letrero">${dibujo("titulo", m, "nombre", m.nombre)}<em>${escapar(m.frase)}</em>${dibujo("placa", m, "entrar")}</span>
  ${dibujo("adorno", m, "adorno")}</button></li>`).join("");

const tesoro = (p) => `<li class="tesoro marco">
  <img src="${escapar(p.portada)}" alt="">
  <div class="pergamino"><h3><a href="/p/${escapar(p.slug)}">${escapar(p.nombre)}</a></h3>
    ${p.descripcion ? `<p class="cuento">${escapar(p.descripcion)}</p>` : ""}
    <p class="valor">${precio(p.precio)}</p><span class="placa" aria-hidden="true">Ver regalo</span></div></li>`;

function pintar() {
  for (const b of $("momentos").querySelectorAll("button")) b.setAttribute("aria-pressed", b.value === actual?.id);
  $("momentos").classList.toggle("elegido", Boolean(actual));
  $("titulo").textContent = actual?.nombre ?? "Regalos del reino";
  $("frase").textContent = actual?.frase ?? "Cada uno es una página con sus nombres, sus fotos y sus palabras.";
  $("todos").hidden = !actual;
  if (!cargado) return;
  const visibles = productos.filter((p) => !actual || enMomento(p, actual));
  $("lista").innerHTML = visibles.map(tesoro).join("");
  $("lista").classList.toggle("unico", visibles.length === 1);
  $("lista").hidden = !visibles.length;
  $("medida-titulo").textContent = visibles.length ? "¿Su historia es otra?" : "Escribamos juntos su historia";
}
function elegir(momento, bajar) {
  actual = momento;
  pintar();
  const url = new URL(location);
  if (actual) url.searchParams.set("momento", actual.id); else url.searchParams.delete("momento");
  history.replaceState(null, "", url); // así el link de un momento se puede compartir
  if (bajar) $("regalos").scrollIntoView({ behavior: quieto.matches ? "auto" : "smooth" });
}
$("momentos").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) elegir(MOMENTOS.find((m) => m.id === b.value), true);
});
$("todos").addEventListener("click", () => { elegir(null, false); $("titulo").focus({ preventScroll: true }); });
if (NEGOCIO.vipDesde) $("medida-precio").textContent = `Desde ${NEGOCIO.moneda} ${NEGOCIO.vipDesde}.`;

pintar();
try {
  productos = (await api("GET", "/tienda/productos")).productos.filter(delReino);
  cargado = true;
  pintar();
} catch (e) {
  mostrarError($("alerta"), e);
}
