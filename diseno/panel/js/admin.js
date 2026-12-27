import { $, api } from "./comun.js";

export const NOMBRE_ESTADO = {
  borrador: "Borrador", publicado: "Publicado", oculto: "Oculto", archivado: "Archivado",
  pendiente: "Pendiente", pagado: "Pagado", rechazado: "Rechazado", cancelado: "Cancelado",
  activa: "Activa", bloqueada: "Bloqueada",
};

$("salir").addEventListener("click", async () => {
  await api("POST", "/admin/salir").catch(() => {});
  location.href = "/admin/entrar";
});

/** Llama a la función cuando se deja de escribir. */
export function alEscribir(el, accion) {
  let espera;
  el.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(accion, 250); });
}

/** Botones de estado: marca el elegido y lo guarda en la dirección, para volver a la misma lista. */
export function crearFiltro(raiz, alCambiar) {
  let estado = new URLSearchParams(location.search).get("estado") ?? "";
  const botones = [...raiz.querySelectorAll("button")];
  if (!botones.some((b) => b.value === estado)) estado = "";
  const marcar = () => botones.forEach((b) => b.setAttribute("aria-pressed", b.value === estado));
  raiz.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.value === estado) return;
    estado = b.value;
    history.replaceState(null, "", estado ? `?estado=${estado}` : location.pathname);
    marcar();
    alCambiar();
  });
  marcar();
  return { get valor() { return estado; } };
}

/** El número junto a Pedidos: pagos que esperan tu confirmación. */
export async function contarPendientes() {
  try {
    const { pedidos } = await api("GET", "/admin/pedidos?estado=pendiente");
    $("pendientes").hidden = !pedidos.length;
    $("pendientes").innerHTML = `${pedidos.length > 99 ? "99+" : pedidos.length}<span class="oculto"> ${pedidos.length === 1 ? "pendiente" : "pendientes"}</span>`;
  } catch { /* es solo un aviso: la pantalla ya muestra sus propios errores */ }
}
addEventListener("pageshow", contarPendientes);
