// Papel de regalo: un estampado geométrico por ocasión.
const estrella = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 24 : 44, a = (i * Math.PI) / 8;
  return `${(50 + r * Math.sin(a)).toFixed(1)},${(50 - r * Math.cos(a)).toFixed(1)}`;
}).join(" ");
// Cada figura recibe el color principal (a) y uno de detalle (b).
const cuarto = (a) => `<path fill="${a}" d="M0 0H100A100 100 0 0 1 0 100Z"/>`;
const aro = (a) => `<circle cx="50" cy="50" r="30" fill="none" stroke="${a}" stroke-width="20"/>`;
const corazon = (a) => `<path fill="${a}" d="M50 88 15 53A24.750 24.750 0 0 1 50 18A24.750 24.750 0 0 1 85 53Z"/>`;
const PAPELES = {
  amor: {
    colores: ["#df1648", "#ff86ae", "#ffc9d8", "#ffb21a", "#8c0a34"],
    figuras: [corazon, cuarto, aro, (a) => `<path fill="${a}" d="M0 0H25V100H0ZM50 0H75V100H50Z"/>`],
  },
  cumple: {
    colores: ["#ffb21a", "#ff5a36", "#fff0cc", "#ff86ae", "#a81f2d"],
    figuras: [
      (a, b) => `<path fill="${a}" d="M14 90V56H86V90Z"/><path fill="${b}" d="M44 52V30H56V52ZM50 8C60 20 58 27 50 27S40 20 50 8Z"/>`,
      (a, b) => `<path fill="${a}" d="M0 0H50L25 64Z"/><path fill="${b}" d="M50 0H100L75 64Z"/>`,
      (a) => `<ellipse cx="50" cy="42" rx="29" ry="33" fill="${a}"/><path fill="${a}" d="M40 86H60L50 70Z"/>`,
      (a) => `<polygon fill="${a}" points="${estrella}"/>`,
    ],
  },
  familia: {
    colores: ["#0b7a45", "#b9eb5b", "#ffb21a", "#ffc9d8", "#064a2b"],
    figuras: [
      (a) => `<path fill="${a}" d="M12 90V46L50 12 88 46V90H62V62H38V90Z"/>`,
      (a) => `<path fill="${a}" d="M10 90V50A40 40 0 0 1 50 10H90V50A40 40 0 0 1 50 90Z"/>`,
      (a, b) => `<g fill="${a}"><circle cx="32" cy="32" r="22"/><circle cx="68" cy="32" r="22"/><circle cx="32" cy="68" r="22"/><circle cx="68" cy="68" r="22"/></g><circle cx="50" cy="50" r="13" fill="${b}"/>`,
      (a) => `<path fill="${a}" d="M0 100A50 50 0 0 1 100 100ZM0 50A50 50 0 0 1 100 50Z"/>`,
    ],
  },
  amistad: {
    colores: ["#1d56f0", "#8fcbff", "#ffb21a", "#ff86ae", "#0c2a80"],
    figuras: [
      (a, b) => `<circle cx="50" cy="50" r="38" fill="${a}"/><g fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round"><path d="M37 40V42M63 40V42M32 58A20 20 0 0 0 68 58"/></g>`,
      (a) => `<path fill="${a}" d="M12 14H88V68H48L28 90V68H12Z"/>`,
      (a, b) => `<circle cx="34" cy="50" r="30" fill="${a}"/><circle cx="66" cy="50" r="30" fill="${b}"/>`,
      (a) => `<path fill="${a}" d="M0 0A50 50 0 0 0 100 0ZM0 50A50 50 0 0 0 100 50Z"/>`,
    ],
  },
};
// Fondo, figura y detalle: combinaciones con buen contraste entre sí.
const MEZCLAS = [[1, 0, 4], [0, 2, 3], [3, 4, 0], [4, 1, 3], [2, 0, 3], [0, 3, 4], [4, 3, 2], [2, 4, 1]];

let papelListo = false;
function cuadro(ocasion, figura, mezcla, giro = 0) {
  const { colores, figuras } = PAPELES[ocasion];
  const [f, a, b] = MEZCLAS[mezcla % MEZCLAS.length].map((i) => colores[i]);
  const gira = figuras[figura] === cuarto ? giro * 90 : 0;
  return `<svg viewBox="0 0 100 100"><rect width="101" height="101" fill="${f}"/><g transform="rotate(${gira} 50 50)">${figuras[figura](a, b)}</g></svg>`;
}
function llenar(caja, ocasion) {
  const lado = innerWidth < 600 ? 94 : 124;
  const columnas = Math.ceil(innerWidth / lado / 2) * 2 + 1;
  const filas = Math.ceil(caja.clientHeight / lado);
  caja.style.gridTemplateColumns = `repeat(${columnas}, ${lado}px)`;
  caja.style.gridAutoRows = `${lado}px`;
  caja.dataset.medida = `${columnas}x${filas}`;
  let html = "";
  for (let y = 0; y < filas; y++) for (let x = 0; x < columnas; x++) html += cuadro(ocasion, (x + y * 2 + (y >> 1)) % 4, x * 3 + y * 5 + (x >> 2), x + y);
  caja.innerHTML = html;
}
function cambiarPapel(ocasion) {
  document.documentElement.dataset.ocasion = ocasion;
  document.documentElement.style.setProperty("--tapiz", PAPELES[ocasion].colores[2]);
  const cajas = document.querySelectorAll(".papel");
  cajas.forEach((c) => llenar(c, ocasion));
  document.querySelectorAll(".tapiz").forEach((t, i) => { t.innerHTML = cuadro(ocasion, Number(t.dataset.figura), [4, 1, 2, 3][i % 4]); });
  // El único momento animado al cambiar: el papel se vuelve a envolver desde el celular hacia afuera.
  if (papelListo && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const [columnas] = cajas[0].dataset.medida.split("x").map(Number);
    [...cajas[0].children].forEach((s, i) => {
      const lejos = Math.abs((i % columnas) - (columnas - 1) / 2) + Math.floor(i / columnas) * .5;
      s.animate([{ transform: "scale(.2) rotate(-90deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, delay: lejos * 38, easing: "cubic-bezier(.2, .9, .3, 1)", fill: "backwards" });
    });
  }
  papelListo = true;
}
let espera;
addEventListener("resize", () => {
  clearTimeout(espera);
  espera = setTimeout(() => document.querySelectorAll(".papel").forEach((c) => llenar(c, document.documentElement.dataset.ocasion)), 150);
});
