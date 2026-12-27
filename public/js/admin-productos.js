import { $, api, escapar, mostrarError, precio } from "./comun.js";
import { alEscribir, crearFiltro, NOMBRE_ESTADO } from "./admin.js";

const ficha = (p) => `<li class="ficha">
  <div class="foto-ficha">${p.portada ? `<img src="${escapar(p.portada)}" alt="" loading="lazy">` : `<span class="sin-portada">${icono("foto")}Sin portada</span>`}</div>
  <span class="estado ${p.estado}">${NOMBRE_ESTADO[p.estado]}</span>
  <div class="texto"><h2><a href="/admin/productos/${p.id}">${escapar(p.nombre)}</a></h2><p>${precio(p.precio)}</p></div>
  <p class="pie">${p.solo_link ? "Solo con link" : escapar(p.categorias.join(", ") || "Sin categoría")}</p></li>`;

let ultima = 0;
async function cargar() {
  const turno = ++ultima;
  const estado = filtro.valor, buscar = $("buscar").value.trim();
  try {
    const { productos } = await api("GET", `/admin/productos?${new URLSearchParams({ estado, buscar })}`);
    if (turno !== ultima) return; // llegó tarde: ya hay otra búsqueda
    mostrarError($("alerta"), null);
    $("cuantos").textContent = `${productos.length} ${productos.length === 1 ? "producto" : "productos"}`;
    $("lista").innerHTML = productos.length ? `<ul class="rejilla">${productos.map(ficha).join("")}</ul>`
      : estado || buscar ? `<div class="vacio"><h2>No hay productos que coincidan</h2><p>Prueba con otro nombre o cambia el estado.</p></div>`
      : `<div class="vacio"><h2>Agrega tu primer producto</h2><p>Sube su carpeta y elige qué podrá personalizar tu cliente. Quedará como borrador hasta que la publiques.</p></div>`;
  } catch (e) {
    if (turno === ultima) mostrarError($("alerta"), e);
  }
}
const filtro = crearFiltro($("filtros"), cargar);

alEscribir($("buscar"), cargar);
addEventListener("pageshow", cargar);
