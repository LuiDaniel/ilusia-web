import { $, api, escapar, mostrarError, precio } from "./comun.js";
import { alEscribir, crearFiltro, NOMBRE_ESTADO } from "./admin.js";

let ultima = 0;
let pedidos = [];

const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
function dia(iso) {
  const d = new Date(iso), hace = Math.round((inicioDelDia(new Date()) - inicioDelDia(d)) / 86400000);
  return hace === 0 ? "Hoy" : hace === 1 ? "Ayer" : d.toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
}
const hora = (iso) => new Date(iso).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
const fila = (p) => `<li><div><a href="/admin/pedidos/${p.id}">${escapar(p.cliente)}</a>
    <p class="suave chico">${escapar(p.producto_nombre)}, ${hora(p.creado_en)}</p></div>
  <code>${p.codigo}</code><span class="monto">${precio(p.precio)}</span>
  <span class="estado ${p.estado}">${NOMBRE_ESTADO[p.estado]}</span></li>`;

async function cargar(mas = false) {
  const turno = ++ultima;
  const estado = filtro.valor, buscar = $("buscar").value.trim();
  const antes = mas ? { antes: pedidos.at(-1).creado_en } : {};
  try {
    const r = await api("GET", `/admin/pedidos?${new URLSearchParams({ estado, buscar, ...antes })}`);
    if (turno !== ultima) return;
    mostrarError($("alerta"), null);
    pedidos = mas ? [...pedidos, ...r.pedidos] : r.pedidos;
    const quedan = r.pedidos.length === 100;
    $("mas").hidden = !quedan;
    $("cuantos").textContent = `${pedidos.length}${quedan ? " o más" : ""} ${pedidos.length === 1 ? "pedido" : "pedidos"}`;
    const dias = Object.groupBy(pedidos, (p) => dia(p.creado_en));
    $("lista").innerHTML = pedidos.length ? Object.entries(dias).map(([d, lista]) => `<h2 class="dia">${d}</h2><ul class="filas">${lista.map(fila).join("")}</ul>`).join("")
      : estado || buscar ? `<div class="vacio"><h2>No hay pedidos que coincidan</h2><p>Revisa el código o cambia el estado.</p></div>`
      : `<div class="vacio"><h2>Todavía no hay pedidos</h2><p>Aparecerán aquí cuando un cliente personalice un producto de la tienda.</p></div>`;
  } catch (e) {
    if (turno === ultima) mostrarError($("alerta"), e);
  }
}
const filtro = crearFiltro($("filtros"), () => cargar());
alEscribir($("buscar"), () => cargar());
$("mas").addEventListener("click", () => cargar(true));
addEventListener("pageshow", () => cargar());
