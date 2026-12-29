import { $, api, avisar, ErrorApi, escapar, mostrarError, ocupado } from "./comun.js";
import "./admin.js";

const permite = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const esIphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const deBase64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
let llave;

const cabeza = (titulo, activo, texto) => `<div><div class="con-estado"><h2>${titulo}</h2><span class="estado ${activo ? "activa" : ""}">${activo ? "Activado" : "Apagado"}</span></div><p class="suave">${texto}</p></div>`;
const boton = (id, texto, claro = false) => `<button class="boton${claro ? " claro" : ""}" type="button" id="${id}">${texto}</button>`;
/** Enlaza el botón recién dibujado con lo que hace. */
const alTocar = (id, accion) => $(id)?.addEventListener("click", (e) => ocupado(e.currentTarget, $("alerta"), accion));

/* ---------- Este celular o computadora ---------- */

const suscripcion = async () => (await navigator.serviceWorker.getRegistration("/admin/"))?.pushManager.getSubscription();

async function dibujarEquipo() {
  const actual = permite && Notification.permission === "granted" ? await suscripcion() : null;
  const texto = actual ? "Los avisos llegan aquí aunque tengas esta página cerrada."
    : !permite && esIphone ? "En iPhone, abre esta página en Safari, toca Compartir y luego «Agregar a inicio». Entra desde ese icono nuevo y vuelve a Avisos."
    : !permite ? "Este navegador no permite notificaciones. Abre tu panel en Chrome, Edge o Firefox."
    : Notification.permission === "denied" ? "Este navegador tiene bloqueadas las notificaciones de tu página. Toca el icono junto a la dirección, permite Notificaciones y recarga."
    : "Recibe los avisos como una notificación más. Actívalo en cada celular o computadora donde los quieras.";
  $("equipo").innerHTML = cabeza("En este dispositivo", Boolean(actual), texto)
    + (actual ? `<div class="botones">${boton("apagar", "Apagar aquí", true)}</div>`
      : permite && Notification.permission !== "denied" ? `<div class="botones">${boton("encender", "Activar notificaciones")}</div>` : "");
  alTocar("encender", encender);
  alTocar("apagar", async () => { await apagar(actual); await dibujarEquipo(); avisar("Avisos apagados en este dispositivo"); });
  return actual;
}

async function encender() {
  if ((await Notification.requestPermission()) !== "granted") { await dibujarEquipo(); return; }
  await navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin/" });
  const { pushManager } = await navigator.serviceWorker.ready;
  await (await pushManager.getSubscription())?.unsubscribe(); // una anterior pudo usar otra llave
  let nueva;
  try {
    nueva = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deBase64(llave) });
  } catch (e) {
    console.error(e);
    throw new ErrorApi(0, { mensaje: "Este navegador no pudo activar las notificaciones. Prueba en Chrome o Edge, fuera del modo incógnito." });
  }
  try {
    await api("POST", "/admin/avisos/navegador", { json: nueva.toJSON() });
  } catch (e) {
    await nueva.unsubscribe();
    throw e;
  }
  await dibujarEquipo();
  avisar("Listo. Te acabamos de enviar el primer aviso");
}

async function apagar(actual) {
  await api("POST", "/admin/avisos/navegador/quitar", { json: { endpoint: actual.endpoint } });
  await actual.unsubscribe();
}

/* ---------- Telegram ---------- */

function dibujarTelegram(estado, url) {
  const activo = estado === "conectado";
  const texto = activo ? "Los avisos llegan a tu chat con el bot."
    : estado === "sin_bot" ? "Falta crear tu bot en Telegram y guardar su clave. Es gratis y se hace una sola vez."
    : url ? "Abre tu bot, toca Iniciar y vuelve aquí para terminar." : "Tu bot ya está listo. Solo falta conectarlo con tu Telegram.";
  $("telegram").innerHTML = cabeza("En Telegram", activo, texto)
    + (estado === "sin_bot" ? "" : `<div class="botones">${activo ? boton("desconectar", "Desconectar", true)
      : url ? `<a class="boton" target="_blank" rel="noopener" href="${escapar(url)}">Abrir mi bot</a>${boton("terminar", "Ya toqué Iniciar", true)}`
      : boton("conectar", "Conectar Telegram")}</div>`);
  alTocar("conectar", async () => dibujarTelegram(estado, (await api("POST", "/admin/avisos/telegram/enlace")).url));
  alTocar("terminar", async () => { await api("POST", "/admin/avisos/telegram/conectar"); dibujarTelegram("conectado"); avisar("Listo. Te acabamos de escribir por Telegram"); });
  alTocar("desconectar", async () => { await api("POST", "/admin/avisos/telegram/quitar"); dibujarTelegram("sin_conectar"); avisar("Telegram desconectado"); });
}

alTocar("probar", async () => {
  const { enviados, fallidos } = await api("POST", "/admin/avisos/prueba");
  if (fallidos) throw new ErrorApi(0, { mensaje: `${fallidos === 1 ? "Un aviso no llegó" : `${fallidos} avisos no llegaron`}. Recarga la página y vuelve a activarlo donde falte.` });
  if (!enviados) throw new ErrorApi(0, { mensaje: "Primero activa los avisos en este dispositivo o conecta Telegram." });
  avisar(enviados === 1 ? "Aviso enviado" : `${enviados} avisos enviados`);
});

try {
  const r = await api("GET", "/admin/avisos");
  llave = r.llave;
  dibujarTelegram(r.telegram);
  const actual = await dibujarEquipo();
  $("contenido").hidden = false;
  // Por si el servidor lo olvidó: si ya lo tiene, no cambia nada.
  if (actual) await api("POST", "/admin/avisos/navegador", { json: actual.toJSON() });
} catch (e) {
  mostrarError($("alerta"), e);
}
