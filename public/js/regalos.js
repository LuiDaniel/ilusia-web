import { $, api, escapar, mostrarError } from "./comun.js";
import "./tarjeta.js";
import { carta } from "./cartas.js";
import { categoriasDe, iconoDe, tonoDe } from "./categorias.js";

let productos = [];
let actual = ""; // categoría elegida; vacío = todos

/* En el celular se ven hasta 8 cuadros; si hay más, el último es "Más". La categoría elegida nunca queda escondida. */
const CUADROS = 8;
function marcar() {
  const todos = [...$("filtros").querySelectorAll("button:not(.mas)")];
  const elegida = todos.findIndex((b) => b.value === actual), caben = todos.length > CUADROS ? CUADROS - 1 : CUADROS;
  todos.forEach((b, i) => {
    b.setAttribute("aria-pressed", i === elegida);
    b.classList.toggle("extra", elegida >= caben ? i >= caben - 1 && i !== elegida : i >= caben);
  });
}
function verTodas(si) {
  const mas = $("filtros").querySelector(".mas");
  if (!mas) return;
  $("filtros").classList.toggle("todas", si);
  mas.setAttribute("aria-expanded", si);
  mas.querySelector("span").textContent = si ? "Menos" : "Más";
}
function pintar() {
  let n = 0;
  [...$("lista").children].forEach((li, i) => { li.hidden = Boolean(actual) && !productos[i].categorias.includes(actual); n += !li.hidden; });
  $("titulo").textContent = actual || "Todos los regalos";
  $("cuantos").textContent = n === 1 ? "1 regalo" : `${n} regalos`;
}
$("filtros").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b?.classList.contains("mas")) return verTodas(b.getAttribute("aria-expanded") !== "true");
  if (!b || b.value === actual) return;
  if (b.value === "Medieval") return location.assign("/reino"); // tiene su propia página
  actual = b.value;
  verTodas(false);
  marcar(); // el botón responde al instante; las cartas se acomodan después
  const url = new URL(location);
  if (actual) url.searchParams.set("categoria", actual); else url.searchParams.delete("categoria");
  history.replaceState(null, "", url); // así el link de una categoría se puede compartir
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const cambio = document.startViewTransition(pintar);
    cambio.ready.catch(() => {}); // si se toca otra categoría antes de terminar, la anterior se salta
  } else pintar();
});

try {
  ({ productos } = await api("GET", "/tienda/productos"));
  const categorias = categoriasDe(productos);
  const pedida = new URLSearchParams(location.search).get("categoria");
  if (pedida === "Medieval") location.replace("/reino");
  else if (categorias.includes(pedida)) actual = pedida;
  $("lista").innerHTML = productos.map((p, i) => carta(p, "h2", `style="view-transition-name:p${i}"`)).join("");
  $("filtros").innerHTML = ["", ...categorias].map((c) => `<button type="button" value="${escapar(c)}" data-tono="${tonoDe(c)}">${c ? icono(iconoDe(c)) + escapar(c) : `${icono("todos")}Todos`}</button>`).join("")
    + (categorias.length >= CUADROS ? `<button class="mas" type="button" aria-expanded="false">${icono("abrir")}<span>Más</span></button>` : "");
  $("filtros").hidden = !categorias.length;
  $("vacio").hidden = productos.length > 0;
  if (productos.length) {
    marcar();
    pintar();
  }
} catch (e) {
  mostrarError($("alerta"), e);
}
