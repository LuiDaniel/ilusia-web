// Piezas de la tienda: iconos, luz de la barra y gesto con resorte. Se carga antes que la página para que nada parpadee.

/* Iconos: un solo juego de trazo para todas las pantallas (dibujos de Lucide, licencia ISC). */
const ICONOS = {
  mas: '<path d="M5 12h14M12 5v14"/>',
  regalo: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  ayuda: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  todos: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  corazon: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  torta: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>',
  casa: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10"/>',
  familia: '<circle cx="7" cy="6" r="3"/><circle cx="17" cy="6" r="3"/><circle cx="12" cy="14.5" r="2.25"/><path d="M2 19v-2a4 4 0 0 1 4-4h.5M22 19v-2a4 4 0 0 0-4-4h-.5M8 21.5a4 4 0 0 1 8 0"/>',
  amigos: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  entrada: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2ZM13 5v2M13 17v2M13 11v2"/>',
  lapiz: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  pago: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  enviar: '<path d="m22 2-7 20-4-9-9-4ZM22 2 11 13"/>',
  persona: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  mensaje: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  foto: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  fecha: '<path d="M8 2v4M16 2v4M3 10h18"/><rect x="3" y="4" width="18" height="18" rx="2"/>',
  hora: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  color: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7z"/>',
  enlace: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  ver: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  atras: '<path d="m12 19-7-7 7-7M19 12H5"/>',
  bolsa: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0"/>',
  tienda: '<path d="M3 9 4.5 3h15L21 9M4 12.500V20a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7.500M9 21v-6h6v6M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0Z"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  buscar: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.300-4.300"/>',
  subir: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  archivo: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v6h6"/>',
  arriba: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  abajo: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  abrir: '<path d="m6 9 6 6 6-6"/>',
  listo: '<path d="M20 6 9 17l-5-5"/>',
  sigue: '<path d="M5 12h14M12 5l7 7-7 7"/>',
};
const icono = (n) => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* Una categoría nueva sin icono propio usa el de regalo. */
const iconoCategoria = (c) => icono({ amistad: "amigos", "cumpleaños": "torta", familia: "familia", invitaciones: "entrada", "románticos": "corazon" }[c.toLowerCase()] ?? "regalo");
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONOS).map(([n, d]) => `<symbol id="i-${n}" viewBox="0 0 24 24">${d}</symbol>`).join("")}</svg>`);

/* La luz de la barra: marca dónde estás y solo se mueve al hacer clic. */
function encenderBarra() {
  const nav = document.querySelector(".barra nav");
  if (!nav?.querySelector(".luz") || nav.dataset.lista) return;
  nav.dataset.lista = "si";
  const luz = nav.querySelector(".luz"), enlaces = [...nav.querySelectorAll("a")];
  const propia = nav.querySelector("[aria-current]"); // en algunas páginas ninguna opción está activa: sin luz
  // Un enlace a una parte de esta misma página (#como) cuenta como el lugar donde estás.
  const segunLink = () => enlaces.find((a) => location.hash && a.getAttribute("href") === location.hash) ?? propia;
  let activa = segunLink();
  const alumbrar = (a = activa) => {
    activa = a;
    enlaces.forEach((x) => x.toggleAttribute("data-luz", x === a));
    luz.hidden = !a;
    if (a) luz.style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2}px)`;
  };
  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (a && !(e.ctrlKey || e.metaKey || e.shiftKey)) alumbrar(a); // con esas teclas se abre en otra pestaña: aquí no cambia nada
  });
  addEventListener("hashchange", () => alumbrar(segunLink()));
  addEventListener("pageshow", (e) => { if (e.persisted) alumbrar(segunLink()); }); // al volver con "atrás"

  alumbrar();
  new ResizeObserver(() => alumbrar()).observe(nav);
  requestAnimationFrame(() => requestAnimationFrame(() => luz.classList.add("lista"))); // la primera vez aparece en su sitio, sin deslizarse
}
addEventListener("pagereveal", encenderBarra); // justo antes de que la página se vea por primera vez
addEventListener("DOMContentLoaded", encenderBarra);

/**
 * Un gesto vertical con resorte: 0 = cerrado, 1 = abierto.
 * Parte siempre del valor y la velocidad actuales, por eso se puede interrumpir cuando sea.
 */
function crearGesto({ recorrido, pintar, alCambiar }) {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  const largo = () => (typeof recorrido === "function" ? recorrido() : recorrido);
  const resistir = (x) => (x > 1 ? 1 + (x - 1) * .25 : x < 0 ? x * .35 : x);
  let p = 0, v = 0, meta = 0, cuadro = 0;

  function poner(x) { cancelAnimationFrame(cuadro); p = meta = x; v = 0; pintar(p); alCambiar(meta === 1); }
  function irA(destino, amortiguacion = 1) {
    if (quieto.matches) return poner(destino);
    meta = destino;
    cancelAnimationFrame(cuadro);
    const w = (2 * Math.PI) / .42;
    let antes = performance.now();
    const paso = (ahora) => {
      let dt = Math.max(0, Math.min(.05, (ahora - antes) / 1000));
      antes = ahora;
      for (; dt > 0; dt -= .004) {
        const h = Math.min(.004, dt);
        v += (-w * w * (p - meta) - 2 * amortiguacion * w * v) * h;
        p += v * h;
      }
      const listo = Math.abs(p - meta) < .0008 && Math.abs(v) < .01;
      if (listo) { p = meta; v = 0; }
      pintar(p);
      if (!listo) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    alCambiar(meta === 1);
  }
  function arrastrable(el) {
    let inicio = null, movido = false;
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      el.setPointerCapture(e.pointerId);
      cancelAnimationFrame(cuadro);
      inicio = { y: e.clientY, p, puntos: [[e.timeStamp, e.clientY]] };
      movido = false;
    });
    el.addEventListener("pointermove", (e) => {
      if (!inicio) return;
      const dy = inicio.y - e.clientY;
      if (!movido && Math.abs(dy) < 8) return;
      movido = true;
      inicio.puntos = [...inicio.puntos.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, e.clientY]];
      p = resistir(inicio.p + dy / largo());
      v = 0;
      pintar(p);
    });
    const soltar = (e) => {
      if (!inicio) return;
      const [[t0, y0]] = inicio.puntos;
      const tiempo = e.timeStamp - t0;
      inicio = null;
      if (!movido) return irA(meta); // un toque: lo resuelve click
      const px = tiempo > 0 && tiempo < 200 ? ((y0 - e.clientY) / tiempo) * 1000 : 0;
      const llegada = p + ((px / 1000) * .998) / (1 - .998) / largo();
      v = px / largo();
      irA(llegada > .5 ? 1 : 0, Math.abs(px) > 150 ? .82 : 1);
    };
    el.addEventListener("pointerup", soltar);
    el.addEventListener("pointercancel", soltar);
    el.addEventListener("click", () => { if (!movido) irA(meta === 1 ? 0 : 1); movido = false; });
  }
  return { irA, poner, arrastrable, get meta() { return meta; } };
}
