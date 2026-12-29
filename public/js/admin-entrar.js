import { $, api, mostrarError, ocupado } from "./comun.js";

$("formulario").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!$("clave").value) { mostrarError($("alerta"), "Escribe tu contraseña."); $("clave").focus(); return; }
  const bien = await ocupado($("entrar"), $("alerta"), () => api("POST", "/admin/entrar", { json: { clave: $("clave").value } }));
  if (!bien) { $("clave").select(); return; }
  const volver = new URLSearchParams(location.search).get("volver") ?? "";
  // Solo se vuelve a pantallas del propio panel.
  location.replace(/^\/admin\/(resumen|productos|pedidos|reclamos|avisos|yape)(\/[\w-]+)?$/.test(volver) ? volver : "/admin/resumen");
});
