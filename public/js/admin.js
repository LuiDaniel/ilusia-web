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

/** El número junto a Pedidos: pagos por confirmar y reclamos por responder. */
export async function contarPendientes() {
  try {
    const [{ pedidos }, { reclamos }] = await Promise.all([api("GET", "/admin/pedidos?estado=pendiente"), api("GET", "/admin/reclamos?estado=pendiente")]);
    const total = pedidos.length + reclamos.length;
    $("pendientes").hidden = !total;
    $("pendientes").innerHTML = `${total > 99 ? "99+" : total}<span class="oculto"> ${total === 1 ? "pendiente" : "pendientes"}</span>`;
    const libro = $("por-responder"); // solo está en la lista de pedidos
    if (libro) {
      libro.hidden = !reclamos.length;
      libro.innerHTML = `${reclamos.length}<span class="oculto"> por responder</span>`;
    }
  } catch { /* es solo un aviso: la pantalla ya muestra sus propios errores */ }
}
addEventListener("pageshow", contarPendientes);
