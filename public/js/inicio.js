import { $, api, escapar, mostrarError, whatsapp } from "./comun.js";
import { NEGOCIO } from "./config.js";
import { carta } from "./cartas.js";
import { categoriasDe, iconoDe, tonoDe } from "./categorias.js";
import "./tarjeta.js";
import "./reino.js";

/* Animación del celular: notificación, chat, link, regalo y respuesta. */
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
const OCASIONES = {
  aniversario: { contacto: "Mi persona", dibujo: "corazon", saludo: "🥂", mensaje: "Otro año, y te volvería a elegir.", fotos: ["El primero", "El de hoy", "Nosotros"], numero: 365, cuenta: "días más contigo", respuesta: "¡Feliz aniversario, amor! 🥹💜", chispa: "corazon" },
  amor: { contacto: "Mi amor", dibujo: "corazon", saludo: "💜", mensaje: "Contigo, hasta los lunes me gustan.", fotos: ["Ese viaje", "Esa noche", "Nosotros"], numero: 1284, cuenta: "días a tu lado", respuesta: "Me hiciste llorar 😭💜", chispa: "corazon" },
  cumple: { contacto: "Mi gente", dibujo: "persona", saludo: "🎂", mensaje: "Hoy el día entero lleva tu nombre.", fotos: ["Tu verano", "Tu deseo", "Tu gente"], numero: 365, cuenta: "días esperando este", respuesta: "¡El mejor regalo de hoy! 🥹", chispa: "papel" },
  familia: { contacto: "Mi familia", dibujo: "casa", saludo: "🤗", mensaje: "Todo lo bueno que soy empezó en casa.", fotos: ["Vacaciones", "Navidad", "Siempre"], numero: 1000, cuenta: "gracias que te debo", respuesta: "Los quiero muchísimo 🥹💜", chispa: "corazon" },
  amistad: { contacto: "Mi mejor amistad", dibujo: "persona", saludo: "👋", mensaje: "Qué suerte la mía de haberte encontrado.", fotos: ["Esa playa", "Esa locura", "Tú y yo"], numero: 2190, cuenta: "días de risas", respuesta: "¡Eres lo máximo! 😂💜", chispa: "papel" },
  casi: { contacto: "Mi casi algo", dibujo: "corazon", saludo: "👀", mensaje: "No somos nada, pero qué bonito nada.", fotos: ["Ese café", "Ese casi", "¿Y si sí?"], numero: 47, cuenta: "veces que casi te lo digo", respuesta: "¿Entonces qué somos? 🙈💜", chispa: "corazon" },
  perdon: { contacto: "Mi debilidad", dibujo: "persona", saludo: "🥺", mensaje: "Te extraño más de lo que pesa mi orgullo.", fotos: ["Antes", "Mañana", "Hoy"], numero: 100, cuenta: "maneras de pedirte perdón", respuesta: "Ven, hablemos 🥹💜", chispa: "corazon" },
  cita: { contacto: "Mi próxima cita", dibujo: "corazon", saludo: "🎬", mensaje: "Yo pongo el cine, tú pones la sonrisa.", fotos: ["El cine", "La cena", "Tú y yo"], numero: 2, cuenta: "entradas, y una es tuya", respuesta: "¡Sí quiero! ¿A qué hora? 😍", chispa: "corazon" },
  mama: { contacto: "Mi bebé", dibujo: "persona", saludo: "💐", mensaje: "Todo lo que sé de amor lo aprendí de ti.", fotos: ["Tu cocina", "Tus consejos", "Tú y yo"], numero: 5000, cuenta: "abrazos que te debo", respuesta: "Ay, me hiciste llorar 😭💜", chispa: "corazon" },
  papa: { contacto: "Mi orgullo", dibujo: "persona", saludo: "💪", mensaje: "Sigo caminando como tú me enseñaste.", fotos: ["Mi bici", "El partido", "Tú y yo"], numero: 99, cuenta: "consejos que sí escuché", respuesta: "Qué orgullo me das 🥹💜", chispa: "papel" },
  distancia: { contacto: "Mi amor de lejos", dibujo: "corazon", saludo: "✈️", mensaje: "Lejos de mis brazos, cerca de todo lo demás.", fotos: ["Tu ciudad", "Mi ciudad", "Muy pronto"], numero: 1200, cuenta: "kilómetros, y aquí sigo", respuesta: "Ya falta menos 🥹💜", chispa: "corazon" },
  graduacion: { contacto: "Mi fan #1", dibujo: "persona", saludo: "🎓", mensaje: "Tanta noche sin dormir valió la pena.", fotos: ["El primer día", "Los finales", "¡Lo lograste!"], numero: 1825, cuenta: "días hasta este título", respuesta: "¡Lo logramos! 🎓💜", chispa: "papel" },
  /* Con `invita`, el celular dice "invitación" en vez de "regalo". */
  boda: { invita: true, contacto: "Los novios", dibujo: "corazon", saludo: "💍", mensaje: "Nos casamos, y te queremos ahí.", fotos: ["La pedida", "El gran día", "Nosotros"], numero: 45, cuenta: "días para el gran día", respuesta: "¡Ahí estaré! 🥹💜", chispa: "corazon" },
  quince: { invita: true, contacto: "La quinceañera", dibujo: "persona", saludo: "👑", mensaje: "Cumplo quince, y no sería igual sin ti.", fotos: ["El vestido", "El vals", "Mi noche"], numero: 15, cuenta: "años, una sola noche", respuesta: "¡No me lo pierdo! 💃💜", chispa: "papel" },
  baby: { invita: true, contacto: "Los papás", dibujo: "persona", saludo: "🍼", mensaje: "Pronto seremos uno más. Ven a celebrarlo.", fotos: ["La noticia", "Su cuarto", "Te esperamos"], numero: 60, cuenta: "días para conocernos", respuesta: "¡Qué emoción, ahí estaré! 🥹", chispa: "papel" },
  fiesta: { invita: true, contacto: "El grupo", dibujo: "persona", saludo: "🎉", mensaje: "Falta lo más importante: que vengas.", fotos: ["La música", "La pista", "Nosotros"], numero: 24, cuenta: "horas para celebrar", respuesta: "¡Cuenta conmigo! 🕺💜", chispa: "papel" },
};
const ocasion = () => OCASIONES[document.querySelector("[name=ocasion]:checked").value];
const cada = (selector, accion) => document.querySelectorAll(selector).forEach(accion);

/* ---------- Datos ---------- */
function escribir() {
  const escrito = $("nombre").value.trim(), o = ocasion();
  const nombre = escrito.charAt(0).toUpperCase() + escrito.slice(1);
  const grande = nombre || "ti";
  const corto = (nombre || "para-ti").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "para-ti";
  $("saludo").textContent = `Hola${nombre ? `, ${nombre}` : ""} ${o.saludo}`;
  $("aviso-texto").textContent = segundoAviso ? "¿Tienes un minuto?" : $("saludo").textContent;
  $("link-titulo").textContent = `${o.invita ? "Una invitación" : "Un regalo"} para ${grande}`;
  $("link-texto").textContent = o.invita ? "Te quiero invitar 💌" : "Hice algo para ti 🎁";
  $("abrir").textContent = o.invita ? "Abrir mi invitación" : "Abrir mi regalo";
  $("grande").textContent = grande;
  $("mensaje").textContent = o.mensaje;
  $("respuesta").textContent = o.respuesta;
  $("cuenta-texto").textContent = o.cuenta;
  $("numero").textContent = o.numero.toLocaleString("es-PE", { useGrouping: "always" });
  cada(".contacto", (e) => (e.textContent = o.contacto));
  cada(".enlace-corto", (e) => (e.textContent = `${location.host}/r/${corto}`));
  cada(".dibujo", (e) => e.setAttribute("href", `#i-${o.dibujo}`));
  cada(".pie-foto", (e, i) => (e.textContent = o.fotos[i]));
  $("regalo").style.setProperty("--ajuste", Math.min(1, 9 / Math.max(...grande.split(" ").map((x) => x.length))).toFixed(2));
}

/* ---------- Dos aperturas con resorte ---------- */
const entre = (x) => Math.min(1, Math.max(0, x));
function lugar(el) {
  let x = 0, y = 0;
  for (let e = el; e && e !== $("pantalla"); e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return { x, y, ancho: el.offsetWidth, alto: el.offsetHeight };
}
/* La capa crece desde el lugar exacto de lo que se tocó. */
function crecer(capa, origen, q, radio) {
  const o = lugar(origen), s = $("pantalla"), lado = (a) => `${(a * (1 - q)).toFixed(2)}px`;
  capa.style.clipPath = `inset(${lado(o.y)} ${lado(s.clientWidth - o.x - o.ancho)} ${lado(s.clientHeight - o.y - o.alto)} ${lado(o.x)} round ${radio + (47 - radio) * q}px)`;
  capa.style.opacity = entre(q * 5);
  capa.style.visibility = q ? "" : "hidden";
}
const chat = crearGesto({
  recorrido: 280,
  pintar(p) {
    const q = entre(p), n = $("notificacion");
    crecer($("chat"), n, q, 25);
    n.style.opacity = 1 - entre(q * 4);
    n.style.transform = p < 0 ? `translateY(${-p * 60}px)` : "";
    $("reloj").style.opacity = $("accesos").style.opacity = 1 - entre(q * 2);
  },
  alCambiar(si) { marcar(); if (mano && si) { mano = false; seguirDesde(1); } },
});
const regalo = crearGesto({
  recorrido: 280,
  pintar(p) {
    const q = entre(p);
    crecer($("regalo"), $("mini"), q, 9);
    $("chat").style.transform = `scale(${1 - .05 * q})`; // el chat queda atrás
    $("dentro").style.transform = `translateY(${((1 - p) * 90).toFixed(2)}px) scale(${(.86 + .14 * p).toFixed(4)})`;
    $("asa").style.opacity = entre(q * 4 - 3);
    if (!q) $("regalo").classList.remove("abierto", "leido");
  },
  alCambiar(si) { if (si) $("regalo").classList.add("abierto"); marcar(); if (mano && !si) { mano = false; seguirDesde(3); } },
});

/* ---------- Chat ---------- */
const [fecha, saludo, minuto, dime, voz, link, respuesta, puntos] = $("mensajes").children;
/* Un mensaje entra y empuja a los demás hacia arriba, como en un chat de verdad. */
function mostrar(li, animar = true) {
  const lista = $("mensajes"), antes = lista.offsetHeight;
  puntos.hidden = li !== puntos;
  li.hidden = false;
  if (!animar || quieto.matches) return;
  const sube = lista.offsetHeight - antes;
  if (sube > 0) lista.animate([{ transform: `translateY(${sube}px)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(.2, .9, .3, 1)" });
  li.querySelector(".globo").animate([{ opacity: 0, transform: "scale(.82)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .9, .3, 1)" });
}
function linea(escribe) {
  $("linea").textContent = escribe ? "escribiendo…" : "en línea";
  $("linea").toggleAttribute("data-escribe", escribe);
}
const escribe = () => { linea(true); mostrar(puntos); };
const llega = (li) => () => { linea(false); mostrar(li); };
function borrador(texto) { $("escrito").textContent = texto; $("redactar").toggleAttribute("data-lleno", Boolean(texto)); }

/** Deja el chat tal como está al empezar cada momento. */
function preparar(m) {
  borrador(""); linea(false);
  [dime, voz, link].forEach((li) => (li.hidden = m < 2));
  respuesta.hidden = puntos.hidden = true;
  dime.dataset.palomas = m < 2 ? 1 : 3;
  respuesta.dataset.palomas = 1;
  $("reaccion").hidden = true;
  $("voz").classList.toggle("suena", m > 1);
}

/* ---------- Regalo ---------- */
function abrirRegalo() {
  if ($("regalo").classList.contains("leido")) return;
  $("regalo").classList.add("leido");
  marcar();
  if (quieto.matches) return;
  const papel = ocasion().chispa === "papel", colores = ["#fff", "#ffd9e4", "#d9ccff", "#ffe3ae"];
  for (let k = 0; k < 26; k++) {
    const e = document.createElement("i");
    e.className = papel ? "chispa papel" : "chispa";
    if (!papel) e.innerHTML = icono("corazon");
    e.style.color = colores[k % 4];
    $("ventana").append(e);
    const giro = (Math.random() - .5) * 5 + (k / 26) * Math.PI * 2, lejos = 70 + Math.random() * 130, t = .5 + Math.random() * .8;
    const x = Math.cos(giro) * lejos, y = Math.sin(giro) * lejos - 90;
    e.animate([
      { transform: "translate(0, 0) scale(.2)", opacity: 1 },
      { transform: `translate(${x}px, ${y}px) rotate(${giro * 60}deg) scale(${t})`, opacity: 1, offset: .45, easing: "ease-in" },
      { transform: `translate(${x * 1.15}px, ${y + 200}px) rotate(${giro * 150}deg) scale(${t * .9})`, opacity: 0 },
    ], { duration: 1700 + Math.random() * 700, easing: "cubic-bezier(.1, .8, .3, 1)" }).onfinish = () => e.remove();
  }
  contar(ocasion().numero);
}
let vueltaCuenta = 0;
function contar(hasta) {
  const esta = ++vueltaCuenta, inicio = performance.now() + 1300;
  const paso = (t) => {
    if (esta !== vueltaCuenta) return;
    const q = entre((t - inicio) / 1100);
    $("numero").textContent = Math.round(ocasion().numero * (1 - (1 - q) ** 3)).toLocaleString("es-PE", { useGrouping: "always" });
    if (q < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/* ---------- Qué momento se está viendo ---------- */
let segundoAviso = false, mano = false, final = false;
function marcar() {
  const m = regalo?.meta ? 2 : chat?.meta ? (final ? 3 : 1) : 0;
  cada("#momentos button", (b, n) => (n === m ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
  $("pantalla").dataset.momento = m;
  $("notificacion").inert = m > 0;
  $("chat").inert = m !== 1 && m !== 3;
  $("regalo").inert = m !== 2;
  $("asa").hidden = m !== 2;
}
function verAviso(si) { $("notificacion").style.visibility = si ? "" : "hidden"; }
function llegaAviso(segundo) {
  segundoAviso = segundo;
  escribir();
  verAviso(true);
  if (quieto.matches) return;
  $("notificacion").animate(segundo ? [{ scale: "1" }, { scale: "1.035", offset: .35 }, { scale: "1" }]
    : [{ opacity: 0, translate: "0 -34px", scale: ".92" }, { opacity: 1, translate: "0 0", scale: "1" }], { duration: segundo ? 380 : 560, easing: "cubic-bezier(.2, .9, .25, 1)" });
}
/* Un toque visible sobre el elemento. */
function tocar(el, y = .6) {
  const o = lugar(el);
  Object.assign($("dedo").style, { left: `${o.x + o.ancho * .6}px`, top: `${o.y + o.alto * y}px` });
  $("dedo").animate([{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "scale(1)", offset: .4 }, { opacity: 1, transform: "scale(.82)", offset: .62 }, { opacity: 0, transform: "scale(1.25)" }], { duration: 620, easing: "ease-out" });
  el.animate([{ scale: "1" }, { scale: ".965", offset: .6 }, { scale: "1" }], { duration: 620, easing: "ease-out" });
}

/* ---------- La secuencia: [espera antes, qué pasa]. Un grupo por momento. ---------- */
const letras = (texto) => [...new Intl.Segmenter("es", { granularity: "grapheme" }).segment(texto)].map((s) => s.segment);
const teclear = (texto) => letras(texto()).map((_, k) => [k ? 42 : 0, () => borrador(letras(texto()).slice(0, k + 1).join(""))]);
const mandar = (li) => [
  [320, () => { $("mandar").animate([{ scale: "1" }, { scale: ".84", offset: .4 }, { scale: "1" }], 260); borrador(""); mostrar(li); }],
  [380, () => (li.dataset.palomas = 2)],
  [420, () => (li.dataset.palomas = 3)],
];
const grupos = () => [
  [
    [600, () => llegaAviso(false)],
    [1150, () => llegaAviso(true)],
    [1150, () => tocar($("notificacion"))],
    [380, () => chat.irA(1)],
  ],
  [
    [850, () => {}],
    ...teclear(() => "Sí, dime 😊"),
    ...mandar(dime),
    [250, escribe],
    [900, () => { llega(voz)(); }],
    [350, () => $("voz").classList.add("suena")],
    [900, escribe],
    [900, llega(link)],
    [1500, () => tocar($("mini"))],
    [380, () => regalo.irA(1)],
  ],
  [
    [2100, () => tocar($("abrir"), .5)],
    [380, abrirRegalo],
    [5000, () => { final = true; regalo.irA(0); }],
  ],
  [
    [800, () => { $("reaccion").hidden = false; $("reaccion").animate([{ scale: "0" }, { scale: "1.25", offset: .6 }, { scale: "1" }], { duration: 380, easing: "ease-out" }); }],
    [650, () => {}],
    ...teclear(() => ocasion().respuesta),
    ...mandar(respuesta),
    [500, () => poner("listo")],
  ],
];

let pasos = [], i = 0, espera = 0, desde = 0, falta = 0, modo = "listo", vuelta = 0;
function esperar(ms) {
  falta = ms; desde = performance.now();
  espera = setTimeout(() => {
    pasos[i++][1]();
    if (modo === "sigue" && pasos[i]) esperar(pasos[i][0]);
  }, ms);
}
function poner(m) {
  modo = m;
  $("pantalla").classList.toggle("quieta", m === "pausa");
  $("control").textContent = { sigue: "Pausar", pausa: "Seguir", listo: "Ver otra vez" }[m];
}
function pausar() { clearTimeout(espera); falta = Math.max(0, falta - (performance.now() - desde)); poner("pausa"); }
function seguir() { poner("sigue"); esperar(falta); }
/** Sigue la secuencia desde un momento, con el chat ya preparado para él. */
function seguirDesde(m) {
  clearTimeout(espera);
  vuelta++;
  final = m === 3;
  preparar(m);
  if (m) verAviso(true);
  marcar();
  if (quieto.matches) return;
  pasos = grupos().slice(m).flat();
  i = 0;
  poner("sigue");
  esperar(pasos[0][0]);
}
async function empezar() {
  clearTimeout(espera);
  mano = false;
  poner("sigue");
  const esta = ++vuelta;
  // Lo que está encima se desvanece y debajo ya espera la pantalla bloqueada.
  const encima = regalo.meta ? $("regalo") : chat.meta ? $("chat") : null;
  verAviso(false);
  segundoAviso = false;
  if (encima === $("regalo")) chat.poner(0);
  if (encima) await encima.animate({ opacity: [1, 0] }, { duration: 320, easing: "ease-out" }).finished;
  if (esta !== vuelta) return;
  regalo.poner(0); chat.poner(0);
  seguirDesde(0);
}
/** Salta a un momento. */
function irAlMomento(m) {
  mano = false;
  if (m === 0 && !quieto.matches) return empezar();
  seguirDesde(m);
  if (m === 2 && !chat.meta) chat.poner(1); else chat.irA(m ? 1 : 0);
  if (m === 2) { $("regalo").classList.remove("leido"); vueltaCuenta++; }
  regalo.irA(m === 2 ? 1 : 0);
  if (quieto.matches) { // sin movimiento: cada momento se ve ya terminado
    if (m === 1) { preparar(2); }
    if (m === 2) abrirRegalo();
    if (m === 3) { $("reaccion").hidden = respuesta.hidden = false; respuesta.dataset.palomas = 3; }
  }
}
/* Quien mira toma el control: la secuencia espera a ver qué hace. */
function tomar() { clearTimeout(espera); vuelta++; mano = true; poner("listo"); }

$("control").addEventListener("click", () => ({ sigue: pausar, pausa: seguir, listo: empezar })[modo]());
$("momentos").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) irAlMomento(+b.value); });
$("notificacion").addEventListener("pointerdown", tomar);
$("notificacion").addEventListener("click", () => (mano = true), true); // también con el teclado
chat.arrastrable($("notificacion"));
$("link").addEventListener("click", () => irAlMomento(2));
$("abrir").addEventListener("click", () => {
  clearTimeout(espera);
  abrirRegalo();
  if (quieto.matches) return;
  pasos = [grupos()[2].at(-1), ...grupos()[3]]; i = 0; poner("sigue"); esperar(pasos[0][0]);
});
$("asa").addEventListener("pointerdown", tomar);
$("asa").addEventListener("click", () => (mano = true), true);
regalo.arrastrable($("asa"));

$("nombre").addEventListener("input", escribir);
cada("[name=ocasion]", (r) => r.addEventListener("change", escribir));
/* Los motivos extra se guardan; si hay uno elegido, ese se queda a la vista (tienda.css). */
$("mas-opciones").addEventListener("click", (e) => {
  const abierto = $("opciones").classList.toggle("todas"), b = e.currentTarget;
  b.setAttribute("aria-expanded", abierto);
  b.firstElementChild.textContent = abierto ? "Menos opciones" : "Más opciones";
});
$("datos").addEventListener("submit", (e) => {
  e.preventDefault();
  document.activeElement.blur(); // baja el teclado del celular
  $("pantalla").scrollIntoView({ behavior: quieto.matches ? "auto" : "smooth", block: "nearest" });
  if (quieto.matches) irAlMomento(2); else empezar();
});

const ahora = new Date();
const reloj = ahora.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hour12: false });
$("hora").textContent = $("hora-chica").textContent = reloj;
cada("#chat .h", (e) => (e.textContent = reloj));
$("dia").textContent = ahora.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
$("ondas").innerHTML = [30, 55, 80, 45, 65, 100, 70, 40, 60, 90, 50, 35, 75, 95, 55, 30, 65, 85, 45, 60, 35, 50, 25].map((h, n) => `<i style="--h:${h};--n:${n}"></i>`).join("");
/* Fondo del chat: nuestros propios iconos, muy suaves. */
const suelto = (n, x, y, g) => `<g transform="translate(${x} ${y}) rotate(${g} 12 12)">${ICONOS[n]}</g>`;
$("chat").style.setProperty("--dibujitos", `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150"><g fill="none" stroke="#7d6a4f" stroke-opacity=".13" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${suelto("corazon", 10, 10, -14)}${suelto("regalo", 62, 22, 10)}${suelto("foto", 114, 6, -8)}${suelto("torta", 28, 64, 12)}${suelto("carita", 86, 72, -10)}${suelto("enviar", 6, 112, 8)}${suelto("fecha", 58, 116, -12)}${suelto("mensaje", 112, 112, 12)}</g></svg>`)}")`);
escribir(); chat.poner(0); regalo.poner(0); preparar(0);

/* Empieza cuando el celular se ve, y descansa cuando deja de verse. */
if (quieto.matches) { $("control").hidden = true; llegaAviso(true); }
else {
  verAviso(false);
  let empezo = false, descansa = false, cerca = false;
  const visible = (si) => {
    if (si && !empezo) { empezo = true; if (!vuelta) empezar(); } // salvo que ya hayan tocado un momento
    else if (!si && modo === "sigue") { descansa = true; pausar(); }
    else if (si && descansa) { descansa = false; if (modo === "pausa") seguir(); }
  };
  new IntersectionObserver(([e]) => { cerca = e.isIntersecting; visible(cerca && !document.hidden); }, { threshold: .45 }).observe($("pantalla"));
  document.addEventListener("visibilitychange", () => visible(cerca && !document.hidden));
}

if (NEGOCIO.whatsapp) {
  $("escribenos").href = whatsapp("Hola, tengo una consulta sobre los regalos de Diluzes.", NEGOCIO.whatsapp);
  $("contacto").hidden = false;
}

/* ---------- Los regalos más nuevos ---------- */
const DESTACADOS = 3;
try {
  const { productos } = await api("GET", "/tienda/productos");
  const categorias = categoriasDe(productos);
  $("categorias").innerHTML = categorias.map((c) => `<a href="${c === "Medieval" ? "/reino" : `/regalos?categoria=${encodeURIComponent(c)}`}" data-tono="${tonoDe(c)}">${icono(iconoDe(c))}${escapar(c)}</a>`).join("")
    + (categorias.length > 8 ? `<a class="mas" href="/regalos">${icono("mas")}Más</a>` : ""); // solo en el celular: ahí se ven 7 y este
  $("categorias").hidden = !categorias.length;
  $("lista").innerHTML = productos.slice(0, DESTACADOS).map((p) => carta(p, "h3")).join("");
  $("lista").hidden = $("ver-todo").hidden = !productos.length;
  $("vacio").hidden = productos.length > 0;
} catch (e) {
  mostrarError($("alerta"), e);
}
// Los regalos llegan después y empujan la página: se vuelve al lugar que pedía el link.
if (location.hash === "#como") $("como").scrollIntoView({ behavior: "instant" });
