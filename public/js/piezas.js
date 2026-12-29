// Piezas de la tienda: iconos, luz de la barra y gesto con resorte. Se carga antes que la página para que nada parpadee.

/* Iconos: un solo juego de trazo para todas las pantallas (dibujos de Lucide, licencia ISC). */
const ICONOS = {
  mas: '<path d="M5 12h14M12 5v14"/>',
  regalo: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  ayuda: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
  todos: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  corazon: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  pareja: '<path d="M13.12 10.92c1.01 -0.99 2.04 -2.18 2.04 -3.74a3.74 3.74 0 0 0 -3.74 -3.74c-1.2 0 -2.04 0.34 -3.06 1.36-1.02 -1.02 -1.86 -1.36 -3.06 -1.36a3.74 3.74 0 0 0 -3.74 3.74c0 1.56 1.02 2.75 2.04 3.74l4.76 4.76ZM21.26 17.76c0.66 -0.64 1.32 -1.41 1.32 -2.42a2.42 2.42 0 0 0 -2.42 -2.42c-0.77 0 -1.32 0.22 -1.98 0.88-0.66 -0.66 -1.21 -0.88 -1.98 -0.88a2.42 2.42 0 0 0 -2.42 2.42c0 1.01 0.66 1.78 1.32 2.42l3.08 3.08Z"/>',
  remendado: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="m12 6-2 3.500 4 2.500-2 3.500"/>',
  casco: '<path d="M4 9.500C5 5.300 8 2.500 12 2.500s7 2.800 8 7v8l-8 4.500-8-4.500ZM4 11.500h16M12 11.500V22M8 15.200v2M16 15.200v2"/>',
  cine: '<path d="M20.200 6 3 11l-.9-2.400c-.3-1.100.3-2.200 1.300-2.500l13.500-4c1.100-.3 2.200.3 2.500 1.300ZM6.200 5.300l3.100 3.900M12.400 3.400l3.100 4M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  sobre: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6.500L2 7"/>',
  valentin: '<path d="M8 2v4M16 2v4M3 9h18"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M12 18.800l-2.600-2.600a1.850 1.850 0 0 1 2.600-2.600 1.850 1.850 0 0 1 2.600 2.600Z"/>',
  copa: '<path d="M8 22h8M7 10h10M12 15v7M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.500 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
  diamante: '<path d="M6 3h12l4 6-10 13L2 9ZM11 3 8 9l4 13 4-13-3-6M2 9h20"/>',
  hermanos: '<circle cx="7.500" cy="7" r="3.500"/><circle cx="16.500" cy="7" r="3.500"/><path d="M2 20v-1.500a5 5 0 0 1 10 0V20M12 18.500a5 5 0 0 1 10 0V20"/>',
  lentes: '<circle cx="6" cy="15" r="4"/><circle cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-4 0M2.500 13 5 7c.7-1.300 1.400-2 3-2M21.500 13 19 7c-.7-1.300-1.500-2-3-2"/>',
  bebe: '<circle cx="12" cy="12.500" r="9"/><path d="M9 12h.01M15 12h.01M9.500 16c.7.6 1.600.9 2.500.9s1.800-.3 2.500-.9M12 3.500c0 1.800 2 1.800 2 3.300A1.500 1.500 0 0 1 12.500 8.300"/>',
  huella: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.500a3.500 3.500 0 0 1-6.840 1.050q-.64-2.070-2.700-2.710A3.500 3.500 0 0 1 5.500 10Z"/>',
  iglesia: '<path d="M12 1.500v5.500M10 3.700h4M6 11l6-4 6 4v10H6ZM6 13.500 2 16v5h4M18 13.500l4 2.500v5h-4M10 21v-4a2 2 0 0 1 4 0v4"/>',
  brillo: '<path d="m12 3-1.900 5.800a2 2 0 0 1-1.300 1.300L3 12l5.800 1.900a2 2 0 0 1 1.300 1.300L12 21l1.900-5.800a2 2 0 0 1 1.300-1.300L21 12l-5.800-1.900a2 2 0 0 1-1.300-1.300ZM5 3v4M3 5h4M19 17v4M17 19h4"/>',
  coche: '<path d="M4 9a8 8 0 0 1 8-7v7h8a8 8 0 0 1-16 0ZM20 9l1.500-4H23"/><circle cx="8" cy="20.500" r="1.500"/><circle cx="16" cy="20.500" r="1.500"/>',
  globo: '<path d="M12 16c3.500 0 6-3.600 6-7.500a6 6 0 0 0-12 0C6 12.400 8.500 16 12 16ZM12 16l-1.500 2h3ZM12 18c0 2 2 2 1 4M12 5.500a3 3 0 0 1 3 3"/>',
  arbol: '<path d="M12 2 7 8h2.500l-4 5H8l-4 5h16l-4-5h2.500l-4-5H17ZM12 18v4"/>',
  fantasma: '<path d="M9 10h.01M15 10h.01M12 2a8 8 0 0 0-8 8v12l3-3 2.500 2.500L12 19l2.500 2.500L17 19l3 3V10a8 8 0 0 0-8-8Z"/>',
  pulgar: '<path d="M7 10v12M15 5.880 14 10h5.830a2 2 0 0 1 1.920 2.560l-2.330 8A2 2 0 0 1 17.500 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.760a2 2 0 0 0 1.790-1.110L12 2a3.130 3.130 0 0 1 3 3.880Z"/>',
  trofeo: '<path d="M6 9H4.500a2.500 2.500 0 0 1 0-5H6M18 9h1.500a2.500 2.500 0 0 0 0-5H18M4 22h16M10 14.700V17c0 .6-.5 1-1 1.200-1.200.6-2 2-2 3.800M14 14.700V17c0 .6.500 1 1 1.200 1.200.6 2 2 2 3.800M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M6.300 17.700l-1.400 1.400M19.100 4.900l-1.400 1.400"/>',
  nota: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  control: '<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M6 12h4M8 10v4M15 13.200h.01M18 10.800h.01"/>',
  pelota: '<circle cx="12" cy="12" r="10"/><path d="m12 7.500 4.300 3.100-1.600 5H9.300l-1.600-5ZM12 7.500V2M16.300 10.600l5.200-1.700M14.700 15.600l3.200 4.500M9.300 15.600l-3.200 4.500M7.700 10.600 2.500 8.900"/>',
  maleta: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M8 11v6M16 11v6"/>',
  casi: '<path d="M12 5c-1.500-1.500-2.740-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4.050 3 5.500l7 7"/><path d="M12 5c1.500-1.500 2.740-2 4.500-2A5.500 5.500 0 0 1 22 8.500c0 2.300-1.500 4.050-3 5.500l-7 7" stroke-dasharray="2 4"/>',
  flor: '<path d="M12 5a3 3 0 1 1 3 3m-3-3a3 3 0 1 0-3 3m3-3v1M9 8a3 3 0 1 0 3 3M9 8h1m5 0a3 3 0 1 1-3 3m3-3h-1m-2 3v-1"/><circle cx="12" cy="8" r="2"/><path d="M12 10v12c4.200 0 7-1.667 7-5-4.200 0-7 1.667-7 5-4.200 0-7-1.667-7-5 4.200 0 7 1.667 7 5"/>',
  anillos: '<circle cx="8.500" cy="15" r="6"/><circle cx="15.500" cy="15" r="6"/><path d="M6.500 4.500 8.500 2l2 2.500-2 2.500z"/>',
  corona: '<path d="m2.500 5.500 4.800 4L12 3l4.700 6.500 4.800-4L19 17H5ZM5 21h14"/>',
  medalla: '<circle cx="12" cy="8" r="6"/><path d="M15.500 12.900 17 22l-5-3-5 3 1.500-9.100"/>',
  mundo: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.300 15.300 0 0 1 4 10 15.300 15.300 0 0 1-4 10 15.300 15.300 0 0 1-4-10 15.300 15.300 0 0 1 4-10z"/>',
  birrete: '<path d="M12 5 2 10l10 5 10-5ZM6 12v5c3 3 9 3 12 0v-5M22 10v6"/>',
  torta: '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3M7 4h.01M12 4h.01M17 4h.01"/>',
  casa: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10"/>',
  familia: '<circle cx="7" cy="6" r="3"/><circle cx="17" cy="6" r="3"/><circle cx="12" cy="14.5" r="2.25"/><path d="M2 19v-2a4 4 0 0 1 4-4h.5M22 19v-2a4 4 0 0 0-4-4h-.5M8 21.5a4 4 0 0 1 8 0"/>',
  amigos: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  entrada: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2ZM13 5v2M13 17v2M13 11v2"/>',
  lapiz: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  pago: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  enviar: '<path d="m22 2-7 20-4-9-9-4ZM22 2 11 13"/>',
  persona: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>',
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
  libro: '<path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  archivo: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v6h6"/>',
  arriba: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  abajo: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
  abrir: '<path d="m6 9 6 6 6-6"/>',
  listo: '<path d="M20 6 9 17l-5-5"/>',
  volver: '<path d="m15 18-6-6 6-6"/>',
  video: '<path d="m16 10 6-3.500v11L16 14"/><rect x="2" y="6" width="14" height="12" rx="2.500"/>',
  llamar: '<path d="M22 16.900v3a2 2 0 0 1-2.200 2A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.200a2 2 0 0 1 2.100-.5c.9.3 1.800.6 2.800.7a2 2 0 0 1 1.700 2z"/>',
  camara: '<path d="M14.500 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  carita: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.500 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  voz: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
  candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  linterna: '<path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12zM6 6h12M12 12h.01"/>',
  sigue: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  grafico: '<path d="M3 3v16a2 2 0 0 0 2 2h16M18 17V9M13 17V5M8 17v-3"/>',
  bajar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  qr: '<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="3" y="16" width="5" height="5" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>',
};
/* El logo: una caja que se abre y un corazón que sale. Toma el color del texto; el del corazón es --corazon (tienda.css). */
const LOGO = `<symbol id="i-logo" viewBox="2 10 177 177"><g fill="currentColor"><path d="M44 108H77C82.1 123.2 99.1 135.3 110 144.4C120.9 135.3 137.9 123.2 143 108H156a6 6 0 0 1 6 6V160a26 26 0 0 1-26 26H64a26 26 0 0 1-26-26V114a6 6 0 0 1 6-6Z"/><rect x="30" y="66" width="140" height="28" rx="9" transform="rotate(-25 34 94)"/></g><path style="fill: var(--corazon)" d="M77 108C76 105.1 75.4 102.1 75.4 99C75.4 77.4 101.4 73.1 110 94.7C118.6 73.1 144.6 77.4 144.6 99C144.6 102.1 144 105.1 143 108Z"/></symbol>`;
const icono = (n) => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONOS).map(([n, d]) => `<symbol id="i-${n}" viewBox="0 0 24 24">${d}</symbol>`).join("")}${LOGO}</svg>`);

/* Quien ya compró aquí ve el aviso "Ver mis pedidos" (mis-pedidos.js). Se sabe antes de dibujar, para que nada salte. */
try { if (localStorage.getItem("ilusia-pedidos")) document.documentElement.dataset.pedidos = ""; } catch { /* sin almacenamiento */ }

/* La luz de la barra: marca dónde estás. Se mueve al hacer clic y al llegar bajando a una parte que tiene su opción (#como). */
function encenderBarra() {
  const nav = document.querySelector(".barra nav");
  if (!nav?.querySelector(".luz") || nav.dataset.lista) return;
  nav.dataset.lista = "si";
  const luz = nav.querySelector(".luz"), enlaces = [...nav.querySelectorAll("a")];
  const propia = nav.querySelector("[aria-current]"); // en algunas páginas ninguna opción está activa: sin luz
  // Un enlace a una parte de esta misma página (#como) cuenta como el lugar donde estás.
  const segunLink = () => enlaces.find((a) => location.hash && a.getAttribute("href") === location.hash) ?? propia;
  let activa = segunLink();
  const mover = (x) => (luz.style.transform = `translateX(${x}px)`);
  const alumbrar = (a = activa) => {
    activa = a;
    enlaces.forEach((x) => x.toggleAttribute("data-luz", x === a));
    luz.hidden = !a;
    if (a) mover(a.offsetLeft + a.offsetWidth / 2);
  };
  nav.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; // con esas teclas se abre en otra pestaña: aquí no cambia nada
    if (activa) recordar();
    alumbrar(a);
    // Mientras la página viaja hasta ahí, la luz ya está en su lugar. Si se va a otra página, ya no vuelve.
    if (a.getAttribute("href")[0] === "#") soltarLuego(); else seVa = true;
  });
  /* La parte cuenta cuando su inicio pasa la mitad de la pantalla. Lo que va después (las preguntas) sigue siendo de ella. */
  let enViaje = 0, seVa = false;
  const segunLugar = () => enlaces.findLast((a) => {
    const id = a.getAttribute("href");
    return id.length > 1 && id[0] === "#" && document.getElementById(id.slice(1))?.getBoundingClientRect().top < innerHeight / 2;
  }) ?? propia;
  const seguirLugar = () => { const a = segunLugar(); if (!seVa && a !== activa) alumbrar(a); };
  function soltarLuego() {
    clearTimeout(enViaje);
    enViaje = setTimeout(() => { enViaje = 0; seguirLugar(); }, 200);
  }
  if (enlaces.some((a) => /^#./.test(a.getAttribute("href")))) {
    addEventListener("scroll", () => (enViaje ? soltarLuego() : seguirLugar()), { passive: true });
  }
  addEventListener("hashchange", () => { alumbrar(segunLink()); soltarLuego(); });
  addEventListener("pageshow", (e) => { if (e.persisted) { seVa = false; alumbrar(segunLugar()); } }); // al volver con "atrás"

  /* Si el clic lleva a otra página, esta anota por dónde va la luz y la siguiente la recibe ahí para terminar el recorrido. */
  const barra = nav.getAttribute("aria-label");
  function anotar() {
    if (!activa) return;
    try { sessionStorage.setItem("luz", JSON.stringify({ barra, x: new DOMMatrix(getComputedStyle(luz).transform).m41, cuando: Date.now() })); } catch { /* sin almacenamiento: aparece en su sitio */ }
  }
  function recordar() {
    const hasta = performance.now() + 1500;
    const cuadro = () => { anotar(); if (performance.now() < hasta) requestAnimationFrame(cuadro); };
    cuadro();
  }
  addEventListener("pagehide", anotar); // también al salir por otro botón, como "Crear uno"
  function recibida() {
    try {
      const r = JSON.parse(sessionStorage.getItem("luz"));
      sessionStorage.removeItem("luz");
      return r?.barra === barra && Date.now() - r.cuando < 3000 ? r.x : null;
    } catch { return null; }
  }

  alumbrar();
  const x = recibida();
  if (activa && x !== null) mover(x);
  // Se desliza cuando la página ya se dibuja con fluidez: recién abierta puede trabarse y el recorrido no se vería.
  let primero = 0, antes = 0, seguidos = 0;
  const arrancar = (t) => {
    primero ||= t;
    seguidos = antes && t - antes < 40 ? seguidos + 1 : 0;
    antes = t;
    if (seguidos < 3 && t - primero < 800) return requestAnimationFrame(arrancar);
    luz.classList.add("lista");
    alumbrar();
    new ResizeObserver(() => alumbrar()).observe(nav);
  };
  requestAnimationFrame(arrancar);
}
/* Se enciende apenas existe, antes de que se dibuje: si no, la luz se ve un instante fuera de lugar. */
new MutationObserver((_, vigia) => {
  if (document.querySelector(".barra .luz")) encenderBarra();
  if (document.querySelector(".barra .luz") || document.readyState !== "loading") vigia.disconnect();
}).observe(document.body, { childList: true, subtree: true });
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

/* Cuenta la visita (src/visitas.ts): solo totales por día, sin cookies ni nada que identifique a alguien. Recargar o volver atrás no suma. */
if (!location.pathname.startsWith("/admin") && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
  let de = "";
  try { de = new URL(document.referrer).host; } catch { /* entró directo */ }
  navigator.sendBeacon?.("/api/visita", JSON.stringify({ ruta: location.pathname, de, campana: new URLSearchParams(location.search).get("utm_source") ?? "" }));
}
