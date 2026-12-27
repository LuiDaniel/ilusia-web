// Animación del celular del inicio: notificación, chat, link y regalo.
{
  const $ = (id) => document.getElementById(id);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const MENSAJES = {
    amor: "Contigo, hasta los lunes me gustan.",
    cumple: "Hoy el día entero lleva tu nombre.",
    familia: "Todo lo bueno que soy empezó en casa.",
    amistad: "Qué suerte la mía de haberte encontrado.",
  };

  /* ---------- Datos ---------- */
  function escribir() {
    const escrito = $("nombre").value.trim();
    const nombre = escrito.charAt(0).toUpperCase() + escrito.slice(1);
    const grande = nombre || "Para ti";
    $("saludo").textContent = $("aviso-texto").textContent = nombre ? `Hola, ${nombre}` : "Hola";
    $("link-titulo").textContent = `Un regalo para ${nombre || "ti"}`;
    $("enlace").textContent = `${location.host || "ilusia"}/r/` + (grande.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "para-ti");
    $("grande").textContent = grande;
    $("mensaje").textContent = MENSAJES[document.querySelector("[name=ocasion]:checked").value];
    $("regalo").style.setProperty("--ajuste", Math.min(1, 9 / Math.max(...grande.split(" ").map((x) => x.length))).toFixed(2));
  }

  /* ---------- Dos aperturas con resorte ---------- */
  const entre = (x) => Math.min(1, Math.max(0, x));
  /* La capa crece desde el lugar exacto de lo que se tocó. */
  function crecer(capa, origen, q, radio) {
    let x = 0, y = 0;
    for (let e = origen; e && e !== $("pantalla"); e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    const s = $("pantalla"), lado = (a) => `${(a * (1 - q)).toFixed(2)}px`;
    capa.style.clipPath = `inset(${lado(y)} ${lado(s.clientWidth - x - origen.offsetWidth)} ${lado(s.clientHeight - y - origen.offsetHeight)} ${lado(x)} round ${radio + (47 - radio) * q}px)`;
    capa.style.opacity = entre(q * 5);
    capa.style.visibility = q ? "" : "hidden";
  }
  const chat = crearGesto({
    recorrido: 280,
    pintar(p) {
      const q = entre(p), n = $("notificacion");
      crecer($("chat"), n, q, 26);
      n.style.opacity = 1 - entre(q * 4);
      n.style.transform = p < 0 ? `translateY(${-p * 60}px)` : "";
      $("reloj").style.opacity = 1 - entre(q * 2);
    },
    alCambiar(si) { if (si && !solo) completar(); marcar(); },
  });
  const regalo = crearGesto({
    recorrido: 280,
    pintar(p) {
      const q = entre(p);
      crecer($("regalo"), $("mini"), q, 16);
      $("chat").style.transform = `scale(${1 - .05 * q})`; // el chat queda atrás
      $("dentro").style.transform = `translateY(${((1 - p) * 90).toFixed(2)}px) scale(${(.86 + .14 * p).toFixed(4)})`;
      if (!q) $("regalo").classList.remove("abierto");
    },
    alCambiar(si) { if (si) $("regalo").classList.add("abierto"); marcar(); },
  });

  const mensajes = [...document.querySelectorAll("#chat li")];
  const completar = () => mensajes.forEach((m) => (m.dataset.estado = "listo"));
  const vaciar = () => mensajes.forEach((m, i) => (m.dataset.estado = i ? "" : "listo")); // el primero ya venía en la notificación

  /* ---------- Qué momento se está viendo ---------- */
  let solo = false, i = 0, espera = 0, desde = 0, falta = 0, modo = "listo";
  function marcar() {
    const m = regalo.meta ? 2 : chat.meta ? 1 : 0;
    [...$("momentos").querySelectorAll("button")].forEach((b, n) => (n === m ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    $("notificacion").inert = m > 0;
    $("chat").inert = m !== 1;
    $("asa").hidden = m !== 2;
  }

  function verAviso(si, animar = si) {
    const n = $("notificacion");
    n.style.visibility = si ? "" : "hidden";
    if (animar && !quieto.matches) n.animate([{ opacity: 0, translate: "0 -34px", scale: ".92" }, { opacity: 1, translate: "0 0", scale: "1" }], { duration: 560, easing: "cubic-bezier(.2, .9, .25, 1)" });
  }
  /* Un toque visible sobre el elemento, y al soltar pasa algo. */
  function tocar(el, luego) {
    let x = el.offsetWidth * .62, y = el.offsetHeight * .6;
    for (let e = el; e && e !== $("pantalla"); e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    Object.assign($("dedo").style, { left: `${x}px`, top: `${y}px` });
    $("dedo").animate([{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "scale(1)", offset: .4 }, { opacity: 1, transform: "scale(.82)", offset: .62 }, { opacity: 0, transform: "scale(1.25)" }], { duration: 620, easing: "ease-out" });
    el.animate([{ scale: "1" }, { scale: ".965", offset: .6 }, { scale: "1" }], { duration: 620, easing: "ease-out" });
    luego();
  }

  /* ---------- La secuencia: [espera antes, qué pasa] ---------- */
  const estado = (n, e) => () => (mensajes[n].dataset.estado = e);
  const SECUENCIA = [
    [700, () => verAviso(true)],
    [1500, () => tocar($("notificacion"), () => {})],
    [380, () => chat.irA(1)],
    [900, estado(1, "escribe")],
    [1000, estado(1, "listo")],
    [600, estado(2, "escribe")],
    [1100, estado(2, "listo")],
    [1300, () => tocar($("mini"), () => {})],
    [380, () => regalo.irA(1)],
    [2200, () => terminar()],
  ];
  function esperar(ms) {
    falta = ms; desde = performance.now();
    espera = setTimeout(() => {
      SECUENCIA[i++][1]();
      if (modo === "sigue") esperar(SECUENCIA[i][0]);
    }, ms);
  }
  function poner(m) {
    modo = m;
    solo = m === "sigue" || m === "pausa";
    $("control").textContent = { sigue: "Pausar", pausa: "Seguir", listo: "Ver otra vez" }[m];
  }
  function terminar() { clearTimeout(espera); poner("listo"); }
  function pausar() { clearTimeout(espera); falta = Math.max(0, falta - (performance.now() - desde)); poner("pausa"); }
  function seguir() { poner("sigue"); esperar(falta); }

  let vuelta = 0;
  async function empezar() {
    clearTimeout(espera);
    const esta = ++vuelta;
    poner("sigue");
    // Lo que está encima se desvanece y debajo ya espera la pantalla bloqueada.
    const encima = regalo.meta ? $("regalo") : chat.meta ? $("chat") : null;
    verAviso(false);
    if (encima === $("regalo")) chat.poner(0);
    if (encima) await encima.animate({ opacity: [1, 0] }, { duration: 320, easing: "ease-out" }).finished;
    if (esta !== vuelta) return;
    regalo.poner(0); chat.poner(0); vaciar();
    i = 0;
    if (modo === "sigue") esperar(SECUENCIA[0][0]); else falta = SECUENCIA[0][0];
  }
  /* Quien mira toma el control: la secuencia se detiene donde está. */
  function tomar() { vuelta++; terminar(); verAviso(true, false); }

  $("control").addEventListener("click", () => ({ sigue: pausar, pausa: seguir, listo: empezar })[modo]());
  $("momentos").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const m = +b.value;
    tomar();
    if (m) completar();
    if (m === 2 && !chat.meta) chat.poner(1);
    else chat.irA(m ? 1 : 0);
    regalo.irA(m === 2 ? 1 : 0);
  });
  $("notificacion").addEventListener("pointerdown", tomar);
  chat.arrastrable($("notificacion"));
  $("link").addEventListener("click", () => { tomar(); completar(); regalo.irA(1); });
  $("asa").addEventListener("pointerdown", tomar);
  regalo.arrastrable($("asa"));

  $("nombre").addEventListener("input", escribir);
  document.querySelectorAll("[name=ocasion]").forEach((r) => r.addEventListener("change", escribir));
  $("datos").addEventListener("submit", (e) => {
    e.preventDefault();
    document.activeElement.blur(); // baja el teclado del celular
    $("pantalla").scrollIntoView({ behavior: quieto.matches ? "auto" : "smooth", block: "nearest" });
    if (quieto.matches) { completar(); chat.poner(1); regalo.poner(1); } else empezar();
  });

  const ahora = new Date();
  $("hora").textContent = $("hora-chica").textContent = ahora.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hour12: false });
  $("dia").textContent = ahora.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
  escribir(); vaciar(); chat.poner(0); regalo.poner(0);

  /* Empieza cuando el celular se ve, y descansa cuando deja de verse. */
  if (quieto.matches) $("control").hidden = true;
  else {
    verAviso(false);
    let empezo = false, descansa = false;
    const visible = (si) => {
      if (si && !empezo) { empezo = true; empezar(); }
      else if (!si && modo === "sigue") { descansa = true; pausar(); }
      else if (si && descansa) { descansa = false; if (modo === "pausa") seguir(); }
    };
    let cerca = false;
    new IntersectionObserver(([e]) => { cerca = e.isIntersecting; visible(cerca && !document.hidden); }, { threshold: .45 }).observe($("pantalla"));
    document.addEventListener("visibilitychange", () => visible(cerca && !document.hidden));
  }
}
