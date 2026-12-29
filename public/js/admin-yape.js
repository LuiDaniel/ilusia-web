import { $, api, avisar, mostrarError, ocupado, preguntar } from "./comun.js";
import "./admin.js";
import { reducir } from "./foto.js";

function pintar({ qr }) {
  $("qr").hidden = $("cambiar").hidden = $("quitar").hidden = !qr;
  if (qr) $("qr").src = qr; else $("qr").removeAttribute("src");
  $("titulo-estado").textContent = qr ? "Tus clientes ya lo ven" : "Falta subirlo";
  $("estado").textContent = qr ? "Activo" : "Sin QR";
  $("estado").className = `estado ${qr ? "activa" : "pendiente"}`;
  $("texto").textContent = qr ? "Para cambiarlo, toca la imagen y elige otra." : "Mientras tanto, tus clientes te escriben por WhatsApp para saber a dónde pagar.";
}

$("archivo").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  if (!archivo) return;
  await ocupado(e.target, $("alerta"), async () => {
    // Si no se puede leer, el servidor explica por qué.
    pintar(await api("PUT", "/admin/yape", { cuerpo: await reducir(archivo, { lado: 1200 }).catch(() => archivo) }));
    avisar("QR guardado");
  });
  e.target.value = "";
});
$("quitar").addEventListener("click", async (e) => {
  const boton = e.currentTarget;
  if ((await preguntar({ titulo: "¿Quitar el QR?", texto: "Tus clientes volverán a escribirte por WhatsApp para saber a dónde pagar.", boton: "Quitar QR", peligro: true })) === null) return;
  ocupado(boton, $("alerta"), async () => { pintar(await api("DELETE", "/admin/yape")); avisar("QR quitado"); });
});

try {
  pintar(await api("GET", "/admin/yape"));
  $("contenido").hidden = false;
} catch (e) {
  mostrarError($("alerta"), e);
}
